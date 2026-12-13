import { generateCSharp, generateTypeScript } from '../json-models/models-gen.util';
import { inferJsonSchema } from '../json-schema/json-schema.util';
import { DbColumn, DbSchemaModel, DbSqlDialect, DbTable, parseSqlDdlToSchema } from '../schema-designer/db-schema.util';
import { diffDbSchemas } from '../schema-designer/schema-exports.util';
import { yamlToJson } from '../yaml-converter/yaml.util';

export type ContractFormatMode = 'auto' | 'openapi' | 'json-schema' | 'sql-ddl' | 'json-sample';
export type DetectedContractFormat = Exclude<ContractFormatMode, 'auto'>;
export type ContractSeverity = 'breaking' | 'warn' | 'safe' | 'info';
export type SemVerBump = 'MAJOR' | 'MINOR' | 'PATCH' | 'NONE';

export type SchemaDirection = 'request' | 'response' | 'bidirectional';

export interface ContractChangeItem {
  id: string;
  severity: ContractSeverity;
  scope:
    | 'endpoint'
    | 'request'
    | 'response'
    | 'parameter'
    | 'property'
    | 'table'
    | 'column'
    | 'constraint'
    | 'index'
    | 'metadata';
  path: string;
  title: string;
  detail: string;
  before?: string;
  after?: string;
  remediation?: string;
}

export interface ContractMigrationOutputs {
  sqlAlter: string;
  tsAdapter: string;
  csharpDto: string;
  changelogMarkdown: string;
}

export interface ContractAuditReport {
  detectedFormat: DetectedContractFormat;
  baseVersion: string;
  recommendedBump: SemVerBump;
  recommendedVersion: string;
  counts: {
    breaking: number;
    warn: number;
    safe: number;
    info: number;
    total: number;
  };
  changes: ContractChangeItem[];
  migrations: ContractMigrationOutputs;
  v1Summary: string;
  v2Summary: string;
  parseError?: string;
  checklist: string[];
}

export interface ContractPreset {
  id: string;
  label: string;
  format: DetectedContractFormat;
  baseVersion: string;
  dialect: DbSqlDialect;
  description: string;
  v1: string;
  v2: string;
}

type JsonObj = Record<string, unknown>;

const SEVERITY_ORDER: Record<ContractSeverity, number> = {
  breaking: 0,
  warn: 1,
  safe: 2,
  info: 3,
};

function isObject(val: unknown): val is JsonObj {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function tryParseJsonOrYaml(raw: string): { ok: true; value: unknown } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Input is empty.' };
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch {
    try {
      const converted = yamlToJson(trimmed);
      return { ok: true, value: JSON.parse(converted) };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Unable to parse input as JSON or YAML.' };
    }
  }
}

function looksLikeSqlDdl(raw: string): boolean {
  return /\bCREATE\s+(?:TABLE|UNIQUE\s+INDEX|INDEX|VIEW|SCHEMA)\b|\bALTER\s+TABLE\b/i.test(raw);
}

function isOpenApiDoc(val: unknown): val is JsonObj {
  if (!isObject(val)) return false;
  return (typeof val['openapi'] === 'string' || typeof val['swagger'] === 'string') &&
    (isObject(val['paths']) || isObject(val['components']));
}

function isJsonSchemaDoc(val: unknown): val is JsonObj {
  if (!isObject(val)) return false;
  if (typeof val['$schema'] === 'string') return true;
  if (isObject(val['properties']) || isObject(val['$defs']) || isObject(val['definitions'])) return true;
  if (Array.isArray(val['allOf']) || Array.isArray(val['oneOf']) || Array.isArray(val['anyOf'])) return true;
  if (typeof val['type'] === 'string' && ['object', 'array', 'string', 'number', 'integer', 'boolean'].includes(val['type'])) {
    if ('required' in val || 'items' in val || 'enum' in val || 'additionalProperties' in val) return true;
  }
  return false;
}

export function detectContractFormat(v1Raw: string, v2Raw: string): DetectedContractFormat {
  const v1Trim = v1Raw.trim();
  const v2Trim = v2Raw.trim();

  const p1 = tryParseJsonOrYaml(v1Trim);
  const p2 = tryParseJsonOrYaml(v2Trim);

  if ((p1.ok && isOpenApiDoc(p1.value)) || (p2.ok && isOpenApiDoc(p2.value))) {
    return 'openapi';
  }
  if ((p1.ok && isJsonSchemaDoc(p1.value)) || (p2.ok && isJsonSchemaDoc(p2.value))) {
    return 'json-schema';
  }
  if (looksLikeSqlDdl(v1Trim) || looksLikeSqlDdl(v2Trim)) {
    return 'sql-ddl';
  }
  if (p1.ok || p2.ok) {
    return 'json-sample';
  }
  return 'json-schema';
}

function resolvePointer(root: unknown, ref: string, seen = new Set<string>()): unknown {
  if (!ref.startsWith('#/')) return undefined;
  if (seen.has(ref)) return undefined;
  seen.add(ref);
  const parts = ref
    .slice(2)
    .split('/')
    .map(p => p.replace(/~1/g, '/').replace(/~0/g, '~'));
  let cur: unknown = root;
  for (const part of parts) {
    if (!isObject(cur)) return undefined;
    cur = cur[part];
  }
  if (isObject(cur) && typeof cur['$ref'] === 'string') {
    const nested = resolvePointer(root, cur['$ref'], seen);
    if (isObject(nested)) return { ...nested, ...cur, $ref: undefined };
  }
  return cur;
}

function resolveSchema(node: unknown, root: unknown, depth = 0): JsonObj {
  if (depth > 8 || !isObject(node)) return {};
  let resolved: JsonObj = { ...node };
  if (typeof node['$ref'] === 'string') {
    const target = resolvePointer(root, node['$ref']);
    if (isObject(target)) {
      resolved = { ...resolveSchema(target, root, depth + 1), ...node };
      delete resolved['$ref'];
    }
  }
  if (Array.isArray(resolved['allOf']) && resolved['allOf'].length > 0) {
    const mergedProps: JsonObj = isObject(resolved['properties']) ? { ...(resolved['properties'] as JsonObj) } : {};
    const mergedReq = new Set<string>(Array.isArray(resolved['required']) ? resolved['required'].map(String) : []);
    let inferredType = resolved['type'];
    for (const part of resolved['allOf']) {
      const sub = resolveSchema(part, root, depth + 1);
      if (isObject(sub['properties'])) {
        Object.assign(mergedProps, sub['properties']);
      }
      if (Array.isArray(sub['required'])) {
        for (const r of sub['required']) mergedReq.add(String(r));
      }
      if (!inferredType && sub['type']) inferredType = sub['type'];
    }
    if (Object.keys(mergedProps).length > 0) resolved['properties'] = mergedProps;
    if (mergedReq.size > 0) resolved['required'] = Array.from(mergedReq);
    if (inferredType && !resolved['type']) resolved['type'] = inferredType;
  }
  return resolved;
}

interface NormalizedTypeInfo {
  types: string[];
  nullable: boolean;
}

function getNormalizedTypes(schema: JsonObj, root: unknown): NormalizedTypeInfo {
  const types = new Set<string>();
  let nullable = schema['nullable'] === true;

  const rawType = schema['type'];
  if (typeof rawType === 'string') {
    if (rawType === 'null') nullable = true;
    else types.add(rawType);
  } else if (Array.isArray(rawType)) {
    for (const t of rawType) {
      if (t === 'null') nullable = true;
      else if (typeof t === 'string') types.add(t);
    }
  }

  for (const unionKey of ['oneOf', 'anyOf'] as const) {
    const arr = schema[unionKey];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        const sub = resolveSchema(item, root);
        const subInfo = getNormalizedTypes(sub, root);
        for (const t of subInfo.types) types.add(t);
        if (subInfo.nullable) nullable = true;
      }
    }
  }

  if (types.size === 0) {
    if (isObject(schema['properties'])) types.add('object');
    else if (schema['items']) types.add('array');
  }

  return { types: Array.from(types).sort(), nullable };
}

function formatTypeSummary(info: NormalizedTypeInfo): string {
  const base = info.types.length > 0 ? info.types.join(' | ') : 'any';
  return info.nullable ? `${base} | null` : base;
}

function isWideningTypePair(oldT: string[], newT: string[]): boolean {
  if (oldT.length === 1 && newT.length === 1 && oldT[0] === 'integer' && newT[0] === 'number') {
    return true;
  }
  return oldT.length > 0 && newT.length > oldT.length && oldT.every(t => newT.includes(t));
}

function isNarrowingTypePair(oldT: string[], newT: string[]): boolean {
  if (oldT.length === 1 && newT.length === 1 && oldT[0] === 'number' && newT[0] === 'integer') {
    return true;
  }
  return newT.length > 0 && oldT.length > newT.length && newT.every(t => oldT.includes(t));
}

function diffJsonSchemaNodes(
  v1RawNode: unknown,
  v2RawNode: unknown,
  v1Root: unknown,
  v2Root: unknown,
  path: string,
  direction: SchemaDirection,
  changes: ContractChangeItem[],
  depth = 0
): void {
  if (depth > 12) return;
  const s1 = resolveSchema(v1RawNode, v1Root);
  const s2 = resolveSchema(v2RawNode, v2Root);

  const scope: ContractChangeItem['scope'] =
    direction === 'request' ? 'request' : direction === 'response' ? 'response' : 'property';

  const t1 = getNormalizedTypes(s1, v1Root);
  const t2 = getNormalizedTypes(s2, v2Root);
  const t1Label = formatTypeSummary(t1);
  const t2Label = formatTypeSummary(t2);

  if (t1.types.join(',') !== t2.types.join(',')) {
    const widening = isWideningTypePair(t1.types, t2.types);
    const narrowing = isNarrowingTypePair(t1.types, t2.types);
    let sev: ContractSeverity = 'breaking';
    let title = `Type changed (${t1Label} -> ${t2Label})`;
    let remediation = `Keep ${t1Label} or support a versioned transition field.`;

    if (direction === 'request' && widening) {
      sev = 'safe';
      title = `Accepted input type widened (${t1Label} -> ${t2Label})`;
      remediation = 'No action needed for existing callers.';
    } else if (direction === 'response' && widening) {
      sev = 'breaking';
      title = `Response type widened (${t1Label} -> ${t2Label})`;
      remediation = 'Consumers expecting strict types may fail deserialization.';
    } else if (narrowing) {
      sev = direction === 'response' ? 'warn' : 'breaking';
      title = `Type narrowed (${t1Label} -> ${t2Label})`;
    }

    changes.push({
      id: `type-${path}-${changes.length}`,
      severity: sev,
      scope,
      path,
      title,
      detail: `Schema type at ${path} changed from "${t1Label}" to "${t2Label}".`,
      before: t1Label,
      after: t2Label,
      remediation,
    });
  }

  if (t1.nullable !== t2.nullable) {
    const becameNullable = !t1.nullable && t2.nullable;
    const sev: ContractSeverity =
      direction === 'request'
        ? becameNullable ? 'safe' : 'breaking'
        : becameNullable ? 'breaking' : 'safe';
    changes.push({
      id: `null-${path}-${changes.length}`,
      severity: sev,
      scope,
      path,
      title: becameNullable ? 'Field became nullable' : 'Field became non-nullable',
      detail: becameNullable
        ? `${path} can now be null in v2.`
        : `${path} no longer permits null in v2.`,
      before: t1.nullable ? 'nullable' : 'non-null',
      after: t2.nullable ? 'nullable' : 'non-null',
      remediation:
        sev === 'breaking'
          ? becameNullable
            ? 'Ensure consumers guard against null values before reading.'
            : 'Provide a non-null default before callers send null.'
          : undefined,
    });
  }

  // Format change
  if (s1['format'] !== s2['format'] && (s1['format'] || s2['format'])) {
    const sev: ContractSeverity = s2['format'] && !s1['format']
      ? (direction === 'response' ? 'info' : 'breaking')
      : 'warn';
    changes.push({
      id: `format-${path}-${changes.length}`,
      severity: sev,
      scope,
      path,
      title: 'Format constraint changed',
      detail: `Format shifted from "${String(s1['format'] ?? 'none')}" to "${String(s2['format'] ?? 'none')}".`,
      before: String(s1['format'] ?? 'none'),
      after: String(s2['format'] ?? 'none'),
    });
  }

  // Pattern change
  if (s1['pattern'] !== s2['pattern'] && (s1['pattern'] || s2['pattern'])) {
    changes.push({
      id: `pattern-${path}-${changes.length}`,
      severity: s2['pattern'] ? 'breaking' : 'safe',
      scope,
      path,
      title: s2['pattern'] ? 'Regex pattern tightened/changed' : 'Regex pattern removed',
      detail: `Validation pattern at ${path} changed.`,
      before: String(s1['pattern'] ?? 'none'),
      after: String(s2['pattern'] ?? 'none'),
    });
  }

  // Numeric & string bounds
  const minBounds: Array<'minLength' | 'minimum' | 'minItems'> = ['minLength', 'minimum', 'minItems'];
  for (const key of minBounds) {
    const v1 = typeof s1[key] === 'number' ? (s1[key] as number) : undefined;
    const v2 = typeof s2[key] === 'number' ? (s2[key] as number) : undefined;
    if (v1 !== v2 && (v1 !== undefined || v2 !== undefined)) {
      const stricter = v2 !== undefined && (v1 === undefined || v2 > v1);
      changes.push({
        id: `min-${key}-${path}-${changes.length}`,
        severity: stricter ? (direction === 'response' ? 'info' : 'breaking') : (direction === 'response' ? 'warn' : 'safe'),
        scope,
        path,
        title: `${key} ${stricter ? 'increased (stricter)' : 'relaxed'}`,
        detail: `${key} at ${path} changed from ${v1 ?? 'unset'} to ${v2 ?? 'unset'}.`,
        before: String(v1 ?? 'unset'),
        after: String(v2 ?? 'unset'),
      });
    }
  }

  const maxBounds: Array<'maxLength' | 'maximum' | 'maxItems'> = ['maxLength', 'maximum', 'maxItems'];
  for (const key of maxBounds) {
    const v1 = typeof s1[key] === 'number' ? (s1[key] as number) : undefined;
    const v2 = typeof s2[key] === 'number' ? (s2[key] as number) : undefined;
    if (v1 !== v2 && (v1 !== undefined || v2 !== undefined)) {
      const stricter = v2 !== undefined && (v1 === undefined || v2 < v1);
      changes.push({
        id: `max-${key}-${path}-${changes.length}`,
        severity: stricter ? 'breaking' : 'safe',
        scope,
        path,
        title: `${key} ${stricter ? 'decreased (stricter)' : 'increased'}`,
        detail: `${key} at ${path} changed from ${v1 ?? 'unset'} to ${v2 ?? 'unset'}.`,
        before: String(v1 ?? 'unset'),
        after: String(v2 ?? 'unset'),
        remediation: stricter ? 'Verify existing producers/consumers do not exceed the new cap.' : undefined,
      });
    }
  }

  // Enum diff
  const e1 = Array.isArray(s1['enum']) ? s1['enum'].map(v => JSON.stringify(v)) : [];
  const e2 = Array.isArray(s2['enum']) ? s2['enum'].map(v => JSON.stringify(v)) : [];
  if (e1.length > 0 || e2.length > 0) {
    const removed = e1.filter(x => !e2.includes(x));
    const added = e2.filter(x => !e1.includes(x));
    if (e1.length > 0 && e2.length === 0) {
      changes.push({
        id: `enum-remall-${path}-${changes.length}`,
        severity: direction === 'request' ? 'safe' : 'warn',
        scope,
        path,
        title: 'Enum constraint removed',
        detail: `${path} is no longer restricted to [${e1.join(', ')}].`,
        before: e1.join(', '),
        after: 'unconstrained',
      });
    } else if (e1.length === 0 && e2.length > 0) {
      changes.push({
        id: `enum-addall-${path}-${changes.length}`,
        severity: direction === 'response' ? 'info' : 'breaking',
        scope,
        path,
        title: 'Enum constraint introduced',
        detail: `${path} now restricts values to [${e2.join(', ')}].`,
        before: 'unconstrained',
        after: e2.join(', '),
      });
    } else {
      if (removed.length > 0) {
        changes.push({
          id: `enum-del-${path}-${changes.length}`,
          severity: direction === 'response' ? 'info' : 'breaking',
          scope,
          path,
          title: `Enum value(s) removed: ${removed.join(', ')}`,
          detail: `Removed allowed values from ${path}.`,
          before: e1.join(', '),
          after: e2.join(', '),
          remediation: 'Keep legacy enum values mapped during deprecation period.',
        });
      }
      if (added.length > 0) {
        changes.push({
          id: `enum-add-${path}-${changes.length}`,
          severity: direction === 'request' ? 'safe' : 'warn',
          scope,
          path,
          title: `Enum value(s) added: ${added.join(', ')}`,
          detail: `Added enum members to ${path}. Exhaustive client switches may hit default fallback.`,
          before: e1.join(', '),
          after: e2.join(', '),
        });
      }
    }
  }

  // Object properties
  const p1 = isObject(s1['properties']) ? (s1['properties'] as JsonObj) : {};
  const p2 = isObject(s2['properties']) ? (s2['properties'] as JsonObj) : {};
  const req1 = new Set<string>(Array.isArray(s1['required']) ? s1['required'].map(String) : []);
  const req2 = new Set<string>(Array.isArray(s2['required']) ? s2['required'].map(String) : []);
  const allProps = Array.from(new Set([...Object.keys(p1), ...Object.keys(p2)])).sort();

  for (const key of allProps) {
    const childPath = `${path}.${key}`;
    const in1 = key in p1;
    const in2 = key in p2;

    if (in1 && !in2) {
      changes.push({
        id: `prop-del-${childPath}-${changes.length}`,
        severity: 'breaking',
        scope,
        path: childPath,
        title: `Property removed: ${key}`,
        detail: `${childPath} existed in v1 (${req1.has(key) ? 'required' : 'optional'}) and was removed in v2.`,
        before: req1.has(key) ? 'required' : 'optional',
        after: 'removed',
        remediation: `Mark ${key} deprecated in v1 first or continue populating it for backward compatibility.`,
      });
    } else if (!in1 && in2) {
      const isNowReq = req2.has(key);
      const sev: ContractSeverity =
        direction === 'response'
          ? 'safe'
          : isNowReq ? 'breaking' : 'safe';
      changes.push({
        id: `prop-add-${childPath}-${changes.length}`,
        severity: sev,
        scope,
        path: childPath,
        title: `Property added: ${key}${isNowReq ? ' (required)' : ''}`,
        detail: isNowReq
          ? `New required property ${childPath} added in v2.`
          : `New optional property ${childPath} added in v2.`,
        before: 'absent',
        after: isNowReq ? 'required' : 'optional',
        remediation:
          sev === 'breaking'
            ? `Make ${key} optional with a server-side default for v1 clients.`
            : undefined,
      });
    } else {
      const wasReq = req1.has(key);
      const isReq = req2.has(key);
      if (wasReq !== isReq) {
        const becameReq = !wasReq && isReq;
        const sev: ContractSeverity =
          direction === 'request'
            ? becameReq ? 'breaking' : 'safe'
            : direction === 'response'
              ? becameReq ? 'safe' : 'breaking'
              : becameReq ? 'breaking' : 'warn';
        changes.push({
          id: `req-${childPath}-${changes.length}`,
          severity: sev,
          scope,
          path: childPath,
          title: becameReq ? `Property became required: ${key}` : `Property became optional: ${key}`,
          detail: becameReq
            ? `${childPath} changed from optional to required.`
            : `${childPath} changed from required to optional.`,
          before: wasReq ? 'required' : 'optional',
          after: isReq ? 'required' : 'optional',
          remediation:
            sev === 'breaking'
              ? becameReq
                ? `Provide a fallback default for callers omitting ${key}.`
                : `Ensure downstream consumers null-check ${key}.`
              : undefined,
        });
      }
      diffJsonSchemaNodes(p1[key], p2[key], v1Root, v2Root, childPath, direction, changes, depth + 1);
    }
  }

  // Array items
  if (s1['items'] && s2['items']) {
    diffJsonSchemaNodes(s1['items'], s2['items'], v1Root, v2Root, `${path}[]`, direction, changes, depth + 1);
  }
}

interface EndpointEntry {
  method: string;
  rawPath: string;
  normPath: string;
  operation: JsonObj;
}

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];

function normalizePathPattern(pathStr: string): string {
  return pathStr.replace(/\{[^}]+\}/g, '{}');
}

function collectEndpoints(doc: JsonObj): Map<string, EndpointEntry> {
  const map = new Map<string, EndpointEntry>();
  const paths = isObject(doc['paths']) ? (doc['paths'] as JsonObj) : {};
  for (const [rawPath, pathItem] of Object.entries(paths)) {
    if (!isObject(pathItem)) continue;
    for (const m of HTTP_METHODS) {
      const op = pathItem[m];
      if (!isObject(op)) continue;
      const method = m.toUpperCase();
      const normPath = normalizePathPattern(rawPath);
      map.set(`${method} ${normPath}`, { method, rawPath, normPath, operation: op });
    }
  }
  return map;
}

function extractParams(op: JsonObj, doc: JsonObj): Map<string, JsonObj> {
  const out = new Map<string, JsonObj>();
  const params = Array.isArray(op['parameters']) ? op['parameters'] : [];
  for (const raw of params) {
    const p = resolveSchema(raw, doc);
    const name = String(p['name'] ?? '');
    const loc = String(p['in'] ?? 'query');
    if (name) out.set(`${loc}:${name}`, p);
  }
  return out;
}

function extractBodySchema(op: JsonObj, doc: JsonObj): JsonObj | undefined {
  const rb = resolveSchema(op['requestBody'], doc);
  const content = isObject(rb['content']) ? (rb['content'] as JsonObj) : {};
  const media =
    (isObject(content['application/json']) ? content['application/json'] : undefined) ??
    Object.values(content).find(isObject);
  if (isObject(media) && isObject(media['schema'])) {
    return media['schema'] as JsonObj;
  }
  return undefined;
}

function extractResponses(op: JsonObj, doc: JsonObj): Map<string, JsonObj | undefined> {
  const out = new Map<string, JsonObj | undefined>();
  const resps = isObject(op['responses']) ? (op['responses'] as JsonObj) : {};
  for (const [status, rawResp] of Object.entries(resps)) {
    const resp = resolveSchema(rawResp, doc);
    const content = isObject(resp['content']) ? (resp['content'] as JsonObj) : {};
    const media =
      (isObject(content['application/json']) ? content['application/json'] : undefined) ??
      Object.values(content).find(isObject);
    out.set(status, isObject(media) && isObject(media['schema']) ? (media['schema'] as JsonObj) : undefined);
  }
  return out;
}

function diffOpenApiDocs(v1Doc: JsonObj, v2Doc: JsonObj, changes: ContractChangeItem[]): { v1Summary: string; v2Summary: string } {
  const eps1 = collectEndpoints(v1Doc);
  const eps2 = collectEndpoints(v2Doc);
  const allKeys = Array.from(new Set([...eps1.keys(), ...eps2.keys()])).sort();

  for (const key of allKeys) {
    const e1 = eps1.get(key);
    const e2 = eps2.get(key);
    if (e1 && !e2) {
      changes.push({
        id: `ep-del-${key}-${changes.length}`,
        severity: 'breaking',
        scope: 'endpoint',
        path: `${e1.method} ${e1.rawPath}`,
        title: `Endpoint removed: ${e1.method} ${e1.rawPath}`,
        detail: `Operation ${e1.method} ${e1.rawPath} is missing in v2.`,
        before: 'present',
        after: 'removed',
        remediation: 'Preserve a compatibility route or return 301/410 sunset headers first.',
      });
      continue;
    }
    if (!e1 && e2) {
      changes.push({
        id: `ep-add-${key}-${changes.length}`,
        severity: 'safe',
        scope: 'endpoint',
        path: `${e2.method} ${e2.rawPath}`,
        title: `Endpoint added: ${e2.method} ${e2.rawPath}`,
        detail: `New operation ${e2.method} ${e2.rawPath} introduced in v2.`,
        before: 'absent',
        after: 'present',
      });
      continue;
    }
    if (!e1 || !e2) continue;

    const epPath = `${e2.method} ${e2.rawPath}`;
    if (!e1.operation['deprecated'] && e2.operation['deprecated'] === true) {
      changes.push({
        id: `ep-dep-${key}-${changes.length}`,
        severity: 'warn',
        scope: 'endpoint',
        path: epPath,
        title: `Endpoint marked deprecated`,
        detail: `${epPath} was flagged deprecated in v2.`,
        before: 'active',
        after: 'deprecated',
      });
    }

    // Parameters diff
    const p1 = extractParams(e1.operation, v1Doc);
    const p2 = extractParams(e2.operation, v2Doc);
    for (const [pKey, param1] of p1.entries()) {
      const param2 = p2.get(pKey);
      const paramPath = `${epPath} [${pKey}]`;
      if (!param2) {
        changes.push({
          id: `param-del-${paramPath}-${changes.length}`,
          severity: 'warn',
          scope: 'parameter',
          path: paramPath,
          title: `Parameter removed: ${String(param1['name'])}`,
          detail: `Parameter ${pKey} was removed in v2.`,
          before: param1['required'] ? 'required' : 'optional',
          after: 'removed',
        });
      } else {
        const r1 = Boolean(param1['required']);
        const r2 = Boolean(param2['required']);
        if (!r1 && r2) {
          changes.push({
            id: `param-req-${paramPath}-${changes.length}`,
            severity: 'breaking',
            scope: 'parameter',
            path: paramPath,
            title: `Parameter became required: ${String(param2['name'])}`,
            detail: `${pKey} changed from optional to required.`,
            before: 'optional',
            after: 'required',
          });
        } else if (r1 && !r2) {
          changes.push({
            id: `param-opt-${paramPath}-${changes.length}`,
            severity: 'safe',
            scope: 'parameter',
            path: paramPath,
            title: `Parameter became optional: ${String(param2['name'])}`,
            detail: `${pKey} changed from required to optional.`,
            before: 'required',
            after: 'optional',
          });
        }
        if (isObject(param1['schema']) && isObject(param2['schema'])) {
          diffJsonSchemaNodes(param1['schema'], param2['schema'], v1Doc, v2Doc, paramPath, 'request', changes);
        }
      }
    }
    for (const [pKey, param2] of p2.entries()) {
      if (!p1.has(pKey)) {
        const isReq = Boolean(param2['required']);
        changes.push({
          id: `param-add-${epPath}-${pKey}-${changes.length}`,
          severity: isReq ? 'breaking' : 'safe',
          scope: 'parameter',
          path: `${epPath} [${pKey}]`,
          title: `Parameter added: ${String(param2['name'])}${isReq ? ' (required)' : ''}`,
          detail: `New ${isReq ? 'required' : 'optional'} parameter ${pKey} added in v2.`,
          before: 'absent',
          after: isReq ? 'required' : 'optional',
        });
      }
    }

    // Request body
    const b1 = extractBodySchema(e1.operation, v1Doc);
    const b2 = extractBodySchema(e2.operation, v2Doc);
    if (b1 && b2) {
      diffJsonSchemaNodes(b1, b2, v1Doc, v2Doc, `${epPath} requestBody`, 'request', changes);
    } else if (!b1 && b2) {
      const rb2 = resolveSchema(e2.operation['requestBody'], v2Doc);
      changes.push({
        id: `rb-add-${epPath}-${changes.length}`,
        severity: rb2['required'] === true ? 'breaking' : 'warn',
        scope: 'request',
        path: `${epPath} requestBody`,
        title: 'Request body added',
        detail: `v2 expects a requestBody payload${rb2['required'] === true ? ' (required)' : ''}.`,
      });
    } else if (b1 && !b2) {
      changes.push({
        id: `rb-del-${epPath}-${changes.length}`,
        severity: 'breaking',
        scope: 'request',
        path: `${epPath} requestBody`,
        title: 'Request body removed',
        detail: `v2 dropped the v1 requestBody definition.`,
      });
    }

    // Responses
    const r1Map = extractResponses(e1.operation, v1Doc);
    const r2Map = extractResponses(e2.operation, v2Doc);
    for (const [status, rs1] of r1Map.entries()) {
      if (!r2Map.has(status)) {
        changes.push({
          id: `resp-del-${epPath}-${status}-${changes.length}`,
          severity: status.startsWith('2') ? 'breaking' : 'info',
          scope: 'response',
          path: `${epPath} [${status}]`,
          title: `Response status ${status} removed`,
          detail: `Response code ${status} removed in v2.`,
          before: status,
          after: 'removed',
        });
        continue;
      }
      const rs2 = r2Map.get(status);
      if (rs1 && rs2) {
        diffJsonSchemaNodes(rs1, rs2, v1Doc, v2Doc, `${epPath} [${status}]`, 'response', changes);
      }
    }
    for (const status of r2Map.keys()) {
      if (!r1Map.has(status)) {
        changes.push({
          id: `resp-add-${epPath}-${status}-${changes.length}`,
          severity: status.startsWith('2') ? 'safe' : 'info',
          scope: 'response',
          path: `${epPath} [${status}]`,
          title: `Response status ${status} added`,
          detail: `New response status ${status} documented in v2.`,
        });
      }
    }
  }

  const schemas1 = isObject(v1Doc['components']) && isObject((v1Doc['components'] as JsonObj)['schemas'])
    ? Object.keys((v1Doc['components'] as JsonObj)['schemas'] as JsonObj).length
    : 0;
  const schemas2 = isObject(v2Doc['components']) && isObject((v2Doc['components'] as JsonObj)['schemas'])
    ? Object.keys((v2Doc['components'] as JsonObj)['schemas'] as JsonObj).length
    : 0;

  return {
    v1Summary: `${eps1.size} endpoint(s), ${schemas1} component schema(s)`,
    v2Summary: `${eps2.size} endpoint(s), ${schemas2} component schema(s)`,
  };
}

function tableKey(t: DbTable): string {
  return (t.schema ? `${t.schema}.${t.name}` : t.name).toLowerCase();
}

function parseColLen(len?: string): number | undefined {
  if (!len) return undefined;
  const num = Number(len.split(',')[0].trim());
  return Number.isFinite(num) ? num : undefined;
}

function normalizeSqlTypeFamily(type: string): string {
  const t = type.trim().toUpperCase();
  if (['INT', 'INTEGER', 'INT4', 'SMALLINT', 'TINYINT'].includes(t)) return 'INT';
  if (['BIGINT', 'INT8'].includes(t)) return 'BIGINT';
  if (['VARCHAR', 'NVARCHAR', 'TEXT', 'CHAR', 'NCHAR', 'CHARACTER VARYING'].includes(t)) return 'STRING';
  if (['DECIMAL', 'NUMERIC', 'FLOAT', 'REAL', 'DOUBLE', 'DOUBLE PRECISION', 'MONEY'].includes(t)) return 'DECIMAL';
  if (['BIT', 'BOOLEAN', 'BOOL'].includes(t)) return 'BOOL';
  if (['DATETIME', 'DATETIME2', 'TIMESTAMP', 'TIMESTAMPTZ', 'DATE'].includes(t)) return 'DATETIME';
  if (['UUID', 'UNIQUEIDENTIFIER'].includes(t)) return 'UUID';
  return t;
}

function formatColType(col: DbColumn): string {
  const nullLabel = col.nullable && !col.primaryKey ? 'NULL' : 'NOT NULL';
  return `${col.type}${col.length ? `(${col.length})` : ''} ${nullLabel}`;
}

function diffSqlModels(
  m1: DbSchemaModel,
  m2: DbSchemaModel,
  changes: ContractChangeItem[]
): void {
  const t1Map = new Map(m1.tables.map(t => [tableKey(t), t]));
  const t2Map = new Map(m2.tables.map(t => [tableKey(t), t]));

  for (const [key, t1] of t1Map.entries()) {
    const t2 = t2Map.get(key);
    const tDisplay = t1.schema ? `${t1.schema}.${t1.name}` : t1.name;
    if (!t2) {
      changes.push({
        id: `tbl-del-${key}-${changes.length}`,
        severity: 'breaking',
        scope: 'table',
        path: tDisplay,
        title: `Table dropped: ${tDisplay}`,
        detail: `Table ${tDisplay} (${t1.columns.length} columns) removed in v2.`,
        before: `${t1.columns.length} columns`,
        after: 'dropped',
        remediation: 'Provide a compatibility view or archive data before executing DROP TABLE.',
      });
      continue;
    }

    const c1Map = new Map(t1.columns.map(c => [c.name.toLowerCase(), c]));
    const c2Map = new Map(t2.columns.map(c => [c.name.toLowerCase(), c]));

    for (const [ck, c1] of c1Map.entries()) {
      const c2 = c2Map.get(ck);
      const colPath = `${tDisplay}.${c1.name}`;
      if (!c2) {
        changes.push({
          id: `col-del-${colPath}-${changes.length}`,
          severity: 'breaking',
          scope: 'column',
          path: colPath,
          title: `Column dropped: ${colPath}`,
          detail: `Column ${c1.name} (${formatColType(c1)}) removed in v2.`,
          before: formatColType(c1),
          after: 'dropped',
          remediation: 'Stop reading/writing this column in application code before deploying the DROP COLUMN migration.',
        });
        continue;
      }

      const fam1 = normalizeSqlTypeFamily(c1.type);
      const fam2 = normalizeSqlTypeFamily(c2.type);
      const len1 = parseColLen(c1.length);
      const len2 = parseColLen(c2.length);

      if (fam1 !== fam2) {
        const safeIntWiden = fam1 === 'INT' && fam2 === 'BIGINT';
        changes.push({
          id: `col-type-${colPath}-${changes.length}`,
          severity: safeIntWiden ? 'warn' : 'breaking',
          scope: 'column',
          path: colPath,
          title: `Column type changed: ${c1.type} -> ${c2.type}`,
          detail: `${colPath} type family changed from ${c1.type} to ${c2.type}.`,
          before: formatColType(c1),
          after: formatColType(c2),
          remediation: safeIntWiden
            ? 'Verify downstream ORM mappings accommodate 64-bit integers.'
            : 'Backfill with explicit CAST/USING expression or migrate via shadow column.',
        });
      } else if (len1 !== undefined && len2 !== undefined && len1 !== len2) {
        const shrunk = len2 < len1;
        changes.push({
          id: `col-len-${colPath}-${changes.length}`,
          severity: shrunk ? 'breaking' : 'safe',
          scope: 'column',
          path: colPath,
          title: shrunk ? `Column length narrowed (${len1} -> ${len2})` : `Column length widened (${len1} -> ${len2})`,
          detail: `${colPath} length updated from (${len1}) to (${len2}).`,
          before: formatColType(c1),
          after: formatColType(c2),
          remediation: shrunk ? 'Truncate or reject oversized existing rows before shrinking column width.' : undefined,
        });
      }

      const n1 = c1.nullable && !c1.primaryKey;
      const n2 = c2.nullable && !c2.primaryKey;
      if (n1 !== n2) {
        const tightened = n1 && !n2;
        changes.push({
          id: `col-null-${colPath}-${changes.length}`,
          severity: tightened ? 'breaking' : 'warn',
          scope: 'constraint',
          path: colPath,
          title: tightened ? `Nullability tightened (NULL -> NOT NULL)` : `Nullability relaxed (NOT NULL -> NULL)`,
          detail: tightened
            ? `${colPath} became NOT NULL${c2.defaultValue ? ` (default: ${c2.defaultValue})` : ' without DEFAULT'}.`
            : `${colPath} became nullable; readers expecting non-null values should guard against NULL.`,
          before: n1 ? 'NULL' : 'NOT NULL',
          after: n2 ? 'NULL' : 'NOT NULL',
          remediation: tightened
            ? 'Backfill existing NULL rows before applying NOT NULL.'
            : 'Update DTOs and projections to mark this property nullable.',
        });
      }

      if (c1.unique !== c2.unique) {
        changes.push({
          id: `col-uq-${colPath}-${changes.length}`,
          severity: c2.unique ? 'warn' : 'info',
          scope: 'constraint',
          path: colPath,
          title: c2.unique ? 'UNIQUE constraint added' : 'UNIQUE constraint dropped',
          detail: c2.unique
            ? `${colPath} now enforces uniqueness; duplicate legacy data will fail migration.`
            : `${colPath} no longer enforces uniqueness.`,
        });
      }
    }

    for (const [ck, c2] of c2Map.entries()) {
      if (!c1Map.has(ck)) {
        const colPath = `${tDisplay}.${c2.name}`;
        const isNotNull = !c2.nullable || c2.primaryKey;
        const hasDefault = Boolean(c2.defaultValue);
        const sev: ContractSeverity = isNotNull && !hasDefault ? 'breaking' : isNotNull ? 'warn' : 'safe';
        changes.push({
          id: `col-add-${colPath}-${changes.length}`,
          severity: sev,
          scope: 'column',
          path: colPath,
          title: `Column added: ${colPath} (${formatColType(c2)})`,
          detail:
            sev === 'breaking'
              ? `New NOT NULL column ${colPath} added without DEFAULT; older inserts and non-empty tables will fail.`
              : `New column ${colPath} added (${hasDefault ? `default ${c2.defaultValue}` : 'nullable'}).`,
          before: 'absent',
          after: formatColType(c2),
          remediation:
            sev === 'breaking'
              ? 'Add a DEFAULT constraint or deploy as NULLable first, backfill, then alter to NOT NULL.'
              : undefined,
        });
      }
    }

    // Indexes
    const i1 = new Set(t1.indexes.map(x => x.columns.join(',').toLowerCase()));
    const i2 = new Set(t2.indexes.map(x => x.columns.join(',').toLowerCase()));
    for (const idx of t1.indexes) {
      if (!i2.has(idx.columns.join(',').toLowerCase())) {
        changes.push({
          id: `idx-del-${tDisplay}-${idx.name}-${changes.length}`,
          severity: 'warn',
          scope: 'index',
          path: `${tDisplay}.${idx.name}`,
          title: `Index dropped: ${idx.name}`,
          detail: `Index on (${idx.columns.join(', ')}) removed; monitor query latency.`,
        });
      }
    }
    for (const idx of t2.indexes) {
      if (!i1.has(idx.columns.join(',').toLowerCase())) {
        changes.push({
          id: `idx-add-${tDisplay}-${idx.name}-${changes.length}`,
          severity: idx.unique ? 'warn' : 'safe',
          scope: 'index',
          path: `${tDisplay}.${idx.name}`,
          title: `${idx.unique ? 'Unique index' : 'Index'} added: ${idx.name}`,
          detail: `New index on (${idx.columns.join(', ')}) added.`,
        });
      }
    }
  }

  for (const [key, t2] of t2Map.entries()) {
    if (!t1Map.has(key)) {
      const tDisplay = t2.schema ? `${t2.schema}.${t2.name}` : t2.name;
      changes.push({
        id: `tbl-add-${key}-${changes.length}`,
        severity: 'safe',
        scope: 'table',
        path: tDisplay,
        title: `Table added: ${tDisplay}`,
        detail: `New table ${tDisplay} (${t2.columns.length} columns) added in v2.`,
        before: 'absent',
        after: `${t2.columns.length} columns`,
      });
    }
  }

  // Relations count shift check
  const rel1 = new Set(m1.relations.map(r => `${r.fromTableId}->${r.toTableId}:${r.fromColumnId}->${r.toColumnId}`));
  const rel2 = new Set(m2.relations.map(r => `${r.fromTableId}->${r.toTableId}:${r.fromColumnId}->${r.toColumnId}`));
  if (m1.relations.length !== m2.relations.length || rel1.size !== rel2.size) {
    const delta = m2.relations.length - m1.relations.length;
    if (delta !== 0) {
      changes.push({
        id: `fk-delta-${changes.length}`,
        severity: delta > 0 ? 'warn' : 'breaking',
        scope: 'constraint',
        path: 'FOREIGN KEYS',
        title: delta > 0 ? `Added ${delta} foreign key relationship(s)` : `Removed ${Math.abs(delta)} foreign key relationship(s)`,
        detail: `Schema relation count changed from ${m1.relations.length} to ${m2.relations.length}.`,
        before: `${m1.relations.length} FK(s)`,
        after: `${m2.relations.length} FK(s)`,
      });
    }
  }
}

export function computeSemVerBump(counts: ContractAuditReport['counts']): SemVerBump {
  if (counts.breaking > 0) return 'MAJOR';
  if (counts.safe > 0 || counts.warn > 0) return 'MINOR';
  if (counts.info > 0) return 'PATCH';
  return 'NONE';
}

export function bumpSemVer(baseVersion: string, bump: SemVerBump): string {
  const cleaned = baseVersion.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!match) return bump === 'MAJOR' ? '2.0.0' : bump === 'MINOR' ? '1.1.0' : '1.0.1';
  let major = Number(match[1]);
  let minor = Number(match[2]);
  let patch = Number(match[3]);
  if (bump === 'MAJOR') {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (bump === 'MINOR') {
    minor += 1;
    patch = 0;
  } else if (bump === 'PATCH') {
    patch += 1;
  }
  return `${major}.${minor}.${patch}`;
}

function synthesizeSampleFromSchema(schema: unknown, root: unknown, depth = 0): unknown {
  if (depth > 5) return null;
  const s = resolveSchema(schema, root);
  if (Array.isArray(s['enum']) && s['enum'].length > 0) return s['enum'][0];
  if ('example' in s) return s['example'];
  const { types } = getNormalizedTypes(s, root);
  const t = types[0] ?? 'string';
  if (t === 'object') {
    const out: JsonObj = {};
    const props = isObject(s['properties']) ? (s['properties'] as JsonObj) : {};
    for (const [k, v] of Object.entries(props)) {
      out[k] = synthesizeSampleFromSchema(v, root, depth + 1);
    }
    return out;
  }
  if (t === 'array') {
    return [synthesizeSampleFromSchema(s['items'], root, depth + 1)];
  }
  if (t === 'integer') return 1;
  if (t === 'number') return 1.5;
  if (t === 'boolean') return true;
  if (s['format'] === 'date-time') return '2026-01-01T00:00:00Z';
  if (s['format'] === 'uuid') return '00000000-0000-4000-8000-000000000000';
  return 'value';
}

function sqlModelToSampleJson(model: DbSchemaModel): JsonObj {
  const out: JsonObj = {};
  for (const t of model.tables) {
    const row: JsonObj = {};
    for (const col of t.columns) {
      const fam = normalizeSqlTypeFamily(col.type);
      row[col.name] =
        fam === 'INT' || fam === 'BIGINT'
          ? 1
          : fam === 'DECIMAL'
            ? 10.5
            : fam === 'BOOL'
              ? true
              : 'sample';
    }
    out[t.name] = row;
  }
  return out;
}

function extractRepresentativePayload(format: DetectedContractFormat, parsed: unknown): { payload: unknown; rootName: string } {
  if (format === 'json-sample') {
    return { payload: parsed ?? {}, rootName: 'ContractPayload' };
  }
  if (format === 'json-schema') {
    const sample = synthesizeSampleFromSchema(parsed, parsed);
    const title = isObject(parsed) && typeof parsed['title'] === 'string'
      ? parsed['title'].replace(/[^A-Za-z0-9]/g, '') || 'ContractModel'
      : 'ContractModel';
    return { payload: isObject(sample) ? sample : { value: sample }, rootName: title };
  }
  if (format === 'openapi' && isObject(parsed)) {
    const schemas = isObject(parsed['components']) && isObject((parsed['components'] as JsonObj)['schemas'])
      ? ((parsed['components'] as JsonObj)['schemas'] as JsonObj)
      : {};
    const firstKey = Object.keys(schemas)[0];
    if (firstKey) {
      const sample = synthesizeSampleFromSchema(schemas[firstKey], parsed);
      return { payload: sample, rootName: firstKey.replace(/[^A-Za-z0-9]/g, '') || 'ApiContract' };
    }
    const eps = collectEndpoints(parsed);
    const firstEp = Array.from(eps.values())[0];
    if (firstEp) {
      const body = extractBodySchema(firstEp.operation, parsed);
      if (body) return { payload: synthesizeSampleFromSchema(body, parsed), rootName: 'RequestContract' };
    }
    return { payload: {}, rootName: 'ApiContract' };
  }
  return { payload: {}, rootName: 'ContractRecord' };
}

function buildMigrationOutputs(
  format: DetectedContractFormat,
  v1Parsed: unknown,
  v2Parsed: unknown,
  v1SqlModel: DbSchemaModel | null,
  v2SqlModel: DbSchemaModel | null,
  dialect: DbSqlDialect,
  changes: ContractChangeItem[],
  baseVersion: string,
  recommendedVersion: string,
  recommendedBump: SemVerBump
): ContractMigrationOutputs {
  // 1. SQL ALTER
  let sqlAlter = '-- No database DDL differences detected.';
  if (format === 'sql-ddl' && v1SqlModel && v2SqlModel) {
    const diff = diffDbSchemas(v1SqlModel, v2SqlModel, dialect);
    sqlAlter = diff.hasChanges ? diff.alterSql : `-- Schemas are structurally identical (${dialect}).`;
  } else {
    const breakingCols = changes.filter(c => c.severity === 'breaking');
    sqlAlter = [
      `-- Contract Migration Notes (${baseVersion} -> ${recommendedVersion}, ${recommendedBump})`,
      `-- Format: ${format.toUpperCase()} (target dialect: ${dialect.toUpperCase()})`,
      ...breakingCols.map(c => `-- [BREAKING] ${c.path}: ${c.title}`),
      breakingCols.length === 0 ? '-- All contract updates are backward-compatible.' : '-- Review breaking transitions above before running DB migrations.',
    ].join('\n');
  }

  // 2. TypeScript Adapter & C# DTO
  const repV1 = format === 'sql-ddl' && v1SqlModel
    ? { payload: sqlModelToSampleJson(v1SqlModel), rootName: 'SchemaContract' }
    : extractRepresentativePayload(format, v1Parsed);
  const repV2 = format === 'sql-ddl' && v2SqlModel
    ? { payload: sqlModelToSampleJson(v2SqlModel), rootName: 'SchemaContract' }
    : extractRepresentativePayload(format, v2Parsed);

  const tsV1 = generateTypeScript(repV1.payload, `${repV1.rootName}V1`);
  const tsV2 = generateTypeScript(repV2.payload, `${repV2.rootName}V2`);
  const addedOrChanged = changes.filter(c => c.severity === 'breaking' || c.severity === 'safe').slice(0, 8);
  const tsAdapter = [
    `// Auto-generated Contract Migration Adapter (${baseVersion} -> ${recommendedVersion})`,
    tsV1,
    '',
    tsV2,
    '',
    `export function migrate${repV1.rootName}V1ToV2(v1: ${repV1.rootName}V1): ${repV2.rootName}V2 {`,
    `  return {`,
    `    ...(v1 as unknown as ${repV2.rootName}V2),`,
    ...addedOrChanged.map(c => `    // [${c.severity.toUpperCase()}] ${c.path}: ${c.title}`),
    `  };`,
    `}`,
  ].join('\n');

  const csharpV2 = generateCSharp(repV2.payload, `${repV2.rootName}V2`, 'ContractMigrations', { useRecord: true });
  const csharpDto = [
    `// Auto-generated C# v2 Contract DTO (${recommendedVersion})`,
    csharpV2,
    '',
    `// Breaking / migration checklist (${changes.filter(c => c.severity === 'breaking').length} breaking change(s)):`,
    ...changes.slice(0, 10).map(c => `// - [${c.severity.toUpperCase()}] ${c.path}: ${c.title}`),
  ].join('\n');

  // 3. Changelog Markdown
  const breaking = changes.filter(c => c.severity === 'breaking');
  const warn = changes.filter(c => c.severity === 'warn');
  const safe = changes.filter(c => c.severity === 'safe');
  const info = changes.filter(c => c.severity === 'info');

  const md: string[] = [
    `# Contract Release ${recommendedVersion} (${recommendedBump})`,
    '',
    `- **Previous Version:** ${baseVersion}`,
    `- **Detected Contract Format:** ${format}`,
    `- **Summary:** ${breaking.length} Breaking, ${warn.length} Warning, ${safe.length} Additive/Safe, ${info.length} Info`,
    '',
  ];

  const pushSection = (heading: string, items: ContractChangeItem[]) => {
    if (items.length === 0) return;
    md.push(`## ${heading}`, '');
    for (const item of items) {
      md.push(`- **${item.path}** — ${item.title}`);
      if (item.before !== undefined || item.after !== undefined) {
        md.push(`  - Before: \`${item.before ?? '—'}\` -> After: \`${item.after ?? '—'}\``);
      }
      if (item.remediation) {
        md.push(`  - Migration: ${item.remediation}`);
      }
    }
    md.push('');
  };

  pushSection('Breaking Changes (MAJOR)', breaking);
  pushSection('Warnings & Behavioral Shifts', warn);
  pushSection('New Features & Safe Additions (MINOR)', safe);
  pushSection('Informational Notes', info);

  if (changes.length === 0) {
    md.push('No contract differences detected between v1 and v2.', '');
  }

  return {
    sqlAlter,
    tsAdapter,
    csharpDto,
    changelogMarkdown: md.join('\n').trim(),
  };
}

export function auditContractDiff(options: {
  v1: string;
  v2: string;
  mode?: ContractFormatMode;
  baseVersion?: string;
  dialect?: DbSqlDialect;
}): ContractAuditReport {
  const mode = options.mode ?? 'auto';
  const baseVersion = (options.baseVersion ?? '1.0.0').trim() || '1.0.0';
  const dialect = options.dialect ?? 'postgres';
  const detectedFormat: DetectedContractFormat = mode === 'auto' ? detectContractFormat(options.v1, options.v2) : mode;

  const changes: ContractChangeItem[] = [];
  let v1Summary = '—';
  let v2Summary = '—';
  let v1Parsed: unknown = null;
  let v2Parsed: unknown = null;
  let v1SqlModel: DbSchemaModel | null = null;
  let v2SqlModel: DbSchemaModel | null = null;
  let parseError: string | undefined;

  if (detectedFormat === 'sql-ddl') {
    try {
      v1SqlModel = parseSqlDdlToSchema(options.v1);
      v2SqlModel = parseSqlDdlToSchema(options.v2);
      v1Summary = `${v1SqlModel.tables.length} table(s), ${v1SqlModel.tables.reduce((s, t) => s + t.columns.length, 0)} column(s)`;
      v2Summary = `${v2SqlModel.tables.length} table(s), ${v2SqlModel.tables.reduce((s, t) => s + t.columns.length, 0)} column(s)`;
      if (v1SqlModel.tables.length === 0 && v2SqlModel.tables.length === 0) {
        parseError = 'No CREATE TABLE statements were recognized in v1 or v2.';
      } else {
        diffSqlModels(v1SqlModel, v2SqlModel, changes);
      }
    } catch (e) {
      parseError = e instanceof Error ? e.message : 'Failed to parse SQL DDL.';
    }
  } else {
    const p1 = tryParseJsonOrYaml(options.v1);
    const p2 = tryParseJsonOrYaml(options.v2);
    if (!p1.ok) {
      parseError = `v1 parse error: ${p1.error}`;
    } else if (!p2.ok) {
      parseError = `v2 parse error: ${p2.error}`;
    } else {
      v1Parsed = p1.value;
      v2Parsed = p2.value;
      if (detectedFormat === 'openapi') {
        if (!isObject(v1Parsed) || !isObject(v2Parsed)) {
          parseError = 'OpenAPI contracts must be JSON or YAML objects.';
        } else {
          const stats = diffOpenApiDocs(v1Parsed, v2Parsed, changes);
          v1Summary = stats.v1Summary;
          v2Summary = stats.v2Summary;
        }
      } else if (detectedFormat === 'json-sample') {
        const s1 = inferJsonSchema(v1Parsed, 'Root');
        const s2 = inferJsonSchema(v2Parsed, 'Root');
        diffJsonSchemaNodes(s1, s2, s1, s2, '$', 'bidirectional', changes);
        v1Summary = Array.isArray(v1Parsed) ? `JSON array (${v1Parsed.length} item(s))` : `JSON ${typeof v1Parsed}`;
        v2Summary = Array.isArray(v2Parsed) ? `JSON array (${v2Parsed.length} item(s))` : `JSON ${typeof v2Parsed}`;
      } else {
        diffJsonSchemaNodes(v1Parsed, v2Parsed, v1Parsed, v2Parsed, '$', 'bidirectional', changes);
        const pCount1 = isObject(v1Parsed) && isObject(v1Parsed['properties']) ? Object.keys(v1Parsed['properties'] as JsonObj).length : 0;
        const pCount2 = isObject(v2Parsed) && isObject(v2Parsed['properties']) ? Object.keys(v2Parsed['properties'] as JsonObj).length : 0;
        v1Summary = `JSON Schema (${pCount1} top-level props)`;
        v2Summary = `JSON Schema (${pCount2} top-level props)`;
      }
    }
  }

  changes.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const counts = {
    breaking: changes.filter(c => c.severity === 'breaking').length,
    warn: changes.filter(c => c.severity === 'warn').length,
    safe: changes.filter(c => c.severity === 'safe').length,
    info: changes.filter(c => c.severity === 'info').length,
    total: changes.length,
  };

  const recommendedBump = computeSemVerBump(counts);
  const recommendedVersion = bumpSemVer(baseVersion, recommendedBump);
  const migrations = buildMigrationOutputs(
    detectedFormat,
    v1Parsed,
    v2Parsed,
    v1SqlModel,
    v2SqlModel,
    dialect,
    changes,
    baseVersion,
    recommendedVersion,
    recommendedBump
  );

  const checklist: string[] = [];
  if (counts.breaking > 0) {
    checklist.push(`Bump version to ${recommendedVersion} (MAJOR) or introduce backward-compatible adapters.`);
    checklist.push('Notify downstream API/DB consumers and publish deprecation timeline before cutover.');
  } else if (counts.safe > 0 || counts.warn > 0) {
    checklist.push(`Safe to release as ${recommendedVersion} (MINOR) — existing consumers stay compatible.`);
  } else {
    checklist.push('No structural breaking changes found.');
  }
  if (detectedFormat === 'sql-ddl') {
    checklist.push(`Verify generated ${dialect.toUpperCase()} ALTER script against a staging snapshot before applying.`);
  }
  if (counts.warn > 0) {
    checklist.push('Review enum/nullability/index warnings for exhaustive client switches and query latency.');
  }

  return {
    detectedFormat,
    baseVersion,
    recommendedBump,
    recommendedVersion,
    counts,
    changes,
    migrations,
    v1Summary,
    v2Summary,
    parseError,
    checklist,
  };
}

export const CONTRACT_PRESETS: ContractPreset[] = [
  {
    id: 'openapi-checkout',
    label: 'OpenAPI Checkout v1 -> v2',
    format: 'openapi',
    baseVersion: '1.4.2',
    dialect: 'postgres',
    description: 'REST API upgrade with a breaking field removal, required header/property addition, and new timeline route.',
    v1: `{
  "openapi": "3.0.3",
  "info": { "title": "Checkout API", "version": "1.4.2" },
  "paths": {
    "/orders": {
      "post": {
        "parameters": [
          { "name": "X-Currency", "in": "query", "required": false, "schema": { "type": "string", "enum": ["USD", "EUR"] } }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": { "$ref": "#/components/schemas/CreateOrderRequest" }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Created",
            "content": {
              "application/json": {
                "schema": { "$ref": "#/components/schemas/OrderResponse" }
              }
            }
          }
        }
      }
    },
    "/orders/{id}/legacy-receipt": {
      "get": {
        "responses": { "200": { "description": "Legacy HTML receipt" } }
      }
    }
  },
  "components": {
    "schemas": {
      "CreateOrderRequest": {
        "type": "object",
        "required": ["customerId", "totalCents"],
        "properties": {
          "customerId": { "type": "string", "format": "uuid" },
          "totalCents": { "type": "integer", "minimum": 1 },
          "couponCode": { "type": "string", "maxLength": 32 }
        }
      },
      "OrderResponse": {
        "type": "object",
        "required": ["id", "status", "totalCents"],
        "properties": {
          "id": { "type": "string" },
          "status": { "type": "string", "enum": ["PENDING", "PAID", "FAILED"] },
          "totalCents": { "type": "integer" },
          "legacyCode": { "type": "string" }
        }
      }
    }
  }
}`,
    v2: `{
  "openapi": "3.0.3",
  "info": { "title": "Checkout API", "version": "2.0.0" },
  "paths": {
    "/orders": {
      "post": {
        "parameters": [
          { "name": "X-Currency", "in": "query", "required": true, "schema": { "type": "string", "enum": ["USD", "EUR", "GBP"] } }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": { "$ref": "#/components/schemas/CreateOrderRequest" }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Created",
            "content": {
              "application/json": {
                "schema": { "$ref": "#/components/schemas/OrderResponse" }
              }
            }
          }
        }
      }
    },
    "/orders/{id}/timeline": {
      "get": {
        "responses": { "200": { "description": "Fulfillment timeline" } }
      }
    }
  },
  "components": {
    "schemas": {
      "CreateOrderRequest": {
        "type": "object",
        "required": ["customerId", "totalCents", "idempotencyKey"],
        "properties": {
          "customerId": { "type": "string", "format": "uuid" },
          "idempotencyKey": { "type": "string" },
          "totalCents": { "type": "integer", "minimum": 100 },
          "couponCode": { "type": "string", "maxLength": 16 }
        }
      },
      "OrderResponse": {
        "type": "object",
        "required": ["id", "status", "totalCents"],
        "properties": {
          "id": { "type": "string" },
          "status": { "type": "string", "enum": ["PENDING", "PAID", "REFUNDED"] },
          "totalCents": { "type": "integer" },
          "receiptUrl": { "type": "string" }
        }
      }
    }
  }
}`,
  },
  {
    id: 'sql-orders',
    label: 'SQL DDL Orders v1 -> v2',
    format: 'sql-ddl',
    baseVersion: '2.1.0',
    dialect: 'postgres',
    description: 'PostgreSQL DDL migration showing dropped column, NULL -> NOT NULL tightening, narrowed VARCHAR, and new audit table.',
    v1: `CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_email VARCHAR(255) NULL,
  legacy_ref VARCHAR(64) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  total_cents INT NOT NULL
);`,
    v2: `CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_email VARCHAR(120) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  total_cents BIGINT NOT NULL,
  risk_score INT NULL
);

CREATE TABLE order_audit_events (
  id BIGINT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);`,
  },
  {
    id: 'json-schema-customer',
    label: 'JSON Schema Customer v1 -> v2',
    format: 'json-schema',
    baseVersion: '1.0.0',
    dialect: 'tsql',
    description: 'Event contract evolution with enum change, numeric constraint tightening, and optional metadata block.',
    v1: `{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "CustomerProfile",
  "type": "object",
  "required": ["id", "email", "tier"],
  "properties": {
    "id": { "type": "string" },
    "email": { "type": "string" },
    "tier": { "type": "string", "enum": ["free", "pro", "enterprise"] },
    "creditLimit": { "type": "number", "maximum": 50000 }
  }
}`,
    v2: `{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "CustomerProfile",
  "type": "object",
  "required": ["id", "email", "tier"],
  "properties": {
    "id": { "type": "string" },
    "email": { "type": "string", "format": "email" },
    "tier": { "type": "string", "enum": ["free", "pro", "scale"] },
    "creditLimit": { "type": "number", "maximum": 25000 },
    "preferences": {
      "type": "object",
      "properties": {
        "marketingOptIn": { "type": "boolean" }
      }
    }
  }
}`,
  },
];
