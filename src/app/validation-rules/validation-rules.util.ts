import { DbColumn, parseSqlDdlToSchema } from '../schema-designer/db-schema.util';
import {
  JsonSchemaDocument,
  JsonSchemaNode,
  parseJsonSchemaOrDataToDoc,
} from '../schema-designer/json-schema-designer.util';
import {
  computeDagAutoLayout,
  DagEdgeRef,
  DagNodePosition,
  topologicalSortDag,
  wouldDagEdgeCreateCycle,
} from '../shared/dag-canvas.util';

export type RuleFieldType = 'string' | 'number' | 'integer' | 'boolean' | 'enum' | 'date' | 'array';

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

export type RuleOperator =
  | 'equals'
  | 'notEquals'
  | 'in'
  | 'notIn'
  | 'contains'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'isEmpty'
  | 'isNotEmpty'
  | 'isTrue'
  | 'isFalse'
  | 'matchesRegex';

export interface RuleOperatorDef {
  value: RuleOperator;
  label: string;
  needsValue: boolean;
  types?: RuleFieldType[];
}

export const RULE_OPERATORS: RuleOperatorDef[] = [
  { value: 'equals', label: 'equals (=)', needsValue: true },
  { value: 'notEquals', label: 'does not equal (≠)', needsValue: true },
  { value: 'in', label: 'is one of (in)', needsValue: true, types: ['string', 'enum', 'number', 'integer', 'array'] },
  { value: 'notIn', label: 'is not one of', needsValue: true, types: ['string', 'enum', 'number', 'integer', 'array'] },
  { value: 'contains', label: 'contains', needsValue: true, types: ['string', 'array'] },
  { value: 'gt', label: 'greater than (>)', needsValue: true, types: ['number', 'integer', 'date'] },
  { value: 'gte', label: 'greater or equal (≥)', needsValue: true, types: ['number', 'integer', 'date'] },
  { value: 'lt', label: 'less than (<)', needsValue: true, types: ['number', 'integer', 'date'] },
  { value: 'lte', label: 'less or equal (≤)', needsValue: true, types: ['number', 'integer', 'date'] },
  { value: 'isEmpty', label: 'is empty / blank', needsValue: false },
  { value: 'isNotEmpty', label: 'is provided / not empty', needsValue: false },
  { value: 'isTrue', label: 'is true', needsValue: false, types: ['boolean'] },
  { value: 'isFalse', label: 'is false', needsValue: false, types: ['boolean'] },
  { value: 'matchesRegex', label: 'matches regex', needsValue: true, types: ['string'] },
];

export type RuleGroupCombinator = 'AND' | 'OR';
export type RuleEffectKind =
  | 'required'
  | 'disabled'
  | 'hidden'
  | 'setValue'
  | 'clearValue'
  | 'customError'
  | 'min'
  | 'max'
  | 'pattern';
export type ValidationBlockKind = 'condition' | 'group' | 'effect' | 'target';

export interface ConditionConfig {
  fieldId: string;
  operator: RuleOperator;
  value: string;
  compareMode?: 'constant' | 'field';
  compareFieldId?: string;
}

export interface GroupConfig {
  combinator: RuleGroupCombinator;
  negate?: boolean;
  label?: string;
}

export interface EffectConfig {
  effectType: RuleEffectKind;
  setValue?: string;
  message?: string;
  enabled?: boolean;
  priority?: number;
  onlyIfEmpty?: boolean;
  resetOnFalse?: boolean;
}

export interface TargetConfig {
  fieldId: string;
}

export interface ValidationBlockNode extends DagNodePosition {
  kind: ValidationBlockKind;
  condition?: ConditionConfig;
  group?: GroupConfig;
  effect?: EffectConfig;
  target?: TargetConfig;
}

export interface ValidationEdge extends DagEdgeRef {}

export interface SavedTestScenario {
  id: string;
  name: string;
  values: Record<string, unknown>;
}

export interface ValidationRuleDocument {
  version: 1;
  name: string;
  fields: RuleFieldDef[];
  nodes: ValidationBlockNode[];
  edges: ValidationEdge[];
  testValues: Record<string, unknown>;
  scenarios?: SavedTestScenario[];
}

export interface NodeEvaluationState {
  nodeId: string;
  evaluated: boolean;
  active: boolean;
  reason: string;
  inCycle?: boolean;
}

export interface FieldEffectiveState {
  fieldId: string;
  baseRequired: boolean;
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
  validationErrors: string[];
  activeEffects: RuleEffectKind[];
  messages: string[];
  conflict: boolean;
  conflictDetail?: string;
}

export interface ValidationEvalResult {
  nodeStates: Record<string, NodeEvaluationState>;
  fieldStates: Record<string, FieldEffectiveState>;
  effectiveValues: Record<string, unknown>;
  activeEffectCount: number;
  arrayRowStates?: Record<string, Array<Record<string, FieldEffectiveState>>>;
}

export interface RuleDiagnostic {
  id: string;
  severity: 'error' | 'warning' | 'info';
  kind: 'graph-cycle' | 'field-cycle' | 'contradiction' | 'self-dependency' | 'unconnected';
  title: string;
  detail: string;
  nodeIds: string[];
  fieldIds: string[];
}

export interface PlainEnglishRuleSummary {
  id: string;
  effectNodeId: string;
  targetNodeId: string;
  targetFieldId: string;
  targetFieldLabel: string;
  effectType: RuleEffectKind;
  conditionText: string;
  sentence: string;
  active: boolean;
  drivingFieldIds: string[];
  hasConflict: boolean;
}

export interface RuleTableRow {
  id: string;
  effectNodeId: string;
  targetNodeId: string;
  conditionText: string;
  drivingFields: string[];
  effectType: RuleEffectKind;
  effectValue: string;
  targetFieldId: string;
  targetFieldLabel: string;
  message: string;
  active: boolean;
  warningCount: number;
  warningText: string;
  isSingleCondition?: boolean;
  primaryConditionNodeId?: string;
  primaryFieldId?: string;
  primaryOperator?: RuleOperator;
  primaryValue?: string;
  primaryCompareMode?: 'constant' | 'field';
  primaryCompareFieldId?: string;
  enabled: boolean;
  priority: number;
}

export interface ValidationPreset {
  id: string;
  name: string;
  description: string;
  doc: ValidationRuleDocument;
}

export const RULE_NODE_WIDTH = 216;
export const RULE_NODE_PORT_Y = 44;

export function operatorNeedsValue(op: RuleOperator): boolean {
  const def = RULE_OPERATORS.find(o => o.value === op);
  return def ? def.needsValue : true;
}

export function getOperatorsForField(field?: RuleFieldDef): RuleOperatorDef[] {
  if (!field) return RULE_OPERATORS;
  return RULE_OPERATORS.filter(op => !op.types || op.types.includes(field.type));
}

export function defaultOperatorForField(field?: RuleFieldDef): RuleOperator {
  if (!field) return 'equals';
  if (field.type === 'boolean') return 'isTrue';
  if (field.type === 'number' || field.type === 'integer') return 'gte';
  return 'equals';
}

export function defaultValueForField(field?: RuleFieldDef): unknown {
  if (!field) return '';
  if (field.defaultValue !== undefined) return field.defaultValue;
  if (field.type === 'boolean') return false;
  if (field.type === 'number' || field.type === 'integer') return 0;
  if (field.type === 'enum') return field.enumValues?.[0] ?? '';
  if (field.type === 'date') return '2026-01-15';
  if (field.type === 'array') return [];
  return '';
}

export function buildDefaultTestValues(fields: readonly RuleFieldDef[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    out[f.id] = defaultValueForField(f);
  }
  return out;
}

/** Flattens a Schema Designer `JsonSchemaDocument` into usable rule fields. */
export function flattenJsonSchemaToRuleFields(doc: JsonSchemaDocument): RuleFieldDef[] {
  const out: RuleFieldDef[] = [];

  const visit = (node: JsonSchemaNode, prefix: string) => {
    const path = prefix ? `${prefix}.${node.name}` : node.name;
    if (node.type === 'object' && node.children.length > 0) {
      for (const child of node.children) {
        visit(child, node.id === doc.root.id ? '' : path);
      }
      return;
    }

    let type: RuleFieldType = 'string';
    if (node.enumValues && node.enumValues.length > 0) {
      type = 'enum';
    } else if (node.type === 'boolean') {
      type = 'boolean';
    } else if (node.type === 'integer') {
      type = 'integer';
    } else if (node.type === 'number') {
      type = 'number';
    } else if (node.type === 'array') {
      type = 'array';
    } else if (node.format === 'date' || node.format === 'date-time') {
      type = 'date';
    }

    out.push({
      id: path,
      name: path,
      label: formatFieldLabel(node.name),
      type,
      format: node.format || undefined,
      required: node.required,
      enumValues: node.enumValues?.length ? [...node.enumValues] : undefined,
      defaultValue: parseSchemaDefault(node.defaultValue, type),
      description: node.description,
    });
  };

  visit(doc.root, '');
  return out;
}

/** Imports raw JSON Schema or sample JSON text via Schema Designer's parser into rule fields + initial test values. */
export function importFieldsFromJsonOrSchema(rawText: string): {
  fields: RuleFieldDef[];
  testValues: Record<string, unknown>;
} {
  const parsed = parseJsonSchemaOrDataToDoc(rawText);
  const fields = flattenJsonSchemaToRuleFields(parsed.doc);
  if (fields.length === 0) {
    throw new Error('No leaf properties found to turn into form fields.');
  }
  const testValues = buildDefaultTestValues(fields);
  try {
    const raw = JSON.parse(rawText);
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && !('properties' in raw) && !('$schema' in raw)) {
      for (const f of fields) {
        const val = readNestedRecordValue(raw as Record<string, unknown>, f.id);
        if (val !== undefined) testValues[f.id] = val;
      }
    }
  } catch {
    // Ignore non-raw JSON sample case
  }
  return { fields, testValues };
}

function mapSqlTypeToRuleFieldType(col: DbColumn): RuleFieldType {
  if (col.enumValues && col.enumValues.length > 0) return 'enum';
  if (col.isArray) return 'array';
  const upper = (col.type || '').toUpperCase();
  if (/BOOL|^BIT$/.test(upper)) return 'boolean';
  if (/\b(?:BIGINT|SMALLINT|TINYINT|INTEGER|INT|SERIAL|BIGSERIAL)\b/.test(upper)) return 'integer';
  if (/\b(?:DECIMAL|NUMERIC|MONEY|FLOAT|DOUBLE|REAL|NUMBER)\b/.test(upper)) return 'number';
  if (/\b(?:DATE|DATETIME|DATETIME2|TIMESTAMP|TIMESTAMPTZ|TIME)\b/.test(upper)) return 'date';
  return 'string';
}

function parseSqlDefaultForRuleField(rawDefault: string | undefined, type: RuleFieldType): unknown {
  if (rawDefault === undefined || rawDefault === '') return undefined;
  const cleaned = rawDefault.trim().replace(/^['"]|['"]$/g, '');
  if (/^(NULL|NOW\(\)|CURRENT_TIMESTAMP|GETDATE\(\)|SYSUTCDATETIME\(\))$/i.test(cleaned)) {
    return undefined;
  }
  return parseSchemaDefault(cleaned, type);
}

/**
 * Imports fields from SQL `CREATE TABLE` DDL (multi-dialect), JSON Schema, or sample JSON payload.
 */
export function importFieldsFromDdlOrJson(rawText: string): {
  fields: RuleFieldDef[];
  testValues: Record<string, unknown>;
  sourceKind: 'sql-ddl' | 'json-schema' | 'json';
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Paste JSON, JSON Schema, or SQL CREATE TABLE DDL first.');
  }

  const looksLikeSql = /\bCREATE\s+TABLE\b|\bALTER\s+TABLE\b/i.test(trimmed) && !trimmed.startsWith('{') && !trimmed.startsWith('[');
  if (looksLikeSql) {
    const schemaModel = parseSqlDdlToSchema(trimmed);
    const tablesWithCols = schemaModel.tables.filter(t => t.columns.length > 0);
    if (tablesWithCols.length === 0) {
      throw new Error('No table columns found in SQL DDL.');
    }
    const multiTable = tablesWithCols.length > 1;
    const fields: RuleFieldDef[] = [];
    const seenIds = new Set<string>();

    for (const tbl of tablesWithCols) {
      for (const col of tbl.columns) {
        const baseId = multiTable ? `${tbl.name}.${col.name}` : col.name;
        const id = seenIds.has(baseId) ? `${tbl.name}_${col.name}` : baseId;
        seenIds.add(id);
        const type = mapSqlTypeToRuleFieldType(col);
        fields.push({
          id,
          name: id,
          label: multiTable ? `${formatFieldLabel(tbl.name)} ${formatFieldLabel(col.name)}` : formatFieldLabel(col.name),
          type,
          required: !col.nullable && !col.autoIncrement,
          enumValues: col.enumValues?.length ? [...col.enumValues] : undefined,
          defaultValue: parseSqlDefaultForRuleField(col.defaultValue, type),
          description: col.comment,
        });
      }
    }

    return {
      fields,
      testValues: buildDefaultTestValues(fields),
      sourceKind: 'sql-ddl',
    };
  }

  const jsonRes = importFieldsFromJsonOrSchema(trimmed);
  let sourceKind: 'json-schema' | 'json' = 'json';
  try {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    if (obj && typeof obj === 'object' && ('properties' in obj || '$schema' in obj)) {
      sourceKind = 'json-schema';
    }
  } catch {
    // fallback handled
  }
  return { ...jsonRes, sourceKind };
}

function readNestedRecordValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function parseSchemaDefault(raw: string | undefined, type: RuleFieldType): unknown {
  if (raw === undefined || raw === '') return undefined;
  if (type === 'boolean') return raw === 'true';
  if (type === 'number' || type === 'integer') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  }
  return raw;
}

export function formatFieldLabel(name: string): string {
  const leaf = name.includes('.') ? name.split('.').pop() || name : name;
  return leaf
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, c => c.toUpperCase());
}

/** Checks whether connecting `fromNodeId -> toNodeId` is allowed by the Validation Rule port rules. */
export function canConnectRuleNodes(
  nodes: readonly ValidationBlockNode[],
  edges: readonly ValidationEdge[],
  fromNodeId: string,
  toNodeId: string,
  allowCycleEdges = false
): { ok: boolean; reason?: string } {
  if (fromNodeId === toNodeId) return { ok: false, reason: 'Cannot connect a block to itself.' };
  const from = nodes.find(n => n.id === fromNodeId);
  const to = nodes.find(n => n.id === toNodeId);
  if (!from || !to) return { ok: false, reason: 'Block not found.' };

  if (edges.some(e => e.fromNodeId === fromNodeId && e.toNodeId === toNodeId)) {
    return { ok: false, reason: 'Wire already exists.' };
  }

  const validFlow =
    (from.kind === 'condition' && (to.kind === 'group' || to.kind === 'effect')) ||
    (from.kind === 'group' && (to.kind === 'group' || to.kind === 'effect')) ||
    (from.kind === 'effect' && to.kind === 'target');

  if (!validFlow) {
    return {
      ok: false,
      reason: `Cannot wire ${from.kind} output into ${to.kind} input (expected Condition/Group → Group/Effect → Target).`,
    };
  }

  if (!allowCycleEdges && wouldDagEdgeCreateCycle(nodes, edges, fromNodeId, toNodeId, false)) {
    return { ok: false, reason: 'Wiring this connection creates a circular dependency.' };
  }

  return { ok: true };
}

function isBlankValue(val: unknown): boolean {
  if (val === undefined || val === null) return true;
  if (typeof val === 'string') return val.trim() === '';
  if (Array.isArray(val)) return val.length === 0;
  return false;
}

function normalizeComparable(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (Array.isArray(val)) return val.map(v => String(v)).join(',');
  return String(val).trim();
}

function toNumeric(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
    const dateMs = Date.parse(val);
    if (Number.isFinite(dateMs) && /^\d{4}-\d{2}-\d{2}/.test(val.trim())) return dateMs;
  }
  return null;
}

/** Parses array wildcard paths such as `items[*].discount` or `items[].qty`. */
export function parseArrayFieldPath(fieldId: string): { arrayKey: string; itemPath: string } | null {
  const m = fieldId.match(/^([A-Za-z0-9_$.-]+?)\[(?:\*|\s*)\]\.(.+)$/);
  if (!m) return null;
  return { arrayKey: m[1], itemPath: m[2] };
}

/** Reads either a direct key (`values[fieldId]`) or a dotted nested object path (`customer.country`). */
export function readRuleFieldValue(values: Record<string, unknown>, fieldId: string): unknown {
  if (fieldId in values) return values[fieldId];
  if (!fieldId.includes('.')) return undefined;
  const parts = fieldId.split('.').filter(Boolean);
  let cur: unknown = values;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** Evaluates a single condition block against live form `testValues`. */
export function evaluateConditionBlock(
  cond: ConditionConfig,
  testValues: Record<string, unknown>,
  field?: RuleFieldDef
): { active: boolean; reason: string } {
  const actual = readRuleFieldValue(testValues, cond.fieldId);
  const isFieldCompare = cond.compareMode === 'field' && Boolean(cond.compareFieldId);
  const rawCompareVal = isFieldCompare ? readRuleFieldValue(testValues, cond.compareFieldId!) : undefined;
  const expectedRaw = isFieldCompare
    ? rawCompareVal === undefined || rawCompareVal === null
      ? ''
      : String(rawCompareVal)
    : (cond.value ?? '');
  const fieldLabel = field?.label ?? cond.fieldId;
  const actualLabel = isBlankValue(actual) ? '<empty>' : Array.isArray(actual) ? JSON.stringify(actual) : String(actual);

  switch (cond.operator) {
    case 'isEmpty': {
      const ok = isBlankValue(actual);
      return { active: ok, reason: `${fieldLabel} = ${actualLabel} (${ok ? 'empty' : 'filled'})` };
    }
    case 'isNotEmpty': {
      const ok = !isBlankValue(actual);
      return { active: ok, reason: `${fieldLabel} = ${actualLabel} (${ok ? 'filled' : 'empty'})` };
    }
    case 'isTrue': {
      const ok = actual === true || String(actual).toLowerCase() === 'true';
      return { active: ok, reason: `${fieldLabel} is ${String(Boolean(ok))}` };
    }
    case 'isFalse': {
      const ok = actual === false || actual === undefined || String(actual).toLowerCase() === 'false';
      return { active: ok, reason: `${fieldLabel} is ${actual === true ? 'true' : 'false'}` };
    }
    case 'equals': {
      const nActual = toNumeric(actual);
      const nExp = toNumeric(expectedRaw);
      const ok =
        nActual !== null && nExp !== null && field?.type !== 'string' && field?.type !== 'enum'
          ? nActual === nExp
          : normalizeComparable(actual).toLowerCase() === expectedRaw.trim().toLowerCase();
      return { active: ok, reason: `${fieldLabel} (${actualLabel}) == "${expectedRaw}"` };
    }
    case 'notEquals': {
      const nActual = toNumeric(actual);
      const nExp = toNumeric(expectedRaw);
      const eq =
        nActual !== null && nExp !== null && field?.type !== 'string' && field?.type !== 'enum'
          ? nActual === nExp
          : normalizeComparable(actual).toLowerCase() === expectedRaw.trim().toLowerCase();
      return { active: !eq, reason: `${fieldLabel} (${actualLabel}) != "${expectedRaw}"` };
    }
    case 'in':
    case 'notIn': {
      const choices = expectedRaw
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
      const matched = Array.isArray(actual)
        ? actual.some(item => choices.includes(String(item).trim().toLowerCase()))
        : choices.includes(normalizeComparable(actual).toLowerCase());
      const ok = cond.operator === 'in' ? matched : !matched;
      return { active: ok, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} [${expectedRaw}]` };
    }
    case 'contains': {
      const needle = expectedRaw.trim().toLowerCase();
      const ok = Array.isArray(actual)
        ? actual.some(item => String(item).toLowerCase().includes(needle))
        : normalizeComparable(actual).toLowerCase().includes(needle);
      return { active: Boolean(needle) && ok, reason: `${fieldLabel} (${actualLabel}) contains "${expectedRaw}"` };
    }
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const a = toNumeric(actual);
      const b = toNumeric(expectedRaw);
      if (a === null || b === null) {
        return { active: false, reason: `${fieldLabel} (${actualLabel}) not comparable to "${expectedRaw}"` };
      }
      const ok =
        cond.operator === 'gt'
          ? a > b
          : cond.operator === 'gte'
            ? a >= b
            : cond.operator === 'lt'
              ? a < b
              : a <= b;
      return { active: ok, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} ${expectedRaw}` };
    }
    case 'matchesRegex': {
      try {
        const re = new RegExp(expectedRaw);
        const ok = re.test(normalizeComparable(actual));
        return { active: ok, reason: `${fieldLabel} /${expectedRaw}/` };
      } catch {
        return { active: false, reason: `Invalid regex /${expectedRaw}/` };
      }
    }
  }
}

/** Parses an effect's configured string value into a type-appropriate runtime value for the target field. */
export function parseEffectTypedValue(raw: string | undefined, targetField?: RuleFieldDef): unknown {
  const s = raw ?? '';
  if (!targetField) return s;
  if (targetField.type === 'boolean') {
    const t = s.trim().toLowerCase();
    return t === 'true' || t === '1' || t === 'yes';
  }
  if (targetField.type === 'number' || targetField.type === 'integer') {
    if (s.trim() === '') return '';
    const n = Number(s);
    return Number.isFinite(n) ? (targetField.type === 'integer' ? Math.trunc(n) : n) : s;
  }
  return s;
}

function evaluateSingleValueMap(
  doc: ValidationRuleDocument,
  baseValues: Record<string, unknown>,
  nodeById: Map<string, ValidationBlockNode>,
  fieldById: Map<string, RuleFieldDef>,
  incomingByTarget: Map<string, string[]>,
  cycleSet: Set<string>
): Omit<ValidationEvalResult, 'arrayRowStates'> {
  let effectiveValues: Record<string, unknown> = { ...baseValues };
  let nodeStates: Record<string, NodeEvaluationState> = {};
  let fieldStates: Record<string, FieldEffectiveState> = {};
  let activeEffectCount = 0;

  for (let pass = 0; pass < 3; pass++) {
    nodeStates = {};
    const evalNode = (nodeId: string, stack: Set<string>): NodeEvaluationState => {
      if (nodeStates[nodeId]) return nodeStates[nodeId];
      if (stack.has(nodeId)) {
        return {
          nodeId,
          evaluated: false,
          active: false,
          inCycle: true,
          reason: 'Circular dependency detected',
        };
      }

      const node = nodeById.get(nodeId);
      if (!node) {
        return { nodeId, evaluated: false, active: false, reason: 'Missing block' };
      }

      if (cycleSet.has(nodeId)) {
        const cyclicState: NodeEvaluationState = {
          nodeId,
          evaluated: false,
          active: false,
          inCycle: true,
          reason: 'Involved in a cycle',
        };
        nodeStates[nodeId] = cyclicState;
        return cyclicState;
      }

      const nextStack = new Set(stack);
      nextStack.add(nodeId);
      const parentIds = incomingByTarget.get(nodeId) ?? [];

      let state: NodeEvaluationState;

      if (node.kind === 'condition' && node.condition) {
        const f = fieldById.get(node.condition.fieldId);
        const res = evaluateConditionBlock(node.condition, effectiveValues, f);
        state = { nodeId, evaluated: true, active: res.active, reason: res.reason };
      } else if (node.kind === 'group' && node.group) {
        if (parentIds.length === 0) {
          state = { nodeId, evaluated: false, active: false, reason: 'Connect at least 1 Condition or Group' };
        } else {
          const parentStates = parentIds.map(pid => evalNode(pid, nextStack));
          const comb = node.group.combinator;
          const baseActive =
            comb === 'AND' ? parentStates.every(s => s.evaluated && s.active) : parentStates.some(s => s.evaluated && s.active);
          const active = node.group.negate ? !baseActive : baseActive;
          const trueCount = parentStates.filter(s => s.active).length;
          const prefix = node.group.negate ? `NOT ${comb}` : comb;
          state = {
            nodeId,
            evaluated: true,
            active,
            reason: `${prefix}: ${trueCount}/${parentStates.length} inputs true`,
          };
        }
      } else if (node.kind === 'effect' && node.effect) {
        if (node.effect.enabled === false) {
          state = { nodeId, evaluated: true, active: false, reason: 'Muted (disabled rule)' };
        } else if (parentIds.length === 0) {
          state = { nodeId, evaluated: false, active: false, reason: 'Connect an upstream Condition or Group' };
        } else {
          const parentStates = parentIds.map(pid => evalNode(pid, nextStack));
          const active = parentStates.some(s => s.evaluated && s.active);
          state = {
            nodeId,
            evaluated: true,
            active,
            reason: active ? `Fires "${node.effect.effectType}"` : 'Condition not met',
          };
        }
      } else if (node.kind === 'target' && node.target) {
        const parentStates = parentIds.map(pid => evalNode(pid, nextStack));
        const evaluated = parentStates.some(s => s.evaluated);
        const active = parentStates.some(s => s.evaluated && s.active);
        state = {
          nodeId,
          evaluated,
          active,
          reason: parentIds.length === 0 ? 'Connect an Effect block' : active ? 'Rule applied' : 'Normal default state',
        };
      } else {
        state = { nodeId, evaluated: false, active: false, reason: 'Unconfigured block' };
      }

      nodeStates[nodeId] = state;
      return state;
    };

    for (const n of doc.nodes) {
      evalNode(n.id, new Set());
    }

    fieldStates = {};
    for (const f of doc.fields) {
      fieldStates[f.id] = {
        fieldId: f.id,
        baseRequired: Boolean(f.required),
        required: Boolean(f.required),
        disabled: false,
        hidden: false,
        hasValueOverride: false,
        customErrors: [],
        validationErrors: [],
        activeEffects: [],
        messages: [],
        conflict: false,
      };
    }

    activeEffectCount = 0;
    const assignedRawPerField = new Map<string, string[]>();
    const nextEffectiveValues: Record<string, unknown> = { ...baseValues };

    const activeEffectsSorted = doc.nodes
      .filter(n => n.kind === 'effect' && Boolean(n.effect) && nodeStates[n.id]?.active)
      .sort((a, b) => (a.effect?.priority ?? 100) - (b.effect?.priority ?? 100));

    for (const n of activeEffectsSorted) {
      if (!n.effect) continue;

      const outgoingTargets = doc.edges
        .filter(e => e.fromNodeId === n.id)
        .map(e => nodeById.get(e.toNodeId))
        .filter((t): t is ValidationBlockNode => Boolean(t && t.kind === 'target' && t.target));

      for (const targetNode of outgoingTargets) {
        const fid = targetNode.target!.fieldId;
        const targetField = fieldById.get(fid);
        const fs = fieldStates[fid] ?? {
          fieldId: fid,
          baseRequired: false,
          required: false,
          disabled: false,
          hidden: false,
          hasValueOverride: false,
          customErrors: [],
          validationErrors: [],
          activeEffects: [],
          messages: [],
          conflict: false,
        };
        fieldStates[fid] = fs;

        const kind = n.effect.effectType;
        activeEffectCount++;
        if (!fs.activeEffects.includes(kind)) fs.activeEffects.push(kind);
        if (kind === 'required') fs.required = true;
        if (kind === 'disabled') fs.disabled = true;
        if (kind === 'hidden') fs.hidden = true;
        if (kind === 'min') {
          const minNum = Number(n.effect.setValue);
          if (Number.isFinite(minNum)) fs.minValue = minNum;
        }
        if (kind === 'max') {
          const maxNum = Number(n.effect.setValue);
          if (Number.isFinite(maxNum)) fs.maxValue = maxNum;
        }
        if (kind === 'pattern' && n.effect.setValue) {
          fs.pattern = n.effect.setValue;
        }
        if (kind === 'customError') {
          const errMsg = n.effect.message?.trim() || n.effect.setValue?.trim() || 'Custom validation failed.';
          if (!fs.customErrors.includes(errMsg)) fs.customErrors.push(errMsg);
        }
        if (kind === 'setValue') {
          const curEmpty = isBlankValue(readRuleFieldValue(baseValues, fid));
          const onlyIfEmpty = Boolean(n.effect.onlyIfEmpty);
          if (!onlyIfEmpty || curEmpty) {
            const typedVal = parseEffectTypedValue(n.effect.setValue, targetField);
            fs.hasValueOverride = true;
            fs.onlyIfEmpty = onlyIfEmpty;
            fs.resetOnFalse = Boolean(n.effect.resetOnFalse);
            fs.assignedValue = typedVal;
            nextEffectiveValues[fid] = typedVal;
            const prevList = assignedRawPerField.get(fid) ?? [];
            prevList.push(`set:${String(typedVal)}`);
            assignedRawPerField.set(fid, prevList);
          }
        }
        if (kind === 'clearValue') {
          const clearedVal = targetField?.type === 'boolean' ? false : targetField?.type === 'array' ? [] : '';
          fs.hasValueOverride = true;
          fs.resetOnFalse = Boolean(n.effect.resetOnFalse);
          fs.assignedValue = clearedVal;
          nextEffectiveValues[fid] = clearedVal;
          const prevList = assignedRawPerField.get(fid) ?? [];
          prevList.push('clear');
          assignedRawPerField.set(fid, prevList);
        }
        if (kind !== 'customError' && n.effect.message?.trim() && !fs.messages.includes(n.effect.message.trim())) {
          fs.messages.push(n.effect.message.trim());
        }
      }
    }

    for (const fs of Object.values(fieldStates)) {
      const fVal = readRuleFieldValue(nextEffectiveValues, fs.fieldId);
      if (!fs.disabled && !fs.hidden) {
        if (fs.required && isBlankValue(fVal)) {
          fs.validationErrors.push('Value is required.');
        }
        if (fs.minValue !== undefined && !isBlankValue(fVal)) {
          const num = toNumeric(fVal);
          if (num !== null && num < fs.minValue) {
            fs.validationErrors.push(`Must be ≥ ${fs.minValue}.`);
          }
        }
        if (fs.maxValue !== undefined && !isBlankValue(fVal)) {
          const num = toNumeric(fVal);
          if (num !== null && num > fs.maxValue) {
            fs.validationErrors.push(`Must be ≤ ${fs.maxValue}.`);
          }
        }
        if (fs.pattern && !isBlankValue(fVal)) {
          try {
            if (!new RegExp(fs.pattern).test(String(fVal))) {
              fs.validationErrors.push(`Does not match pattern /${fs.pattern}/.`);
            }
          } catch {
            fs.validationErrors.push('Invalid regex pattern configured.');
          }
        }
        for (const ce of fs.customErrors) {
          fs.validationErrors.push(ce);
        }
      }
      const hasDynReq = fs.activeEffects.includes('required');
      const hasDynHidden = fs.activeEffects.includes('hidden');
      const hasDynDisabled = fs.activeEffects.includes('disabled');
      const valueOps = Array.from(new Set(assignedRawPerField.get(fs.fieldId) ?? []));
      if ((fs.required && hasDynHidden) || (hasDynReq && hasDynHidden)) {
        fs.conflict = true;
        fs.conflictDetail = 'Contradiction: field is both required and hidden at runtime.';
      } else if (hasDynReq && hasDynDisabled) {
        fs.conflict = true;
        fs.conflictDetail = 'Contradiction: field is dynamically required while disabled.';
      } else if (valueOps.length > 1) {
        fs.conflict = true;
        fs.conflictDetail = `Contradiction: multiple active rules assign conflicting values (${valueOps.join(' vs ')}).`;
      }
    }

    const changed = JSON.stringify(nextEffectiveValues) !== JSON.stringify(effectiveValues);
    effectiveValues = nextEffectiveValues;
    if (!changed) break;
  }

  return { nodeStates, fieldStates, effectiveValues, activeEffectCount };
}

/** Evaluates all rule blocks, nested groups, FormArray wildcard rows (`items[*].field`), and effective field states. */
export function evaluateValidationRules(doc: ValidationRuleDocument): ValidationEvalResult {
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const incomingByTarget = new Map<string, string[]>();
  for (const n of doc.nodes) incomingByTarget.set(n.id, []);
  for (const e of doc.edges) {
    if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) {
      incomingByTarget.get(e.toNodeId)!.push(e.fromNodeId);
    }
  }

  const topo = topologicalSortDag(doc.nodes, doc.edges);
  const cycleSet = new Set(topo.cycleNodes);

  const rootRes = evaluateSingleValueMap(doc, doc.testValues, nodeById, fieldById, incomingByTarget, cycleSet);

  const arrayWildcards = doc.fields
    .map(f => ({ field: f, parsed: parseArrayFieldPath(f.id) }))
    .filter((entry): entry is { field: RuleFieldDef; parsed: { arrayKey: string; itemPath: string } } => Boolean(entry.parsed));

  if (arrayWildcards.length === 0) {
    return rootRes;
  }

  const arrayKeys = Array.from(new Set(arrayWildcards.map(w => w.parsed.arrayKey)));
  const arrayRowStates: Record<string, Array<Record<string, FieldEffectiveState>>> = {};

  for (const arrayKey of arrayKeys) {
    const rawArr = readRuleFieldValue(doc.testValues, arrayKey);
    if (!Array.isArray(rawArr)) continue;
    const keyFields = arrayWildcards.filter(w => w.parsed.arrayKey === arrayKey);
    const rowResults: Array<Record<string, FieldEffectiveState>> = [];

    for (const item of rawArr) {
      const rowObj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const scopedValues: Record<string, unknown> = { ...doc.testValues };
      for (const kf of keyFields) {
        scopedValues[kf.field.id] = readRuleFieldValue(rowObj, kf.parsed.itemPath);
      }
      const rowEval = evaluateSingleValueMap(doc, scopedValues, nodeById, fieldById, incomingByTarget, cycleSet);
      const rowFieldMap: Record<string, FieldEffectiveState> = {};
      for (const kf of keyFields) {
        if (rowEval.fieldStates[kf.field.id]) {
          rowFieldMap[kf.field.id] = rowEval.fieldStates[kf.field.id];
        }
      }
      rowResults.push(rowFieldMap);
    }
    arrayRowStates[arrayKey] = rowResults;
  }

  return Object.keys(arrayRowStates).length > 0 ? { ...rootRes, arrayRowStates } : rootRes;
}

/** Collects driving condition nodes/fields upstream of any node id cleanly (cycle-safe). */
function collectUpstreamConditions(
  nodeId: string,
  nodeById: Map<string, ValidationBlockNode>,
  incomingByTarget: Map<string, string[]>,
  visited = new Set<string>()
): ValidationBlockNode[] {
  if (visited.has(nodeId)) return [];
  visited.add(nodeId);
  const node = nodeById.get(nodeId);
  if (!node) return [];
  if (node.kind === 'condition') return [node];
  const out: ValidationBlockNode[] = [];
  for (const pid of incomingByTarget.get(nodeId) ?? []) {
    out.push(...collectUpstreamConditions(pid, nodeById, incomingByTarget, visited));
  }
  return out;
}

/** Translates any node's upstream boolean tree into a readable plain-English phrase. */
export function buildPlainEnglishExpression(
  nodeId: string,
  doc: ValidationRuleDocument,
  visited = new Set<string>()
): string {
  if (visited.has(nodeId)) return '[Cycle]';
  const nextVisited = new Set(visited);
  nextVisited.add(nodeId);

  const node = doc.nodes.find(n => n.id === nodeId);
  if (!node) return '?';
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));

  if (node.kind === 'condition' && node.condition) {
    const f = fieldById.get(node.condition.fieldId);
    const label = f?.label ?? node.condition.fieldId;
    const op = node.condition.operator;
    const compareTargetField =
      node.condition.compareMode === 'field' && node.condition.compareFieldId
        ? fieldById.get(node.condition.compareFieldId)
        : undefined;
    const val = compareTargetField ? compareTargetField.label : node.condition.value;
    const valDisplay = compareTargetField ? compareTargetField.label : `"${val}"`;
    switch (op) {
      case 'isEmpty':
        return `${label} is empty`;
      case 'isNotEmpty':
        return `${label} is provided`;
      case 'isTrue':
        return `${label} is checked`;
      case 'isFalse':
        return `${label} is unchecked`;
      case 'equals':
        return `${label} is ${valDisplay}`;
      case 'notEquals':
        return `${label} is not ${valDisplay}`;
      case 'in':
        return `${label} is one of [${val}]`;
      case 'notIn':
        return `${label} is none of [${val}]`;
      case 'contains':
        return `${label} contains ${valDisplay}`;
      case 'gt':
        return `${label} > ${val}`;
      case 'gte':
        return `${label} ≥ ${val}`;
      case 'lt':
        return `${label} < ${val}`;
      case 'lte':
        return `${label} ≤ ${val}`;
      case 'matchesRegex':
        return `${label} matches /${val}/`;
    }
  }

  const parentIds = doc.edges.filter(e => e.toNodeId === nodeId).map(e => e.fromNodeId);
  if (parentIds.length === 0) {
    if (node.kind === 'group') return '(Empty Group)';
    if (node.kind === 'effect') return '(Unwired Effect)';
    return '(Unwired Target)';
  }

  const parts = parentIds.map(pid => buildPlainEnglishExpression(pid, doc, nextVisited));
  if (node.kind === 'group' && node.group) {
    const joined = parts.length === 1 ? parts[0] : `(${parts.join(` ${node.group.combinator} `)})`;
    return node.group.negate ? `NOT ${joined}` : joined;
  }

  return parts.length === 1 ? parts[0] : parts.join(' OR ');
}

function effectVerb(effect: EffectConfig): string {
  if (effect.effectType === 'required') return 'make required';
  if (effect.effectType === 'disabled') return 'disable';
  if (effect.effectType === 'hidden') return 'hide';
  if (effect.effectType === 'clearValue') return 'clear value of';
  if (effect.effectType === 'min') return `enforce min ${effect.setValue ?? '0'} on`;
  if (effect.effectType === 'max') return `enforce max ${effect.setValue ?? '0'} on`;
  if (effect.effectType === 'pattern') return `enforce regex /${effect.setValue ?? ''}/ on`;
  if (effect.effectType === 'customError') return `fail validation ("${effect.message || effect.setValue || 'Invalid'}") on`;
  return `set value to "${effect.setValue ?? ''}" on`;
}

/** Generates human-readable plain-English summaries for every complete Effect → Target rule link. */
export function buildPlainEnglishRuleList(
  doc: ValidationRuleDocument,
  evalResult?: ValidationEvalResult
): PlainEnglishRuleSummary[] {
  const res = evalResult ?? evaluateValidationRules(doc);
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const incomingByTarget = new Map<string, string[]>();
  for (const n of doc.nodes) incomingByTarget.set(n.id, []);
  for (const e of doc.edges) {
    if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) {
      incomingByTarget.get(e.toNodeId)!.push(e.fromNodeId);
    }
  }

  const summaries: PlainEnglishRuleSummary[] = [];
  for (const edge of doc.edges) {
    const eff = nodeById.get(edge.fromNodeId);
    const tgt = nodeById.get(edge.toNodeId);
    if (!eff || eff.kind !== 'effect' || !eff.effect || !tgt || tgt.kind !== 'target' || !tgt.target) continue;

    const targetField = fieldById.get(tgt.target.fieldId);
    const targetLabel = targetField?.label ?? tgt.target.fieldId;
    const condText = buildPlainEnglishExpression(eff.id, doc);
    const condNodes = collectUpstreamConditions(eff.id, nodeById, incomingByTarget);
    const drivingFieldIds = Array.from(
      new Set(condNodes.map(c => c.condition?.fieldId).filter((id): id is string => Boolean(id)))
    );
    const effActive = Boolean(res.nodeStates[eff.id]?.active);
    const fState = res.fieldStates[tgt.target.fieldId];
    const msgSuffix = eff.effect.message?.trim() ? ` — "${eff.effect.message.trim()}"` : '';

    summaries.push({
      id: `${eff.id}__${tgt.id}`,
      effectNodeId: eff.id,
      targetNodeId: tgt.id,
      targetFieldId: tgt.target.fieldId,
      targetFieldLabel: targetLabel,
      effectType: eff.effect.effectType,
      conditionText: condText,
      sentence: `When ${condText}, ${effectVerb(eff.effect)} ${targetLabel}${msgSuffix}.`,
      active: effActive,
      drivingFieldIds,
      hasConflict: Boolean(fState?.conflict),
    });
  }

  return summaries;
}

/** Detects graph cycles, field-to-field causal cycles, self-dependencies, contradictory effects, and orphan nodes. */
export function detectRuleDiagnostics(
  doc: ValidationRuleDocument,
  evalResult?: ValidationEvalResult
): RuleDiagnostic[] {
  const res = evalResult ?? evaluateValidationRules(doc);
  const diagnostics: RuleDiagnostic[] = [];
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const incomingByTarget = new Map<string, string[]>();
  const outgoingBySource = new Map<string, string[]>();
  for (const n of doc.nodes) {
    incomingByTarget.set(n.id, []);
    outgoingBySource.set(n.id, []);
  }
  for (const e of doc.edges) {
    if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) {
      incomingByTarget.get(e.toNodeId)!.push(e.fromNodeId);
      outgoingBySource.get(e.fromNodeId)!.push(e.toNodeId);
    }
  }

  // 1. Direct graph cycles
  const topo = topologicalSortDag(doc.nodes, doc.edges);
  if (topo.hasCycle) {
    diagnostics.push({
      id: 'diag-graph-cycle',
      severity: 'error',
      kind: 'graph-cycle',
      title: `Graph cycle detected (${topo.cycleNodes.length} blocks)`,
      detail: `Blocks ${topo.cycleNodes.join(', ')} form a circular wire loop and cannot evaluate cleanly.`,
      nodeIds: topo.cycleNodes,
      fieldIds: [],
    });
  }

  // 2. Field-level causal dependency graph & self-reference check
  const fieldAdj = new Map<string, Set<string>>();
    const effectsPerTargetField = new Map<
      string,
      Array<{ effectType: RuleEffectKind; setValue?: string; effectNodeId: string; targetNodeId: string; active: boolean }>
    >();

    for (const e of doc.edges) {
      const eff = nodeById.get(e.fromNodeId);
      const tgt = nodeById.get(e.toNodeId);
      if (!eff || eff.kind !== 'effect' || !eff.effect || !tgt || tgt.kind !== 'target' || !tgt.target) continue;

      const targetFieldId = tgt.target.fieldId;
      const list = effectsPerTargetField.get(targetFieldId) ?? [];
      list.push({
        effectType: eff.effect.effectType,
        setValue: eff.effect.setValue,
        effectNodeId: eff.id,
        targetNodeId: tgt.id,
        active: Boolean(res.nodeStates[eff.id]?.active),
      });
      effectsPerTargetField.set(targetFieldId, list);

    const upstreamConds = collectUpstreamConditions(eff.id, nodeById, incomingByTarget);
    for (const condNode of upstreamConds) {
      const srcFieldId = condNode.condition?.fieldId;
      if (!srcFieldId) continue;

      if (srcFieldId === targetFieldId) {
        const label = fieldById.get(srcFieldId)?.label ?? srcFieldId;
        diagnostics.push({
          id: `diag-self-${condNode.id}-${tgt.id}`,
          severity: 'warning',
          kind: 'self-dependency',
          title: `Self-referential rule on ${label}`,
          detail: `A condition reading "${label}" drives an "${eff.effect.effectType}" effect on "${label}" itself.`,
          nodeIds: [condNode.id, eff.id, tgt.id],
          fieldIds: [srcFieldId],
        });
      } else {
        if (!fieldAdj.has(srcFieldId)) fieldAdj.set(srcFieldId, new Set());
        fieldAdj.get(srcFieldId)!.add(targetFieldId);
      }
    }
  }

  // Detect cycles across field dependency edges (e.g., Field A controls Field B while Field B controls Field A)
  const visited = new Set<string>();
  const onPath = new Set<string>();
  const pathList: string[] = [];
  const reportedFieldCycles = new Set<string>();

  const dfsField = (cur: string) => {
    visited.add(cur);
    onPath.add(cur);
    pathList.push(cur);
    for (const nxt of fieldAdj.get(cur) ?? []) {
      if (onPath.has(nxt)) {
        const cycleStart = pathList.indexOf(nxt);
        const cycleFields = [...pathList.slice(cycleStart), nxt];
        const key = [...cycleFields].slice(0, -1).sort().join('|');
        if (!reportedFieldCycles.has(key)) {
          reportedFieldCycles.add(key);
          const names = cycleFields.map(fid => fieldById.get(fid)?.label ?? fid);
          diagnostics.push({
            id: `diag-fcycle-${key}`,
            severity: 'error',
            kind: 'field-cycle',
            title: `Circular field dependency: ${names.join(' → ')}`,
            detail: `Fields form a mutually dependent loop (${names.join(' → ')}), causing ambiguous UI state.`,
            nodeIds: [],
            fieldIds: cycleFields.slice(0, -1),
          });
        }
      } else if (!visited.has(nxt)) {
        dfsField(nxt);
      }
    }
    pathList.pop();
    onPath.delete(cur);
  };

  for (const fid of fieldAdj.keys()) {
    if (!visited.has(fid)) dfsField(fid);
  }

  // 3. Static & runtime contradictory effects targeting the same field
  for (const [fid, effects] of effectsPerTargetField.entries()) {
    const label = fieldById.get(fid)?.label ?? fid;
    const reqRules = effects.filter(x => x.effectType === 'required');
    const hiddenRules = effects.filter(x => x.effectType === 'hidden');
    const disabledRules = effects.filter(x => x.effectType === 'disabled');

    if (reqRules.length > 0 && hiddenRules.length > 0) {
      const bothActive = reqRules.some(r => r.active) && hiddenRules.some(h => h.active);
      diagnostics.push({
        id: `diag-conflict-req-hidden-${fid}`,
        severity: bothActive ? 'error' : 'warning',
        kind: 'contradiction',
        title: bothActive ? `Active conflict on ${label}: Required + Hidden` : `Potential conflict on ${label}: Required vs Hidden`,
        detail: bothActive
          ? `"${label}" is simultaneously marked Required and Hidden under the current test values.`
          : `"${label}" has rules that can make it both Required and Hidden; verify conditions stay mutually exclusive.`,
        nodeIds: [...reqRules, ...hiddenRules].flatMap(x => [x.effectNodeId, x.targetNodeId]),
        fieldIds: [fid],
      });
    }

    if (reqRules.length > 0 && disabledRules.length > 0) {
      const bothActive = reqRules.some(r => r.active) && disabledRules.some(d => d.active);
      diagnostics.push({
        id: `diag-conflict-req-disabled-${fid}`,
        severity: bothActive ? 'error' : 'warning',
        kind: 'contradiction',
        title: bothActive ? `Active conflict on ${label}: Required + Disabled` : `Potential conflict on ${label}: Required vs Disabled`,
        detail: bothActive
          ? `"${label}" is simultaneously Required and Disabled under the current test values, blocking form submission.`
          : `"${label}" has both Required and Disabled effects targeting it.`,
        nodeIds: [...reqRules, ...disabledRules].flatMap(x => [x.effectNodeId, x.targetNodeId]),
        fieldIds: [fid],
      });
    }

    const activeValRules = effects.filter(x => x.active && (x.effectType === 'setValue' || x.effectType === 'clearValue'));
    const distinctActiveVals = new Set(activeValRules.map(x => (x.effectType === 'clearValue' ? '__clear__' : String(x.setValue ?? ''))));
    if (distinctActiveVals.size > 1) {
      diagnostics.push({
        id: `diag-conflict-value-${fid}`,
        severity: 'error',
        kind: 'contradiction',
        title: `Conflicting value assignment on ${label}`,
        detail: `Multiple active rules assign incompatible values to "${label}" under the current test values.`,
        nodeIds: activeValRules.flatMap(x => [x.effectNodeId, x.targetNodeId]),
        fieldIds: [fid],
      });
    }
  }

  // 4. Disconnected blocks
  for (const n of doc.nodes) {
    const ins = incomingByTarget.get(n.id)?.length ?? 0;
    const outs = outgoingBySource.get(n.id)?.length ?? 0;
    if (n.kind === 'condition' && outs === 0) {
      diagnostics.push({
        id: `diag-orphan-${n.id}`,
        severity: 'info',
        kind: 'unconnected',
        title: 'Unwired Condition block',
        detail: `Condition "${buildPlainEnglishExpression(n.id, doc)}" is not wired to any Group or Effect.`,
        nodeIds: [n.id],
        fieldIds: n.condition?.fieldId ? [n.condition.fieldId] : [],
      });
    } else if (n.kind === 'group' && (ins === 0 || outs === 0)) {
      diagnostics.push({
        id: `diag-orphan-${n.id}`,
        severity: 'info',
        kind: 'unconnected',
        title: 'Incomplete Logic Group',
        detail: `Logic Group (${n.group?.combinator ?? 'AND'}) needs both incoming Conditions and an outgoing Effect/Group wire.`,
        nodeIds: [n.id],
        fieldIds: [],
      });
    } else if (n.kind === 'effect' && (ins === 0 || outs === 0)) {
      diagnostics.push({
        id: `diag-orphan-${n.id}`,
        severity: 'info',
        kind: 'unconnected',
        title: 'Incomplete Effect block',
        detail: `Effect (${n.effect?.effectType ?? 'required'}) needs an incoming Condition/Group and an outgoing Target field wire.`,
        nodeIds: [n.id],
        fieldIds: [],
      });
    } else if (n.kind === 'target' && ins === 0) {
      diagnostics.push({
        id: `diag-orphan-${n.id}`,
        severity: 'info',
        kind: 'unconnected',
        title: 'Unwired Target Field block',
        detail: `Target "${fieldById.get(n.target?.fieldId ?? '')?.label ?? n.target?.fieldId ?? ''}" has no incoming Effect wire.`,
        nodeIds: [n.id],
        fieldIds: n.target?.fieldId ? [n.target.fieldId] : [],
      });
    }
  }

  return diagnostics;
}

/** Builds structured rows for the tabular view of the Validation Rule graph. */
export function buildRuleTableRows(
  doc: ValidationRuleDocument,
  evalResult: ValidationEvalResult,
  diagnostics: readonly RuleDiagnostic[]
): RuleTableRow[] {
  const summaries = buildPlainEnglishRuleList(doc, evalResult);
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));

  return summaries.map(s => {
    const effNode = nodeById.get(s.effectNodeId);
    const matchingDiags = diagnostics.filter(
      d =>
        d.severity !== 'info' &&
        (d.nodeIds.includes(s.effectNodeId) ||
          d.nodeIds.includes(s.targetNodeId) ||
          d.fieldIds.includes(s.targetFieldId))
    );
    const incomingConds = doc.edges
      .filter(e => e.toNodeId === s.effectNodeId)
      .map(e => nodeById.get(e.fromNodeId))
      .filter((n): n is ValidationBlockNode => !!n);
    const singleCond = incomingConds.length === 1 && incomingConds[0].kind === 'condition' ? incomingConds[0] : undefined;
    return {
      id: s.id,
      effectNodeId: s.effectNodeId,
      targetNodeId: s.targetNodeId,
      conditionText: s.conditionText,
      drivingFields: s.drivingFieldIds.map(fid => fieldById.get(fid)?.label ?? fid),
      effectType: s.effectType,
      effectValue: effNode?.effect?.setValue ?? '',
      targetFieldId: s.targetFieldId,
      targetFieldLabel: s.targetFieldLabel,
      message: effNode?.effect?.message ?? '',
      active: s.active,
      warningCount: matchingDiags.length,
      warningText: matchingDiags.map(d => d.title).join('; '),
      isSingleCondition: Boolean(singleCond),
      primaryConditionNodeId: singleCond?.id,
      primaryFieldId: singleCond?.condition?.fieldId,
      primaryOperator: singleCond?.condition?.operator,
      primaryValue: singleCond?.condition?.value ?? '',
      primaryCompareMode: singleCond?.condition?.compareMode ?? 'constant',
      primaryCompareFieldId: singleCond?.condition?.compareFieldId ?? '',
      enabled: effNode?.effect?.enabled !== false,
      priority: effNode?.effect?.priority ?? 100,
    };
  });
}

function getKindBaseLayer(node: ValidationBlockNode): number | undefined {
  if (node.kind === 'condition') return 0;
  return undefined;
}

/** Runs layered left-to-right auto-layout respecting Condition → Group → Effect → Target flow. */
export function autoLayoutValidationGraph(doc: ValidationRuleDocument): ValidationRuleDocument {
  const layouted = computeDagAutoLayout(doc.nodes, doc.edges, {
    colGap: 248,
    rowGap: 138,
    startX: 20,
    startY: 20,
    fixedLayerFn: getKindBaseLayer,
  });

  // Ensure effects align after any groups and targets align at the right edge
  let maxGroupLayer = 1;
  for (const n of layouted) {
    if (n.kind === 'group') {
      const col = Math.round((n.x - 20) / 248);
      if (col > maxGroupLayer) maxGroupLayer = col;
    }
  }
  const hasGroup = layouted.some(n => n.kind === 'group');
  const effectX = 20 + (hasGroup ? maxGroupLayer + 1 : 1) * 248;
  const targetX = effectX + 248;

  const adjusted = layouted.map(n => {
    if (n.kind === 'effect' && n.x < effectX) return { ...n, x: effectX };
    if (n.kind === 'target' && n.x < targetX) return { ...n, x: targetX };
    return n;
  });

  // De-overlap nodes sharing the same X column
  const byCol = new Map<number, ValidationBlockNode[]>();
  for (const n of adjusted) {
    const colKey = Math.round(n.x / 20) * 20;
    const list = byCol.get(colKey) ?? [];
    list.push(n);
    byCol.set(colKey, list);
  }

  const finalMap = new Map<string, ValidationBlockNode>();
  for (const list of byCol.values()) {
    list.sort((a, b) => a.y - b.y);
    list.forEach((n, idx) => {
      finalMap.set(n.id, { ...n, y: Math.max(n.y, 20 + idx * 138) });
    });
  }

  return {
    ...doc,
    nodes: adjusted.map(n => finalMap.get(n.id) ?? n),
  };
}

export function serializeValidationDoc(doc: ValidationRuleDocument): string {
  return JSON.stringify(doc, null, 2);
}

/** Parses and normalizes an imported Validation Rules JSON document. */
export function parseValidationDoc(rawJson: string): ValidationRuleDocument {
  const parsed = JSON.parse(rawJson) as Partial<ValidationRuleDocument>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Rules JSON must be an object.');
  }
  if (!Array.isArray(parsed.fields) || parsed.fields.length === 0) {
    throw new Error('Rules JSON must include a non-empty "fields" array.');
  }
  if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
    throw new Error('Rules JSON must include "nodes" and "edges" arrays.');
  }

  const fields: RuleFieldDef[] = parsed.fields.map((f, idx) => ({
    id: String(f.id || f.name || `field_${idx}`),
    name: String(f.name || f.id || `field_${idx}`),
    label: String(f.label || formatFieldLabel(String(f.name || f.id || `field_${idx}`))),
    type: (f.type as RuleFieldType) || 'string',
    format: f.format,
    required: Boolean(f.required),
    enumValues: Array.isArray(f.enumValues) ? f.enumValues.map(String) : undefined,
    defaultValue: f.defaultValue,
    description: f.description,
  }));

  const fallbackFieldId = fields[0].id;
  const nodes: ValidationBlockNode[] = parsed.nodes.map((n, idx) => ({
    id: String(n.id || `node_${idx}`),
    kind: n.kind || 'condition',
    x: typeof n.x === 'number' && Number.isFinite(n.x) ? n.x : 40 + (idx % 4) * 260,
    y: typeof n.y === 'number' && Number.isFinite(n.y) ? n.y : 40 + Math.floor(idx / 4) * 140,
    condition:
      n.kind === 'condition'
        ? {
            fieldId: n.condition?.fieldId || fallbackFieldId,
            operator: n.condition?.operator || 'equals',
            value: String(n.condition?.value ?? ''),
            ...(n.condition?.compareMode ? { compareMode: n.condition.compareMode } : {}),
            ...(n.condition?.compareFieldId ? { compareFieldId: n.condition.compareFieldId } : {}),
          }
        : n.condition,
    group:
      n.kind === 'group'
        ? {
            combinator: n.group?.combinator === 'OR' ? 'OR' : 'AND',
            negate: Boolean(n.group?.negate),
            label: n.group?.label,
          }
        : n.group,
    effect:
      n.kind === 'effect'
        ? {
            effectType: n.effect?.effectType || 'required',
            setValue: n.effect?.setValue !== undefined ? String(n.effect.setValue) : undefined,
            message: n.effect?.message,
            ...(n.effect?.enabled !== undefined ? { enabled: n.effect.enabled !== false } : {}),
            ...(typeof n.effect?.priority === 'number' ? { priority: n.effect.priority } : {}),
            ...(n.effect?.onlyIfEmpty !== undefined ? { onlyIfEmpty: Boolean(n.effect.onlyIfEmpty) } : {}),
            ...(n.effect?.resetOnFalse !== undefined ? { resetOnFalse: Boolean(n.effect.resetOnFalse) } : {}),
          }
        : n.effect,
    target:
      n.kind === 'target'
        ? {
            fieldId: n.target?.fieldId || fallbackFieldId,
          }
        : n.target,
  }));

  const edges: ValidationEdge[] = parsed.edges
    .filter(e => e && typeof e.fromNodeId === 'string' && typeof e.toNodeId === 'string')
    .map((e, idx) => ({
      id: String(e.id || `edge_${idx}`),
      fromNodeId: e.fromNodeId,
      toNodeId: e.toNodeId,
    }));

  const testValues = {
    ...buildDefaultTestValues(fields),
    ...(parsed.testValues && typeof parsed.testValues === 'object' ? parsed.testValues : {}),
  };

  const scenarios: SavedTestScenario[] | undefined = Array.isArray(parsed.scenarios)
    ? parsed.scenarios
        .filter(sc => sc && typeof sc === 'object')
        .map((sc, idx) => ({
          id: String(sc.id || `sc_${idx + 1}`),
          name: String(sc.name || `Scenario ${idx + 1}`),
          values: sc.values && typeof sc.values === 'object' ? { ...sc.values } : {},
        }))
    : undefined;

  return {
    version: 1,
    name: String(parsed.name || 'Imported Validation Rules'),
    fields,
    nodes,
    edges,
    testValues,
    ...(scenarios?.length ? { scenarios } : {}),
  };
}

export const BUILTIN_VALIDATION_PRESETS: ValidationPreset[] = [
  {
    id: 'enterprise-checkout',
    name: 'Enterprise Checkout & Tax',
    description: 'Nested (OR + AND) rules across accountType, country & orderTotal driving required, hidden & disabled fields',
    doc: {
      version: 1,
      name: 'Enterprise Checkout Rules',
      fields: [
        { id: 'accountType', name: 'accountType', label: 'Account Type', type: 'enum', enumValues: ['personal', 'business', 'enterprise'], defaultValue: 'enterprise', required: true },
        { id: 'billingCountry', name: 'billingCountry', label: 'Billing Country', type: 'enum', enumValues: ['US', 'DE', 'FR', 'UK', 'IN'], defaultValue: 'DE', required: true },
        { id: 'orderTotal', name: 'orderTotal', label: 'Order Total', type: 'number', defaultValue: 2500 },
        { id: 'taxExempt', name: 'taxExempt', label: 'Tax Exempt', type: 'boolean', defaultValue: false },
        { id: 'vatNumber', name: 'vatNumber', label: 'VAT / Tax ID', type: 'string', defaultValue: '' },
        { id: 'poNumber', name: 'poNumber', label: 'Purchase Order #', type: 'string', defaultValue: '' },
        { id: 'promoCode', name: 'promoCode', label: 'Promo Code', type: 'string', defaultValue: '' },
      ],
      nodes: [
        { id: 'c1', kind: 'condition', x: 20, y: 20, condition: { fieldId: 'accountType', operator: 'in', value: 'business, enterprise' } },
        { id: 'c2', kind: 'condition', x: 20, y: 158, condition: { fieldId: 'billingCountry', operator: 'in', value: 'DE, FR, UK' } },
        { id: 'c3', kind: 'condition', x: 20, y: 296, condition: { fieldId: 'orderTotal', operator: 'gte', value: '1000' } },
        { id: 'c4', kind: 'condition', x: 20, y: 434, condition: { fieldId: 'taxExempt', operator: 'isTrue', value: '' } },
        { id: 'c5', kind: 'condition', x: 20, y: 572, condition: { fieldId: 'accountType', operator: 'equals', value: 'enterprise' } },
        { id: 'g_or', kind: 'group', x: 268, y: 220, group: { combinator: 'OR', label: 'EU or High Value' } },
        { id: 'g_and', kind: 'group', x: 516, y: 110, group: { combinator: 'AND', label: 'VAT Mandate' } },
        { id: 'e_req_vat', kind: 'effect', x: 764, y: 110, effect: { effectType: 'required', message: 'VAT ID required for EU or ≥ $1,000 B2B orders' } },
        { id: 'e_dis_po', kind: 'effect', x: 516, y: 434, effect: { effectType: 'disabled', message: 'Purchase Order # locked when Tax Exempt is checked' } },
        { id: 'e_hide_promo', kind: 'effect', x: 516, y: 572, effect: { effectType: 'hidden', message: 'Enterprise contracts use negotiated pricing instead of promos' } },
        { id: 't_vat', kind: 'target', x: 1012, y: 110, target: { fieldId: 'vatNumber' } },
        { id: 't_po', kind: 'target', x: 764, y: 434, target: { fieldId: 'poNumber' } },
        { id: 't_promo', kind: 'target', x: 764, y: 572, target: { fieldId: 'promoCode' } },
      ],
      edges: [
        { id: 'e1', fromNodeId: 'c2', toNodeId: 'g_or' },
        { id: 'e2', fromNodeId: 'c3', toNodeId: 'g_or' },
        { id: 'e3', fromNodeId: 'c1', toNodeId: 'g_and' },
        { id: 'e4', fromNodeId: 'g_or', toNodeId: 'g_and' },
        { id: 'e5', fromNodeId: 'g_and', toNodeId: 'e_req_vat' },
        { id: 'e6', fromNodeId: 'e_req_vat', toNodeId: 't_vat' },
        { id: 'e7', fromNodeId: 'c4', toNodeId: 'e_dis_po' },
        { id: 'e8', fromNodeId: 'e_dis_po', toNodeId: 't_po' },
        { id: 'e9', fromNodeId: 'c5', toNodeId: 'e_hide_promo' },
        { id: 'e10', fromNodeId: 'e_hide_promo', toNodeId: 't_promo' },
      ],
      testValues: {
        accountType: 'enterprise',
        billingCountry: 'DE',
        orderTotal: 2500,
        taxExempt: false,
        vatNumber: '',
        poNumber: '',
        promoCode: '',
      },
    },
  },
  {
    id: 'account-tax-exempt',
    name: 'Account Current / Saving & Tax Exempt',
    description: 'billingCountry required when accountType = current; auto-set taxExempt = true when accountType = saving and orderTotal has value',
    doc: {
      version: 1,
      name: 'Account Type Tax Rules',
      fields: [
        { id: 'accountType', name: 'accountType', label: 'Account Type', type: 'enum', enumValues: ['current', 'saving', 'business'], defaultValue: 'saving', required: true },
        { id: 'billingCountry', name: 'billingCountry', label: 'Billing Country', type: 'string', defaultValue: '' },
        { id: 'orderTotal', name: 'orderTotal', label: 'Order Total', type: 'number', defaultValue: 500 },
        { id: 'taxExempt', name: 'taxExempt', label: 'Tax Exempt', type: 'boolean', defaultValue: false },
      ],
      nodes: [
        { id: 'ac_c1', kind: 'condition', x: 20, y: 20, condition: { fieldId: 'accountType', operator: 'equals', value: 'current' } },
        { id: 'ac_e1', kind: 'effect', x: 516, y: 20, effect: { effectType: 'required', message: 'Billing country is required for Current accounts' } },
        { id: 'ac_t1', kind: 'target', x: 764, y: 20, target: { fieldId: 'billingCountry' } },
        { id: 'ac_c2', kind: 'condition', x: 20, y: 170, condition: { fieldId: 'orderTotal', operator: 'isNotEmpty', value: '' } },
        { id: 'ac_c3', kind: 'condition', x: 20, y: 310, condition: { fieldId: 'accountType', operator: 'equals', value: 'saving' } },
        { id: 'ac_g1', kind: 'group', x: 268, y: 235, group: { combinator: 'AND', label: 'Saving + Order Total' } },
        { id: 'ac_e2', kind: 'effect', x: 516, y: 235, effect: { effectType: 'setValue', setValue: 'true', message: 'Saving accounts with an order total are automatically marked tax exempt' } },
        { id: 'ac_t2', kind: 'target', x: 764, y: 235, target: { fieldId: 'taxExempt' } },
      ],
      edges: [
        { id: 'ae1', fromNodeId: 'ac_c1', toNodeId: 'ac_e1' },
        { id: 'ae2', fromNodeId: 'ac_e1', toNodeId: 'ac_t1' },
        { id: 'ae3', fromNodeId: 'ac_c2', toNodeId: 'ac_g1' },
        { id: 'ae4', fromNodeId: 'ac_c3', toNodeId: 'ac_g1' },
        { id: 'ae5', fromNodeId: 'ac_g1', toNodeId: 'ac_e2' },
        { id: 'ae6', fromNodeId: 'ac_e2', toNodeId: 'ac_t2' },
      ],
      testValues: {
        accountType: 'saving',
        billingCountry: '',
        orderTotal: 500,
        taxExempt: false,
      },
    },
  },
  {
    id: 'conflict-cycle-demo',
    name: 'Conflict & Cycle Audit Demo',
    description: 'Pre-wired contradiction (Required + Hidden) and A → B → A field cycle to preview diagnostics',
    doc: {
      version: 1,
      name: 'Conflict & Cycle Demo',
      fields: [
        { id: 'employmentType', name: 'employmentType', label: 'Employment Type', type: 'enum', enumValues: ['full_time', 'contractor', 'intern'], defaultValue: 'contractor' },
        { id: 'requiresSecurityReview', name: 'requiresSecurityReview', label: 'Security Review', type: 'boolean', defaultValue: true },
        { id: 'agencyName', name: 'agencyName', label: 'Agency Name', type: 'string', defaultValue: '' },
      ],
      nodes: [
        { id: 'c1', kind: 'condition', x: 28, y: 28, condition: { fieldId: 'employmentType', operator: 'equals', value: 'contractor' } },
        { id: 'c2', kind: 'condition', x: 28, y: 174, condition: { fieldId: 'requiresSecurityReview', operator: 'isTrue', value: '' } },
        { id: 'c3', kind: 'condition', x: 28, y: 320, condition: { fieldId: 'agencyName', operator: 'isEmpty', value: '' } },
        { id: 'g1', kind: 'group', x: 304, y: 96, group: { combinator: 'AND', label: 'Contractor + Review' } },
        { id: 'e1', kind: 'effect', x: 580, y: 28, effect: { effectType: 'required', message: 'Contractors must supply Agency Name' } },
        { id: 'e2', kind: 'effect', x: 580, y: 174, effect: { effectType: 'hidden', message: 'Hide Agency Name during security review (contradicts Required!)' } },
        { id: 'e3', kind: 'effect', x: 580, y: 320, effect: { effectType: 'disabled', message: 'Creates cycle Agency Name → Security Review → Agency Name' } },
        { id: 't1', kind: 'target', x: 856, y: 96, target: { fieldId: 'agencyName' } },
        { id: 't2', kind: 'target', x: 856, y: 320, target: { fieldId: 'requiresSecurityReview' } },
      ],
      edges: [
        { id: 'ed1', fromNodeId: 'c1', toNodeId: 'g1' },
        { id: 'ed2', fromNodeId: 'c2', toNodeId: 'g1' },
        { id: 'ed3', fromNodeId: 'c1', toNodeId: 'e1' },
        { id: 'ed4', fromNodeId: 'g1', toNodeId: 'e2' },
        { id: 'ed5', fromNodeId: 'e1', toNodeId: 't1' },
        { id: 'ed6', fromNodeId: 'e2', toNodeId: 't1' },
        { id: 'ed7', fromNodeId: 'c3', toNodeId: 'e3' },
        { id: 'ed8', fromNodeId: 'e3', toNodeId: 't2' },
      ],
      testValues: {
        employmentType: 'contractor',
        requiresSecurityReview: true,
        agencyName: '',
      },
    },
  },
  {
    id: 'order-line-items',
    name: 'Line Items, Cross-Field & Constraints',
    description: 'Showcases FormArray rows (items[*].qty → discountCode required), cross-field < check, min constraint, and saved test scenarios',
    doc: {
      version: 1,
      name: 'Order Line-Item Rules',
      fields: [
        { id: 'startTotal', name: 'startTotal', label: 'Min Order Total', type: 'number', defaultValue: 100 },
        { id: 'endTotal', name: 'endTotal', label: 'Submitted Total', type: 'number', defaultValue: 80 },
        { id: 'promoCode', name: 'promoCode', label: 'Promo Code', type: 'string', defaultValue: 'SAVE10' },
        { id: 'items[*].qty', name: 'items[*].qty', label: 'Line Qty', type: 'integer', defaultValue: 12 },
        { id: 'items[*].discountCode', name: 'items[*].discountCode', label: 'Row Discount Code', type: 'string', defaultValue: '' },
      ],
      nodes: [
        { id: 'li_c1', kind: 'condition', x: 20, y: 20, condition: { fieldId: 'endTotal', operator: 'lt', value: '', compareMode: 'field', compareFieldId: 'startTotal' } },
        { id: 'li_e1', kind: 'effect', x: 516, y: 20, effect: { effectType: 'customError', setValue: 'Below min', message: 'Submitted Total cannot be less than Min Order Total', enabled: true, priority: 50 } },
        { id: 'li_t1', kind: 'target', x: 764, y: 20, target: { fieldId: 'endTotal' } },
        { id: 'li_c2', kind: 'condition', x: 20, y: 170, condition: { fieldId: 'promoCode', operator: 'isNotEmpty', value: '' } },
        { id: 'li_e2', kind: 'effect', x: 516, y: 170, effect: { effectType: 'pattern', setValue: '^[A-Z0-9-]{4,}$', message: 'Promo code must be 4+ uppercase characters', enabled: true, priority: 100 } },
        { id: 'li_t2', kind: 'target', x: 764, y: 170, target: { fieldId: 'promoCode' } },
        { id: 'li_c3', kind: 'condition', x: 20, y: 320, condition: { fieldId: 'items[*].qty', operator: 'gte', value: '10' } },
        { id: 'li_e3', kind: 'effect', x: 516, y: 320, effect: { effectType: 'required', message: 'Bulk orders (qty ≥ 10) require a row discount code', enabled: true, priority: 100 } },
        { id: 'li_t3', kind: 'target', x: 764, y: 320, target: { fieldId: 'items[*].discountCode' } },
      ],
      edges: [
        { id: 'le1', fromNodeId: 'li_c1', toNodeId: 'li_e1' },
        { id: 'le2', fromNodeId: 'li_e1', toNodeId: 'li_t1' },
        { id: 'le3', fromNodeId: 'li_c2', toNodeId: 'li_e2' },
        { id: 'le4', fromNodeId: 'li_e2', toNodeId: 'li_t2' },
        { id: 'le5', fromNodeId: 'li_c3', toNodeId: 'li_e3' },
        { id: 'le6', fromNodeId: 'li_e3', toNodeId: 'li_t3' },
      ],
      testValues: {
        startTotal: 100,
        endTotal: 80,
        promoCode: 'SAVE10',
        'items[*].qty': 12,
        'items[*].discountCode': '',
        items: [
          { qty: 12, discountCode: '' },
          { qty: 2, discountCode: '' },
        ],
      },
      scenarios: [
        {
          id: 'sc_failing',
          name: 'Under Minimum Total',
          values: { startTotal: 100, endTotal: 80, promoCode: 'bad', 'items[*].qty': 12, 'items[*].discountCode': '' },
        },
        {
          id: 'sc_valid',
          name: 'Valid Order',
          values: { startTotal: 100, endTotal: 150, promoCode: 'SAVE10', 'items[*].qty': 4, 'items[*].discountCode': '' },
        },
      ],
    },
  },
];

export interface QuickConditionSpec {
  sourceFieldId: string;
  operator: RuleOperator;
  value: string;
  compareMode?: 'constant' | 'field';
  compareFieldId?: string;
}

export interface QuickRuleSpec {
  sourceFieldId: string;
  operator: RuleOperator;
  value: string;
  compareMode?: 'constant' | 'field';
  compareFieldId?: string;
  additionalConditions?: QuickConditionSpec[];
  combinator?: RuleGroupCombinator;
  effectType: RuleEffectKind;
  setValue?: string;
  targetFieldId: string;
  message?: string;
}

export interface ParsedQuickRuleResult {
  ok: boolean;
  spec?: QuickRuleSpec;
  error?: string;
}

function matchFieldInSentence(clause: string, fields: readonly RuleFieldDef[]): RuleFieldDef | undefined {
  const normClause = clause.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  let best: { field: RuleFieldDef; score: number } | null = null;
  for (const f of fields) {
    const candidates = [f.id, f.name, f.label]
      .map(s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim())
      .filter(Boolean);
    const camelSplit = f.id
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .trim();
    if (camelSplit) candidates.push(camelSplit);

    for (const c of candidates) {
      if (normClause.includes(c)) {
        const sc = c.length;
        if (!best || sc > best.score) best = { field: f, score: sc };
      }
    }
  }
  return best?.field;
}

function parseSingleConditionClause(
  condClause: string,
  fields: readonly RuleFieldDef[]
): { ok: true; cond: QuickConditionSpec } | { ok: false; error: string } {
  const sourceField = matchFieldInSentence(condClause, fields);
  if (!sourceField) {
    return { ok: false, error: `Could not match a driving field in "${condClause}".` };
  }

  let operator: RuleOperator = sourceField.type === 'boolean' ? 'isTrue' : 'equals';
  let value = '';

  if (/\bis\s+(?:not\s+empty|provided|present|filled)\b|\bhas\s+(?:a\s+)?value\b/i.test(condClause)) {
    operator = 'isNotEmpty';
  } else if (/\bis\s+(?:empty|blank|missing)\b/i.test(condClause)) {
    operator = 'isEmpty';
  } else if (/\bis\s+false\b/i.test(condClause)) {
    operator = 'isFalse';
  } else if (/\bis\s+true\b/i.test(condClause)) {
    operator = 'isTrue';
  } else {
    const cmpMatch = condClause.match(/(?:\bdoes\s+not\s+equal\b|\bis\s+not\b|!=|<>|\bequals?\b|\bis\b|>=|<=|>|<|\bcontains?\b|=)\s*['"]?(.+?)['"]?$/i);
    if (cmpMatch) {
      const opTok = cmpMatch[0].toLowerCase();
      value = cmpMatch[1].trim();
      if (opTok.startsWith('does not') || opTok.startsWith('is not') || opTok.startsWith('!=') || opTok.startsWith('<>')) {
        operator = 'notEquals';
      } else if (opTok.startsWith('>=')) operator = 'gte';
      else if (opTok.startsWith('<=')) operator = 'lte';
      else if (opTok.startsWith('>')) operator = 'gt';
      else if (opTok.startsWith('<')) operator = 'lt';
      else if (opTok.startsWith('contain')) operator = 'contains';
      else operator = 'equals';
    }
  }

  const rhsField = value ? matchFieldInSentence(value, fields) : undefined;
  const compareMode: 'constant' | 'field' = rhsField && rhsField.id !== sourceField.id ? 'field' : 'constant';
  const compareFieldId = compareMode === 'field' ? rhsField!.id : undefined;

  return {
    ok: true,
    cond: {
      sourceFieldId: sourceField.id,
      operator,
      value: compareMode === 'field' ? '' : value,
      compareMode,
      compareFieldId,
    },
  };
}

/** Parses simple or compound plain-English sentences (supporting `and`/`or`) into graph blocks. */
export function parseQuickRuleSentence(sentence: string, fields: readonly RuleFieldDef[]): ParsedQuickRuleResult {
  const raw = sentence.trim();
  if (!raw) return { ok: false, error: 'Type a rule sentence first.' };
  if (fields.length === 0) return { ok: false, error: 'Add at least one schema field first.' };

  let condClause = raw;
  let actionClause = raw;

  const whenPrefix = raw.match(/^(?:when|if)\s+(.+?)(?:\s+then\s+|,\s*)(.+)$/i);
  const whenMiddle = raw.match(/^(.+?)\s+(?:when|if)\s+(.+)$/i);
  if (whenPrefix) {
    condClause = whenPrefix[1];
    actionClause = whenPrefix[2];
  } else if (whenMiddle) {
    actionClause = whenMiddle[1];
    condClause = whenMiddle[2];
  } else {
    return {
      ok: false,
      error: 'Include "when" or "if" — e.g. "billingCountry is required when accountType is current".',
    };
  }

  const hasOr = /\s+or\s+/i.test(condClause);
  const combinator: RuleGroupCombinator = hasOr ? 'OR' : 'AND';
  const subClauses = condClause
    .split(hasOr ? /\s+or\s+/i : /\s+and\s+/i)
    .map(c => c.trim())
    .filter(Boolean);

  const parsedConds: QuickConditionSpec[] = [];
  for (const sub of subClauses) {
    const res = parseSingleConditionClause(sub, fields);
    if (!res.ok) return { ok: false, error: res.error };
    parsedConds.push(res.cond);
  }
  if (parsedConds.length === 0) {
    return { ok: false, error: `Could not parse condition in "${condClause}".` };
  }

  const primary = parsedConds[0];
  const targetField = matchFieldInSentence(actionClause, fields) ?? fields.find(f => f.id === primary.sourceFieldId);
  if (!targetField) {
    return { ok: false, error: `Could not match a target field in "${actionClause}".` };
  }

  let effectType: RuleEffectKind = 'required';
  let setValue: string | undefined;
  if (/\b(?:disabled?|read\s*-?\s*only|locked)\b/i.test(actionClause)) {
    effectType = 'disabled';
  } else if (/\b(?:hidden|hide)\b/i.test(actionClause)) {
    effectType = 'hidden';
  } else if (/\b(?:clear|reset|empty)\b/i.test(actionClause)) {
    effectType = 'clearValue';
  } else if (/\b(?:error|fail|reject|invalid)\b/i.test(actionClause)) {
    effectType = 'customError';
    setValue = actionClause.replace(/^.*?(?:error|fail|reject|invalid)\s*(?::|with)?\s*/i, '').trim() || 'Rule validation failed';
  } else if (/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(actionClause)) {
    effectType = 'min';
    setValue = actionClause.match(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1] ?? '0';
  } else if (/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(actionClause)) {
    effectType = 'max';
    setValue = actionClause.match(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1] ?? '0';
  } else if (/\brequired?\b/i.test(actionClause)) {
    effectType = 'required';
  } else {
    const valMatch = actionClause.match(/(?:\bhas\s+value(?:\s+as|\s+of)?|\bset\s+(?:value\s+)?(?:to|=)|\bdefaults?\s+to|=|\bis)\s*['"]?(.+?)['"]?$/i);
    if (valMatch) {
      effectType = 'setValue';
      setValue = valMatch[1].trim();
    }
  }

  return {
    ok: true,
    spec: {
      sourceFieldId: primary.sourceFieldId,
      operator: primary.operator,
      value: primary.value,
      compareMode: primary.compareMode,
      compareFieldId: primary.compareFieldId,
      ...(parsedConds.length > 1 ? { additionalConditions: parsedConds.slice(1), combinator } : {}),
      effectType,
      setValue,
      targetFieldId: targetField.id,
    },
  };
}

/** Atomically adds and wires Condition (or AND/OR Group of Conditions) -> Effect -> Target into a document. */
export function createQuickRuleTriplet(
  doc: ValidationRuleDocument,
  spec: QuickRuleSpec,
  nextId: () => string
): { doc: ValidationRuleDocument; ids: { conditionId: string; effectId: string; targetId: string; groupId?: string } } {
  const maxY = doc.nodes.reduce((m, n) => Math.max(m, n.y), -110);
  const baseY = doc.nodes.length === 0 ? 28 : maxY + 138;
  const allConds: QuickConditionSpec[] = [
    {
      sourceFieldId: spec.sourceFieldId,
      operator: spec.operator,
      value: spec.value,
      compareMode: spec.compareMode,
      compareFieldId: spec.compareFieldId,
    },
    ...(spec.additionalConditions ?? []),
  ];

  const addedNodes: ValidationBlockNode[] = [];
  const addedEdges: ValidationEdge[] = [];
  const condIds: string[] = [];

  allConds.forEach((c, idx) => {
    const cid = nextId();
    condIds.push(cid);
    addedNodes.push({
      id: cid,
      kind: 'condition',
      x: 20,
      y: baseY + idx * 138,
      condition: {
        fieldId: c.sourceFieldId,
        operator: c.operator,
        value: c.value,
        ...(c.compareMode === 'field' && c.compareFieldId
          ? { compareMode: 'field' as const, compareFieldId: c.compareFieldId }
          : {}),
      },
    });
  });

  const effectId = nextId();
  const targetId = nextId();
  const midY = baseY + Math.round(((allConds.length - 1) * 138) / 2);
  let groupId: string | undefined;

  if (allConds.length > 1) {
    groupId = nextId();
    const combinator = spec.combinator ?? 'AND';
    addedNodes.push({
      id: groupId,
      kind: 'group',
      x: 268,
      y: midY,
      group: { combinator, label: `${combinator} (${allConds.length} rules)` },
    });
    for (const cid of condIds) {
      addedEdges.push({ id: nextId(), fromNodeId: cid, toNodeId: groupId });
    }
    addedEdges.push({ id: nextId(), fromNodeId: groupId, toNodeId: effectId });
  } else {
    addedEdges.push({ id: nextId(), fromNodeId: condIds[0], toNodeId: effectId });
  }

  const needsVal = ['setValue', 'min', 'max', 'pattern', 'customError'].includes(spec.effectType);
  addedNodes.push({
    id: effectId,
    kind: 'effect',
    x: 516,
    y: midY,
    effect: {
      effectType: spec.effectType,
      ...(needsVal ? { setValue: spec.setValue ?? '' } : {}),
      message: spec.effectType === 'customError' ? (spec.message || spec.setValue || 'Rule failed') : (spec.message ?? ''),
      enabled: true,
      priority: 100,
    },
  });

  addedNodes.push({
    id: targetId,
    kind: 'target',
    x: 764,
    y: midY,
    target: {
      fieldId: spec.targetFieldId,
    },
  });

  addedEdges.push({ id: nextId(), fromNodeId: effectId, toNodeId: targetId });

  return {
    doc: {
      ...doc,
      nodes: [...doc.nodes, ...addedNodes],
      edges: [...doc.edges, ...addedEdges],
    },
    ids: { conditionId: condIds[0], effectId, targetId, ...(groupId ? { groupId } : {}) },
  };
}

/** Duplicates the connected upstream Condition/Group chain + Effect + outgoing Target(s). */
export function duplicateRuleChain(
  doc: ValidationRuleDocument,
  effectNodeId: string,
  nextId: () => string
): { doc: ValidationRuleDocument; clonedEffectId?: string } {
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  if (!nodeById.has(effectNodeId)) return { doc };

  const selectedIds = new Set<string>([effectNodeId]);
  const queue: string[] = [effectNodeId];
  while (queue.length > 0) {
    const curId = queue.shift()!;
    for (const edge of doc.edges) {
      if (edge.toNodeId === curId && !selectedIds.has(edge.fromNodeId)) {
        selectedIds.add(edge.fromNodeId);
        queue.push(edge.fromNodeId);
      }
    }
  }
  for (const edge of doc.edges) {
    if (edge.fromNodeId === effectNodeId) {
      selectedIds.add(edge.toNodeId);
    }
  }

  const idMap = new Map<string, string>();
  const clonedNodes: ValidationBlockNode[] = [];
  for (const id of selectedIds) {
    const orig = nodeById.get(id);
    if (!orig) continue;
    const copyId = nextId();
    idMap.set(id, copyId);
    clonedNodes.push({
      ...JSON.parse(JSON.stringify(orig)),
      id: copyId,
      y: orig.y + 138,
    });
  }

  const clonedEdges: ValidationEdge[] = [];
  for (const edge of doc.edges) {
    if (selectedIds.has(edge.fromNodeId) && selectedIds.has(edge.toNodeId)) {
      const f = idMap.get(edge.fromNodeId);
      const t = idMap.get(edge.toNodeId);
      if (f && t) clonedEdges.push({ id: nextId(), fromNodeId: f, toNodeId: t });
    }
  }

  return {
    doc: {
      ...doc,
      nodes: [...doc.nodes, ...clonedNodes],
      edges: [...doc.edges, ...clonedEdges],
    },
    clonedEffectId: idMap.get(effectNodeId),
  };
}

export type RuleVersionChangeSeverity = 'breaking' | 'non-breaking' | 'info';

export interface RuleVersionDiffItem {
  id: string;
  scope: 'field' | 'rule';
  changeType: 'added' | 'removed' | 'modified';
  severity: RuleVersionChangeSeverity;
  target: string;
  title: string;
  detail: string;
}

export interface RuleVersionDiffReport {
  baseName: string;
  targetName: string;
  breakingCount: number;
  nonBreakingCount: number;
  infoCount: number;
  items: RuleVersionDiffItem[];
}

interface NormalizedRuleSignature {
  key: string;
  targetFieldId: string;
  targetLabel: string;
  effectType: RuleEffectKind;
  setValue: string;
  conditionText: string;
  enabled: boolean;
  priority: number;
  message: string;
  sentence: string;
}

function collectRuleSignatures(doc: ValidationRuleDocument): Map<string, NormalizedRuleSignature> {
  const summaries = buildPlainEnglishRuleList(doc);
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const map = new Map<string, NormalizedRuleSignature>();
  for (const s of summaries) {
    const effNode = nodeById.get(s.effectNodeId);
    const key = `${s.effectNodeId}__${s.targetNodeId}`;
    map.set(key, {
      key,
      targetFieldId: s.targetFieldId,
      targetLabel: s.targetFieldLabel,
      effectType: s.effectType,
      setValue: effNode?.effect?.setValue ?? '',
      conditionText: s.conditionText,
      enabled: effNode?.effect?.enabled !== false,
      priority: effNode?.effect?.priority ?? 100,
      message: effNode?.effect?.message ?? '',
      sentence: s.sentence,
    });
  }
  return map;
}

/** Compares two ValidationRuleDocument versions and flags breaking vs non-breaking validation/schema changes. */
export function diffValidationRuleDocs(
  baseDoc: ValidationRuleDocument,
  targetDoc: ValidationRuleDocument
): RuleVersionDiffReport {
  const items: RuleVersionDiffItem[] = [];
  const baseFields = new Map(baseDoc.fields.map(f => [f.id, f]));
  const targetFields = new Map(targetDoc.fields.map(f => [f.id, f]));

  for (const [fid, tf] of targetFields) {
    const bf = baseFields.get(fid);
    if (!bf) {
      items.push({
        id: `fld-add-${fid}`,
        scope: 'field',
        changeType: 'added',
        severity: tf.required ? 'breaking' : 'non-breaking',
        target: fid,
        title: `Added field "${tf.label}"${tf.required ? ' (required)' : ''}`,
        detail: tf.required
          ? `New required field "${fid}" (${tf.type}) will reject older payloads that omit it.`
          : `New optional field "${fid}" (${tf.type}) added to schema.`,
      });
      continue;
    }

    if (bf.type !== tf.type) {
      items.push({
        id: `fld-type-${fid}`,
        scope: 'field',
        changeType: 'modified',
        severity: 'breaking',
        target: fid,
        title: `Changed type of "${tf.label}": ${bf.type} -> ${tf.type}`,
        detail: `Field "${fid}" type changed from ${bf.type} to ${tf.type}.`,
      });
    }
    if (!bf.required && tf.required) {
      items.push({
        id: `fld-req-on-${fid}`,
        scope: 'field',
        changeType: 'modified',
        severity: 'breaking',
        target: fid,
        title: `"${tf.label}" became baseline required`,
        detail: `Baseline required toggled from false to true on "${fid}".`,
      });
    } else if (bf.required && !tf.required) {
      items.push({
        id: `fld-req-off-${fid}`,
        scope: 'field',
        changeType: 'modified',
        severity: 'non-breaking',
        target: fid,
        title: `"${tf.label}" became optional`,
        detail: `Baseline required relaxed from true to false on "${fid}".`,
      });
    }
  }

  for (const [fid, bf] of baseFields) {
    if (!targetFields.has(fid)) {
      items.push({
        id: `fld-rem-${fid}`,
        scope: 'field',
        changeType: 'removed',
        severity: 'breaking',
        target: fid,
        title: `Removed field "${bf.label}"`,
        detail: `Field "${fid}" existed in baseline schema and was removed.`,
      });
    }
  }

  const baseRules = collectRuleSignatures(baseDoc);
  const targetRules = collectRuleSignatures(targetDoc);
  const tighteningEffects = new Set<RuleEffectKind>(['required', 'min', 'max', 'pattern', 'customError']);

  for (const [rKey, tr] of targetRules) {
    const br = baseRules.get(rKey);
    if (!br) {
      const isBreaking = tr.enabled && tighteningEffects.has(tr.effectType);
      items.push({
        id: `rule-add-${rKey}`,
        scope: 'rule',
        changeType: 'added',
        severity: isBreaking ? 'breaking' : 'non-breaking',
        target: tr.targetFieldId,
        title: `Added ${tr.effectType} rule on "${tr.targetLabel}"`,
        detail: tr.sentence,
      });
      continue;
    }

    const diffs: string[] = [];
    let isBreaking = false;
    if (br.conditionText !== tr.conditionText) {
      diffs.push(`Condition: "${br.conditionText}" -> "${tr.conditionText}"`);
      isBreaking = true;
    }
    if (br.targetFieldId !== tr.targetFieldId) {
      diffs.push(`Target: ${br.targetFieldId} -> ${tr.targetFieldId}`);
      isBreaking = true;
    }
    if (br.effectType !== tr.effectType) {
      diffs.push(`Effect: ${br.effectType} -> ${tr.effectType}`);
      isBreaking = true;
    }
    if (br.setValue !== tr.setValue) {
      diffs.push(`Value/Constraint: "${br.setValue}" -> "${tr.setValue}"`);
      if (tr.effectType === 'min' && Number(tr.setValue) > Number(br.setValue)) isBreaking = true;
      else if (tr.effectType === 'max' && Number(tr.setValue) < Number(br.setValue)) isBreaking = true;
      else if (tr.effectType === 'pattern' || tr.effectType === 'customError') isBreaking = true;
    }
    if (br.enabled !== tr.enabled) {
      diffs.push(`Enabled: ${br.enabled} -> ${tr.enabled}`);
      if (tr.enabled && tighteningEffects.has(tr.effectType)) isBreaking = true;
    }
    if (br.priority !== tr.priority) {
      diffs.push(`Priority: ${br.priority} -> ${tr.priority}`);
    }
    if (br.message !== tr.message && tr.effectType === 'customError') {
      diffs.push(`Message: "${br.message}" -> "${tr.message}"`);
    }

    if (diffs.length > 0) {
      items.push({
        id: `rule-mod-${rKey}`,
        scope: 'rule',
        changeType: 'modified',
        severity: isBreaking ? 'breaking' : 'info',
        target: tr.targetFieldId,
        title: `Modified ${tr.effectType} rule on "${tr.targetLabel}"`,
        detail: diffs.join(' | '),
      });
    }
  }

  for (const [rKey, br] of baseRules) {
    if (!targetRules.has(rKey)) {
      items.push({
        id: `rule-rem-${rKey}`,
        scope: 'rule',
        changeType: 'removed',
        severity: br.enabled && tighteningEffects.has(br.effectType) ? 'non-breaking' : 'info',
        target: br.targetFieldId,
        title: `Removed ${br.effectType} rule from "${br.targetLabel}"`,
        detail: br.sentence,
      });
    }
  }

  return {
    baseName: baseDoc.name,
    targetName: targetDoc.name,
    breakingCount: items.filter(i => i.severity === 'breaking').length,
    nonBreakingCount: items.filter(i => i.severity === 'non-breaking').length,
    infoCount: items.filter(i => i.severity === 'info').length,
    items,
  };
}
