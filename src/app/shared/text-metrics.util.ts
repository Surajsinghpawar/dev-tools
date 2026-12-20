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

function findJsonErrorOffset(text: string): number | null {
  let i = 0;
  const len = text.length;
  const skipWs = () => {
    while (i < len && (text[i] === ' ' || text[i] === '\t' || text[i] === '\n' || text[i] === '\r')) i++;
  };
  const parseString = (): boolean => {
    if (text[i] !== '"') return false;
    i++;
    while (i < len) {
      const ch = text[i];
      if (ch === '\\') {
        if (i + 1 >= len) return false;
        i += 2;
        continue;
      }
      if (ch === '"') {
        i++;
        return true;
      }
      if (ch === '\n' || ch === '\r' || ch.charCodeAt(0) < 0x20) return false;
      i++;
    }
    return false;
  };
  const parseValue = (): boolean => {
    skipWs();
    if (i >= len) return false;
    const ch = text[i];
    if (ch === '{') {
      i++;
      skipWs();
      if (text[i] === '}') {
        i++;
        return true;
      }
      while (i < len) {
        skipWs();
        if (!parseString()) return false;
        skipWs();
        if (text[i] !== ':') return false;
        i++;
        if (!parseValue()) return false;
        skipWs();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === '}') {
          i++;
          return true;
        }
        return false;
      }
      return false;
    }
    if (ch === '[') {
      i++;
      skipWs();
      if (text[i] === ']') {
        i++;
        return true;
      }
      while (i < len) {
        if (!parseValue()) return false;
        skipWs();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === ']') {
          i++;
          return true;
        }
        return false;
      }
      return false;
    }
    if (ch === '"') return parseString();
    if (text.startsWith('true', i)) { i += 4; return true; }
    if (text.startsWith('false', i)) { i += 5; return true; }
    if (text.startsWith('null', i)) { i += 4; return true; }
    if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.test(text.slice(i))) {
      const m = text.slice(i).match(/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/)!;
      i += m[0].length;
      return true;
    }
    return false;
  };

  if (!parseValue()) return Math.min(i, len);
  skipWs();
  return i < len ? i : null;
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

    const fallbackPos = findJsonErrorOffset(text);
    if (fallbackPos !== null) {
      const { line, column } = lineColFromPosition(text, fallbackPos);
      return { ok: false, message: rawMsg, line, column };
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

export function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[k] = sortKeysDeep((value as Record<string, unknown>)[k]);
    }
    return sorted;
  }
  return value;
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

    if (ch === '/' && raw[i + 1] === '/') {
      const nl = raw.indexOf('\n', i + 2);
      if (nl === -1) break;
      out += '\n';
      i = nl + 1;
      continue;
    }

    if (ch === '/' && raw[i + 1] === '*') {
      const close = raw.indexOf('*/', i + 2);
      if (close === -1) break;
      i = close + 2;
      continue;
    }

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

/** Formats a JsonParseErrorInfo into a single-line human-readable Ln/Col error message with a helpful hint. */
export function formatJsonError(err: JsonParseErrorInfo): string {
  const msg = err.message || 'Invalid JSON syntax';
  let hint = '';
  if (/expected property name|double-quoted property name/i.test(msg)) {
    hint = ' — Use double quotes around keys, or click Fix JSON';
  } else if (/unexpected token '?\}'?|unexpected token '?,|trailing comma/i.test(msg)) {
    hint = ' — Remove trailing comma or click Fix JSON';
  } else if (/unexpected end of json|unterminated/i.test(msg)) {
    hint = ' — Check for a missing closing quote, } or ]';
  }
  return `Ln ${err.line}, Col ${err.column}: ${msg}${hint}`;
}

/** Returns pretty-printed repaired JSON if repairRelaxedJson produces valid JSON, otherwise null. */
export function tryFixRelaxedJson(raw: string): string | null {
  if (!raw || !raw.trim()) return null;
  const repaired = repairRelaxedJson(raw);
  try {
    return JSON.stringify(JSON.parse(repaired), null, 2);
  } catch {
    return null;
  }
}

const MAX_SAFE_REGEX_LENGTH = 512;

/**
 * Checks whether a regex pattern compiles cleanly and avoids nested quantifiers / catastrophic backtracking.
 */
export function isSafeRegexPattern(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > MAX_SAFE_REGEX_LENGTH) {
    return false;
  }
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
