import {
  buildPlainEnglishExpression,
  buildPlainEnglishRuleList,
  evaluateValidationRules,
  parseArrayFieldPath,
  parseValidationDoc,
  RuleEffectKind,
  RuleFieldDef,
  RuleOperator,
  serializeValidationDoc,
  ValidationRuleDocument,
} from './validation-rules.util';

export type SqlRuleDialect = 'sqlserver' | 'postgresql' | 'mysql';
export type SqlScriptMode = 'full' | 'ddl' | 'upsert' | 'sp';

export interface SqlExportOptions {
  dialect: SqlRuleDialect;
  mode: SqlScriptMode;
  ruleSetKey?: string;
}

export interface AngularServiceExportOptions {
  serviceName?: string;
  includePresetRules?: boolean;
}

function sqlStr(value: string | undefined | null): string {
  const s = value ?? '';
  return `'${s.replace(/'/g, "''")}'`;
}

export function slugifyRuleSetKey(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'validation-rule-set';
}

interface CompiledAstNode {
  kind: 'condition' | 'group' | 'unwired';
  fieldId?: string;
  operator?: string;
  value?: string;
  compareMode?: 'constant' | 'field';
  compareFieldId?: string;
  combinator?: 'AND' | 'OR';
  negate?: boolean;
  children?: CompiledAstNode[];
}

function buildConditionAst(
  nodeId: string,
  doc: ValidationRuleDocument,
  visited = new Set<string>()
): CompiledAstNode {
  if (visited.has(nodeId)) return { kind: 'unwired' };
  const nextVisited = new Set(visited);
  nextVisited.add(nodeId);

  const node = doc.nodes.find(n => n.id === nodeId);
  if (!node) return { kind: 'unwired' };
  if (node.kind === 'condition' && node.condition) {
    return {
      kind: 'condition',
      fieldId: node.condition.fieldId,
      operator: node.condition.operator,
      value: node.condition.value,
      ...(node.condition.compareMode === 'field' && node.condition.compareFieldId
        ? { compareMode: 'field' as const, compareFieldId: node.condition.compareFieldId }
        : {}),
    };
  }

  const parents = doc.edges.filter(e => e.toNodeId === nodeId).map(e => e.fromNodeId);
  const children = parents.map(pid => buildConditionAst(pid, doc, nextVisited));

  if (node.kind === 'group' && node.group) {
    return {
      kind: 'group',
      combinator: node.group.combinator,
      negate: Boolean(node.group.negate),
      children,
    };
  }

  if (children.length === 1) return children[0];
  return {
    kind: 'group',
    combinator: 'OR',
    negate: false,
    children,
  };
}

interface CompiledRuleRecord {
  compiledId: string;
  targetFieldId: string;
  effectType: RuleEffectKind;
  effectValue: string | null;
  conditionExprJson: string;
  englishSummary: string;
  effectMessage: string;
  priority: number;
  isActive: boolean;
}

const VALUE_CARRYING_EFFECTS = new Set<RuleEffectKind>(['setValue', 'min', 'max', 'pattern', 'customError']);

function extractCompiledRuleRecords(doc: ValidationRuleDocument): CompiledRuleRecord[] {
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));
  const out: CompiledRuleRecord[] = [];

  for (const edge of doc.edges) {
    const eff = nodeById.get(edge.fromNodeId);
    const tgt = nodeById.get(edge.toNodeId);
    if (!eff || eff.kind !== 'effect' || !eff.effect || !tgt || tgt.kind !== 'target' || !tgt.target) continue;

    const exprAst = buildConditionAst(eff.id, doc);
    const condEnglish = buildPlainEnglishExpression(eff.id, doc);
    const targetLabel = fieldById.get(tgt.target.fieldId)?.label ?? tgt.target.fieldId;
    const effType = eff.effect.effectType;
    const effectValue = VALUE_CARRYING_EFFECTS.has(effType)
      ? eff.effect.setValue ?? ''
      : effType === 'clearValue'
        ? ''
        : null;
    const priority = typeof eff.effect.priority === 'number' && Number.isFinite(eff.effect.priority)
      ? Math.round(eff.effect.priority)
      : 100;
    const isActive = eff.effect.enabled !== false;

    out.push({
      compiledId: `${eff.id}__${tgt.id}`,
      targetFieldId: tgt.target.fieldId,
      effectType: effType,
      effectValue,
      conditionExprJson: JSON.stringify(exprAst),
      englishSummary: `When ${condEnglish} -> ${effType}${effectValue !== null ? ` (${effectValue})` : ''} ${targetLabel}`,
      effectMessage: eff.effect.message ?? '',
      priority,
      isActive,
    });
  }

  out.sort((a, b) => a.priority - b.priority || a.compiledId.localeCompare(b.compiledId));
  return out;
}

function buildDdlBlock(dialect: SqlRuleDialect): string {
  if (dialect === 'sqlserver') {
    return `-- ============================================================================
-- Validation Rule Engine Schema (SQL Server / T-SQL)
-- Stores visual rule sets, Condition/Group/Effect/Target blocks, edges & compiled rules
-- ============================================================================
IF OBJECT_ID('dbo.vr_rule_sets', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.vr_rule_sets (
    rule_set_key        NVARCHAR(120) NOT NULL PRIMARY KEY,
    name                NVARCHAR(200) NOT NULL,
    version             INT           NOT NULL DEFAULT 1,
    schema_fields_json  NVARCHAR(MAX) NOT NULL,
    scenarios_json      NVARCHAR(MAX) NULL,
    is_active           BIT           NOT NULL DEFAULT 1,
    created_at          DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at          DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

IF OBJECT_ID('dbo.vr_rule_blocks', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.vr_rule_blocks (
    rule_set_key     NVARCHAR(120) NOT NULL,
    block_id         NVARCHAR(80)  NOT NULL,
    block_kind       NVARCHAR(20)  NOT NULL CHECK (block_kind IN ('condition', 'group', 'effect', 'target')),
    field_id         NVARCHAR(120) NULL,
    operator         NVARCHAR(40)  NULL,
    compare_value    NVARCHAR(MAX) NULL,
    compare_mode     NVARCHAR(20)  NULL CHECK (compare_mode IS NULL OR compare_mode IN ('constant', 'field')),
    compare_field_id NVARCHAR(120) NULL,
    combinator       NVARCHAR(10)  NULL CHECK (combinator IS NULL OR combinator IN ('AND', 'OR')),
    negate_flag      BIT           NOT NULL DEFAULT 0,
    effect_type      NVARCHAR(24)  NULL CHECK (effect_type IS NULL OR effect_type IN ('required', 'disabled', 'hidden', 'setValue', 'clearValue', 'customError', 'min', 'max', 'pattern')),
    effect_value     NVARCHAR(MAX) NULL,
    effect_message   NVARCHAR(500) NULL,
    is_enabled       BIT           NOT NULL DEFAULT 1,
    priority         INT           NOT NULL DEFAULT 100,
    only_if_empty    BIT           NOT NULL DEFAULT 0,
    reset_on_false   BIT           NOT NULL DEFAULT 0,
    label            NVARCHAR(200) NULL,
    pos_x            INT           NOT NULL DEFAULT 0,
    pos_y            INT           NOT NULL DEFAULT 0,
    CONSTRAINT PK_vr_rule_blocks PRIMARY KEY (rule_set_key, block_id),
    CONSTRAINT FK_vr_blocks_ruleset FOREIGN KEY (rule_set_key) REFERENCES dbo.vr_rule_sets (rule_set_key) ON DELETE CASCADE
  );
END;

IF OBJECT_ID('dbo.vr_rule_edges', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.vr_rule_edges (
    rule_set_key   NVARCHAR(120) NOT NULL,
    edge_id        NVARCHAR(80)  NOT NULL,
    from_block_id  NVARCHAR(80)  NOT NULL,
    to_block_id    NVARCHAR(80)  NOT NULL,
    CONSTRAINT PK_vr_rule_edges PRIMARY KEY (rule_set_key, edge_id),
    CONSTRAINT FK_vr_edges_ruleset FOREIGN KEY (rule_set_key) REFERENCES dbo.vr_rule_sets (rule_set_key) ON DELETE CASCADE
  );
END;

IF OBJECT_ID('dbo.vr_compiled_rules', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.vr_compiled_rules (
    rule_set_key         NVARCHAR(120) NOT NULL,
    compiled_rule_id     NVARCHAR(160) NOT NULL,
    target_field_id      NVARCHAR(120) NOT NULL,
    effect_type          NVARCHAR(24)  NOT NULL CHECK (effect_type IN ('required', 'disabled', 'hidden', 'setValue', 'clearValue', 'customError', 'min', 'max', 'pattern')),
    effect_value         NVARCHAR(MAX) NULL,
    condition_expr_json  NVARCHAR(MAX) NOT NULL,
    english_summary      NVARCHAR(500) NOT NULL,
    effect_message       NVARCHAR(500) NULL,
    priority             INT           NOT NULL DEFAULT 100,
    is_active            BIT           NOT NULL DEFAULT 1,
    CONSTRAINT PK_vr_compiled_rules PRIMARY KEY (rule_set_key, compiled_rule_id),
    CONSTRAINT FK_vr_compiled_ruleset FOREIGN KEY (rule_set_key) REFERENCES dbo.vr_rule_sets (rule_set_key) ON DELETE CASCADE
  );
END;`;
  }

  if (dialect === 'postgresql') {
    return `-- ============================================================================
-- Validation Rule Engine Schema (PostgreSQL)
-- Stores visual rule sets, Condition/Group/Effect/Target blocks, edges & compiled rules
-- ============================================================================
CREATE TABLE IF NOT EXISTS vr_rule_sets (
  rule_set_key        VARCHAR(120) PRIMARY KEY,
  name                VARCHAR(200) NOT NULL,
  version             INTEGER      NOT NULL DEFAULT 1,
  schema_fields_json  JSONB        NOT NULL,
  scenarios_json      JSONB,
  is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vr_rule_blocks (
  rule_set_key     VARCHAR(120) NOT NULL REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE,
  block_id         VARCHAR(80)  NOT NULL,
  block_kind       VARCHAR(20)  NOT NULL CHECK (block_kind IN ('condition', 'group', 'effect', 'target')),
  field_id         VARCHAR(120),
  operator         VARCHAR(40),
  compare_value    TEXT,
  compare_mode     VARCHAR(20)  CHECK (compare_mode IS NULL OR compare_mode IN ('constant', 'field')),
  compare_field_id VARCHAR(120),
  combinator       VARCHAR(10)  CHECK (combinator IS NULL OR combinator IN ('AND', 'OR')),
  negate_flag      BOOLEAN      NOT NULL DEFAULT FALSE,
  effect_type      VARCHAR(24)  CHECK (effect_type IS NULL OR effect_type IN ('required', 'disabled', 'hidden', 'setValue', 'clearValue', 'customError', 'min', 'max', 'pattern')),
  effect_value     TEXT,
  effect_message   VARCHAR(500),
  is_enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
  priority         INTEGER      NOT NULL DEFAULT 100,
  only_if_empty    BOOLEAN      NOT NULL DEFAULT FALSE,
  reset_on_false   BOOLEAN      NOT NULL DEFAULT FALSE,
  label            VARCHAR(200),
  pos_x            INTEGER      NOT NULL DEFAULT 0,
  pos_y            INTEGER      NOT NULL DEFAULT 0,
  PRIMARY KEY (rule_set_key, block_id)
);

CREATE TABLE IF NOT EXISTS vr_rule_edges (
  rule_set_key   VARCHAR(120) NOT NULL REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE,
  edge_id        VARCHAR(80)  NOT NULL,
  from_block_id  VARCHAR(80)  NOT NULL,
  to_block_id    VARCHAR(80)  NOT NULL,
  PRIMARY KEY (rule_set_key, edge_id)
);

CREATE TABLE IF NOT EXISTS vr_compiled_rules (
  rule_set_key         VARCHAR(120) NOT NULL REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE,
  compiled_rule_id     VARCHAR(160) NOT NULL,
  target_field_id      VARCHAR(120) NOT NULL,
  effect_type          VARCHAR(24)  NOT NULL CHECK (effect_type IN ('required', 'disabled', 'hidden', 'setValue', 'clearValue', 'customError', 'min', 'max', 'pattern')),
  effect_value         TEXT,
  condition_expr_json  JSONB        NOT NULL,
  english_summary      VARCHAR(500) NOT NULL,
  effect_message       VARCHAR(500),
  priority             INTEGER      NOT NULL DEFAULT 100,
  is_active            BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (rule_set_key, compiled_rule_id)
);`;
  }

  return `-- ============================================================================
-- Validation Rule Engine Schema (MySQL 8+)
-- Stores visual rule sets, Condition/Group/Effect/Target blocks, edges & compiled rules
-- ============================================================================
CREATE TABLE IF NOT EXISTS vr_rule_sets (
  rule_set_key        VARCHAR(120) NOT NULL PRIMARY KEY,
  name                VARCHAR(200) NOT NULL,
  version             INT          NOT NULL DEFAULT 1,
  schema_fields_json  JSON         NOT NULL,
  scenarios_json      JSON         NULL,
  is_active           TINYINT(1)   NOT NULL DEFAULT 1,
  created_at          DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at          DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS vr_rule_blocks (
  rule_set_key     VARCHAR(120) NOT NULL,
  block_id         VARCHAR(80)  NOT NULL,
  block_kind       VARCHAR(20)  NOT NULL,
  field_id         VARCHAR(120) NULL,
  operator         VARCHAR(40)  NULL,
  compare_value    TEXT         NULL,
  compare_mode     VARCHAR(20)  NULL,
  compare_field_id VARCHAR(120) NULL,
  combinator       VARCHAR(10)  NULL,
  negate_flag      TINYINT(1)   NOT NULL DEFAULT 0,
  effect_type      VARCHAR(24)  NULL,
  effect_value     TEXT         NULL,
  effect_message   VARCHAR(500) NULL,
  is_enabled       TINYINT(1)   NOT NULL DEFAULT 1,
  priority         INT          NOT NULL DEFAULT 100,
  only_if_empty    TINYINT(1)   NOT NULL DEFAULT 0,
  reset_on_false   TINYINT(1)   NOT NULL DEFAULT 0,
  label            VARCHAR(200) NULL,
  pos_x            INT          NOT NULL DEFAULT 0,
  pos_y            INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (rule_set_key, block_id),
  CONSTRAINT fk_vr_blocks_ruleset FOREIGN KEY (rule_set_key) REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vr_rule_edges (
  rule_set_key   VARCHAR(120) NOT NULL,
  edge_id        VARCHAR(80)  NOT NULL,
  from_block_id  VARCHAR(80)  NOT NULL,
  to_block_id    VARCHAR(80)  NOT NULL,
  PRIMARY KEY (rule_set_key, edge_id),
  CONSTRAINT fk_vr_edges_ruleset FOREIGN KEY (rule_set_key) REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vr_compiled_rules (
  rule_set_key         VARCHAR(120) NOT NULL,
  compiled_rule_id     VARCHAR(160) NOT NULL,
  target_field_id      VARCHAR(120) NOT NULL,
  effect_type          VARCHAR(24)  NOT NULL,
  effect_value         TEXT         NULL,
  condition_expr_json  JSON         NOT NULL,
  english_summary      VARCHAR(500) NOT NULL,
  effect_message       VARCHAR(500) NULL,
  priority             INT          NOT NULL DEFAULT 100,
  is_active            TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (rule_set_key, compiled_rule_id),
  CONSTRAINT fk_vr_compiled_ruleset FOREIGN KEY (rule_set_key) REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE
);`;
}

function buildUpsertBlock(doc: ValidationRuleDocument, dialect: SqlRuleDialect, key: string): string {
  const keySql = sqlStr(key);
  const fieldsJsonSql = sqlStr(JSON.stringify(doc.fields));
  const scenariosJsonSql = doc.scenarios?.length ? sqlStr(JSON.stringify(doc.scenarios)) : 'NULL';
  const compiled = extractCompiledRuleRecords(doc);
  const blockRows = doc.nodes.map(n => {
    const fieldId = n.condition?.fieldId ?? n.target?.fieldId ?? null;
    const op = n.condition?.operator ?? null;
    const val = n.condition ? n.condition.value : null;
    const compareMode = n.condition?.compareMode ?? (n.kind === 'condition' ? 'constant' : null);
    const compareFieldId = n.condition?.compareMode === 'field' ? (n.condition.compareFieldId ?? null) : null;
    const comb = n.group?.combinator ?? null;
    const neg = n.group?.negate ? 1 : 0;
    const effType = n.effect?.effectType ?? null;
    const effVal = effType && VALUE_CARRYING_EFFECTS.has(effType)
      ? (n.effect!.setValue ?? '')
      : effType === 'clearValue'
        ? ''
        : null;
    const effMsg = n.effect?.message ?? null;
    const isEnabled = n.effect?.enabled === false ? 0 : 1;
    const priority = typeof n.effect?.priority === 'number' ? Math.round(n.effect.priority) : 100;
    const onlyIfEmpty = n.effect?.onlyIfEmpty ? 1 : 0;
    const resetOnFalse = n.effect?.resetOnFalse ? 1 : 0;
    const label = n.group?.label ?? null;
    return {
      id: n.id,
      kind: n.kind,
      fieldId,
      op,
      val,
      compareMode,
      compareFieldId,
      comb,
      neg,
      effType,
      effVal,
      effMsg,
      isEnabled,
      priority,
      onlyIfEmpty,
      resetOnFalse,
      label,
      x: Math.round(n.x),
      y: Math.round(n.y),
    };
  });

  if (dialect === 'sqlserver') {
    const blockIdsIn = blockRows.map(b => sqlStr(b.id)).join(', ');
    const edgeIdsIn = doc.edges.map(e => sqlStr(e.id)).join(', ');
    const compiledIdsIn = compiled.map(c => sqlStr(c.compiledId)).join(', ');

    const lines: string[] = [
      `-- ============================================================================`,
      `-- Dynamic Save / Update Query (INSERT + UPDATE via MERGE) for: ${doc.name}`,
      `-- Nodes: ${doc.nodes.length} | Wires: ${doc.edges.length} | Compiled Rules: ${compiled.length}`,
      `-- ============================================================================`,
      `BEGIN TRANSACTION;`,
      ``,
      `-- 1. Insert or update rule set metadata`,
      `MERGE INTO dbo.vr_rule_sets AS target`,
      `USING (VALUES (${keySql}, ${sqlStr(doc.name)}, ${doc.version}, ${fieldsJsonSql}, ${scenariosJsonSql})) AS src (rule_set_key, name, version, schema_fields_json, scenarios_json)`,
      `ON target.rule_set_key = src.rule_set_key`,
      `WHEN MATCHED THEN`,
      `  UPDATE SET name = src.name, version = target.version + 1, schema_fields_json = src.schema_fields_json, scenarios_json = src.scenarios_json, updated_at = SYSUTCDATETIME()`,
      `WHEN NOT MATCHED THEN`,
      `  INSERT (rule_set_key, name, version, schema_fields_json, scenarios_json) VALUES (src.rule_set_key, src.name, src.version, src.schema_fields_json, src.scenarios_json);`,
      ``,
      `-- 2. Remove deleted edges / blocks / compiled rules for this rule set`,
      doc.edges.length
        ? `DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${keySql} AND edge_id NOT IN (${edgeIdsIn});`
        : `DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${keySql};`,
      blockRows.length
        ? `DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${keySql} AND block_id NOT IN (${blockIdsIn});`
        : `DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${keySql};`,
      compiled.length
        ? `DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${keySql} AND compiled_rule_id NOT IN (${compiledIdsIn});`
        : `DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${keySql};`,
    ];

    if (blockRows.length > 0) {
      lines.push('', '-- 3. Upsert visual blocks (Condition / Group / Effect / Target)');
      const valuesSql = blockRows
        .map(
          b =>
            `  (${keySql}, ${sqlStr(b.id)}, ${sqlStr(b.kind)}, ${b.fieldId ? sqlStr(b.fieldId) : 'NULL'}, ${b.op ? sqlStr(b.op) : 'NULL'}, ${b.val !== null ? sqlStr(b.val) : 'NULL'}, ${b.compareMode ? sqlStr(b.compareMode) : 'NULL'}, ${b.compareFieldId ? sqlStr(b.compareFieldId) : 'NULL'}, ${b.comb ? sqlStr(b.comb) : 'NULL'}, ${b.neg}, ${b.effType ? sqlStr(b.effType) : 'NULL'}, ${b.effVal !== null ? sqlStr(b.effVal) : 'NULL'}, ${b.effMsg ? sqlStr(b.effMsg) : 'NULL'}, ${b.isEnabled}, ${b.priority}, ${b.onlyIfEmpty}, ${b.resetOnFalse}, ${b.label ? sqlStr(b.label) : 'NULL'}, ${b.x}, ${b.y})`
        )
        .join(',\n');
      lines.push(
        `MERGE INTO dbo.vr_rule_blocks AS target`,
        `USING (VALUES\n${valuesSql}\n) AS src (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,
        `ON target.rule_set_key = src.rule_set_key AND target.block_id = src.block_id`,
        `WHEN MATCHED THEN`,
        `  UPDATE SET block_kind = src.block_kind, field_id = src.field_id, operator = src.operator, compare_value = src.compare_value, compare_mode = src.compare_mode, compare_field_id = src.compare_field_id, combinator = src.combinator, negate_flag = src.negate_flag, effect_type = src.effect_type, effect_value = src.effect_value, effect_message = src.effect_message, is_enabled = src.is_enabled, priority = src.priority, only_if_empty = src.only_if_empty, reset_on_false = src.reset_on_false, label = src.label, pos_x = src.pos_x, pos_y = src.pos_y`,
        `WHEN NOT MATCHED THEN`,
        `  INSERT (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,
        `  VALUES (src.rule_set_key, src.block_id, src.block_kind, src.field_id, src.operator, src.compare_value, src.compare_mode, src.compare_field_id, src.combinator, src.negate_flag, src.effect_type, src.effect_value, src.effect_message, src.is_enabled, src.priority, src.only_if_empty, src.reset_on_false, src.label, src.pos_x, src.pos_y);`
      );
    }

    if (doc.edges.length > 0) {
      lines.push('', '-- 4. Upsert block connection wires');
      const edgeSql = doc.edges
        .map(e => `  (${keySql}, ${sqlStr(e.id)}, ${sqlStr(e.fromNodeId)}, ${sqlStr(e.toNodeId)})`)
        .join(',\n');
      lines.push(
        `MERGE INTO dbo.vr_rule_edges AS target`,
        `USING (VALUES\n${edgeSql}\n) AS src (rule_set_key, edge_id, from_block_id, to_block_id)`,
        `ON target.rule_set_key = src.rule_set_key AND target.edge_id = src.edge_id`,
        `WHEN MATCHED THEN`,
        `  UPDATE SET from_block_id = src.from_block_id, to_block_id = src.to_block_id`,
        `WHEN NOT MATCHED THEN`,
        `  INSERT (rule_set_key, edge_id, from_block_id, to_block_id) VALUES (src.rule_set_key, src.edge_id, src.from_block_id, src.to_block_id);`
      );
    }

    if (compiled.length > 0) {
      lines.push('', '-- 5. Upsert compiled runtime rules (for fast API/backend lookup)');
      const compSql = compiled
        .map(
          c =>
            `  (${keySql}, ${sqlStr(c.compiledId)}, ${sqlStr(c.targetFieldId)}, ${sqlStr(c.effectType)}, ${c.effectValue !== null ? sqlStr(c.effectValue) : 'NULL'}, ${sqlStr(c.conditionExprJson)}, ${sqlStr(c.englishSummary)}, ${c.effectMessage ? sqlStr(c.effectMessage) : 'NULL'}, ${c.priority}, ${c.isActive ? 1 : 0})`
        )
        .join(',\n');
      lines.push(
        `MERGE INTO dbo.vr_compiled_rules AS target`,
        `USING (VALUES\n${compSql}\n) AS src (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,
        `ON target.rule_set_key = src.rule_set_key AND target.compiled_rule_id = src.compiled_rule_id`,
        `WHEN MATCHED THEN`,
        `  UPDATE SET target_field_id = src.target_field_id, effect_type = src.effect_type, effect_value = src.effect_value, condition_expr_json = src.condition_expr_json, english_summary = src.english_summary, effect_message = src.effect_message, priority = src.priority, is_active = src.is_active`,
        `WHEN NOT MATCHED THEN`,
        `  INSERT (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,
        `  VALUES (src.rule_set_key, src.compiled_rule_id, src.target_field_id, src.effect_type, src.effect_value, src.condition_expr_json, src.english_summary, src.effect_message, src.priority, src.is_active);`
      );
    }

    lines.push(
      ``,
      `COMMIT TRANSACTION;`,
      ``,
      `-- Verify saved rules:`,
      `SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM dbo.vr_compiled_rules WHERE rule_set_key = ${keySql} ORDER BY priority;`
    );
    return lines.join('\n');
  }

  if (dialect === 'postgresql') {
    const blockIdsIn = blockRows.map(b => sqlStr(b.id)).join(', ');
    const edgeIdsIn = doc.edges.map(e => sqlStr(e.id)).join(', ');
    const compiledIdsIn = compiled.map(c => sqlStr(c.compiledId)).join(', ');

    const lines: string[] = [
      `-- ============================================================================`,
      `-- Dynamic Save / Update Query (INSERT ... ON CONFLICT DO UPDATE) for: ${doc.name}`,
      `-- Nodes: ${doc.nodes.length} | Wires: ${doc.edges.length} | Compiled Rules: ${compiled.length}`,
      `-- ============================================================================`,
      `BEGIN;`,
      ``,
      `INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,
      `VALUES (${keySql}, ${sqlStr(doc.name)}, ${doc.version}, ${fieldsJsonSql}::jsonb, ${scenariosJsonSql === 'NULL' ? 'NULL' : `${scenariosJsonSql}::jsonb`})`,
      `ON CONFLICT (rule_set_key) DO UPDATE SET`,
      `  name = EXCLUDED.name,`,
      `  version = vr_rule_sets.version + 1,`,
      `  schema_fields_json = EXCLUDED.schema_fields_json,`,
      `  scenarios_json = EXCLUDED.scenarios_json,`,
      `  updated_at = NOW();`,
      ``,
      doc.edges.length
        ? `DELETE FROM vr_rule_edges WHERE rule_set_key = ${keySql} AND edge_id NOT IN (${edgeIdsIn});`
        : `DELETE FROM vr_rule_edges WHERE rule_set_key = ${keySql};`,
      blockRows.length
        ? `DELETE FROM vr_rule_blocks WHERE rule_set_key = ${keySql} AND block_id NOT IN (${blockIdsIn});`
        : `DELETE FROM vr_rule_blocks WHERE rule_set_key = ${keySql};`,
      compiled.length
        ? `DELETE FROM vr_compiled_rules WHERE rule_set_key = ${keySql} AND compiled_rule_id NOT IN (${compiledIdsIn});`
        : `DELETE FROM vr_compiled_rules WHERE rule_set_key = ${keySql};`,
    ];

    if (blockRows.length > 0) {
      const vals = blockRows
        .map(
          b =>
            `  (${keySql}, ${sqlStr(b.id)}, ${sqlStr(b.kind)}, ${b.fieldId ? sqlStr(b.fieldId) : 'NULL'}, ${b.op ? sqlStr(b.op) : 'NULL'}, ${b.val !== null ? sqlStr(b.val) : 'NULL'}, ${b.compareMode ? sqlStr(b.compareMode) : 'NULL'}, ${b.compareFieldId ? sqlStr(b.compareFieldId) : 'NULL'}, ${b.comb ? sqlStr(b.comb) : 'NULL'}, ${b.neg ? 'TRUE' : 'FALSE'}, ${b.effType ? sqlStr(b.effType) : 'NULL'}, ${b.effVal !== null ? sqlStr(b.effVal) : 'NULL'}, ${b.effMsg ? sqlStr(b.effMsg) : 'NULL'}, ${b.isEnabled ? 'TRUE' : 'FALSE'}, ${b.priority}, ${b.onlyIfEmpty ? 'TRUE' : 'FALSE'}, ${b.resetOnFalse ? 'TRUE' : 'FALSE'}, ${b.label ? sqlStr(b.label) : 'NULL'}, ${b.x}, ${b.y})`
        )
        .join(',\n');
      lines.push(
        ``,
        `INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,
        `VALUES\n${vals}`,
        `ON CONFLICT (rule_set_key, block_id) DO UPDATE SET`,
        `  block_kind = EXCLUDED.block_kind, field_id = EXCLUDED.field_id, operator = EXCLUDED.operator,`,
        `  compare_value = EXCLUDED.compare_value, compare_mode = EXCLUDED.compare_mode, compare_field_id = EXCLUDED.compare_field_id,`,
        `  combinator = EXCLUDED.combinator, negate_flag = EXCLUDED.negate_flag, effect_type = EXCLUDED.effect_type,`,
        `  effect_value = EXCLUDED.effect_value, effect_message = EXCLUDED.effect_message, is_enabled = EXCLUDED.is_enabled,`,
        `  priority = EXCLUDED.priority, only_if_empty = EXCLUDED.only_if_empty, reset_on_false = EXCLUDED.reset_on_false,`,
        `  label = EXCLUDED.label, pos_x = EXCLUDED.pos_x, pos_y = EXCLUDED.pos_y;`
      );
    }

    if (doc.edges.length > 0) {
      const vals = doc.edges
        .map(e => `  (${keySql}, ${sqlStr(e.id)}, ${sqlStr(e.fromNodeId)}, ${sqlStr(e.toNodeId)})`)
        .join(',\n');
      lines.push(
        ``,
        `INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,
        `VALUES\n${vals}`,
        `ON CONFLICT (rule_set_key, edge_id) DO UPDATE SET`,
        `  from_block_id = EXCLUDED.from_block_id, to_block_id = EXCLUDED.to_block_id;`
      );
    }

    if (compiled.length > 0) {
      const vals = compiled
        .map(
          c =>
            `  (${keySql}, ${sqlStr(c.compiledId)}, ${sqlStr(c.targetFieldId)}, ${sqlStr(c.effectType)}, ${c.effectValue !== null ? sqlStr(c.effectValue) : 'NULL'}, ${sqlStr(c.conditionExprJson)}::jsonb, ${sqlStr(c.englishSummary)}, ${c.effectMessage ? sqlStr(c.effectMessage) : 'NULL'}, ${c.priority}, ${c.isActive ? 'TRUE' : 'FALSE'})`
        )
        .join(',\n');
      lines.push(
        ``,
        `INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,
        `VALUES\n${vals}`,
        `ON CONFLICT (rule_set_key, compiled_rule_id) DO UPDATE SET`,
        `  target_field_id = EXCLUDED.target_field_id, effect_type = EXCLUDED.effect_type, effect_value = EXCLUDED.effect_value,`,
        `  condition_expr_json = EXCLUDED.condition_expr_json, english_summary = EXCLUDED.english_summary,`,
        `  effect_message = EXCLUDED.effect_message, priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;`
      );
    }

    lines.push(
      ``,
      `COMMIT;`,
      ``,
      `SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${keySql} ORDER BY priority;`
    );
    return lines.join('\n');
  }

  // MySQL
  const blockIdsIn = blockRows.map(b => sqlStr(b.id)).join(', ');
  const edgeIdsIn = doc.edges.map(e => sqlStr(e.id)).join(', ');
  const compiledIdsIn = compiled.map(c => sqlStr(c.compiledId)).join(', ');

  const lines: string[] = [
    `-- ============================================================================`,
    `-- Dynamic Save / Update Query (INSERT ... ON DUPLICATE KEY UPDATE) for: ${doc.name}`,
    `-- Nodes: ${doc.nodes.length} | Wires: ${doc.edges.length} | Compiled Rules: ${compiled.length}`,
    `-- ============================================================================`,
    `START TRANSACTION;`,
    ``,
    `INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,
    `VALUES (${keySql}, ${sqlStr(doc.name)}, ${doc.version}, ${fieldsJsonSql}, ${scenariosJsonSql})`,
    `ON DUPLICATE KEY UPDATE`,
    `  name = VALUES(name),`,
    `  version = version + 1,`,
    `  schema_fields_json = VALUES(schema_fields_json),`,
    `  scenarios_json = VALUES(scenarios_json);`,
    ``,
    doc.edges.length
      ? `DELETE FROM vr_rule_edges WHERE rule_set_key = ${keySql} AND edge_id NOT IN (${edgeIdsIn});`
      : `DELETE FROM vr_rule_edges WHERE rule_set_key = ${keySql};`,
    blockRows.length
      ? `DELETE FROM vr_rule_blocks WHERE rule_set_key = ${keySql} AND block_id NOT IN (${blockIdsIn});`
      : `DELETE FROM vr_rule_blocks WHERE rule_set_key = ${keySql};`,
    compiled.length
      ? `DELETE FROM vr_compiled_rules WHERE rule_set_key = ${keySql} AND compiled_rule_id NOT IN (${compiledIdsIn});`
      : `DELETE FROM vr_compiled_rules WHERE rule_set_key = ${keySql};`,
  ];

  if (blockRows.length > 0) {
    const vals = blockRows
      .map(
        b =>
          `  (${keySql}, ${sqlStr(b.id)}, ${sqlStr(b.kind)}, ${b.fieldId ? sqlStr(b.fieldId) : 'NULL'}, ${b.op ? sqlStr(b.op) : 'NULL'}, ${b.val !== null ? sqlStr(b.val) : 'NULL'}, ${b.compareMode ? sqlStr(b.compareMode) : 'NULL'}, ${b.compareFieldId ? sqlStr(b.compareFieldId) : 'NULL'}, ${b.comb ? sqlStr(b.comb) : 'NULL'}, ${b.neg}, ${b.effType ? sqlStr(b.effType) : 'NULL'}, ${b.effVal !== null ? sqlStr(b.effVal) : 'NULL'}, ${b.effMsg ? sqlStr(b.effMsg) : 'NULL'}, ${b.isEnabled}, ${b.priority}, ${b.onlyIfEmpty}, ${b.resetOnFalse}, ${b.label ? sqlStr(b.label) : 'NULL'}, ${b.x}, ${b.y})`
      )
      .join(',\n');
    lines.push(
      ``,
      `INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,
      `VALUES\n${vals}`,
      `ON DUPLICATE KEY UPDATE`,
      `  block_kind = VALUES(block_kind), field_id = VALUES(field_id), operator = VALUES(operator),`,
      `  compare_value = VALUES(compare_value), compare_mode = VALUES(compare_mode), compare_field_id = VALUES(compare_field_id),`,
      `  combinator = VALUES(combinator), negate_flag = VALUES(negate_flag), effect_type = VALUES(effect_type),`,
      `  effect_value = VALUES(effect_value), effect_message = VALUES(effect_message), is_enabled = VALUES(is_enabled),`,
      `  priority = VALUES(priority), only_if_empty = VALUES(only_if_empty), reset_on_false = VALUES(reset_on_false),`,
      `  label = VALUES(label), pos_x = VALUES(pos_x), pos_y = VALUES(pos_y);`
    );
  }

  if (doc.edges.length > 0) {
    const vals = doc.edges
      .map(e => `  (${keySql}, ${sqlStr(e.id)}, ${sqlStr(e.fromNodeId)}, ${sqlStr(e.toNodeId)})`)
      .join(',\n');
    lines.push(
      ``,
      `INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,
      `VALUES\n${vals}`,
      `ON DUPLICATE KEY UPDATE`,
      `  from_block_id = VALUES(from_block_id), to_block_id = VALUES(to_block_id);`
    );
  }

  if (compiled.length > 0) {
    const vals = compiled
      .map(
        c =>
          `  (${keySql}, ${sqlStr(c.compiledId)}, ${sqlStr(c.targetFieldId)}, ${sqlStr(c.effectType)}, ${c.effectValue !== null ? sqlStr(c.effectValue) : 'NULL'}, ${sqlStr(c.conditionExprJson)}, ${sqlStr(c.englishSummary)}, ${c.effectMessage ? sqlStr(c.effectMessage) : 'NULL'}, ${c.priority}, ${c.isActive ? 1 : 0})`
      )
      .join(',\n');
    lines.push(
      ``,
      `INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,
      `VALUES\n${vals}`,
      `ON DUPLICATE KEY UPDATE`,
      `  target_field_id = VALUES(target_field_id), effect_type = VALUES(effect_type), effect_value = VALUES(effect_value),`,
      `  condition_expr_json = VALUES(condition_expr_json), english_summary = VALUES(english_summary),`,
      `  effect_message = VALUES(effect_message), priority = VALUES(priority), is_active = VALUES(is_active);`
    );
  }

  lines.push(
    ``,
    `COMMIT;`,
    ``,
    `SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${keySql} ORDER BY priority;`
  );
  return lines.join('\n');
}

function buildStoredProcedureBlock(dialect: SqlRuleDialect, sampleKey: string): string {
  const keySql = sqlStr(sampleKey);
  const multiExampleSql = sqlStr(`${sampleKey},secondary-rules`);

  if (dialect === 'sqlserver') {
    return `-- ============================================================================
-- API Endpoint Stored Procedure (SQL Server / T-SQL)
-- Supports fetching ONE rule set, MULTIPLE comma-separated rule sets, or ALL active rule sets
-- ============================================================================
CREATE OR ALTER PROCEDURE dbo.usp_GetValidationRules
  @RuleSetKeys   NVARCHAR(MAX) = NULL, -- e.g. NULL (all), 'my-rule' (one), 'rule-1,rule-2' (multiple)
  @OnlyActive    BIT           = 1,
  @IncludeGraph  BIT           = 1
AS
BEGIN
  SET NOCOUNT ON;

  DECLARE @HasFilter BIT = CASE
    WHEN @RuleSetKeys IS NOT NULL AND LEN(LTRIM(RTRIM(@RuleSetKeys))) > 0 THEN 1
    ELSE 0
  END;

  CREATE TABLE #RequestedKeys (
    rule_set_key NVARCHAR(120) NOT NULL PRIMARY KEY
  );

  IF @HasFilter = 1
  BEGIN
    INSERT INTO #RequestedKeys (rule_set_key)
    SELECT DISTINCT LTRIM(RTRIM(value))
    FROM STRING_SPLIT(@RuleSetKeys, ',')
    WHERE LTRIM(RTRIM(value)) <> '';
  END;

  -- Result Set 1: Matching Rule Set Metadata (supports 1 or multiple rule sets)
  SELECT
    rs.rule_set_key,
    rs.name,
    rs.version,
    rs.schema_fields_json,
    rs.scenarios_json,
    rs.is_active,
    rs.created_at,
    rs.updated_at
  FROM dbo.vr_rule_sets AS rs
  WHERE (@OnlyActive = 0 OR rs.is_active = 1)
    AND (@HasFilter = 0 OR EXISTS (
      SELECT 1 FROM #RequestedKeys AS rk WHERE rk.rule_set_key = rs.rule_set_key
    ))
  ORDER BY rs.rule_set_key;

  -- Result Set 2: Compiled Rules for Runtime / API Evaluation
  SELECT
    cr.rule_set_key,
    cr.compiled_rule_id,
    cr.target_field_id,
    cr.effect_type,
    cr.effect_value,
    cr.condition_expr_json,
    cr.english_summary,
    cr.effect_message,
    cr.priority,
    cr.is_active
  FROM dbo.vr_compiled_rules AS cr
  INNER JOIN dbo.vr_rule_sets AS rs ON rs.rule_set_key = cr.rule_set_key
  WHERE cr.is_active = 1
    AND (@OnlyActive = 0 OR rs.is_active = 1)
    AND (@HasFilter = 0 OR EXISTS (
      SELECT 1 FROM #RequestedKeys AS rk WHERE rk.rule_set_key = cr.rule_set_key
    ))
  ORDER BY cr.rule_set_key, cr.priority;

  IF @IncludeGraph = 1
  BEGIN
    -- Result Set 3: Visual Designer Blocks (to reload graph in UI)
    SELECT
      rb.rule_set_key,
      rb.block_id,
      rb.block_kind,
      rb.field_id,
      rb.operator,
      rb.compare_value,
      rb.compare_mode,
      rb.compare_field_id,
      rb.combinator,
      rb.negate_flag,
      rb.effect_type,
      rb.effect_value,
      rb.effect_message,
      rb.is_enabled,
      rb.priority,
      rb.only_if_empty,
      rb.reset_on_false,
      rb.label,
      rb.pos_x,
      rb.pos_y
    FROM dbo.vr_rule_blocks AS rb
    INNER JOIN dbo.vr_rule_sets AS rs ON rs.rule_set_key = rb.rule_set_key
    WHERE (@OnlyActive = 0 OR rs.is_active = 1)
      AND (@HasFilter = 0 OR EXISTS (
        SELECT 1 FROM #RequestedKeys AS rk WHERE rk.rule_set_key = rb.rule_set_key
      ))
    ORDER BY rb.rule_set_key, rb.block_id;

    -- Result Set 4: Visual Connection Wires
    SELECT
      re.rule_set_key,
      re.edge_id,
      re.from_block_id,
      re.to_block_id
    FROM dbo.vr_rule_edges AS re
    INNER JOIN dbo.vr_rule_sets AS rs ON rs.rule_set_key = re.rule_set_key
    WHERE (@OnlyActive = 0 OR rs.is_active = 1)
      AND (@HasFilter = 0 OR EXISTS (
        SELECT 1 FROM #RequestedKeys AS rk WHERE rk.rule_set_key = re.rule_set_key
      ))
    ORDER BY re.rule_set_key, re.edge_id;
  END;
END;
GO

-- API Endpoint Call Examples:
-- 1) Fetch ONE rule set:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = ${keySql}, @IncludeGraph = 1;
-- 2) Fetch MULTIPLE rule sets:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = ${multiExampleSql}, @IncludeGraph = 0;
-- 3) Fetch ALL active rule sets:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = NULL, @OnlyActive = 1, @IncludeGraph = 1;`;
  }

  if (dialect === 'postgresql') {
    return `-- ============================================================================
-- API Endpoint Function (PostgreSQL)
-- Supports fetching ONE rule set, MULTIPLE rule sets (TEXT[]), or ALL active rule sets
-- Returns 1 structured row per matching rule set (ready for JSON API responses)
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_get_validation_rules(
  p_rule_set_keys TEXT[]  DEFAULT NULL, -- NULL = all, ARRAY['key'] = one, ARRAY['k1','k2'] = multi
  p_only_active   BOOLEAN DEFAULT TRUE,
  p_include_graph BOOLEAN DEFAULT TRUE
)
RETURNS TABLE (
  rule_set_key        VARCHAR(120),
  name                VARCHAR(200),
  version             INTEGER,
  schema_fields_json  JSONB,
  is_active           BOOLEAN,
  updated_at          TIMESTAMPTZ,
  compiled_rules      JSONB,
  blocks              JSONB,
  edges               JSONB
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    rs.rule_set_key,
    rs.name,
    rs.version,
    rs.schema_fields_json,
    rs.is_active,
    rs.updated_at,
    COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'compiledRuleId', cr.compiled_rule_id,
          'targetFieldId', cr.target_field_id,
          'effectType', cr.effect_type,
          'effectValue', cr.effect_value,
          'conditionExpr', cr.condition_expr_json,
          'englishSummary', cr.english_summary,
          'effectMessage', cr.effect_message,
          'priority', cr.priority
        )
        ORDER BY cr.priority
      )
      FROM vr_compiled_rules cr
      WHERE cr.rule_set_key = rs.rule_set_key AND cr.is_active = TRUE
    ), '[]'::jsonb) AS compiled_rules,
    CASE WHEN p_include_graph THEN COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', rb.block_id,
          'kind', rb.block_kind,
          'fieldId', rb.field_id,
          'operator', rb.operator,
          'value', rb.compare_value,
          'compareMode', rb.compare_mode,
          'compareFieldId', rb.compare_field_id,
          'combinator', rb.combinator,
          'negate', rb.negate_flag,
          'effectType', rb.effect_type,
          'setValue', rb.effect_value,
          'message', rb.effect_message,
          'enabled', rb.is_enabled,
          'priority', rb.priority,
          'onlyIfEmpty', rb.only_if_empty,
          'resetOnFalse', rb.reset_on_false,
          'label', rb.label,
          'x', rb.pos_x,
          'y', rb.pos_y
        )
        ORDER BY rb.block_id
      )
      FROM vr_rule_blocks rb
      WHERE rb.rule_set_key = rs.rule_set_key
    ), '[]'::jsonb) ELSE '[]'::jsonb END AS blocks,
    CASE WHEN p_include_graph THEN COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', re.edge_id,
          'fromNodeId', re.from_block_id,
          'toNodeId', re.to_block_id
        )
        ORDER BY re.edge_id
      )
      FROM vr_rule_edges re
      WHERE re.rule_set_key = rs.rule_set_key
    ), '[]'::jsonb) ELSE '[]'::jsonb END AS edges
  FROM vr_rule_sets rs
  WHERE (NOT p_only_active OR rs.is_active = TRUE)
    AND (p_rule_set_keys IS NULL OR cardinality(p_rule_set_keys) = 0 OR rs.rule_set_key = ANY(p_rule_set_keys))
  ORDER BY rs.rule_set_key;
$$;

-- API Endpoint Call Examples:
-- 1) Fetch ONE rule set:
SELECT * FROM fn_get_validation_rules(ARRAY[${keySql}], TRUE, TRUE);
-- 2) Fetch MULTIPLE rule sets:
SELECT * FROM fn_get_validation_rules(ARRAY[${keySql}, 'secondary-rules'], TRUE, FALSE);
-- 3) Fetch ALL active rule sets:
SELECT * FROM fn_get_validation_rules(NULL, TRUE, TRUE);`;
  }

  return `-- ============================================================================
-- API Endpoint Stored Procedure (MySQL 8+)
-- Supports fetching ONE rule set, MULTIPLE comma-separated rule sets, or ALL active rule sets
-- ============================================================================
DROP PROCEDURE IF EXISTS sp_get_validation_rules;
DELIMITER $$
CREATE PROCEDURE sp_get_validation_rules(
  IN p_rule_set_keys  TEXT,       -- NULL or '' = all, 'key' = one, 'key1,key2' = multiple
  IN p_only_active    TINYINT(1), -- 1 = active only, 0 = include inactive
  IN p_include_graph  TINYINT(1)  -- 1 = return blocks + edges too, 0 = metadata + compiled rules only
)
BEGIN
  DECLARE v_keys TEXT DEFAULT REPLACE(IFNULL(p_rule_set_keys, ''), ' ', '');
  DECLARE v_has_filter TINYINT(1) DEFAULT IF(CHAR_LENGTH(v_keys) > 0, 1, 0);

  -- Result Set 1: Matching Rule Set Metadata (supports 1 or multiple rule sets)
  SELECT
    rs.rule_set_key,
    rs.name,
    rs.version,
    rs.schema_fields_json,
    rs.is_active,
    rs.created_at,
    rs.updated_at
  FROM vr_rule_sets rs
  WHERE (p_only_active = 0 OR rs.is_active = 1)
    AND (v_has_filter = 0 OR FIND_IN_SET(rs.rule_set_key, v_keys) > 0)
  ORDER BY rs.rule_set_key;

  -- Result Set 2: Compiled Rules for Runtime / API Evaluation
  SELECT
    cr.rule_set_key,
    cr.compiled_rule_id,
    cr.target_field_id,
    cr.effect_type,
    cr.effect_value,
    cr.condition_expr_json,
    cr.english_summary,
    cr.effect_message,
    cr.priority
  FROM vr_compiled_rules cr
  INNER JOIN vr_rule_sets rs ON rs.rule_set_key = cr.rule_set_key
  WHERE cr.is_active = 1
    AND (p_only_active = 0 OR rs.is_active = 1)
    AND (v_has_filter = 0 OR FIND_IN_SET(cr.rule_set_key, v_keys) > 0)
  ORDER BY cr.rule_set_key, cr.priority;

  IF p_include_graph = 1 THEN
    -- Result Set 3: Visual Designer Blocks
    SELECT
      rb.rule_set_key,
      rb.block_id,
      rb.block_kind,
      rb.field_id,
      rb.operator,
      rb.compare_value,
      rb.compare_mode,
      rb.compare_field_id,
      rb.combinator,
      rb.negate_flag,
      rb.effect_type,
      rb.effect_value,
      rb.effect_message,
      rb.is_enabled,
      rb.priority,
      rb.only_if_empty,
      rb.reset_on_false,
      rb.label,
      rb.pos_x,
      rb.pos_y
    FROM vr_rule_blocks rb
    INNER JOIN vr_rule_sets rs ON rs.rule_set_key = rb.rule_set_key
    WHERE (p_only_active = 0 OR rs.is_active = 1)
      AND (v_has_filter = 0 OR FIND_IN_SET(rb.rule_set_key, v_keys) > 0)
    ORDER BY rb.rule_set_key, rb.block_id;

    -- Result Set 4: Visual Connection Wires
    SELECT
      re.rule_set_key,
      re.edge_id,
      re.from_block_id,
      re.to_block_id
    FROM vr_rule_edges re
    INNER JOIN vr_rule_sets rs ON rs.rule_set_key = re.rule_set_key
    WHERE (p_only_active = 0 OR rs.is_active = 1)
      AND (v_has_filter = 0 OR FIND_IN_SET(re.rule_set_key, v_keys) > 0)
    ORDER BY re.rule_set_key, re.edge_id;
  END IF;
END$$
DELIMITER ;

-- API Endpoint Call Examples:
-- 1) Fetch ONE rule set:
CALL sp_get_validation_rules(${keySql}, 1, 1);
-- 2) Fetch MULTIPLE rule sets:
CALL sp_get_validation_rules(${multiExampleSql}, 1, 0);
-- 3) Fetch ALL active rule sets:
CALL sp_get_validation_rules(NULL, 1, 1);`;
}

/**
 * Generates dynamic SQL DDL (tables), INSERT/UPDATE (MERGE / ON CONFLICT / ON DUPLICATE KEY),
 * or API Stored Procedures (returning one, multiple, or all rules) directly from the visual graph.
 */
export function generateValidationSqlScript(doc: ValidationRuleDocument, options: SqlExportOptions): string {
  const key = (options.ruleSetKey || slugifyRuleSetKey(doc.name)).trim();
  const evalSummary = evaluateValidationRules(doc);
  void evalSummary;

  if (options.mode === 'ddl') {
    return buildDdlBlock(options.dialect);
  }
  if (options.mode === 'upsert') {
    return buildUpsertBlock(doc, options.dialect, key);
  }
  if (options.mode === 'sp') {
    return buildStoredProcedureBlock(options.dialect, key);
  }
  return `${buildDdlBlock(options.dialect)}\n\n${buildUpsertBlock(doc, options.dialect, key)}`;
}

/**
 * Generates a drop-in, zero-dependency generic Angular Injectable service (`@Injectable({ providedIn: 'root' })`)
 * supporting Reactive `FormGroup`, `required`, `disabled`, `hidden`, and nested AND/OR rule graphs.
 */
export function generateAngularRuleServiceCode(
  doc: ValidationRuleDocument,
  options?: AngularServiceExportOptions
): string {
  const className = (options?.serviceName || 'DynamicValidationRuleService').replace(/[^a-zA-Z0-9_]/g, '') || 'DynamicValidationRuleService';
  const includePreset = options?.includePresetRules !== false;
  const presetBlock = includePreset
    ? `\n/** Exported rule graph ready to load or seed from your API/DB */\nexport const DEFAULT_VALIDATION_RULE_SET: ValidationRuleDocument = ${serializeValidationDoc(doc)};\n`
    : '';

  return `import { DestroyRef, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormGroup, ValidatorFn, Validators } from '@angular/forms';

export type RuleFieldType = 'string' | 'number' | 'integer' | 'boolean' | 'enum' | 'date' | 'array';
export type RuleOperator =
  | 'equals' | 'notEquals' | 'in' | 'notIn' | 'contains'
  | 'gt' | 'gte' | 'lt' | 'lte'
  | 'isEmpty' | 'isNotEmpty' | 'isTrue' | 'isFalse' | 'matchesRegex';
export type RuleEffectKind =
  | 'required' | 'disabled' | 'hidden' | 'setValue' | 'clearValue' | 'customError' | 'min' | 'max' | 'pattern';
export type ValidationBlockKind = 'condition' | 'group' | 'effect' | 'target';

export interface RuleFieldDef {
  id: string;
  name: string;
  label: string;
  type: RuleFieldType;
  required?: boolean;
  enumValues?: string[];
  defaultValue?: unknown;
}

export interface ValidationBlockNode {
  id: string;
  kind: ValidationBlockKind;
  x: number;
  y: number;
  condition?: { fieldId: string; operator: RuleOperator; value: string; compareMode?: 'constant' | 'field'; compareFieldId?: string };
  group?: { combinator: 'AND' | 'OR'; negate?: boolean; label?: string };
  effect?: { effectType: RuleEffectKind; setValue?: string; message?: string; enabled?: boolean; priority?: number; onlyIfEmpty?: boolean; resetOnFalse?: boolean };
  target?: { fieldId: string };
}

export interface ValidationEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
}

export interface ValidationRuleDocument {
  version: number;
  name: string;
  fields: RuleFieldDef[];
  nodes: ValidationBlockNode[];
  edges: ValidationEdge[];
  testValues?: Record<string, unknown>;
}

export interface FieldRuleState {
  fieldId: string;
  required: boolean;
  disabled: boolean;
  hidden: boolean;
  hasValueOverride: boolean;
  assignedValue?: unknown;
  onlyIfEmpty?: boolean;
  resetOnFalse?: boolean;
  minValue?: number;
  maxValue?: number;
  pattern?: string;
  customErrors: string[];
  messages: string[];
  conflict: boolean;
}

export interface RuleEvaluationResult {
  nodeStates: Record<string, boolean>;
  fieldStates: Record<string, FieldRuleState>;
  arrayRowStates?: Record<string, Array<Record<string, FieldRuleState>>>;
  hiddenFields: Record<string, boolean>;
  requiredFields: Record<string, boolean>;
  disabledFields: Record<string, boolean>;
  assignedValues: Record<string, unknown>;
  messages: Record<string, string[]>;
}
${presetBlock}
/**
 * Generic Angular Validation Rule Engine Service.
 *
 * Example usage in any Angular component:
 * \`\`\`ts
 * ruleState?: RuleEvaluationResult;
 * ngOnInit() {
 *   this.ruleState = this.ruleEngine.watchFormGroup(this.form, ruleDocFromDb, this.destroyRef);
 * }
 * // In template: @if (!ruleState?.hiddenFields?.['vatNumber']) { ... }
 * \`\`\`
 */
@Injectable({ providedIn: 'root' })
export class ${className} {
  private readonly baseValidators = new WeakMap<AbstractControl, ValidatorFn | null>();
  private readonly restoreValues = new WeakMap<AbstractControl, { value: unknown; resetOnFalse: boolean }>();

  /** Evaluates a ValidationRuleDocument against plain form values cleanly (cycle-safe, supports setValue/clearValue). */
  evaluate(doc: ValidationRuleDocument, rawValues: Record<string, unknown>): RuleEvaluationResult {
    const rootResult = this.evaluateMap(doc, rawValues);
    const wildcards = doc.fields
      .map(f => ({ fieldId: f.id, parsed: this.parseArrayPath(f.id) }))
      .filter((x): x is { fieldId: string; parsed: { arrayKey: string; itemPath: string } } => Boolean(x.parsed));

    if (wildcards.length > 0) {
      const arrayRowStates: Record<string, Array<Record<string, FieldRuleState>>> = {};
      const keys = Array.from(new Set(wildcards.map(w => w.parsed.arrayKey)));
      for (const arrayKey of keys) {
        const arrVal = this.readFieldValue(rawValues, arrayKey);
        if (!Array.isArray(arrVal)) continue;
        const scopedWildcards = wildcards.filter(w => w.parsed.arrayKey === arrayKey);
        arrayRowStates[arrayKey] = arrVal.map(item => {
          const rowObj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          const rowValues: Record<string, unknown> = { ...rawValues };
          for (const sw of scopedWildcards) {
            rowValues[sw.fieldId] = this.readFieldValue(rowObj, sw.parsed.itemPath);
          }
          const rowEval = this.evaluateMap(doc, rowValues);
          const map: Record<string, FieldRuleState> = {};
          for (const sw of scopedWildcards) {
            if (rowEval.fieldStates[sw.fieldId]) map[sw.fieldId] = rowEval.fieldStates[sw.fieldId];
          }
          return map;
        });
      }
      if (Object.keys(arrayRowStates).length > 0) {
        return { ...rootResult, arrayRowStates };
      }
    }
    return rootResult;
  }

  private evaluateMap(doc: ValidationRuleDocument, rawValues: Record<string, unknown>): RuleEvaluationResult {
    const fieldById = new Map(doc.fields.map(f => [f.id, f]));
    const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
    const incoming = new Map<string, string[]>();
    for (const n of doc.nodes) incoming.set(n.id, []);
    for (const e of doc.edges) {
      if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) {
        incoming.get(e.toNodeId)!.push(e.fromNodeId);
      }
    }

    let effectiveValues: Record<string, unknown> = { ...rawValues };
    let nodeStates: Record<string, boolean> = {};
    let fieldStates: Record<string, FieldRuleState> = {};
    const hiddenFields: Record<string, boolean> = {};
    const requiredFields: Record<string, boolean> = {};
    const disabledFields: Record<string, boolean> = {};
    const assignedValues: Record<string, unknown> = {};
    const messages: Record<string, string[]> = {};

    for (let pass = 0; pass < 3; pass++) {
      nodeStates = {};
      const evalNode = (nodeId: string, stack = new Set<string>()): boolean => {
        if (nodeId in nodeStates) return nodeStates[nodeId];
        if (stack.has(nodeId)) return false;

        const node = nodeById.get(nodeId);
        if (!node) return false;
        const nextStack = new Set(stack);
        nextStack.add(nodeId);
        const parents = incoming.get(nodeId) ?? [];

        let result = false;
        if (node.kind === 'condition' && node.condition) {
          result = this.evalCondition(node.condition, effectiveValues, fieldById.get(node.condition.fieldId));
        } else if (node.kind === 'group' && node.group) {
          if (parents.length > 0) {
            const base = node.group.combinator === 'AND'
              ? parents.every(pid => evalNode(pid, nextStack))
              : parents.some(pid => evalNode(pid, nextStack));
            result = node.group.negate ? !base : base;
          }
        } else if (node.kind === 'effect') {
          result = node.effect?.enabled !== false && parents.some(pid => evalNode(pid, nextStack));
        } else if (node.kind === 'target') {
          result = parents.some(pid => evalNode(pid, nextStack));
        }

        nodeStates[nodeId] = result;
        return result;
      };

      for (const n of doc.nodes) evalNode(n.id);

      fieldStates = {};
      for (const f of doc.fields) {
        const req = Boolean(f.required);
        fieldStates[f.id] = { fieldId: f.id, required: req, disabled: false, hidden: false, hasValueOverride: false, customErrors: [], messages: [], conflict: false };
        requiredFields[f.id] = req;
        disabledFields[f.id] = false;
        hiddenFields[f.id] = false;
        delete assignedValues[f.id];
        messages[f.id] = [];
      }

      const nextEffectiveValues: Record<string, unknown> = { ...rawValues };
      const sortedEffects = doc.nodes
        .filter(n => n.kind === 'effect' && Boolean(n.effect) && nodeStates[n.id])
        .sort((a, b) => (a.effect?.priority ?? 100) - (b.effect?.priority ?? 100));
      for (const n of sortedEffects) {
        if (!n.effect) continue;
        const targets = doc.edges
          .filter(e => e.fromNodeId === n.id)
          .map(e => nodeById.get(e.toNodeId))
          .filter((t): t is ValidationBlockNode => Boolean(t?.kind === 'target' && t.target));

        for (const t of targets) {
          const fid = t.target!.fieldId;
          const targetField = fieldById.get(fid);
          const st = fieldStates[fid] ?? (fieldStates[fid] = {
            fieldId: fid, required: false, disabled: false, hidden: false, hasValueOverride: false, customErrors: [], messages: [], conflict: false,
          });
          if (n.effect.effectType === 'required') st.required = requiredFields[fid] = true;
          if (n.effect.effectType === 'disabled') st.disabled = disabledFields[fid] = true;
          if (n.effect.effectType === 'hidden') st.hidden = hiddenFields[fid] = true;
          if (n.effect.effectType === 'min') {
            const minN = Number(n.effect.setValue);
            if (Number.isFinite(minN)) st.minValue = minN;
          }
          if (n.effect.effectType === 'max') {
            const maxN = Number(n.effect.setValue);
            if (Number.isFinite(maxN)) st.maxValue = maxN;
          }
          if (n.effect.effectType === 'pattern' && n.effect.setValue) {
            st.pattern = n.effect.setValue;
          }
          if (n.effect.effectType === 'customError') {
            const errMsg = n.effect.message?.trim() || n.effect.setValue?.trim() || 'Custom validation failed.';
            if (!st.customErrors.includes(errMsg)) st.customErrors.push(errMsg);
          }
          if (n.effect.effectType === 'setValue') {
            const rawCur = this.readFieldValue(rawValues, fid);
            const isEmptyCur = rawCur === undefined || rawCur === null || String(rawCur).trim() === '';
            if (!n.effect.onlyIfEmpty || isEmptyCur) {
              const val = this.parseTypedValue(n.effect.setValue, targetField);
              st.hasValueOverride = true;
              st.onlyIfEmpty = Boolean(n.effect.onlyIfEmpty);
              st.resetOnFalse = Boolean(n.effect.resetOnFalse);
              st.assignedValue = val;
              assignedValues[fid] = val;
              nextEffectiveValues[fid] = val;
            }
          }
          if (n.effect.effectType === 'clearValue') {
            const cleared = targetField?.type === 'boolean' ? false : targetField?.type === 'array' ? [] : '';
            st.hasValueOverride = true;
            st.resetOnFalse = Boolean(n.effect.resetOnFalse);
            st.assignedValue = cleared;
            assignedValues[fid] = cleared;
            nextEffectiveValues[fid] = cleared;
          }
          if (n.effect.effectType !== 'customError' && n.effect.message?.trim() && !st.messages.includes(n.effect.message.trim())) {
            st.messages.push(n.effect.message.trim());
            messages[fid] = st.messages;
          }
          st.conflict = st.required && (st.hidden || st.disabled);
        }
      }

      if (JSON.stringify(nextEffectiveValues) === JSON.stringify(effectiveValues)) break;
      effectiveValues = nextEffectiveValues;
    }

    return { nodeStates, fieldStates, hiddenFields, requiredFields, disabledFields, assignedValues, messages };
  }

  /** Applies evaluated required, disabled, validators & setValue/clearValue states onto an Angular FormGroup (including nested groups and FormArray wildcard paths). */
  applyToFormGroup(form: FormGroup, doc: ValidationRuleDocument): RuleEvaluationResult {
    const rawValues = form.getRawValue() as Record<string, unknown>;
    const res = this.evaluate(doc, rawValues);

    for (const [fieldId, st] of Object.entries(res.fieldStates)) {
      if (this.parseArrayPath(fieldId)) continue;
      const ctrl = form.get(fieldId);
      if (ctrl) this.applyStateToControl(ctrl, st);
    }

    if (res.arrayRowStates) {
      for (const [arrayKey, rows] of Object.entries(res.arrayRowStates)) {
        const arrCtrl = form.get(arrayKey);
        if (!(arrCtrl instanceof FormArray)) continue;
        rows.forEach((rowMap, rowIdx) => {
          const rowGroup = arrCtrl.at(rowIdx);
          if (!rowGroup) return;
          for (const [fieldId, st] of Object.entries(rowMap)) {
            const parsed = this.parseArrayPath(fieldId);
            if (!parsed) continue;
            const ctrl = rowGroup.get(parsed.itemPath);
            if (ctrl) this.applyStateToControl(ctrl, st);
          }
        });
      }
    }

    return res;
  }

  private applyStateToControl(ctrl: AbstractControl, st: FieldRuleState): void {
    if (!this.baseValidators.has(ctrl)) {
      this.baseValidators.set(ctrl, ctrl.validator ?? null);
    }
    const base = this.baseValidators.get(ctrl) ?? null;

    if (st.hasValueOverride) {
      if (!this.restoreValues.has(ctrl)) {
        this.restoreValues.set(ctrl, { value: ctrl.value, resetOnFalse: Boolean(st.resetOnFalse) });
      }
      if (ctrl.value !== st.assignedValue) {
        ctrl.setValue(st.assignedValue, { emitEvent: false });
      }
    } else if (this.restoreValues.has(ctrl)) {
      const snap = this.restoreValues.get(ctrl)!;
      this.restoreValues.delete(ctrl);
      if (snap.resetOnFalse && ctrl.value !== snap.value) {
        ctrl.setValue(snap.value, { emitEvent: false });
      }
    }

    if (st.disabled) {
      if (ctrl.enabled) ctrl.disable({ emitEvent: false });
    } else {
      if (ctrl.disabled) ctrl.enable({ emitEvent: false });
    }

    const fns: ValidatorFn[] = [];
    if (base) fns.push(base);
    if (st.required) fns.push(Validators.required);
    if (st.minValue !== undefined) fns.push(Validators.min(st.minValue));
    if (st.maxValue !== undefined) fns.push(Validators.max(st.maxValue));
    if (st.pattern) fns.push(Validators.pattern(st.pattern));
    if (st.customErrors.length > 0) {
      const errs = [...st.customErrors];
      fns.push(() => ({ validationRuleError: errs }));
    }
    ctrl.setValidators(fns.length > 0 ? Validators.compose(fns) : null);
    ctrl.updateValueAndValidity({ emitEvent: false });
  }

  private parseArrayPath(fieldId: string): { arrayKey: string; itemPath: string } | null {
    const m = fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
    return m ? { arrayKey: m[1], itemPath: m[2] } : null;
  }

  private readFieldValue(values: Record<string, unknown>, fieldId: string): unknown {
    if (fieldId in values) return values[fieldId];
    if (!fieldId.includes('.')) return undefined;
    let cur: unknown = values;
    for (const part of fieldId.split('.').filter(Boolean)) {
      if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
      cur = (cur as Record<string, unknown>)[part];
    }
    return cur;
  }

  /** Watches form.valueChanges reactively and invokes \`onEvaluated\` whenever effective field states update. */
  watchFormGroup(
    form: FormGroup,
    doc: ValidationRuleDocument,
    destroyRef: DestroyRef,
    onEvaluated?: (result: RuleEvaluationResult) => void
  ): RuleEvaluationResult {
    const initial = this.applyToFormGroup(form, doc);
    onEvaluated?.(initial);
    form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => {
      onEvaluated?.(this.applyToFormGroup(form, doc));
    });
    return initial;
  }

  private parseTypedValue(raw: string | undefined, field?: RuleFieldDef): unknown {
    const s = raw ?? '';
    if (!field) return s;
    if (field.type === 'boolean') return s.trim().toLowerCase() === 'true' || s.trim() === '1';
    if (field.type === 'number' || field.type === 'integer') {
      const n = Number(s);
      return s.trim() !== '' && Number.isFinite(n) ? (field.type === 'integer' ? Math.trunc(n) : n) : s;
    }
    return s;
  }

  private evalCondition(
    cond: NonNullable<ValidationBlockNode['condition']>,
    values: Record<string, unknown>,
    field?: RuleFieldDef
  ): boolean {
    const actual = this.readFieldValue(values, cond.fieldId);
    const expected = cond.compareMode === 'field' && cond.compareFieldId
      ? String(this.readFieldValue(values, cond.compareFieldId) ?? '')
      : (cond.value ?? '');
    const isBlank = actual === undefined || actual === null || (typeof actual === 'string' && actual.trim() === '') || (Array.isArray(actual) && actual.length === 0);

    switch (cond.operator) {
      case 'isEmpty': return isBlank;
      case 'isNotEmpty': return !isBlank;
      case 'isTrue': return actual === true || String(actual).toLowerCase() === 'true';
      case 'isFalse': return actual === false || actual === undefined || String(actual).toLowerCase() === 'false';
      case 'equals': return String(actual ?? '').trim().toLowerCase() === expected.trim().toLowerCase();
      case 'notEquals': return String(actual ?? '').trim().toLowerCase() !== expected.trim().toLowerCase();
      case 'in':
      case 'notIn': {
        const list = expected.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
        const match = Array.isArray(actual)
          ? actual.some(x => list.includes(String(x).trim().toLowerCase()))
          : list.includes(String(actual ?? '').trim().toLowerCase());
        return cond.operator === 'in' ? match : !match;
      }
      case 'contains':
        return Boolean(expected.trim()) && String(actual ?? '').toLowerCase().includes(expected.trim().toLowerCase());
      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        const a = typeof actual === 'number' ? actual : Number(actual);
        const b = Number(expected);
        if (!Number.isFinite(a) || !Number.isFinite(b) || field?.type === 'boolean') return false;
        return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
      }
      case 'matchesRegex':
        try { return new RegExp(expected).test(String(actual ?? '')); } catch { return false; }
    }
  }
}
`;
}

/**
 * Compiles C# boolean expressions from the visual condition AST and generates
 * runnable .NET validation code (`IValidatableObject` or `FluentValidation`).
 */
function toCSharpPropName(rawId: string): string {
  const cleaned = rawId
    .replace(/\[\*\]/g, 'Item')
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '');
  const base = cleaned || 'Field';
  const safe = /^[0-9]/.test(base) ? `Field${base}` : base;
  return safe.charAt(0).toUpperCase() + safe.slice(1);
}

function csStr(value: string | undefined | null): string {
  return JSON.stringify(value ?? '');
}

function astToCSharpExpr(
  ast: CompiledAstNode,
  propByFieldId: Map<string, string>,
  fieldById: Map<string, RuleFieldDef>
): string {
  if (ast.kind === 'unwired') return 'false';
  if (ast.kind === 'group') {
    const children = (ast.children ?? []).map(c => astToCSharpExpr(c, propByFieldId, fieldById));
    if (children.length === 0) return 'false';
    const joiner = ast.combinator === 'AND' ? ' && ' : ' || ';
    const inner = children.length === 1 ? children[0] : `(${children.join(joiner)})`;
    return ast.negate ? `!(${inner})` : inner;
  }

  const fid = ast.fieldId ?? '';
  const prop = propByFieldId.get(fid) ?? toCSharpPropName(fid);
  const lhs = `dto.${prop}`;
  const isFieldCmp = ast.compareMode === 'field' && Boolean(ast.compareFieldId);
  const rhsProp = isFieldCmp ? (propByFieldId.get(ast.compareFieldId!) ?? toCSharpPropName(ast.compareFieldId!)) : '';
  const rhsExpr = isFieldCmp ? `dto.${rhsProp}` : csStr(ast.value);
  const fType = fieldById.get(fid)?.type;

  switch (ast.operator) {
    case 'isEmpty':
      return `IsBlank(${lhs})`;
    case 'isNotEmpty':
      return `!IsBlank(${lhs})`;
    case 'isTrue':
      return `EqualsTrue(${lhs})`;
    case 'isFalse':
      return `!EqualsTrue(${lhs})`;
    case 'equals':
      return fType === 'number' || fType === 'integer'
        ? `CompareDec(${lhs}, ${rhsExpr}) == 0`
        : `TextEq(${lhs}, ${rhsExpr})`;
    case 'notEquals':
      return fType === 'number' || fType === 'integer'
        ? `CompareDec(${lhs}, ${rhsExpr}) != 0`
        : `!TextEq(${lhs}, ${rhsExpr})`;
    case 'in':
      return `MatchesList(${lhs}, ${rhsExpr})`;
    case 'notIn':
      return `!MatchesList(${lhs}, ${rhsExpr})`;
    case 'contains':
      return `ContainsText(${lhs}, ${rhsExpr})`;
    case 'gt':
      return `CompareDec(${lhs}, ${rhsExpr}) > 0`;
    case 'gte':
      return `CompareDec(${lhs}, ${rhsExpr}) >= 0`;
    case 'lt':
      return `CompareDec(${lhs}, ${rhsExpr}) < 0`;
    case 'lte':
      return `CompareDec(${lhs}, ${rhsExpr}) <= 0`;
    case 'matchesRegex':
      return `(!IsBlank(${lhs}) && Regex.IsMatch(${lhs}?.ToString() ?? "", ${rhsExpr}))`;
    default:
      return 'false';
  }
}

/** Exports matching backend validators in C# (.NET IValidatableObject or FluentValidation) or Node/TypeScript. */
export function generateServerValidatorCode(
  doc: ValidationRuleDocument,
  options: { target: 'csharp' | 'typescript'; className?: string; csharpStyle?: 'validatable' | 'fluent' }
): string {
  const summaries = buildPlainEnglishRuleList(doc);
  const baseName = (options.className || slugifyRuleSetKey(doc.name).replace(/[^A-Za-z0-9]/g, '') || 'OrderPayload');
  const pascal = baseName.charAt(0).toUpperCase() + baseName.slice(1);

  if (options.target === 'csharp') {
    const fieldById = new Map(doc.fields.map(f => [f.id, f]));
    const propByFieldId = new Map<string, string>();
    const usedProps = new Set<string>();
    for (const f of doc.fields) {
      let prop = toCSharpPropName(f.id);
      if (usedProps.has(prop)) prop = `${prop}${usedProps.size + 1}`;
      usedProps.add(prop);
      propByFieldId.set(f.id, prop);
    }

    const props = doc.fields
      .map(f => {
        const csType = f.type === 'boolean' ? 'bool?' : f.type === 'integer' ? 'long?' : f.type === 'number' ? 'decimal?' : 'string?';
        return `    public ${csType} ${propByFieldId.get(f.id)} { get; set; }`;
      })
      .join('\n');

    const rulesComments = summaries
      .map((s, i) => `        // Rule ${i + 1}: ${s.sentence}`)
      .join('\n');

    const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
    const wiredRules: Array<{
      index: number;
      priority: number;
      enabled: boolean;
      effectType: RuleEffectKind;
      setValue: string;
      message: string;
      targetFieldId: string;
      targetLabel: string;
      targetProp: string;
      condExpr: string;
      sentence: string;
    }> = [];

    let rIdx = 0;
    for (const edge of doc.edges) {
      const eff = nodeById.get(edge.fromNodeId);
      const tgt = nodeById.get(edge.toNodeId);
      if (!eff || eff.kind !== 'effect' || !eff.effect || !tgt || tgt.kind !== 'target' || !tgt.target) continue;
      const ast = buildConditionAst(eff.id, doc);
      const condExpr = astToCSharpExpr(ast, propByFieldId, fieldById);
      const fid = tgt.target.fieldId;
      const tLabel = fieldById.get(fid)?.label ?? fid;
      const targetProp = propByFieldId.get(fid) ?? toCSharpPropName(fid);
      const condEnglish = buildPlainEnglishExpression(eff.id, doc);
      wiredRules.push({
        index: rIdx++,
        priority: eff.effect.priority ?? 100,
        enabled: eff.effect.enabled !== false,
        effectType: eff.effect.effectType,
        setValue: eff.effect.setValue ?? '',
        message: eff.effect.message?.trim() ?? '',
        targetFieldId: fid,
        targetLabel: tLabel,
        targetProp,
        condExpr,
        sentence: `When ${condEnglish} -> ${eff.effect.effectType} ${tLabel}`,
      });
    }
    wiredRules.sort((a, b) => a.priority - b.priority || a.index - b.index);

    const visibilityLines: string[] = [];
    const valueLines: string[] = [];
    const validationLines: string[] = [];

    for (const r of wiredRules) {
      const condVar = `cond_${r.index}`;
      if (!r.enabled) {
        validationLines.push(`        // [MUTED Prio ${r.priority}] ${r.sentence}`);
        continue;
      }
      if (r.effectType === 'hidden') {
        visibilityLines.push(`        if (${r.condExpr}) hiddenFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (r.effectType === 'disabled') {
        visibilityLines.push(`        if (${r.condExpr}) disabledFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (r.effectType === 'setValue') {
        const tf = fieldById.get(r.targetFieldId);
        const lit = tf?.type === 'boolean'
          ? (r.setValue.trim().toLowerCase() === 'true' ? 'true' : 'false')
          : tf?.type === 'integer'
            ? `${Math.trunc(Number(r.setValue) || 0)}L`
            : tf?.type === 'number'
              ? `${Number(r.setValue) || 0}m`
              : csStr(r.setValue);
        valueLines.push(`        // [Prio ${r.priority}] ${r.sentence}\n        if (${r.condExpr}) dto.${r.targetProp} = ${lit};`);
      } else if (r.effectType === 'clearValue') {
        valueLines.push(`        // [Prio ${r.priority}] ${r.sentence}\n        if (${r.condExpr}) dto.${r.targetProp} = null;`);
      } else if (r.effectType === 'required') {
        const msg = r.message || `${r.targetLabel} is required.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        var ${condVar} = ${r.condExpr};\n        if (${condVar} && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && IsBlank(dto.${r.targetProp}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (r.effectType === 'min') {
        const minNum = Number(r.setValue);
        const minLit = Number.isFinite(minNum) ? `${minNum}m` : '0m';
        const msg = r.message || `${r.targetLabel} must be >= ${Number.isFinite(minNum) ? minNum : 0}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${r.condExpr}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && CompareDec(dto.${r.targetProp}, ${minLit}) < 0)\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (r.effectType === 'max') {
        const maxNum = Number(r.setValue);
        const maxLit = Number.isFinite(maxNum) ? `${maxNum}m` : '0m';
        const msg = r.message || `${r.targetLabel} must be <= ${Number.isFinite(maxNum) ? maxNum : 0}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${r.condExpr}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && CompareDec(dto.${r.targetProp}, ${maxLit}) > 0)\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (r.effectType === 'pattern') {
        const msg = r.message || `${r.targetLabel} does not match pattern /${r.setValue}/.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${r.condExpr}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && !Regex.IsMatch(dto.${r.targetProp}?.ToString() ?? "", ${csStr(r.setValue)}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (r.effectType === 'customError') {
        const msg = r.message || r.setValue || `Validation failed for ${r.targetLabel}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${r.condExpr}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      }
    }

    const fluentRules = wiredRules
      .filter(r => r.enabled && ['required', 'min', 'max', 'pattern', 'customError'].includes(r.effectType))
      .map(r => {
        if (r.effectType === 'required') {
          return `        RuleFor(x => x.${r.targetProp}).NotEmpty().WithMessage(${csStr(r.message || `${r.targetLabel} is required.`)}).When(dto => ${r.condExpr});`;
        }
        if (r.effectType === 'min') {
          const minNum = Number(r.setValue);
          const minLit = Number.isFinite(minNum) ? `${minNum}m` : '0m';
          return `        RuleFor(x => x.${r.targetProp}).Must(v => v == null || CompareDec(v, ${minLit}) >= 0).WithMessage(${csStr(r.message || `${r.targetLabel} must be >= ${Number.isFinite(minNum) ? minNum : 0}.`)}).When(dto => ${r.condExpr});`;
        }
        if (r.effectType === 'max') {
          const maxNum = Number(r.setValue);
          const maxLit = Number.isFinite(maxNum) ? `${maxNum}m` : '0m';
          return `        RuleFor(x => x.${r.targetProp}).Must(v => v == null || CompareDec(v, ${maxLit}) <= 0).WithMessage(${csStr(r.message || `${r.targetLabel} must be <= ${Number.isFinite(maxNum) ? maxNum : 0}.`)}).When(dto => ${r.condExpr});`;
        }
        if (r.effectType === 'pattern') {
          return `        RuleFor(x => x.${r.targetProp} == null ? "" : x.${r.targetProp}.ToString()).Matches(${csStr(r.setValue)}).WithMessage(${csStr(r.message || `${r.targetLabel} format is invalid.`)}).When(dto => (${r.condExpr}) && dto.${r.targetProp} != null);`;
        }
        if (r.effectType === 'customError') {
          return `        RuleFor(x => x.${r.targetProp}).Must(_ => false).WithMessage(${csStr(r.message || r.setValue || 'Validation failed')}).When(dto => ${r.condExpr});`;
        }
        return `        // ${r.effectType} (${r.setValue}) on ${r.targetProp}`;
      })
      .join('\n');

    const fluentBlock = options.csharpStyle === 'fluent'
      ? `
// FluentValidation variant (requires FluentValidation NuGet package)
public class ${pascal}FluentValidator : FluentValidation.AbstractValidator<${pascal}Request>
{
    public ${pascal}FluentValidator()
    {
${fluentRules || '        // Add rules in the designer to emit FluentValidation constraints.'}
    }
}
`
      : '';

    return `using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

public class ${pascal}Request : IValidatableObject
{
${props}

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
${rulesComments || '        // No wired rules yet.'}
        return ${pascal}ServerValidator.Validate(this);
    }
}

public static class ${pascal}ServerValidator
{
    public static List<ValidationResult> Validate(${pascal}Request dto)
    {
        var errors = new List<ValidationResult>();
        var hiddenFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var disabledFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // 1. Dynamic value overrides (sorted by rule priority)
${valueLines.join('\n') || '        // No setValue / clearValue rules'}

        // 2. Dynamic visibility / lock tracking
${visibilityLines.join('\n') || '        // No hidden / disabled rules'}

        // 3. Baseline required checks
${doc.fields
  .filter(f => f.required)
  .map(f => {
    const pName = propByFieldId.get(f.id) ?? toCSharpPropName(f.id);
    return `        if (!hiddenFields.Contains(${csStr(f.id)}) && !disabledFields.Contains(${csStr(f.id)}) && IsBlank(dto.${pName})) errors.Add(new ValidationResult(${csStr(`${f.label} is required.`)}, new[] { ${csStr(f.id)} }));`;
  })
  .join('\n') || '        // Optional baseline fields'}

        // 4. Compiled visual rules (required, min, max, pattern, customError)
${validationLines.join('\n\n') || '        // No wired validation rules'}

        return errors;
    }

    private static bool IsBlank(object? v) => v == null || string.IsNullOrWhiteSpace(v.ToString());
    private static bool EqualsTrue(object? v) => v is bool b ? b : string.Equals(v?.ToString(), "true", StringComparison.OrdinalIgnoreCase);
    private static bool TextEq(object? a, object? b) => string.Equals((a?.ToString() ?? "").Trim(), (b?.ToString() ?? "").Trim(), StringComparison.OrdinalIgnoreCase);
    private static bool ContainsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").IndexOf(n, StringComparison.OrdinalIgnoreCase) >= 0;
    }
    private static bool MatchesList(object? actual, object? csv)
    {
        var a = (actual?.ToString() ?? "").Trim();
        return (csv?.ToString() ?? "").Split(',').Any(x => string.Equals(x.Trim(), a, StringComparison.OrdinalIgnoreCase));
    }
    private static int CompareDec(object? left, object? right)
    {
        if (decimal.TryParse(left?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var d1) &&
            decimal.TryParse(right?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var d2))
            return d1.CompareTo(d2);
        return -1;
    }
}
${fluentBlock}`;
  }

  // Self-contained zero-dependency TypeScript server validator (drop-in for Node, Express, Fastify, NestJS, Edge Workers)
  const constPrefix = baseName.replace(/[^A-Za-z0-9_]/g, '').toUpperCase() || 'RULE_SET';
  return `/* Self-contained backend validator generated for: ${doc.name} (zero external imports) */
export interface ServerRuleFieldDef {
  id: string;
  label: string;
  type: 'string' | 'number' | 'integer' | 'boolean' | 'enum' | 'date' | 'array';
  required?: boolean;
}

export interface ServerValidationRuleDocument {
  version: number;
  name: string;
  fields: ServerRuleFieldDef[];
  nodes: Array<{
    id: string;
    kind: 'condition' | 'group' | 'effect' | 'target';
    condition?: { fieldId: string; operator: string; value: string; compareMode?: 'constant' | 'field'; compareFieldId?: string };
    group?: { combinator: 'AND' | 'OR'; negate?: boolean };
    effect?: { effectType: string; setValue?: string; message?: string; enabled?: boolean; priority?: number; onlyIfEmpty?: boolean };
    target?: { fieldId: string };
  }>;
  edges: Array<{ id: string; fromNodeId: string; toNodeId: string }>;
}

export const ${constPrefix}_RULE_DOC: ServerValidationRuleDocument = ${serializeValidationDoc(doc)};

export interface ServerValidationResponse {
  valid: boolean;
  fieldErrors: Record<string, string[]>;
  hiddenFields: string[];
  disabledFields: string[];
  effectivePayload: Record<string, unknown>;
}

function readServerPath(obj: Record<string, unknown>, fieldId: string): unknown {
  if (fieldId in obj) return obj[fieldId];
  if (!fieldId.includes('.')) return undefined;
  let cur: unknown = obj;
  for (const part of fieldId.split('.').filter(Boolean)) {
    if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function evalServerCondition(
  cond: NonNullable<ServerValidationRuleDocument['nodes'][number]['condition']>,
  values: Record<string, unknown>,
  fieldType?: ServerRuleFieldDef['type']
): boolean {
  const actual = readServerPath(values, cond.fieldId);
  const expected = cond.compareMode === 'field' && cond.compareFieldId
    ? String(readServerPath(values, cond.compareFieldId) ?? '')
    : (cond.value ?? '');
  const isBlank = actual === undefined || actual === null || (typeof actual === 'string' && actual.trim() === '') || (Array.isArray(actual) && actual.length === 0);

  switch (cond.operator) {
    case 'isEmpty': return isBlank;
    case 'isNotEmpty': return !isBlank;
    case 'isTrue': return actual === true || String(actual).toLowerCase() === 'true';
    case 'isFalse': return actual === false || actual === undefined || String(actual).toLowerCase() === 'false';
    case 'equals': return String(actual ?? '').trim().toLowerCase() === expected.trim().toLowerCase();
    case 'notEquals': return String(actual ?? '').trim().toLowerCase() !== expected.trim().toLowerCase();
    case 'in':
    case 'notIn': {
      const list = expected.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
      const hit = Array.isArray(actual)
        ? actual.some(x => list.includes(String(x).trim().toLowerCase()))
        : list.includes(String(actual ?? '').trim().toLowerCase());
      return cond.operator === 'in' ? hit : !hit;
    }
    case 'contains': return Boolean(expected.trim()) && String(actual ?? '').toLowerCase().includes(expected.trim().toLowerCase());
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      if (fieldType === 'boolean') return false;
      const a = typeof actual === 'number' ? actual : Number(actual);
      const b = Number(expected);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
      return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
    }
    case 'matchesRegex':
      try { return new RegExp(expected).test(String(actual ?? '')); } catch { return false; }
    default: return false;
  }
}

/** Drop-in Express / Fastify / NestJS backend validator matching the visual rule graph with zero imports. */
export function validate${pascal}OnServer(
  payload: Record<string, unknown>,
  doc: ServerValidationRuleDocument = ${constPrefix}_RULE_DOC
): ServerValidationResponse {
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const incoming = new Map<string, string[]>();
  for (const n of doc.nodes) incoming.set(n.id, []);
  for (const e of doc.edges) {
    if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) incoming.get(e.toNodeId)!.push(e.fromNodeId);
  }

  let effectiveValues: Record<string, unknown> = { ...payload };
  const hiddenSet = new Set<string>();
  const disabledSet = new Set<string>();
  const requiredSet = new Set<string>(doc.fields.filter(f => f.required).map(f => f.id));
  const minByField = new Map<string, number>();
  const maxByField = new Map<string, number>();
  const patternByField = new Map<string, { regex: string; message?: string }>();
  const customErrorsByField = new Map<string, string[]>();
  const reqMessages = new Map<string, string>();

  for (let pass = 0; pass < 3; pass++) {
    hiddenSet.clear();
    disabledSet.clear();
    requiredSet.clear();
    for (const f of doc.fields) if (f.required) requiredSet.add(f.id);
    minByField.clear();
    maxByField.clear();
    patternByField.clear();
    customErrorsByField.clear();
    reqMessages.clear();

    const nodeActive = new Map<string, boolean>();
    const evalNode = (id: string, seen = new Set<string>()): boolean => {
      if (nodeActive.has(id)) return nodeActive.get(id)!;
      if (seen.has(id)) return false;
      const n = nodeById.get(id);
      if (!n) return false;
      const nextSeen = new Set(seen);
      nextSeen.add(id);
      const parents = incoming.get(id) ?? [];
      let res = false;
      if (n.kind === 'condition' && n.condition) {
        res = evalServerCondition(n.condition, effectiveValues, fieldById.get(n.condition.fieldId)?.type);
      } else if (n.kind === 'group' && n.group && parents.length > 0) {
        const base = n.group.combinator === 'AND' ? parents.every(p => evalNode(p, nextSeen)) : parents.some(p => evalNode(p, nextSeen));
        res = n.group.negate ? !base : base;
      } else if (n.kind === 'effect') {
        res = n.effect?.enabled !== false && parents.some(p => evalNode(p, nextSeen));
      } else if (n.kind === 'target') {
        res = parents.some(p => evalNode(p, nextSeen));
      }
      nodeActive.set(id, res);
      return res;
    };
    for (const n of doc.nodes) evalNode(n.id);

    const activeEffects = doc.nodes
      .filter(n => n.kind === 'effect' && n.effect && nodeActive.get(n.id))
      .sort((a, b) => (a.effect?.priority ?? 100) - (b.effect?.priority ?? 100));

    const nextValues: Record<string, unknown> = { ...payload };
    for (const eff of activeEffects) {
      const e = eff.effect!;
      const targets = doc.edges
        .filter(ed => ed.fromNodeId === eff.id)
        .map(ed => nodeById.get(ed.toNodeId))
        .filter(t => t?.kind === 'target' && t.target);
      for (const t of targets) {
        const fid = t!.target!.fieldId;
        if (e.effectType === 'required') {
          requiredSet.add(fid);
          if (e.message?.trim()) reqMessages.set(fid, e.message.trim());
        } else if (e.effectType === 'hidden') {
          hiddenSet.add(fid);
        } else if (e.effectType === 'disabled') {
          disabledSet.add(fid);
        } else if (e.effectType === 'min' && Number.isFinite(Number(e.setValue))) {
          minByField.set(fid, Number(e.setValue));
        } else if (e.effectType === 'max' && Number.isFinite(Number(e.setValue))) {
          maxByField.set(fid, Number(e.setValue));
        } else if (e.effectType === 'pattern' && e.setValue) {
          patternByField.set(fid, { regex: e.setValue, message: e.message?.trim() });
        } else if (e.effectType === 'customError') {
          const list = customErrorsByField.get(fid) ?? [];
          list.push(e.message?.trim() || e.setValue?.trim() || 'Validation failed.');
          customErrorsByField.set(fid, list);
        } else if (e.effectType === 'setValue') {
          const curVal = readServerPath(payload, fid);
          const curBlank = curVal === undefined || curVal === null || String(curVal).trim() === '';
          if (!e.onlyIfEmpty || curBlank) {
            const ft = fieldById.get(fid)?.type;
            const s = e.setValue ?? '';
            nextValues[fid] = ft === 'boolean' ? s.toLowerCase() === 'true' : (ft === 'number' || ft === 'integer') && Number.isFinite(Number(s)) ? Number(s) : s;
          }
        } else if (e.effectType === 'clearValue') {
          nextValues[fid] = fieldById.get(fid)?.type === 'boolean' ? false : '';
        }
      }
    }

    if (JSON.stringify(nextValues) === JSON.stringify(effectiveValues)) break;
    effectiveValues = nextValues;
  }

  const fieldErrors: Record<string, string[]> = {};
  for (const f of doc.fields) {
    if (hiddenSet.has(f.id) || disabledSet.has(f.id)) continue;
    const errs: string[] = [];
    const val = readServerPath(effectiveValues, f.id);
    const blank = val === undefined || val === null || String(val).trim() === '' || (Array.isArray(val) && val.length === 0);
    if (requiredSet.has(f.id) && blank) errs.push(reqMessages.get(f.id) || \`\${f.label} is required.\`);
    if (!blank && minByField.has(f.id) && Number(val) < minByField.get(f.id)!) errs.push(\`Must be >= \${minByField.get(f.id)}.\`);
    if (!blank && maxByField.has(f.id) && Number(val) > maxByField.get(f.id)!) errs.push(\`Must be <= \${maxByField.get(f.id)}.\`);
    if (!blank && patternByField.has(f.id)) {
      const p = patternByField.get(f.id)!;
      try { if (!new RegExp(p.regex).test(String(val))) errs.push(p.message || \`Does not match /\${p.regex}/.\`); } catch { errs.push('Invalid regex pattern.'); }
    }
    for (const ce of customErrorsByField.get(f.id) ?? []) errs.push(ce);
    if (errs.length > 0) fieldErrors[f.id] = errs;
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    hiddenFields: Array.from(hiddenSet),
    disabledFields: Array.from(disabledSet),
    effectivePayload: effectiveValues,
  };
}
`;
}

/** Generates a ready-to-run Vitest/Jasmine Reactive Form unit test suite with full field, visibility, value & validator assertions. */
export function generateRuleSpecCode(
  doc: ValidationRuleDocument,
  scenarios: ReadonlyArray<{ name: string; values: Record<string, unknown> }> = []
): string {
  const summaries = buildPlainEnglishRuleList(doc);
  const rootFields = doc.fields.filter(f => !parseArrayFieldPath(f.id));
  const arrayGroups = new Map<string, Array<{ itemPath: string; field: RuleFieldDef }>>();
  for (const f of doc.fields) {
    const parsed = parseArrayFieldPath(f.id);
    if (!parsed) continue;
    const list = arrayGroups.get(parsed.arrayKey) ?? [];
    list.push({ itemPath: parsed.itemPath, field: f });
    arrayGroups.set(parsed.arrayKey, list);
  }

  const controlsInitLines = rootFields.map(
    f => `      ${JSON.stringify(f.id)}: new FormControl(${JSON.stringify(doc.testValues[f.id] ?? f.defaultValue ?? '')}),`
  );
  for (const [arrayKey, cols] of arrayGroups) {
    const rowCols = cols
      .map(c => `${JSON.stringify(c.itemPath)}: new FormControl(${JSON.stringify(c.field.defaultValue ?? '')})`)
      .join(', ');
    controlsInitLines.push(`      ${JSON.stringify(arrayKey)}: new FormArray([new FormGroup({ ${rowCols} })]),`);
  }
  const controlsInit = controlsInitLines.join('\n');

  const scenarioBlocks = scenarios
    .map(sc => {
      const ev = evaluateValidationRules({ ...doc, testValues: sc.values });
      const assertions: string[] = [];
      for (const st of Object.values(ev.fieldStates)) {
        const isArr = Boolean(parseArrayFieldPath(st.fieldId));
        if (st.required) {
          assertions.push(`    expect(res.requiredFields[${JSON.stringify(st.fieldId)}]).toBe(true);`);
        }
        if (st.hidden) {
          assertions.push(`    expect(res.hiddenFields[${JSON.stringify(st.fieldId)}]).toBe(true);`);
        }
        if (st.disabled) {
          assertions.push(`    expect(res.disabledFields[${JSON.stringify(st.fieldId)}]).toBe(true);`);
          if (!isArr) {
            assertions.push(`    expect(form.get(${JSON.stringify(st.fieldId)})!.disabled).toBe(true);`);
          }
        }
        if (st.hasValueOverride) {
          assertions.push(`    expect(res.assignedValues[${JSON.stringify(st.fieldId)}]).toEqual(${JSON.stringify(st.assignedValue)});`);
          if (!isArr) {
            assertions.push(`    expect(form.get(${JSON.stringify(st.fieldId)})!.value).toEqual(${JSON.stringify(st.assignedValue)});`);
          }
        }
        if (!isArr && !st.disabled && !st.hidden) {
          if (st.validationErrors.length > 0) {
            assertions.push(`    expect(res.fieldStates[${JSON.stringify(st.fieldId)}].validationErrors.length).toBeGreaterThan(0);`);
            assertions.push(`    expect(form.get(${JSON.stringify(st.fieldId)})!.invalid).toBe(true);`);
            if (st.customErrors.length > 0) {
              assertions.push(`    expect(form.get(${JSON.stringify(st.fieldId)})!.errors?.['validationRuleError']).toBeTruthy();`);
            }
          }
        }
      }
      const patchValues: Record<string, unknown> = {};
      for (const f of rootFields) {
        if (f.id in sc.values) patchValues[f.id] = sc.values[f.id];
      }
      return `  it('evaluates saved scenario "${sc.name.replace(/'/g, "\\'")}"', () => {
    const form = buildForm();
    form.patchValue(${JSON.stringify(patchValues)});
    const res = engine.applyToFormGroup(form, ruleDoc);
${assertions.length > 0 ? assertions.join('\n') : '    expect(res).toBeTruthy();'}
  });`;
    })
    .join('\n\n');

  const formArrayImport = arrayGroups.size > 0 ? 'FormArray, ' : '';
  return `import { ${formArrayImport}FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { ValidationRuleEngineService } from './validation-rule-engine.service';
import { ValidationRuleDocument } from './validation-rules.util';

const ruleDoc: ValidationRuleDocument = ${serializeValidationDoc(doc)};

describe('${doc.name.replace(/'/g, "\\'")}', () => {
  const engine = new ValidationRuleEngineService();

  function buildForm() {
    return new FormGroup({
${controlsInit}
    });
  }

  it('applies baseline rules cleanly (${summaries.length} rule(s))', () => {
    const form = buildForm();
    const res = engine.applyToFormGroup(form, ruleDoc);
    expect(Object.keys(res.fieldStates).length).toBe(${doc.fields.length});
  });

${scenarioBlocks || `  // Save scenarios in the Live Test tab to emit assertion blocks for each case.`}
});
`;
}

/** Imports either a full ValidationRuleDocument JSON, Postgres/SQL SP graph payload (`blocks` + `edges`), or compiled DB rows (`rules`). */
export function importRulesFromDbOrJson(raw: string): { ok: boolean; doc?: ValidationRuleDocument; error?: string } {
  try {
    const parsed = JSON.parse(raw.trim());

    const reconstructFromGraphEnvelope = (env: Record<string, unknown>): ValidationRuleDocument | null => {
      const blocks = Array.isArray(env['blocks']) ? (env['blocks'] as Array<Record<string, unknown>>) : null;
      const edgesRaw = Array.isArray(env['edges']) ? (env['edges'] as Array<Record<string, unknown>>) : null;
      if (!blocks || !edgesRaw) return null;

      let fields: RuleFieldDef[] = [];
      const rawFields = env['schema_fields_json'];
      if (typeof rawFields === 'string') {
        try { fields = JSON.parse(rawFields) as RuleFieldDef[]; } catch { /* ignore */ }
      } else if (Array.isArray(rawFields)) {
        fields = rawFields as RuleFieldDef[];
      }

      if (fields.length === 0) {
        const seenIds = new Set<string>();
        for (const b of blocks) {
          for (const key of ['fieldId', 'field_id', 'compareFieldId', 'compare_field_id']) {
            const v = b[key];
            if (typeof v === 'string' && v.trim()) seenIds.add(v.trim());
          }
        }
        fields = Array.from(seenIds).map(id => ({
          id,
          name: id,
          label: id.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, s => s.toUpperCase()),
          type: 'string',
          defaultValue: '',
        }));
      }

      let scenarios = undefined;
      const rawScenarios = env['scenarios_json'];
      if (typeof rawScenarios === 'string') {
        try { scenarios = JSON.parse(rawScenarios); } catch { /* ignore */ }
      } else if (Array.isArray(rawScenarios)) {
        scenarios = rawScenarios;
      }

      const nodes = blocks.map((b, idx) => {
        const kind = String(b['kind'] ?? b['block_kind'] ?? 'condition') as ValidationRuleDocument['nodes'][number]['kind'];
        const baseNode: ValidationRuleDocument['nodes'][number] = {
          id: String(b['id'] ?? b['block_id'] ?? `b_${idx + 1}`),
          kind,
          x: Number(b['x'] ?? b['pos_x'] ?? 20 + (idx % 4) * 248),
          y: Number(b['y'] ?? b['pos_y'] ?? 20 + Math.floor(idx / 4) * 138),
        };
        if (kind === 'condition') {
          const cmpField = b['compareFieldId'] ?? b['compare_field_id'];
          const cmpMode = b['compareMode'] ?? b['compare_mode'];
          baseNode.condition = {
            fieldId: String(b['fieldId'] ?? b['field_id'] ?? fields[0]?.id ?? ''),
            operator: String(b['operator'] ?? 'equals') as RuleOperator,
            value: String(b['value'] ?? b['compare_value'] ?? ''),
            ...(cmpMode === 'field' && cmpField
              ? { compareMode: 'field' as const, compareFieldId: String(cmpField) }
              : {}),
          };
        } else if (kind === 'group') {
          baseNode.group = {
            combinator: (b['combinator'] === 'OR' ? 'OR' : 'AND'),
            negate: Boolean(b['negate'] ?? b['negate_flag']),
            ...(b['label'] ? { label: String(b['label']) } : {}),
          };
        } else if (kind === 'effect') {
          const effVal = b['setValue'] ?? b['effect_value'];
          baseNode.effect = {
            effectType: String(b['effectType'] ?? b['effect_type'] ?? 'required') as RuleEffectKind,
            ...(effVal !== undefined && effVal !== null ? { setValue: String(effVal) } : {}),
            ...(b['message'] ?? b['effect_message'] ? { message: String(b['message'] ?? b['effect_message']) } : {}),
            enabled: b['enabled'] !== false && b['is_enabled'] !== false,
            priority: Number(b['priority'] ?? 100),
            ...(b['onlyIfEmpty'] ?? b['only_if_empty'] ? { onlyIfEmpty: Boolean(b['onlyIfEmpty'] ?? b['only_if_empty']) } : {}),
            ...(b['resetOnFalse'] ?? b['reset_on_false'] ? { resetOnFalse: Boolean(b['resetOnFalse'] ?? b['reset_on_false']) } : {}),
          };
        } else {
          baseNode.target = { fieldId: String(b['fieldId'] ?? b['field_id'] ?? fields[0]?.id ?? '') };
        }
        return baseNode;
      });

      const edges = edgesRaw.map((e, idx) => ({
        id: String(e['id'] ?? e['edge_id'] ?? `e_${idx + 1}`),
        fromNodeId: String(e['fromNodeId'] ?? e['from_block_id'] ?? ''),
        toNodeId: String(e['toNodeId'] ?? e['to_block_id'] ?? ''),
      }));

      return parseValidationDoc(
        JSON.stringify({
          version: 1,
          name: String(env['name'] ?? env['ruleSetName'] ?? 'Imported DB Rules'),
          fields,
          nodes,
          edges,
          testValues: {},
          ...(Array.isArray(scenarios) ? { scenarios } : {}),
        })
      );
    };

    // 1. Standard ValidationRuleDocument, DB Graph envelope, or envelope containing schema_json
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      if (typeof parsed.schema_json === 'string') {
        try {
          const inner = parseValidationDoc(parsed.schema_json);
          if (inner) return { ok: true, doc: inner };
        } catch {
          // continue checking other envelopes
        }
      }
      if (Array.isArray(parsed.blocks) && Array.isArray(parsed.edges)) {
        const graphDoc = reconstructFromGraphEnvelope(parsed as Record<string, unknown>);
        if (graphDoc) return { ok: true, doc: graphDoc };
      }
      if (Array.isArray(parsed.fields) && Array.isArray(parsed.nodes)) {
        const direct = parseValidationDoc(JSON.stringify(parsed));
        if (direct) return { ok: true, doc: direct };
      }

      // 2. Stored Procedure multi-row JSON ({ rules: [...] } or { ruleSetName, rules: [...] })
      const rows = Array.isArray(parsed.rules) ? parsed.rules : Array.isArray(parsed.data) ? parsed.data : null;
      if (rows && rows.length > 0) {
        return reconstructDocFromDbRows(rows, String(parsed.ruleSetName || parsed.name || 'Imported DB Rules'));
      }
    }
    if (Array.isArray(parsed) && parsed.length > 0) {
      const first = parsed[0] as Record<string, unknown>;
      if (first && typeof first === 'object' && Array.isArray(first['blocks']) && Array.isArray(first['edges'])) {
        const graphDoc = reconstructFromGraphEnvelope(first);
        if (graphDoc) return { ok: true, doc: graphDoc };
      }
      return reconstructDocFromDbRows(parsed, 'Imported DB Rules');
    }
    return { ok: false, error: 'JSON is neither a valid ValidationRuleDocument nor DB rule rows.' };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Invalid JSON.' };
  }
}

function reconstructDocFromDbRows(
  rows: Array<Record<string, unknown>>,
  ruleSetName: string
): { ok: boolean; doc?: ValidationRuleDocument; error?: string } {
  const fieldIds = new Set<string>();
  const nodes: ValidationRuleDocument['nodes'] = [];
  const edges: ValidationRuleDocument['edges'] = [];
  let idx = 1;

  for (const row of rows) {
    const condField = String(row['condition_field'] ?? row['sourceFieldId'] ?? row['driving_field'] ?? '');
    const tgtField = String(row['target_field'] ?? row['targetFieldId'] ?? '');
    if (!condField || !tgtField) continue;

    fieldIds.add(condField);
    fieldIds.add(tgtField);
    const compareField = row['compare_field_id'] ? String(row['compare_field_id']) : undefined;
    const compareMode = row['compare_mode'] === 'field' || compareField ? 'field' : undefined;
    if (compareField) fieldIds.add(compareField);

    const y = 20 + (idx - 1) * 138;
    const cid = `db_c_${idx}`;
    const eid = `db_e_${idx}`;
    const tid = `db_t_${idx}`;

    nodes.push({
      id: cid,
      kind: 'condition',
      x: 20,
      y,
      condition: {
        fieldId: condField,
        operator: (String(row['operator'] ?? 'equals') as RuleOperator),
        value: String(row['compare_value'] ?? row['value'] ?? ''),
        ...(compareMode && compareField ? { compareMode: 'field' as const, compareFieldId: compareField } : {}),
      },
    });
    nodes.push({
      id: eid,
      kind: 'effect',
      x: 516,
      y,
      effect: {
        effectType: (String(row['effect_type'] ?? row['effectType'] ?? 'required') as RuleEffectKind),
        ...(row['effect_value'] !== undefined && row['effect_value'] !== null ? { setValue: String(row['effect_value']) } : {}),
        message: String(row['message'] ?? row['effect_message'] ?? ''),
        enabled: row['enabled'] !== false && row['is_enabled'] !== false && row['is_active'] !== false,
        priority: Number(row['priority'] ?? 100),
        ...(row['only_if_empty'] !== undefined ? { onlyIfEmpty: Boolean(row['only_if_empty']) } : {}),
        ...(row['reset_on_false'] !== undefined ? { resetOnFalse: Boolean(row['reset_on_false']) } : {}),
      },
    });
    nodes.push({
      id: tid,
      kind: 'target',
      x: 764,
      y,
      target: { fieldId: tgtField },
    });

    edges.push({ id: `db_ed1_${idx}`, fromNodeId: cid, toNodeId: eid });
    edges.push({ id: `db_ed2_${idx}`, fromNodeId: eid, toNodeId: tid });
    idx++;
  }

  if (nodes.length === 0) {
    return { ok: false, error: 'DB rows did not contain condition_field / target_field pairs.' };
  }

  const fields: RuleFieldDef[] = Array.from(fieldIds).map(fid => ({
    id: fid,
    name: fid,
    label: fid.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, s => s.toUpperCase()),
    type: 'string',
    defaultValue: '',
  }));

  const testValues: Record<string, unknown> = {};
  for (const f of fields) testValues[f.id] = '';

  return {
    ok: true,
    doc: { version: 1, name: ruleSetName, fields, nodes, edges, testValues },
  };
}
