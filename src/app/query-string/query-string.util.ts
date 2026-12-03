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

/** Parses a full URL or raw query string into structured entries and grouped JSON. */
export function parseQueryToJson(raw: string): ParsedQueryResult {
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

  return {
    baseUrl,
    hash,
    entries,
    object: obj,
    json: JSON.stringify(obj, null, 2),
  };
}

/** Converts a JSON object (including array values for repeated keys) into a query string or URL. */
export function jsonToQueryString(rawJson: string, baseUrl = ''): string {
  const parsed = JSON.parse(rawJson);
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('JSON root must be an object (e.g. { "page": 1, "tag": ["a", "b"] })');
  }

  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
    if (val === undefined) continue;
    if (Array.isArray(val)) {
      for (const item of val) {
        if (item !== undefined) {
          params.append(key, typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item ?? ''));
        }
      }
    } else if (typeof val === 'object' && val !== null) {
      params.append(key, JSON.stringify(val));
    } else {
      params.append(key, String(val ?? ''));
    }
  }

  const query = params.toString();
  const cleanBase = baseUrl.trim().replace(/\?$/, '');
  if (!cleanBase) return query ? `?${query}` : '';
  return query ? `${cleanBase}${cleanBase.includes('?') ? '&' : '?'}${query}` : cleanBase;
}
