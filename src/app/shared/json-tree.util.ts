export type JsonTreeValueType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface JsonTreeRow {
  path: string;
  dotPath: string;
  pointer: string;
  depth: number;
  key: string | null;
  type: JsonTreeValueType;
  value: unknown;
  preview: string;
  expandable: boolean;
  expanded: boolean;
  childCount: number;
  matched: boolean;
}

export function formatJsonTreeKeySegment(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
}

export function escapeJsonPointerSegment(seg: string): string {
  return seg.replace(/~/g, '~0').replace(/\//g, '~1');
}

export function unescapeJsonPointerSegment(seg: string): string {
  return seg.replace(/~1/g, '/').replace(/~0/g, '~');
}

export function jsonPathToDotPath(path: string): string {
  if (path === '$') return '';
  return path.startsWith('$.') ? path.slice(2) : path.startsWith('$') ? path.slice(1) : path;
}

function classifyValue(val: unknown): JsonTreeValueType {
  if (val === null) return 'null';
  if (Array.isArray(val)) return 'array';
  const t = typeof val;
  if (t === 'object') return 'object';
  if (t === 'number') return 'number';
  if (t === 'boolean') return 'boolean';
  return 'string';
}

function valueMatches(key: string | null, val: unknown, query: string): boolean {
  if (!query) return false;
  if (key && key.toLowerCase().includes(query)) return true;
  if (val === null) return 'null'.includes(query);
  if (typeof val !== 'object') return String(val).toLowerCase().includes(query);
  return false;
}

function subtreeHasMatch(key: string | null, val: unknown, query: string): boolean {
  if (!query) return true;
  if (valueMatches(key, val, query)) return true;
  if (Array.isArray(val)) {
    return val.some((item, idx) => subtreeHasMatch(`[${idx}]`, item, query));
  }
  if (val && typeof val === 'object') {
    return Object.entries(val as Record<string, unknown>).some(([k, v]) => subtreeHasMatch(k, v, query));
  }
  return false;
}

/** Flattens a parsed JSON value into visible indented rows with JSONPath, dot-path, and RFC 6901 JSON Pointer. */
export function flattenJsonTree(
  root: unknown,
  collapsedPaths: ReadonlySet<string>,
  searchQuery = ''
): JsonTreeRow[] {
  const rows: JsonTreeRow[] = [];
  const q = searchQuery.trim().toLowerCase();

  function walk(key: string | null, val: unknown, path: string, pointer: string, depth: number): void {
    if (q && !subtreeHasMatch(key, val, q)) return;

    const type = classifyValue(val);
    const expandable = type === 'object' || type === 'array';
    const childCount = type === 'array'
      ? (val as unknown[]).length
      : type === 'object'
        ? Object.keys(val as Record<string, unknown>).length
        : 0;
    const expanded = expandable && (!collapsedPaths.has(path) || q.length > 0);
    const preview = type === 'array'
      ? `[ ${childCount} ${childCount === 1 ? 'item' : 'items'} ]`
      : type === 'object'
        ? `{ ${childCount} ${childCount === 1 ? 'key' : 'keys'} }`
        : type === 'string'
          ? JSON.stringify(val)
          : String(val);

    rows.push({
      path,
      dotPath: jsonPathToDotPath(path),
      pointer,
      depth,
      key,
      type,
      value: val,
      preview,
      expandable,
      expanded,
      childCount,
      matched: valueMatches(key, val, q),
    });

    if (expandable && expanded) {
      if (type === 'array') {
        const arr = val as unknown[];
        arr.forEach((item, idx) => walk(`[${idx}]`, item, `${path}[${idx}]`, `${pointer}/${idx}`, depth + 1));
      } else {
        for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
          walk(k, v, `${path}${formatJsonTreeKeySegment(k)}`, `${pointer}/${escapeJsonPointerSegment(k)}`, depth + 1);
        }
      }
    }
  }

  walk(null, root, '$', '', 0);
  return rows;
}

/** Finds all JSONPaths in a parsed document whose property key matches keyName. */
export function findMatchingPathsByKey(root: unknown, keyName: string): string[] {
  const hits: string[] = [];
  const walk = (val: unknown, path: string): void => {
    if (Array.isArray(val)) {
      val.forEach((item, idx) => walk(item, `${path}[${idx}]`));
    } else if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        const nextPath = `${path}${formatJsonTreeKeySegment(k)}`;
        if (k === keyName) hits.push(nextPath);
        walk(v, nextPath);
      }
    }
  };
  walk(root, '$');
  return hits;
}

/** Generates a TypeScript interface/type declaration snippet for a node's runtime value. */
export function inferTypeScriptTypeFromValue(val: unknown, rootTypeName = 'RootValue'): string {
  const safeType = (raw: string) =>
    raw.replace(/[^A-Za-z0-9_$]+(.)/g, (_, c: string) => c.toUpperCase()).replace(/^[^A-Za-z_$]+/, '') || 'RootValue';

  const typeName = safeType(rootTypeName.charAt(0).toUpperCase() + rootTypeName.slice(1));

  const formatType = (v: unknown, indent = 0): string => {
    if (v === null) return 'null';
    if (Array.isArray(v)) {
      if (v.length === 0) return 'unknown[]';
      const elemTypes = Array.from(new Set(v.map(item => formatType(item, indent))));
      return elemTypes.length === 1
        ? `${elemTypes[0].includes('|') || elemTypes[0].includes('\n') ? `(${elemTypes[0]})` : elemTypes[0]}[]`
        : `Array<${elemTypes.join(' | ')}>`;
    }
    if (typeof v === 'object') {
      const entries = Object.entries(v as Record<string, unknown>);
      if (entries.length === 0) return 'Record<string, unknown>';
      const pad = '  '.repeat(indent + 1);
      const endPad = '  '.repeat(indent);
      const lines = entries.map(([k, child]) => {
        const keyExpr = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
        return `${pad}${keyExpr}: ${formatType(child, indent + 1)};`;
      });
      return `{\n${lines.join('\n')}\n${endPad}}`;
    }
    return typeof v;
  };

  const body = formatType(val, 0);
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    return `export interface ${typeName} ${body}`;
  }
  return `export type ${typeName} = ${body};`;
}

function parsePointerTokens(pointer: string): string[] {
  if (!pointer || pointer === '/') return [];
  return pointer
    .replace(/^\//, '')
    .split('/')
    .map(unescapeJsonPointerSegment);
}

function cloneJson(val: unknown): unknown {
  return JSON.parse(JSON.stringify(val));
}

function sortObjectNode(obj: Record<string, unknown>, deep: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(obj).sort((a, b) => a.localeCompare(b))) {
    const child = obj[key];
    if (deep && child && typeof child === 'object') {
      if (Array.isArray(child)) {
        out[key] = child.map(item =>
          item && typeof item === 'object' && !Array.isArray(item)
            ? sortObjectNode(item as Record<string, unknown>, true)
            : item
        );
      } else {
        out[key] = sortObjectNode(child as Record<string, unknown>, true);
      }
    } else {
      out[key] = child;
    }
  }
  return out;
}

/** Returns a cloned JSON value with object keys sorted at the specified RFC 6901 pointer. */
export function sortObjectKeysAtPointer(root: unknown, pointer: string, deep = false): unknown {
  const cloned = cloneJson(root);
  const tokens = parsePointerTokens(pointer);
  if (tokens.length === 0) {
    if (cloned && typeof cloned === 'object' && !Array.isArray(cloned)) {
      return sortObjectNode(cloned as Record<string, unknown>, deep);
    }
    return cloned;
  }

  let cur: unknown = cloned;
  for (let i = 0; i < tokens.length - 1; i++) {
    if (!cur || typeof cur !== 'object') return cloned;
    cur = (cur as Record<string, unknown>)[tokens[i]];
  }
  const last = tokens[tokens.length - 1];
  if (Array.isArray(cur)) {
    const idx = Number(last);
    const target = cur[idx];
    if (target && typeof target === 'object' && !Array.isArray(target)) {
      cur[idx] = sortObjectNode(target as Record<string, unknown>, deep);
    }
  } else if (cur && typeof cur === 'object') {
    const rec = cur as Record<string, unknown>;
    const target = rec[last];
    if (target && typeof target === 'object' && !Array.isArray(target)) {
      rec[last] = sortObjectNode(target as Record<string, unknown>, deep);
    }
  }
  return cloned;
}

/** Returns a cloned JSON value with the node at pointer replaced by newValue. */
export function updateValueAtPointer(root: unknown, pointer: string, newValue: unknown): unknown {
  const tokens = parsePointerTokens(pointer);
  if (tokens.length === 0) return cloneJson(newValue);
  const cloned = cloneJson(root);
  let cur: unknown = cloned;
  for (let i = 0; i < tokens.length - 1; i++) {
    if (!cur || typeof cur !== 'object') return cloned;
    cur = (cur as Record<string, unknown>)[tokens[i]];
  }
  const last = tokens[tokens.length - 1];
  if (Array.isArray(cur)) {
    const idx = Number(last);
    if (Number.isInteger(idx) && idx >= 0 && idx < cur.length) {
      cur[idx] = newValue;
    }
  } else if (cur && typeof cur === 'object') {
    (cur as Record<string, unknown>)[last] = newValue;
  }
  return cloned;
}

/** Returns a cloned JSON value with the property or array element at pointer removed. */
export function deleteNodeAtPointer(root: unknown, pointer: string): unknown {
  const tokens = parsePointerTokens(pointer);
  if (tokens.length === 0) return root;
  const cloned = cloneJson(root);
  let cur: unknown = cloned;
  for (let i = 0; i < tokens.length - 1; i++) {
    if (!cur || typeof cur !== 'object') return cloned;
    cur = (cur as Record<string, unknown>)[tokens[i]];
  }
  const last = tokens[tokens.length - 1];
  if (Array.isArray(cur)) {
    const idx = Number(last);
    if (Number.isInteger(idx) && idx >= 0 && idx < cur.length) {
      cur.splice(idx, 1);
    }
  } else if (cur && typeof cur === 'object') {
    delete (cur as Record<string, unknown>)[last];
  }
  return cloned;
}
