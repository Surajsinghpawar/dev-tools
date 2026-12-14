import { DbColumn, parseSqlDdlToSchema } from '../schema-designer/db-schema.util';
import {
  JsonSchemaDocument,
  JsonSchemaNode,
  parseJsonSchemaOrDataToDoc,
} from '../schema-designer/json-schema-designer.util';
import { detectCsvDelimiter, inferSqlScalarFromCsvCell, parseCsvRows } from '../shared/csv.util';
import { yamlToJson } from '../yaml-converter/yaml.util';

export type RuleFieldType =
  | 'string'
  | 'number'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'enum'
  | 'date'
  | 'datetime'
  | 'time'
  | 'guid'
  | 'array'
  | 'object';

export type RuleFieldSourceKind =
  | 'sql-ddl'
  | 'json-schema'
  | 'json'
  | 'typescript'
  | 'csharp'
  | 'java'
  | 'go'
  | 'python'
  | 'graphql'
  | 'prisma'
  | 'zod'
  | 'openapi'
  | 'yaml'
  | 'csv'
  | 'field-list';

export interface RuleFieldDef {
  id: string;
  name: string;
  label: string;
  type: RuleFieldType;
  format?: string;
  required?: boolean;
  enumValues?: string[];
  defaultValue?: unknown;
  description?: string;
}

interface ParsedModelProp {
  name: string;
  rawType: string;
  optional: boolean;
  nullable: boolean;
  isArray?: boolean;
  enumValues?: string[];
  defaultValue?: string;
  description?: string;
  formatHint?: string;
}

interface ParsedModelDef {
  kind: 'object' | 'enum';
  name: string;
  props: ParsedModelProp[];
  enumValues?: string[];
}

export function formatFieldLabel(name: string): string {
  const leaf = name.includes('.') ? name.split('.').pop() || name : name;
  return leaf
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, c => c.toUpperCase());
}

function parseSchemaDefault(raw: string | undefined, type: RuleFieldType): unknown {
  if (raw === undefined || raw === '') return undefined;
  if (type === 'boolean') return raw === 'true';
  if (type === 'number' || type === 'integer' || type === 'decimal') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  }
  return raw;
}

export function defaultValueForField(field?: RuleFieldDef): unknown {
  if (!field) return '';
  if (field.defaultValue !== undefined) return field.defaultValue;
  if (field.type === 'boolean') return false;
  if (field.type === 'number' || field.type === 'integer' || field.type === 'decimal') return 0;
  if (field.type === 'enum') return field.enumValues?.[0] ?? '';
  if (field.type === 'date') return '2026-01-15';
  if (field.type === 'datetime') return '2026-01-15T10:30:00Z';
  if (field.type === 'time') return '10:30';
  if (field.type === 'guid') return '';
  if (field.type === 'array') return [];
  if (field.type === 'object') return {};
  return '';
}

export function buildDefaultTestValues(fields: readonly RuleFieldDef[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    out[f.id] = defaultValueForField(f);
  }
  return out;
}

function readNestedRecordValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** Flattens a Schema Designer `JsonSchemaDocument` into usable rule fields. */
export function flattenJsonSchemaToRuleFields(doc: JsonSchemaDocument): RuleFieldDef[] {
  const out: RuleFieldDef[] = [];

  const visit = (node: JsonSchemaNode, prefix: string) => {
    const path = prefix ? `${prefix}.${node.name}` : node.name;
    if (node.type === 'object' && node.children.length > 0) {
      for (const child of node.children) {
        visit(child, node.id === doc.root.id ? '' : path);
      }
      return;
    }

    let type: RuleFieldType = 'string';
    const fmt = (node.format || '').toLowerCase();
    if (node.enumValues && node.enumValues.length > 0) {
      type = 'enum';
    } else if (node.type === 'boolean') {
      type = 'boolean';
    } else if (node.type === 'integer') {
      type = 'integer';
    } else if (node.type === 'number') {
      type = fmt === 'decimal' ? 'decimal' : 'number';
    } else if (node.type === 'array') {
      type = 'array';
    } else if (node.type === 'object') {
      type = 'object';
    } else if (fmt === 'date-time' || fmt === 'datetime') {
      type = 'datetime';
    } else if (fmt === 'time') {
      type = 'time';
    } else if (fmt === 'uuid' || fmt === 'guid') {
      type = 'guid';
    } else if (fmt === 'date') {
      type = 'date';
    }

    out.push({
      id: path,
      name: path,
      label: formatFieldLabel(node.name),
      type,
      format: node.format || undefined,
      required: node.required,
      enumValues: node.enumValues?.length ? [...node.enumValues] : undefined,
      defaultValue: parseSchemaDefault(node.defaultValue, type),
      description: node.description,
    });
  };

  visit(doc.root, '');
  return out;
}

/** Imports raw JSON Schema or sample JSON text via Schema Designer's parser into rule fields + initial test values. */
export function importFieldsFromJsonOrSchema(rawText: string): {
  fields: RuleFieldDef[];
  testValues: Record<string, unknown>;
} {
  const parsed = parseJsonSchemaOrDataToDoc(rawText);
  const fields = flattenJsonSchemaToRuleFields(parsed.doc);
  if (fields.length === 0) {
    throw new Error('No leaf properties found to turn into form fields.');
  }
  const testValues = buildDefaultTestValues(fields);
  try {
    const raw = JSON.parse(rawText);
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && !('properties' in raw) && !('$schema' in raw)) {
      for (const f of fields) {
        const val = readNestedRecordValue(raw as Record<string, unknown>, f.id);
        if (val !== undefined) testValues[f.id] = val;
      }
    }
  } catch {
    // Ignore non-raw JSON sample case
  }
  return { fields, testValues };
}

function mapSqlTypeToRuleFieldType(col: DbColumn): RuleFieldType {
  if (col.enumValues && col.enumValues.length > 0) return 'enum';
  if (col.isArray) return 'array';
  const upper = (col.type || '').toUpperCase();
  if (/BOOL|^BIT$/.test(upper)) return 'boolean';
  if (/\b(?:BIGINT|SMALLINT|TINYINT|INTEGER|INT|SERIAL|BIGSERIAL)\b/.test(upper)) return 'integer';
  if (/\b(?:DECIMAL|NUMERIC|MONEY|FLOAT|DOUBLE|REAL|NUMBER)\b/.test(upper)) return 'number';
  if (/\b(?:DATETIME|DATETIME2|DATETIMEOFFSET|TIMESTAMP|TIMESTAMPTZ)\b/.test(upper)) return 'datetime';
  if (/\bTIME\b/.test(upper)) return 'time';
  if (/\bDATE\b/.test(upper)) return 'date';
  if (/\b(?:UNIQUEIDENTIFIER|UUID|GUID)\b/.test(upper)) return 'guid';
  if (/\b(?:JSON|JSONB)\b/.test(upper)) return 'object';
  return 'string';
}

function parseSqlDefaultForRuleField(rawDefault: string | undefined, type: RuleFieldType): unknown {
  if (rawDefault === undefined || rawDefault === '') return undefined;
  const cleaned = rawDefault.trim().replace(/^['"]|['"]$/g, '');
  if (/^(NULL|NOW\(\)|CURRENT_TIMESTAMP|GETDATE\(\)|SYSUTCDATETIME\(\))$/i.test(cleaned)) {
    return undefined;
  }
  return parseSchemaDefault(cleaned, type);
}

/* ── Shared String / Delimiter Utilities for Multi-Language Parsers ── */

function extractBalancedBody(src: string, openIdx: number, openChar = '{', closeChar = '}'): { body: string; endIdx: number } | null {
  if (openIdx < 0 || src[openIdx] !== openChar) return null;
  let depth = 0;
  let inQuote: string | null = null;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1] ?? '';
    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') { inBlockComment = false; i++; }
      continue;
    }
    if (inQuote) {
      if (ch === '\\') { i++; continue; }
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === '/' && next === '/') { inLineComment = true; i++; continue; }
    if (ch === '/' && next === '*') { inBlockComment = true; i++; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { inQuote = ch; continue; }
    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return { body: src.slice(openIdx + 1, i), endIdx: i };
      }
    }
  }
  return null;
}

function splitTopLevelBy(src: string, delimiters: string[], stopAtClosing = false): string[] {
  const parts: string[] = [];
  let brace = 0;
  let bracket = 0;
  let paren = 0;
  let angle = 0;
  let inQuote: string | null = null;
  let inLineComment = false;
  let inBlockComment = false;
  let start = 0;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1] ?? '';
    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        if (delimiters.includes('\n') && brace === 0 && bracket === 0 && paren === 0 && angle === 0) {
          parts.push(src.slice(start, i));
          start = i + 1;
        }
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') { inBlockComment = false; i++; }
      continue;
    }
    if (inQuote) {
      if (ch === '\\') { i++; continue; }
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === '/' && next === '/') { inLineComment = true; i++; continue; }
    if (ch === '/' && next === '*') { inBlockComment = true; i++; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { inQuote = ch; continue; }

    if (ch === '{') brace++;
    else if (ch === '}') {
      if (stopAtClosing && brace === 0) break;
      brace = Math.max(0, brace - 1);
    } else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '<') angle++;
    else if (ch === '>' && src[i - 1] !== '=') angle = Math.max(0, angle - 1);

    if (brace === 0 && bracket === 0 && paren === 0 && angle === 0 && delimiters.includes(ch)) {
      parts.push(src.slice(start, i));
      start = i + 1;
    }
  }
  const tail = src.slice(start);
  if (tail.trim()) parts.push(tail);
  return parts;
}

function stripCommentsAndExtractNote(raw: string): { clean: string; comment?: string } {
  const comments: string[] = [];
  let clean = '';
  let inQuote: string | null = null;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1] ?? '';
    if (inQuote) {
      if (ch === '\\') { clean += ch + next; i++; continue; }
      if (ch === inQuote) inQuote = null;
      clean += ch;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inQuote = ch;
      clean += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      const nl = raw.indexOf('\n', i + 2);
      const end = nl === -1 ? raw.length : nl;
      const txt = raw.slice(i + 2, end).trim();
      if (txt) comments.push(txt);
      i = end - 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      const close = raw.indexOf('*/', i + 2);
      const end = close === -1 ? raw.length : close;
      const txt = raw.slice(i + 2, end).replace(/^\s*\*\s?/gm, '').trim();
      if (txt) comments.push(txt);
      i = close === -1 ? raw.length : close + 1;
      continue;
    }
    clean += ch;
  }
  return { clean: clean.trim(), comment: comments.length ? comments.join(' ').trim() : undefined };
}

function stripTopLevelUnionParts(rawType: string): { parts: string[]; nullable: boolean } {
  const parts = splitTopLevelBy(rawType, ['|']).map(p => p.trim()).filter(Boolean);
  let nullable = false;
  const nonNull: string[] = [];
  for (const p of parts) {
    if (/^(null|undefined|None|nil|void)$/i.test(p)) {
      nullable = true;
    } else {
      nonNull.push(p);
    }
  }
  return { parts: nonNull, nullable };
}

function unwrapTypeWrapper(rawType: string): { elementType: string; isArray: boolean; isNullableWrapper: boolean } {
  let t = rawType.trim().replace(/!+$/, '');
  let isArray = false;
  let isNullableWrapper = false;

  if (t.endsWith('?')) {
    isNullableWrapper = true;
    t = t.slice(0, -1).trim();
  }
  if (t.startsWith('readonly ')) {
    t = t.slice('readonly '.length).trim();
  }

  // Wrapper generics: Nullable<T>, Optional<T>, Partial<T>, Required<T>, Readonly<T>
  const nullableGeneric = /^(?:Nullable|Optional|std::optional)<\s*(.+)\s*>$/i.exec(t);
  if (nullableGeneric) {
    isNullableWrapper = true;
    t = nullableGeneric[1].trim();
  }

  // Go pointer *T
  if (t.startsWith('*')) {
    isNullableWrapper = true;
    t = t.slice(1).trim();
  }

  // Array forms: T[], [T], [T!]!, []T, Array<T>, ReadonlyArray<T>, List<T>, IList<T>, IEnumerable<T>, ICollection<T>, IReadOnlyList<T>, Set<T>, list[T], Sequence[T]
  if (t.endsWith('[]')) {
    isArray = true;
    t = t.slice(0, -2).trim();
  } else if (t.startsWith('[]') && t.length > 2) {
    isArray = true;
    t = t.slice(2).trim();
  } else if (t.startsWith('[') && t.endsWith(']')) {
    isArray = true;
    t = t.slice(1, -1).trim().replace(/!+$/, '');
  } else {
    const arrGeneric = /^(?:Array|ReadonlyArray|List|IList|IEnumerable|ICollection|IReadOnlyList|IReadOnlyCollection|HashSet|Set|Collection)\s*<\s*(.+)\s*>$/i.exec(t);
    const pyArr = /^(?:list|Sequence|Iterable|FrozenSet|set)\s*\[\s*(.+)\s*\]$/i.exec(t);
    if (arrGeneric) {
      isArray = true;
      t = arrGeneric[1].trim();
    } else if (pyArr) {
      isArray = true;
      t = pyArr[1].trim();
    }
  }

  if (t.startsWith('(') && t.endsWith(')')) {
    t = t.slice(1, -1).trim();
  }
  t = t.replace(/!+$/, '');
  if (t.endsWith('?')) {
    isNullableWrapper = true;
    t = t.slice(0, -1).trim();
  }
  return { elementType: t, isArray, isNullableWrapper };
}

function mapScalarTypeName(typeName: string): RuleFieldType {
  const clean = typeName.trim().replace(/^.*\./, '');
  const lower = clean.toLowerCase();
  if (/^(bool|boolean)$/.test(lower)) return 'boolean';
  if (/^(int|int16|int32|int64|integer|long|short|byte|sbyte|uint|uint32|uint64|ulong|ushort|bigint|biginteger|smallint)$/.test(lower)) {
    return 'integer';
  }
  if (/^(number|float|float32|float64|double|decimal|bigdecimal|numeric)$/.test(lower)) return 'number';
  if (/^(datetime|datetimeoffset|localdatetime|offsetdatetime|zoneddatetime|instant|timestamp|timestamptz)$/.test(lower)) {
    return 'datetime';
  }
  if (/^(time|timeonly|localtime)$/.test(lower)) return 'time';
  if (/^(date|dateonly|localdate)$/.test(lower)) return 'date';
  if (/^(uuid|guid)$/.test(lower)) return 'guid';
  if (/^(object|record|dict|map)$/.test(lower)) return 'object';
  return 'string';
}

function inferSemanticFormat(name: string, currentFormat?: string): string | undefined {
  if (currentFormat) return currentFormat;
  const lower = name.toLowerCase();
  if (lower.includes('email')) return 'email';
  if (/(website|avatar|homepage|callback|redirect).*url|\burl\b/.test(lower)) return 'url';
  return undefined;
}

function extractInlineStringLiteralUnion(parts: string[]): string[] | undefined {
  if (parts.length < 2) return undefined;
  const values: string[] = [];
  for (const part of parts) {
    const m = /^(['"])(.*)\1$/.exec(part.trim());
    if (!m) return undefined;
    values.push(m[2]);
  }
  return values;
}

function buildRuleFieldFromRaw(
  id: string,
  leafName: string,
  prop: ParsedModelProp,
  resolvedType: RuleFieldType,
  enumValues?: string[],
  desc?: string
): RuleFieldDef {
  return {
    id,
    name: id,
    label: formatFieldLabel(leafName),
    type: resolvedType,
    format: inferSemanticFormat(leafName, resolvedType === 'date' ? 'date' : prop.formatHint),
    required: !prop.optional && !prop.nullable,
    enumValues: enumValues?.length ? [...enumValues] : undefined,
    defaultValue: parseSchemaDefault(prop.defaultValue, resolvedType),
    description: desc ?? prop.description,
  };
}

/**
 * Resolves a collection of parsed models/enums (TypeScript, C#, Java, Go, Python, GraphQL, Prisma, Zod)
 * cleanly into flattened `RuleFieldDef[]`, expanding nested object references and `array[*].child` wildcard fields.
 */
function resolveModelsToRuleFields(models: Map<string, ParsedModelDef>): RuleFieldDef[] {
  const objectModels = Array.from(models.values()).filter(m => m.kind === 'object' && m.props.length > 0);
  if (objectModels.length === 0) {
    throw new Error('No properties or fields found in the pasted class or interface.');
  }

  // Identify root object (prefer Root, Request, or a model not referenced exclusively inside another model)
  const referenced = new Set<string>();
  for (const m of objectModels) {
    for (const p of m.props) {
      const { parts } = stripTopLevelUnionParts(p.rawType);
      for (const part of parts) {
        const { elementType } = unwrapTypeWrapper(part);
        if (elementType && elementType !== m.name && models.has(elementType)) {
          referenced.add(elementType);
        }
      }
    }
  }
  const rootModel =
    objectModels.find(m => m.name === 'Root') ??
    objectModels.find(m => !referenced.has(m.name)) ??
    objectModels[0];

  const fields: RuleFieldDef[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (f: RuleFieldDef) => {
    if (seenIds.has(f.id)) return;
    seenIds.add(f.id);
    fields.push(f);
  };

  const visitModel = (model: ParsedModelDef, prefix: string, trail: Set<string>, depth: number) => {
    for (const prop of model.props) {
      const path = prefix ? `${prefix}.${prop.name}` : prop.name;
      const { parts, nullable: unionNull } = stripTopLevelUnionParts(prop.rawType);
      const inlineEnum = prop.enumValues ?? extractInlineStringLiteralUnion(parts);
      const primaryTypeRaw = parts[0] ?? prop.rawType;
      const unwrapped = unwrapTypeWrapper(primaryTypeRaw);
      const isNullable = prop.nullable || unionNull || unwrapped.isNullableWrapper;
      const effectiveProp: ParsedModelProp = { ...prop, nullable: isNullable };

      if (inlineEnum && inlineEnum.length > 0) {
        pushUnique(buildRuleFieldFromRaw(path, prop.name, effectiveProp, 'enum', inlineEnum));
        continue;
      }

      const isArr = Boolean(prop.isArray || unwrapped.isArray);
      const targetModel = models.get(unwrapped.elementType);

      if (targetModel?.kind === 'enum') {
        pushUnique(
          buildRuleFieldFromRaw(
            path,
            prop.name,
            effectiveProp,
            isArr ? 'array' : 'enum',
            isArr ? undefined : targetModel.enumValues,
            isArr ? `${unwrapped.elementType}[]` : prop.description
          )
        );
        continue;
      }

      if (targetModel?.kind === 'object' && targetModel.props.length > 0 && !trail.has(targetModel.name) && depth < 3) {
        const nextTrail = new Set(trail);
        nextTrail.add(targetModel.name);
        if (isArr) {
          pushUnique(
            buildRuleFieldFromRaw(path, prop.name, effectiveProp, 'array', undefined, prop.description ?? `${unwrapped.elementType}[]`)
          );
          visitModel(targetModel, `${path}[*]`, nextTrail, depth + 1);
        } else {
          visitModel(targetModel, path, nextTrail, depth + 1);
        }
        continue;
      }

      if (isArr) {
        pushUnique(
          buildRuleFieldFromRaw(path, prop.name, effectiveProp, 'array', undefined, prop.description ?? prop.rawType.trim())
        );
        continue;
      }

      const mapped = mapScalarTypeName(unwrapped.elementType);
      pushUnique(buildRuleFieldFromRaw(path, prop.name, effectiveProp, mapped));
    }
  };

  visitModel(rootModel, '', new Set([rootModel.name]), 0);
  if (fields.length === 0) {
    throw new Error('Could not extract any fields from the pasted model.');
  }
  return fields;
}

/* ── TypeScript Parser ── */

function parseTypeScriptInlineObject(
  body: string,
  models: Map<string, ParsedModelDef>,
  ownerName: string
): ParsedModelProp[] {
  const props: ParsedModelProp[] = [];
  const members = splitTopLevelBy(body, [';', ',', '\n']);

  for (const rawMember of members) {
    const { clean, comment } = stripCommentsAndExtractNote(rawMember);
    if (!clean) continue;
    if (/^(?:index\s*:|\[.*\]:)/.test(clean)) continue;
    // Skip method signatures like foo(a: string): void
    if (/^[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*\([^)]*\)\s*(?::|\{)/.test(clean)) continue;

    // Strip TS decorators or visibility/readonly modifiers cleanly
    const stmt = clean
      .replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g, '')
      .replace(/^(?:public|private|protected|readonly|override|static|declare|abstract)\s+/g, '')
      .trim();

    const m = /^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*(\?)?\s*(?:!)?\s*:\s*([\s\S]+)$/.exec(stmt);
    if (!m) continue;
    const name = m[1].replace(/^['"]|['"]$/g, '');
    const optional = Boolean(m[2]);
    let rhs = m[3].trim();

    // Separate default initializer outside generic/string/object braces (`= defaultVal`)
    let defaultVal: string | undefined;
    const eqIdx = findTopLevelEquals(rhs);
    if (eqIdx !== -1 && rhs[eqIdx + 1] !== '>') {
      defaultVal = rhs.slice(eqIdx + 1).trim();
      rhs = rhs.slice(0, eqIdx).trim();
    }

    // Inline nested object type literal: e.g. shipping: { city: string; zip: string }
    if (rhs.startsWith('{') && rhs.endsWith('}')) {
      const nestedName = `${ownerName}_${name}`;
      const nestedProps = parseTypeScriptInlineObject(rhs.slice(1, -1), models, nestedName);
      if (nestedProps.length > 0) {
        models.set(nestedName, { kind: 'object', name: nestedName, props: nestedProps });
        rhs = nestedName;
      }
    }

    const formatHint = /@IsEmail\b/i.test(clean) ? 'email' : /@IsUrl\b/i.test(clean) ? 'url' : undefined;
    props.push({
      name,
      rawType: rhs,
      optional,
      nullable: false,
      defaultValue: defaultVal?.replace(/^['"]|['"]$/g, ''),
      description: comment,
      formatHint,
    });
  }
  return props;
}

function findTopLevelEquals(s: string): number {
  let depth = 0;
  let inQ: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) {
      if (c === '\\') { i++; continue; }
      if (c === inQ) inQ = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inQ = c; continue; }
    if (c === '{' || c === '(' || c === '[' || c === '<') depth++;
    else if (c === '}' || c === ')' || c === ']' || (c === '>' && s[i - 1] !== '=')) depth = Math.max(0, depth - 1);
    else if (c === '=' && s[i + 1] !== '>' && depth === 0) return i;
  }
  return -1;
}

function parseTypeScriptModels(raw: string): Map<string, ParsedModelDef> {
  const models = new Map<string, ParsedModelDef>();

  // Parse TypeScript enums & union string types first
  const enumRe = /\b(?:export\s+)?(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)\s*\{/g;
  let em: RegExpExecArray | null;
  while ((em = enumRe.exec(raw)) !== null) {
    const bodyInfo = extractBalancedBody(raw, em.index + em[0].length - 1);
    if (!bodyInfo) continue;
    const vals = bodyInfo.body
      .split(',')
      .map(s => stripCommentsAndExtractNote(s).clean)
      .filter(Boolean)
      .map(entry => {
        const eq = entry.indexOf('=');
        return (eq !== -1 ? entry.slice(eq + 1) : entry).trim().replace(/^['"]|['"]$/g, '');
      })
      .filter(Boolean);
    if (vals.length) {
      models.set(em[1], { kind: 'enum', name: em[1], props: [], enumValues: vals });
    }
  }

  const unionTypeRe = /\b(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*(?:<[^>]+>)?\s*=\s*([^;{}\n]+)/g;
  let um: RegExpExecArray | null;
  while ((um = unionTypeRe.exec(raw)) !== null) {
    const parts = splitTopLevelBy(um[2], ['|']).map(p => p.trim()).filter(Boolean);
    const unionVals = extractInlineStringLiteralUnion(parts);
    if (unionVals) {
      models.set(um[1], { kind: 'enum', name: um[1], props: [], enumValues: unionVals });
    }
  }

  // Parse interface, type Foo = { ... }, and class Foo { ... }
  const declRe = /\b(?:export\s+)?(?:abstract\s+)?(?:declare\s+)?(?:interface|class|type)\s+([A-Za-z_$][\w$]*)(?:\s*<[^>]+>)?(?:\s+extends\s+[^{=]+|\s+implements\s+[^{]+|\s*=\s*)?\s*\{/g;
  let dm: RegExpExecArray | null;
  while ((dm = declRe.exec(raw)) !== null) {
    const name = dm[1];
    const openBraceIdx = dm.index + dm[0].length - 1;
    const bodyInfo = extractBalancedBody(raw, openBraceIdx);
    if (!bodyInfo) continue;

    const props = parseTypeScriptInlineObject(bodyInfo.body, models, name);
    // Also parse constructor parameter properties (`constructor(public id: string, readonly qty: number)`)
    const ctorMatch = /\bconstructor\s*\(/.exec(bodyInfo.body);
    if (ctorMatch) {
      const ctorOpen = ctorMatch.index + ctorMatch[0].length - 1;
      const ctorParams = extractBalancedBody(bodyInfo.body, ctorOpen, '(', ')');
      if (ctorParams) {
        const ctorProps = parseTypeScriptInlineObject(ctorParams.body, models, name);
        for (const cp of ctorProps) {
          if (!props.some(existing => existing.name === cp.name)) {
            props.push(cp);
          }
        }
      }
    }

    if (props.length > 0) {
      models.set(name, { kind: 'object', name, props });
    }
    declRe.lastIndex = bodyInfo.endIdx + 1;
  }

  return models;
}

/* ── C# Parser ── */

function parseCSharpModels(raw: string): Map<string, ParsedModelDef> {
  const models = new Map<string, ParsedModelDef>();

  // Parse C# enums
  const enumRe = /\b(?:public|internal|private|protected)?\s*enum\s+([A-Za-z_]\w*)\s*(?::\s*\w+\s*)?\{/g;
  let em: RegExpExecArray | null;
  while ((em = enumRe.exec(raw)) !== null) {
    const bodyInfo = extractBalancedBody(raw, em.index + em[0].length - 1);
    if (!bodyInfo) continue;
    const vals = bodyInfo.body
      .split(',')
      .map(s => stripCommentsAndExtractNote(s).clean.split('=')[0].trim())
      .filter(Boolean);
    if (vals.length) {
      models.set(em[1], { kind: 'enum', name: em[1], props: [], enumValues: vals });
    }
  }

  // Positional record: `public record Order(string OrderId, decimal TotalAmount, bool IsPaid);`
  const recParamRe = /\b(?:public|internal|private|protected)?\s*(?:sealed\s+|partial\s+|readonly\s+)?(?:record(?:\s+struct|\s+class)?|class)\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g;
  let rm: RegExpExecArray | null;
  while ((rm = recParamRe.exec(raw)) !== null) {
    const paramOpen = rm.index + rm[0].length - 1;
    const paramBody = extractBalancedBody(raw, paramOpen, '(', ')');
    if (!paramBody) continue;
    const props = parseTypedParamList(paramBody.body);
    if (props.length > 0) {
      models.set(rm[1], { kind: 'object', name: rm[1], props });
    }
  }

  // Class / struct / record body properties & fields
  const clsRe = /\b(?:public|internal|private|protected|file)?\s*(?:sealed\s+|abstract\s+|partial\s+|static\s+|readonly\s+)*(?:class|record(?:\s+struct|\s+class)?|struct)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*:\s*[^{]+)?\s*\{/g;
  let cm: RegExpExecArray | null;
  while ((cm = clsRe.exec(raw)) !== null) {
    const name = cm[1];
    const bodyInfo = extractBalancedBody(raw, cm.index + cm[0].length - 1);
    if (!bodyInfo) continue;

    const existing = models.get(name)?.props ?? [];
    const bodyProps = parseCSharpClassBody(bodyInfo.body);
    const merged = [...existing];
    for (const bp of bodyProps) {
      if (!merged.some(p => p.name === bp.name)) merged.push(bp);
    }
    if (merged.length > 0) {
      models.set(name, { kind: 'object', name, props: merged });
    }
    clsRe.lastIndex = bodyInfo.endIdx + 1;
  }

  return models;
}

function parseCSharpClassBody(body: string): ParsedModelProp[] {
  const props: ParsedModelProp[] = [];
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  let pendingAttrs: string[] = [];

  for (const rawLine of lines) {
    const { clean, comment } = stripCommentsAndExtractNote(rawLine);
    if (!clean) continue;

    let line = clean;
    while (line.startsWith('[')) {
      const closeIdx = line.indexOf(']');
      if (closeIdx === -1) break;
      pendingAttrs.push(line.slice(1, closeIdx));
      line = line.slice(closeIdx + 1).trim();
    }
    if (!line) continue;

    // Skip methods (contains `(` before `{` or `;` unless initialization like `= new List<...>()` after `=`)
    const preEq = line.split('=')[0];
    if (preEq.includes('(') || /^(?:return|if|for|while|switch|get|set)\b/.test(line)) {
      pendingAttrs = [];
      continue;
    }

    // Match `{ get; set; }` / `{ get; init; }` or field ending with `;` or `= default;`
    const match = /^(?:(?:public|internal|private|protected|required|virtual|override|readonly|new|static)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)\s*(?:\{[^}]*\}(?:\s*=\s*([^;]+);)?|\s*(?:=\s*([^;]+))?;)/.exec(line);
    if (match) {
      const rawType = match[1].trim();
      const propName = match[2];
      const attrStr = pendingAttrs.join(' ');
      const requiredAttr = /\bRequired\b/.test(attrStr) || /\brequired\b/.test(line.split(rawType)[0] ?? '');
      const nullable = !requiredAttr && rawType.endsWith('?');
      const jsonAlias = /JsonPropertyName\s*\(\s*"([^"]+)"/.exec(attrStr)?.[1];
      const defRaw = (match[3] ?? match[4])?.trim();
      const cleanedDef = defRaw && !/^(string\.Empty|new\b|default\b|null\b)/i.test(defRaw)
        ? defRaw.replace(/^['"]|['"]$/g, '').replace(/[mfdsul]+$/i, '')
        : undefined;

      props.push({
        name: jsonAlias ?? propName,
        rawType,
        optional: false,
        nullable,
        defaultValue: cleanedDef,
        description: comment,
        formatHint: /\bEmailAddress\b/.test(attrStr) ? 'email' : /\bUrl\b/.test(attrStr) ? 'url' : undefined,
      });
    }
    pendingAttrs = [];
  }
  return props;
}

function parseTypedParamList(paramsText: string): ParsedModelProp[] {
  const props: ParsedModelProp[] = [];
  const params = splitTopLevelBy(paramsText, [',']);
  for (const rawParam of params) {
    const { clean, comment } = stripCommentsAndExtractNote(rawParam);
    if (!clean) continue;
    const stripped = clean
      .replace(/\[[^\]]+\]\s*/g, '')
      .replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g, '')
      .replace(/^(?:val|var|readonly)\s+/, '')
      .trim();
    const parts = stripped.split('=');
    const decl = parts[0].trim();
    const defVal = parts[1]?.trim().replace(/^['"]|['"]$/g, '');
    const m = /^([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)$/.exec(decl);
    if (!m) continue;
    const rawType = m[1].trim();
    const nullable = rawType.endsWith('?') || /@Nullable\b/.test(clean);
    const formatHint = /@Email\b|EmailAddress/i.test(clean) ? 'email' : undefined;
    props.push({
      name: m[2],
      rawType,
      optional: false,
      nullable,
      defaultValue: defVal,
      description: comment,
      formatHint,
    });
  }
  return props;
}

/* ── Java Parser ── */

function parseJavaModels(raw: string): Map<string, ParsedModelDef> {
  const models = new Map<string, ParsedModelDef>();

  const enumRe = /\b(?:public|protected|private)?\s*enum\s+([A-Za-z_]\w*)\s*\{/g;
  let em: RegExpExecArray | null;
  while ((em = enumRe.exec(raw)) !== null) {
    const bodyInfo = extractBalancedBody(raw, em.index + em[0].length - 1);
    if (!bodyInfo) continue;
    const header = bodyInfo.body.split(';')[0] ?? '';
    const vals = header
      .split(',')
      .map(s => stripCommentsAndExtractNote(s).clean.split('(')[0].trim())
      .filter(Boolean);
    if (vals.length) {
      models.set(em[1], { kind: 'enum', name: em[1], props: [], enumValues: vals });
    }
  }

  // Java record header: `public record Order(String orderId, BigDecimal totalAmount) {`
  const recRe = /\b(?:public|protected|private)?\s*record\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g;
  let rm: RegExpExecArray | null;
  while ((rm = recRe.exec(raw)) !== null) {
    const openP = rm.index + rm[0].length - 1;
    const paramsInfo = extractBalancedBody(raw, openP, '(', ')');
    if (!paramsInfo) continue;
    const props = parseTypedParamList(paramsInfo.body);
    if (props.length > 0) {
      models.set(rm[1], { kind: 'object', name: rm[1], props });
    }
  }

  const clsRe = /\b(?:public|protected|private)?\s*(?:static\s+|final\s+|abstract\s+)*(?:class|interface|record)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*\([^)]*\))?(?:\s+(?:extends|implements)\s+[^{]+)?\s*\{/g;
  let cm: RegExpExecArray | null;
  while ((cm = clsRe.exec(raw)) !== null) {
    const name = cm[1];
    const bodyInfo = extractBalancedBody(raw, cm.index + cm[0].length - 1);
    if (!bodyInfo) continue;

    const existing = models.get(name)?.props ?? [];
    const bodyProps = parseJavaClassBody(bodyInfo.body);
    const merged = [...existing];
    for (const bp of bodyProps) {
      if (!merged.some(p => p.name === bp.name)) merged.push(bp);
    }
    if (merged.length > 0) {
      models.set(name, { kind: 'object', name, props: merged });
    }
    clsRe.lastIndex = bodyInfo.endIdx + 1;
  }

  return models;
}

function parseJavaClassBody(body: string): ParsedModelProp[] {
  const props: ParsedModelProp[] = [];
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  let pendingAnns: string[] = [];

  for (const rawLine of lines) {
    const { clean, comment } = stripCommentsAndExtractNote(rawLine);
    if (!clean) continue;

    // Collect annotations line-by-line (e.g. `@NotNull`, `@Email`, `@Size(max = 50)`)
    let line = clean;
    while (line.startsWith('@')) {
      const m = /^@([A-Za-z_]\w*(?:\s*\([^)]*\))?)\s*/.exec(line);
      if (!m) break;
      pendingAnns.push(m[1]);
      line = line.slice(m[0].length).trim();
    }
    if (!line) continue;

    // Skip method headers (`public String getOrderId() {`) and nested classes
    if (/\b(?:class|interface|enum|record)\b/.test(line)) {
      pendingAnns = [];
      continue;
    }
    const beforeEq = line.split('=')[0];
    if (beforeEq.includes('(') || line.startsWith('{') || line.startsWith('}')) {
      pendingAnns = [];
      continue;
    }

    const fm = /^(?:(?:private|protected|public|static|final|transient|volatile)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\],.\s?]*?)\s+([A-Za-z_]\w*)\s*(?:=\s*([^;]+))?;/.exec(line);
    if (fm) {
      const rawType = fm[1].trim();
      const propName = fm[2];
      const annStr = pendingAnns.join(' ');
      const explicitRequired = /\b(?:NotNull|NotBlank|NotEmpty|NonNull)\b/.test(annStr);
      const nullable = !explicitRequired && /\bNullable\b/.test(annStr);
      const jsonAlias = /JsonProperty\s*\(\s*"([^"]+)"/.exec(annStr)?.[1];
      const defRaw = fm[3]?.trim();
      const defClean = defRaw && !/^(null|List\.of|Set\.of|new\b|Collections\.)/i.test(defRaw)
        ? defRaw.replace(/^['"]|['"]$/g, '').replace(/[fFdDlL]+$/, '')
        : undefined;

      props.push({
        name: jsonAlias ?? propName,
        rawType,
        optional: false,
        nullable,
        defaultValue: defClean,
        description: comment,
        formatHint: /\bEmail\b/.test(annStr) ? 'email' : /\bURL\b/.test(annStr) ? 'url' : undefined,
      });
    }
    pendingAnns = [];
  }
  return props;
}

/* ── Go / Python / GraphQL / Prisma / Zod Parsers ── */

function parseGoModels(raw: string): Map<string, ParsedModelDef> {
  const models = new Map<string, ParsedModelDef>();
  const re = /\btype\s+([A-Za-z_]\w*)\s+struct\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const bodyInfo = extractBalancedBody(raw, m.index + m[0].length - 1);
    if (!bodyInfo) continue;
    const props: ParsedModelProp[] = [];
    for (const rawLine of bodyInfo.body.split(/\r?\n/)) {
      const { clean, comment } = stripCommentsAndExtractNote(rawLine);
      if (!clean) continue;
      const fm = /^([A-Za-z_]\w*)\s+(\*?\[\][A-Za-z0-9_.*\[\]]+|\*?[A-Za-z0-9_.*\[\]]+)(?:\s+`([^`]*)`)?/.exec(clean);
      if (!fm) continue;
      const tag = fm[3] ?? '';
      const jsonTag = /json:"([^"]+)"/.exec(tag)?.[1];
      if (jsonTag === '-') continue;
      const jsonParts = jsonTag ? jsonTag.split(',') : [];
      const fieldName = (jsonParts[0] && jsonParts[0] !== 'omitempty' ? jsonParts[0] : fm[1]).trim();
      const rawType = fm[2].trim();
      props.push({
        name: fieldName,
        rawType,
        optional: jsonParts.includes('omitempty'),
        nullable: rawType.startsWith('*'),
        description: comment,
      });
    }
    if (props.length > 0) models.set(m[1], { kind: 'object', name: m[1], props });
    re.lastIndex = bodyInfo.endIdx + 1;
  }
  return models;
}

function parsePythonModels(raw: string): Map<string, ParsedModelDef> {
  const models = new Map<string, ParsedModelDef>();
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');
  let curModel: ParsedModelDef | null = null;

  const commitCur = () => {
    if (curModel && (curModel.props.length > 0 || (curModel.enumValues?.length ?? 0) > 0)) {
      models.set(curModel.name, curModel);
    }
    curModel = null;
  };

  for (const line of lines) {
    const cm = /^class\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*:/.exec(line.trim());
    if (cm && !line.startsWith(' ') && !line.startsWith('\t')) {
      commitCur();
      const bases = cm[2] ?? '';
      curModel = /\bEnum\b/.test(bases)
        ? { kind: 'enum', name: cm[1], props: [], enumValues: [] }
        : { kind: 'object', name: cm[1], props: [] };
      continue;
    }
    if (!curModel) continue;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('def ') || trimmed.startsWith('@')) continue;

    if (curModel.kind === 'enum') {
      const ev = /^[A-Za-z_]\w*\s*=\s*(['"]?)([^'"#\n]+)\1/.exec(trimmed);
      if (ev) curModel.enumValues?.push(ev[2].trim());
      continue;
    }

    const pm = /^([a-zA-Z_]\w*)\s*:\s*([^=#]+?)(?:\s*=\s*([^#]+))?(?:\s*#\s*(.*))?$/.exec(trimmed);
    if (!pm) continue;
    let rawType = pm[2].trim();
    let optional = false;
    const optMatch = /^Optional\s*\[\s*(.+)\s*\]$/.exec(rawType);
    if (optMatch) {
      optional = true;
      rawType = optMatch[1].trim();
    }
    let enumVals: string[] | undefined;
    const litMatch = /^Literal\s*\[\s*(.+)\s*\]$/.exec(rawType);
    if (litMatch) {
      enumVals = litMatch[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    }
    const defRaw = pm[3]?.trim();
    if (defRaw && /\bNone\b/.test(defRaw)) optional = true;
    const cleanDef = defRaw && !/^(None|Field\(|default_factory)/.test(defRaw)
      ? defRaw.replace(/^['"]|['"]$/g, '')
      : undefined;

    curModel.props.push({
      name: pm[1],
      rawType,
      optional,
      nullable: false,
      enumValues: enumVals,
      defaultValue: cleanDef,
      description: pm[4]?.trim(),
    });
  }
  commitCur();
  return models;
}

function parseGraphqlModels(raw: string): Map<string, ParsedModelDef> {
  const models = new Map<string, ParsedModelDef>();
  const re = /\b(?:type|input|interface|enum)\s+([A-Za-z_]\w*)(?:\s+implements\s+[^{]+)?\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const keyword = m[0].trim().split(/\s+/)[0];
    const name = m[1];
    const bodyInfo = extractBalancedBody(raw, m.index + m[0].length - 1);
    if (!bodyInfo) continue;

    if (keyword === 'enum') {
      const vals = bodyInfo.body
        .split(/[\r\n,]+/)
        .map(s => s.replace(/#.*$/, '').trim())
        .filter(Boolean);
      if (vals.length) models.set(name, { kind: 'enum', name, props: [], enumValues: vals });
    } else {
      const props: ParsedModelProp[] = [];
      for (const rawLine of bodyInfo.body.split(/\r?\n/)) {
        const line = rawLine.replace(/#.*$/, '').trim();
        if (!line) continue;
        const fm = /^([A-Za-z_]\w*)(?:\([^)]*\))?\s*:\s*([^\s=]+)(?:\s*=\s*(.+))?$/.exec(line);
        if (!fm) continue;
        const rawType = fm[2].trim();
        const isRequired = rawType.endsWith('!');
        props.push({
          name: fm[1],
          rawType: rawType === 'ID!' || rawType === 'ID' ? 'string' : rawType,
          optional: !isRequired,
          nullable: !isRequired,
          defaultValue: fm[3]?.trim().replace(/^['"]|['"]$/g, ''),
        });
      }
      if (props.length > 0) models.set(name, { kind: 'object', name, props });
    }
    re.lastIndex = bodyInfo.endIdx + 1;
  }
  return models;
}

function parsePrismaModels(raw: string): Map<string, ParsedModelDef> {
  const models = new Map<string, ParsedModelDef>();
  const re = /\b(?:model|enum)\s+([A-Za-z_]\w*)\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const isEnum = m[0].trim().startsWith('enum');
    const name = m[1];
    const bodyInfo = extractBalancedBody(raw, m.index + m[0].length - 1);
    if (!bodyInfo) continue;

    if (isEnum) {
      const vals = bodyInfo.body.split(/\r?\n/).map(s => s.replace(/\/\/.*$/, '').trim()).filter(Boolean);
      if (vals.length) models.set(name, { kind: 'enum', name, props: [], enumValues: vals });
    } else {
      const props: ParsedModelProp[] = [];
      for (const rawLine of bodyInfo.body.split(/\r?\n/)) {
        const line = stripCommentsAndExtractNote(rawLine).clean;
        if (!line || line.startsWith('@@')) continue;
        const fm = /^([A-Za-z_]\w*)\s+([A-Za-z_]\w*(?:\[\]|\?)?)(?:\s+(.*))?$/.exec(line);
        if (!fm) continue;
        const rawType = fm[2].trim();
        const attrs = fm[3] ?? '';
        if (attrs.includes('@relation')) {
          // Still include relation list/scalar if typed model exists
        }
        const defVal = /@default\(([^)]+)\)/.exec(attrs)?.[1];
        const cleanDef = defVal && !/^(autoincrement|uuid|cuid|now)\(/i.test(defVal)
          ? defVal.replace(/^['"]|['"]$/g, '')
          : undefined;
        props.push({
          name: fm[1],
          rawType: rawType.replace(/\bDateTime\b/, 'Date').replace(/\bJson\b/, 'string'),
          optional: rawType.endsWith('?'),
          nullable: false,
          defaultValue: cleanDef,
        });
      }
      if (props.length > 0) models.set(name, { kind: 'object', name, props });
    }
    re.lastIndex = bodyInfo.endIdx + 1;
  }
  return models;
}

function parseZodModels(raw: string): Map<string, ParsedModelDef> {
  const models = new Map<string, ParsedModelDef>();
  const declRe = /(?:(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*)?z\.object\s*\(\s*\{/g;
  let idx = 0;
  let m: RegExpExecArray | null;
  while ((m = declRe.exec(raw)) !== null) {
    idx++;
    const name = m[1] || (idx === 1 ? 'Root' : `Model${idx}`);
    const bodyInfo = extractBalancedBody(raw, m.index + m[0].length - 1);
    if (!bodyInfo) continue;

    const props: ParsedModelProp[] = [];
    for (const rawMember of splitTopLevelBy(bodyInfo.body, [',', '\n'])) {
      const { clean, comment } = stripCommentsAndExtractNote(rawMember);
      if (!clean) continue;
      const pm = /^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*:\s*([\s\S]+)$/.exec(clean);
      if (!pm) continue;
      const fieldName = pm[1].replace(/^['"]|['"]$/g, '');
      const expr = pm[2].trim();
      const optional = /\.optional\(\)|\.nullish\(\)/.test(expr);
      const nullable = /\.nullable\(\)/.test(expr);

      let rawType = 'string';
      let enumValues: string[] | undefined;
      if (/z\.enum\s*\(\s*\[([^\]]+)\]/.test(expr)) {
        const enumMatch = /z\.enum\s*\(\s*\[([^\]]+)\]/.exec(expr)!;
        enumValues = enumMatch[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
        rawType = 'enum';
      } else if (/z\.array\s*\(/.test(expr) || /\.array\(\)/.test(expr)) {
        rawType = 'unknown[]';
      } else if (/z\.boolean\s*\(/.test(expr)) {
        rawType = 'boolean';
      } else if (/z\.number\s*\([^)]*\).*\.int\(\)/.test(expr)) {
        rawType = 'integer';
      } else if (/z\.number\s*\(/.test(expr)) {
        rawType = 'number';
      } else if (/z\.date\s*\(/.test(expr) || /\.datetime\(\)/.test(expr)) {
        rawType = 'date';
      }

      const defMatch = /\.default\s*\(([^)]+)\)/.exec(expr);
      props.push({
        name: fieldName,
        rawType,
        optional,
        nullable,
        enumValues,
        defaultValue: defMatch ? defMatch[1].trim().replace(/^['"]|['"]$/g, '') : undefined,
        description: comment,
        formatHint: /\.email\(\)/.test(expr) ? 'email' : /\.url\(\)/.test(expr) ? 'url' : undefined,
      });
    }
    if (props.length > 0) models.set(name, { kind: 'object', name, props });
    declRe.lastIndex = bodyInfo.endIdx + 1;
  }
  return models;
}

/* ── OpenAPI / YAML / CSV / Field-List Helpers ── */

function rewriteOpenApiSchemaToJsonSchema(obj: Record<string, unknown>): string | null {
  const schemas =
    (obj['components'] as Record<string, unknown> | undefined)?.['schemas'] ??
    obj['definitions'];
  if (!schemas || typeof schemas !== 'object' || Array.isArray(schemas)) return null;

  const schemaMap = schemas as Record<string, unknown>;
  const keys = Object.keys(schemaMap).filter(k => schemaMap[k] && typeof schemaMap[k] === 'object');
  if (!keys.length) return null;

  const primaryKey = keys.find(k => /^(Root|Order|Request|Create|Payload)/i.test(k)) ?? keys[0];
  const primary = schemaMap[primaryKey] as Record<string, unknown>;
  const synthesized = JSON.stringify({
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    ...primary,
    $defs: schemaMap,
  });
  return synthesized.replace(/#\/components\/schemas\//g, '#/$defs/');
}

function tryImportCsvFields(rawText: string): { fields: RuleFieldDef[]; testValues: Record<string, unknown> } | null {
  const delim = detectCsvDelimiter(rawText);
  const rows = parseCsvRows(rawText, delim);
  if (rows.length === 0 || rows[0].length < 2) return null;

  const headers = rows[0].map(h => h.trim()).filter(Boolean);
  if (headers.length < 2 || headers.some(h => h.includes('{') || h.includes(';'))) return null;

  const sampleRow = rows[1] ?? [];
  const fields: RuleFieldDef[] = headers.map((header, idx) => {
    const id = header.replace(/\s+/g, '_');
    const sampleCell = sampleRow[idx];
    const inferred = sampleCell !== undefined ? inferSqlScalarFromCsvCell(sampleCell) : undefined;
    let type: RuleFieldType = 'string';
    if (typeof inferred === 'boolean') type = 'boolean';
    else if (typeof inferred === 'number') type = Number.isInteger(inferred) ? 'integer' : 'number';
    else if (typeof inferred === 'string' && /^\d{4}-\d{2}-\d{2}/.test(inferred)) type = 'date';
    return {
      id,
      name: id,
      label: formatFieldLabel(header),
      type,
      required: true,
      defaultValue: inferred ?? undefined,
    };
  });

  return { fields, testValues: buildDefaultTestValues(fields) };
}

const KNOWN_FIELD_TYPE_RE =
  /^(?:string|str|text|varchar|char|uuid|guid|email|url|number|num|float|float32|float64|double|decimal|bigdecimal|numeric|int|int16|int32|int64|integer|long|short|byte|bigint|biginteger|bool|boolean|date|datetime|datetimeoffset|dateonly|localdate|localdatetime|instant|timestamp|time|any|unknown|object|[\w$.]+\[\]|Array<.+>|List<.+>|list\[.+\]|Optional<.+>|Nullable<.+>|(?:string|number|boolean|Date)\s*\|\s*(?:null|undefined)|['"][^'"]+['"](?:\s*\|\s*['"][^'"]+['"])+)$/i;

function tryImportPlainFieldList(rawText: string): RuleFieldDef[] | null {
  const lines = rawText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(l => l.trim().replace(/[;,]+$/, '').trim())
    .filter(l => l && !l.startsWith('//') && !l.startsWith('#') && !l.startsWith('/*'));
  if (!lines.length) return null;

  const fields: RuleFieldDef[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const typedMatch = /^([A-Za-z_$][\w$.-]*)\s*(\?)?\s*:\s*(.+)$/.exec(line);
    if (typedMatch) {
      const rhs = typedMatch[3].trim();
      if (!KNOWN_FIELD_TYPE_RE.test(rhs)) return null;
      const id = typedMatch[1];
      if (seen.has(id)) continue;
      seen.add(id);
      const { parts, nullable } = stripTopLevelUnionParts(rhs);
      const enumVals = extractInlineStringLiteralUnion(parts);
      const unwrapped = unwrapTypeWrapper(parts[0] ?? rhs);
      const type: RuleFieldType = enumVals
        ? 'enum'
        : unwrapped.isArray
          ? 'array'
          : mapScalarTypeName(unwrapped.elementType);
      fields.push({
        id,
        name: id,
        label: formatFieldLabel(id),
        type,
        enumValues: enumVals,
        required: !typedMatch[2] && !nullable && !unwrapped.isNullableWrapper,
      });
      continue;
    }

    if (/^[A-Za-z_$][\w$.-]*$/.test(line)) {
      if (seen.has(line)) continue;
      seen.add(line);
      fields.push({
        id: line,
        name: line,
        label: formatFieldLabel(line),
        type: 'string',
        required: true,
      });
      continue;
    }

    return null;
  }
  return fields.length ? fields : null;
}

function looksLikeTypeScript(src: string): boolean {
  return (
    /\b(?:export\s+)?interface\s+[A-Za-z_$][\w$]*/.test(src) ||
    /\b(?:export\s+)?type\s+[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*=/.test(src) ||
    /\b(?:export\s+)?class\s+[A-Za-z_$][\w$]*[\s\S]*?:\s*(?:string|number|boolean|Date|Array<|Record<|[A-Za-z_$]\w*\[\])/.test(src)
  );
}

function looksLikeCSharp(src: string): boolean {
  return (
    /\{\s*get\s*;/.test(src) ||
    /\bnamespace\s+[A-Za-z_][\w.]*\s*[;{]/.test(src) ||
    /\busing\s+System\b/.test(src) ||
    /\[(?:Required|EmailAddress|StringLength|MaxLength|MinLength|Range|Phone|Url|JsonPropertyName)\b/.test(src) ||
    /\b(?:public|internal)\s+(?:sealed\s+|partial\s+)?record\s+[A-Za-z_]\w*\s*\(/.test(src) ||
    (/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(src) && /\b(?:decimal|bool|DateTime|DateTimeOffset|Guid|IReadOnlyList<|IEnumerable<|ICollection<|Task<)\b/.test(src))
  );
}

function looksLikeJava(src: string): boolean {
  return (
    /^\s*package\s+[A-Za-z_][\w.]*\s*;/m.test(src) ||
    /^\s*import\s+(?:java|jakarta|javax)\./m.test(src) ||
    /@(?:NotNull|NotBlank|NotEmpty|Size|Email|Data|Getter|Setter|Entity|JsonProperty)\b/.test(src) ||
    (/\b(?:class|interface|record)\s+[A-Za-z_]\w*/.test(src) &&
      /\b(?:String|BigDecimal|BigInteger|LocalDate|LocalDateTime|Instant|OffsetDateTime|ArrayList<|List<|Set<|Map<|boolean|double)\b/.test(src))
  );
}

/**
 * Imports validation fields from SQL DDL, JSON/JSON Schema, OpenAPI, YAML, CSV,
 * TypeScript interfaces/classes/types, C# classes/records, Java classes/records,
 * Go structs, Python Pydantic/dataclasses, GraphQL SDL, Prisma models, Zod schemas,
 * or simple `field: type` lists.
 */
export function importFieldsFromDdlOrJson(rawText: string): {
  fields: RuleFieldDef[];
  testValues: Record<string, unknown>;
  sourceKind: RuleFieldSourceKind;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Paste TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, YAML, GraphQL, Zod, or CSV first.');
  }

  // 1. SQL DDL
  const looksLikeSql = /\bCREATE\s+TABLE\b|\bALTER\s+TABLE\b/i.test(trimmed) && !trimmed.startsWith('{') && !trimmed.startsWith('[');
  if (looksLikeSql) {
    const schemaModel = parseSqlDdlToSchema(trimmed);
    const tablesWithCols = schemaModel.tables.filter(t => t.columns.length > 0);
    if (tablesWithCols.length === 0) {
      throw new Error('No table columns found in SQL DDL.');
    }
    const multiTable = tablesWithCols.length > 1;
    const fields: RuleFieldDef[] = [];
    const seenIds = new Set<string>();

    for (const tbl of tablesWithCols) {
      for (const col of tbl.columns) {
        const baseId = multiTable ? `${tbl.name}.${col.name}` : col.name;
        const id = seenIds.has(baseId) ? `${tbl.name}_${col.name}` : baseId;
        seenIds.add(id);
        const type = mapSqlTypeToRuleFieldType(col);
        fields.push({
          id,
          name: id,
          label: multiTable ? `${formatFieldLabel(tbl.name)} ${formatFieldLabel(col.name)}` : formatFieldLabel(col.name),
          type,
          required: !col.nullable && !col.autoIncrement,
          enumValues: col.enumValues?.length ? [...col.enumValues] : undefined,
          defaultValue: parseSqlDefaultForRuleField(col.defaultValue, type),
          description: col.comment,
        });
      }
    }

    return {
      fields,
      testValues: buildDefaultTestValues(fields),
      sourceKind: 'sql-ddl',
    };
  }

  // 2. JSON / JSON Schema / OpenAPI JSON
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        const openApiJson = rewriteOpenApiSchemaToJsonSchema(obj);
        if ((typeof obj['openapi'] === 'string' || typeof obj['swagger'] === 'string') && openApiJson) {
          const openApiRes = importFieldsFromJsonOrSchema(openApiJson);
          return { ...openApiRes, sourceKind: 'openapi' };
        }
        const jsonRes = importFieldsFromJsonOrSchema(trimmed);
        const isSchema = 'properties' in obj || '$schema' in obj;
        return { ...jsonRes, sourceKind: isSchema ? 'json-schema' : 'json' };
      }
    } catch {
      // If bracketed JSON fails, fall through
    }
    const jsonRes = importFieldsFromJsonOrSchema(trimmed);
    return { ...jsonRes, sourceKind: 'json' };
  }

  // 3. Zod schemas
  if (/\bz\.object\s*\(/.test(trimmed)) {
    const models = parseZodModels(trimmed);
    if (models.size > 0) {
      const fields = resolveModelsToRuleFields(models);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'zod' };
    }
  }

  // 4. Prisma models
  if (/^\s*model\s+[A-Za-z_]\w*\s*\{/m.test(trimmed)) {
    const models = parsePrismaModels(trimmed);
    if (models.size > 0) {
      const fields = resolveModelsToRuleFields(models);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'prisma' };
    }
  }

  // 5. Go structs
  if (/\btype\s+[A-Za-z_]\w*\s+struct\s*\{/.test(trimmed)) {
    const models = parseGoModels(trimmed);
    if (models.size > 0) {
      const fields = resolveModelsToRuleFields(models);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'go' };
    }
  }

  // 6. C# classes / records / structs
  if (looksLikeCSharp(trimmed)) {
    const models = parseCSharpModels(trimmed);
    if (models.size > 0) {
      const fields = resolveModelsToRuleFields(models);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'csharp' };
    }
  }

  // 7. Java / Kotlin classes & records
  if (looksLikeJava(trimmed)) {
    const models = parseJavaModels(trimmed);
    if (models.size > 0) {
      const fields = resolveModelsToRuleFields(models);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'java' };
    }
  }

  // 8. Python Pydantic / dataclasses
  if (/^\s*(?:@dataclass\b|class\s+[A-Za-z_]\w*\s*(?:\([^)]*\))?\s*:)/m.test(trimmed)) {
    const models = parsePythonModels(trimmed);
    if (models.size > 0) {
      const fields = resolveModelsToRuleFields(models);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'python' };
    }
  }

  // 9. TypeScript interfaces / types / classes / enums
  if (looksLikeTypeScript(trimmed)) {
    const models = parseTypeScriptModels(trimmed);
    if (models.size > 0) {
      const fields = resolveModelsToRuleFields(models);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'typescript' };
    }
  }

  // 10. GraphQL SDL
  if (/^\s*(?:type|input|interface|enum)\s+[A-Za-z_]\w*(?:\s+implements\s+[^{]+)?\s*\{/m.test(trimmed)) {
    const models = parseGraphqlModels(trimmed);
    if (models.size > 0) {
      const fields = resolveModelsToRuleFields(models);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'graphql' };
    }
  }

  // 11. Standalone class/record/interface fallback (C# / Java ambiguous bare classes)
  if (/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(trimmed)) {
    const csharpTry = parseCSharpModels(trimmed);
    if (csharpTry.size > 0) {
      const fields = resolveModelsToRuleFields(csharpTry);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'csharp' };
    }
    const javaTry = parseJavaModels(trimmed);
    if (javaTry.size > 0) {
      const fields = resolveModelsToRuleFields(javaTry);
      return { fields, testValues: buildDefaultTestValues(fields), sourceKind: 'java' };
    }
  }

  // 12. Plain `field: type` or bare field-name list (before YAML so `flag?: boolean` isn't misread as YAML string)
  const plainList = tryImportPlainFieldList(trimmed);
  if (plainList) {
    return {
      fields: plainList,
      testValues: buildDefaultTestValues(plainList),
      sourceKind: 'field-list',
    };
  }

  // 13. YAML (OpenAPI YAML, JSON Schema YAML, or YAML sample object)
  if (/^[\s-]*[A-Za-z_][\w-]*\s*:/m.test(trimmed) && !/[{};]/.test(trimmed)) {
    try {
      const asJson = yamlToJson(trimmed, 2, false);
      const obj = JSON.parse(asJson) as Record<string, unknown>;
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        const openApiJson = rewriteOpenApiSchemaToJsonSchema(obj);
        if ((typeof obj['openapi'] === 'string' || typeof obj['swagger'] === 'string') && openApiJson) {
          const openApiRes = importFieldsFromJsonOrSchema(openApiJson);
          return { ...openApiRes, sourceKind: 'openapi' };
        }
        const yamlRes = importFieldsFromJsonOrSchema(asJson);
        return { ...yamlRes, sourceKind: 'yaml' };
      }
    } catch {
      // Fall through to CSV
    }
  }

  // 14. CSV / TSV header or sample table
  const csvTry = tryImportCsvFields(trimmed);
  if (csvTry) {
    return { ...csvTry, sourceKind: 'csv' };
  }

  throw new Error(
    'Could not parse input. Supported formats: TypeScript interface/class, C# class/record, Java class/record, SQL DDL, JSON/JSON Schema, OpenAPI/YAML, Go, Python, GraphQL, Prisma, Zod, or CSV.'
  );
}
