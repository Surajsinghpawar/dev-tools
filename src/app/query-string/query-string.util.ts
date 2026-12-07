const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface QueryParamEntry {
  key: string;
  value: string;
}

export interface ParsedQueryResult {
  baseUrl: string;
  hash: string;
  entries: QueryParamEntry[];
  object: Record<string, string | string[]>;
  json: string;
}

export interface QueryParseOptions {
  sortKeys?: boolean;
}

export interface QuerySerializeOptions {
  sortKeys?: boolean;
  skipEmpty?: boolean;
  spaceAsPlus?: boolean;
}

/** Parses a full URL or raw query string into structured entries and grouped JSON. */
export function parseQueryToJson(raw: string, options?: QueryParseOptions): ParsedQueryResult {
  let trimmed = raw.trim();
  let baseUrl = '';
  let hash = '';
  let queryPart = trimmed;

  const hashIdx = trimmed.indexOf('#');
  if (hashIdx !== -1) {
    hash = trimmed.slice(hashIdx);
    trimmed = trimmed.slice(0, hashIdx);
  }

  const qIdx = trimmed.indexOf('?');
  if (qIdx !== -1) {
    baseUrl = trimmed.slice(0, qIdx);
    queryPart = trimmed.slice(qIdx + 1);
  } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    baseUrl = trimmed;
    queryPart = '';
  }

  const params = new URLSearchParams(queryPart);
  const entries: QueryParamEntry[] = [];
  const obj: Record<string, string | string[]> = {};

  params.forEach((value, key) => {
    entries.push({ key, value });
    if (UNSAFE_KEYS.has(key)) return;
    if (Object.hasOwn(obj, key)) {
      const prev = obj[key];
      obj[key] = Array.isArray(prev) ? [...prev, value] : [prev, value];
    } else {
      obj[key] = value;
    }
  });

  if (options?.sortKeys) {
    entries.sort((a, b) => a.key.localeCompare(b.key));
    const sortedObj: Record<string, string | string[]> = {};
    for (const k of Object.keys(obj).sort()) {
      sortedObj[k] = obj[k];
    }
    return {
      baseUrl,
      hash,
      entries,
      object: sortedObj,
      json: JSON.stringify(sortedObj, null, 2),
    };
  }

  return {
    baseUrl,
    hash,
    entries,
    object: obj,
    json: JSON.stringify(obj, null, 2),
  };
}

/** Converts a JSON object (including array values for repeated keys) into a query string or URL. */
export function jsonToQueryString(rawJson: string, baseUrl = '', options?: QuerySerializeOptions): string {
  const parsed = JSON.parse(rawJson);
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('JSON root must be an object (e.g. { "page": 1, "tag": ["a", "b"] })');
  }

  const record = parsed as Record<string, unknown>;
  const keys = options?.sortKeys ? Object.keys(record).sort() : Object.keys(record);
  const skipEmpty = Boolean(options?.skipEmpty);

  const params = new URLSearchParams();
  for (const key of keys) {
    const val = record[key];
    if (val === undefined) continue;
    if (Array.isArray(val)) {
      for (const item of val) {
        if (item !== undefined) {
          const strVal = typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item ?? '');
          if (skipEmpty && (item === null || strVal === '')) continue;
          params.append(key, strVal);
        }
      }
    } else if (typeof val === 'object' && val !== null) {
      params.append(key, JSON.stringify(val));
    } else {
      const strVal = String(val ?? '');
      if (skipEmpty && (val === null || strVal === '')) continue;
      params.append(key, strVal);
    }
  }

  let query = params.toString();
  if (options?.spaceAsPlus === false) {
    query = query.replace(/\+/g, '%20');
  }
  const cleanBase = baseUrl.trim().replace(/\?$/, '');
  if (!cleanBase) return query ? `?${query}` : '';
  return query ? `${cleanBase}${cleanBase.includes('?') ? '&' : '?'}${query}` : cleanBase;
}

/** Reconstructs a URL or query string directly from ordered QueryParamEntry items. */
export function rebuildQueryUrlFromEntries(
  baseUrl: string,
  hash: string,
  entries: readonly QueryParamEntry[],
  spaceAsPlus = true
): string {
  const params = new URLSearchParams();
  for (const e of entries) params.append(e.key, e.value);
  let q = params.toString();
  if (!spaceAsPlus) q = q.replace(/\+/g, '%20');
  const cleanBase = baseUrl.trim().replace(/\?$/, '');
  const prefix = cleanBase ? (q ? `${cleanBase}?${q}` : cleanBase) : (q ? `?${q}` : '');
  return hash ? `${prefix}${hash}` : prefix;
}

/** Rebuilds grouped JSON text from ordered QueryParamEntry items. */
export function queryEntriesToGroupedJson(entries: readonly QueryParamEntry[], sortKeys = false): string {
  const obj: Record<string, string | string[]> = {};
  for (const e of entries) {
    if (UNSAFE_KEYS.has(e.key)) continue;
    if (Object.hasOwn(obj, e.key)) {
      const prev = obj[e.key];
      obj[e.key] = Array.isArray(prev) ? [...prev, e.value] : [prev, e.value];
    } else {
      obj[e.key] = e.value;
    }
  }
  if (sortKeys) {
    const sorted: Record<string, string | string[]> = {};
    for (const k of Object.keys(obj).sort()) sorted[k] = obj[k];
    return JSON.stringify(sorted, null, 2);
  }
  return JSON.stringify(obj, null, 2);
}

/** Builds a copyable JavaScript fetch() call from baseUrl + entries. */
export function buildQueryFetchSnippet(baseUrl: string, entries: readonly QueryParamEntry[], spaceAsPlus = true): string {
  const targetBase = baseUrl.trim() || 'https://api.example.com/endpoint';
  const url = rebuildQueryUrlFromEntries(targetBase, '', entries, spaceAsPlus);
  return `fetch(${JSON.stringify(url)}, {\n  method: 'GET',\n  headers: { 'Accept': 'application/json' }\n});`;
}

/** Builds a copyable shell curl command from baseUrl + entries. */
export function buildQueryCurlSnippet(baseUrl: string, entries: readonly QueryParamEntry[], spaceAsPlus = true): string {
  const targetBase = baseUrl.trim() || 'https://api.example.com/endpoint';
  const url = rebuildQueryUrlFromEntries(targetBase, '', entries, spaceAsPlus);
  return `curl -X GET '${url.replace(/'/g, "'\\''")}' \\\n  -H 'Accept: application/json'`;
}
