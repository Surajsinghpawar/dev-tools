import { convertJsonKeys } from '../json-converter/json-converter.util';
import { getSafeStorage } from './clipboard';
import { inferTypeScriptTypeFromValue } from './json-tree.util';
import { sortKeysDeep } from './text-metrics.util';

export type PipelineStepKind =
  | 'clean-json'
  | 'keys-camel'
  | 'keys-snake'
  | 'keys-pascal'
  | 'flatten-json'
  | 'sort-keys'
  | 'json-to-csv'
  | 'json-to-ts'
  | 'minify-json';

export interface PipelineStepDef {
  id: PipelineStepKind;
  label: string;
  desc: string;
}

export interface PipelineRecipe {
  id: string;
  name: string;
  steps: PipelineStepKind[];
  builtin?: boolean;
}

export const PIPELINE_STEP_DEFS: PipelineStepDef[] = [
  { id: 'clean-json', label: 'Clean JSON', desc: 'Strip null values, empty strings, and empty {} / []' },
  { id: 'keys-camel', label: 'Keys → camelCase', desc: 'Recursively convert object keys to camelCase' },
  { id: 'keys-snake', label: 'Keys → snake_case', desc: 'Recursively convert object keys to snake_case' },
  { id: 'keys-pascal', label: 'Keys → PascalCase', desc: 'Recursively convert object keys to PascalCase' },
  { id: 'flatten-json', label: 'Flatten JSON', desc: 'Flatten nested objects to dot-separated keys' },
  { id: 'sort-keys', label: 'Sort Keys', desc: 'Alphabetize object keys recursively' },
  { id: 'json-to-csv', label: 'JSON → CSV', desc: 'Serialize flat JSON rows into RFC 4180 CSV' },
  { id: 'json-to-ts', label: 'JSON → TypeScript', desc: 'Infer TypeScript interfaces from JSON' },
  { id: 'minify-json', label: 'Minify JSON', desc: 'Remove unnecessary whitespace from JSON' },
];

export const BUILTIN_PIPELINE_RECIPES: PipelineRecipe[] = [
  {
    id: 'clean-flatten-csv',
    name: 'Clean JSON → Flatten → CSV',
    steps: ['clean-json', 'flatten-json', 'json-to-csv'],
    builtin: true,
  },
  {
    id: 'camel-sort-ts',
    name: 'Clean → camelCase → Sort → TypeScript',
    steps: ['clean-json', 'keys-camel', 'sort-keys', 'json-to-ts'],
    builtin: true,
  },
  {
    id: 'snake-flatten',
    name: 'snake_case Keys → Flatten JSON',
    steps: ['keys-snake', 'flatten-json'],
    builtin: true,
  },
];

const RECIPES_STORAGE_KEY = 'dev-tools-custom-recipes-v1';

function cleanValueDeep(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val
      .map(cleanValueDeep)
      .filter(v => !(v === null || v === '' || (Array.isArray(v) && v.length === 0) || (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0)));
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const cleaned = cleanValueDeep(v);
      const isEmptyArr = Array.isArray(cleaned) && cleaned.length === 0;
      const isEmptyObj = Boolean(cleaned && typeof cleaned === 'object' && !Array.isArray(cleaned) && Object.keys(cleaned).length === 0);
      if (cleaned !== null && cleaned !== '' && cleaned !== undefined && !isEmptyArr && !isEmptyObj) {
        out[k] = cleaned;
      }
    }
    return out;
  }
  return val;
}

function flattenSingleObject(obj: Record<string, unknown>, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenSingleObject(v as Record<string, unknown>, key));
    } else if (Array.isArray(v)) {
      v.forEach((item, idx) => {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          Object.assign(out, flattenSingleObject(item as Record<string, unknown>, `${key}[${idx}]`));
        } else {
          out[`${key}[${idx}]`] = item;
        }
      });
    } else {
      out[key] = v;
    }
  }
  return out;
}

function flattenJsonValue(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map(item => (item && typeof item === 'object' && !Array.isArray(item) ? flattenSingleObject(item as Record<string, unknown>) : item));
  }
  if (val && typeof val === 'object') {
    return flattenSingleObject(val as Record<string, unknown>);
  }
  return val;
}

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function jsonToCsv(val: unknown): string {
  const rows: Record<string, unknown>[] = Array.isArray(val)
    ? val.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r)))
    : val && typeof val === 'object'
      ? [val as Record<string, unknown>]
      : [];
  if (rows.length === 0) throw new Error('JSON → CSV requires an object or array of objects');
  const headers = Array.from(new Set(rows.flatMap(r => Object.keys(r))));
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(headers.map(h => escapeCsvCell(r[h])).join(','));
  }
  return lines.join('\n');
}

export interface PipelineRunResult {
  output: string;
  outputKind: 'json' | 'csv' | 'typescript';
  trace: Array<{ step: PipelineStepKind; label: string }>;
}

/** Executes a multi-step transform pipeline purely client-side and returns the final formatted output. */
export function runPipelineSteps(rawInput: string, steps: readonly PipelineStepKind[]): PipelineRunResult {
  if (!rawInput.trim()) throw new Error('Enter JSON input first to run the pipeline.');
  if (steps.length === 0) throw new Error('Add at least one pipeline step.');

  let currentText = rawInput;
  let currentVal: unknown = JSON.parse(rawInput);
  let outputKind: 'json' | 'csv' | 'typescript' = 'json';
  const trace: Array<{ step: PipelineStepKind; label: string }> = [];

  for (const step of steps) {
    const label = PIPELINE_STEP_DEFS.find(s => s.id === step)?.label ?? step;
    if (outputKind !== 'json') {
      throw new Error(`Step "${label}" requires JSON input, but previous step emitted ${outputKind.toUpperCase()}.`);
    }

    switch (step) {
      case 'clean-json':
        currentVal = cleanValueDeep(currentVal);
        currentText = JSON.stringify(currentVal, null, 2);
        break;
      case 'keys-camel':
      case 'keys-snake':
      case 'keys-pascal': {
        const mode = step === 'keys-camel' ? 'camel' : step === 'keys-snake' ? 'snake' : 'pascal';
        const res = convertJsonKeys(currentVal, { caseMode: mode, deep: true, acronymMode: 'preserve', ignoreKeys: [] });
        currentVal = res.converted;
        currentText = res.outputJson;
        break;
      }
      case 'flatten-json':
        currentVal = flattenJsonValue(currentVal);
        currentText = JSON.stringify(currentVal, null, 2);
        break;
      case 'sort-keys':
        currentVal = sortKeysDeep(currentVal);
        currentText = JSON.stringify(currentVal, null, 2);
        break;
      case 'minify-json':
        currentText = JSON.stringify(currentVal);
        break;
      case 'json-to-csv':
        currentText = jsonToCsv(currentVal);
        outputKind = 'csv';
        break;
      case 'json-to-ts':
        currentText = inferTypeScriptTypeFromValue(Array.isArray(currentVal) && currentVal.length > 0 ? currentVal[0] : currentVal, 'PipelineModel');
        outputKind = 'typescript';
        break;
    }
    trace.push({ step, label });
  }

  return { output: currentText, outputKind, trace };
}

export function readCustomRecipes(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): PipelineRecipe[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECIPES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is PipelineRecipe =>
        Boolean(r && typeof r.id === 'string' && typeof r.name === 'string' && Array.isArray(r.steps))
    );
  } catch {
    return [];
  }
}

export function writeCustomRecipes(recipes: PipelineRecipe[], storage: Pick<Storage, 'setItem'> | null = getSafeStorage()): void {
  try {
    storage?.setItem(RECIPES_STORAGE_KEY, JSON.stringify(recipes));
  } catch {
    // Ignore storage quota errors.
  }
}
