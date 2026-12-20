import { isSafeRegexPattern } from '../shared/text-metrics.util';

export interface JsonPathResult {
  paths: string[];
  values: unknown[];
}

interface NodeRef {
  path: string;
  value: unknown;
}

type PathStep =
  | { kind: 'wild' }
  | { kind: 'descend'; prop: string }
  | { kind: 'prop'; name: string }
  | { kind: 'index'; idx: number }
  | { kind: 'slice'; start: number | null; end: number | null }
  | { kind: 'union'; keys: Array<string | number> }
  | { kind: 'filter'; expr: string };

function formatPath(base: string, key: string | number): string {
  if (typeof key === 'number') return `${base}[${key}]`;
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${base}.${key}` : `${base}[${JSON.stringify(key)}]`;
}

function tokenizeJsonPath(expr: string): PathStep[] {
  let s = expr.trim();
  if (!s) throw new Error('Enter a JSONPath expression (e.g. $.items[*].name)');
  if (s.startsWith('$')) s = s.slice(1);

  const steps: PathStep[] = [];
  let i = 0;

  while (i < s.length) {
    if (s[i] === '.' && s[i + 1] === '.') {
      i += 2;
      if (s[i] === '*') {
        steps.push({ kind: 'descend', prop: '*' });
        i++;
      } else if (s[i] === '[') {
        steps.push({ kind: 'descend', prop: '' });
      } else {
        const start = i;
        while (i < s.length && s[i] !== '.' && s[i] !== '[') i++;
        const name = s.slice(start, i);
        if (!name) throw new Error('Expected property name after ".."');
        steps.push({ kind: 'descend', prop: name });
      }
      continue;
    }

    if (s[i] === '.') {
      i++;
      if (s[i] === '*') {
        steps.push({ kind: 'wild' });
        i++;
      } else {
        const start = i;
        while (i < s.length && s[i] !== '.' && s[i] !== '[') i++;
        const name = s.slice(start, i);
        if (!name) throw new Error(`Expected property name at position ${i}`);
        steps.push({ kind: 'prop', name });
      }
      continue;
    }

    if (s[i] === '[') {
      const closeIdx = findMatchingBracket(s, i);
      if (closeIdx === -1) throw new Error('Unclosed "[" in JSONPath expression');
      const inner = s.slice(i + 1, closeIdx).trim();
      i = closeIdx + 1;

      if (inner === '*') {
        steps.push({ kind: 'wild' });
      } else if (inner.startsWith('?(') && inner.endsWith(')')) {
        steps.push({ kind: 'filter', expr: inner.slice(2, -1).trim() });
      } else if (inner.includes(':')) {
        const [rawStart, rawEnd] = inner.split(':');
        steps.push({
          kind: 'slice',
          start: rawStart.trim() ? Number(rawStart.trim()) : null,
          end: rawEnd.trim() ? Number(rawEnd.trim()) : null,
        });
      } else if (/^-?\d+$/.test(inner)) {
        steps.push({ kind: 'index', idx: Number(inner) });
      } else if ((inner.startsWith("'") && inner.endsWith("'")) || (inner.startsWith('"') && inner.endsWith('"'))) {
        if (inner.includes(',')) {
          steps.push({ kind: 'union', keys: parseUnionKeys(inner) });
        } else {
          steps.push({ kind: 'prop', name: inner.slice(1, -1) });
        }
      } else if (inner.includes(',')) {
        steps.push({ kind: 'union', keys: parseUnionKeys(inner) });
      } else {
        throw new Error(`Unsupported bracket segment [${inner}]`);
      }
      continue;
    }

    // Bare property name right after `$` omission (e.g. "items[0]")
    const start = i;
    while (i < s.length && s[i] !== '.' && s[i] !== '[') i++;
    const name = s.slice(start, i);
    if (name) steps.push({ kind: 'prop', name });
  }

  return steps;
}

function findMatchingBracket(s: string, openIdx: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIdx; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === quote && s[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function parseUnionKeys(inner: string): Array<string | number> {
  return inner.split(',').map(part => {
    const t = part.trim();
    if (/^-?\d+$/.test(t)) return Number(t);
    if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) return t.slice(1, -1);
    return t;
  });
}

function resolveRelativeField(item: unknown, rawPath: string): unknown {
  let cur: unknown = item;
  const cleaned = rawPath.replace(/^@\.?/, '').trim();
  if (!cleaned) return cur;
  const segments = cleaned.split('.').filter(Boolean);
  for (const seg of segments) {
    if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
      cur = (cur as Record<string, unknown>)[seg];
    } else {
      return undefined;
    }
  }
  return cur;
}

function parseLiteral(raw: string): unknown {
  const t = raw.trim();
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (t === 'null') return null;
  if (/^-?\d+(?:\.\d+)?$/.test(t)) return Number(t);
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return t.slice(1, -1);
  }
  return t;
}

function evalSimplePredicate(item: unknown, cond: string): boolean {
  const trimmed = cond.trim();
  if (!trimmed) return false;

  const regexMatch = /^(@(?:\.[A-Za-z_$][\w$]*)+)\s*=~\s*\/(.+)\/([a-z]*)$/.exec(trimmed);
  if (regexMatch) {
    const val = resolveRelativeField(item, regexMatch[1]);
    if (val === undefined || val === null) return false;
    if (!isSafeRegexPattern(regexMatch[2])) {
      throw new Error('Unsafe or invalid regex pattern in JSONPath filter.');
    }
    return new RegExp(regexMatch[2], regexMatch[3]).test(String(val));
  }

  const containsMatch = /^(@(?:\.[A-Za-z_$][\w$]*)+)\s+(contains|startsWith|endsWith)\s+(.+)$/i.exec(trimmed);
  if (containsMatch) {
    const val = resolveRelativeField(item, containsMatch[1]);
    const target = String(parseLiteral(containsMatch[3])).toLowerCase();
    const hay = val === undefined || val === null ? '' : String(val).toLowerCase();
    const op = containsMatch[2].toLowerCase();
    if (op === 'contains') return hay.includes(target);
    if (op === 'startswith') return hay.startsWith(target);
    return hay.endsWith(target);
  }

  const cmpMatch = /^(@(?:\.[A-Za-z_$][\w$]*)*)\s*(===|!==|==|!=|<=|>=|<|>)\s*(.+)$/.exec(trimmed);
  if (cmpMatch) {
    const left = resolveRelativeField(item, cmpMatch[1]);
    const right = parseLiteral(cmpMatch[3]);
    switch (cmpMatch[2]) {
      case '==':
      case '===':
        return left === right;
      case '!=':
      case '!==':
        return left !== right;
      case '<':
        return typeof left === 'number' && typeof right === 'number' ? left < right : String(left) < String(right);
      case '<=':
        return typeof left === 'number' && typeof right === 'number' ? left <= right : String(left) <= String(right);
      case '>':
        return typeof left === 'number' && typeof right === 'number' ? left > right : String(left) > String(right);
      case '>=':
        return typeof left === 'number' && typeof right === 'number' ? left >= right : String(left) >= String(right);
    }
  }

  if (trimmed.startsWith('!@')) {
    const val = resolveRelativeField(item, trimmed.slice(1));
    return !val;
  }
  if (trimmed.startsWith('@')) {
    const val = resolveRelativeField(item, trimmed);
    return val !== undefined && val !== null && val !== false;
  }
  return false;
}

function evalFilterExpression(item: unknown, expr: string): boolean {
  const orParts = expr.split(/\s*\|\|\s*/);
  return orParts.some(orPart => {
    const andParts = orPart.split(/\s*&&\s*/);
    return andParts.every(cond => evalSimplePredicate(item, cond));
  });
}

function collectDescendants(node: NodeRef, propName: string): NodeRef[] {
  const out: NodeRef[] = [];
  function walk(cur: NodeRef): void {
    const val = cur.value;
    if (Array.isArray(val)) {
      if (propName === '*' || propName === '') {
        val.forEach((v, idx) => out.push({ path: `${cur.path}[${idx}]`, value: v }));
      }
      val.forEach((v, idx) => walk({ path: `${cur.path}[${idx}]`, value: v }));
    } else if (val && typeof val === 'object') {
      const obj = val as Record<string, unknown>;
      for (const [k, v] of Object.entries(obj)) {
        const nextPath = formatPath(cur.path, k);
        if (propName === '*' || propName === '' || k === propName) {
          if (propName !== '') out.push({ path: nextPath, value: v });
        }
        walk({ path: nextPath, value: v });
      }
      if (propName === '') out.unshift(cur);
    }
  }
  walk(node);
  return out;
}

/** Evaluates JSONPath expressions against parsed JSON data and returns matching values + canonical paths. */
export function evaluateJsonPath(data: unknown, expression: string): JsonPathResult {
  const steps = tokenizeJsonPath(expression);
  let current: NodeRef[] = [{ path: '$', value: data }];

  for (const step of steps) {
    const next: NodeRef[] = [];
    for (const node of current) {
      const v = node.value;
      if (step.kind === 'prop') {
        if (v && typeof v === 'object' && !Array.isArray(v) && Object.hasOwn(v, step.name)) {
          next.push({ path: formatPath(node.path, step.name), value: (v as Record<string, unknown>)[step.name] });
        }
      } else if (step.kind === 'wild') {
        if (Array.isArray(v)) {
          v.forEach((item, idx) => next.push({ path: `${node.path}[${idx}]`, value: item }));
        } else if (v && typeof v === 'object') {
          for (const [k, child] of Object.entries(v as Record<string, unknown>)) {
            next.push({ path: formatPath(node.path, k), value: child });
          }
        }
      } else if (step.kind === 'index') {
        if (Array.isArray(v)) {
          const idx = step.idx < 0 ? v.length + step.idx : step.idx;
          if (idx >= 0 && idx < v.length) {
            next.push({ path: `${node.path}[${idx}]`, value: v[idx] });
          }
        }
      } else if (step.kind === 'slice') {
        if (Array.isArray(v)) {
          const start = step.start === null ? 0 : step.start < 0 ? Math.max(0, v.length + step.start) : step.start;
          const end = step.end === null ? v.length : step.end < 0 ? Math.max(0, v.length + step.end) : Math.min(v.length, step.end);
          for (let idx = start; idx < end; idx++) {
            next.push({ path: `${node.path}[${idx}]`, value: v[idx] });
          }
        }
      } else if (step.kind === 'union') {
        for (const k of step.keys) {
          if (typeof k === 'number' && Array.isArray(v)) {
            const idx = k < 0 ? v.length + k : k;
            if (idx >= 0 && idx < v.length) next.push({ path: `${node.path}[${idx}]`, value: v[idx] });
          } else if (typeof k === 'string' && v && typeof v === 'object' && !Array.isArray(v) && Object.hasOwn(v, k)) {
            next.push({ path: formatPath(node.path, k), value: (v as Record<string, unknown>)[k] });
          }
        }
      } else if (step.kind === 'descend') {
        next.push(...collectDescendants(node, step.prop));
      } else if (step.kind === 'filter') {
        if (Array.isArray(v)) {
          v.forEach((item, idx) => {
            if (evalFilterExpression(item, step.expr)) {
              next.push({ path: `${node.path}[${idx}]`, value: item });
            }
          });
        } else if (v && typeof v === 'object') {
          for (const [k, child] of Object.entries(v as Record<string, unknown>)) {
            if (evalFilterExpression(child, step.expr)) {
              next.push({ path: formatPath(node.path, k), value: child });
            }
          }
        }
      }
    }
    current = next;
  }

  return {
    paths: current.map(n => n.path),
    values: current.map(n => n.value),
  };
}
