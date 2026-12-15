import { SyntaxHighlightPipe, SyntaxLanguage } from '../syntax-highlight/syntax-highlight.pipe';
import { computeTextDiffWithOptions, TextDiffOptions } from './diff-core.util';
import { DiffLine } from './line-diff.util';

export { computeTextDiffWithOptions };
export type { TextDiffOptions };

export type JsonAstNode =
  | { kind: 'null' }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'string'; raw: string; value: string }
  | { kind: 'number'; raw: string; num: number }
  | { kind: 'array'; items: JsonAstNode[] }
  | { kind: 'object'; entries: Array<{ key: string; rawKey: string; value: JsonAstNode }> };

export interface DiffCompareOptions {
  sortKeys: boolean;
  ignoreArrayOrder: boolean;
  ignoreKeys: readonly string[];
  numberTolerance: number | null;
}

export interface TableDiffRow {
  type: 'added' | 'removed' | 'changed' | 'same';
  key: string;
  left?: string;
  right?: string;
  typeChange?: string;
}

export interface StyledDiffSpan {
  text: string;
  syntaxClass: string;
  changed: boolean;
}

export interface EnrichedUnifiedRow {
  kind: 'line';
  idx: number;
  type: 'added' | 'removed' | 'same';
  lineA?: number;
  lineB?: number;
  text: string;
  spans: StyledDiffSpan[];
  isChangeStart: boolean;
}

export interface SideBySideRow {
  kind: 'line';
  idx: number;
  leftNum?: number;
  rightNum?: number;
  leftType: 'removed' | 'same' | 'empty';
  rightType: 'added' | 'same' | 'empty';
  leftText: string;
  rightText: string;
  leftSpans: StyledDiffSpan[];
  rightSpans: StyledDiffSpan[];
  isChangeStart: boolean;
}

export interface CollapsedPlaceholder {
  kind: 'collapsed';
  id: string;
  count: number;
  firstLineA?: number;
  lastLineA?: number;
}

const syntaxPipe = new SyntaxHighlightPipe();

/** Parses valid JSON into a lossless AST preserving original numeric representations (e.g. 91.0). */
export function parseLosslessJson(text: string): JsonAstNode {
  // Validate strictly via native JSON.parse first
  JSON.parse(text);

  let i = 0;
  const len = text.length;

  const skipWs = () => {
    while (i < len && /\s/.test(text[i])) i++;
  };

  const readStringToken = (): { raw: string; value: string } => {
    const start = i;
    i++; // "
    while (i < len) {
      const ch = text[i];
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"') {
        i++;
        break;
      }
      i++;
    }
    const raw = text.slice(start, i);
    return { raw, value: JSON.parse(raw) as string };
  };

  const parseValue = (): JsonAstNode => {
    skipWs();
    const ch = text[i];
    if (ch === '{') {
      i++;
      skipWs();
      const entries: Array<{ key: string; rawKey: string; value: JsonAstNode }> = [];
      if (text[i] === '}') {
        i++;
        return { kind: 'object', entries };
      }
      while (i < len) {
        skipWs();
        const kTok = readStringToken();
        skipWs();
        if (text[i] === ':') i++;
        const value = parseValue();
        entries.push({ key: kTok.value, rawKey: kTok.raw, value });
        skipWs();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === '}') {
          i++;
          break;
        }
      }
      return { kind: 'object', entries };
    }

    if (ch === '[') {
      i++;
      skipWs();
      const items: JsonAstNode[] = [];
      if (text[i] === ']') {
        i++;
        return { kind: 'array', items };
      }
      while (i < len) {
        items.push(parseValue());
        skipWs();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === ']') {
          i++;
          break;
        }
      }
      return { kind: 'array', items };
    }

    if (ch === '"') {
      const s = readStringToken();
      return { kind: 'string', raw: s.raw, value: s.value };
    }

    if (ch === 't') {
      i += 4;
      return { kind: 'boolean', value: true };
    }
    if (ch === 'f') {
      i += 5;
      return { kind: 'boolean', value: false };
    }
    if (ch === 'n') {
      i += 4;
      return { kind: 'null' };
    }

    // Number literal
    const start = i;
    while (i < len && !/[\s,\}\]]/.test(text[i])) i++;
    const raw = text.slice(start, i);
    return { kind: 'number', raw, num: Number(raw) };
  };

  return parseValue();
}

export function formatLosslessNode(node: JsonAstNode, indent = 0): string {
  const pad = '  '.repeat(indent);
  const childPad = '  '.repeat(indent + 1);
  switch (node.kind) {
    case 'null':
      return 'null';
    case 'boolean':
      return node.value ? 'true' : 'false';
    case 'string':
      return JSON.stringify(node.value);
    case 'number':
      return node.raw;
    case 'array':
      if (node.items.length === 0) return '[]';
      return '[\n' + node.items.map(item => `${childPad}${formatLosslessNode(item, indent + 1)}`).join(',\n') + `\n${pad}]`;
    case 'object':
      if (node.entries.length === 0) return '{}';
      return '{\n' + node.entries.map(e => `${childPad}${JSON.stringify(e.key)}: ${formatLosslessNode(e.value, indent + 1)}`).join(',\n') + `\n${pad}}`;
  }
}

export function formatLosslessCompact(node: JsonAstNode): string {
  switch (node.kind) {
    case 'null':
      return 'null';
    case 'boolean':
      return node.value ? 'true' : 'false';
    case 'string':
      return JSON.stringify(node.value);
    case 'number':
      return node.raw;
    case 'array':
      return '[' + node.items.map(formatLosslessCompact).join(', ') + ']';
    case 'object':
      return '{' + node.entries.map(e => `${JSON.stringify(e.key)}: ${formatLosslessCompact(e.value)}`).join(', ') + '}';
  }
}

function canonicalSortKey(node: JsonAstNode): string {
  return formatLosslessCompact(node);
}

export function prepareAstPair(
  leftNode: JsonAstNode,
  rightNode: JsonAstNode,
  options: DiffCompareOptions
): { left: JsonAstNode; right: JsonAstNode } {
  const ignoreRules = options.ignoreKeys
    .map(k => k.trim().replace(/^\$\./, ''))
    .filter(Boolean);
  const tol = options.numberTolerance;

  const isPathIgnored = (key: string, fullPath: string): boolean => {
    for (const rule of ignoreRules) {
      if (rule.includes('.')) {
        if (fullPath === rule || fullPath.endsWith('.' + rule)) return true;
      } else if (key === rule) {
        return true;
      }
    }
    return false;
  };

  const transformSingle = (node: JsonAstNode, path: string): JsonAstNode => {
    if (node.kind === 'object') {
      let entries = node.entries
        .filter(e => {
          const childPath = path ? `${path}.${e.key}` : e.key;
          return !isPathIgnored(e.key, childPath);
        })
        .map(e => {
          const childPath = path ? `${path}.${e.key}` : e.key;
          return { ...e, value: transformSingle(e.value, childPath) };
        });
      if (options.sortKeys) {
        entries = [...entries].sort((a, b) => a.key.localeCompare(b.key));
      }
      return { kind: 'object', entries };
    }
    if (node.kind === 'array') {
      let items = node.items.map(item => transformSingle(item, path));
      if (options.ignoreArrayOrder) {
        items = [...items].sort((a, b) => canonicalSortKey(a).localeCompare(canonicalSortKey(b)));
      }
      return { kind: 'array', items };
    }
    return node;
  };

  const applyTolerancePair = (a: JsonAstNode, b: JsonAstNode): { left: JsonAstNode; right: JsonAstNode } => {
    if (tol === null || tol <= 0) return { left: a, right: b };
    if (a.kind === 'number' && b.kind === 'number') {
      if (a.raw !== b.raw && Math.abs(a.num - b.num) <= tol) {
        return { left: a, right: { kind: 'number', raw: a.raw, num: a.num } };
      }
      return { left: a, right: b };
    }
    if (a.kind === 'array' && b.kind === 'array') {
      const nextRight = b.items.map((item, idx) =>
        idx < a.items.length ? applyTolerancePair(a.items[idx], item).right : item
      );
      return { left: a, right: { kind: 'array', items: nextRight } };
    }
    if (a.kind === 'object' && b.kind === 'object') {
      const leftMap = new Map(a.entries.map(e => [e.key, e.value]));
      const nextEntries = b.entries.map(e => {
        const matchLeft = leftMap.get(e.key);
        return matchLeft ? { ...e, value: applyTolerancePair(matchLeft, e.value).right } : e;
      });
      return { left: a, right: { kind: 'object', entries: nextEntries } };
    }
    return { left: a, right: b };
  };

  const tLeft = transformSingle(leftNode, '');
  const tRight = transformSingle(rightNode, '');
  return applyTolerancePair(tLeft, tRight);
}

export function diffAstObjects(
  left: JsonAstNode,
  right: JsonAstNode,
  prefix = '',
  showTypeChanges = true
): TableDiffRow[] {
  if (left.kind !== 'object' || right.kind !== 'object') {
    const lv = formatLosslessCompact(left);
    const rv = formatLosslessCompact(right);
    const typeChange = showTypeChanges && left.kind !== right.kind ? `${left.kind} → ${right.kind}` : undefined;
    return [{ type: lv === rv ? 'same' : 'changed', key: prefix || '$', left: lv, right: rv, typeChange }];
  }

  const leftMap = new Map(left.entries.map(e => [e.key, e.value]));
  const rightMap = new Map(right.entries.map(e => [e.key, e.value]));
  const allKeys = new Set([...leftMap.keys(), ...rightMap.keys()]);
  const rows: TableDiffRow[] = [];

  for (const key of allKeys) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const lVal = leftMap.get(key);
    const rVal = rightMap.get(key);

    if (!lVal && rVal) {
      rows.push({ type: 'added', key: fullKey, right: formatLosslessCompact(rVal) });
    } else if (lVal && !rVal) {
      rows.push({ type: 'removed', key: fullKey, left: formatLosslessCompact(lVal) });
    } else if (lVal && rVal) {
      if (lVal.kind === 'object' && rVal.kind === 'object') {
        rows.push(...diffAstObjects(lVal, rVal, fullKey, showTypeChanges));
      } else {
        const lv = formatLosslessCompact(lVal);
        const rv = formatLosslessCompact(rVal);
        const typeChange = showTypeChanges && lVal.kind !== rVal.kind ? `${lVal.kind} → ${rVal.kind}` : undefined;
        rows.push({ type: lv === rv ? 'same' : 'changed', key: fullKey, left: lv, right: rv, typeChange });
      }
    }
  }
  return rows;
}

function splitIntralineTokens(text: string): string[] {
  return text.match(/[A-Za-z0-9_.]+|\s+|./g) ?? [];
}

/** Computes changed boolean masks at token/character granularity between two paired lines. */
export function computeIntralineChangeMask(leftText: string, rightText: string): {
  leftChanged: boolean[];
  rightChanged: boolean[];
} {
  const a = splitIntralineTokens(leftText);
  const b = splitIntralineTokens(rightText);
  const leftChanged = new Array<boolean>(leftText.length).fill(false);
  const rightChanged = new Array<boolean>(rightText.length).fill(false);

  if (a.length * b.length > 25_000) {
    leftChanged.fill(leftText !== rightText);
    rightChanged.fill(leftText !== rightText);
    return { leftChanged, rightChanged };
  }

  const m = a.length;
  const n = b.length;
  const dp = new Int32Array((m + 1) * (n + 1));
  const cols = n + 1;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i * cols + j] = a[i - 1] === b[j - 1]
        ? dp[(i - 1) * cols + (j - 1)] + 1
        : Math.max(dp[(i - 1) * cols + j], dp[i * cols + (j - 1)]);
    }
  }

  const aTokSame = new Array<boolean>(m).fill(false);
  const bTokSame = new Array<boolean>(n).fill(false);
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      aTokSame[i - 1] = true;
      bTokSame[j - 1] = true;
      i--;
      j--;
    } else if (dp[(i - 1) * cols + j] >= dp[i * cols + (j - 1)]) {
      i--;
    } else {
      j--;
    }
  }

  let offset = 0;
  for (let k = 0; k < m; k++) {
    const t = a[k];
    if (!aTokSame[k]) leftChanged.fill(true, offset, offset + t.length);
    offset += t.length;
  }
  offset = 0;
  for (let k = 0; k < n; k++) {
    const t = b[k];
    if (!bTokSame[k]) rightChanged.fill(true, offset, offset + t.length);
    offset += t.length;
  }

  return { leftChanged, rightChanged };
}

/** Detects a syntax language for text diff highlighting without forcing JSON mode. */
export function detectDiffSyntaxLanguage(sample: string, mode: 'json' | 'text'): SyntaxLanguage | 'text' {
  if (mode === 'json') return 'json';
  const t = sample.trim();
  if (!t) return 'text';
  if ((t.startsWith('{') || t.startsWith('[')) && /"[^"]+"\s*:/.test(t)) return 'json';
  if (/^\s*<[a-zA-Z?][^>]*>/.test(t)) return 'xml';
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE|ALTER\s+TABLE|WITH)\b/im.test(t)) return 'sql';
  if (/\b(?:namespace|public\s+(?:class|record|interface)|[A-Z]\w*\s*\{\s*get;)/m.test(t)) return 'csharp';
  if (/\b(?:export\s+)?(?:interface|type|const|function)\b/m.test(t)) return 'typescript';
  if (/\b(?:public\s+class\s+\w+|@RestController|import\s+java\.)/m.test(t)) return 'java';
  if (/^\s*[A-Za-z0-9_.-]+:\s+\S+/m.test(t)) return 'yaml';
  if (/^\s*[A-Za-z0-9_.-]+\s*=\s*\S+/m.test(t)) return 'properties';
  return 'text';
}

export function buildStyledSpans(
  text: string,
  lang: SyntaxLanguage | 'text',
  changedMask?: boolean[]
): StyledDiffSpan[] {
  if (!text) return [];
  const syntaxClasses = new Array<string>(text.length).fill('');
  if (lang !== 'text') {
    const tokens = syntaxPipe.transform(text, lang as SyntaxLanguage);
    let pos = 0;
    for (const tok of tokens) {
      const prefix = lang === 'json' ? 'json' : 'syntax';
      const cls = `${prefix}-${tok.type}`;
      syntaxClasses.fill(cls, pos, Math.min(text.length, pos + tok.text.length));
      pos += tok.text.length;
    }
  }

  const spans: StyledDiffSpan[] = [];
  let start = 0;
  while (start < text.length) {
    const cls = syntaxClasses[start];
    const chg = Boolean(changedMask?.[start]);
    let end = start + 1;
    while (end < text.length && syntaxClasses[end] === cls && Boolean(changedMask?.[end]) === chg) {
      end++;
    }
    spans.push({ text: text.slice(start, end), syntaxClass: cls, changed: chg });
    start = end;
  }
  return spans;
}

export function enrichDiffLines(
  lines: DiffLine[],
  lang: SyntaxLanguage | 'text'
): { unified: EnrichedUnifiedRow[]; sideBySide: SideBySideRow[] } {
  const unified: EnrichedUnifiedRow[] = [];
  const sideBySide: SideBySideRow[] = [];

  let i = 0;
  let wasPrevSame = true;

  while (i < lines.length) {
    if (lines[i].type === 'same') {
      const spans = buildStyledSpans(lines[i].text, lang);
      unified.push({
        kind: 'line',
        idx: unified.length,
        type: 'same',
        lineA: lines[i].lineA,
        lineB: lines[i].lineB,
        text: lines[i].text,
        spans,
        isChangeStart: false,
      });
      sideBySide.push({
        kind: 'line',
        idx: sideBySide.length,
        leftNum: lines[i].lineA,
        rightNum: lines[i].lineB,
        leftType: 'same',
        rightType: 'same',
        leftText: lines[i].text,
        rightText: lines[i].text,
        leftSpans: spans,
        rightSpans: spans,
        isChangeStart: false,
      });
      wasPrevSame = true;
      i++;
      continue;
    }

    const removedBlock: DiffLine[] = [];
    const addedBlock: DiffLine[] = [];
    while (i < lines.length && lines[i].type !== 'same') {
      if (lines[i].type === 'removed') removedBlock.push(lines[i]);
      else addedBlock.push(lines[i]);
      i++;
    }

    const pairCount = Math.min(removedBlock.length, addedBlock.length);
    const masks: Array<{ leftChanged: boolean[]; rightChanged: boolean[] }> = [];
    for (let k = 0; k < pairCount; k++) {
      masks.push(computeIntralineChangeMask(removedBlock[k].text, addedBlock[k].text));
    }

    for (let k = 0; k < removedBlock.length; k++) {
      const l = removedBlock[k];
      const spans = buildStyledSpans(l.text, lang, masks[k]?.leftChanged);
      unified.push({
        kind: 'line',
        idx: unified.length,
        type: 'removed',
        lineA: l.lineA,
        text: l.text,
        spans,
        isChangeStart: wasPrevSame && k === 0,
      });
    }
    for (let k = 0; k < addedBlock.length; k++) {
      const r = addedBlock[k];
      const spans = buildStyledSpans(r.text, lang, masks[k]?.rightChanged);
      unified.push({
        kind: 'line',
        idx: unified.length,
        type: 'added',
        lineB: r.lineB,
        text: r.text,
        spans,
        isChangeStart: wasPrevSame && removedBlock.length === 0 && k === 0,
      });
    }

    const maxRows = Math.max(removedBlock.length, addedBlock.length);
    for (let k = 0; k < maxRows; k++) {
      const l = removedBlock[k];
      const r = addedBlock[k];
      sideBySide.push({
        kind: 'line',
        idx: sideBySide.length,
        leftNum: l?.lineA,
        rightNum: r?.lineB,
        leftType: l ? 'removed' : 'empty',
        rightType: r ? 'added' : 'empty',
        leftText: l?.text ?? '',
        rightText: r?.text ?? '',
        leftSpans: l ? buildStyledSpans(l.text, lang, masks[k]?.leftChanged) : [],
        rightSpans: r ? buildStyledSpans(r.text, lang, masks[k]?.rightChanged) : [],
        isChangeStart: wasPrevSame && k === 0,
      });
    }
    wasPrevSame = false;
  }

  return { unified, sideBySide };
}

export function collapseUnchangedRuns<T extends { kind: 'line'; idx: number }>(
  rows: T[],
  isSame: (row: T) => boolean,
  expandedIds: ReadonlySet<string>,
  showSame: boolean,
  contextLines = 3
): Array<T | CollapsedPlaceholder> {
  if (!showSame) return rows.filter(r => !isSame(r));
  const minRunToCollapse = contextLines * 2 + 2; // >= 8 consecutive unchanged lines
  const out: Array<T | CollapsedPlaceholder> = [];
  let i = 0;
  while (i < rows.length) {
    if (!isSame(rows[i])) {
      out.push(rows[i]);
      i++;
      continue;
    }
    const start = i;
    while (i < rows.length && isSame(rows[i])) i++;
    const runLen = i - start;
    const id = `hunk-${start}-${i}`;
    if (runLen >= minRunToCollapse && !expandedIds.has(id)) {
      for (let k = start; k < start + contextLines; k++) out.push(rows[k]);
      const hiddenStart = start + contextLines;
      const hiddenEnd = i - contextLines;
      out.push({
        kind: 'collapsed',
        id,
        count: hiddenEnd - hiddenStart,
      });
      for (let k = hiddenEnd; k < i; k++) out.push(rows[k]);
    } else {
      for (let k = start; k < i; k++) out.push(rows[k]);
    }
  }
  return out;
}

export function buildUnifiedPatch(lines: DiffLine[], fileA = 'a/input', fileB = 'b/input'): string {
  const countA = lines.filter(l => l.type !== 'added').length;
  const countB = lines.filter(l => l.type !== 'removed').length;
  const body = lines.map(l => `${l.type === 'added' ? '+' : l.type === 'removed' ? '-' : ' '}${l.text}`);
  return [`--- ${fileA}`, `+++ ${fileB}`, `@@ -1,${countA} +1,${countB} @@`, ...body].join('\n');
}

function escapeJsonPatchToken(seg: string): string {
  return seg.replace(/~/g, '~0').replace(/\//g, '~1');
}

export function diffKeyToJsonPointer(dotPath: string): string {
  if (!dotPath || dotPath === '$') return '';
  return '/' + dotPath.split('.').map(escapeJsonPatchToken).join('/');
}

function parsePatchScalarOrJson(raw: string | undefined): unknown {
  if (raw === undefined) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

export interface JsonPatchOperation {
  op: 'add' | 'remove' | 'replace';
  path: string;
  value?: unknown;
}

function jsonValuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((v, i) => jsonValuesEqual(v, right[i]));
  }
  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const leftKeys = Object.keys(leftRecord);
  const rightKeys = Object.keys(rightRecord);
  return leftKeys.length === rightKeys.length && leftKeys.every(key => Object.hasOwn(rightRecord, key) && jsonValuesEqual(leftRecord[key], rightRecord[key]));
}

/** Builds RFC 6902 operations that transform one JSON document into another. Arrays are replaced atomically. */
export function buildJsonPatchOperations(leftJson: string, rightJson: string): JsonPatchOperation[] {
  const left: unknown = JSON.parse(leftJson);
  const right: unknown = JSON.parse(rightJson);
  const operations: JsonPatchOperation[] = [];
  const escapeToken = (token: string) => token.replace(/~/g, '~0').replace(/\//g, '~1');

  const visit = (a: unknown, b: unknown, path: string): void => {
    if (jsonValuesEqual(a, b)) return;
    if (Array.isArray(a) || Array.isArray(b) || !a || !b || typeof a !== 'object' || typeof b !== 'object') {
      operations.push({ op: 'replace', path, value: b });
      return;
    }

    const aRecord = a as Record<string, unknown>;
    const bRecord = b as Record<string, unknown>;
    const aKeys = Object.keys(aRecord);
    const bKeys = Object.keys(bRecord);
    for (const key of aKeys) {
      if (!Object.hasOwn(bRecord, key)) operations.push({ op: 'remove', path: `${path}/${escapeToken(key)}` });
    }
    for (const key of bKeys) {
      const childPath = `${path}/${escapeToken(key)}`;
      if (!Object.hasOwn(aRecord, key)) operations.push({ op: 'add', path: childPath, value: bRecord[key] });
      else visit(aRecord[key], bRecord[key], childPath);
    }
  };

  visit(left, right, '');
  return operations;
}

/** Converts a structural TableDiffRow into an RFC 6902 JSON Patch operation. */
export function diffRowToJsonPatchOp(row: TableDiffRow): JsonPatchOperation | null {
  if (row.type === 'same') return null;
  const path = diffKeyToJsonPointer(row.key);
  if (row.type === 'added') {
    return { op: 'add', path, value: parsePatchScalarOrJson(row.right) };
  }
  if (row.type === 'removed') {
    return { op: 'remove', path };
  }
  return { op: 'replace', path, value: parsePatchScalarOrJson(row.right) };
}

/** Applies or removes a dot-path property inside a JSON string (returns pretty-printed JSON). */
export function applyDiffValueToJson(
  sourceJson: string,
  dotPath: string,
  compactValue: string | undefined
): string {
  const parsed = sourceJson.trim() ? JSON.parse(sourceJson) : {};
  const parts = dotPath.split('.').filter(Boolean);
  if (parts.length === 0) {
    return JSON.stringify(parsePatchScalarOrJson(compactValue) ?? null, null, 2);
  }
  let cur: unknown = parsed;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!cur || typeof cur !== 'object' || Array.isArray(cur)) return sourceJson;
    const rec = cur as Record<string, unknown>;
    if (!rec[key] || typeof rec[key] !== 'object' || Array.isArray(rec[key])) {
      rec[key] = {};
    }
    cur = rec[key];
  }
  const last = parts[parts.length - 1];
  if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
    const rec = cur as Record<string, unknown>;
    if (compactValue === undefined) {
      delete rec[last];
    } else {
      rec[last] = parsePatchScalarOrJson(compactValue);
    }
  }
  return JSON.stringify(parsed, null, 2);
}
