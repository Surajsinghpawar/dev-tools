import {
  buildPlainEnglishRuleList,
  createQuickRuleTriplet,
  indexValidationRuleGraph,
  QuickRuleSpec,
  RuleFieldDef,
  RuleGraphIndex,
  SavedTestScenario,
  ValidationEvalResult,
  ValidationRuleDocument,
} from './validation-rules.util';

export type ExtraExportTarget = 'zod' | 'yup' | 'json-schema';

export interface RulePackTemplate {
  id: 'date-range' | 'address-zip' | 'b2b-tax' | 'discount-approval' | 'file-upload';
  name: string;
  description: string;
  tag: string;
}

export const RULE_PACK_TEMPLATES: readonly RulePackTemplate[] = [
  { id: 'date-range', name: 'Date Range (start ≤ end)', description: 'Flag an error when end date/total is less than start.', tag: 'range' },
  { id: 'address-zip', name: 'Address / Postal Required', description: 'Require a target field when a trigger field is filled.', tag: 'address' },
  { id: 'b2b-tax', name: 'B2B Tax / VAT ID', description: 'Require a tax/code field when a boolean or enum flag matches.', tag: 'tax' },
  { id: 'discount-approval', name: 'High Value Approval', description: 'Warn or require review when a numeric field exceeds a threshold.', tag: 'approval' },
  { id: 'file-upload', name: 'Min/Max Length Guard', description: 'Enforce a minimum length when a primary string field is non-empty.', tag: 'validation' },
];

export interface SavedRuleLibraryEntry {
  id: string;
  name: string;
  savedAt: string;
  doc: ValidationRuleDocument;
}

export interface VisualRuleDiffItem {
  id: string;
  status: 'added' | 'removed' | 'changed' | 'priority';
  title: string;
  detail: string;
}

export interface FieldImpactSummary {
  fieldId: string;
  fieldLabel: string;
  conditionNodeIds: string[];
  targetNodeIds: string[];
  effectNodeIds: string[];
  ruleCount: number;
  targetCount: number;
}

const LIBRARY_STORAGE_KEY = 'vr-saved-library';
const QUICK_RECENT_STORAGE_KEY = 'vr-quick-recent';

function pickField(fields: RuleFieldDef[], pattern: RegExp, fallbackIdx = 0): RuleFieldDef | undefined {
  return fields.find(f => pattern.test(`${f.id} ${f.name} ${f.label}`)) ?? fields[fallbackIdx] ?? fields[0];
}

/** Builds a ready QuickRuleSpec pack mapped to the user's current schema fields. */
export function appendRulePack(
  doc: ValidationRuleDocument,
  packId: RulePackTemplate['id'],
  nextId: () => string
): { doc: ValidationRuleDocument; addedEffectIds: string[]; label: string } {
  const fields = doc.fields;
  if (fields.length === 0) return { doc, addedEffectIds: [], label: 'Add at least one field first.' };

  const specs: QuickRuleSpec[] = [];
  const meta = RULE_PACK_TEMPLATES.find(p => p.id === packId)!;

  if (packId === 'date-range') {
    const start = pickField(fields, /start|from|min|begin/i, 0)!;
    const end = pickField(fields, /end|to|max|submitted|total/i, fields.length > 1 ? 1 : 0)!;
    specs.push({
      sourceFieldId: end.id,
      operator: 'lt',
      value: '0',
      compareMode: 'field',
      compareFieldId: start.id,
      effectType: 'customError',
      setValue: `${end.label} cannot be less than ${start.label}.`,
      targetFieldId: end.id,
    });
  } else if (packId === 'address-zip') {
    const trigger = pickField(fields, /country|address|city|promo|code/i, 0)!;
    const target = pickField(fields, /zip|postal|state|region|discount/i, fields.length > 1 ? 1 : 0)!;
    specs.push({
      sourceFieldId: trigger.id,
      operator: 'isNotEmpty',
      value: '',
      effectType: 'required',
      targetFieldId: target.id,
    });
  } else if (packId === 'b2b-tax') {
    const flag = fields.find(f => f.type === 'boolean' || (f.type === 'enum' && f.enumValues?.length)) ?? fields[0];
    const tax = pickField(fields, /tax|vat|ein|company|org|code/i, fields.length > 1 ? 1 : 0)!;
    specs.push({
      sourceFieldId: flag.id,
      operator: flag.type === 'boolean' ? 'isTrue' : flag.enumValues?.length ? 'equals' : 'isNotEmpty',
      value: flag.type === 'enum' && flag.enumValues?.length ? flag.enumValues[0] : '',
      effectType: 'required',
      targetFieldId: tax.id,
    });
  } else if (packId === 'discount-approval') {
    const num = fields.find(f => f.type === 'number' || f.type === 'integer') ?? fields[0];
    const target = fields.find(f => f.id !== num.id) ?? num;
    specs.push({
      sourceFieldId: num.id,
      operator: 'gt',
      value: '100',
      effectType: 'warning',
      setValue: `High ${num.label} (> 100) requires manager review.`,
      targetFieldId: target.id,
    });
  } else {
    const str = fields.find(f => f.type === 'string') ?? fields[0];
    specs.push({
      sourceFieldId: str.id,
      operator: 'isNotEmpty',
      value: '',
      effectType: 'minLength',
      setValue: '4',
      targetFieldId: str.id,
    });
  }

  let cur = doc;
  const addedEffectIds: string[] = [];
  for (const spec of specs) {
    const created = createQuickRuleTriplet(cur, spec, nextId);
    const taggedNodes = created.doc.nodes.map(n =>
      n.id === created.ids.effectId && n.effect
        ? { ...n, effect: { ...n.effect, tags: Array.from(new Set([...(n.effect.tags ?? []), meta.tag])) } }
        : n
    );
    cur = { ...created.doc, nodes: taggedNodes };
    addedEffectIds.push(created.ids.effectId);
  }
  return { doc: cur, addedEffectIds, label: `Added pack: ${meta.name}` };
}

/** Computes which conditions, effects, and targets are impacted by a schema field. */
export function computeFieldImpact(
  doc: ValidationRuleDocument,
  fieldId: string,
  graph?: RuleGraphIndex
): FieldImpactSummary {
  const field = doc.fields.find(f => f.id === fieldId);
  const g = graph ?? indexValidationRuleGraph(doc);
  const conditionNodeIds = doc.nodes
    .filter(n => n.kind === 'condition' && (n.condition?.fieldId === fieldId || n.condition?.compareFieldId === fieldId))
    .map(n => n.id);
  const targetNodeIds = doc.nodes
    .filter(n => n.kind === 'target' && n.target?.fieldId === fieldId)
    .map(n => n.id);

  // Walk downstream from matching conditions to find affected effects & targets.
  const effectSet = new Set<string>();
  const targetSet = new Set<string>(targetNodeIds);
  const seen = new Set<string>(conditionNodeIds);
  const queue = [...conditionNodeIds];
  while (queue.length > 0) {
    const curId = queue.shift()!;
    for (const nextId of g.outgoingBySource.get(curId) ?? []) {
      const next = g.nodeById.get(nextId);
      if (!next || seen.has(next.id)) continue;
      seen.add(next.id);
      if (next.kind === 'effect') effectSet.add(next.id);
      if (next.kind === 'target') targetSet.add(next.id);
      queue.push(next.id);
    }
  }
  // Also include effects feeding directly into target nodes for this field.
  for (const tid of targetNodeIds) {
    for (const prevId of g.incomingByTarget.get(tid) ?? []) {
      const prev = g.nodeById.get(prevId);
      if (prev?.kind === 'effect') effectSet.add(prev.id);
    }
  }

  return {
    fieldId,
    fieldLabel: field?.label ?? fieldId,
    conditionNodeIds,
    targetNodeIds,
    effectNodeIds: Array.from(effectSet),
    ruleCount: effectSet.size,
    targetCount: targetSet.size,
  };
}

/** Extracts sorted unique tags across all effect nodes. */
export function getDocTags(doc: ValidationRuleDocument): string[] {
  const tags = new Set<string>();
  for (const n of doc.nodes) {
    for (const t of n.effect?.tags ?? []) {
      const clean = t.trim();
      if (clean) tags.add(clean);
    }
  }
  return Array.from(tags).sort((a, b) => a.localeCompare(b));
}

export function parseTagInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[,;\s]+/)
        .map(t => t.trim().toLowerCase())
        .filter(Boolean)
    )
  );
}

/** Auto-generates boundary test scenarios from conditions and field types. */
export function generateBoundaryScenarios(
  doc: ValidationRuleDocument,
  maxScenarios = 10
): SavedTestScenario[] {
  const baseValues: Record<string, unknown> = { ...doc.testValues };
  for (const f of doc.fields) {
    if (baseValues[f.id] !== undefined) continue;
    baseValues[f.id] = f.type === 'boolean' ? false : f.type === 'number' || f.type === 'integer' || f.type === 'decimal' ? 0 : '';
  }

  const candidates: Array<{ name: string; values: Record<string, unknown> }> = [];
  const seenSig = new Set<string>();
  const existingSigs = new Set((doc.scenarios ?? []).map(s => JSON.stringify(s.values)));

  const push = (name: string, patch: Record<string, unknown>) => {
    if (candidates.length >= maxScenarios) return;
    const values = { ...baseValues, ...patch };
    const sig = JSON.stringify(values);
    if (seenSig.has(sig) || existingSigs.has(sig)) return;
    seenSig.add(sig);
    candidates.push({ name, values });
  };

  for (const node of doc.nodes) {
    if (node.kind !== 'condition' || !node.condition) continue;
    const f = doc.fields.find(fld => fld.id === node.condition!.fieldId);
    if (!f) continue;
    const val = node.condition.value;
    const op = node.condition.operator;

    if (op === 'isTrue' || op === 'isFalse' || f.type === 'boolean') {
      push(`${f.label} = true`, { [f.id]: true });
      push(`${f.label} = false`, { [f.id]: false });
    } else if (f.type === 'enum' && f.enumValues?.length) {
      for (const opt of f.enumValues.slice(0, 3)) {
        push(`${f.label} = ${opt}`, { [f.id]: opt });
      }
    } else if ((f.type === 'number' || f.type === 'integer') && Number.isFinite(Number(val))) {
      const num = Number(val);
      push(`${f.label} = ${num}`, { [f.id]: num });
      push(`${f.label} > ${num}`, { [f.id]: num + 1 });
      push(`${f.label} < ${num}`, { [f.id]: Math.max(0, num - 1) });
    } else if (op === 'isNotEmpty' || op === 'isEmpty') {
      push(`${f.label} filled`, { [f.id]: 'SAMPLE-123' });
      push(`${f.label} empty`, { [f.id]: '' });
    } else if (val) {
      push(`${f.label} = ${val.slice(0, 12)}`, { [f.id]: val });
      push(`${f.label} empty`, { [f.id]: '' });
    }
  }

  return candidates.map((c, idx) => ({
    id: `auto-sc-${Date.now()}-${idx}`,
    name: c.name,
    values: c.values,
  }));
}

/** Builds a structured added/removed/changed/priority diff between two rule sets. */
export function buildVisualRuleDiff(
  baseDoc: ValidationRuleDocument,
  curDoc: ValidationRuleDocument,
  baseEval: ValidationEvalResult,
  curEval: ValidationEvalResult
): VisualRuleDiffItem[] {
  const baseList = buildPlainEnglishRuleList(baseDoc, baseEval);
  const curList = buildPlainEnglishRuleList(curDoc, curEval);
  const baseById = new Map(baseList.map(r => [r.effectNodeId, r]));
  const curById = new Map(curList.map(r => [r.effectNodeId, r]));
  const items: VisualRuleDiffItem[] = [];

  for (const r of curList) {
    const prev = baseById.get(r.effectNodeId);
    if (!prev) {
      items.push({ id: `add-${r.id}`, status: 'added', title: `Added: ${r.effectType} ${r.targetFieldLabel}`, detail: r.sentence });
      continue;
    }
    const baseEff = baseDoc.nodes.find(n => n.id === r.effectNodeId)?.effect;
    const curEff = curDoc.nodes.find(n => n.id === r.effectNodeId)?.effect;
    if (prev.sentence !== r.sentence) {
      items.push({ id: `chg-${r.id}`, status: 'changed', title: `Changed: ${r.effectType} ${r.targetFieldLabel}`, detail: `${prev.sentence}  →  ${r.sentence}` });
    } else if ((baseEff?.priority ?? 100) !== (curEff?.priority ?? 100)) {
      items.push({
        id: `pri-${r.id}`,
        status: 'priority',
        title: `Priority shifted: ${r.targetFieldLabel}`,
        detail: `P${baseEff?.priority ?? 100} → P${curEff?.priority ?? 100} (${r.effectType})`,
      });
    } else if ((baseEff?.enabled !== false) !== (curEff?.enabled !== false)) {
      items.push({
        id: `mut-${r.id}`,
        status: 'changed',
        title: `${curEff?.enabled === false ? 'Muted' : 'Unmuted'}: ${r.targetFieldLabel}`,
        detail: r.sentence,
      });
    }
  }
  for (const r of baseList) {
    if (!curById.has(r.effectNodeId)) {
      items.push({ id: `rem-${r.id}`, status: 'removed', title: `Removed: ${r.effectType} ${r.targetFieldLabel}`, detail: r.sentence });
    }
  }
  return items;
}

/** Exports the rule set to Zod, Yup, or JSON Schema Draft 2020-12 (if/then/else). */
export function generateSchemaExportCode(
  doc: ValidationRuleDocument,
  target: ExtraExportTarget,
  evalRes: ValidationEvalResult
): string {
  const rules = buildPlainEnglishRuleList(doc, evalRes);

  if (target === 'json-schema') {
    const properties: Record<string, Record<string, unknown>> = {};
    const required: string[] = [];
    for (const f of doc.fields) {
      const prop: Record<string, unknown> = {
        type: f.type === 'integer' ? 'integer' : f.type === 'number' || f.type === 'decimal' ? 'number' : f.type === 'boolean' ? 'boolean' : f.type === 'array' ? 'array' : f.type === 'object' ? 'object' : 'string',
        title: f.label,
      };
      if (f.type === 'enum' && f.enumValues?.length) prop['enum'] = f.enumValues;
      if (/email/i.test(f.name)) prop['format'] = 'email';
      if (f.type === 'date') prop['format'] = 'date';
      if (f.type === 'datetime') prop['format'] = 'date-time';
      if (f.type === 'guid') prop['format'] = 'uuid';
      properties[f.name] = prop;
      if (f.required) required.push(f.name);
    }
    const allOf = rules.map(r => ({
      description: r.sentence,
      if: { properties: {} },
      then: r.effectType === 'required'
        ? { required: [doc.fields.find(f => f.id === r.targetFieldId)?.name ?? r.targetFieldId] }
        : { properties: {} },
    }));
    return JSON.stringify(
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        title: doc.name,
        type: 'object',
        properties,
        ...(required.length ? { required } : {}),
        ...(allOf.length ? { allOf } : {}),
      },
      null,
      2
    );
  }

  if (target === 'zod') {
    const lines = doc.fields.map(f => {
      let base = f.type === 'number' || f.type === 'integer' || f.type === 'decimal'
        ? 'z.number()'
        : f.type === 'boolean'
          ? 'z.boolean()'
          : f.type === 'enum' && f.enumValues?.length
            ? `z.enum([${f.enumValues.map(v => JSON.stringify(v)).join(', ')}])`
            : /email/i.test(f.name)
              ? 'z.string().email()'
              : 'z.string()';
      if (!f.required) base += '.optional()';
      return `  ${f.name}: ${base},`;
    });
    const ruleComments = rules.map(r => `  // ${r.sentence}`).join('\n');
    return `import { z } from 'zod';\n\nexport const schema = z.object({\n${lines.join('\n')}\n}).superRefine((data, ctx) => {\n${ruleComments || '  // Add conditional checks here'}\n});\n`;
  }

  const yupLines = doc.fields.map(f => {
    let base = f.type === 'number' || f.type === 'integer' || f.type === 'decimal'
      ? 'Yup.number()'
      : f.type === 'boolean'
        ? 'Yup.boolean()'
        : /email/i.test(f.name)
          ? 'Yup.string().email()'
          : 'Yup.string()';
    if (f.type === 'enum' && f.enumValues?.length) {
      base += `.oneOf([${f.enumValues.map(v => JSON.stringify(v)).join(', ')}])`;
    }
    if (f.required) base += '.required()';
    return `  ${f.name}: ${base},`;
  });
  const yupNotes = rules.map(r => `// ${r.sentence}`).join('\n');
  return `import * as Yup from 'yup';\n\n${yupNotes ? yupNotes + '\n\n' : ''}export const schema = Yup.object({\n${yupLines.join('\n')}\n});\n`;
}

export function loadSavedLibrary(): SavedRuleLibraryEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(e => e && typeof e.id === 'string' && e.doc) : [];
  } catch {
    return [];
  }
}

export function persistSavedLibrary(entries: SavedRuleLibraryEntry[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(entries.slice(0, 25)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadQuickRecentPhrases(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(QUICK_RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function saveQuickRecentPhrase(phrase: string, current: string[]): string[] {
  const clean = phrase.trim();
  if (!clean) return current;
  const next = [clean, ...current.filter(p => p !== clean)].slice(0, 6);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(QUICK_RECENT_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function serializeLibraryBundle(entries: SavedRuleLibraryEntry[]): string {
  return JSON.stringify({ kind: 'vr-rules-bundle', version: 1, entries }, null, 2);
}

export function parseLibraryBundle(raw: string): SavedRuleLibraryEntry[] {
  const parsed = JSON.parse(raw) as { kind?: string; entries?: unknown };
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.entries) ? parsed.entries : [];
  return list.filter((e): e is SavedRuleLibraryEntry => Boolean(e && typeof e === 'object' && 'doc' in e && 'name' in e));
}
