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
  elseEffectType: RuleEffectKind | null;
  elseEffectValue: string | null;
  elseEffectMessage: string | null;
  conditionExprJson: string;
  englishSummary: string;
  effectMessage: string;
  priority: number;
  isActive: boolean;
}

const VALUE_CARRYING_EFFECTS = new Set<RuleEffectKind>([
  'setValue',
  'min',
  'max',
  'minLength',
  'maxLength',
  'pattern',
  'customError',
  'warning',
]);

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
    const elseEffType = eff.effect.elseEffectType ?? null;
    const elseEffectValue = elseEffType && VALUE_CARRYING_EFFECTS.has(elseEffType)
      ? eff.effect.elseSetValue ?? ''
      : elseEffType === 'clearValue'
        ? ''
        : null;
    const elseEffectMessage = eff.effect.elseMessage ?? null;
    const priority = typeof eff.effect.priority === 'number' && Number.isFinite(eff.effect.priority)
      ? Math.round(eff.effect.priority)
      : 100;
    const isActive = eff.effect.enabled !== false;

    out.push({
      compiledId: `${eff.id}__${tgt.id}`,
      targetFieldId: tgt.target.fieldId,
      effectType: effType,
      effectValue,
      elseEffectType: elseEffType,
      elseEffectValue,
      elseEffectMessage,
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
    effect_type      NVARCHAR(24)  NULL CHECK (effect_type IS NULL OR effect_type IN ('required', 'optional', 'disabled', 'readonly', 'hidden', 'setValue', 'clearValue', 'customError', 'warning', 'min', 'max', 'minLength', 'maxLength', 'pattern')),
    effect_value     NVARCHAR(MAX) NULL,
    effect_message   NVARCHAR(500) NULL,
    else_effect_type NVARCHAR(24)  NULL,
    else_effect_value NVARCHAR(MAX) NULL,
    else_effect_message NVARCHAR(500) NULL,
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
    effect_type          NVARCHAR(24)  NOT NULL CHECK (effect_type IN ('required', 'optional', 'disabled', 'readonly', 'hidden', 'setValue', 'clearValue', 'customError', 'warning', 'min', 'max', 'minLength', 'maxLength', 'pattern')),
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
  effect_type      VARCHAR(24)  CHECK (effect_type IS NULL OR effect_type IN ('required', 'optional', 'disabled', 'readonly', 'hidden', 'setValue', 'clearValue', 'customError', 'warning', 'min', 'max', 'minLength', 'maxLength', 'pattern')),
  effect_value     TEXT,
  effect_message   VARCHAR(500),
  else_effect_type VARCHAR(24),
  else_effect_value TEXT,
  else_effect_message VARCHAR(500),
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
  effect_type          VARCHAR(24)  NOT NULL CHECK (effect_type IN ('required', 'optional', 'disabled', 'readonly', 'hidden', 'setValue', 'clearValue', 'customError', 'warning', 'min', 'max', 'minLength', 'maxLength', 'pattern')),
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
  else_effect_type VARCHAR(24)  NULL,
  else_effect_value TEXT        NULL,
  else_effect_message VARCHAR(500) NULL,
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
    const elseEffType = n.effect?.elseEffectType ?? null;
    const elseEffVal = elseEffType && VALUE_CARRYING_EFFECTS.has(elseEffType)
      ? (n.effect!.elseSetValue ?? '')
      : elseEffType === 'clearValue'
        ? ''
        : null;
    const elseEffMsg = n.effect?.elseMessage ?? null;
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
      elseEffType,
      elseEffVal,
      elseEffMsg,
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
            `  (${keySql}, ${sqlStr(b.id)}, ${sqlStr(b.kind)}, ${b.fieldId ? sqlStr(b.fieldId) : 'NULL'}, ${b.op ? sqlStr(b.op) : 'NULL'}, ${b.val !== null ? sqlStr(b.val) : 'NULL'}, ${b.compareMode ? sqlStr(b.compareMode) : 'NULL'}, ${b.compareFieldId ? sqlStr(b.compareFieldId) : 'NULL'}, ${b.comb ? sqlStr(b.comb) : 'NULL'}, ${b.neg}, ${b.effType ? sqlStr(b.effType) : 'NULL'}, ${b.effVal !== null ? sqlStr(b.effVal) : 'NULL'}, ${b.effMsg ? sqlStr(b.effMsg) : 'NULL'}, ${b.elseEffType ? sqlStr(b.elseEffType) : 'NULL'}, ${b.elseEffVal !== null ? sqlStr(b.elseEffVal) : 'NULL'}, ${b.elseEffMsg ? sqlStr(b.elseEffMsg) : 'NULL'}, ${b.isEnabled}, ${b.priority}, ${b.onlyIfEmpty}, ${b.resetOnFalse}, ${b.label ? sqlStr(b.label) : 'NULL'}, ${b.x}, ${b.y})`
        )
        .join(',\n');
      lines.push(
        `MERGE INTO dbo.vr_rule_blocks AS target`,
        `USING (VALUES\n${valuesSql}\n) AS src (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,
        `ON target.rule_set_key = src.rule_set_key AND target.block_id = src.block_id`,
        `WHEN MATCHED THEN`,
        `  UPDATE SET block_kind = src.block_kind, field_id = src.field_id, operator = src.operator, compare_value = src.compare_value, compare_mode = src.compare_mode, compare_field_id = src.compare_field_id, combinator = src.combinator, negate_flag = src.negate_flag, effect_type = src.effect_type, effect_value = src.effect_value, effect_message = src.effect_message, else_effect_type = src.else_effect_type, else_effect_value = src.else_effect_value, else_effect_message = src.else_effect_message, is_enabled = src.is_enabled, priority = src.priority, only_if_empty = src.only_if_empty, reset_on_false = src.reset_on_false, label = src.label, pos_x = src.pos_x, pos_y = src.pos_y`,
        `WHEN NOT MATCHED THEN`,
        `  INSERT (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,
        `  VALUES (src.rule_set_key, src.block_id, src.block_kind, src.field_id, src.operator, src.compare_value, src.compare_mode, src.compare_field_id, src.combinator, src.negate_flag, src.effect_type, src.effect_value, src.effect_message, src.else_effect_type, src.else_effect_value, src.else_effect_message, src.is_enabled, src.priority, src.only_if_empty, src.reset_on_false, src.label, src.pos_x, src.pos_y);`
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
            `  (${keySql}, ${sqlStr(b.id)}, ${sqlStr(b.kind)}, ${b.fieldId ? sqlStr(b.fieldId) : 'NULL'}, ${b.op ? sqlStr(b.op) : 'NULL'}, ${b.val !== null ? sqlStr(b.val) : 'NULL'}, ${b.compareMode ? sqlStr(b.compareMode) : 'NULL'}, ${b.compareFieldId ? sqlStr(b.compareFieldId) : 'NULL'}, ${b.comb ? sqlStr(b.comb) : 'NULL'}, ${b.neg ? 'TRUE' : 'FALSE'}, ${b.effType ? sqlStr(b.effType) : 'NULL'}, ${b.effVal !== null ? sqlStr(b.effVal) : 'NULL'}, ${b.effMsg ? sqlStr(b.effMsg) : 'NULL'}, ${b.elseEffType ? sqlStr(b.elseEffType) : 'NULL'}, ${b.elseEffVal !== null ? sqlStr(b.elseEffVal) : 'NULL'}, ${b.elseEffMsg ? sqlStr(b.elseEffMsg) : 'NULL'}, ${b.isEnabled ? 'TRUE' : 'FALSE'}, ${b.priority}, ${b.onlyIfEmpty ? 'TRUE' : 'FALSE'}, ${b.resetOnFalse ? 'TRUE' : 'FALSE'}, ${b.label ? sqlStr(b.label) : 'NULL'}, ${b.x}, ${b.y})`
        )
        .join(',\n');
      lines.push(
        ``,
        `INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,
        `VALUES\n${vals}`,
        `ON CONFLICT (rule_set_key, block_id) DO UPDATE SET`,
        `  block_kind = EXCLUDED.block_kind, field_id = EXCLUDED.field_id, operator = EXCLUDED.operator,`,
        `  compare_value = EXCLUDED.compare_value, compare_mode = EXCLUDED.compare_mode, compare_field_id = EXCLUDED.compare_field_id,`,
        `  combinator = EXCLUDED.combinator, negate_flag = EXCLUDED.negate_flag, effect_type = EXCLUDED.effect_type,`,
        `  effect_value = EXCLUDED.effect_value, effect_message = EXCLUDED.effect_message,`,
        `  else_effect_type = EXCLUDED.else_effect_type, else_effect_value = EXCLUDED.else_effect_value, else_effect_message = EXCLUDED.else_effect_message,`,
        `  is_enabled = EXCLUDED.is_enabled,`,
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
          `  (${keySql}, ${sqlStr(b.id)}, ${sqlStr(b.kind)}, ${b.fieldId ? sqlStr(b.fieldId) : 'NULL'}, ${b.op ? sqlStr(b.op) : 'NULL'}, ${b.val !== null ? sqlStr(b.val) : 'NULL'}, ${b.compareMode ? sqlStr(b.compareMode) : 'NULL'}, ${b.compareFieldId ? sqlStr(b.compareFieldId) : 'NULL'}, ${b.comb ? sqlStr(b.comb) : 'NULL'}, ${b.neg}, ${b.effType ? sqlStr(b.effType) : 'NULL'}, ${b.effVal !== null ? sqlStr(b.effVal) : 'NULL'}, ${b.effMsg ? sqlStr(b.effMsg) : 'NULL'}, ${b.elseEffType ? sqlStr(b.elseEffType) : 'NULL'}, ${b.elseEffVal !== null ? sqlStr(b.elseEffVal) : 'NULL'}, ${b.elseEffMsg ? sqlStr(b.elseEffMsg) : 'NULL'}, ${b.isEnabled}, ${b.priority}, ${b.onlyIfEmpty}, ${b.resetOnFalse}, ${b.label ? sqlStr(b.label) : 'NULL'}, ${b.x}, ${b.y})`
      )
      .join(',\n');
    lines.push(
      ``,
      `INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,
      `VALUES\n${vals}`,
      `ON DUPLICATE KEY UPDATE`,
      `  block_kind = VALUES(block_kind), field_id = VALUES(field_id), operator = VALUES(operator),`,
      `  compare_value = VALUES(compare_value), compare_mode = VALUES(compare_mode), compare_field_id = VALUES(compare_field_id),`,
      `  combinator = VALUES(combinator), negate_flag = VALUES(negate_flag), effect_type = VALUES(effect_type),`,
      `  effect_value = VALUES(effect_value), effect_message = VALUES(effect_message),`,
      `  else_effect_type = VALUES(else_effect_type), else_effect_value = VALUES(else_effect_value), else_effect_message = VALUES(else_effect_message),`,
      `  is_enabled = VALUES(is_enabled),`,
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
      rb.else_effect_type,
      rb.else_effect_value,
      rb.else_effect_message,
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
          'elseEffectType', rb.else_effect_type,
          'elseSetValue', rb.else_effect_value,
          'elseMessage', rb.else_effect_message,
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
      rb.else_effect_type,
      rb.else_effect_value,
      rb.else_effect_message,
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
  const defaultRulesName = 'DEFAULT_VALIDATION_RULE_SET';
  const presetBlock = includePreset
    ? `\n/** Exported rule graph ready to load or seed from your API/DB */\nexport const ${defaultRulesName}: ValidationRuleDocument = ${serializeValidationDoc(doc)};\n`
    : '';
  const defaultDocFallback = includePreset ? defaultRulesName : 'undefined';

  return `import {
  AfterContentInit,
  ChangeDetectorRef,
  DestroyRef,
  Directive,
  ElementRef,
  forwardRef,
  Injectable,
  Input,
  OnChanges,
  Optional,
  Renderer2,
  signal,
  SimpleChanges,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormGroup,
  NG_VALIDATORS,
  NgForm,
  ValidationErrors,
  Validator,
  ValidatorFn,
  Validators,
} from '@angular/forms';

export type RuleFieldType =
  | 'string'
  | 'number'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'enum'
  | 'date'
  | 'datetime'
  | 'time'
  | 'guid'
  | 'array'
  | 'object';
export type RuleOperator =
  | 'equals' | 'notEquals' | 'in' | 'notIn' | 'contains' | 'notContains' | 'startsWith' | 'endsWith'
  | 'gt' | 'gte' | 'lt' | 'lte' | 'between' | 'lengthGt' | 'lengthLt'
  | 'isEmpty' | 'isNotEmpty' | 'isTrue' | 'isFalse' | 'matchesRegex';
export type RuleEffectKind =
  | 'required' | 'optional' | 'disabled' | 'readonly' | 'hidden' | 'setValue' | 'clearValue'
  | 'customError' | 'warning' | 'min' | 'max' | 'minLength' | 'maxLength' | 'pattern';
export type ValidationBlockKind = 'condition' | 'group' | 'effect' | 'target';
export type ValidationErrorKind = 'required' | 'min' | 'max' | 'minLength' | 'maxLength' | 'pattern' | 'customError';

export interface RuleFieldDef {
  id: string;
  name: string;
  label: string;
  type: RuleFieldType;
  format?: string;
  required?: boolean;
  enumValues?: string[];
  defaultValue?: unknown;
  description?: string;
}

export interface ValidationBlockNode {
  id: string;
  kind: ValidationBlockKind;
  x: number;
  y: number;
  condition?: { fieldId: string; operator: RuleOperator; value: string; compareMode?: 'constant' | 'field'; compareFieldId?: string };
  group?: { combinator: 'AND' | 'OR'; negate?: boolean; label?: string };
  effect?: {
    effectType: RuleEffectKind;
    setValue?: string;
    message?: string;
    enabled?: boolean;
    priority?: number;
    onlyIfEmpty?: boolean;
    resetOnFalse?: boolean;
    elseEffectType?: RuleEffectKind;
    elseSetValue?: string;
    elseMessage?: string;
  };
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

export interface ValidationModelError {
  field: string;
  label: string;
  kind: ValidationErrorKind;
  message: string;
  rowIndex?: number;
}

export interface ValidationModelResult {
  isValid: boolean;
  errors: ValidationModelError[];
  byField: Record<string, ValidationModelError[]>;
  fieldStates: Record<string, FieldRuleState>;
  assignedValues: Record<string, unknown>;
  arrayRowStates?: Record<string, Array<Record<string, FieldRuleState>>>;
}

export interface FieldRuleState {
  fieldId: string;
  required: boolean;
  disabled: boolean;
  readonly: boolean;
  hidden: boolean;
  hasValueOverride: boolean;
  assignedValue?: unknown;
  onlyIfEmpty?: boolean;
  resetOnFalse?: boolean;
  minValue?: number;
  maxValue?: number;
  minBound?: string;
  maxBound?: string;
  minLength?: number;
  maxLength?: number;
  requiredMessage?: string;
  minMessage?: string;
  maxMessage?: string;
  minLengthMessage?: string;
  maxLengthMessage?: string;
  patternMessage?: string;
  otherLabel?: string;
  pattern?: string;
  patterns?: Array<{ regex: string; message?: string }>;
  customErrors: string[];
  warnings: string[];
  validationErrors?: string[];
  structuredErrors?: Array<{ kind: ValidationErrorKind; message: string }>;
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
  readonlyFields: Record<string, boolean>;
  assignedValues: Record<string, unknown>;
  messages: Record<string, string[]>;
  warnings: Record<string, string[]>;
  passLimitReached?: boolean;
}
${presetBlock}
const MAX_EVAL_PASSES = 6;
const MAX_REGEX_LENGTH = 512;

const OPERATOR_ALLOWED_TYPES: Partial<Record<RuleOperator, RuleFieldType[]>> = {
  in: ['string', 'enum', 'number', 'integer', 'decimal', 'date', 'datetime', 'time', 'guid', 'array'],
  notIn: ['string', 'enum', 'number', 'integer', 'decimal', 'date', 'datetime', 'time', 'guid', 'array'],
  contains: ['string', 'enum', 'guid', 'array', 'object'],
  notContains: ['string', 'enum', 'guid', 'array', 'object'],
  startsWith: ['string', 'enum', 'guid'],
  endsWith: ['string', 'enum', 'guid'],
  gt: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  gte: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  lt: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  lte: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  between: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  lengthGt: ['string', 'guid', 'array'],
  lengthLt: ['string', 'guid', 'array'],
  isTrue: ['boolean'],
  isFalse: ['boolean'],
  matchesRegex: ['string', 'guid'],
};

function isOperatorCompatible(op: RuleOperator, fieldType?: RuleFieldType): boolean {
  if (!fieldType) return true;
  const allowed = OPERATOR_ALLOWED_TYPES[op];
  return !allowed || allowed.includes(fieldType);
}

function isSafeRegexPattern(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > MAX_REGEX_LENGTH) return false;
  let inCharClass = false;
  const groupHasQuantifier: boolean[] = [];
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\\\') { i++; continue; }
    if (ch === '[' && !inCharClass) { inCharClass = true; continue; }
    if (ch === ']' && inCharClass) { inCharClass = false; continue; }
    if (inCharClass) continue;
    if (ch === '(') { groupHasQuantifier.push(false); continue; }
    if (ch === ')') {
      const innerHadQuant = groupHasQuantifier.pop() ?? false;
      const next = pattern[i + 1] ?? '';
      const hasOuterQuant = next === '+' || next === '*' || next === '{';
      if (hasOuterQuant) {
        if (innerHadQuant) return false;
        if (groupHasQuantifier.length > 0) groupHasQuantifier[groupHasQuantifier.length - 1] = true;
      }
      continue;
    }
    if ((ch === '+' || ch === '*' || ch === '{') && groupHasQuantifier.length > 0) {
      groupHasQuantifier[groupHasQuantifier.length - 1] = true;
    }
  }
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
}

function parseLocaleNumber(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  let s = val.trim().replace(/[\\s\\u00A0\\u202F']/g, '');
  if (!s) return null;
  const signMatch = /^[+-]/.exec(s);
  const sign = signMatch ? signMatch[0] : '';
  if (sign) s = s.slice(1);
  if (!s) return null;

  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot !== -1 && lastComma !== -1) {
    s = lastComma > lastDot ? s.replace(/\\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma !== -1) {
    const commas = (s.match(/,/g) || []).length;
    if (commas > 1) {
      if (!/^\\d{1,3}(,\\d{3})+$/.test(s)) return null;
      s = s.replace(/,/g, '');
    } else if (/^[1-9]\\d{0,2},\\d{3}$/.test(s)) {
      s = s.replace(',', '');
    } else {
      s = s.replace(',', '.');
    }
  } else if (lastDot !== -1) {
    const dots = (s.match(/\\./g) || []).length;
    if (dots > 1) {
      if (!/^\\d{1,3}(\\.\\d{3})+$/.test(s)) return null;
      s = s.replace(/\\./g, '');
    }
  }
  if (!/^(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?$/.test(s)) return null;
  const n = Number(sign + s);
  return Number.isFinite(n) ? n : null;
}

function parseDateYmdMs(val: unknown): number | null {
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    if (
      val.getUTCHours() === 0 && val.getUTCMinutes() === 0 && val.getUTCSeconds() === 0 &&
      val.getUTCMilliseconds() === 0 && (val.getHours() !== 0 || val.getMinutes() !== 0)
    ) {
      return Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate());
    }
    return Date.UTC(val.getFullYear(), val.getMonth(), val.getDate());
  }
  if (typeof val !== 'string') return null;
  const s = val.trim();
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})(?:$|[T\\s])/.exec(s);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.getTime();
}

function parseDateTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.getTime();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s) return null;
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return parseDateYmdMs(s);
  const iso = /^(\\d{4})-(\\d{2})-(\\d{2})(?:T|\\s)(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,9}))?)?(Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  if (!iso || parseDateYmdMs(\`\${iso[1]}-\${iso[2]}-\${iso[3]}\`) === null) return null;
  const hh = Number(iso[4]), mm = Number(iso[5]), ss = Number(iso[6] ?? '0');
  if (hh > 23 || mm > 59 || ss > 59) return null;
  const parsed = Date.parse(s.includes(' ') ? s.replace(' ', 'T') : s);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseTimeMs(val: unknown): number | null {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime())
      ? null
      : ((val.getHours() * 60 + val.getMinutes()) * 60 + val.getSeconds()) * 1000 + val.getMilliseconds();
  }
  if (typeof val !== 'string') return null;
  const s = val.trim();
  const bare = /^(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?$/.exec(s);
  const iso = /^(?:\\d{4}-\\d{2}-\\d{2}(?:T|\\s))(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?(?:Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  const m = bare ?? iso;
  if (!m) return null;
  const hh = Number(m[1]), mm = Number(m[2]), ss = Number(m[3] ?? '0'), ms = Number((m[4] ?? '0').padEnd(3, '0'));
  if (hh > 23 || mm > 59 || ss > 59) return null;
  return ((hh * 60 + mm) * 60 + ss) * 1000 + ms;
}

function parseBooleanConstant(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1 ? true : val === 0 ? false : null;
  if (typeof val !== 'string') return null;
  const t = val.trim().toLowerCase();
  if (t === 'true' || t === '1' || t === 'yes' || t === 'on') return true;
  if (t === 'false' || t === '0' || t === 'no' || t === 'off') return false;
  return null;
}

function normalizeGuidValue(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const cleaned = val.trim().replace(/^[{(\\s]+|[})\\s]+$/g, '');
  if (!cleaned) return null;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleaned)) return cleaned.toLowerCase();
  if (/^[0-9a-f]{32}$/i.test(cleaned)) {
    const h = cleaned.toLowerCase();
    return \`\${h.slice(0, 8)}-\${h.slice(8, 12)}-\${h.slice(12, 16)}-\${h.slice(16, 20)}-\${h.slice(20)}\`;
  }
  return null;
}

function parseListConstant(raw: string): string[] {
  const s = (raw ?? '').trim();
  if (!s) return [];
  if (s.startsWith('[') && s.endsWith(']')) {
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return parsed.map(x => String(x).trim()).filter(Boolean);
    } catch { /* fallback */ }
  }
  const items: string[] = [];
  let cur = '';
  let quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ((ch === '"' || ch === "'") && s[i - 1] !== '\\\\') {
      if (quote === ch) quote = null;
      else if (!quote) quote = ch;
      else cur += ch;
      continue;
    }
    if (!quote && (ch === ',' || ch === ';' || ch === '|')) {
      if (cur.trim()) items.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

function normalizeArrayItems(val: unknown): unknown[] {
  if (val === undefined || val === null || val === -1 || val === '-1') return [];
  if (Array.isArray(val)) return val.filter(v => v !== -1 && v !== '-1');
  if (typeof val === 'string') {
    const t = val.trim();
    if (!t) return [];
    if (t.startsWith('[') && t.endsWith(']')) {
      try {
        const parsed = JSON.parse(t);
        if (Array.isArray(parsed)) return parsed.filter(v => v !== -1 && v !== '-1');
      } catch { /* fallback */ }
    }
    return parseListConstant(t).filter(v => v !== '-1');
  }
  return [val];
}

function isEmptyValue(val: unknown, fieldType?: RuleFieldType): boolean {
  if (val === undefined || val === null) return true;
  if (fieldType === 'boolean') {
    if (typeof val === 'boolean') return false;
    if (typeof val === 'string') return val.trim() === '';
    return typeof val === 'number' ? !Number.isFinite(val) : false;
  }
  if (fieldType === 'number' || fieldType === 'integer' || fieldType === 'decimal') {
    if (typeof val === 'number') return !Number.isFinite(val);
    if (typeof val === 'string') return val.trim() === '';
    return false;
  }
  if (fieldType === 'array' || Array.isArray(val)) return normalizeArrayItems(val).length === 0;
  if (fieldType === 'object') {
    if (typeof val === 'string') return val.trim() === '' || val.trim() === '{}';
    if (typeof val === 'object' && !(val instanceof Date)) return Object.keys(val as object).length === 0;
  }
  if (val instanceof Date) return Number.isNaN(val.getTime());
  if (typeof val === 'number') return !Number.isFinite(val);
  if (typeof val === 'boolean') return false;
  if (typeof val === 'string') return val.trim() === '';
  if (typeof val === 'object') return Object.keys(val as object).length === 0;
  return false;
}

function formatMessageTemplate(template: string | undefined, fallback: string, ctx: { label: string; value?: string; otherLabel?: string }): string {
  const raw = template && template.trim() ? template.trim() : fallback;
  return raw
    .replace(/\\{label\\}/g, ctx.label)
    .replace(/\\{value\\}/g, ctx.value ?? '')
    .replace(/\\{otherLabel\\}/g, ctx.otherLabel ?? '');
}

/**
 * Generic Angular Validation Rule Engine Service.
 * Supports Reactive \`FormGroup\`, template-driven \`ngModel\` directives (\`VrFormRulesDirective\` / \`VrFieldRuleDirective\`),
 * type-aware dates/numbers/enums/arrays/objects, and model-level validation via \`validateModel(model, rules?)\`.
 */
@Injectable({ providedIn: 'root' })
export class ${className} {
  readonly defaultRules: ValidationRuleDocument | undefined = ${defaultDocFallback};
  private readonly baseValidators = new WeakMap<AbstractControl, ValidatorFn | null>();
  private readonly restoreValues = new WeakMap<AbstractControl, { value: unknown; resetOnFalse: boolean }>();

  /** Evaluates \`model\` against \`rules\` (or embedded \`defaultRules\`), skipping hidden & disabled fields. */
  validateModel<T extends object = Record<string, unknown>>(model: T, rules: ValidationRuleDocument | undefined = this.defaultRules): ValidationModelResult {
    if (!rules) throw new Error('No validation rules document provided to validateModel.');
    const evalRes = this.evaluate(rules, model);
    const fieldById = new Map(rules.fields.map(f => [f.id, f]));
    const errors: ValidationModelError[] = [];
    const byField: Record<string, ValidationModelError[]> = {};
    const assignedValues: Record<string, unknown> = {};

    const collect = (path: string, st: FieldRuleState, def?: RuleFieldDef, rowIndex?: number) => {
      if (st.hasValueOverride) assignedValues[path] = st.assignedValue;
      if (st.hidden || st.disabled) return;
      for (const item of st.structuredErrors ?? []) {
        const err: ValidationModelError = {
          field: path,
          label: def?.label ?? path,
          kind: item.kind,
          message: item.message,
          ...(rowIndex !== undefined ? { rowIndex } : {}),
        };
        errors.push(err);
        if (!byField[path]) byField[path] = [];
        byField[path].push(err);
      }
    };

    for (const [fid, st] of Object.entries(evalRes.fieldStates)) {
      if (this.parseArrayPath(fid)) continue;
      collect(fid, st, fieldById.get(fid));
    }
    if (evalRes.arrayRowStates) {
      for (const [arrayKey, rows] of Object.entries(evalRes.arrayRowStates)) {
        rows.forEach((rowMap, rowIdx) => {
          for (const [fid, st] of Object.entries(rowMap)) {
            const parsed = this.parseArrayPath(fid);
            if (!parsed) continue;
            collect(\`\${arrayKey}[\${rowIdx}].\${parsed.itemPath}\`, st, fieldById.get(fid), rowIdx);
          }
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      byField,
      fieldStates: evalRes.fieldStates,
      assignedValues,
      ...(evalRes.arrayRowStates ? { arrayRowStates: evalRes.arrayRowStates } : {}),
    };
  }

  /** Builds a trigger -> target field dependency map so ngModel controls only re-validate affected fields. */
  buildDependencyMap(rules: ValidationRuleDocument | undefined = this.defaultRules): Record<string, string[]> {
    if (!rules) return {};
    const deps = new Map<string, Set<string>>();
    const addDep = (src: string, tgt: string) => {
      if (!deps.has(src)) deps.set(src, new Set());
      deps.get(src)!.add(tgt);
    };
    const nodeById = new Map(rules.nodes.map(n => [n.id, n]));
    const incoming = new Map<string, string[]>();
    for (const n of rules.nodes) incoming.set(n.id, []);
    for (const e of rules.edges) {
      if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) incoming.get(e.toNodeId)!.push(e.fromNodeId);
    }
    const collectConds = (nid: string, seen = new Set<string>()): ValidationBlockNode[] => {
      if (seen.has(nid)) return [];
      seen.add(nid);
      const node = nodeById.get(nid);
      if (!node) return [];
      if (node.kind === 'condition') return [node];
      return (incoming.get(nid) ?? []).flatMap(pid => collectConds(pid, seen));
    };
    for (const f of rules.fields) addDep(f.id, f.id);
    for (const e of rules.edges) {
      const eff = nodeById.get(e.fromNodeId);
      const tgt = nodeById.get(e.toNodeId);
      if (!eff || eff.kind !== 'effect' || !tgt || tgt.kind !== 'target' || !tgt.target) continue;
      const tfid = tgt.target.fieldId;
      addDep(tfid, tfid);
      for (const c of collectConds(eff.id)) {
        if (c.condition?.fieldId) {
          addDep(c.condition.fieldId, tfid);
          const p = this.parseArrayPath(c.condition.fieldId);
          if (p) addDep(p.arrayKey, tfid);
        }
        if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) {
          addDep(c.condition.compareFieldId, tfid);
          const p = this.parseArrayPath(c.condition.compareFieldId);
          if (p) addDep(p.arrayKey, tfid);
        }
      }
    }
    const out: Record<string, string[]> = {};
    for (const [k, s] of deps.entries()) out[k] = Array.from(s);
    return out;
  }

  /** Evaluates a ValidationRuleDocument against plain form objects, typed interfaces, or class instances (cycle-safe, pass-limited). */
  evaluate<T extends object = Record<string, unknown>>(
    doc: ValidationRuleDocument | undefined = this.defaultRules,
    modelValues: T = {} as T
  ): RuleEvaluationResult {
    if (!doc) throw new Error('No validation rules document provided to evaluate.');
    const rawValues = modelValues as Record<string, unknown>;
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

    const resolveOtherLabel = (effectId: string, targetFid: string, seen = new Set<string>()): string => {
      const collect = (nid: string): ValidationBlockNode[] => {
        if (seen.has(nid)) return [];
        seen.add(nid);
        const nd = nodeById.get(nid);
        if (!nd) return [];
        if (nd.kind === 'condition') return [nd];
        return (incoming.get(nid) ?? []).flatMap(pid => collect(pid));
      };
      const conds = collect(effectId);
      for (const c of conds) {
        if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) {
          return fieldById.get(c.condition.compareFieldId)?.label ?? c.condition.compareFieldId;
        }
      }
      for (const c of conds) {
        const sid = c.condition?.fieldId;
        if (sid && sid !== targetFid) return fieldById.get(sid)?.label ?? sid;
      }
      return conds[0]?.condition?.fieldId ? fieldById.get(conds[0].condition.fieldId)?.label ?? conds[0].condition.fieldId : '';
    };

    let effectiveValues: Record<string, unknown> = { ...rawValues };
    let nodeStates: Record<string, boolean> = {};
    let fieldStates: Record<string, FieldRuleState> = {};
    const hiddenFields: Record<string, boolean> = {};
    const requiredFields: Record<string, boolean> = {};
    const disabledFields: Record<string, boolean> = {};
    const readonlyFields: Record<string, boolean> = {};
    const assignedValues: Record<string, unknown> = {};
    const messages: Record<string, string[]> = {};
    const warnings: Record<string, string[]> = {};
    let passLimitReached = false;

    const parseBoundNum = (field: RuleFieldDef | undefined, bound: string): number | null => {
      const ft = field?.type;
      if (ft === 'date') return parseDateYmdMs(bound);
      if (ft === 'datetime') return parseDateTimeMs(bound);
      if (ft === 'time') return parseTimeMs(bound);
      return parseLocaleNumber(bound);
    };

    for (let pass = 0; pass < MAX_EVAL_PASSES; pass++) {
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
          const cmpF = node.condition.compareMode === 'field' && node.condition.compareFieldId ? fieldById.get(node.condition.compareFieldId) : undefined;
          result = this.evalCondition(node.condition, effectiveValues, fieldById.get(node.condition.fieldId), cmpF);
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
        fieldStates[f.id] = {
          fieldId: f.id, required: req, disabled: false, readonly: false, hidden: false, hasValueOverride: false,
          customErrors: [], warnings: [], patterns: [], validationErrors: [], structuredErrors: [], messages: [], conflict: false,
        };
        requiredFields[f.id] = req;
        disabledFields[f.id] = false;
        readonlyFields[f.id] = false;
        hiddenFields[f.id] = false;
        delete assignedValues[f.id];
        messages[f.id] = [];
        warnings[f.id] = [];
      }

      const customErrEntries = new Map<string, Array<{ raw: string; otherLabel: string }>>();
      const nextEffectiveValues: Record<string, unknown> = { ...rawValues };
      const firingEffects: Array<{
        node: ValidationBlockNode;
        effectType: RuleEffectKind;
        setValue?: string;
        message?: string;
        onlyIfEmpty?: boolean;
        resetOnFalse?: boolean;
        priority: number;
      }> = [];
      for (const n of doc.nodes) {
        if (n.kind !== 'effect' || !n.effect || n.effect.enabled === false) continue;
        const prio = n.effect.priority ?? 100;
        if (nodeStates[n.id]) {
          firingEffects.push({
            node: n, effectType: n.effect.effectType, setValue: n.effect.setValue, message: n.effect.message,
            onlyIfEmpty: n.effect.onlyIfEmpty, resetOnFalse: n.effect.resetOnFalse, priority: prio,
          });
        } else if ((incoming.get(n.id)?.length ?? 0) > 0 && n.effect.elseEffectType) {
          firingEffects.push({
            node: n, effectType: n.effect.elseEffectType, setValue: n.effect.elseSetValue, message: n.effect.elseMessage,
            onlyIfEmpty: n.effect.onlyIfEmpty, resetOnFalse: n.effect.resetOnFalse, priority: prio,
          });
        }
      }
      firingEffects.sort((a, b) => a.priority - b.priority);

      for (const effEntry of firingEffects) {
        const n = effEntry.node;
        const targets = doc.edges
          .filter(e => e.fromNodeId === n.id)
          .map(e => nodeById.get(e.toNodeId))
          .filter((t): t is ValidationBlockNode => Boolean(t?.kind === 'target' && t.target));

        for (const t of targets) {
          const fid = t.target!.fieldId;
          const targetField = fieldById.get(fid);
          const st = fieldStates[fid] ?? (fieldStates[fid] = {
            fieldId: fid, required: false, disabled: false, readonly: false, hidden: false, hasValueOverride: false,
            customErrors: [], warnings: [], patterns: [], validationErrors: [], structuredErrors: [], messages: [], conflict: false,
          });
          const otherLabel = resolveOtherLabel(n.id, fid);
          if (!st.otherLabel && otherLabel) st.otherLabel = otherLabel;
          const kind = effEntry.effectType;
          const rawSet = effEntry.setValue;
          const rawMsg = effEntry.message;

          if (kind === 'required') {
            st.required = requiredFields[fid] = true;
            if (rawMsg?.trim()) st.requiredMessage = rawMsg.trim();
          }
          if (kind === 'optional') {
            st.required = requiredFields[fid] = false;
            st.requiredMessage = undefined;
          }
          if (kind === 'disabled') st.disabled = disabledFields[fid] = true;
          if (kind === 'readonly') st.readonly = readonlyFields[fid] = true;
          if (kind === 'hidden') st.hidden = hiddenFields[fid] = true;
          if (kind === 'min' && rawSet !== undefined && rawSet.trim() !== '') {
            const cand = rawSet.trim();
            const candC = parseBoundNum(targetField, cand);
            const curC = st.minBound !== undefined ? parseBoundNum(targetField, st.minBound) : null;
            if (st.minBound === undefined || (candC !== null && (curC === null || candC > curC))) {
              st.minBound = cand;
              const minN = parseLocaleNumber(cand);
              if (minN !== null) st.minValue = minN;
              if (rawMsg?.trim()) st.minMessage = rawMsg.trim();
            }
          }
          if (kind === 'max' && rawSet !== undefined && rawSet.trim() !== '') {
            const cand = rawSet.trim();
            const candC = parseBoundNum(targetField, cand);
            const curC = st.maxBound !== undefined ? parseBoundNum(targetField, st.maxBound) : null;
            if (st.maxBound === undefined || (candC !== null && (curC === null || candC < curC))) {
              st.maxBound = cand;
              const maxN = parseLocaleNumber(cand);
              if (maxN !== null) st.maxValue = maxN;
              if (rawMsg?.trim()) st.maxMessage = rawMsg.trim();
            }
          }
          if (kind === 'minLength' && rawSet !== undefined && rawSet.trim() !== '') {
            const ln = parseLocaleNumber(rawSet.trim());
            if (ln !== null) {
              const intLen = Math.max(0, Math.trunc(ln));
              if (st.minLength === undefined || intLen > st.minLength) {
                st.minLength = intLen;
                if (rawMsg?.trim()) st.minLengthMessage = rawMsg.trim();
              }
            }
          }
          if (kind === 'maxLength' && rawSet !== undefined && rawSet.trim() !== '') {
            const ln = parseLocaleNumber(rawSet.trim());
            if (ln !== null) {
              const intLen = Math.max(0, Math.trunc(ln));
              if (st.maxLength === undefined || intLen < st.maxLength) {
                st.maxLength = intLen;
                if (rawMsg?.trim()) st.maxLengthMessage = rawMsg.trim();
              }
            }
          }
          if (kind === 'pattern' && rawSet) {
            const patMsg = rawMsg?.trim() || undefined;
            if (!st.patterns) st.patterns = [];
            if (!st.patterns.some(p => p.regex === rawSet)) st.patterns.push({ regex: rawSet, message: patMsg });
            if (!st.pattern) {
              st.pattern = rawSet;
              if (patMsg) st.patternMessage = patMsg;
            }
          }
          if (kind === 'customError') {
            const errRaw = rawMsg?.trim() || rawSet?.trim() || '';
            const arr = customErrEntries.get(fid) ?? [];
            arr.push({ raw: errRaw, otherLabel });
            customErrEntries.set(fid, arr);
          }
          if (kind === 'warning') {
            const warnRaw = rawMsg?.trim() || rawSet?.trim() || '';
            if (warnRaw) {
              const formattedWarn = formatMessageTemplate(warnRaw, warnRaw, {
                label: targetField?.label ?? fid,
                value: String(this.readFieldValue(nextEffectiveValues, fid) ?? ''),
                otherLabel,
              });
              if (!st.warnings.includes(formattedWarn)) {
                st.warnings.push(formattedWarn);
                warnings[fid] = st.warnings;
              }
              if (!st.messages.includes(formattedWarn)) {
                st.messages.push(formattedWarn);
                messages[fid] = st.messages;
              }
            }
          }
          if (kind === 'setValue') {
            const rawCur = this.readFieldValue(rawValues, fid);
            if (!effEntry.onlyIfEmpty || isEmptyValue(rawCur, targetField?.type)) {
              const val = this.parseTypedValue(rawSet, targetField);
              st.hasValueOverride = true;
              st.onlyIfEmpty = Boolean(effEntry.onlyIfEmpty);
              st.resetOnFalse = Boolean(effEntry.resetOnFalse);
              st.assignedValue = val;
              assignedValues[fid] = val;
              nextEffectiveValues[fid] = val;
            }
          }
          if (kind === 'clearValue') {
            const cleared = targetField?.type === 'boolean' ? false : targetField?.type === 'array' ? [] : targetField?.type === 'object' ? {} : '';
            st.hasValueOverride = true;
            st.resetOnFalse = Boolean(effEntry.resetOnFalse);
            st.assignedValue = cleared;
            assignedValues[fid] = cleared;
            nextEffectiveValues[fid] = cleared;
          }
          if (kind !== 'customError' && kind !== 'warning' && rawMsg?.trim()) {
            const formatted = formatMessageTemplate(rawMsg, rawMsg, {
              label: targetField?.label ?? fid,
              value: rawSet ?? String(this.readFieldValue(nextEffectiveValues, fid) ?? ''),
              otherLabel,
            });
            if (!st.messages.includes(formatted)) {
              st.messages.push(formatted);
              messages[fid] = st.messages;
            }
          }
          st.conflict = st.required && (st.hidden || st.disabled);
        }
      }

      for (const st of Object.values(fieldStates)) {
        const tf = fieldById.get(st.fieldId);
        const label = tf?.label ?? st.fieldId;
        const fVal = this.readFieldValue(nextEffectiveValues, st.fieldId);
        const displayVal = fVal instanceof Date ? fVal.toISOString() : Array.isArray(fVal) ? normalizeArrayItems(fVal).join(', ') : fVal && typeof fVal === 'object' ? JSON.stringify(fVal) : String(fVal ?? '');
        const emptyVal = isEmptyValue(fVal, tf?.type);
        const structured: Array<{ kind: ValidationErrorKind; message: string }> = [];

        if (!st.disabled && !st.hidden) {
          const cbFail = tf?.type === 'boolean' && tf.format === 'checkbox' && fVal !== true;
          if (st.required && (emptyVal || cbFail)) {
            structured.push({
              kind: 'required',
              message: formatMessageTemplate(st.requiredMessage, \`\${label} is required.\`, { label, value: displayVal, otherLabel: st.otherLabel }),
            });
          }
          if (st.minBound !== undefined && !emptyVal && this.isBoundViolated(tf, fVal, st.minBound, 'min')) {
            structured.push({
              kind: 'min',
              message: formatMessageTemplate(st.minMessage, this.defaultBoundMessage(tf, label, st.minBound, 'min'), { label, value: st.minBound, otherLabel: st.otherLabel }),
            });
          }
          if (st.maxBound !== undefined && !emptyVal && this.isBoundViolated(tf, fVal, st.maxBound, 'max')) {
            structured.push({
              kind: 'max',
              message: formatMessageTemplate(st.maxMessage, this.defaultBoundMessage(tf, label, st.maxBound, 'max'), { label, value: st.maxBound, otherLabel: st.otherLabel }),
            });
          }
          if ((st.minLength !== undefined || st.maxLength !== undefined) && !emptyVal) {
            const isArr = tf?.type === 'array' || Array.isArray(fVal);
            const actualLen = isArr ? normalizeArrayItems(fVal).length : String(fVal).length;
            const unit = isArr ? 'items' : 'characters';
            if (st.minLength !== undefined && actualLen < st.minLength) {
              structured.push({
                kind: 'minLength',
                message: formatMessageTemplate(st.minLengthMessage, \`\${label} must have at least \${st.minLength} \${unit}.\`, { label, value: String(st.minLength), otherLabel: st.otherLabel }),
              });
            }
            if (st.maxLength !== undefined && actualLen > st.maxLength) {
              structured.push({
                kind: 'maxLength',
                message: formatMessageTemplate(st.maxLengthMessage, \`\${label} must have at most \${st.maxLength} \${unit}.\`, { label, value: String(st.maxLength), otherLabel: st.otherLabel }),
              });
            }
          }
          const patList = st.patterns?.length ? st.patterns : st.pattern ? [{ regex: st.pattern, message: st.patternMessage }] : [];
          for (const pat of patList) {
            if (emptyVal) continue;
            if (!isSafeRegexPattern(pat.regex)) {
              structured.push({ kind: 'pattern', message: 'Invalid or unsafe regex pattern configured.' });
            } else if (!new RegExp(pat.regex).test(String(fVal))) {
              structured.push({
                kind: 'pattern',
                message: formatMessageTemplate(pat.message ?? st.patternMessage, \`\${label} does not match pattern /\${pat.regex}/.\`, { label, value: displayVal, otherLabel: st.otherLabel }),
              });
            }
          }
          for (const ce of customErrEntries.get(st.fieldId) ?? []) {
            const msg = formatMessageTemplate(ce.raw, \`\${label} failed custom validation.\`, { label, value: displayVal, otherLabel: ce.otherLabel });
            if (!st.customErrors.includes(msg)) st.customErrors.push(msg);
            structured.push({ kind: 'customError', message: msg });
          }
        }
        st.structuredErrors = structured;
        st.validationErrors = structured.map(s => s.message);
      }

      if (JSON.stringify(nextEffectiveValues) === JSON.stringify(effectiveValues)) break;
      effectiveValues = nextEffectiveValues;
      if (pass === MAX_EVAL_PASSES - 1) passLimitReached = true;
    }

    return { nodeStates, fieldStates, hiddenFields, requiredFields, disabledFields, readonlyFields, assignedValues, messages, warnings, ...(passLimitReached ? { passLimitReached: true } : {}) };
  }

  /** Resolves human-friendly error messages for a single control, combining active rule errors & Angular built-in validators cleanly. */
  getControlErrors(
    control: AbstractControl | null | undefined,
    fieldId: string,
    evalResult?: RuleEvaluationResult | ValidationModelResult | null,
    rules: ValidationRuleDocument | undefined = this.defaultRules,
    rowIndex?: number
  ): string[] {
    const parsed = this.parseArrayPath(fieldId);
    const st =
      rowIndex !== undefined && parsed
        ? evalResult?.arrayRowStates?.[parsed.arrayKey]?.[rowIndex]?.[fieldId]
        : evalResult?.fieldStates?.[fieldId];
    if (st?.hidden || st?.disabled) return [];

    const out: string[] = [];
    const seen = new Set<string>();
    const pushMsg = (m: string | undefined) => {
      const t = m?.trim();
      if (t && !seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    };

    const structured = st?.structuredErrors;
    const coveredKinds = new Set<string>(structured?.map(s => s.kind) ?? []);
    for (const s of structured ?? []) pushMsg(s.message);
    for (const v of st?.validationErrors ?? []) pushMsg(v);

    const fieldDef = rules?.fields.find(f => f.id === fieldId);
    const label = fieldDef?.label ?? fieldId;
    const errs = control?.errors;
    if (!errs) return out;

    for (const [key, val] of Object.entries(errs)) {
      if (key === 'vrErrors' || key === 'invalidPattern') continue;
      if (key === 'required') {
        if (!coveredKinds.has('required')) pushMsg(\`\${label} is required.\`);
      } else if (key === 'email') {
        pushMsg(\`\${label} must be a valid email address.\`);
      } else if (key === 'minlength' && val && typeof val === 'object') {
        const reqLen = (val as { requiredLength?: number }).requiredLength;
        pushMsg(\`\${label} must be at least \${reqLen ?? ''} characters.\`);
      } else if (key === 'maxlength' && val && typeof val === 'object') {
        const reqLen = (val as { requiredLength?: number }).requiredLength;
        pushMsg(\`\${label} must be at most \${reqLen ?? ''} characters.\`);
      } else if (key === 'min' && val && typeof val === 'object') {
        if (!coveredKinds.has('min')) pushMsg(\`\${label} must be ≥ \${(val as { min?: unknown }).min ?? ''}.\`);
      } else if (key === 'max' && val && typeof val === 'object') {
        if (!coveredKinds.has('max')) pushMsg(\`\${label} must be ≤ \${(val as { max?: unknown }).max ?? ''}.\`);
      } else if (key === 'pattern') {
        if (!coveredKinds.has('pattern')) pushMsg(\`\${label} does not match the required pattern.\`);
      } else if (key === 'validationRuleError') {
        if (Array.isArray(val)) val.forEach(item => pushMsg(String(item)));
        else if (typeof val === 'string') pushMsg(val);
      } else if (typeof val === 'string') {
        pushMsg(val);
      } else if (val) {
        pushMsg(\`\${label}: \${key}\`);
      }
    }
    return out;
  }

  /** Returns the primary error message for a control, or \`null\` when valid / hidden / disabled. */
  getControlError(
    control: AbstractControl | null | undefined,
    fieldId: string,
    evalResult?: RuleEvaluationResult | ValidationModelResult | null,
    rules: ValidationRuleDocument | undefined = this.defaultRules,
    rowIndex?: number
  ): string | null {
    return this.getControlErrors(control, fieldId, evalResult, rules, rowIndex)[0] ?? null;
  }

  /** Applies evaluated required, disabled, validators & setValue/clearValue states onto an Angular FormGroup (using getRawValue for disabled controls). */
  applyToFormGroup(form: FormGroup, doc: ValidationRuleDocument | undefined = this.defaultRules): RuleEvaluationResult {
    if (!doc) throw new Error('No validation rules document provided to applyToFormGroup.');
    const rawValues = form.getRawValue() as Record<string, unknown>;
    const res = this.evaluate(doc, rawValues);
    const fieldMap = new Map(doc.fields.map(f => [f.id, f]));

    for (const [fieldId, st] of Object.entries(res.fieldStates)) {
      if (this.parseArrayPath(fieldId)) continue;
      const ctrl = form.get(fieldId);
      if (ctrl) this.applyStateToControl(ctrl, st, fieldMap.get(fieldId));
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
            if (ctrl) this.applyStateToControl(ctrl, st, fieldMap.get(fieldId));
          }
        });
      }
    }

    return res;
  }

  private applyStateToControl(ctrl: AbstractControl, st: FieldRuleState, fieldDef?: RuleFieldDef): void {
    if (!this.baseValidators.has(ctrl)) this.baseValidators.set(ctrl, ctrl.validator ?? null);
    const base = this.baseValidators.get(ctrl) ?? null;

    if (st.hasValueOverride) {
      if (!this.restoreValues.has(ctrl)) {
        this.restoreValues.set(ctrl, { value: ctrl.value, resetOnFalse: Boolean(st.resetOnFalse) });
      }
      if (ctrl.value !== st.assignedValue) ctrl.setValue(st.assignedValue, { emitEvent: false });
    } else if (this.restoreValues.has(ctrl)) {
      const snap = this.restoreValues.get(ctrl)!;
      this.restoreValues.delete(ctrl);
      if (snap.resetOnFalse && ctrl.value !== snap.value) ctrl.setValue(snap.value, { emitEvent: false });
    }

    if (st.disabled) {
      if (ctrl.enabled) ctrl.disable({ emitEvent: false });
    } else {
      if (ctrl.disabled) ctrl.enable({ emitEvent: false });
    }

    const fns: ValidatorFn[] = [];
    if (base) fns.push(base);
    if (!st.hidden && !st.disabled) {
      if (st.required) {
        if (fieldDef?.type === 'boolean' && fieldDef.format === 'checkbox') fns.push(Validators.requiredTrue);
        else fns.push(c => (isEmptyValue(c.value, fieldDef?.type) ? { required: true } : null));
      }
      if (st.minBound !== undefined || st.minValue !== undefined) {
        const b = st.minBound ?? String(st.minValue);
        fns.push(c => (!isEmptyValue(c.value, fieldDef?.type) && this.isBoundViolated(fieldDef, c.value, b, 'min') ? { min: { min: b, actual: c.value } } : null));
      }
      if (st.maxBound !== undefined || st.maxValue !== undefined) {
        const b = st.maxBound ?? String(st.maxValue);
        fns.push(c => (!isEmptyValue(c.value, fieldDef?.type) && this.isBoundViolated(fieldDef, c.value, b, 'max') ? { max: { max: b, actual: c.value } } : null));
      }
      if (st.minLength !== undefined) {
        const minL = st.minLength;
        fns.push(c => {
          if (isEmptyValue(c.value, fieldDef?.type)) return null;
          const actualLength = fieldDef?.type === 'array' || Array.isArray(c.value) ? normalizeArrayItems(c.value).length : String(c.value).length;
          return actualLength < minL ? { minlength: { requiredLength: minL, actualLength } } : null;
        });
      }
      if (st.maxLength !== undefined) {
        const maxL = st.maxLength;
        fns.push(c => {
          if (isEmptyValue(c.value, fieldDef?.type)) return null;
          const actualLength = fieldDef?.type === 'array' || Array.isArray(c.value) ? normalizeArrayItems(c.value).length : String(c.value).length;
          return actualLength > maxL ? { maxlength: { requiredLength: maxL, actualLength } } : null;
        });
      }
      const patList = st.patterns?.length ? st.patterns : st.pattern ? [{ regex: st.pattern }] : [];
      for (const pat of patList) {
        fns.push(isSafeRegexPattern(pat.regex) ? Validators.pattern(pat.regex) : () => ({ invalidPattern: pat.regex }));
      }
      if (st.customErrors.length > 0) {
        const errs = [...st.customErrors];
        fns.push(() => ({ validationRuleError: errs }));
      }
    }
    ctrl.setValidators(fns.length > 0 ? Validators.compose(fns) : null);
    ctrl.updateValueAndValidity({ emitEvent: false });
  }

  private isBoundViolated(field: RuleFieldDef | undefined, val: unknown, bound: string, mode: 'min' | 'max'): boolean {
    const ft = field?.type;
    if (ft === 'date' || ft === 'datetime' || ft === 'time') {
      const a = ft === 'date' ? parseDateYmdMs(val) : ft === 'datetime' ? parseDateTimeMs(val) : parseTimeMs(val);
      const b = ft === 'date' ? parseDateYmdMs(bound) : ft === 'datetime' ? parseDateTimeMs(bound) : parseTimeMs(bound);
      if (a === null || b === null) return false;
      return mode === 'min' ? a < b : a > b;
    }
    const bNum = parseLocaleNumber(bound);
    if (bNum === null) return false;
    if (ft === 'string' || ft === 'guid') return mode === 'min' ? String(val).length < bNum : String(val).length > bNum;
    if (ft === 'array') return mode === 'min' ? normalizeArrayItems(val).length < bNum : normalizeArrayItems(val).length > bNum;
    const aNum = parseLocaleNumber(val);
    if (aNum === null) return false;
    return mode === 'min' ? aNum < bNum : aNum > bNum;
  }

  private defaultBoundMessage(field: RuleFieldDef | undefined, label: string, bound: string, mode: 'min' | 'max'): string {
    const ft = field?.type;
    if (ft === 'string' || ft === 'guid') return mode === 'min' ? \`\${label} must be at least \${bound} characters.\` : \`\${label} must be at most \${bound} characters.\`;
    if (ft === 'array') return mode === 'min' ? \`\${label} must have at least \${bound} items.\` : \`\${label} must have at most \${bound} items.\`;
    if (ft === 'date' || ft === 'datetime' || ft === 'time') return mode === 'min' ? \`\${label} must be on or after \${bound}.\` : \`\${label} must be on or before \${bound}.\`;
    return mode === 'min' ? \`\${label} must be ≥ \${bound}.\` : \`\${label} must be ≤ \${bound}.\`;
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
    destroyRef: DestroyRef,
    onEvaluated?: (result: RuleEvaluationResult) => void
  ): RuleEvaluationResult;
  watchFormGroup(
    form: FormGroup,
    doc: ValidationRuleDocument | undefined,
    destroyRef: DestroyRef,
    onEvaluated?: (result: RuleEvaluationResult) => void
  ): RuleEvaluationResult;
  watchFormGroup(
    form: FormGroup,
    docOrDestroyRef: ValidationRuleDocument | DestroyRef | undefined,
    destroyRefOrCb?: DestroyRef | ((result: RuleEvaluationResult) => void),
    onEvaluated?: (result: RuleEvaluationResult) => void
  ): RuleEvaluationResult {
    const isDirect = docOrDestroyRef instanceof DestroyRef;
    const doc = isDirect ? this.defaultRules : (docOrDestroyRef ?? this.defaultRules);
    const destroyRef = isDirect ? docOrDestroyRef : (destroyRefOrCb as DestroyRef);
    const cb = isDirect ? (destroyRefOrCb as ((result: RuleEvaluationResult) => void) | undefined) : onEvaluated;
    if (!doc) throw new Error('No validation rules document provided to watchFormGroup.');
    const initial = this.applyToFormGroup(form, doc);
    cb?.(initial);
    form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => {
      cb?.(this.applyToFormGroup(form, doc));
    });
    return initial;
  }

  private parseTypedValue(raw: string | undefined, field?: RuleFieldDef): unknown {
    const s = raw ?? '';
    if (!field) return s;
    if (field.type === 'boolean') return parseBooleanConstant(s) ?? false;
    if (field.type === 'number' || field.type === 'integer' || field.type === 'decimal') {
      const n = parseLocaleNumber(s);
      return s.trim() !== '' && n !== null ? (field.type === 'integer' ? Math.trunc(n) : n) : s;
    }
    if (field.type === 'guid') return normalizeGuidValue(s) ?? s.trim();
    if (field.type === 'array') return normalizeArrayItems(s);
    if (field.type === 'object') {
      try {
        const p = JSON.parse(s);
        if (p && typeof p === 'object' && !Array.isArray(p)) return p;
      } catch { return s; }
    }
    return s;
  }

  private parseComparable(raw: unknown, field: RuleFieldDef | undefined, isConstant: boolean): { ok: boolean; empty: boolean; kind: string; val: unknown } {
    const ft = field?.type;
    if (isEmptyValue(raw, ft)) return { ok: false, empty: true, kind: 'string', val: null };
    if (ft === 'date') { const m = parseDateYmdMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
    if (ft === 'datetime') { const m = parseDateTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
    if (ft === 'time') { const m = parseTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
    if (ft === 'number' || ft === 'integer' || ft === 'decimal') {
      const n = parseLocaleNumber(raw);
      return { ok: n !== null, empty: false, kind: 'number', val: n };
    }
    if (ft === 'boolean') {
      const b = parseBooleanConstant(raw);
      return { ok: b !== null, empty: false, kind: 'boolean', val: b };
    }
    if (ft === 'guid') {
      const g = normalizeGuidValue(String(raw));
      return { ok: g !== null, empty: false, kind: 'guid', val: g };
    }
    if (ft === 'enum') {
      const s = String(raw).trim();
      if (isConstant && field?.enumValues?.length) {
        const matched = field.enumValues.find(c => c.toLowerCase() === s.toLowerCase());
        return matched !== undefined ? { ok: true, empty: false, kind: 'enum', val: matched.toLowerCase() } : { ok: false, empty: false, kind: 'enum', val: null };
      }
      return { ok: true, empty: false, kind: 'enum', val: s.toLowerCase() };
    }
    if (ft === 'array') {
      const items = normalizeArrayItems(raw);
      return items.length > 0 ? { ok: true, empty: false, kind: 'array', val: items.map(x => String(x).trim().toLowerCase()) } : { ok: false, empty: true, kind: 'array', val: [] };
    }
    if (ft === 'object') {
      if (typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof Date)) return { ok: Object.keys(raw as object).length > 0, empty: false, kind: 'object', val: raw };
      if (typeof raw === 'string') {
        try {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object' && !Array.isArray(p)) return { ok: Object.keys(p).length > 0, empty: false, kind: 'object', val: p };
        } catch { return { ok: false, empty: false, kind: 'object', val: null }; }
      }
      return { ok: false, empty: false, kind: 'object', val: null };
    }
    return { ok: true, empty: false, kind: 'string', val: String(raw).trim().toLowerCase() };
  }

  private evalCondition(
    cond: NonNullable<ValidationBlockNode['condition']>,
    values: Record<string, unknown>,
    field?: RuleFieldDef,
    compareField?: RuleFieldDef
  ): boolean {
    if (field && !isOperatorCompatible(cond.operator, field.type)) return false;
    const actual = this.readFieldValue(values, cond.fieldId);
    const isFieldCompare = cond.compareMode === 'field' && Boolean(cond.compareFieldId);
    const targetField = isFieldCompare ? (compareField ?? field) : field;
    const targetRaw = isFieldCompare ? this.readFieldValue(values, cond.compareFieldId!) : (cond.value ?? '');
    const actualBlank = isEmptyValue(actual, field?.type);

    switch (cond.operator) {
      case 'isEmpty': return actualBlank;
      case 'isNotEmpty': return !actualBlank;
      case 'isTrue': return parseBooleanConstant(actual) === true;
      case 'isFalse': return parseBooleanConstant(actual) === false;
      case 'equals':
      case 'notEquals': {
        const pa = this.parseComparable(actual, field, false);
        const pt = this.parseComparable(targetRaw, targetField, !isFieldCompare);
        let eq = false;
        if (pa.ok && pt.ok) {
          if (pa.kind === 'array' && Array.isArray(pa.val) && Array.isArray(pt.val)) {
            const a = pa.val as string[], b = pt.val as string[];
            eq = a.length === b.length && a.every((v, i) => v === b[i]);
          } else if (pa.kind === 'object') eq = JSON.stringify(pa.val) === JSON.stringify(pt.val);
          else eq = pa.val === pt.val;
        }
        return cond.operator === 'equals' ? eq : !(pa.empty && pt.empty) && !eq;
      }
      case 'in':
      case 'notIn': {
        const rawList = Array.isArray(targetRaw) ? targetRaw.map(String) : parseListConstant(String(targetRaw ?? ''));
        const choices = rawList.map(c => this.parseComparable(c, targetField, !isFieldCompare)).filter(c => c.ok);
        const pa = this.parseComparable(actual, field, false);
        let match = false;
        if (pa.ok && choices.length > 0) {
          if (field?.type === 'array' && Array.isArray(pa.val)) {
            const flat = choices.flatMap(pc => (Array.isArray(pc.val) ? pc.val : [String(pc.val)]));
            match = (pa.val as string[]).some(x => flat.includes(x));
          } else match = choices.some(pc => pc.val === pa.val);
        }
        return cond.operator === 'in' ? match : !match;
      }
      case 'contains':
      case 'notContains': {
        if (isEmptyValue(targetRaw)) return false;
        if (actualBlank) return cond.operator === 'notContains';
        const needle = String(targetRaw ?? '').trim().toLowerCase();
        let has = false;
        if (field?.type === 'array' || Array.isArray(actual)) {
          has = normalizeArrayItems(actual).some(item => String(item).trim().toLowerCase().includes(needle));
        } else if (field?.type === 'object' && typeof actual === 'object' && actual !== null) {
          has = Object.keys(actual as object).some(k => k.toLowerCase() === needle) || JSON.stringify(actual).toLowerCase().includes(needle);
        } else {
          has = String(actual).trim().toLowerCase().includes(needle);
        }
        return cond.operator === 'contains' ? has : !has;
      }
      case 'startsWith':
      case 'endsWith': {
        if (actualBlank || isEmptyValue(targetRaw)) return false;
        const hay = String(actual).trim().toLowerCase();
        const needle = String(targetRaw ?? '').trim().toLowerCase();
        return needle.length > 0 && (cond.operator === 'startsWith' ? hay.startsWith(needle) : hay.endsWith(needle));
      }
      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        const ft = field?.type;
        const tft = targetField?.type ?? ft;
        const a = ft === 'date' ? parseDateYmdMs(actual) : ft === 'datetime' ? parseDateTimeMs(actual) : ft === 'time' ? parseTimeMs(actual) : parseLocaleNumber(actual);
        const b = tft === 'date' ? parseDateYmdMs(targetRaw) : tft === 'datetime' ? parseDateTimeMs(targetRaw) : tft === 'time' ? parseTimeMs(targetRaw) : parseLocaleNumber(targetRaw);
        if (a === null || b === null) return false;
        return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
      }
      case 'between': {
        const ft = field?.type;
        const rawStr = String(targetRaw ?? '').trim();
        const parts = Array.isArray(targetRaw)
          ? targetRaw
          : rawStr.includes('..')
            ? rawStr.split('..').map(p => p.trim()).filter(Boolean)
            : /\\s+to\\s+/i.test(rawStr)
              ? rawStr.split(/\\s+to\\s+/i).map(p => p.trim()).filter(Boolean)
              : parseListConstant(rawStr);
        if (parts.length < 2) return false;
        const parseN = (v: unknown) => ft === 'date' ? parseDateYmdMs(v) : ft === 'datetime' ? parseDateTimeMs(v) : ft === 'time' ? parseTimeMs(v) : parseLocaleNumber(v);
        const a = parseN(actual), b1 = parseN(parts[0]), b2 = parseN(parts[1]);
        if (a === null || b1 === null || b2 === null) return false;
        return a >= Math.min(b1, b2) && a <= Math.max(b1, b2);
      }
      case 'lengthGt':
      case 'lengthLt': {
        if (actualBlank) return false;
        const len = field?.type === 'array' || Array.isArray(actual) ? normalizeArrayItems(actual).length : String(actual).length;
        const tgtLen = parseLocaleNumber(targetRaw);
        if (tgtLen === null) return false;
        return cond.operator === 'lengthGt' ? len > tgtLen : len < tgtLen;
      }
      case 'matchesRegex': {
        const pat = String(targetRaw ?? '');
        if (actualBlank || !isSafeRegexPattern(pat)) return false;
        return new RegExp(pat).test(String(actual));
      }
    }
  }
}

@Directive({ selector: '[vrRules]', standalone: true, exportAs: 'vrForm' })
export class VrFormRulesDirective implements AfterContentInit, OnChanges {
  private _rules?: ValidationRuleDocument;
  @Input('vrRules') set vrRulesInput(val: ValidationRuleDocument | '' | undefined) {
    this._rules = val && typeof val === 'object' ? val : this.engine.defaultRules;
  }
  get rules(): ValidationRuleDocument | undefined { return this._rules; }
  set rules(v: ValidationRuleDocument | undefined) { this._rules = v; }
  @Input('vrModel') model?: object;
  readonly result = signal<ValidationModelResult | null>(null);
  readonly synced = signal(0);
  evaluationCount = 0;

  private readonly fields = new Set<VrFieldRuleDirective>();
  private dependencyMap: Record<string, string[]> = {};
  private lastSnapshotKey = '';
  private dispatchedKey = '';
  private dispatchedSnapshot: Record<string, unknown> = {};

  constructor(
    @Optional() private readonly ngForm: NgForm | null,
    private readonly engine: ${className},
    private readonly destroyRef: DestroyRef
  ) {
    this.rules = this.engine.defaultRules;
  }

  ngAfterContentInit(): void {
    this.dependencyMap = this.engine.buildDependencyMap(this.rules);
    this.evaluateOnce();
    this.ngForm?.valueChanges?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.handleModelUpdate(false));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['vrRulesInput']) {
      this.dependencyMap = this.engine.buildDependencyMap(this.rules);
      this.handleModelUpdate(true);
    } else if (changes['model']) {
      this.handleModelUpdate(false);
    }
  }

  registerField(field: VrFieldRuleDirective): void {
    this.fields.add(field);
    if (this.result()) field.scheduleUiSync(this.getFieldState(field.fieldId, field.vrRowIndex), () => this.synced.update(v => v + 1));
  }

  unregisterField(field: VrFieldRuleDirective): void { this.fields.delete(field); }

  notifyStandaloneControlChange(sourceField?: VrFieldRuleDirective): void {
    if (!this.rules || this.ngForm) return;
    const cur = this.readCurrentModel();
    const key = JSON.stringify(cur);
    if (key !== this.dispatchedKey) this.handleModelUpdate(false, sourceField);
  }

  private readCurrentModel(): Record<string, unknown> {
    if (this.model) return this.model as Record<string, unknown>;
    if (this.ngForm?.form) return this.ngForm.form.getRawValue() as Record<string, unknown>;
    const collected: Record<string, unknown> = {};
    for (const f of this.fields) {
      if (f.fieldId && !/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/.test(f.fieldId)) {
        this.writeDotValue(collected, f.fieldId, f.getControlValue());
      }
    }
    return collected;
  }

  private readDotValue(values: Record<string, unknown>, fieldId: string): unknown {
    if (fieldId in values) return values[fieldId];
    if (!fieldId.includes('.')) return undefined;
    let cur: unknown = values;
    for (const part of fieldId.split('.').filter(Boolean)) {
      if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
      cur = (cur as Record<string, unknown>)[part];
    }
    return cur;
  }

  private writeDotValue(target: Record<string, unknown>, path: string, val: unknown): void {
    const parts = path.split('.').filter(Boolean);
    let cur = target;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p] as Record<string, unknown>;
    }
    if (parts.length > 0) cur[parts[parts.length - 1]] = val;
  }

  ensureEvaluated(): ValidationModelResult | null {
    if (!this.rules) return null;
    const cur = this.readCurrentModel();
    const key = JSON.stringify(cur);
    if (!this.result() || key !== this.lastSnapshotKey) {
      this.evaluationCount++;
      this.lastSnapshotKey = key;
      this.result.set(this.engine.validateModel(cur, this.rules));
    }
    return this.result();
  }

  getErrorsForField(fieldId: string, rowIndex?: number): ValidationModelError[] {
    const res = this.ensureEvaluated();
    if (!res) return [];
    const m = rowIndex !== undefined ? fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/) : null;
    const key = m && rowIndex !== undefined ? \`\${m[1]}[\${rowIndex}].\${m[2]}\` : fieldId;
    return res.byField[key] ?? [];
  }

  getFieldState(fieldId: string, rowIndex?: number): FieldRuleState | undefined {
    const res = this.ensureEvaluated();
    if (!res) return undefined;
    const m = fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
    return m && rowIndex !== undefined ? res.arrayRowStates?.[m[1]]?.[rowIndex]?.[fieldId] : res.fieldStates[fieldId];
  }

  private evaluateOnce(): void {
    if (!this.rules) return;
    const cur = this.readCurrentModel();
    const key = JSON.stringify(cur);
    this.evaluationCount++;
    this.lastSnapshotKey = key;
    this.dispatchedKey = key;
    this.dispatchedSnapshot = JSON.parse(key) as Record<string, unknown>;
    this.result.set(this.engine.validateModel(cur, this.rules));
    queueMicrotask(() => {
      for (const f of this.fields) f.syncStateDeferred(this.getFieldState(f.fieldId, f.vrRowIndex), false);
      this.synced.update(v => v + 1);
    });
  }

  private handleModelUpdate(rulesChanged: boolean, sourceField?: VrFieldRuleDirective): void {
    if (!this.rules) return;
    const cur = this.readCurrentModel();
    const key = JSON.stringify(cur);
    if (!rulesChanged && key === this.dispatchedKey) return;
    const changedKeys = new Set<string>();
    if (rulesChanged) {
      this.rules.fields.forEach(f => changedKeys.add(f.id));
    } else {
      const checkedArrays = new Set<string>();
      for (const f of this.rules.fields) {
        const arrMatch = f.id.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
        if (arrMatch && !checkedArrays.has(arrMatch[1])) {
          checkedArrays.add(arrMatch[1]);
          if (JSON.stringify(this.readDotValue(this.dispatchedSnapshot, arrMatch[1])) !== JSON.stringify(this.readDotValue(cur, arrMatch[1]))) {
            changedKeys.add(arrMatch[1]);
            changedKeys.add(f.id);
          }
          continue;
        }
        if (JSON.stringify(this.readDotValue(this.dispatchedSnapshot, f.id)) !== JSON.stringify(this.readDotValue(cur, f.id))) {
          changedKeys.add(f.id);
        }
      }
    }
    if (rulesChanged || key !== this.lastSnapshotKey) {
      this.evaluationCount++;
      this.lastSnapshotKey = key;
      this.result.set(this.engine.validateModel(cur, this.rules));
    }
    this.dispatchedKey = key;
    this.dispatchedSnapshot = JSON.parse(key) as Record<string, unknown>;
    const affected = rulesChanged ? null : new Set(Array.from(changedKeys).flatMap(k => [k, ...(this.dependencyMap[k] ?? [])]));
    queueMicrotask(() => {
      for (const f of this.fields) {
        const revalidate = f !== sourceField && (affected === null || affected.has(f.fieldId));
        f.syncStateDeferred(this.getFieldState(f.fieldId, f.vrRowIndex), revalidate);
      }
      this.synced.update(v => v + 1);
    });
  }
}

@Directive({
  selector: '[ngModel][vrField], [ngModel][vrRuleField]',
  standalone: true,
  exportAs: 'vrField',
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => VrFieldRuleDirective), multi: true }],
})
export class VrFieldRuleDirective implements Validator, OnChanges {
  @Input('vrField') set vrFieldInput(val: string) { if (val) this.fieldId = val; }
  @Input('vrRuleField') set vrRuleFieldInput(val: string) { if (val) this.fieldId = val; }
  @Input() vrRowIndex?: number;
  fieldId = '';
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly hidden = signal(false);
  readonly required = signal(false);
  readonly warnings = signal<string[]>([]);
  private onValidatorChange?: () => void;
  private controlRef: AbstractControl | null = null;
  private subscribedCtrl: AbstractControl | null = null;
  private restoreSnap?: { value: unknown; resetOnFalse: boolean };

  constructor(
    @Optional() private readonly formDir: VrFormRulesDirective | null,
    private readonly el: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2,
    private readonly cdr: ChangeDetectorRef,
    private readonly destroyRef: DestroyRef
  ) {
    this.destroyRef.onDestroy(() => this.formDir?.unregisterField(this));
  }

  getControlValue(): unknown { return this.controlRef?.value; }

  ngOnChanges(): void { if (this.fieldId) this.formDir?.registerField(this); }

  validate(control: AbstractControl): ValidationErrors | null {
    this.controlRef = control;
    if (this.subscribedCtrl !== control) {
      this.subscribedCtrl = control;
      control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
        queueMicrotask(() => this.formDir?.notifyStandaloneControlChange());
      });
    }
    if (!this.formDir || !this.fieldId) return null;
    const st = this.formDir.getFieldState(this.fieldId, this.vrRowIndex);
    if (st && (st.hidden || st.disabled)) return null;
    const errs = this.formDir.getErrorsForField(this.fieldId, this.vrRowIndex);
    if (errs.length === 0) return null;
    const out: ValidationErrors = {};
    const customMsgs: string[] = [];
    for (const e of errs) {
      if (e.kind === 'required') out['required'] = true;
      else if (e.kind === 'min') out['min'] = e.message;
      else if (e.kind === 'max') out['max'] = e.message;
      else if (e.kind === 'minLength') out['minlength'] = e.message;
      else if (e.kind === 'maxLength') out['maxlength'] = e.message;
      else if (e.kind === 'pattern') out['pattern'] = e.message;
      else customMsgs.push(e.message);
    }
    if (customMsgs.length > 0) out['validationRuleError'] = customMsgs.length === 1 ? customMsgs[0] : customMsgs;
    out['vrErrors'] = errs;
    return out;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
    if (this.fieldId) this.formDir?.registerField(this);
  }

  scheduleUiSync(st: FieldRuleState | undefined, onDone?: () => void): void {
    queueMicrotask(() => {
      this.syncStateDeferred(st, false);
      onDone?.();
    });
  }

  syncStateDeferred(st: FieldRuleState | undefined, triggerRevalidate: boolean): void {
    if (!st) return;
    this.disabled.set(st.disabled);
    this.readonly.set(st.readonly);
    this.hidden.set(st.hidden);
    this.required.set(st.required);
    this.warnings.set(st.warnings ?? []);
    this.renderer.setProperty(this.el.nativeElement, 'disabled', st.disabled);
    this.renderer.setProperty(this.el.nativeElement, 'readOnly', st.readonly);
    this.renderer.setProperty(this.el.nativeElement, 'hidden', st.hidden);
    const ctrl = this.controlRef;
    if (ctrl) {
      if (st.hasValueOverride) {
        if (!this.restoreSnap) this.restoreSnap = { value: ctrl.value, resetOnFalse: Boolean(st.resetOnFalse) };
        if (ctrl.value !== st.assignedValue) ctrl.setValue(st.assignedValue, { emitEvent: false });
      } else if (this.restoreSnap) {
        const snap = this.restoreSnap;
        this.restoreSnap = undefined;
        if (snap.resetOnFalse && ctrl.value !== snap.value) ctrl.setValue(snap.value, { emitEvent: false });
      }
      if (st.disabled && ctrl.enabled) ctrl.disable({ emitEvent: false });
      else if (!st.disabled && ctrl.disabled) ctrl.enable({ emitEvent: false });
      if (triggerRevalidate) {
        this.onValidatorChange?.();
        ctrl.updateValueAndValidity({ emitEvent: false });
      }
    } else if (triggerRevalidate) {
      this.onValidatorChange?.();
    }
    this.cdr.markForCheck();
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
      return fType === 'number' || fType === 'integer' || fType === 'decimal'
        ? `CompareDec(${lhs}, ${rhsExpr}) == 0`
        : fType === 'date' || fType === 'datetime'
          ? `CompareDate(${lhs}, ${rhsExpr}) == 0`
          : `TextEq(${lhs}, ${rhsExpr})`;
    case 'notEquals':
      return fType === 'number' || fType === 'integer' || fType === 'decimal'
        ? `CompareDec(${lhs}, ${rhsExpr}) != 0`
        : fType === 'date' || fType === 'datetime'
          ? `CompareDate(${lhs}, ${rhsExpr}) != 0`
          : `!TextEq(${lhs}, ${rhsExpr})`;
    case 'in':
      return `MatchesList(${lhs}, ${rhsExpr})`;
    case 'notIn':
      return `!MatchesList(${lhs}, ${rhsExpr})`;
    case 'contains':
      return `ContainsText(${lhs}, ${rhsExpr})`;
    case 'notContains':
      return `!ContainsText(${lhs}, ${rhsExpr})`;
    case 'startsWith':
      return `StartsText(${lhs}, ${rhsExpr})`;
    case 'endsWith':
      return `EndsText(${lhs}, ${rhsExpr})`;
    case 'gt':
      return fType === 'date' || fType === 'datetime' ? `CompareDate(${lhs}, ${rhsExpr}) > 0` : `CompareDec(${lhs}, ${rhsExpr}) > 0`;
    case 'gte':
      return fType === 'date' || fType === 'datetime' ? `CompareDate(${lhs}, ${rhsExpr}) >= 0` : `CompareDec(${lhs}, ${rhsExpr}) >= 0`;
    case 'lt':
      return fType === 'date' || fType === 'datetime' ? `CompareDate(${lhs}, ${rhsExpr}) < 0` : `CompareDec(${lhs}, ${rhsExpr}) < 0`;
    case 'lte':
      return fType === 'date' || fType === 'datetime' ? `CompareDate(${lhs}, ${rhsExpr}) <= 0` : `CompareDec(${lhs}, ${rhsExpr}) <= 0`;
    case 'between':
      return fType === 'date' || fType === 'datetime' ? `IsBetweenDate(${lhs}, ${rhsExpr})` : `IsBetweenDec(${lhs}, ${rhsExpr})`;
    case 'lengthGt':
      return `(!IsBlank(${lhs}) && GetLen(${lhs}) > ParseIntSafe(${rhsExpr}))`;
    case 'lengthLt':
      return `(!IsBlank(${lhs}) && GetLen(${lhs}) < ParseIntSafe(${rhsExpr}))`;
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
        const csType =
          f.type === 'boolean'
            ? 'bool?'
            : f.type === 'integer'
              ? 'long?'
              : f.type === 'number' || f.type === 'decimal'
                ? 'decimal?'
                : f.type === 'date' || f.type === 'datetime'
                  ? 'DateTime?'
                  : f.type === 'guid'
                    ? 'Guid?'
                    : f.type === 'array'
                      ? 'List<string>?'
                      : 'string?';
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
      onlyIfEmpty: boolean;
      elseEffectType?: RuleEffectKind;
      elseSetValue: string;
      elseMessage: string;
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
        onlyIfEmpty: Boolean(eff.effect.onlyIfEmpty),
        elseEffectType: eff.effect.elseEffectType,
        elseSetValue: eff.effect.elseSetValue ?? '',
        elseMessage: eff.effect.elseMessage?.trim() ?? '',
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

    const emitCSharpAction = (
      effType: RuleEffectKind,
      effVal: string,
      effMsg: string,
      onlyIfEmpty: boolean,
      r: (typeof wiredRules)[number],
      condVar: string,
      condCheck: string
    ) => {
      const tf = fieldById.get(r.targetFieldId);
      if (effType === 'hidden') {
        visibilityLines.push(`        if (${condCheck}) hiddenFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (effType === 'disabled') {
        visibilityLines.push(`        if (${condCheck}) disabledFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (effType === 'readonly') {
        visibilityLines.push(`        if (${condCheck}) readonlyFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (effType === 'optional') {
        visibilityLines.push(`        if (${condCheck}) optionalFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (effType === 'setValue') {
        const lit = tf?.type === 'boolean'
          ? (effVal.trim().toLowerCase() === 'true' ? 'true' : 'false')
          : tf?.type === 'integer'
            ? `${Math.trunc(Number(effVal) || 0)}L`
            : tf?.type === 'number' || tf?.type === 'decimal'
              ? `${Number(effVal) || 0}m`
              : csStr(effVal);
        const guard = onlyIfEmpty ? `(${condCheck}) && IsBlank(dto.${r.targetProp})` : condCheck;
        valueLines.push(`        // [Prio ${r.priority}] ${r.sentence}\n        if (${guard}) dto.${r.targetProp} = ${lit};`);
      } else if (effType === 'clearValue') {
        valueLines.push(`        // [Prio ${r.priority}] ${r.sentence}\n        if (${condCheck}) dto.${r.targetProp} = null;`);
      } else if (effType === 'required') {
        const msg = effMsg || `${r.targetLabel} is required.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !optionalFields.Contains(${csStr(r.targetFieldId)}) && IsBlank(dto.${r.targetProp}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'min') {
        const minNum = Number(effVal);
        const minLit = Number.isFinite(minNum) ? `${minNum}m` : '0m';
        const msg = effMsg || `${r.targetLabel} must be >= ${Number.isFinite(minNum) ? minNum : 0}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && CompareDec(dto.${r.targetProp}, ${minLit}) < 0)\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'max') {
        const maxNum = Number(effVal);
        const maxLit = Number.isFinite(maxNum) ? `${maxNum}m` : '0m';
        const msg = effMsg || `${r.targetLabel} must be <= ${Number.isFinite(maxNum) ? maxNum : 0}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && CompareDec(dto.${r.targetProp}, ${maxLit}) > 0)\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'minLength') {
        const minLen = Math.max(0, Math.trunc(Number(effVal) || 0));
        const msg = effMsg || `${r.targetLabel} must have at least ${minLen} characters/items.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && GetLen(dto.${r.targetProp}) < ${minLen})\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'maxLength') {
        const maxLen = Math.max(0, Math.trunc(Number(effVal) || 0));
        const msg = effMsg || `${r.targetLabel} must have at most ${maxLen} characters/items.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && GetLen(dto.${r.targetProp}) > ${maxLen})\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'pattern') {
        const msg = effMsg || `${r.targetLabel} does not match pattern /${effVal}/.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && !Regex.IsMatch(dto.${r.targetProp}?.ToString() ?? "", ${csStr(effVal)}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'customError') {
        const msg = effMsg || effVal || `Validation failed for ${r.targetLabel}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'warning') {
        const msg = effMsg || effVal || `Check ${r.targetLabel}.`;
        validationLines.push(
          `        // [Prio ${r.priority} WARNING] ${r.sentence}: if (${condCheck}) -> ${csStr(msg)}`
        );
      }
      void condVar;
    };

    for (const r of wiredRules) {
      const condVar = `cond_${r.index}`;
      if (!r.enabled) {
        validationLines.push(`        // [MUTED Prio ${r.priority}] ${r.sentence}`);
        continue;
      }
      emitCSharpAction(r.effectType, r.setValue, r.message, r.onlyIfEmpty, r, condVar, r.condExpr);
      if (r.elseEffectType) {
        emitCSharpAction(r.elseEffectType, r.elseSetValue, r.elseMessage, r.onlyIfEmpty, r, `${condVar}_else`, `!(${r.condExpr})`);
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
        var readonlyFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var optionalFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // 1. Dynamic value overrides (sorted by rule priority, multi-pass)
        for (int pass = 0; pass < 3; pass++)
        {
${valueLines.join('\n') || '            // No setValue / clearValue rules'}
        }

        // 2. Dynamic visibility / lock tracking
${visibilityLines.join('\n') || '        // No hidden / disabled / readonly / optional rules'}

        // 3. Baseline required checks
${doc.fields
  .filter(f => f.required)
  .map(f => {
    const pName = propByFieldId.get(f.id) ?? toCSharpPropName(f.id);
    return `        if (!hiddenFields.Contains(${csStr(f.id)}) && !disabledFields.Contains(${csStr(f.id)}) && !optionalFields.Contains(${csStr(f.id)}) && IsBlank(dto.${pName})) errors.Add(new ValidationResult(${csStr(`${f.label} is required.`)}, new[] { ${csStr(f.id)} }));`;
  })
  .join('\n') || '        // Optional baseline fields'}

        // 4. Compiled visual rules (required, min, max, minLength, maxLength, pattern, customError)
${validationLines.join('\n\n') || '        // No wired validation rules'}

        return errors;
    }

    private static bool IsBlank(object? v) => v == null || (v is System.Collections.ICollection col ? col.Count == 0 : string.IsNullOrWhiteSpace(v.ToString()));
    private static bool EqualsTrue(object? v) => v is bool b ? b : string.Equals(v?.ToString(), "true", StringComparison.OrdinalIgnoreCase);
    private static bool TextEq(object? a, object? b) => string.Equals((a?.ToString() ?? "").Trim(), (b?.ToString() ?? "").Trim(), StringComparison.OrdinalIgnoreCase);
    private static bool ContainsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").IndexOf(n, StringComparison.OrdinalIgnoreCase) >= 0;
    }
    private static bool StartsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").Trim().StartsWith(n, StringComparison.OrdinalIgnoreCase);
    }
    private static bool EndsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").Trim().EndsWith(n, StringComparison.OrdinalIgnoreCase);
    }
    private static int GetLen(object? v) => v is System.Collections.ICollection col ? col.Count : (v?.ToString() ?? "").Length;
    private static int ParseIntSafe(object? v) => int.TryParse(v?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var i) ? i : 0;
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
    private static int CompareDate(object? left, object? right)
    {
        var d1 = left is DateTime dt1 ? dt1 : DateTime.TryParse(left?.ToString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var p1) ? p1 : (DateTime?)null;
        var d2 = right is DateTime dt2 ? dt2 : DateTime.TryParse(right?.ToString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var p2) ? p2 : (DateTime?)null;
        if (d1.HasValue && d2.HasValue) return d1.Value.CompareTo(d2.Value);
        return -1;
    }
    private static bool IsBetweenDec(object? left, object? range)
    {
        var parts = (range?.ToString() ?? "").Split(new[] { "..", "," }, StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 2) return false;
        if (decimal.TryParse(left?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var v) &&
            decimal.TryParse(parts[0].Trim(), NumberStyles.Any, CultureInfo.InvariantCulture, out var lo) &&
            decimal.TryParse(parts[1].Trim(), NumberStyles.Any, CultureInfo.InvariantCulture, out var hi))
            return v >= Math.Min(lo, hi) && v <= Math.Max(lo, hi);
        return false;
    }
    private static bool IsBetweenDate(object? left, object? range)
    {
        var parts = (range?.ToString() ?? "").Split(new[] { "..", "," }, StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 2) return false;
        return CompareDate(left, parts[0].Trim()) >= 0 && CompareDate(left, parts[1].Trim()) <= 0;
    }
}
${fluentBlock}`;
  }

  // Self-contained zero-dependency TypeScript server validator (drop-in for Node, Express, Fastify, NestJS, Edge Workers)
  const constPrefix = baseName.replace(/[^A-Za-z0-9_]/g, '').toUpperCase() || 'RULE_SET';
  return `/* Self-contained backend validator generated for: ${doc.name} (zero external imports) */
export type ServerRuleFieldType =
  | 'string'
  | 'number'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'enum'
  | 'date'
  | 'datetime'
  | 'time'
  | 'guid'
  | 'array'
  | 'object';

export interface ServerRuleFieldDef {
  id: string;
  label: string;
  type: ServerRuleFieldType;
  format?: string;
  required?: boolean;
  enumValues?: string[];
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
    effect?: {
      effectType: string;
      setValue?: string;
      message?: string;
      enabled?: boolean;
      priority?: number;
      onlyIfEmpty?: boolean;
      elseEffectType?: string;
      elseSetValue?: string;
      elseMessage?: string;
    };
    target?: { fieldId: string };
  }>;
  edges: Array<{ id: string; fromNodeId: string; toNodeId: string }>;
}

export const ${constPrefix}_RULE_DOC: ServerValidationRuleDocument = ${serializeValidationDoc(doc)};

export interface ServerValidationResponse {
  valid: boolean;
  fieldErrors: Record<string, string[]>;
  warnings: Record<string, string[]>;
  hiddenFields: string[];
  disabledFields: string[];
  readonlyFields: string[];
  effectivePayload: Record<string, unknown>;
}

const SERVER_MAX_PASSES = 6;
const SERVER_MAX_REGEX_LEN = 512;

function isSafeServerRegex(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > SERVER_MAX_REGEX_LEN) return false;
  let inClass = false;
  const groupQuant: boolean[] = [];
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\\\') { i++; continue; }
    if (ch === '[' && !inClass) { inClass = true; continue; }
    if (ch === ']' && inClass) { inClass = false; continue; }
    if (inClass) continue;
    if (ch === '(') { groupQuant.push(false); continue; }
    if (ch === ')') {
      const inner = groupQuant.pop() ?? false;
      const nxt = pattern[i + 1] ?? '';
      if (nxt === '+' || nxt === '*' || nxt === '{') {
        if (inner) return false;
        if (groupQuant.length > 0) groupQuant[groupQuant.length - 1] = true;
      }
      continue;
    }
    if ((ch === '+' || ch === '*' || ch === '{') && groupQuant.length > 0) groupQuant[groupQuant.length - 1] = true;
  }
  try { new RegExp(pattern); return true; } catch { return false; }
}

function parseServerLocaleNumber(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  let s = val.trim().replace(/[\\s\\u00A0\\u202F']/g, '');
  if (!s) return null;
  const sign = /^[+-]/.exec(s)?.[0] ?? '';
  if (sign) s = s.slice(1);
  if (!s) return null;
  const ld = s.lastIndexOf('.'), lc = s.lastIndexOf(',');
  if (ld !== -1 && lc !== -1) s = lc > ld ? s.replace(/\\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc !== -1) {
    const commas = (s.match(/,/g) || []).length;
    if (commas > 1) { if (!/^\\d{1,3}(,\\d{3})+$/.test(s)) return null; s = s.replace(/,/g, ''); }
    else if (/^[1-9]\\d{0,2},\\d{3}$/.test(s)) s = s.replace(',', '');
    else s = s.replace(',', '.');
  } else if (ld !== -1 && (s.match(/\\./g) || []).length > 1) {
    if (!/^\\d{1,3}(\\.\\d{3})+$/.test(s)) return null;
    s = s.replace(/\\./g, '');
  }
  if (!/^(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?$/.test(s)) return null;
  const n = Number(sign + s);
  return Number.isFinite(n) ? n : null;
}

function parseServerDateYmdMs(val: unknown): number | null {
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    if (val.getUTCHours() === 0 && val.getUTCMinutes() === 0 && val.getUTCSeconds() === 0 && val.getUTCMilliseconds() === 0 && (val.getHours() !== 0 || val.getMinutes() !== 0)) {
      return Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate());
    }
    return Date.UTC(val.getFullYear(), val.getMonth(), val.getDate());
  }
  if (typeof val !== 'string') return null;
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})(?:$|[T\\s])/.exec(val.trim());
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? dt.getTime() : null;
}

function parseServerDateTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.getTime();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s) return null;
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return parseServerDateYmdMs(s);
  const iso = /^(\\d{4})-(\\d{2})-(\\d{2})(?:T|\\s)(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,9}))?)?(Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  if (!iso || parseServerDateYmdMs(\`\${iso[1]}-\${iso[2]}-\${iso[3]}\`) === null) return null;
  if (Number(iso[4]) > 23 || Number(iso[5]) > 59 || Number(iso[6] ?? '0') > 59) return null;
  const p = Date.parse(s.includes(' ') ? s.replace(' ', 'T') : s);
  return Number.isFinite(p) ? p : null;
}

function parseServerTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : ((val.getHours() * 60 + val.getMinutes()) * 60 + val.getSeconds()) * 1000 + val.getMilliseconds();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  const bare = /^(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?$/.exec(s);
  const iso = /^(?:\\d{4}-\\d{2}-\\d{2}(?:T|\\s))(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?(?:Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  const m = bare ?? iso;
  if (!m) return null;
  const hh = Number(m[1]), mm = Number(m[2]), ss = Number(m[3] ?? '0'), ms = Number((m[4] ?? '0').padEnd(3, '0'));
  return hh > 23 || mm > 59 || ss > 59 ? null : ((hh * 60 + mm) * 60 + ss) * 1000 + ms;
}

function parseServerBool(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1 ? true : val === 0 ? false : null;
  if (typeof val !== 'string') return null;
  const t = val.trim().toLowerCase();
  return t === 'true' || t === '1' || t === 'yes' || t === 'on' ? true : t === 'false' || t === '0' || t === 'no' || t === 'off' ? false : null;
}

function normalizeServerGuid(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const c = val.trim().replace(/^[{(\\s]+|[})\\s]+$/g, '');
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return c.toLowerCase();
  if (/^[0-9a-f]{32}$/i.test(c)) {
    const h = c.toLowerCase();
    return \`\${h.slice(0, 8)}-\${h.slice(8, 12)}-\${h.slice(12, 16)}-\${h.slice(16, 20)}-\${h.slice(20)}\`;
  }
  return null;
}

function parseServerList(raw: string): string[] {
  const s = (raw ?? '').trim();
  if (!s) return [];
  if (s.startsWith('[') && s.endsWith(']')) {
    try { const p = JSON.parse(s); if (Array.isArray(p)) return p.map(x => String(x).trim()).filter(Boolean); } catch { /* fallback */ }
  }
  const items: string[] = [];
  let cur = '', quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ((ch === '"' || ch === "'") && s[i - 1] !== '\\\\') {
      if (quote === ch) quote = null; else if (!quote) quote = ch; else cur += ch;
      continue;
    }
    if (!quote && (ch === ',' || ch === ';' || ch === '|')) { if (cur.trim()) items.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

function normalizeServerArray(val: unknown): unknown[] {
  if (val === undefined || val === null || val === -1 || val === '-1') return [];
  if (Array.isArray(val)) return val.filter(v => v !== -1 && v !== '-1');
  if (typeof val === 'string') {
    const t = val.trim();
    if (!t) return [];
    if (t.startsWith('[') && t.endsWith(']')) {
      try { const p = JSON.parse(t); if (Array.isArray(p)) return p.filter(v => v !== -1 && v !== '-1'); } catch { /* fallback */ }
    }
    return parseServerList(t).filter(v => v !== '-1');
  }
  return [val];
}

function isServerBlank(val: unknown, ft?: ServerRuleFieldType): boolean {
  if (val === undefined || val === null) return true;
  if (ft === 'boolean') return typeof val === 'boolean' ? false : typeof val === 'string' ? val.trim() === '' : typeof val === 'number' ? !Number.isFinite(val) : false;
  if (ft === 'number' || ft === 'integer' || ft === 'decimal') return typeof val === 'number' ? !Number.isFinite(val) : typeof val === 'string' ? val.trim() === '' : false;
  if (ft === 'array' || Array.isArray(val)) return normalizeServerArray(val).length === 0;
  if (ft === 'object') {
    if (typeof val === 'string') return val.trim() === '' || val.trim() === '{}';
    if (typeof val === 'object' && !(val instanceof Date)) return Object.keys(val as object).length === 0;
  }
  if (val instanceof Date) return Number.isNaN(val.getTime());
  if (typeof val === 'number') return !Number.isFinite(val);
  if (typeof val === 'boolean') return false;
  if (typeof val === 'string') return val.trim() === '';
  if (typeof val === 'object') return Object.keys(val as object).length === 0;
  return false;
}

function serverToNumeric(val: unknown, ft?: ServerRuleFieldType): number | null {
  if (ft === 'date') return parseServerDateYmdMs(val);
  if (ft === 'datetime') return parseServerDateTimeMs(val);
  if (ft === 'time') return parseServerTimeMs(val);
  return parseServerLocaleNumber(val);
}

function parseServerComparable(raw: unknown, field: ServerRuleFieldDef | undefined, isConstant: boolean): { ok: boolean; empty: boolean; kind: string; val: unknown } {
  const ft = field?.type;
  if (isServerBlank(raw, ft)) return { ok: false, empty: true, kind: 'string', val: null };
  if (ft === 'date') { const m = parseServerDateYmdMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'datetime') { const m = parseServerDateTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'time') { const m = parseServerTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'number' || ft === 'integer' || ft === 'decimal') { const n = parseServerLocaleNumber(raw); return { ok: n !== null, empty: false, kind: 'number', val: n }; }
  if (ft === 'boolean') { const b = parseServerBool(raw); return { ok: b !== null, empty: false, kind: 'boolean', val: b }; }
  if (ft === 'guid') { const g = normalizeServerGuid(String(raw)); return { ok: g !== null, empty: false, kind: 'guid', val: g }; }
  if (ft === 'enum') {
    const s = String(raw).trim();
    if (isConstant && field?.enumValues?.length) {
      const m = field.enumValues.find(c => c.toLowerCase() === s.toLowerCase());
      return m !== undefined ? { ok: true, empty: false, kind: 'enum', val: m.toLowerCase() } : { ok: false, empty: false, kind: 'enum', val: null };
    }
    return { ok: true, empty: false, kind: 'enum', val: s.toLowerCase() };
  }
  if (ft === 'array') {
    const items = normalizeServerArray(raw);
    return items.length > 0 ? { ok: true, empty: false, kind: 'array', val: items.map(x => String(x).trim().toLowerCase()) } : { ok: false, empty: true, kind: 'array', val: [] };
  }
  if (ft === 'object') {
    if (typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof Date)) return { ok: Object.keys(raw as object).length > 0, empty: false, kind: 'object', val: raw };
    if (typeof raw === 'string') {
      try { const p = JSON.parse(raw); if (p && typeof p === 'object' && !Array.isArray(p)) return { ok: Object.keys(p).length > 0, empty: false, kind: 'object', val: p }; } catch { return { ok: false, empty: false, kind: 'object', val: null }; }
    }
    return { ok: false, empty: false, kind: 'object', val: null };
  }
  return { ok: true, empty: false, kind: 'string', val: String(raw).trim().toLowerCase() };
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

function parseServerArrayPath(fieldId: string): { arrayKey: string; itemPath: string } | null {
  const m = fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
  return m ? { arrayKey: m[1], itemPath: m[2] } : null;
}

function formatServerMsg(tpl: string | undefined, fallback: string, ctx: { label: string; value?: string; otherLabel?: string }): string {
  const raw = tpl && tpl.trim() ? tpl.trim() : fallback;
  return raw.replace(/\\{label\\}/g, ctx.label).replace(/\\{value\\}/g, ctx.value ?? '').replace(/\\{otherLabel\\}/g, ctx.otherLabel ?? '');
}

function evalServerCondition(
  cond: NonNullable<ServerValidationRuleDocument['nodes'][number]['condition']>,
  values: Record<string, unknown>,
  field?: ServerRuleFieldDef,
  compareField?: ServerRuleFieldDef
): boolean {
  const actual = readServerPath(values, cond.fieldId);
  const isFieldCmp = cond.compareMode === 'field' && Boolean(cond.compareFieldId);
  const targetField = isFieldCmp ? (compareField ?? field) : field;
  const targetRaw = isFieldCmp ? readServerPath(values, cond.compareFieldId!) : (cond.value ?? '');
  const expected = targetRaw === undefined || targetRaw === null ? '' : String(targetRaw);
  const actualBlank = isServerBlank(actual, field?.type);

  switch (cond.operator) {
    case 'isEmpty': return actualBlank;
    case 'isNotEmpty': return !actualBlank;
    case 'isTrue': return parseServerBool(actual) === true;
    case 'isFalse': return parseServerBool(actual) === false;
    case 'equals':
    case 'notEquals': {
      const pa = parseServerComparable(actual, field, false);
      const pt = parseServerComparable(targetRaw, targetField, !isFieldCmp);
      let eq = false;
      if (pa.ok && pt.ok) {
        if (pa.kind === 'array' && Array.isArray(pa.val) && Array.isArray(pt.val)) {
          const a = pa.val as string[], b = pt.val as string[];
          eq = a.length === b.length && a.every((v, i) => v === b[i]);
        } else if (pa.kind === 'object') eq = JSON.stringify(pa.val) === JSON.stringify(pt.val);
        else eq = pa.val === pt.val;
      }
      return cond.operator === 'equals' ? eq : !(pa.empty && pt.empty) && !eq;
    }
    case 'in':
    case 'notIn': {
      const rawList = Array.isArray(targetRaw) ? targetRaw.map(String) : parseServerList(expected);
      const choices = rawList.map(c => parseServerComparable(c, targetField, !isFieldCmp)).filter(c => c.ok);
      const pa = parseServerComparable(actual, field, false);
      let hit = false;
      if (pa.ok && choices.length > 0) {
        if (field?.type === 'array' && Array.isArray(pa.val)) {
          const flat = choices.flatMap(pc => (Array.isArray(pc.val) ? pc.val : [String(pc.val)]));
          hit = (pa.val as string[]).some(x => flat.includes(x));
        } else hit = choices.some(pc => pc.val === pa.val);
      }
      return cond.operator === 'in' ? hit : !hit;
    }
    case 'contains':
    case 'notContains': {
      if (isServerBlank(targetRaw)) return false;
      if (actualBlank) return cond.operator === 'notContains';
      const needle = expected.trim().toLowerCase();
      let has = false;
      if (field?.type === 'array' || Array.isArray(actual)) has = normalizeServerArray(actual).some(i => String(i).trim().toLowerCase().includes(needle));
      else if (field?.type === 'object' && typeof actual === 'object' && actual !== null) has = Object.keys(actual as object).some(k => k.toLowerCase() === needle) || JSON.stringify(actual).toLowerCase().includes(needle);
      else has = String(actual).trim().toLowerCase().includes(needle);
      return cond.operator === 'contains' ? has : !has;
    }
    case 'startsWith':
    case 'endsWith': {
      if (actualBlank || isServerBlank(targetRaw)) return false;
      const hay = String(actual).trim().toLowerCase(), needle = expected.trim().toLowerCase();
      return needle.length > 0 && (cond.operator === 'startsWith' ? hay.startsWith(needle) : hay.endsWith(needle));
    }
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      if (field?.type === 'boolean') return false;
      const ft = field?.type === 'date' || field?.type === 'datetime' || field?.type === 'time' ? field.type : 'number';
      const tft = targetField?.type === 'date' || targetField?.type === 'datetime' || targetField?.type === 'time' ? targetField.type : ft;
      const a = serverToNumeric(actual, ft), b = serverToNumeric(targetRaw, tft);
      if (a === null || b === null) return false;
      return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
    }
    case 'between': {
      if (field?.type === 'boolean') return false;
      const ft = field?.type === 'date' || field?.type === 'datetime' || field?.type === 'time' ? field.type : 'number';
      const s = expected.trim();
      const parts = Array.isArray(targetRaw) ? targetRaw : s.includes('..') ? s.split('..').map(p => p.trim()).filter(Boolean) : /\\s+to\\s+/i.test(s) ? s.split(/\\s+to\\s+/i).map(p => p.trim()).filter(Boolean) : parseServerList(s);
      if (parts.length < 2) return false;
      const a = serverToNumeric(actual, ft), b1 = serverToNumeric(parts[0], ft), b2 = serverToNumeric(parts[1], ft);
      if (a === null || b1 === null || b2 === null) return false;
      return a >= Math.min(b1, b2) && a <= Math.max(b1, b2);
    }
    case 'lengthGt':
    case 'lengthLt': {
      if (actualBlank) return false;
      const len = field?.type === 'array' || Array.isArray(actual) ? normalizeServerArray(actual).length : String(actual).length;
      const tgtLen = parseServerLocaleNumber(targetRaw);
      if (tgtLen === null) return false;
      return cond.operator === 'lengthGt' ? len > tgtLen : len < tgtLen;
    }
    case 'matchesRegex':
      return !actualBlank && isSafeServerRegex(expected) && new RegExp(expected).test(String(actual));
    default: return false;
  }
}

function evalServerMap(
  doc: ServerValidationRuleDocument,
  baseValues: Record<string, unknown>,
  fieldById: Map<string, ServerRuleFieldDef>,
  nodeById: Map<string, ServerValidationRuleDocument['nodes'][number]>,
  incoming: Map<string, string[]>
) {
  let effectiveValues: Record<string, unknown> = { ...baseValues };
  const hiddenSet = new Set<string>();
  const disabledSet = new Set<string>();
  const readonlySet = new Set<string>();
  const requiredSet = new Set<string>();
  const minByField = new Map<string, { bound: string; msg?: string }>();
  const maxByField = new Map<string, { bound: string; msg?: string }>();
  const minLenByField = new Map<string, { len: number; msg?: string }>();
  const maxLenByField = new Map<string, { len: number; msg?: string }>();
  const patternsByField = new Map<string, Array<{ regex: string; message?: string }>>();
  const customErrorsByField = new Map<string, Array<{ raw: string; otherLabel: string }>>();
  const warningsByField = new Map<string, string[]>();
  const reqMessages = new Map<string, string>();
  const otherLabelByField = new Map<string, string>();

  const resolveOtherLabel = (effId: string, tgtFid: string, seen = new Set<string>()): string => {
    const collect = (nid: string): ServerValidationRuleDocument['nodes'] => {
      if (seen.has(nid)) return [];
      seen.add(nid);
      const nd = nodeById.get(nid);
      if (!nd) return [];
      if (nd.kind === 'condition') return [nd];
      return (incoming.get(nid) ?? []).flatMap(pid => collect(pid));
    };
    const conds = collect(effId);
    for (const c of conds) if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) return fieldById.get(c.condition.compareFieldId)?.label ?? c.condition.compareFieldId;
    for (const c of conds) { const s = c.condition?.fieldId; if (s && s !== tgtFid) return fieldById.get(s)?.label ?? s; }
    const first = conds[0]?.condition?.fieldId;
    return first ? (fieldById.get(first)?.label ?? first) : '';
  };

  for (let pass = 0; pass < SERVER_MAX_PASSES; pass++) {
    hiddenSet.clear(); disabledSet.clear(); readonlySet.clear(); requiredSet.clear();
    for (const f of doc.fields) if (f.required) requiredSet.add(f.id);
    minByField.clear(); maxByField.clear(); minLenByField.clear(); maxLenByField.clear();
    patternsByField.clear(); customErrorsByField.clear(); warningsByField.clear(); reqMessages.clear(); otherLabelByField.clear();

    const nodeActive = new Map<string, boolean>();
    const evalNode = (id: string, seen = new Set<string>()): boolean => {
      if (nodeActive.has(id)) return nodeActive.get(id)!;
      if (seen.has(id)) return false;
      const n = nodeById.get(id);
      if (!n) return false;
      const nextSeen = new Set(seen); nextSeen.add(id);
      const parents = incoming.get(id) ?? [];
      let res = false;
      if (n.kind === 'condition' && n.condition) {
        const cmpF = n.condition.compareMode === 'field' && n.condition.compareFieldId ? fieldById.get(n.condition.compareFieldId) : undefined;
        res = evalServerCondition(n.condition, effectiveValues, fieldById.get(n.condition.fieldId), cmpF);
      } else if (n.kind === 'group' && n.group && parents.length > 0) {
        const base = n.group.combinator === 'AND' ? parents.every(p => evalNode(p, nextSeen)) : parents.some(p => evalNode(p, nextSeen));
        res = n.group.negate ? !base : base;
      } else if (n.kind === 'effect') res = n.effect?.enabled !== false && parents.some(p => evalNode(p, nextSeen));
      else if (n.kind === 'target') res = parents.some(p => evalNode(p, nextSeen));
      nodeActive.set(id, res);
      return res;
    };
    for (const n of doc.nodes) evalNode(n.id);

    const firing: Array<{ id: string; effectType: string; setValue?: string; message?: string; onlyIfEmpty?: boolean; priority: number }> = [];
    for (const n of doc.nodes) {
      if (n.kind !== 'effect' || !n.effect || n.effect.enabled === false) continue;
      const prio = n.effect.priority ?? 100;
      if (nodeActive.get(n.id)) firing.push({ id: n.id, effectType: n.effect.effectType, setValue: n.effect.setValue, message: n.effect.message, onlyIfEmpty: n.effect.onlyIfEmpty, priority: prio });
      else if ((incoming.get(n.id)?.length ?? 0) > 0 && n.effect.elseEffectType) firing.push({ id: n.id, effectType: n.effect.elseEffectType, setValue: n.effect.elseSetValue, message: n.effect.elseMessage, onlyIfEmpty: n.effect.onlyIfEmpty, priority: prio });
    }
    firing.sort((a, b) => a.priority - b.priority);

    const nextValues: Record<string, unknown> = { ...baseValues };
    for (const e of firing) {
      const targets = doc.edges.filter(ed => ed.fromNodeId === e.id).map(ed => nodeById.get(ed.toNodeId)).filter(t => t?.kind === 'target' && t.target);
      for (const t of targets) {
        const fid = t!.target!.fieldId;
        const tf = fieldById.get(fid);
        const otherLabel = resolveOtherLabel(e.id, fid);
        if (!otherLabelByField.has(fid) && otherLabel) otherLabelByField.set(fid, otherLabel);
        if (e.effectType === 'required') { requiredSet.add(fid); if (e.message?.trim()) reqMessages.set(fid, e.message.trim()); }
        else if (e.effectType === 'optional') { requiredSet.delete(fid); reqMessages.delete(fid); }
        else if (e.effectType === 'hidden') hiddenSet.add(fid);
        else if (e.effectType === 'disabled') disabledSet.add(fid);
        else if (e.effectType === 'readonly') readonlySet.add(fid);
        else if (e.effectType === 'min' && e.setValue?.trim()) {
          const cand = e.setValue.trim();
          const ft = tf?.type === 'date' || tf?.type === 'datetime' || tf?.type === 'time' ? tf.type : 'number';
          const candN = serverToNumeric(cand, ft), cur = minByField.get(fid), curN = cur ? serverToNumeric(cur.bound, ft) : null;
          if (!cur || (candN !== null && (curN === null || candN > curN))) minByField.set(fid, { bound: cand, msg: e.message?.trim() });
        } else if (e.effectType === 'max' && e.setValue?.trim()) {
          const cand = e.setValue.trim();
          const ft = tf?.type === 'date' || tf?.type === 'datetime' || tf?.type === 'time' ? tf.type : 'number';
          const candN = serverToNumeric(cand, ft), cur = maxByField.get(fid), curN = cur ? serverToNumeric(cur.bound, ft) : null;
          if (!cur || (candN !== null && (curN === null || candN < curN))) maxByField.set(fid, { bound: cand, msg: e.message?.trim() });
        } else if (e.effectType === 'minLength' && e.setValue?.trim()) {
          const ln = parseServerLocaleNumber(e.setValue.trim());
          if (ln !== null) {
            const v = Math.max(0, Math.trunc(ln)), cur = minLenByField.get(fid);
            if (!cur || v > cur.len) minLenByField.set(fid, { len: v, msg: e.message?.trim() });
          }
        } else if (e.effectType === 'maxLength' && e.setValue?.trim()) {
          const ln = parseServerLocaleNumber(e.setValue.trim());
          if (ln !== null) {
            const v = Math.max(0, Math.trunc(ln)), cur = maxLenByField.get(fid);
            if (!cur || v < cur.len) maxLenByField.set(fid, { len: v, msg: e.message?.trim() });
          }
        } else if (e.effectType === 'pattern' && e.setValue) {
          const list = patternsByField.get(fid) ?? [];
          if (!list.some(p => p.regex === e.setValue)) list.push({ regex: e.setValue, message: e.message?.trim() });
          patternsByField.set(fid, list);
        } else if (e.effectType === 'customError') {
          const list = customErrorsByField.get(fid) ?? [];
          list.push({ raw: e.message?.trim() || e.setValue?.trim() || '', otherLabel });
          customErrorsByField.set(fid, list);
        } else if (e.effectType === 'warning') {
          const wRaw = e.message?.trim() || e.setValue?.trim() || '';
          if (wRaw) {
            const list = warningsByField.get(fid) ?? [];
            const formatted = formatServerMsg(wRaw, wRaw, { label: tf?.label ?? fid, value: String(readServerPath(nextValues, fid) ?? ''), otherLabel });
            if (!list.includes(formatted)) list.push(formatted);
            warningsByField.set(fid, list);
          }
        } else if (e.effectType === 'setValue') {
          const curVal = readServerPath(baseValues, fid);
          if (!e.onlyIfEmpty || isServerBlank(curVal, tf?.type)) {
            const ft = tf?.type, s = e.setValue ?? '';
            nextValues[fid] = ft === 'boolean' ? (parseServerBool(s) ?? false) : (ft === 'number' || ft === 'integer' || ft === 'decimal') ? (parseServerLocaleNumber(s) ?? s) : ft === 'array' ? normalizeServerArray(s) : s;
          }
        } else if (e.effectType === 'clearValue') {
          const ft = tf?.type;
          nextValues[fid] = ft === 'boolean' ? false : ft === 'array' ? [] : ft === 'object' ? {} : '';
        }
      }
    }
    if (JSON.stringify(nextValues) === JSON.stringify(effectiveValues)) break;
    effectiveValues = nextValues;
  }

  return { effectiveValues, hiddenSet, disabledSet, readonlySet, requiredSet, minByField, maxByField, minLenByField, maxLenByField, patternsByField, customErrorsByField, warningsByField, reqMessages, otherLabelByField };
}

function collectServerFieldErrors(
  f: ServerRuleFieldDef,
  val: unknown,
  state: ReturnType<typeof evalServerMap>
): string[] {
  if (state.hiddenSet.has(f.id) || state.disabledSet.has(f.id)) return [];
  const errs: string[] = [];
  const otherLabel = state.otherLabelByField.get(f.id);
  const blank = isServerBlank(val, f.type);
  const cbFail = f.type === 'boolean' && f.format === 'checkbox' && val !== true;
  if (state.requiredSet.has(f.id) && (blank || cbFail)) {
    errs.push(formatServerMsg(state.reqMessages.get(f.id), \`\${f.label} is required.\`, { label: f.label, value: String(val ?? ''), otherLabel }));
  }
  const minE = state.minByField.get(f.id);
  if (minE && !blank) {
    const violated = f.type === 'string' || f.type === 'guid'
      ? String(val).length < (parseServerLocaleNumber(minE.bound) ?? Infinity)
      : f.type === 'array'
        ? normalizeServerArray(val).length < (parseServerLocaleNumber(minE.bound) ?? Infinity)
        : (serverToNumeric(val, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? Infinity) < (serverToNumeric(minE.bound, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? -Infinity);
    if (violated) errs.push(formatServerMsg(minE.msg, \`\${f.label} must be >= \${minE.bound}.\`, { label: f.label, value: minE.bound, otherLabel }));
  }
  const maxE = state.maxByField.get(f.id);
  if (maxE && !blank) {
    const violated = f.type === 'string' || f.type === 'guid'
      ? String(val).length > (parseServerLocaleNumber(maxE.bound) ?? -Infinity)
      : f.type === 'array'
        ? normalizeServerArray(val).length > (parseServerLocaleNumber(maxE.bound) ?? -Infinity)
        : (serverToNumeric(val, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? -Infinity) > (serverToNumeric(maxE.bound, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? Infinity);
    if (violated) errs.push(formatServerMsg(maxE.msg, \`\${f.label} must be <= \${maxE.bound}.\`, { label: f.label, value: maxE.bound, otherLabel }));
  }
  const minL = state.minLenByField.get(f.id);
  const maxL = state.maxLenByField.get(f.id);
  if ((minL || maxL) && !blank) {
    const actualLen = f.type === 'array' || Array.isArray(val) ? normalizeServerArray(val).length : String(val).length;
    if (minL && actualLen < minL.len) errs.push(formatServerMsg(minL.msg, \`\${f.label} must have at least \${minL.len} characters/items.\`, { label: f.label, value: String(minL.len), otherLabel }));
    if (maxL && actualLen > maxL.len) errs.push(formatServerMsg(maxL.msg, \`\${f.label} must have at most \${maxL.len} characters/items.\`, { label: f.label, value: String(maxL.len), otherLabel }));
  }
  for (const pat of state.patternsByField.get(f.id) ?? []) {
    if (blank) continue;
    if (!isSafeServerRegex(pat.regex)) errs.push('Invalid or unsafe regex pattern configured.');
    else if (!new RegExp(pat.regex).test(String(val))) errs.push(formatServerMsg(pat.message, \`\${f.label} does not match /\${pat.regex}/.\`, { label: f.label, value: String(val), otherLabel }));
  }
  for (const ce of state.customErrorsByField.get(f.id) ?? []) {
    errs.push(formatServerMsg(ce.raw, \`\${f.label} failed custom validation.\`, { label: f.label, value: String(val ?? ''), otherLabel: ce.otherLabel }));
  }
  return errs;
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

  const rootState = evalServerMap(doc, payload, fieldById, nodeById, incoming);
  const fieldErrors: Record<string, string[]> = {};
  const warnings: Record<string, string[]> = {};

  for (const f of doc.fields) {
    if (parseServerArrayPath(f.id)) continue;
    const errs = collectServerFieldErrors(f, readServerPath(rootState.effectiveValues, f.id), rootState);
    if (errs.length > 0) fieldErrors[f.id] = errs;
    const w = rootState.warningsByField.get(f.id);
    if (w?.length) warnings[f.id] = w;
  }

  const wildcards = doc.fields
    .map(f => ({ field: f, parsed: parseServerArrayPath(f.id) }))
    .filter((x): x is { field: ServerRuleFieldDef; parsed: { arrayKey: string; itemPath: string } } => Boolean(x.parsed));

  for (const arrayKey of Array.from(new Set(wildcards.map(w => w.parsed.arrayKey)))) {
    const rawArr = readServerPath(payload, arrayKey);
    if (!Array.isArray(rawArr)) continue;
    const cols = wildcards.filter(w => w.parsed.arrayKey === arrayKey);
    rawArr.forEach((item, idx) => {
      const rowObj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const scoped: Record<string, unknown> = { ...payload };
      for (const c of cols) scoped[c.field.id] = readServerPath(rowObj, c.parsed.itemPath);
      const rowState = evalServerMap(doc, scoped, fieldById, nodeById, incoming);
      for (const c of cols) {
        const rowPath = \`\${arrayKey}[\${idx}].\${c.parsed.itemPath}\`;
        const errs = collectServerFieldErrors(c.field, readServerPath(rowState.effectiveValues, c.field.id), rowState);
        if (errs.length > 0) fieldErrors[rowPath] = errs;
        const w = rowState.warningsByField.get(c.field.id);
        if (w?.length) warnings[rowPath] = w;
      }
    });
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    warnings,
    hiddenFields: Array.from(rootState.hiddenSet),
    disabledFields: Array.from(rootState.disabledSet),
    readonlyFields: Array.from(rootState.readonlySet),
    effectivePayload: rootState.effectiveValues,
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
        if (st.readonly) {
          assertions.push(`    expect(res.readonlyFields[${JSON.stringify(st.fieldId)}]).toBe(true);`);
        }
        if (st.warnings?.length) {
          assertions.push(`    expect(res.warnings[${JSON.stringify(st.fieldId)}]?.length).toBeGreaterThan(0);`);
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
          const elseType = b['elseEffectType'] ?? b['else_effect_type'];
          const elseVal = b['elseSetValue'] ?? b['else_effect_value'];
          const elseMsg = b['elseMessage'] ?? b['else_effect_message'];
          baseNode.effect = {
            effectType: String(b['effectType'] ?? b['effect_type'] ?? 'required') as RuleEffectKind,
            ...(effVal !== undefined && effVal !== null ? { setValue: String(effVal) } : {}),
            ...(b['message'] ?? b['effect_message'] ? { message: String(b['message'] ?? b['effect_message']) } : {}),
            enabled: b['enabled'] !== false && b['is_enabled'] !== false,
            priority: Number(b['priority'] ?? 100),
            ...(b['onlyIfEmpty'] ?? b['only_if_empty'] ? { onlyIfEmpty: Boolean(b['onlyIfEmpty'] ?? b['only_if_empty']) } : {}),
            ...(b['resetOnFalse'] ?? b['reset_on_false'] ? { resetOnFalse: Boolean(b['resetOnFalse'] ?? b['reset_on_false']) } : {}),
            ...(elseType ? { elseEffectType: String(elseType) as RuleEffectKind } : {}),
            ...(elseVal !== undefined && elseVal !== null ? { elseSetValue: String(elseVal) } : {}),
            ...(elseMsg ? { elseMessage: String(elseMsg) } : {}),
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
        ...(row['else_effect_type'] ? { elseEffectType: String(row['else_effect_type']) as RuleEffectKind } : {}),
        ...(row['else_effect_value'] !== undefined && row['else_effect_value'] !== null ? { elseSetValue: String(row['else_effect_value']) } : {}),
        ...(row['else_effect_message'] ? { elseMessage: String(row['else_effect_message']) } : {}),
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
