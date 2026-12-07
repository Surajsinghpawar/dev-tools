export type CaseMode =
  | 'pascal'
  | 'camel'
  | 'snake'
  | 'upper_snake'
  | 'kebab'
  | 'train'
  | 'dot'
  | 'title';

export type AcronymMode = 'preserve' | 'normalize';

export interface KeyConverterOptions {
  caseMode: CaseMode;
  deep: boolean;
  acronymMode: AcronymMode;
  ignoreKeys: readonly string[];
}

export interface KeyCollision {
  path: string;
  targetKey: string;
  sourceKeys: string[];
}

export interface KeyConversionResult {
  converted: unknown;
  outputJson: string;
  totalKeys: number;
  renamedCount: number;
  ignoredCount: number;
  collisions: KeyCollision[];
  renamedKeyFlags: boolean[];
}

import {
  computeEditorMetrics,
  formatBytes,
  parseJsonWithLocation,
  repairRelaxedJson,
} from '../shared/text-metrics.util';

export {
  computeEditorMetrics,
  formatBytes,
  parseJsonWithLocation,
  repairRelaxedJson,
};
export type {
  EditorMetrics,
  JsonParseErrorInfo,
  JsonParseResult,
} from '../shared/text-metrics.util';

const KNOWN_ACRONYMS = new Set([
  'ID', 'IDS', 'URL', 'URLS', 'URI', 'URIS', 'API', 'APIS',
  'SQL', 'TSQL', 'HTML', 'CSS', 'SCSS', 'JSON', 'XML', 'YAML', 'CSV',
  'JWT', 'UUID', 'GUID', 'HTTP', 'HTTPS', 'IP', 'CIDR', 'SSL', 'TLS',
  'PEM', 'JWK', 'UI', 'UX', 'DTO', 'DB', 'CPU', 'RAM', 'UTC', 'ISO',
  'OK', 'OS', 'IO', 'PK', 'FK', 'SP', 'VAT', 'SSN', 'PIN', 'PDF', 'SVG', 'PNG'
]);

export function parseIgnoreList(raw: string): string[] {
  return raw
    .split(/[,\s]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

export function splitKeyWords(key: string): string[] {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[\s_\-./]+/)
    .filter(Boolean);
}

function capitalizeWord(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function isAcronymToken(word: string, hasMixedCase: boolean): boolean {
  const upper = word.toUpperCase();
  if (KNOWN_ACRONYMS.has(upper)) return true;
  if (!hasMixedCase) return false;
  return word.length >= 2 && word === upper && /[A-Z]{2,}/.test(word);
}

export function transformKey(
  key: string,
  mode: CaseMode,
  acronymMode: AcronymMode = 'normalize'
): string {
  const words = splitKeyWords(key);
  if (words.length === 0) return key;

  const hasMixedCase = /[a-z]/.test(key) && /[A-Z]/.test(key);
  const preserveAcronym = (w: string) =>
    acronymMode === 'preserve' && isAcronymToken(w, hasMixedCase);

  switch (mode) {
    case 'pascal':
      return words
        .map(w => (preserveAcronym(w) ? w.toUpperCase() : capitalizeWord(w)))
        .join('');
    case 'camel':
      return words
        .map((w, i) => {
          if (i === 0) return w.toLowerCase();
          return preserveAcronym(w) ? w.toUpperCase() : capitalizeWord(w);
        })
        .join('');
    case 'snake':
      return words.map(w => w.toLowerCase()).join('_');
    case 'upper_snake':
      return words.map(w => w.toUpperCase()).join('_');
    case 'kebab':
      return words.map(w => w.toLowerCase()).join('-');
    case 'train':
      return words
        .map(w => (preserveAcronym(w) ? w.toUpperCase() : capitalizeWord(w)))
        .join('-');
    case 'dot':
      return words.map(w => w.toLowerCase()).join('.');
    case 'title':
      return words
        .map(w => (preserveAcronym(w) ? w.toUpperCase() : capitalizeWord(w)))
        .join(' ');
  }
}

export function convertJsonKeys(input: unknown, options: KeyConverterOptions): KeyConversionResult {
  const ignoreSet = new Set(options.ignoreKeys);
  const collisions: KeyCollision[] = [];
  const renamedMaps = new WeakMap<object, Map<string, boolean>>();
  let totalKeys = 0;
  let ignoredCount = 0;

  const walk = (node: unknown, path: string, depth: number): unknown => {
    if (Array.isArray(node)) {
      return node.map((item, idx) => walk(item, `${path}[${idx}]`, depth));
    }

    if (node && typeof node === 'object') {
      const shouldConvertHere = options.deep || depth === 0;
      const result: Record<string, unknown> = {};
      const keyRenameMap = new Map<string, boolean>();
      const sourcesByTarget = new Map<string, string[]>();

      for (const [origKey, val] of Object.entries(node)) {
        const isIgnored = shouldConvertHere && ignoreSet.has(origKey);
        const targetKey = !shouldConvertHere || isIgnored
          ? origKey
          : transformKey(origKey, options.caseMode, options.acronymMode);

        if (shouldConvertHere) {
          totalKeys++;
          if (isIgnored) ignoredCount++;

          const sources = sourcesByTarget.get(targetKey) ?? [];
          sources.push(origKey);
          sourcesByTarget.set(targetKey, sources);
        }

        const childPath = path === '$' ? `$.${origKey}` : `${path}.${origKey}`;
        const childValue = walk(val, childPath, depth + 1);

        Object.defineProperty(result, targetKey, {
          value: childValue,
          enumerable: true,
          configurable: true,
          writable: true,
        });
        keyRenameMap.set(targetKey, targetKey !== origKey);
      }

      if (shouldConvertHere) {
        for (const [targetKey, sourceKeys] of sourcesByTarget.entries()) {
          if (sourceKeys.length > 1) {
            collisions.push({ path, targetKey, sourceKeys });
          }
        }
      }

      renamedMaps.set(result, keyRenameMap);
      return result;
    }

    return node;
  };

  const converted = walk(input, '$', 0);

  const renamedKeyFlags: boolean[] = [];
  let renamedCount = 0;

  const collectFlags = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) collectFlags(item);
      return;
    }
    if (node && typeof node === 'object') {
      const map = renamedMaps.get(node);
      for (const [key, val] of Object.entries(node)) {
        const renamed = map?.get(key) ?? false;
        renamedKeyFlags.push(renamed);
        if (renamed) renamedCount++;
        collectFlags(val);
      }
    }
  };

  collectFlags(converted);

  return {
    converted,
    outputJson: JSON.stringify(converted, null, 2),
    totalKeys,
    renamedCount,
    ignoredCount,
    collisions,
    renamedKeyFlags,
  };
}


