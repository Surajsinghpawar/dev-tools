export type JsonTreeValueType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface JsonTreeRow {
  path: string;
  depth: number;
  key: string | null;
  type: JsonTreeValueType;
  preview: string;
  expandable: boolean;
  expanded: boolean;
  childCount: number;
  matched: boolean;
}

export function formatJsonTreeKeySegment(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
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

/** Flattens a parsed JSON value into visible indented rows for interactive tree rendering. */
export function flattenJsonTree(
  root: unknown,
  collapsedPaths: ReadonlySet<string>,
  searchQuery = ''
): JsonTreeRow[] {
  const rows: JsonTreeRow[] = [];
  const q = searchQuery.trim().toLowerCase();

  function walk(key: string | null, val: unknown, path: string, depth: number): void {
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
      depth,
      key,
      type,
      preview,
      expandable,
      expanded,
      childCount,
      matched: valueMatches(key, val, q),
    });

    if (expandable && expanded) {
      if (type === 'array') {
        const arr = val as unknown[];
        arr.forEach((item, idx) => walk(`[${idx}]`, item, `${path}[${idx}]`, depth + 1));
      } else {
        for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
          walk(k, v, `${path}${formatJsonTreeKeySegment(k)}`, depth + 1);
        }
      }
    }
  }

  walk(null, root, '$', 0);
  return rows;
}
