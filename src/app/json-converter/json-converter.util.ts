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

export interface JsonParseErrorInfo {
  ok: false;
  message: string;
  line: number;
  column: number;
}

export type JsonParseResult =
  | { ok: true; value: unknown }
  | JsonParseErrorInfo;

export interface EditorMetrics {
  lines: number;
  chars: number;
  bytes: number;
}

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

function lineColFromPosition(text: string, pos: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(pos, text.length));
  let line = 1;
  let lastNewline = -1;
  for (let i = 0; i < clamped; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }
  return { line, column: clamped - lastNewline };
}

export function parseJsonWithLocation(text: string): JsonParseResult {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Invalid JSON';
    const lineColMatch = rawMsg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    if (lineColMatch) {
      const line = Number(lineColMatch[1]);
      const column = Number(lineColMatch[2]);
      const cleanMsg = rawMsg.replace(/\s*\(?at line \d+ column \d+.*$/i, '').trim() || 'Invalid JSON';
      return { ok: false, message: cleanMsg, line, column };
    }

    const posMatch = rawMsg.match(/position\s+(\d+)/i);
    if (posMatch) {
      const pos = Number(posMatch[1]);
      const { line, column } = lineColFromPosition(text, pos);
      const cleanMsg = rawMsg.replace(/\s*(at )?position \d+.*$/i, '').trim() || 'Invalid JSON';
      return { ok: false, message: cleanMsg, line, column };
    }

    return { ok: false, message: rawMsg, line: 1, column: 1 };
  }
}

export function computeEditorMetrics(text: string): EditorMetrics {
  if (!text) return { lines: 0, chars: 0, bytes: 0 };
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n').length;
  const chars = text.length;
  const bytes = typeof TextEncoder !== 'undefined'
    ? new TextEncoder().encode(text).length
    : chars;
  return { lines, chars, bytes };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Repairs common relaxed JSON mistakes outside string literals:
 * line/block comments, single-quoted strings, unquoted object keys, and trailing commas.
 */
export function repairRelaxedJson(raw: string): string {
  if (!raw || !raw.trim()) return raw;

  let out = '';
  let i = 0;
  const len = raw.length;

  while (i < len) {
    const ch = raw[i];

    // Preserve double-quoted strings verbatim
    if (ch === '"') {
      const start = i;
      i++;
      while (i < len) {
        if (raw[i] === '\\' && i + 1 < len) { i += 2; continue; }
        if (raw[i] === '"') { i++; break; }
        i++;
      }
      out += raw.slice(start, i);
      continue;
    }

    // Convert single-quoted strings to double-quoted JSON strings
    if (ch === "'") {
      i++;
      let inner = '';
      while (i < len) {
        if (raw[i] === '\\' && i + 1 < len) {
          const esc = raw[i + 1];
          if (esc === "'") inner += "'";
          else if (esc === '"') inner += '\\"';
          else inner += '\\' + esc;
          i += 2;
          continue;
        }
        if (raw[i] === '"') {
          inner += '\\"';
          i++;
          continue;
        }
        if (raw[i] === "'") {
          i++;
          break;
        }
        inner += raw[i];
        i++;
      }
      out += `"${inner}"`;
      continue;
    }

    // Strip // line comments
    if (ch === '/' && raw[i + 1] === '/') {
      const nl = raw.indexOf('\n', i + 2);
      if (nl === -1) break;
      out += '\n';
      i = nl + 1;
      continue;
    }

    // Strip /* block comments */
    if (ch === '/' && raw[i + 1] === '*') {
      const close = raw.indexOf('*/', i + 2);
      if (close === -1) break;
      i = close + 2;
      continue;
    }

    // Quote unquoted object keys after '{' or ',' when followed by ':'
    if ((ch === '{' || ch === ',') || (/[A-Za-z_$]/.test(ch) && /(?:^|[{,])\s*$/.test(out))) {
      if (ch === '{' || ch === ',') {
        out += ch;
        i++;
        continue;
      }
      const start = i;
      while (i < len && /[A-Za-z0-9_$-]/.test(raw[i])) i++;
      const ident = raw.slice(start, i);
      let ws = i;
      while (ws < len && /\s/.test(raw[ws])) ws++;
      if (raw[ws] === ':' && ident !== 'true' && ident !== 'false' && ident !== 'null') {
        out += `"${ident}"`;
      } else {
        out += ident;
      }
      continue;
    }

    out += ch;
    i++;
  }

  // Strip trailing commas before '}' or ']' outside strings
  let cleaned = '';
  i = 0;
  while (i < out.length) {
    const ch = out[i];
    if (ch === '"') {
      const start = i;
      i++;
      while (i < out.length) {
        if (out[i] === '\\' && i + 1 < out.length) { i += 2; continue; }
        if (out[i] === '"') { i++; break; }
        i++;
      }
      cleaned += out.slice(start, i);
      continue;
    }
    if (ch === ',') {
      let k = i + 1;
      while (k < out.length && /\s/.test(out[k])) k++;
      if (out[k] === '}' || out[k] === ']') {
        i++;
        continue;
      }
    }
    cleaned += ch;
    i++;
  }

  try {
    return JSON.stringify(JSON.parse(cleaned), null, 2);
  } catch {
    return cleaned.trim();
  }
}
