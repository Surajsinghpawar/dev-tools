import {
  buildPlainEnglishExpression,
  evaluateValidationRules,
  RuleEffectKind,
  ValidationRuleDocument,
} from './validation-rules.util';
import { slugifyRuleSetKey } from './validation-rules-names.util';
import { buildConditionAst, CompiledAstNode } from './validation-rules-export-shared';

export type SqlRuleDialect = 'sqlserver' | 'postgresql' | 'mysql';
export type SqlScriptMode = 'full' | 'ddl' | 'upsert' | 'sp';

export interface SqlExportOptions {
  dialect: SqlRuleDialect;
  mode: SqlScriptMode;
  ruleSetKey?: string;
}

function sqlStr(value: string | undefined | null): string {
  const s = value ?? '';
  return `'${s.replace(/'/g, "''")}'`;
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
