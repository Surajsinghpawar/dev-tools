import {
  computeDagAutoLayout,
  DagEdgeRef,
  DagNodePosition,
  topologicalSortDag,
  wouldDagEdgeCreateCycle,
} from '../shared/dag-canvas.util';
import { buildDefaultTestValues, defaultValueForField, formatFieldLabel } from './validation-rules-defaults.util';
import { RuleFieldDef, RuleFieldSourceKind, RuleFieldType } from './validation-rules-types';

export {
  buildDefaultTestValues,
  defaultValueForField,
  formatFieldLabel,
};
export { type RuleFieldDef, type RuleFieldSourceKind, type RuleFieldType } from './validation-rules-types';

export type RuleOperator =
  | 'equals'
  | 'notEquals'
  | 'in'
  | 'notIn'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'lengthGt'
  | 'lengthLt'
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
  {
    value: 'in',
    label: 'is one of (in)',
    needsValue: true,
    types: ['string', 'enum', 'number', 'integer', 'decimal', 'date', 'datetime', 'time', 'guid', 'array'],
  },
  {
    value: 'notIn',
    label: 'is not one of',
    needsValue: true,
    types: ['string', 'enum', 'number', 'integer', 'decimal', 'date', 'datetime', 'time', 'guid', 'array'],
  },
  { value: 'contains', label: 'contains', needsValue: true, types: ['string', 'enum', 'guid', 'array', 'object'] },
  { value: 'notContains', label: 'does not contain', needsValue: true, types: ['string', 'enum', 'guid', 'array', 'object'] },
  { value: 'startsWith', label: 'starts with', needsValue: true, types: ['string', 'enum', 'guid'] },
  { value: 'endsWith', label: 'ends with', needsValue: true, types: ['string', 'enum', 'guid'] },
  { value: 'gt', label: 'greater than (>)', needsValue: true, types: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'] },
  { value: 'gte', label: 'greater or equal (≥)', needsValue: true, types: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'] },
  { value: 'lt', label: 'less than (<)', needsValue: true, types: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'] },
  { value: 'lte', label: 'less or equal (≤)', needsValue: true, types: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'] },
  { value: 'between', label: 'between (min, max)', needsValue: true, types: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'] },
  { value: 'lengthGt', label: 'length greater than', needsValue: true, types: ['string', 'guid', 'array'] },
  { value: 'lengthLt', label: 'length less than', needsValue: true, types: ['string', 'guid', 'array'] },
  { value: 'isEmpty', label: 'is empty / blank', needsValue: false },
  { value: 'isNotEmpty', label: 'is provided / not empty', needsValue: false },
  { value: 'isTrue', label: 'is true', needsValue: false, types: ['boolean'] },
  { value: 'isFalse', label: 'is false', needsValue: false, types: ['boolean'] },
  { value: 'matchesRegex', label: 'matches regex', needsValue: true, types: ['string', 'guid'] },
];

export type RuleGroupCombinator = 'AND' | 'OR';
export type RuleEffectKind =
  | 'required'
  | 'optional'
  | 'disabled'
  | 'readonly'
  | 'hidden'
  | 'setValue'
  | 'clearValue'
  | 'customError'
  | 'warning'
  | 'min'
  | 'max'
  | 'minLength'
  | 'maxLength'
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
  elseEffectType?: RuleEffectKind;
  elseSetValue?: string;
  elseMessage?: string;
  tags?: string[];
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

export interface SavedValidationRuleVersion {
  id: string;
  name: string;
  createdAt: string;
  snapshot: Omit<ValidationRuleDocument, 'savedVersions'>;
}

export interface ValidationRuleDocument {
  version: 1;
  name: string;
  fields: RuleFieldDef[];
  nodes: ValidationBlockNode[];
  edges: ValidationEdge[];
  testValues: Record<string, unknown>;
  scenarios?: SavedTestScenario[];
  savedVersions?: SavedValidationRuleVersion[];
}

export interface NodeEvaluationState {
  nodeId: string;
  evaluated: boolean;
  active: boolean;
  reason: string;
  inCycle?: boolean;
}

export type ValidationErrorKind = 'required' | 'min' | 'max' | 'minLength' | 'maxLength' | 'pattern' | 'customError';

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
  fieldStates: Record<string, FieldEffectiveState>;
  assignedValues: Record<string, unknown>;
  arrayRowStates?: Record<string, Array<Record<string, FieldEffectiveState>>>;
}

export interface FieldEffectiveState {
  fieldId: string;
  baseRequired: boolean;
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
  validationErrors: string[];
  structuredErrors?: Array<{ kind: ValidationErrorKind; message: string }>;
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
  passLimitReached?: boolean;
  arrayRowStates?: Record<string, Array<Record<string, FieldEffectiveState>>>;
}

export interface RuleDiagnostic {
  id: string;
  severity: 'error' | 'warning' | 'info';
  kind:
    | 'graph-cycle'
    | 'field-cycle'
    | 'contradiction'
    | 'self-dependency'
    | 'unconnected'
    | 'invalid-operator'
    | 'invalid-regex'
    | 'pass-limit'
    | 'unmapped-field'
    | 'uncovered-rule';
  title: string;
  detail: string;
  suggestedFix?: string;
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
  elseEffectType?: RuleEffectKind;
  elseEffectValue?: string;
  elseMessage?: string;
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

/** Returns true when `op` is permitted for `fieldType` (or when `fieldType` is omitted). */
export function isOperatorCompatible(op: RuleOperator, fieldType?: RuleFieldType): boolean {
  if (!fieldType) return true;
  const def = RULE_OPERATORS.find(o => o.value === op);
  return !def?.types || def.types.includes(fieldType);
}

/** Returns the default condition operator tailored to a field's type. */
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

const MAX_EVAL_PASSES = 6;
const MAX_REGEX_LENGTH = 512;

/**
 * Checks whether a regex pattern compiles cleanly and avoids nested quantifiers / catastrophic backtracking.
 */
export function isSafeRegexPattern(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > MAX_REGEX_LENGTH) {
    return false;
  }
  // Scan parenthesized groups outside character classes to catch nested quantifiers like `(a+)+` or `(a|a)+`.
  let inCharClass = false;
  const groupHasQuantifier: boolean[] = [];
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '[' && !inCharClass) {
      inCharClass = true;
      continue;
    }
    if (ch === ']' && inCharClass) {
      inCharClass = false;
      continue;
    }
    if (inCharClass) continue;

    if (ch === '(') {
      groupHasQuantifier.push(false);
      continue;
    }
    if (ch === ')') {
      const innerHadQuant = groupHasQuantifier.pop() ?? false;
      const next = pattern[i + 1] ?? '';
      const hasOuterQuant = next === '+' || next === '*' || next === '{';
      if (hasOuterQuant) {
        if (innerHadQuant) return false;
        if (groupHasQuantifier.length > 0) {
          groupHasQuantifier[groupHasQuantifier.length - 1] = true;
        }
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

/** Parses numeric values including locale thousands/decimal conventions (e.g. `1,234.56`, `1.234,56`, `12,5`). */
export function parseLocaleNumber(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  let s = val.trim().replace(/[\s\u00A0\u202F']/g, '');
  if (!s) return null;

  const signMatch = /^[+-]/.exec(s);
  const sign = signMatch ? signMatch[0] : '';
  if (sign) s = s.slice(1);
  if (!s) return null;

  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot !== -1 && lastComma !== -1) {
    if (lastComma > lastDot) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    const commas = (s.match(/,/g) || []).length;
    if (commas > 1) {
      if (!/^\d{1,3}(,\d{3})+$/.test(s)) return null;
      s = s.replace(/,/g, '');
    } else if (/^[1-9]\d{0,2},\d{3}$/.test(s)) {
      s = s.replace(',', '');
    } else {
      s = s.replace(',', '.');
    }
  } else if (lastDot !== -1) {
    const dots = (s.match(/\./g) || []).length;
    if (dots > 1) {
      if (!/^\d{1,3}(\.\d{3})+$/.test(s)) return null;
      s = s.replace(/\./g, '');
    }
  }

  if (!/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return null;
  const n = Number(sign + s);
  return Number.isFinite(n) ? n : null;
}

/** Normalizes a `Date` object, `yyyy-MM-dd` string, or ISO string to UTC midnight year-month-day (ignoring time and timezone). */
export function parseDateYmdMs(val: unknown): number | null {
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    if (
      val.getUTCHours() === 0 &&
      val.getUTCMinutes() === 0 &&
      val.getUTCSeconds() === 0 &&
      val.getUTCMilliseconds() === 0 &&
      (val.getHours() !== 0 || val.getMinutes() !== 0)
    ) {
      return Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate());
    }
    return Date.UTC(val.getFullYear(), val.getMonth(), val.getDate());
  }
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(s);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.getTime();
}

/** Parses `Date` objects, `yyyy-MM-dd` strings, and ISO date-time strings to exact UTC epoch milliseconds. */
export function parseDateTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.getTime();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (dateOnly) return parseDateYmdMs(s);

  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T|\s)(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(s);
  if (!iso) return null;
  if (parseDateYmdMs(`${iso[1]}-${iso[2]}-${iso[3]}`) === null) return null;
  const hh = Number(iso[4]);
  const mm = Number(iso[5]);
  const ss = Number(iso[6] ?? '0');
  if (hh > 23 || mm > 59 || ss > 59) return null;
  const normalizedIso = s.includes(' ') ? s.replace(' ', 'T') : s;
  const parsed = Date.parse(normalizedIso);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Parses time-of-day strings (`HH:mm[:ss[.sss]]`), ISO datetime time parts, or `Date` instances to ms since midnight. */
export function parseTimeMs(val: unknown): number | null {
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    return ((val.getHours() * 60 + val.getMinutes()) * 60 + val.getSeconds()) * 1000 + val.getMilliseconds();
  }
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s) return null;
  const bare = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?$/.exec(s);
  const iso = /^(?:\d{4}-\d{2}-\d{2}(?:T|\s))(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(s);
  const m = bare ?? iso;
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  const ss = Number(m[3] ?? '0');
  const ms = Number((m[4] ?? '0').padEnd(3, '0'));
  if (hh > 23 || mm > 59 || ss > 59) return null;
  return ((hh * 60 + mm) * 60 + ss) * 1000 + ms;
}

export function parseBooleanConstant(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1 ? true : val === 0 ? false : null;
  if (typeof val !== 'string') return null;
  const t = val.trim().toLowerCase();
  if (t === 'true' || t === '1' || t === 'yes' || t === 'on') return true;
  if (t === 'false' || t === '0' || t === 'no' || t === 'off') return false;
  return null;
}

export function normalizeGuidValue(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const cleaned = val.trim().replace(/^[{(\s]+|[})\s]+$/g, '');
  if (!cleaned) return null;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  if (/^[0-9a-f]{32}$/i.test(cleaned)) {
    const h = cleaned.toLowerCase();
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  return null;
}

/** Normalizes array field values, treating `-1` / `'-1'` as the empty-selection sentinel. */
export function normalizeArrayItems(val: unknown): unknown[] {
  if (val === undefined || val === null || val === -1 || val === '-1') return [];
  if (Array.isArray(val)) return val.filter(v => v !== -1 && v !== '-1');
  if (typeof val === 'string') {
    const t = val.trim();
    if (!t) return [];
    if (t.startsWith('[') && t.endsWith(']')) {
      try {
        const parsed = JSON.parse(t);
        if (Array.isArray(parsed)) return parsed.filter(v => v !== -1 && v !== '-1');
      } catch {
        // Fallback to list parsing below
      }
    }
    return parseListConstant(t).filter(v => v !== '-1');
  }
  return [val];
}

/** Splits `in` / `notIn` list strings cleanly while honoring quoted tokens containing commas. */
export function parseListConstant(raw: string): string[] {
  const s = (raw ?? '').trim();
  if (!s) return [];
  if (s.startsWith('[') && s.endsWith(']')) {
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return parsed.map(x => String(x).trim()).filter(Boolean);
    } catch {
      // Fallback to delimiter split
    }
  }
  const items: string[] = [];
  let cur = '';
  let quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ((ch === '"' || ch === "'") && s[i - 1] !== '\\') {
      if (quote === ch) quote = null;
      else if (!quote) quote = ch;
      else cur += ch;
      continue;
    }
    if (!quote && (ch === ',' || ch === ';' || ch === '|')) {
      const t = cur.trim();
      if (t) items.push(t);
      cur = '';
      continue;
    }
    cur += ch;
  }
  const tail = cur.trim();
  if (tail) items.push(tail);
  return items;
}

export function isBlankValue(val: unknown, fieldType?: RuleFieldType): boolean {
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
  if (fieldType === 'array' || Array.isArray(val)) {
    return normalizeArrayItems(val).length === 0;
  }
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

function normalizeComparable(val: unknown, fieldType?: RuleFieldType): string {
  if (val === undefined || val === null) return '';
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? '' : val.toISOString();
  if (fieldType === 'array' || Array.isArray(val)) return normalizeArrayItems(val).map(v => String(v)).join(',');
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val).trim();
}

function toNumeric(val: unknown, fieldType?: RuleFieldType): number | null {
  if (fieldType === 'date') return parseDateYmdMs(val);
  if (fieldType === 'datetime') return parseDateTimeMs(val);
  if (fieldType === 'time') return parseTimeMs(val);
  return parseLocaleNumber(val);
}

/** Parses any scalar constant/field value according to `fieldType`; returns `{ ok: false }` if empty or invalid. */
function parseComparableForType(
  raw: unknown,
  field?: RuleFieldDef,
  isConstant = false
): { ok: boolean; empty: boolean; kind: 'number' | 'boolean' | 'guid' | 'enum' | 'string' | 'array' | 'object'; val: unknown } {
  const ft = field?.type;
  const empty = isBlankValue(raw, ft);
  if (empty) return { ok: false, empty: true, kind: 'string', val: null };

  if (ft === 'date') {
    const ms = parseDateYmdMs(raw);
    return ms !== null ? { ok: true, empty: false, kind: 'number', val: ms } : { ok: false, empty: false, kind: 'number', val: null };
  }
  if (ft === 'datetime') {
    const ms = parseDateTimeMs(raw);
    return ms !== null ? { ok: true, empty: false, kind: 'number', val: ms } : { ok: false, empty: false, kind: 'number', val: null };
  }
  if (ft === 'time') {
    const ms = parseTimeMs(raw);
    return ms !== null ? { ok: true, empty: false, kind: 'number', val: ms } : { ok: false, empty: false, kind: 'number', val: null };
  }
  if (ft === 'number' || ft === 'integer' || ft === 'decimal') {
    const n = parseLocaleNumber(raw);
    return n !== null ? { ok: true, empty: false, kind: 'number', val: n } : { ok: false, empty: false, kind: 'number', val: null };
  }
  if (ft === 'boolean') {
    const b = parseBooleanConstant(raw);
    return b !== null ? { ok: true, empty: false, kind: 'boolean', val: b } : { ok: false, empty: false, kind: 'boolean', val: null };
  }
  if (ft === 'guid') {
    const g = normalizeGuidValue(String(raw));
    return g !== null ? { ok: true, empty: false, kind: 'guid', val: g } : { ok: false, empty: false, kind: 'guid', val: null };
  }
  if (ft === 'enum') {
    const s = String(raw).trim();
    if (isConstant && field?.enumValues?.length) {
      const matched = field.enumValues.find(c => c.toLowerCase() === s.toLowerCase());
      return matched !== undefined
        ? { ok: true, empty: false, kind: 'enum', val: matched.toLowerCase() }
        : { ok: false, empty: false, kind: 'enum', val: null };
    }
    return { ok: true, empty: false, kind: 'enum', val: s.toLowerCase() };
  }
  if (ft === 'array') {
    const items = normalizeArrayItems(raw);
    return items.length > 0
      ? { ok: true, empty: false, kind: 'array', val: items.map(x => String(x).trim().toLowerCase()) }
      : { ok: false, empty: true, kind: 'array', val: [] };
  }
  if (ft === 'object') {
    if (typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof Date)) {
      return Object.keys(raw as object).length > 0
        ? { ok: true, empty: false, kind: 'object', val: raw }
        : { ok: false, empty: true, kind: 'object', val: null };
    }
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return Object.keys(parsed).length > 0
            ? { ok: true, empty: false, kind: 'object', val: parsed }
            : { ok: false, empty: true, kind: 'object', val: null };
        }
      } catch {
        return { ok: false, empty: false, kind: 'object', val: null };
      }
    }
    return { ok: false, empty: false, kind: 'object', val: null };
  }
  return { ok: true, empty: false, kind: 'string', val: normalizeComparable(raw).toLowerCase() };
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

function parseBetweenBounds(raw: unknown): [unknown, unknown] | null {
  if (Array.isArray(raw) && raw.length >= 2) {
    return [raw[0], raw[1]];
  }
  const s = String(raw ?? '').trim();
  if (!s) return null;
  if (s.includes('..')) {
    const parts = s.split('..').map(p => p.trim()).filter(Boolean);
    if (parts.length >= 2) return [parts[0], parts[1]];
  }
  if (/\s+to\s+/i.test(s)) {
    const parts = s.split(/\s+to\s+/i).map(p => p.trim()).filter(Boolean);
    if (parts.length >= 2) return [parts[0], parts[1]];
  }
  const list = parseListConstant(s);
  if (list.length >= 2) return [list[0], list[1]];
  return null;
}

/** Evaluates a single condition block against live form `testValues`. */
export function evaluateConditionBlock(
  cond: ConditionConfig,
  testValues: Record<string, unknown>,
  field?: RuleFieldDef,
  compareField?: RuleFieldDef
): { active: boolean; reason: string } {
  if (field && !isOperatorCompatible(cond.operator, field.type)) {
    return { active: false, reason: `Operator "${cond.operator}" is incompatible with ${field.type}` };
  }

  const actual = readRuleFieldValue(testValues, cond.fieldId);
  const isFieldCompare = cond.compareMode === 'field' && Boolean(cond.compareFieldId);
  const targetField = isFieldCompare ? (compareField ?? field) : field;
  const targetRaw = isFieldCompare ? readRuleFieldValue(testValues, cond.compareFieldId!) : (cond.value ?? '');
  const expectedLabel =
    targetRaw instanceof Date
      ? targetRaw.toISOString()
      : targetRaw === undefined || targetRaw === null
        ? ''
        : typeof targetRaw === 'object'
          ? JSON.stringify(targetRaw)
          : String(targetRaw);
  const fieldLabel = field?.label ?? cond.fieldId;
  const actualBlank = isBlankValue(actual, field?.type);
  const actualLabel = actualBlank
    ? '<empty>'
    : actual instanceof Date
      ? actual.toISOString()
      : Array.isArray(actual)
        ? JSON.stringify(actual)
        : String(actual);

  switch (cond.operator) {
    case 'isEmpty': {
      return { active: actualBlank, reason: `${fieldLabel} = ${actualLabel} (${actualBlank ? 'empty' : 'filled'})` };
    }
    case 'isNotEmpty': {
      return { active: !actualBlank, reason: `${fieldLabel} = ${actualLabel} (${!actualBlank ? 'filled' : 'empty'})` };
    }
    case 'isTrue': {
      const b = parseBooleanConstant(actual);
      return { active: b === true, reason: `${fieldLabel} is ${b === true ? 'true' : String(actual)}` };
    }
    case 'isFalse': {
      const b = parseBooleanConstant(actual);
      return { active: b === false, reason: `${fieldLabel} is ${b === false ? 'false' : String(actual)}` };
    }
    case 'equals':
    case 'notEquals': {
      const pActual = parseComparableForType(actual, field, false);
      const pTarget = parseComparableForType(targetRaw, targetField, !isFieldCompare);
      const bothEmpty = pActual.empty && pTarget.empty;
      let eq = false;
      if (pActual.ok && pTarget.ok) {
        if (pActual.kind === 'array' && Array.isArray(pActual.val) && Array.isArray(pTarget.val)) {
          const a = pActual.val as string[];
          const b = pTarget.val as string[];
          eq = a.length === b.length && a.every((v, idx) => v === b[idx]);
        } else if (pActual.kind === 'object') {
          eq = JSON.stringify(pActual.val) === JSON.stringify(pTarget.val);
        } else {
          eq = pActual.val === pTarget.val;
        }
      }
      const ok = cond.operator === 'equals' ? eq : !bothEmpty && !eq;
      return {
        active: ok,
        reason: `${fieldLabel} (${actualLabel}) ${cond.operator === 'equals' ? '==' : '!='} "${expectedLabel}"`,
      };
    }
    case 'in':
    case 'notIn': {
      const rawChoices = Array.isArray(targetRaw) ? targetRaw.map(String) : parseListConstant(expectedLabel);
      const parsedChoices = rawChoices
        .map(c => parseComparableForType(c, targetField, !isFieldCompare))
        .filter(c => c.ok);
      const pActual = parseComparableForType(actual, field, false);
      let matched = false;
      if (pActual.ok && parsedChoices.length > 0) {
        if (field?.type === 'array' && Array.isArray(pActual.val)) {
          const items = pActual.val as string[];
          const flatChoices = parsedChoices.flatMap(pc => (Array.isArray(pc.val) ? pc.val : [String(pc.val)]));
          matched = items.some(item => flatChoices.includes(item));
        } else {
          matched = parsedChoices.some(pc => pc.val === pActual.val);
        }
      }
      const ok = cond.operator === 'in' ? matched : !matched;
      return { active: ok, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} [${expectedLabel}]` };
    }
    case 'contains':
    case 'notContains': {
      if (isBlankValue(targetRaw)) {
        return { active: false, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} "${expectedLabel}"` };
      }
      if (actualBlank) {
        return {
          active: cond.operator === 'notContains',
          reason: `${fieldLabel} (${actualLabel}) ${cond.operator} "${expectedLabel}"`,
        };
      }
      const needle = expectedLabel.trim().toLowerCase();
      let has = false;
      if (field?.type === 'array' || Array.isArray(actual)) {
        const items = normalizeArrayItems(actual);
        has = items.some(item => String(item).trim().toLowerCase().includes(needle));
      } else if (field?.type === 'object' && typeof actual === 'object' && actual !== null) {
        has = Object.keys(actual as object).some(k => k.toLowerCase() === needle) || JSON.stringify(actual).toLowerCase().includes(needle);
      } else {
        has = normalizeComparable(actual, field?.type).toLowerCase().includes(needle);
      }
      const ok = cond.operator === 'contains' ? has : !has;
      return { active: ok, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} "${expectedLabel}"` };
    }
    case 'startsWith':
    case 'endsWith': {
      if (actualBlank || isBlankValue(targetRaw)) {
        return { active: false, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} "${expectedLabel}"` };
      }
      const hay = normalizeComparable(actual, field?.type).toLowerCase();
      const needle = expectedLabel.trim().toLowerCase();
      const ok = needle.length > 0 && (cond.operator === 'startsWith' ? hay.startsWith(needle) : hay.endsWith(needle));
      return { active: ok, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} "${expectedLabel}"` };
    }
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const effectiveNumType: RuleFieldType =
        field?.type === 'date' || field?.type === 'datetime' || field?.type === 'time' ? field.type : 'number';
      const targetNumType: RuleFieldType =
        targetField?.type === 'date' || targetField?.type === 'datetime' || targetField?.type === 'time'
          ? targetField.type
          : effectiveNumType;
      const a = toNumeric(actual, effectiveNumType);
      const b = toNumeric(targetRaw, targetNumType);
      if (a === null || b === null) {
        return { active: false, reason: `${fieldLabel} (${actualLabel}) not comparable to "${expectedLabel}"` };
      }
      const ok =
        cond.operator === 'gt'
          ? a > b
          : cond.operator === 'gte'
            ? a >= b
            : cond.operator === 'lt'
              ? a < b
              : a <= b;
      return { active: ok, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} ${expectedLabel}` };
    }
    case 'between': {
      const effectiveNumType: RuleFieldType =
        field?.type === 'date' || field?.type === 'datetime' || field?.type === 'time' ? field.type : 'number';
      const bounds = parseBetweenBounds(targetRaw);
      const a = toNumeric(actual, effectiveNumType);
      if (!bounds || a === null) {
        return { active: false, reason: `${fieldLabel} (${actualLabel}) between "${expectedLabel}"` };
      }
      const b1 = toNumeric(bounds[0], effectiveNumType);
      const b2 = toNumeric(bounds[1], effectiveNumType);
      if (b1 === null || b2 === null) {
        return { active: false, reason: `${fieldLabel} (${actualLabel}) between "${expectedLabel}"` };
      }
      const lo = Math.min(b1, b2);
      const hi = Math.max(b1, b2);
      const ok = a >= lo && a <= hi;
      return { active: ok, reason: `${fieldLabel} (${actualLabel}) between ${bounds[0]} and ${bounds[1]}` };
    }
    case 'lengthGt':
    case 'lengthLt': {
      if (actualBlank) {
        return { active: false, reason: `${fieldLabel} (${actualLabel}) ${cond.operator} ${expectedLabel}` };
      }
      const len = field?.type === 'array' || Array.isArray(actual) ? normalizeArrayItems(actual).length : String(actual).length;
      const targetLen = parseLocaleNumber(targetRaw);
      if (targetLen === null) {
        return { active: false, reason: `${fieldLabel} length not comparable to "${expectedLabel}"` };
      }
      const ok = cond.operator === 'lengthGt' ? len > targetLen : len < targetLen;
      return { active: ok, reason: `${fieldLabel} length (${len}) ${cond.operator === 'lengthGt' ? '>' : '<'} ${targetLen}` };
    }
    case 'matchesRegex': {
      if (actualBlank || !expectedLabel || !isSafeRegexPattern(expectedLabel)) {
        return { active: false, reason: `Invalid or empty regex /${expectedLabel}/` };
      }
      const re = new RegExp(expectedLabel);
      const ok = re.test(normalizeComparable(actual, field?.type));
      return { active: ok, reason: `${fieldLabel} /${expectedLabel}/` };
    }
  }
}

/** Formats validation message templates supporting `{label}`, `{value}`, and `{otherLabel}` placeholders. */
export function formatValidationMessage(
  template: string | undefined,
  fallback: string,
  ctx: { label: string; value?: string; otherLabel?: string }
): string {
  const raw = template && template.trim() ? template.trim() : fallback;
  return raw
    .replace(/\{label\}/g, ctx.label)
    .replace(/\{value\}/g, ctx.value ?? '')
    .replace(/\{otherLabel\}/g, ctx.otherLabel ?? '');
}

function formatDisplayValue(val: unknown, field?: RuleFieldDef): string {
  if (val === undefined || val === null) return '';
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? '' : val.toISOString();
  if (field?.type === 'array' || Array.isArray(val)) return normalizeArrayItems(val).join(', ');
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

/** Parses an effect's configured string value into a type-appropriate runtime value for the target field. */
export function parseEffectTypedValue(raw: string | undefined, targetField?: RuleFieldDef): unknown {
  const s = raw ?? '';
  if (!targetField) return s;
  if (targetField.type === 'boolean') {
    const b = parseBooleanConstant(s);
    return b ?? false;
  }
  if (targetField.type === 'number' || targetField.type === 'integer' || targetField.type === 'decimal') {
    if (s.trim() === '') return '';
    const n = parseLocaleNumber(s);
    if (n === null) return s;
    return targetField.type === 'integer' ? Math.trunc(n) : n;
  }
  if (targetField.type === 'guid') {
    return normalizeGuidValue(s) ?? s.trim();
  }
  if (targetField.type === 'array') {
    return normalizeArrayItems(s);
  }
  if (targetField.type === 'object') {
    try {
      const parsed = JSON.parse(s);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch {
      return s;
    }
  }
  return s;
}

function resolveRuleOtherLabel(
  effectId: string,
  targetFieldId: string,
  nodeById: Map<string, ValidationBlockNode>,
  fieldById: Map<string, RuleFieldDef>,
  incomingByTarget: Map<string, string[]>
): string {
  const conds = collectUpstreamConditions(effectId, nodeById, incomingByTarget);
  for (const c of conds) {
    if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) {
      return fieldById.get(c.condition.compareFieldId)?.label ?? c.condition.compareFieldId;
    }
  }
  for (const c of conds) {
    const srcId = c.condition?.fieldId;
    if (srcId && srcId !== targetFieldId) {
      return fieldById.get(srcId)?.label ?? srcId;
    }
  }
  const firstId = conds[0]?.condition?.fieldId;
  return firstId ? fieldById.get(firstId)?.label ?? firstId : '';
}

function parseBoundComparable(field: RuleFieldDef | undefined, bound: string): number | null {
  const ft = field?.type;
  if (ft === 'date' || ft === 'datetime' || ft === 'time') {
    return toNumeric(bound, ft);
  }
  return parseLocaleNumber(bound);
}

function compareMinMaxBound(
  field: RuleFieldDef | undefined,
  fVal: unknown,
  bound: string,
  mode: 'min' | 'max'
): boolean | null {
  const ft = field?.type;
  if (ft === 'date' || ft === 'datetime' || ft === 'time') {
    const valMs = toNumeric(fVal, ft);
    const boundMs = toNumeric(bound, ft);
    if (valMs === null || boundMs === null) return null;
    return mode === 'min' ? valMs < boundMs : valMs > boundMs;
  }
  const boundNum = parseLocaleNumber(bound);
  if (boundNum === null) return null;
  if (ft === 'string' || ft === 'guid') {
    const len = String(fVal).length;
    return mode === 'min' ? len < boundNum : len > boundNum;
  }
  if (ft === 'array') {
    const len = normalizeArrayItems(fVal).length;
    return mode === 'min' ? len < boundNum : len > boundNum;
  }
  const num = parseLocaleNumber(fVal);
  if (num === null) return null;
  return mode === 'min' ? num < boundNum : num > boundNum;
}

function buildDefaultBoundMessage(
  field: RuleFieldDef | undefined,
  label: string,
  bound: string,
  mode: 'min' | 'max'
): string {
  const ft = field?.type;
  if (ft === 'string' || ft === 'guid') {
    return mode === 'min'
      ? `${label} must be at least ${bound} characters.`
      : `${label} must be at most ${bound} characters.`;
  }
  if (ft === 'array') {
    return mode === 'min'
      ? `${label} must have at least ${bound} items.`
      : `${label} must have at most ${bound} items.`;
  }
  if (ft === 'date' || ft === 'datetime' || ft === 'time') {
    return mode === 'min'
      ? `${label} must be on or after ${bound}.`
      : `${label} must be on or before ${bound}.`;
  }
  return mode === 'min' ? `${label} must be ≥ ${bound}.` : `${label} must be ≤ ${bound}.`;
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
  let passLimitReached = false;

  for (let pass = 0; pass < MAX_EVAL_PASSES; pass++) {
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
        const cmpF =
          node.condition.compareMode === 'field' && node.condition.compareFieldId
            ? fieldById.get(node.condition.compareFieldId)
            : undefined;
        const res = evaluateConditionBlock(node.condition, effectiveValues, f, cmpF);
        state = { nodeId, evaluated: true, active: res.active, reason: res.reason };
      } else if (node.kind === 'group' && node.group) {
        if (parentIds.length === 0) {
          // Empty group (including AND with 0 inputs) always evaluates to false.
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
          // A lone Condition wired directly to an Effect works identically to a group of 1.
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
        readonly: false,
        hidden: false,
        hasValueOverride: false,
        customErrors: [],
        warnings: [],
        patterns: [],
        validationErrors: [],
        structuredErrors: [],
        activeEffects: [],
        messages: [],
        conflict: false,
      };
    }

    activeEffectCount = 0;
    const assignedRawPerField = new Map<string, string[]>();
    const customErrEntriesPerField = new Map<string, Array<{ raw: string; otherLabel: string }>>();
    const nextEffectiveValues: Record<string, unknown> = { ...baseValues };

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
      const st = nodeStates[n.id];
      const priority = n.effect.priority ?? 100;
      if (st?.active) {
        firingEffects.push({
          node: n,
          effectType: n.effect.effectType,
          setValue: n.effect.setValue,
          message: n.effect.message,
          onlyIfEmpty: n.effect.onlyIfEmpty,
          resetOnFalse: n.effect.resetOnFalse,
          priority,
        });
      } else if (st?.evaluated && n.effect.elseEffectType) {
        firingEffects.push({
          node: n,
          effectType: n.effect.elseEffectType,
          setValue: n.effect.elseSetValue,
          message: n.effect.elseMessage,
          onlyIfEmpty: n.effect.onlyIfEmpty,
          resetOnFalse: n.effect.resetOnFalse,
          priority,
        });
      }
    }
    firingEffects.sort((a, b) => a.priority - b.priority);

    for (const effEntry of firingEffects) {
      const n = effEntry.node;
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
          readonly: false,
          hidden: false,
          hasValueOverride: false,
          customErrors: [],
          warnings: [],
          patterns: [],
          validationErrors: [],
          structuredErrors: [],
          activeEffects: [],
          messages: [],
          conflict: false,
        };
        fieldStates[fid] = fs;

        const kind = effEntry.effectType;
        const rawSetVal = effEntry.setValue;
        const rawMsg = effEntry.message;
        const otherLabel = resolveRuleOtherLabel(n.id, fid, nodeById, fieldById, incomingByTarget);
        if (!fs.otherLabel && otherLabel) fs.otherLabel = otherLabel;
        activeEffectCount++;
        if (!fs.activeEffects.includes(kind)) fs.activeEffects.push(kind);
        if (kind === 'required') {
          fs.required = true;
          if (rawMsg?.trim()) fs.requiredMessage = rawMsg.trim();
        }
        if (kind === 'optional') {
          fs.required = false;
          fs.requiredMessage = undefined;
        }
        if (kind === 'disabled') fs.disabled = true;
        if (kind === 'readonly') fs.readonly = true;
        if (kind === 'hidden') fs.hidden = true;
        if (kind === 'min' && rawSetVal !== undefined && rawSetVal.trim() !== '') {
          const candidate = rawSetVal.trim();
          const candComp = parseBoundComparable(targetField, candidate);
          const curComp = fs.minBound !== undefined ? parseBoundComparable(targetField, fs.minBound) : null;
          if (fs.minBound === undefined || (candComp !== null && (curComp === null || candComp > curComp))) {
            fs.minBound = candidate;
            const minNum = parseLocaleNumber(candidate);
            if (minNum !== null) fs.minValue = minNum;
            if (rawMsg?.trim()) fs.minMessage = rawMsg.trim();
          }
        }
        if (kind === 'max' && rawSetVal !== undefined && rawSetVal.trim() !== '') {
          const candidate = rawSetVal.trim();
          const candComp = parseBoundComparable(targetField, candidate);
          const curComp = fs.maxBound !== undefined ? parseBoundComparable(targetField, fs.maxBound) : null;
          if (fs.maxBound === undefined || (candComp !== null && (curComp === null || candComp < curComp))) {
            fs.maxBound = candidate;
            const maxNum = parseLocaleNumber(candidate);
            if (maxNum !== null) fs.maxValue = maxNum;
            if (rawMsg?.trim()) fs.maxMessage = rawMsg.trim();
          }
        }
        if (kind === 'minLength' && rawSetVal !== undefined && rawSetVal.trim() !== '') {
          const lenNum = parseLocaleNumber(rawSetVal.trim());
          if (lenNum !== null) {
            const intLen = Math.max(0, Math.trunc(lenNum));
            if (fs.minLength === undefined || intLen > fs.minLength) {
              fs.minLength = intLen;
              if (rawMsg?.trim()) fs.minLengthMessage = rawMsg.trim();
            }
          }
        }
        if (kind === 'maxLength' && rawSetVal !== undefined && rawSetVal.trim() !== '') {
          const lenNum = parseLocaleNumber(rawSetVal.trim());
          if (lenNum !== null) {
            const intLen = Math.max(0, Math.trunc(lenNum));
            if (fs.maxLength === undefined || intLen < fs.maxLength) {
              fs.maxLength = intLen;
              if (rawMsg?.trim()) fs.maxLengthMessage = rawMsg.trim();
            }
          }
        }
        if (kind === 'pattern' && rawSetVal) {
          const patMsg = rawMsg?.trim() || undefined;
          if (!fs.patterns) fs.patterns = [];
          if (!fs.patterns.some(p => p.regex === rawSetVal)) {
            fs.patterns.push({ regex: rawSetVal, message: patMsg });
          }
          if (!fs.pattern) {
            fs.pattern = rawSetVal;
            if (patMsg) fs.patternMessage = patMsg;
          }
        }
        if (kind === 'customError') {
          const errRaw = rawMsg?.trim() || rawSetVal?.trim() || '';
          const entries = customErrEntriesPerField.get(fid) ?? [];
          entries.push({ raw: errRaw, otherLabel });
          customErrEntriesPerField.set(fid, entries);
        }
        if (kind === 'warning') {
          const warnRaw = rawMsg?.trim() || rawSetVal?.trim() || '';
          if (warnRaw) {
            const label = targetField?.label ?? fid;
            const displayVal = formatDisplayValue(readRuleFieldValue(nextEffectiveValues, fid), targetField);
            const formattedWarn = formatValidationMessage(warnRaw, warnRaw, {
              label,
              value: displayVal,
              otherLabel,
            });
            if (!fs.warnings.includes(formattedWarn)) fs.warnings.push(formattedWarn);
            if (!fs.messages.includes(formattedWarn)) fs.messages.push(formattedWarn);
          }
        }
        if (kind === 'setValue') {
          const curEmpty = isBlankValue(readRuleFieldValue(baseValues, fid), targetField?.type);
          const onlyIfEmpty = Boolean(effEntry.onlyIfEmpty);
          if (!onlyIfEmpty || curEmpty) {
            const typedVal = parseEffectTypedValue(rawSetVal, targetField);
            fs.hasValueOverride = true;
            fs.onlyIfEmpty = onlyIfEmpty;
            fs.resetOnFalse = Boolean(effEntry.resetOnFalse);
            fs.assignedValue = typedVal;
            nextEffectiveValues[fid] = typedVal;
            const prevList = assignedRawPerField.get(fid) ?? [];
            prevList.push(`set:${String(typedVal)}`);
            assignedRawPerField.set(fid, prevList);
          }
        }
        if (kind === 'clearValue') {
          const clearedVal =
            targetField?.type === 'boolean'
              ? false
              : targetField?.type === 'array'
                ? []
                : targetField?.type === 'object'
                  ? {}
                  : '';
          fs.hasValueOverride = true;
          fs.resetOnFalse = Boolean(effEntry.resetOnFalse);
          fs.assignedValue = clearedVal;
          nextEffectiveValues[fid] = clearedVal;
          const prevList = assignedRawPerField.get(fid) ?? [];
          prevList.push('clear');
          assignedRawPerField.set(fid, prevList);
        }
        if (kind !== 'customError' && kind !== 'warning' && rawMsg?.trim()) {
          const label = targetField?.label ?? fid;
          const valCtx = rawSetVal ?? formatDisplayValue(readRuleFieldValue(nextEffectiveValues, fid), targetField);
          const formattedMsg = formatValidationMessage(rawMsg, rawMsg, {
            label,
            value: valCtx,
            otherLabel,
          });
          if (!fs.messages.includes(formattedMsg)) fs.messages.push(formattedMsg);
        }
      }
    }

    for (const fs of Object.values(fieldStates)) {
      const targetField = fieldById.get(fs.fieldId);
      const label = targetField?.label ?? fs.fieldId;
      const fVal = readRuleFieldValue(nextEffectiveValues, fs.fieldId);
      const displayVal = formatDisplayValue(fVal, targetField);
      const emptyVal = isBlankValue(fVal, targetField?.type);
      const structured: Array<{ kind: ValidationErrorKind; message: string }> = [];

      if (!fs.disabled && !fs.hidden) {
        const checkboxReqFailed =
          targetField?.type === 'boolean' && targetField.format === 'checkbox' && fVal !== true;
        if (fs.required && (emptyVal || checkboxReqFailed)) {
          const msg = formatValidationMessage(fs.requiredMessage, `${label} is required.`, {
            label,
            value: displayVal,
            otherLabel: fs.otherLabel,
          });
          structured.push({ kind: 'required', message: msg });
        }
        if (fs.minBound !== undefined && !emptyVal) {
          const violated = compareMinMaxBound(targetField, fVal, fs.minBound, 'min');
          if (violated === true) {
            const msg = formatValidationMessage(
              fs.minMessage,
              buildDefaultBoundMessage(targetField, label, fs.minBound, 'min'),
              { label, value: fs.minBound, otherLabel: fs.otherLabel }
            );
            structured.push({ kind: 'min', message: msg });
          }
        }
        if (fs.maxBound !== undefined && !emptyVal) {
          const violated = compareMinMaxBound(targetField, fVal, fs.maxBound, 'max');
          if (violated === true) {
            const msg = formatValidationMessage(
              fs.maxMessage,
              buildDefaultBoundMessage(targetField, label, fs.maxBound, 'max'),
              { label, value: fs.maxBound, otherLabel: fs.otherLabel }
            );
            structured.push({ kind: 'max', message: msg });
          }
        }
        if ((fs.minLength !== undefined || fs.maxLength !== undefined) && !emptyVal) {
          const isArr = targetField?.type === 'array' || Array.isArray(fVal);
          const actualLen = isArr ? normalizeArrayItems(fVal).length : String(fVal).length;
          const unit = isArr ? 'items' : 'characters';
          if (fs.minLength !== undefined && actualLen < fs.minLength) {
            const msg = formatValidationMessage(
              fs.minLengthMessage,
              `${label} must have at least ${fs.minLength} ${unit}.`,
              { label, value: String(fs.minLength), otherLabel: fs.otherLabel }
            );
            structured.push({ kind: 'minLength', message: msg });
          }
          if (fs.maxLength !== undefined && actualLen > fs.maxLength) {
            const msg = formatValidationMessage(
              fs.maxLengthMessage,
              `${label} must have at most ${fs.maxLength} ${unit}.`,
              { label, value: String(fs.maxLength), otherLabel: fs.otherLabel }
            );
            structured.push({ kind: 'maxLength', message: msg });
          }
        }
        const patternList = fs.patterns?.length
          ? fs.patterns
          : fs.pattern
            ? [{ regex: fs.pattern, message: fs.patternMessage }]
            : [];
        for (const pat of patternList) {
          if (emptyVal) continue;
          if (!isSafeRegexPattern(pat.regex)) {
            if (!structured.some(s => s.kind === 'pattern' && s.message === 'Invalid or unsafe regex pattern configured.')) {
              structured.push({ kind: 'pattern', message: 'Invalid or unsafe regex pattern configured.' });
            }
          } else if (!new RegExp(pat.regex).test(String(fVal))) {
            const msg = formatValidationMessage(
              pat.message ?? fs.patternMessage,
              `${label} does not match pattern /${pat.regex}/.`,
              { label, value: displayVal, otherLabel: fs.otherLabel }
            );
            if (!structured.some(s => s.kind === 'pattern' && s.message === msg)) {
              structured.push({ kind: 'pattern', message: msg });
            }
          }
        }
        for (const ce of customErrEntriesPerField.get(fs.fieldId) ?? []) {
          const msg = formatValidationMessage(ce.raw, `${label} failed custom validation.`, {
            label,
            value: displayVal,
            otherLabel: ce.otherLabel,
          });
          if (!fs.customErrors.includes(msg)) fs.customErrors.push(msg);
          structured.push({ kind: 'customError', message: msg });
        }
      }

      fs.structuredErrors = structured;
      fs.validationErrors = structured.map(s => s.message);

      const hasDynReq = fs.activeEffects.includes('required');
      const hasDynHidden = fs.activeEffects.includes('hidden');
      const hasDynDisabled = fs.activeEffects.includes('disabled');
      const valueOps = Array.from(new Set(assignedRawPerField.get(fs.fieldId) ?? []));
      const minBoundComp = fs.minBound !== undefined ? parseBoundComparable(targetField, fs.minBound) : null;
      const maxBoundComp = fs.maxBound !== undefined ? parseBoundComparable(targetField, fs.maxBound) : null;
      if ((fs.required && hasDynHidden) || (hasDynReq && hasDynHidden)) {
        fs.conflict = true;
        fs.conflictDetail = 'Contradiction: field is both required and hidden at runtime.';
      } else if (hasDynReq && hasDynDisabled) {
        fs.conflict = true;
        fs.conflictDetail = 'Contradiction: field is dynamically required while disabled.';
      } else if (minBoundComp !== null && maxBoundComp !== null && minBoundComp > maxBoundComp) {
        fs.conflict = true;
        fs.conflictDetail = `Contradiction: minimum (${fs.minBound}) exceeds maximum (${fs.maxBound}).`;
      } else if (fs.minLength !== undefined && fs.maxLength !== undefined && fs.minLength > fs.maxLength) {
        fs.conflict = true;
        fs.conflictDetail = `Contradiction: min length (${fs.minLength}) exceeds max length (${fs.maxLength}).`;
      } else if (valueOps.length > 1) {
        fs.conflict = true;
        fs.conflictDetail = `Contradiction: multiple active rules assign conflicting values (${valueOps.join(' vs ')}).`;
      }
    }

    const changed = JSON.stringify(nextEffectiveValues) !== JSON.stringify(effectiveValues);
    effectiveValues = nextEffectiveValues;
    if (!changed) break;
    if (pass === MAX_EVAL_PASSES - 1) passLimitReached = true;
  }

  return { nodeStates, fieldStates, effectiveValues, activeEffectCount, ...(passLimitReached ? { passLimitReached: true } : {}) };
}

/** Evaluates all rule blocks, nested groups, FormArray wildcard rows (`items[*].field`), and effective field states. */
export interface RuleGraphIndex {
  fieldById: Map<string, RuleFieldDef>;
  nodeById: Map<string, ValidationBlockNode>;
  incomingByTarget: Map<string, string[]>;
  outgoingBySource: Map<string, string[]>;
  topology: ReturnType<typeof topologicalSortDag>;
}

export function indexValidationRuleGraph(doc: ValidationRuleDocument): RuleGraphIndex {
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
  return { fieldById, nodeById, incomingByTarget, outgoingBySource, topology: topologicalSortDag(doc.nodes, doc.edges) };
}

export function evaluateValidationRules(
  doc: ValidationRuleDocument,
  graph: RuleGraphIndex = indexValidationRuleGraph(doc)
): ValidationEvalResult {
  const { fieldById, nodeById, incomingByTarget } = graph;

  const topo = graph.topology;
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

/**
 * Validates `model` (including nested object paths and array rows) against `doc`, skipping hidden/disabled fields
 * and returning structured field errors, `byField` lookup, `fieldStates`, and `assignedValues`.
 */
export function validateModel<T extends object = Record<string, unknown>>(
  doc: ValidationRuleDocument,
  model: T
): ValidationModelResult {
  const evalRes = evaluateValidationRules({ ...doc, testValues: model as Record<string, unknown> });
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));
  const errors: ValidationModelError[] = [];
  const byField: Record<string, ValidationModelError[]> = {};
  const assignedValues: Record<string, unknown> = {};

  const pushFieldStateErrors = (fieldPath: string, st: FieldEffectiveState, def?: RuleFieldDef, rowIndex?: number) => {
    if (st.hasValueOverride) assignedValues[fieldPath] = st.assignedValue;
    if (st.hidden || st.disabled) return;
    const list = st.structuredErrors ?? [];
    if (list.length === 0) return;
    const label = def?.label ?? fieldPath;
    for (const item of list) {
      const err: ValidationModelError = {
        field: fieldPath,
        label,
        kind: item.kind,
        message: item.message,
        ...(rowIndex !== undefined ? { rowIndex } : {}),
      };
      errors.push(err);
      if (!byField[fieldPath]) byField[fieldPath] = [];
      byField[fieldPath].push(err);
    }
  };

  for (const [fid, st] of Object.entries(evalRes.fieldStates)) {
    if (parseArrayFieldPath(fid)) continue;
    pushFieldStateErrors(fid, st, fieldById.get(fid));
  }

  if (evalRes.arrayRowStates) {
    for (const [arrayKey, rows] of Object.entries(evalRes.arrayRowStates)) {
      rows.forEach((rowStateMap, rowIdx) => {
        for (const [fid, st] of Object.entries(rowStateMap)) {
          const parsed = parseArrayFieldPath(fid);
          if (!parsed) continue;
          const rowPath = `${arrayKey}[${rowIdx}].${parsed.itemPath}`;
          pushFieldStateErrors(rowPath, st, fieldById.get(fid), rowIdx);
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

/**
 * Builds a dependency map (`sourceFieldId -> targetFieldId[]`) so template-driven `ngModel` controls
 * and watchers only re-validate fields affected by the changed field.
 */
export function buildRuleDependencyMap(doc: ValidationRuleDocument): Record<string, string[]> {
  const deps = new Map<string, Set<string>>();
  const addDep = (src: string, tgt: string) => {
    if (!deps.has(src)) deps.set(src, new Set());
    deps.get(src)!.add(tgt);
  };

  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const incomingByTarget = new Map<string, string[]>();
  for (const n of doc.nodes) incomingByTarget.set(n.id, []);
  for (const e of doc.edges) {
    if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) {
      incomingByTarget.get(e.toNodeId)!.push(e.fromNodeId);
    }
  }

  for (const f of doc.fields) {
    addDep(f.id, f.id);
  }

  for (const e of doc.edges) {
    const eff = nodeById.get(e.fromNodeId);
    const tgt = nodeById.get(e.toNodeId);
    if (!eff || eff.kind !== 'effect' || !tgt || tgt.kind !== 'target' || !tgt.target) continue;
    const targetFieldId = tgt.target.fieldId;
    addDep(targetFieldId, targetFieldId);
    const conds = collectUpstreamConditions(eff.id, nodeById, incomingByTarget);
    for (const c of conds) {
      if (c.condition?.fieldId) {
        addDep(c.condition.fieldId, targetFieldId);
        const parsedSrc = parseArrayFieldPath(c.condition.fieldId);
        if (parsedSrc) addDep(parsedSrc.arrayKey, targetFieldId);
      }
      if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) {
        addDep(c.condition.compareFieldId, targetFieldId);
        const parsedCmp = parseArrayFieldPath(c.condition.compareFieldId);
        if (parsedCmp) addDep(parsedCmp.arrayKey, targetFieldId);
      }
    }
  }

  const out: Record<string, string[]> = {};
  for (const [k, set] of deps.entries()) {
    out[k] = Array.from(set);
  }
  return out;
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
      case 'notContains':
        return `${label} does not contain ${valDisplay}`;
      case 'startsWith':
        return `${label} starts with ${valDisplay}`;
      case 'endsWith':
        return `${label} ends with ${valDisplay}`;
      case 'gt':
        return `${label} > ${val}`;
      case 'gte':
        return `${label} ≥ ${val}`;
      case 'lt':
        return `${label} < ${val}`;
      case 'lte':
        return `${label} ≤ ${val}`;
      case 'between':
        return `${label} between ${val}`;
      case 'lengthGt':
        return `${label} length > ${val}`;
      case 'lengthLt':
        return `${label} length < ${val}`;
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

function effectVerb(effect: { effectType: RuleEffectKind; setValue?: string; message?: string }): string {
  if (effect.effectType === 'required') return 'make required';
  if (effect.effectType === 'optional') return 'make optional';
  if (effect.effectType === 'disabled') return 'disable';
  if (effect.effectType === 'readonly') return 'make read-only';
  if (effect.effectType === 'hidden') return 'hide';
  if (effect.effectType === 'clearValue') return 'clear value of';
  if (effect.effectType === 'min') return `enforce min ${effect.setValue ?? '0'} on`;
  if (effect.effectType === 'max') return `enforce max ${effect.setValue ?? '0'} on`;
  if (effect.effectType === 'minLength') return `enforce min length ${effect.setValue ?? '0'} on`;
  if (effect.effectType === 'maxLength') return `enforce max length ${effect.setValue ?? '0'} on`;
  if (effect.effectType === 'pattern') return `enforce regex /${effect.setValue ?? ''}/ on`;
  if (effect.effectType === 'warning') return `warn ("${effect.message || effect.setValue || 'Check value'}") on`;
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
    const drivingIds = new Set<string>();
    for (const c of condNodes) {
      if (c.condition?.fieldId) drivingIds.add(c.condition.fieldId);
      if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) {
        drivingIds.add(c.condition.compareFieldId);
      }
    }
    const drivingFieldIds = Array.from(drivingIds);
    const effActive = Boolean(res.nodeStates[eff.id]?.active);
    const fState = res.fieldStates[tgt.target.fieldId];
    const msgSuffix = eff.effect.message?.trim() ? ` — "${eff.effect.message.trim()}"` : '';
    const elseSuffix = eff.effect.elseEffectType
      ? ` (else ${effectVerb({ effectType: eff.effect.elseEffectType, setValue: eff.effect.elseSetValue, message: eff.effect.elseMessage })} ${targetLabel})`
      : '';

    summaries.push({
      id: `${eff.id}__${tgt.id}`,
      effectNodeId: eff.id,
      targetNodeId: tgt.id,
      targetFieldId: tgt.target.fieldId,
      targetFieldLabel: targetLabel,
      effectType: eff.effect.effectType,
      conditionText: condText,
      sentence: `When ${condText}, ${effectVerb(eff.effect)} ${targetLabel}${elseSuffix}${msgSuffix}.`,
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
  evalResult?: ValidationEvalResult,
  graph: RuleGraphIndex = indexValidationRuleGraph(doc)
): RuleDiagnostic[] {
  const res = evalResult ?? evaluateValidationRules(doc, graph);
  const diagnostics: RuleDiagnostic[] = [];
  const { fieldById, nodeById, incomingByTarget, outgoingBySource } = graph;

  // 1. Direct graph cycles
  const topo = graph.topology;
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
      const condFields = [
        condNode.condition?.fieldId,
        condNode.condition?.compareMode === 'field' ? condNode.condition.compareFieldId : undefined,
      ].filter((id): id is string => Boolean(id));

      for (const srcFieldId of condFields) {
        if (srcFieldId === targetFieldId) {
          const label = fieldById.get(srcFieldId)?.label ?? srcFieldId;
          diagnostics.push({
            id: `diag-self-${condNode.id}-${eff.id}-${tgt.id}-${srcFieldId}`,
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

    const fieldDef = fieldById.get(fid);
    const minRules = effects.filter(x => x.effectType === 'min' && x.setValue !== undefined && x.setValue.trim() !== '');
    const maxRules = effects.filter(x => x.effectType === 'max' && x.setValue !== undefined && x.setValue.trim() !== '');
    if (minRules.length > 0 && maxRules.length > 0) {
      for (const mn of minRules) {
        for (const mx of maxRules) {
          const minC = parseBoundComparable(fieldDef, mn.setValue!.trim());
          const maxC = parseBoundComparable(fieldDef, mx.setValue!.trim());
          if (minC !== null && maxC !== null && minC > maxC) {
            const bothActive = mn.active && mx.active;
            diagnostics.push({
              id: `diag-conflict-minmax-${fid}-${mn.effectNodeId}-${mx.effectNodeId}`,
              severity: bothActive ? 'error' : 'warning',
              kind: 'contradiction',
              title: bothActive ? `Impossible min/max range on ${label}` : `Potential min > max conflict on ${label}`,
              detail: `"${label}" has min (${mn.setValue}) greater than max (${mx.setValue}).`,
              nodeIds: [mn.effectNodeId, mx.effectNodeId, mn.targetNodeId],
              fieldIds: [fid],
            });
          }
        }
      }
    }

    const minLenRules = effects.filter(x => x.effectType === 'minLength' && x.setValue !== undefined && x.setValue.trim() !== '');
    const maxLenRules = effects.filter(x => x.effectType === 'maxLength' && x.setValue !== undefined && x.setValue.trim() !== '');
    if (minLenRules.length > 0 && maxLenRules.length > 0) {
      for (const mn of minLenRules) {
        for (const mx of maxLenRules) {
          const minL = parseLocaleNumber(mn.setValue!.trim());
          const maxL = parseLocaleNumber(mx.setValue!.trim());
          if (minL !== null && maxL !== null && minL > maxL) {
            const bothActive = mn.active && mx.active;
            diagnostics.push({
              id: `diag-conflict-len-${fid}-${mn.effectNodeId}-${mx.effectNodeId}`,
              severity: bothActive ? 'error' : 'warning',
              kind: 'contradiction',
              title: bothActive ? `Impossible length range on ${label}` : `Potential minLength > maxLength conflict on ${label}`,
              detail: `"${label}" has minLength (${mn.setValue}) greater than maxLength (${mx.setValue}).`,
              nodeIds: [mn.effectNodeId, mx.effectNodeId, mn.targetNodeId],
              fieldIds: [fid],
            });
          }
        }
      }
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

  // 5. Operator compatibility, unsafe regex, unmapped fields, and pass-limit checks
  for (const n of doc.nodes) {
    if (n.kind === 'condition' && n.condition) {
      const f = fieldById.get(n.condition.fieldId);
      if (n.condition.fieldId && !f) {
        diagnostics.push({
          id: `diag-unmapped-cond-${n.id}`,
          severity: 'warning',
          kind: 'unmapped-field',
          title: `Missing schema field "${n.condition.fieldId}"`,
          detail: `Condition block references "${n.condition.fieldId}", which is not in the current schema fields.`,
          nodeIds: [n.id],
          fieldIds: [n.condition.fieldId],
        });
      }
      if (n.condition.compareMode === 'field' && n.condition.compareFieldId && !fieldById.has(n.condition.compareFieldId)) {
        diagnostics.push({
          id: `diag-unmapped-cmp-${n.id}`,
          severity: 'warning',
          kind: 'unmapped-field',
          title: `Missing comparison field "${n.condition.compareFieldId}"`,
          detail: `Condition compares against "${n.condition.compareFieldId}", which is not in the current schema fields.`,
          nodeIds: [n.id],
          fieldIds: [n.condition.compareFieldId],
        });
      }
      if (f && !isOperatorCompatible(n.condition.operator, f.type)) {
        diagnostics.push({
          id: `diag-op-${n.id}`,
          severity: 'warning',
          kind: 'invalid-operator',
          title: `Incompatible operator "${n.condition.operator}" on ${f.label}`,
          detail: `Operator "${n.condition.operator}" is not valid for field type "${f.type}".`,
          nodeIds: [n.id],
          fieldIds: [f.id],
        });
      }
      if (n.condition.operator === 'matchesRegex' && n.condition.value && !isSafeRegexPattern(n.condition.value)) {
        diagnostics.push({
          id: `diag-regex-${n.id}`,
          severity: 'error',
          kind: 'invalid-regex',
          title: 'Invalid or unsafe regex pattern',
          detail: `Regex /${n.condition.value}/ failed syntax or nested-quantifier safety validation.`,
          nodeIds: [n.id],
          fieldIds: n.condition.fieldId ? [n.condition.fieldId] : [],
        });
      }
    } else if (n.kind === 'effect' && n.effect?.effectType === 'pattern' && n.effect.setValue && !isSafeRegexPattern(n.effect.setValue)) {
      diagnostics.push({
        id: `diag-regex-${n.id}`,
        severity: 'error',
        kind: 'invalid-regex',
        title: 'Invalid or unsafe pattern effect',
        detail: `Regex /${n.effect.setValue}/ failed syntax or nested-quantifier safety validation.`,
        nodeIds: [n.id],
        fieldIds: [],
      });
    } else if (n.kind === 'target' && n.target?.fieldId && !fieldById.has(n.target.fieldId)) {
      diagnostics.push({
        id: `diag-unmapped-tgt-${n.id}`,
        severity: 'warning',
        kind: 'unmapped-field',
        title: `Missing target field "${n.target.fieldId}"`,
        detail: `Target block references "${n.target.fieldId}", which is not in the current schema fields.`,
        nodeIds: [n.id],
        fieldIds: [n.target.fieldId],
      });
    }
  }

  if (res.passLimitReached) {
    diagnostics.push({
      id: 'diag-pass-limit',
      severity: 'warning',
      kind: 'pass-limit',
      title: 'Evaluation pass limit reached (oscillating setValue/clearValue rules)',
      detail: `Rule propagation did not stabilize within ${MAX_EVAL_PASSES} passes. Check mutually triggering setValue/clearValue rules.`,
      nodeIds: [],
      fieldIds: [],
    });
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
      ...(effNode?.effect?.elseEffectType ? {
        elseEffectType: effNode.effect.elseEffectType,
        elseEffectValue: effNode.effect.elseSetValue ?? '',
        elseMessage: effNode.effect.elseMessage ?? '',
      } : {}),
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
            ...(n.effect?.elseEffectType ? { elseEffectType: n.effect.elseEffectType } : {}),
            ...(n.effect?.elseSetValue !== undefined ? { elseSetValue: String(n.effect.elseSetValue) } : {}),
            ...(n.effect?.elseMessage !== undefined ? { elseMessage: String(n.effect.elseMessage) } : {}),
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

  const savedVersions: SavedValidationRuleVersion[] | undefined = Array.isArray(parsed.savedVersions)
    ? parsed.savedVersions.filter(v => v && typeof v === 'object' && v.snapshot && typeof v.snapshot === 'object')
        .map((v, idx) => {
          const snapshotInput = { ...(v.snapshot as Record<string, unknown>) };
          delete snapshotInput['savedVersions'];
          return {
            id: String(v.id || `version_${idx + 1}`),
            name: String(v.name || `Version ${idx + 1}`),
            createdAt: String(v.createdAt || ''),
            snapshot: parseValidationDoc(JSON.stringify(snapshotInput)),
          };
        })
    : undefined;

  return {
    version: 1,
    name: String(parsed.name || 'Imported Validation Rules'),
    fields,
    nodes,
    edges,
    testValues,
    ...(scenarios?.length ? { scenarios } : {}),
    ...(savedVersions?.length ? { savedVersions } : {}),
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
  {
    id: 'subscription-billing',
    name: 'Subscription & Billing',
    description: 'Require a company tax ID for business plans and collect a billing email for annual subscriptions.',
    doc: {
      version: 1, name: 'Subscription Billing Rules',
      fields: [
        { id: 'plan', name: 'plan', label: 'Plan', type: 'enum', enumValues: ['personal', 'business'], defaultValue: 'business' },
        { id: 'billingCycle', name: 'billingCycle', label: 'Billing Cycle', type: 'enum', enumValues: ['monthly', 'annual'], defaultValue: 'annual' },
        { id: 'taxId', name: 'taxId', label: 'Company Tax ID', type: 'string', defaultValue: '' },
        { id: 'billingEmail', name: 'billingEmail', label: 'Billing Email', type: 'string', defaultValue: '' },
      ],
      nodes: [
        { id: 'sb_c1', kind: 'condition', x: 20, y: 20, condition: { fieldId: 'plan', operator: 'equals', value: 'business' } },
        { id: 'sb_e1', kind: 'effect', x: 516, y: 20, effect: { effectType: 'required', message: 'Company plans need a tax ID' } },
        { id: 'sb_t1', kind: 'target', x: 764, y: 20, target: { fieldId: 'taxId' } },
        { id: 'sb_c2', kind: 'condition', x: 20, y: 180, condition: { fieldId: 'billingCycle', operator: 'equals', value: 'annual' } },
        { id: 'sb_e2', kind: 'effect', x: 516, y: 180, effect: { effectType: 'required', message: 'Annual subscriptions require a billing contact' } },
        { id: 'sb_t2', kind: 'target', x: 764, y: 180, target: { fieldId: 'billingEmail' } },
      ],
      edges: [
        { id: 'sbe1', fromNodeId: 'sb_c1', toNodeId: 'sb_e1' }, { id: 'sbe2', fromNodeId: 'sb_e1', toNodeId: 'sb_t1' },
        { id: 'sbe3', fromNodeId: 'sb_c2', toNodeId: 'sb_e2' }, { id: 'sbe4', fromNodeId: 'sb_e2', toNodeId: 'sb_t2' },
      ],
      testValues: { plan: 'business', billingCycle: 'annual', taxId: '', billingEmail: '' },
    },
  },
  {
    id: 'employee-onboarding',
    name: 'Employee Onboarding',
    description: 'Ask for work-permit details for international hires and an agency contact for contractors.',
    doc: {
      version: 1, name: 'Employee Onboarding Rules',
      fields: [
        { id: 'workLocation', name: 'workLocation', label: 'Work Location', type: 'enum', enumValues: ['domestic', 'international'], defaultValue: 'international' },
        { id: 'employmentType', name: 'employmentType', label: 'Employment Type', type: 'enum', enumValues: ['employee', 'contractor'], defaultValue: 'contractor' },
        { id: 'workPermitId', name: 'workPermitId', label: 'Work Permit ID', type: 'string', defaultValue: '' },
        { id: 'agencyContact', name: 'agencyContact', label: 'Agency Contact', type: 'string', defaultValue: '' },
      ],
      nodes: [
        { id: 'eo_c1', kind: 'condition', x: 20, y: 20, condition: { fieldId: 'workLocation', operator: 'equals', value: 'international' } },
        { id: 'eo_e1', kind: 'effect', x: 516, y: 20, effect: { effectType: 'required', message: 'International hires need permit details' } },
        { id: 'eo_t1', kind: 'target', x: 764, y: 20, target: { fieldId: 'workPermitId' } },
        { id: 'eo_c2', kind: 'condition', x: 20, y: 180, condition: { fieldId: 'employmentType', operator: 'equals', value: 'contractor' } },
        { id: 'eo_e2', kind: 'effect', x: 516, y: 180, effect: { effectType: 'required', message: 'Contractors need an agency contact' } },
        { id: 'eo_t2', kind: 'target', x: 764, y: 180, target: { fieldId: 'agencyContact' } },
      ],
      edges: [
        { id: 'eoe1', fromNodeId: 'eo_c1', toNodeId: 'eo_e1' }, { id: 'eoe2', fromNodeId: 'eo_e1', toNodeId: 'eo_t1' },
        { id: 'eoe3', fromNodeId: 'eo_c2', toNodeId: 'eo_e2' }, { id: 'eoe4', fromNodeId: 'eo_e2', toNodeId: 'eo_t2' },
      ],
      testValues: { workLocation: 'international', employmentType: 'contractor', workPermitId: '', agencyContact: '' },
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
  elseEffectType?: RuleEffectKind;
  elseSetValue?: string;
  elseMessage?: string;
  tags?: string[];
}

export type RulePatternId = 'conditional-required' | 'show-hide-else' | 'cross-field-range' | 'regex-format' | 'auto-default';

export interface RulePatternTemplate {
  id: RulePatternId;
  label: string;
  description: string;
}

export const RULE_PATTERN_TEMPLATES: RulePatternTemplate[] = [
  { id: 'conditional-required', label: 'Conditional Required', description: 'When field A matches, make field B required' },
  { id: 'show-hide-else', label: 'Show / Hide Toggle (Else)', description: 'When flag is true make field optional, else hide it' },
  { id: 'cross-field-range', label: 'Cross-Field Comparison', description: 'Flag error when end/total field is less than start/min field' },
  { id: 'regex-format', label: 'Format / Regex Check', description: 'Enforce a regex pattern when field is provided' },
  { id: 'auto-default', label: 'Auto-Set Default Value', description: 'Automatically populate target field when trigger is met' },
];

/** Builds a ready-to-wire QuickRuleSpec tailored to the user's current schema fields. */
export function buildRulePatternSpec(
  patternId: RulePatternId,
  fields: readonly RuleFieldDef[],
  preferredFieldId?: string | null
): QuickRuleSpec | null {
  if (fields.length === 0) return null;
  const primary = (preferredFieldId ? fields.find(f => f.id === preferredFieldId) : undefined) ?? fields[0];
  const secondary = fields.find(f => f.id !== primary.id) ?? primary;

  switch (patternId) {
    case 'conditional-required': {
      const boolOrEnum = fields.find(f => f.type === 'boolean' || (f.enumValues?.length ?? 0) > 0) ?? primary;
      const tgt = fields.find(f => f.id !== boolOrEnum.id) ?? secondary;
      return {
        sourceFieldId: boolOrEnum.id,
        operator: boolOrEnum.type === 'boolean' ? 'isTrue' : 'equals',
        value: boolOrEnum.enumValues?.[0] ?? '',
        effectType: 'required',
        targetFieldId: tgt.id,
        message: `${tgt.label} is required when ${boolOrEnum.label} is set.`,
      };
    }
    case 'show-hide-else': {
      const toggle = fields.find(f => f.type === 'boolean') ?? primary;
      const tgt = fields.find(f => f.id !== toggle.id) ?? secondary;
      return {
        sourceFieldId: toggle.id,
        operator: toggle.type === 'boolean' ? 'isTrue' : 'isNotEmpty',
        value: '',
        effectType: 'optional',
        elseEffectType: 'hidden',
        targetFieldId: tgt.id,
      };
    }
    case 'cross-field-range': {
      const dates = fields.filter(f => f.type === 'date' || f.type === 'datetime' || f.type === 'time');
      const nums = fields.filter(f => f.type === 'number' || f.type === 'integer' || f.type === 'decimal');
      const pair = dates.length >= 2 ? dates : nums.length >= 2 ? nums : [primary, secondary];
      const startF = pair[0];
      const endF = pair[1] ?? pair[0];
      return {
        sourceFieldId: endF.id,
        operator: 'lt',
        value: '',
        compareMode: 'field',
        compareFieldId: startF.id,
        effectType: 'customError',
        setValue: `${endF.label} cannot be less than ${startF.label}`,
        message: `{label} cannot be less than {otherLabel}.`,
        targetFieldId: endF.id,
      };
    }
    case 'regex-format': {
      const strF = fields.find(f => f.type === 'string' && f.id !== primary.id) ?? fields.find(f => f.type === 'string') ?? primary;
      return {
        sourceFieldId: strF.id,
        operator: 'isNotEmpty',
        value: '',
        effectType: 'pattern',
        setValue: '^[A-Z0-9-]{3,}$',
        message: `${strF.label} must contain 3+ uppercase letters/digits.`,
        targetFieldId: strF.id,
      };
    }
    case 'auto-default': {
      const trig = fields.find(f => f.type === 'boolean') ?? primary;
      const tgt = fields.find(f => f.id !== trig.id) ?? secondary;
      const defVal = tgt.enumValues?.[0] ?? (tgt.type === 'boolean' ? 'true' : tgt.type === 'number' || tgt.type === 'integer' ? '1' : 'AUTO');
      return {
        sourceFieldId: trig.id,
        operator: trig.type === 'boolean' ? 'isTrue' : 'isNotEmpty',
        value: '',
        effectType: 'setValue',
        setValue: defVal,
        targetFieldId: tgt.id,
      };
    }
  }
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
    const betweenMatch = condClause.match(/\bbetween\s+['"]?([^\s'"]+)['"]?\s+(?:and|to|\.\.)\s+['"]?([^\s'"]+)['"]?$/i)
      || condClause.match(/\bbetween\s+['"]?(.+?\.\..+?)['"]?$/i);
    const lenMatch = condClause.match(/\blength\s*(>|>=|<|<=|is\s+(?:greater|more)\s+than|is\s+less\s+than)\s*(-?\d+)\s*$/i);
    const regexMatch = condClause.match(/\bmatches(?:\s+regex)?\s+\/?(.+?)\/?$/i);
    const listMatch = condClause.match(/(?:\bis\s+not\s+one\s+of\b|\bnot\s+in\b|\bis\s+one\s+of\b|\bin\b)\s*\[?(.+?)\]?$/i);
    const strMatch = condClause.match(/(?:\bstarts\s+with\b|\bends\s+with\b|\bdoes\s+not\s+contain\b|\bdoesn't\s+contain\b|\bnot\s+contains?\b)\s*['"]?(.+?)['"]?$/i);
    if (betweenMatch) {
      operator = 'between';
      value = betweenMatch.length >= 3 && betweenMatch[2] ? `${betweenMatch[1].trim()}..${betweenMatch[2].trim()}` : betweenMatch[1].trim();
    } else if (lenMatch) {
      const tok = lenMatch[1].toLowerCase();
      operator = tok.includes('<') || tok.includes('less') ? 'lengthLt' : 'lengthGt';
      value = lenMatch[2].trim();
    } else if (regexMatch) {
      operator = 'matchesRegex';
      value = regexMatch[1].trim();
    } else if (listMatch) {
      const tok = listMatch[0].toLowerCase();
      operator = tok.includes('not') ? 'notIn' : 'in';
      value = listMatch[1].replace(/\]$/, '').trim();
    } else if (strMatch) {
      const tok = strMatch[0].toLowerCase();
      operator = tok.startsWith('starts') ? 'startsWith' : tok.startsWith('ends') ? 'endsWith' : 'notContains';
      value = strMatch[1].trim();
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

  // Protect `between X and Y` from splitting on `and`
  const protectedCond = condClause.replace(/(\bbetween\s+\S+)\s+and\s+(\S+)/gi, '$1..$2');
  const hasOr = /\s+or\s+/i.test(protectedCond);
  const combinator: RuleGroupCombinator = hasOr ? 'OR' : 'AND';
  const subClauses = protectedCond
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
  if (/\b(?:read\s*-?\s*only|readonly)\b/i.test(actionClause)) {
    effectType = 'readonly';
  } else if (/\b(?:disabled?|locked)\b/i.test(actionClause)) {
    effectType = 'disabled';
  } else if (/\b(?:hidden|hide)\b/i.test(actionClause)) {
    effectType = 'hidden';
  } else if (/\boptional\b/i.test(actionClause)) {
    effectType = 'optional';
  } else if (/\b(?:clear|reset|empty)\b/i.test(actionClause)) {
    effectType = 'clearValue';
  } else if (/\b(?:warn(?:ing)?)\b/i.test(actionClause)) {
    effectType = 'warning';
    setValue = actionClause.replace(/^.*?\bwarn(?:ing)?\s*(?::|with)?\s*/i, '').trim() || 'Check this field';
  } else if (/\b(?:error|fail|reject|invalid)\b/i.test(actionClause)) {
    effectType = 'customError';
    setValue = actionClause.replace(/^.*?(?:error|fail|reject|invalid)\s*(?::|with)?\s*/i, '').trim() || 'Rule validation failed';
  } else if (/\bmin(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i.test(actionClause)) {
    effectType = 'minLength';
    setValue = actionClause.match(/\bmin(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i)?.[1] ?? '1';
  } else if (/\bmax(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i.test(actionClause)) {
    effectType = 'maxLength';
    setValue = actionClause.match(/\bmax(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i)?.[1] ?? '50';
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

  const needsVal = ['setValue', 'min', 'max', 'minLength', 'maxLength', 'pattern', 'customError', 'warning'].includes(spec.effectType);
  const elseNeedsVal = spec.elseEffectType
    ? ['setValue', 'min', 'max', 'minLength', 'maxLength', 'pattern', 'customError', 'warning'].includes(spec.elseEffectType)
    : false;
  addedNodes.push({
    id: effectId,
    kind: 'effect',
    x: 516,
    y: midY,
    effect: {
      effectType: spec.effectType,
      ...(needsVal ? { setValue: spec.setValue ?? '' } : {}),
      message:
        spec.effectType === 'customError'
          ? (spec.message || spec.setValue || 'Rule failed')
          : spec.effectType === 'warning'
            ? (spec.message || spec.setValue || 'Check value')
            : (spec.message ?? ''),
      enabled: true,
      priority: 100,
      ...(spec.elseEffectType ? { elseEffectType: spec.elseEffectType } : {}),
      ...(spec.elseEffectType && elseNeedsVal ? { elseSetValue: spec.elseSetValue ?? '' } : {}),
      ...(spec.elseMessage ? { elseMessage: spec.elseMessage } : {}),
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
  const tighteningEffects = new Set<RuleEffectKind>(['required', 'min', 'max', 'minLength', 'maxLength', 'pattern', 'customError']);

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
