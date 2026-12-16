import{a as ke,i as ie$1,n as Ke,o as ve,r as Ze,s as we,t as Ie}from"./chunk-CCxoyESY.js";import{ar as l,or as m}from"./main-GAZUQ2ZO.js";function a(n){return`'${(n??``).replace(/'/g,`''`)}'`}function q(n,u,E=/* @__PURE__ */ new Set){if(E.has(n))return{kind:`unwired`};let i=new Set(E);i.add(n);let c=u.nodes.find(v=>v.id===n);if(!c)return{kind:`unwired`};if(c.kind===`condition`&&c.condition)return l({kind:`condition`,fieldId:c.condition.fieldId,operator:c.condition.operator,value:c.condition.value},c.condition.compareMode===`field`&&c.condition.compareFieldId?{compareMode:`field`,compareFieldId:c.condition.compareFieldId}:{});let m=u.edges.filter(v=>v.toNodeId===n).map(v=>v.fromNodeId).map(v=>q(v,u,i));return c.kind===`group`&&c.group?{kind:`group`,combinator:c.group.combinator,negate:!!c.group.negate,children:m}:m.length===1?m[0]:{kind:`group`,combinator:`OR`,negate:!1,children:m}}var B=/* @__PURE__ */ new Set([`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`]);function J(n){let u=new Map(n.nodes.map(c=>[c.id,c])),E=new Map(n.fields.map(c=>[c.id,c])),i=[];for(let c of n.edges){let o=u.get(c.fromNodeId),m=u.get(c.toNodeId);if(!o||o.kind!==`effect`||!o.effect||!m||m.kind!==`target`||!m.target)continue;let v=q(o.id,n),l=ie$1(o.id,n),p=E.get(m.target.fieldId)?.label??m.target.fieldId,L=o.effect.effectType,_=B.has(L)?o.effect.setValue??``:L===`clearValue`?``:null,e=o.effect.elseEffectType??null,s=e&&B.has(e)?o.effect.elseSetValue??``:e===`clearValue`?``:null,b=o.effect.elseMessage??null,h=typeof o.effect.priority==`number`&&Number.isFinite(o.effect.priority)?Math.round(o.effect.priority):100,g=o.effect.enabled!==!1;i.push({compiledId:`${o.id}__${m.id}`,targetFieldId:m.target.fieldId,effectType:L,effectValue:_,elseEffectType:e,elseEffectValue:s,elseEffectMessage:b,conditionExprJson:JSON.stringify(v),englishSummary:`When ${l} -> ${L}${_!==null?` (${_})`:``} ${p}`,effectMessage:o.effect.message??``,priority:h,isActive:g})}return i.sort((c,o)=>c.priority-o.priority||c.compiledId.localeCompare(o.compiledId)),i}function K(n){return n===`sqlserver`?`-- ============================================================================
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
END;`:n===`postgresql`?`-- ============================================================================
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
);`:`-- ============================================================================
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
);`}function W(n,u,E){let i=a(E),c=a(JSON.stringify(n.fields)),o=n.scenarios?.length?a(JSON.stringify(n.scenarios)):`NULL`,m=J(n),v=n.nodes.map(e=>{let s=e.condition?.fieldId??e.target?.fieldId??null,b=e.condition?.operator??null,h=e.condition?e.condition.value:null,g=e.condition?.compareMode??(e.kind===`condition`?`constant`:null),t=e.condition?.compareMode===`field`?e.condition.compareFieldId??null:null,C=e.group?.combinator??null,$=e.group?.negate?1:0,r=e.effect?.effectType??null,f=r&&B.has(r)?e.effect.setValue??``:r===`clearValue`?``:null,T=e.effect?.message??null,k=e.effect?.elseEffectType??null,d=k&&B.has(k)?e.effect.elseSetValue??``:k===`clearValue`?``:null,I=e.effect?.elseMessage??null,N=e.effect?.enabled===!1?0:1,F=typeof e.effect?.priority==`number`?Math.round(e.effect.priority):100,R=e.effect?.onlyIfEmpty?1:0,A=e.effect?.resetOnFalse?1:0,V=e.group?.label??null;return{id:e.id,kind:e.kind,fieldId:s,op:b,val:h,compareMode:g,compareFieldId:t,comb:C,neg:$,effType:r,effVal:f,effMsg:T,elseEffType:k,elseEffVal:d,elseEffMsg:I,isEnabled:N,priority:F,onlyIfEmpty:R,resetOnFalse:A,label:V,x:Math.round(e.x),y:Math.round(e.y)}});if(u===`sqlserver`){let e=v.map(g=>a(g.id)).join(`, `),s=n.edges.map(g=>a(g.id)).join(`, `),b=m.map(g=>a(g.compiledId)).join(`, `),h=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT + UPDATE via MERGE) for: ${n.name}`,`-- Nodes: ${n.nodes.length} | Wires: ${n.edges.length} | Compiled Rules: ${m.length}`,`-- ============================================================================`,`BEGIN TRANSACTION;`,``,`-- 1. Insert or update rule set metadata`,`MERGE INTO dbo.vr_rule_sets AS target`,`USING (VALUES (${i}, ${a(n.name)}, ${n.version}, ${c}, ${o})) AS src (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`ON target.rule_set_key = src.rule_set_key`,`WHEN MATCHED THEN`,`  UPDATE SET name = src.name, version = target.version + 1, schema_fields_json = src.schema_fields_json, scenarios_json = src.scenarios_json, updated_at = SYSUTCDATETIME()`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, name, version, schema_fields_json, scenarios_json) VALUES (src.rule_set_key, src.name, src.version, src.schema_fields_json, src.scenarios_json);`,``,`-- 2. Remove deleted edges / blocks / compiled rules for this rule set`,n.edges.length?`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${s});`:`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${i};`,v.length?`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${e});`:`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${i};`,m.length?`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${b});`:`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i};`];if(v.length>0){h.push(``,`-- 3. Upsert visual blocks (Condition / Group / Effect / Target)`);let g=v.map(t=>`  (${i}, ${a(t.id)}, ${a(t.kind)}, ${t.fieldId?a(t.fieldId):`NULL`}, ${t.op?a(t.op):`NULL`}, ${t.val!==null?a(t.val):`NULL`}, ${t.compareMode?a(t.compareMode):`NULL`}, ${t.compareFieldId?a(t.compareFieldId):`NULL`}, ${t.comb?a(t.comb):`NULL`}, ${t.neg}, ${t.effType?a(t.effType):`NULL`}, ${t.effVal!==null?a(t.effVal):`NULL`}, ${t.effMsg?a(t.effMsg):`NULL`}, ${t.elseEffType?a(t.elseEffType):`NULL`}, ${t.elseEffVal!==null?a(t.elseEffVal):`NULL`}, ${t.elseEffMsg?a(t.elseEffMsg):`NULL`}, ${t.isEnabled}, ${t.priority}, ${t.onlyIfEmpty}, ${t.resetOnFalse}, ${t.label?a(t.label):`NULL`}, ${t.x}, ${t.y})`).join(`,
`);h.push(`MERGE INTO dbo.vr_rule_blocks AS target`,`USING (VALUES
${g}
) AS src (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`ON target.rule_set_key = src.rule_set_key AND target.block_id = src.block_id`,`WHEN MATCHED THEN`,`  UPDATE SET block_kind = src.block_kind, field_id = src.field_id, operator = src.operator, compare_value = src.compare_value, compare_mode = src.compare_mode, compare_field_id = src.compare_field_id, combinator = src.combinator, negate_flag = src.negate_flag, effect_type = src.effect_type, effect_value = src.effect_value, effect_message = src.effect_message, else_effect_type = src.else_effect_type, else_effect_value = src.else_effect_value, else_effect_message = src.else_effect_message, is_enabled = src.is_enabled, priority = src.priority, only_if_empty = src.only_if_empty, reset_on_false = src.reset_on_false, label = src.label, pos_x = src.pos_x, pos_y = src.pos_y`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`  VALUES (src.rule_set_key, src.block_id, src.block_kind, src.field_id, src.operator, src.compare_value, src.compare_mode, src.compare_field_id, src.combinator, src.negate_flag, src.effect_type, src.effect_value, src.effect_message, src.else_effect_type, src.else_effect_value, src.else_effect_message, src.is_enabled, src.priority, src.only_if_empty, src.reset_on_false, src.label, src.pos_x, src.pos_y);`)}if(n.edges.length>0){h.push(``,`-- 4. Upsert block connection wires`);let g=n.edges.map(t=>`  (${i}, ${a(t.id)}, ${a(t.fromNodeId)}, ${a(t.toNodeId)})`).join(`,
`);h.push(`MERGE INTO dbo.vr_rule_edges AS target`,`USING (VALUES
${g}
) AS src (rule_set_key, edge_id, from_block_id, to_block_id)`,`ON target.rule_set_key = src.rule_set_key AND target.edge_id = src.edge_id`,`WHEN MATCHED THEN`,`  UPDATE SET from_block_id = src.from_block_id, to_block_id = src.to_block_id`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, edge_id, from_block_id, to_block_id) VALUES (src.rule_set_key, src.edge_id, src.from_block_id, src.to_block_id);`)}if(m.length>0){h.push(``,`-- 5. Upsert compiled runtime rules (for fast API/backend lookup)`);let g=m.map(t=>`  (${i}, ${a(t.compiledId)}, ${a(t.targetFieldId)}, ${a(t.effectType)}, ${t.effectValue!==null?a(t.effectValue):`NULL`}, ${a(t.conditionExprJson)}, ${a(t.englishSummary)}, ${t.effectMessage?a(t.effectMessage):`NULL`}, ${t.priority}, ${t.isActive?1:0})`).join(`,
`);h.push(`MERGE INTO dbo.vr_compiled_rules AS target`,`USING (VALUES
${g}
) AS src (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`ON target.rule_set_key = src.rule_set_key AND target.compiled_rule_id = src.compiled_rule_id`,`WHEN MATCHED THEN`,`  UPDATE SET target_field_id = src.target_field_id, effect_type = src.effect_type, effect_value = src.effect_value, condition_expr_json = src.condition_expr_json, english_summary = src.english_summary, effect_message = src.effect_message, priority = src.priority, is_active = src.is_active`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`  VALUES (src.rule_set_key, src.compiled_rule_id, src.target_field_id, src.effect_type, src.effect_value, src.condition_expr_json, src.english_summary, src.effect_message, src.priority, src.is_active);`)}return h.push(``,`COMMIT TRANSACTION;`,``,`-- Verify saved rules:`,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),h.join(`
`)}if(u===`postgresql`){let e=v.map(g=>a(g.id)).join(`, `),s=n.edges.map(g=>a(g.id)).join(`, `),b=m.map(g=>a(g.compiledId)).join(`, `),h=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON CONFLICT DO UPDATE) for: ${n.name}`,`-- Nodes: ${n.nodes.length} | Wires: ${n.edges.length} | Compiled Rules: ${m.length}`,`-- ============================================================================`,`BEGIN;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${i}, ${a(n.name)}, ${n.version}, ${c}::jsonb, ${o===`NULL`?`NULL`:`${o}::jsonb`})`,`ON CONFLICT (rule_set_key) DO UPDATE SET`,`  name = EXCLUDED.name,`,`  version = vr_rule_sets.version + 1,`,`  schema_fields_json = EXCLUDED.schema_fields_json,`,`  scenarios_json = EXCLUDED.scenarios_json,`,`  updated_at = NOW();`,``,n.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${s});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i};`,v.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${e});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i};`,m.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${b});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i};`];if(v.length>0){let g=v.map(t=>`  (${i}, ${a(t.id)}, ${a(t.kind)}, ${t.fieldId?a(t.fieldId):`NULL`}, ${t.op?a(t.op):`NULL`}, ${t.val!==null?a(t.val):`NULL`}, ${t.compareMode?a(t.compareMode):`NULL`}, ${t.compareFieldId?a(t.compareFieldId):`NULL`}, ${t.comb?a(t.comb):`NULL`}, ${t.neg?`TRUE`:`FALSE`}, ${t.effType?a(t.effType):`NULL`}, ${t.effVal!==null?a(t.effVal):`NULL`}, ${t.effMsg?a(t.effMsg):`NULL`}, ${t.elseEffType?a(t.elseEffType):`NULL`}, ${t.elseEffVal!==null?a(t.elseEffVal):`NULL`}, ${t.elseEffMsg?a(t.elseEffMsg):`NULL`}, ${t.isEnabled?`TRUE`:`FALSE`}, ${t.priority}, ${t.onlyIfEmpty?`TRUE`:`FALSE`}, ${t.resetOnFalse?`TRUE`:`FALSE`}, ${t.label?a(t.label):`NULL`}, ${t.x}, ${t.y})`).join(`,
`);h.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${g}`,`ON CONFLICT (rule_set_key, block_id) DO UPDATE SET`,`  block_kind = EXCLUDED.block_kind, field_id = EXCLUDED.field_id, operator = EXCLUDED.operator,`,`  compare_value = EXCLUDED.compare_value, compare_mode = EXCLUDED.compare_mode, compare_field_id = EXCLUDED.compare_field_id,`,`  combinator = EXCLUDED.combinator, negate_flag = EXCLUDED.negate_flag, effect_type = EXCLUDED.effect_type,`,`  effect_value = EXCLUDED.effect_value, effect_message = EXCLUDED.effect_message,`,`  else_effect_type = EXCLUDED.else_effect_type, else_effect_value = EXCLUDED.else_effect_value, else_effect_message = EXCLUDED.else_effect_message,`,`  is_enabled = EXCLUDED.is_enabled,`,`  priority = EXCLUDED.priority, only_if_empty = EXCLUDED.only_if_empty, reset_on_false = EXCLUDED.reset_on_false,`,`  label = EXCLUDED.label, pos_x = EXCLUDED.pos_x, pos_y = EXCLUDED.pos_y;`)}if(n.edges.length>0){let g=n.edges.map(t=>`  (${i}, ${a(t.id)}, ${a(t.fromNodeId)}, ${a(t.toNodeId)})`).join(`,
`);h.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${g}`,`ON CONFLICT (rule_set_key, edge_id) DO UPDATE SET`,`  from_block_id = EXCLUDED.from_block_id, to_block_id = EXCLUDED.to_block_id;`)}if(m.length>0){let g=m.map(t=>`  (${i}, ${a(t.compiledId)}, ${a(t.targetFieldId)}, ${a(t.effectType)}, ${t.effectValue!==null?a(t.effectValue):`NULL`}, ${a(t.conditionExprJson)}::jsonb, ${a(t.englishSummary)}, ${t.effectMessage?a(t.effectMessage):`NULL`}, ${t.priority}, ${t.isActive?`TRUE`:`FALSE`})`).join(`,
`);h.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${g}`,`ON CONFLICT (rule_set_key, compiled_rule_id) DO UPDATE SET`,`  target_field_id = EXCLUDED.target_field_id, effect_type = EXCLUDED.effect_type, effect_value = EXCLUDED.effect_value,`,`  condition_expr_json = EXCLUDED.condition_expr_json, english_summary = EXCLUDED.english_summary,`,`  effect_message = EXCLUDED.effect_message, priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;`)}return h.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),h.join(`
`)}let l=v.map(e=>a(e.id)).join(`, `),p=n.edges.map(e=>a(e.id)).join(`, `),L=m.map(e=>a(e.compiledId)).join(`, `),_=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON DUPLICATE KEY UPDATE) for: ${n.name}`,`-- Nodes: ${n.nodes.length} | Wires: ${n.edges.length} | Compiled Rules: ${m.length}`,`-- ============================================================================`,`START TRANSACTION;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${i}, ${a(n.name)}, ${n.version}, ${c}, ${o})`,`ON DUPLICATE KEY UPDATE`,`  name = VALUES(name),`,`  version = version + 1,`,`  schema_fields_json = VALUES(schema_fields_json),`,`  scenarios_json = VALUES(scenarios_json);`,``,n.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${p});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i};`,v.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${l});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i};`,m.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${L});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i};`];if(v.length>0){let e=v.map(s=>`  (${i}, ${a(s.id)}, ${a(s.kind)}, ${s.fieldId?a(s.fieldId):`NULL`}, ${s.op?a(s.op):`NULL`}, ${s.val!==null?a(s.val):`NULL`}, ${s.compareMode?a(s.compareMode):`NULL`}, ${s.compareFieldId?a(s.compareFieldId):`NULL`}, ${s.comb?a(s.comb):`NULL`}, ${s.neg}, ${s.effType?a(s.effType):`NULL`}, ${s.effVal!==null?a(s.effVal):`NULL`}, ${s.effMsg?a(s.effMsg):`NULL`}, ${s.elseEffType?a(s.elseEffType):`NULL`}, ${s.elseEffVal!==null?a(s.elseEffVal):`NULL`}, ${s.elseEffMsg?a(s.elseEffMsg):`NULL`}, ${s.isEnabled}, ${s.priority}, ${s.onlyIfEmpty}, ${s.resetOnFalse}, ${s.label?a(s.label):`NULL`}, ${s.x}, ${s.y})`).join(`,
`);_.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${e}`,`ON DUPLICATE KEY UPDATE`,`  block_kind = VALUES(block_kind), field_id = VALUES(field_id), operator = VALUES(operator),`,`  compare_value = VALUES(compare_value), compare_mode = VALUES(compare_mode), compare_field_id = VALUES(compare_field_id),`,`  combinator = VALUES(combinator), negate_flag = VALUES(negate_flag), effect_type = VALUES(effect_type),`,`  effect_value = VALUES(effect_value), effect_message = VALUES(effect_message),`,`  else_effect_type = VALUES(else_effect_type), else_effect_value = VALUES(else_effect_value), else_effect_message = VALUES(else_effect_message),`,`  is_enabled = VALUES(is_enabled),`,`  priority = VALUES(priority), only_if_empty = VALUES(only_if_empty), reset_on_false = VALUES(reset_on_false),`,`  label = VALUES(label), pos_x = VALUES(pos_x), pos_y = VALUES(pos_y);`)}if(n.edges.length>0){let e=n.edges.map(s=>`  (${i}, ${a(s.id)}, ${a(s.fromNodeId)}, ${a(s.toNodeId)})`).join(`,
`);_.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${e}`,`ON DUPLICATE KEY UPDATE`,`  from_block_id = VALUES(from_block_id), to_block_id = VALUES(to_block_id);`)}if(m.length>0){let e=m.map(s=>`  (${i}, ${a(s.compiledId)}, ${a(s.targetFieldId)}, ${a(s.effectType)}, ${s.effectValue!==null?a(s.effectValue):`NULL`}, ${a(s.conditionExprJson)}, ${a(s.englishSummary)}, ${s.effectMessage?a(s.effectMessage):`NULL`}, ${s.priority}, ${s.isActive?1:0})`).join(`,
`);_.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${e}`,`ON DUPLICATE KEY UPDATE`,`  target_field_id = VALUES(target_field_id), effect_type = VALUES(effect_type), effect_value = VALUES(effect_value),`,`  condition_expr_json = VALUES(condition_expr_json), english_summary = VALUES(english_summary),`,`  effect_message = VALUES(effect_message), priority = VALUES(priority), is_active = VALUES(is_active);`)}return _.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),_.join(`
`)}function X(n,u){let E=a(u),i=a(`${u},secondary-rules`);return n===`sqlserver`?`-- ============================================================================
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
EXEC dbo.usp_GetValidationRules @RuleSetKeys = ${E}, @IncludeGraph = 1;
-- 2) Fetch MULTIPLE rule sets:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = ${i}, @IncludeGraph = 0;
-- 3) Fetch ALL active rule sets:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = NULL, @OnlyActive = 1, @IncludeGraph = 1;`:n===`postgresql`?`-- ============================================================================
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
SELECT * FROM fn_get_validation_rules(ARRAY[${E}], TRUE, TRUE);
-- 2) Fetch MULTIPLE rule sets:
SELECT * FROM fn_get_validation_rules(ARRAY[${E}, 'secondary-rules'], TRUE, FALSE);
-- 3) Fetch ALL active rule sets:
SELECT * FROM fn_get_validation_rules(NULL, TRUE, TRUE);`:`-- ============================================================================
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
CALL sp_get_validation_rules(${E}, 1, 1);
-- 2) Fetch MULTIPLE rule sets:
CALL sp_get_validation_rules(${i}, 1, 0);
-- 3) Fetch ALL active rule sets:
CALL sp_get_validation_rules(NULL, 1, 1);`}function se(n,u){let E=(u.ruleSetKey||Ze(n.name)).trim();Ie(n);return u.mode===`ddl`?K(u.dialect):u.mode===`upsert`?W(n,u.dialect,E):u.mode===`sp`?X(u.dialect,E):`${K(u.dialect)}

${W(n,u.dialect,E)}`}function ne(n,u){let E=(u?.serviceName||`DynamicValidationRuleService`).replace(/[^a-zA-Z0-9_]/g,``)||`DynamicValidationRuleService`,i=u?.includePresetRules!==!1,c=`DEFAULT_VALIDATION_RULE_SET`;return`import {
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
${i?`
/** Exported rule graph ready to load or seed from your API/DB */
export const ${c}: ValidationRuleDocument = ${Ke(n)};
`:``}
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
export class ${E} {
  readonly defaultRules: ValidationRuleDocument | undefined = ${i?c:`undefined`};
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
        if (!coveredKinds.has('min')) pushMsg(\`\${label} must be \u2265 \${(val as { min?: unknown }).min ?? ''}.\`);
      } else if (key === 'max' && val && typeof val === 'object') {
        if (!coveredKinds.has('max')) pushMsg(\`\${label} must be \u2264 \${(val as { max?: unknown }).max ?? ''}.\`);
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
    return mode === 'min' ? \`\${label} must be \u2265 \${bound}.\` : \`\${label} must be \u2264 \${bound}.\`;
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
    private readonly engine: ${E},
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
`}function w(n){let E=n.replace(/\[\*\]/g,`Item`).replace(/[^a-zA-Z0-9]+(.)/g,(c,o)=>o.toUpperCase()).replace(/[^a-zA-Z0-9]/g,``)||`Field`,i=/^[0-9]/.test(E)?`Field${E}`:E;return i.charAt(0).toUpperCase()+i.slice(1)}function y(n){return JSON.stringify(n??``)}function Y(n,u,E){if(n.kind===`unwired`)return`false`;if(n.kind===`group`){let L=(n.children??[]).map(s=>Y(s,u,E));if(L.length===0)return`false`;let _=n.combinator===`AND`?` && `:` || `,e=L.length===1?L[0]:`(${L.join(_)})`;return n.negate?`!(${e})`:e}let i=n.fieldId??``,o=`dto.${u.get(i)??w(i)}`,m=n.compareMode===`field`&&!!n.compareFieldId,v=m?u.get(n.compareFieldId)??w(n.compareFieldId):``,l=m?`dto.${v}`:y(n.value),p=E.get(i)?.type;switch(n.operator){case`isEmpty`:return`IsBlank(${o})`;case`isNotEmpty`:return`!IsBlank(${o})`;case`isTrue`:return`EqualsTrue(${o})`;case`isFalse`:return`!EqualsTrue(${o})`;case`equals`:return p===`number`||p===`integer`||p===`decimal`?`CompareDec(${o}, ${l}) == 0`:p===`date`||p===`datetime`?`CompareDate(${o}, ${l}) == 0`:`TextEq(${o}, ${l})`;case`notEquals`:return p===`number`||p===`integer`||p===`decimal`?`CompareDec(${o}, ${l}) != 0`:p===`date`||p===`datetime`?`CompareDate(${o}, ${l}) != 0`:`!TextEq(${o}, ${l})`;case`in`:return`MatchesList(${o}, ${l})`;case`notIn`:return`!MatchesList(${o}, ${l})`;case`contains`:return`ContainsText(${o}, ${l})`;case`notContains`:return`!ContainsText(${o}, ${l})`;case`startsWith`:return`StartsText(${o}, ${l})`;case`endsWith`:return`EndsText(${o}, ${l})`;case`gt`:return p===`date`||p===`datetime`?`CompareDate(${o}, ${l}) > 0`:`CompareDec(${o}, ${l}) > 0`;case`gte`:return p===`date`||p===`datetime`?`CompareDate(${o}, ${l}) >= 0`:`CompareDec(${o}, ${l}) >= 0`;case`lt`:return p===`date`||p===`datetime`?`CompareDate(${o}, ${l}) < 0`:`CompareDec(${o}, ${l}) < 0`;case`lte`:return p===`date`||p===`datetime`?`CompareDate(${o}, ${l}) <= 0`:`CompareDec(${o}, ${l}) <= 0`;case`between`:return p===`date`||p===`datetime`?`IsBetweenDate(${o}, ${l})`:`IsBetweenDec(${o}, ${l})`;case`lengthGt`:return`(!IsBlank(${o}) && GetLen(${o}) > ParseIntSafe(${l}))`;case`lengthLt`:return`(!IsBlank(${o}) && GetLen(${o}) < ParseIntSafe(${l}))`;case`matchesRegex`:return`(!IsBlank(${o}) && Regex.IsMatch(${o}?.ToString() ?? "", ${l}))`;default:return`false`}}function ae(n,u){let E=ke(n),i=u.className||Ze(n.name).replace(/[^A-Za-z0-9]/g,``)||`OrderPayload`,c=i.charAt(0).toUpperCase()+i.slice(1);if(u.target===`csharp`){let m=new Map(n.fields.map(r=>[r.id,r])),v=/* @__PURE__ */ new Map,l=/* @__PURE__ */ new Set;for(let r of n.fields){let f=w(r.id);l.has(f)&&(f=`${f}${l.size+1}`),l.add(f),v.set(r.id,f)}let p=n.fields.map(r=>`    public ${r.type===`boolean`?`bool?`:r.type===`integer`?`long?`:r.type===`number`||r.type===`decimal`?`decimal?`:r.type===`date`||r.type===`datetime`?`DateTime?`:r.type===`guid`?`Guid?`:r.type===`array`?`List<string>?`:`string?`} ${v.get(r.id)} { get; set; }`).join(`
`),L=E.map((r,f)=>`        // Rule ${f+1}: ${r.sentence}`).join(`
`),_=new Map(n.nodes.map(r=>[r.id,r])),e=[],s=0;for(let r of n.edges){let f=_.get(r.fromNodeId),T=_.get(r.toNodeId);if(!f||f.kind!==`effect`||!f.effect||!T||T.kind!==`target`||!T.target)continue;let d=Y(q(f.id,n),v,m),I=T.target.fieldId,N=m.get(I)?.label??I,F=v.get(I)??w(I),R=ie$1(f.id,n);e.push({index:s++,priority:f.effect.priority??100,enabled:f.effect.enabled!==!1,effectType:f.effect.effectType,setValue:f.effect.setValue??``,message:f.effect.message?.trim()??``,onlyIfEmpty:!!f.effect.onlyIfEmpty,elseEffectType:f.effect.elseEffectType,elseSetValue:f.effect.elseSetValue??``,elseMessage:f.effect.elseMessage?.trim()??``,targetFieldId:I,targetLabel:N,targetProp:F,condExpr:d,sentence:`When ${R} -> ${f.effect.effectType} ${N}`})}e.sort((r,f)=>r.priority-f.priority||r.index-f.index);let b=[],h=[],g=[],t=(r,f,T,k,d,I,N)=>{let F=m.get(d.targetFieldId);if(r===`hidden`)b.push(`        if (${N}) hiddenFields.Add(${y(d.targetFieldId)}); // ${d.sentence}`);else if(r===`disabled`)b.push(`        if (${N}) disabledFields.Add(${y(d.targetFieldId)}); // ${d.sentence}`);else if(r===`readonly`)b.push(`        if (${N}) readonlyFields.Add(${y(d.targetFieldId)}); // ${d.sentence}`);else if(r===`optional`)b.push(`        if (${N}) optionalFields.Add(${y(d.targetFieldId)}); // ${d.sentence}`);else if(r===`setValue`){let R=F?.type===`boolean`?f.trim().toLowerCase()===`true`?`true`:`false`:F?.type===`integer`?`${Math.trunc(Number(f)||0)}L`:F?.type===`number`||F?.type===`decimal`?`${Number(f)||0}m`:y(f),A=k?`(${N}) && IsBlank(dto.${d.targetProp})`:N;h.push(`        // [Prio ${d.priority}] ${d.sentence}
        if (${A}) dto.${d.targetProp} = ${R};`)}else if(r===`clearValue`)h.push(`        // [Prio ${d.priority}] ${d.sentence}
        if (${N}) dto.${d.targetProp} = null;`);else if(r===`required`){let R=T||`${d.targetLabel} is required.`;g.push(`        // [Prio ${d.priority}] ${d.sentence}
        if ((${N}) && !hiddenFields.Contains(${y(d.targetFieldId)}) && !disabledFields.Contains(${y(d.targetFieldId)}) && !optionalFields.Contains(${y(d.targetFieldId)}) && IsBlank(dto.${d.targetProp}))
        {
            errors.Add(new ValidationResult(${y(R)}, new[] { ${y(d.targetFieldId)} }));
        }`)}else if(r===`min`){let R=Number(f),A=Number.isFinite(R)?`${R}m`:`0m`,V=T||`${d.targetLabel} must be >= ${Number.isFinite(R)?R:0}.`;g.push(`        // [Prio ${d.priority}] ${d.sentence}
        if ((${N}) && !hiddenFields.Contains(${y(d.targetFieldId)}) && !disabledFields.Contains(${y(d.targetFieldId)}) && !IsBlank(dto.${d.targetProp}) && CompareDec(dto.${d.targetProp}, ${A}) < 0)
        {
            errors.Add(new ValidationResult(${y(V)}, new[] { ${y(d.targetFieldId)} }));
        }`)}else if(r===`max`){let R=Number(f),A=Number.isFinite(R)?`${R}m`:`0m`,V=T||`${d.targetLabel} must be <= ${Number.isFinite(R)?R:0}.`;g.push(`        // [Prio ${d.priority}] ${d.sentence}
        if ((${N}) && !hiddenFields.Contains(${y(d.targetFieldId)}) && !disabledFields.Contains(${y(d.targetFieldId)}) && !IsBlank(dto.${d.targetProp}) && CompareDec(dto.${d.targetProp}, ${A}) > 0)
        {
            errors.Add(new ValidationResult(${y(V)}, new[] { ${y(d.targetFieldId)} }));
        }`)}else if(r===`minLength`){let R=Math.max(0,Math.trunc(Number(f)||0)),A=T||`${d.targetLabel} must have at least ${R} characters/items.`;g.push(`        // [Prio ${d.priority}] ${d.sentence}
        if ((${N}) && !hiddenFields.Contains(${y(d.targetFieldId)}) && !disabledFields.Contains(${y(d.targetFieldId)}) && !IsBlank(dto.${d.targetProp}) && GetLen(dto.${d.targetProp}) < ${R})
        {
            errors.Add(new ValidationResult(${y(A)}, new[] { ${y(d.targetFieldId)} }));
        }`)}else if(r===`maxLength`){let R=Math.max(0,Math.trunc(Number(f)||0)),A=T||`${d.targetLabel} must have at most ${R} characters/items.`;g.push(`        // [Prio ${d.priority}] ${d.sentence}
        if ((${N}) && !hiddenFields.Contains(${y(d.targetFieldId)}) && !disabledFields.Contains(${y(d.targetFieldId)}) && !IsBlank(dto.${d.targetProp}) && GetLen(dto.${d.targetProp}) > ${R})
        {
            errors.Add(new ValidationResult(${y(A)}, new[] { ${y(d.targetFieldId)} }));
        }`)}else if(r===`pattern`){let R=T||`${d.targetLabel} does not match pattern /${f}/.`;g.push(`        // [Prio ${d.priority}] ${d.sentence}
        if ((${N}) && !hiddenFields.Contains(${y(d.targetFieldId)}) && !disabledFields.Contains(${y(d.targetFieldId)}) && !IsBlank(dto.${d.targetProp}) && !Regex.IsMatch(dto.${d.targetProp}?.ToString() ?? "", ${y(f)}))
        {
            errors.Add(new ValidationResult(${y(R)}, new[] { ${y(d.targetFieldId)} }));
        }`)}else if(r===`customError`){let R=T||f||`Validation failed for ${d.targetLabel}.`;g.push(`        // [Prio ${d.priority}] ${d.sentence}
        if ((${N}) && !hiddenFields.Contains(${y(d.targetFieldId)}) && !disabledFields.Contains(${y(d.targetFieldId)}))
        {
            errors.Add(new ValidationResult(${y(R)}, new[] { ${y(d.targetFieldId)} }));
        }`)}else if(r===`warning`){let R=T||f||`Check ${d.targetLabel}.`;g.push(`        // [Prio ${d.priority} WARNING] ${d.sentence}: if (${N}) -> ${y(R)}`)}};for(let r of e){let f=`cond_${r.index}`;if(!r.enabled){g.push(`        // [MUTED Prio ${r.priority}] ${r.sentence}`);continue}t(r.effectType,r.setValue,r.message,r.onlyIfEmpty,r,f,r.condExpr),r.elseEffectType&&t(r.elseEffectType,r.elseSetValue,r.elseMessage,r.onlyIfEmpty,r,`${f}_else`,`!(${r.condExpr})`)}let C=e.filter(r=>r.enabled&&[`required`,`min`,`max`,`pattern`,`customError`].includes(r.effectType)).map(r=>{if(r.effectType===`required`)return`        RuleFor(x => x.${r.targetProp}).NotEmpty().WithMessage(${y(r.message||`${r.targetLabel} is required.`)}).When(dto => ${r.condExpr});`;if(r.effectType===`min`){let f=Number(r.setValue),T=Number.isFinite(f)?`${f}m`:`0m`;return`        RuleFor(x => x.${r.targetProp}).Must(v => v == null || CompareDec(v, ${T}) >= 0).WithMessage(${y(r.message||`${r.targetLabel} must be >= ${Number.isFinite(f)?f:0}.`)}).When(dto => ${r.condExpr});`}if(r.effectType===`max`){let f=Number(r.setValue),T=Number.isFinite(f)?`${f}m`:`0m`;return`        RuleFor(x => x.${r.targetProp}).Must(v => v == null || CompareDec(v, ${T}) <= 0).WithMessage(${y(r.message||`${r.targetLabel} must be <= ${Number.isFinite(f)?f:0}.`)}).When(dto => ${r.condExpr});`}return r.effectType===`pattern`?`        RuleFor(x => x.${r.targetProp} == null ? "" : x.${r.targetProp}.ToString()).Matches(${y(r.setValue)}).WithMessage(${y(r.message||`${r.targetLabel} format is invalid.`)}).When(dto => (${r.condExpr}) && dto.${r.targetProp} != null);`:r.effectType===`customError`?`        RuleFor(x => x.${r.targetProp}).Must(_ => false).WithMessage(${y(r.message||r.setValue||`Validation failed`)}).When(dto => ${r.condExpr});`:`        // ${r.effectType} (${r.setValue}) on ${r.targetProp}`}).join(`
`),$=u.csharpStyle===`fluent`?`
// FluentValidation variant (requires FluentValidation NuGet package)
public class ${c}FluentValidator : FluentValidation.AbstractValidator<${c}Request>
{
    public ${c}FluentValidator()
    {
${C||`        // Add rules in the designer to emit FluentValidation constraints.`}
    }
}
`:``;return`using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

public class ${c}Request : IValidatableObject
{
${p}

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
${L||`        // No wired rules yet.`}
        return ${c}ServerValidator.Validate(this);
    }
}

public static class ${c}ServerValidator
{
    public static List<ValidationResult> Validate(${c}Request dto)
    {
        var errors = new List<ValidationResult>();
        var hiddenFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var disabledFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var readonlyFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var optionalFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // 1. Dynamic value overrides (sorted by rule priority, multi-pass)
        for (int pass = 0; pass < 3; pass++)
        {
${h.join(`
`)||`            // No setValue / clearValue rules`}
        }

        // 2. Dynamic visibility / lock tracking
${b.join(`
`)||`        // No hidden / disabled / readonly / optional rules`}

        // 3. Baseline required checks
${n.fields.filter(r=>r.required).map(r=>{let f=v.get(r.id)??w(r.id);return`        if (!hiddenFields.Contains(${y(r.id)}) && !disabledFields.Contains(${y(r.id)}) && !optionalFields.Contains(${y(r.id)}) && IsBlank(dto.${f})) errors.Add(new ValidationResult(${y(`${r.label} is required.`)}, new[] { ${y(r.id)} }));`}).join(`
`)||`        // Optional baseline fields`}

        // 4. Compiled visual rules (required, min, max, minLength, maxLength, pattern, customError)
${g.join(`

`)||`        // No wired validation rules`}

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
${$}`}let o=i.replace(/[^A-Za-z0-9_]/g,``).toUpperCase()||`RULE_SET`;return`/* Self-contained backend validator generated for: ${n.name} (zero external imports) */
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

export const ${o}_RULE_DOC: ServerValidationRuleDocument = ${Ke(n)};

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
export function validate${c}OnServer(
  payload: Record<string, unknown>,
  doc: ServerValidationRuleDocument = ${o}_RULE_DOC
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
`}function ie(n,u=[]){let E=ke(n),i=n.fields.filter(p=>!ve(p.id)),c=/* @__PURE__ */ new Map;for(let p of n.fields){let L=ve(p.id);if(!L)continue;let _=c.get(L.arrayKey)??[];_.push({itemPath:L.itemPath,field:p}),c.set(L.arrayKey,_)}let o=i.map(p=>`      ${JSON.stringify(p.id)}: new FormControl(${JSON.stringify(n.testValues[p.id]??p.defaultValue??``)}),`);for(let[p,L]of c){let _=L.map(e=>`${JSON.stringify(e.itemPath)}: new FormControl(${JSON.stringify(e.field.defaultValue??``)})`).join(`, `);o.push(`      ${JSON.stringify(p)}: new FormArray([new FormGroup({ ${_} })]),`)}let m$1=o.join(`
`),v=u.map(p=>{let L=Ie(m(l({},n),{testValues:p.values})),_=[];for(let s of Object.values(L.fieldStates)){let b=!!ve(s.fieldId);s.required&&_.push(`    expect(res.requiredFields[${JSON.stringify(s.fieldId)}]).toBe(true);`),s.hidden&&_.push(`    expect(res.hiddenFields[${JSON.stringify(s.fieldId)}]).toBe(true);`),s.disabled&&(_.push(`    expect(res.disabledFields[${JSON.stringify(s.fieldId)}]).toBe(true);`),b||_.push(`    expect(form.get(${JSON.stringify(s.fieldId)})!.disabled).toBe(true);`)),s.readonly&&_.push(`    expect(res.readonlyFields[${JSON.stringify(s.fieldId)}]).toBe(true);`),s.warnings?.length&&_.push(`    expect(res.warnings[${JSON.stringify(s.fieldId)}]?.length).toBeGreaterThan(0);`),s.hasValueOverride&&(_.push(`    expect(res.assignedValues[${JSON.stringify(s.fieldId)}]).toEqual(${JSON.stringify(s.assignedValue)});`),b||_.push(`    expect(form.get(${JSON.stringify(s.fieldId)})!.value).toEqual(${JSON.stringify(s.assignedValue)});`)),!b&&!s.disabled&&!s.hidden&&s.validationErrors.length>0&&(_.push(`    expect(res.fieldStates[${JSON.stringify(s.fieldId)}].validationErrors.length).toBeGreaterThan(0);`),_.push(`    expect(form.get(${JSON.stringify(s.fieldId)})!.invalid).toBe(true);`),s.customErrors.length>0&&_.push(`    expect(form.get(${JSON.stringify(s.fieldId)})!.errors?.['validationRuleError']).toBeTruthy();`))}let e={};for(let s of i)s.id in p.values&&(e[s.id]=p.values[s.id]);return`  it('evaluates saved scenario "${p.name.replace(/'/g,`\\'`)}"', () => {
    const form = buildForm();
    form.patchValue(${JSON.stringify(e)});
    const res = engine.applyToFormGroup(form, ruleDoc);
${_.length>0?_.join(`
`):`    expect(res).toBeTruthy();`}
  });`}).join(`

`);return`import { ${c.size>0?`FormArray, `:``}FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { ValidationRuleEngineService } from './validation-rule-engine.service';
import { ValidationRuleDocument } from './validation-rules.util';

const ruleDoc: ValidationRuleDocument = ${Ke(n)};

describe('${n.name.replace(/'/g,`\\'`)}', () => {
  const engine = new ValidationRuleEngineService();

  function buildForm() {
    return new FormGroup({
${m$1}
    });
  }

  it('applies baseline rules cleanly (${E.length} rule(s))', () => {
    const form = buildForm();
    const res = engine.applyToFormGroup(form, ruleDoc);
    expect(Object.keys(res.fieldStates).length).toBe(${n.fields.length});
  });

${v||`  // Save scenarios in the Live Test tab to emit assertion blocks for each case.`}
});
`}function le(n){try{let u=JSON.parse(n.trim()),E=i=>{let c=Array.isArray(i.blocks)?i.blocks:null,o=Array.isArray(i.edges)?i.edges:null;if(!c||!o)return null;let m$2=[],v=i.schema_fields_json;if(typeof v==`string`)try{m$2=JSON.parse(v)}catch{}else Array.isArray(v)&&(m$2=v);if(m$2.length===0){let e=/* @__PURE__ */ new Set;for(let s of c)for(let b of[`fieldId`,`field_id`,`compareFieldId`,`compare_field_id`]){let h=s[b];typeof h==`string`&&h.trim()&&e.add(h.trim())}m$2=Array.from(e).map(s=>({id:s,name:s,label:s.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,b=>b.toUpperCase()),type:`string`,defaultValue:``}))}let l$1,p=i.scenarios_json;if(typeof p==`string`)try{l$1=JSON.parse(p)}catch{}else Array.isArray(p)&&(l$1=p);let L=c.map((e,s)=>{let b=String(e.kind??e.block_kind??`condition`),h={id:String(e.id??e.block_id??`b_${s+1}`),kind:b,x:Number(e.x??e.pos_x??20+s%4*248),y:Number(e.y??e.pos_y??20+Math.floor(s/4)*138)};if(b===`condition`){let g=e.compareFieldId??e.compare_field_id,t=e.compareMode??e.compare_mode;h.condition=l({fieldId:String(e.fieldId??e.field_id??m$2[0]?.id??``),operator:String(e.operator??`equals`),value:String(e.value??e.compare_value??``)},t===`field`&&g?{compareMode:`field`,compareFieldId:String(g)}:{})}else if(b===`group`)h.group=l({combinator:e.combinator===`OR`?`OR`:`AND`,negate:!!(e.negate??e.negate_flag)},e.label?{label:String(e.label)}:{});else if(b===`effect`){let g=e.setValue??e.effect_value,t=e.elseEffectType??e.else_effect_type,C=e.elseSetValue??e.else_effect_value,$=e.elseMessage??e.else_effect_message;h.effect=l(l(l(l(l(m(l(l({effectType:String(e.effectType??e.effect_type??`required`)},g!=null?{setValue:String(g)}:{}),e.message??e.effect_message?{message:String(e.message??e.effect_message)}:{}),{enabled:e.enabled!==!1&&e.is_enabled!==!1,priority:Number(e.priority??100)}),e.onlyIfEmpty??e.only_if_empty?{onlyIfEmpty:!!(e.onlyIfEmpty??e.only_if_empty)}:{}),e.resetOnFalse??e.reset_on_false?{resetOnFalse:!!(e.resetOnFalse??e.reset_on_false)}:{}),t?{elseEffectType:String(t)}:{}),C!=null?{elseSetValue:String(C)}:{}),$?{elseMessage:String($)}:{})}else h.target={fieldId:String(e.fieldId??e.field_id??m$2[0]?.id??``)};return h}),_=o.map((e,s)=>({id:String(e.id??e.edge_id??`e_${s+1}`),fromNodeId:String(e.fromNodeId??e.from_block_id??``),toNodeId:String(e.toNodeId??e.to_block_id??``)}));return we(JSON.stringify(l({version:1,name:String(i.name??i.ruleSetName??`Imported DB Rules`),fields:m$2,nodes:L,edges:_,testValues:{}},Array.isArray(l$1)?{scenarios:l$1}:{})))};if(u&&typeof u==`object`&&!Array.isArray(u)){if(typeof u.schema_json==`string`)try{let c=we(u.schema_json);if(c)return{ok:!0,doc:c}}catch{}if(Array.isArray(u.blocks)&&Array.isArray(u.edges)){let c=E(u);if(c)return{ok:!0,doc:c}}if(Array.isArray(u.fields)&&Array.isArray(u.nodes)){let c=we(JSON.stringify(u));if(c)return{ok:!0,doc:c}}let i=Array.isArray(u.rules)?u.rules:Array.isArray(u.data)?u.data:null;if(i&&i.length>0)return G(i,String(u.ruleSetName||u.name||`Imported DB Rules`))}if(Array.isArray(u)&&u.length>0){let i=u[0];if(i&&typeof i==`object`&&Array.isArray(i.blocks)&&Array.isArray(i.edges)){let c=E(i);if(c)return{ok:!0,doc:c}}return G(u,`Imported DB Rules`)}return{ok:!1,error:`JSON is neither a valid ValidationRuleDocument nor DB rule rows.`}}catch(u){return{ok:!1,error:u instanceof Error?u.message:`Invalid JSON.`}}}function G(n,u){let E=/* @__PURE__ */ new Set,i=[],c=[],o=1;for(let l$2 of n){let p=String(l$2.condition_field??l$2.sourceFieldId??l$2.driving_field??``),L=String(l$2.target_field??l$2.targetFieldId??``);if(!p||!L)continue;E.add(p),E.add(L);let _=l$2.compare_field_id?String(l$2.compare_field_id):void 0,e=l$2.compare_mode===`field`||_?`field`:void 0;_&&E.add(_);let s=20+(o-1)*138,b=`db_c_${o}`,h=`db_e_${o}`,g=`db_t_${o}`;i.push({id:b,kind:`condition`,x:20,y:s,condition:l({fieldId:p,operator:String(l$2.operator??`equals`),value:String(l$2.compare_value??l$2.value??``)},e&&_?{compareMode:`field`,compareFieldId:_}:{})}),i.push({id:h,kind:`effect`,x:516,y:s,effect:l(l(l(l(l(m(l({effectType:String(l$2.effect_type??l$2.effectType??`required`)},l$2.effect_value!==void 0&&l$2.effect_value!==null?{setValue:String(l$2.effect_value)}:{}),{message:String(l$2.message??l$2.effect_message??``),enabled:l$2.enabled!==!1&&l$2.is_enabled!==!1&&l$2.is_active!==!1,priority:Number(l$2.priority??100)}),l$2.only_if_empty!==void 0?{onlyIfEmpty:!!l$2.only_if_empty}:{}),l$2.reset_on_false!==void 0?{resetOnFalse:!!l$2.reset_on_false}:{}),l$2.else_effect_type?{elseEffectType:String(l$2.else_effect_type)}:{}),l$2.else_effect_value!==void 0&&l$2.else_effect_value!==null?{elseSetValue:String(l$2.else_effect_value)}:{}),l$2.else_effect_message?{elseMessage:String(l$2.else_effect_message)}:{})}),i.push({id:g,kind:`target`,x:764,y:s,target:{fieldId:L}}),c.push({id:`db_ed1_${o}`,fromNodeId:b,toNodeId:h}),c.push({id:`db_ed2_${o}`,fromNodeId:h,toNodeId:g}),o++}if(i.length===0)return{ok:!1,error:`DB rows did not contain condition_field / target_field pairs.`};let m$3=Array.from(E).map(l=>({id:l,name:l,label:l.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,p=>p.toUpperCase()),type:`string`,defaultValue:``})),v={};for(let l of m$3)v[l.id]=``;return{ok:!0,doc:{version:1,name:u,fields:m$3,nodes:i,edges:c,testValues:v}}}export{ne as generateAngularRuleServiceCode,ie as generateRuleSpecCode,ae as generateServerValidatorCode,se as generateValidationSqlScript,le as importRulesFromDbOrJson};