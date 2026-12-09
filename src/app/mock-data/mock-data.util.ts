export type MockOutputFormat = 'json' | 'sql' | 'csharp' | 'typescript' | 'csv';

interface MockFieldSpec {
  name: string;
  type: 'string' | 'int' | 'decimal' | 'bool' | 'date' | 'uuid' | 'enum';
  enumValues?: unknown[];
}

const FIRST_NAMES = ['Ada', 'Grace', 'Alan', 'Linus', 'Margaret', 'Dennis', 'Barbara', 'Ken', 'Edsger', 'Hedy'];
const LAST_NAMES = ['Lovelace', 'Hopper', 'Turing', 'Torvalds', 'Hamilton', 'Ritchie', 'Liskov', 'Thompson', 'Dijkstra', 'Lamarr'];
const CITIES = ['Austin', 'Seattle', 'London', 'Toronto', 'Berlin', 'Tokyo', 'Bengaluru', 'Sydney'];
const STATUSES = ['active', 'pending', 'paid', 'shipped', 'archived'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeFakeValue(field: MockFieldSpec, rowIdx: number, salt: number): unknown {
  if (field.enumValues?.length) {
    return field.enumValues[(rowIdx + salt) % field.enumValues.length];
  }
  const n = field.name.toLowerCase();
  const pick = (rowIdx + salt + hashString(n)) >>> 0;

  if (field.type === 'uuid' || n === 'guid' || n === 'uuid' || n.endsWith('_uuid') || n.endsWith('guid')) {
    const hex = (n.length * 1337 + rowIdx * 7919 + salt * 104729).toString(16).padStart(8, '0').slice(-8);
    return `${hex}-${String(1000 + rowIdx).padStart(4, '0')}-4a1b-9c2d-${String(100000000000 + rowIdx * 97 + salt).slice(-12)}`;
  }
  if (field.type === 'bool' || n.startsWith('is') || n.startsWith('has') || n === 'active' || n === 'enabled') {
    return (rowIdx + salt) % 3 !== 2;
  }
  if (field.type === 'date' || n.includes('date') || n.endsWith('at') || n === 'timestamp') {
    const day = ((rowIdx + salt) % 27) + 1;
    return `2026-${String(((rowIdx % 6) + 1)).padStart(2, '0')}-${String(day).padStart(2, '0')}T10:${String((rowIdx * 7) % 59).padStart(2, '0')}:00Z`;
  }
  if (field.type === 'int') {
    if (n === 'id' || n.endsWith('id')) return 1001 + rowIdx;
    if (n.includes('age')) return 22 + ((rowIdx * 3 + salt) % 35);
    if (n.includes('qty') || n.includes('count')) return 1 + ((rowIdx + salt) % 8);
    return 10 + ((pick % 900) + rowIdx);
  }
  if (field.type === 'decimal') {
    return Number((19.95 + ((rowIdx * 13.7 + (salt % 17)) % 240)).toFixed(2));
  }
  // String heuristics
  if (n.includes('email')) {
    const f = FIRST_NAMES[pick % FIRST_NAMES.length].toLowerCase();
    const l = LAST_NAMES[(pick + 3) % LAST_NAMES.length].toLowerCase();
    return `${f}.${l}${rowIdx + 1}@example.com`;
  }
  if (n.includes('first')) return FIRST_NAMES[pick % FIRST_NAMES.length];
  if (n.includes('last') || n.includes('surname')) return LAST_NAMES[pick % LAST_NAMES.length];
  if (n.includes('name')) {
    return `${FIRST_NAMES[pick % FIRST_NAMES.length]} ${LAST_NAMES[(pick + 1) % LAST_NAMES.length]}`;
  }
  if (n.includes('phone')) return `+1-555-01${String((10 + rowIdx) % 90).padStart(2, '0')}`;
  if (n.includes('url') || n.includes('website')) return `https://app.example.com/items/${rowIdx + 1}`;
  if (n.includes('city')) return CITIES[pick % CITIES.length];
  if (n.includes('status') || n.includes('state')) return STATUSES[pick % STATUSES.length];
  if (n === 'id' || n.endsWith('_id') || n.endsWith('id')) return `rec_${1001 + rowIdx}`;
  return `${field.name}_${rowIdx + 1}`;
}

function parseFromJson(parsed: unknown): MockFieldSpec[] | null {
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const obj = parsed as Record<string, unknown>;
    if (obj['properties'] && typeof obj['properties'] === 'object') {
      return Object.entries(obj['properties'] as Record<string, Record<string, unknown>>).map(([name, schema]) => {
        const enumValues = Array.isArray(schema?.['enum']) ? schema['enum'] : undefined;
        const fmt = String(schema?.['format'] ?? '');
        const t = String(schema?.['type'] ?? 'string');
        let type: MockFieldSpec['type'] = 'string';
        if (enumValues) type = 'enum';
        else if (fmt === 'uuid') type = 'uuid';
        else if (fmt === 'date-time' || fmt === 'date') type = 'date';
        else if (t === 'integer') type = 'int';
        else if (t === 'number') type = 'decimal';
        else if (t === 'boolean') type = 'bool';
        return { name, type, enumValues };
      });
    }
    return Object.entries(obj).map(([name, v]) => {
      let type: MockFieldSpec['type'] = 'string';
      if (typeof v === 'boolean') type = 'bool';
      else if (typeof v === 'number') type = Number.isInteger(v) ? 'int' : 'decimal';
      else if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) type = 'date';
      else if (typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(v)) type = 'uuid';
      return { name, type };
    });
  }
  if (Array.isArray(parsed) && parsed.length && parsed[0] && typeof parsed[0] === 'object') {
    return parseFromJson(parsed[0]);
  }
  return null;
}

function parseFromSqlDdl(raw: string): MockFieldSpec[] {
  const specs: MockFieldSpec[] = [];
  const bodyMatch = /\(([\s\S]+)\)/.exec(raw);
  const body = bodyMatch ? bodyMatch[1] : raw;
  for (const line of body.split(/,\r?\n|\r?\n/)) {
    const clean = line.trim().replace(/,$/, '');
    if (!clean || /^(?:CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|INDEX|KEY)\b/i.test(clean)) continue;
    const m = /^[\[`"]?([A-Za-z_]\w*)[\]`"]?\s+([A-Za-z0-9_]+)/.exec(clean);
    if (!m) continue;
    const name = m[1];
    const dt = m[2].toUpperCase();
    let type: MockFieldSpec['type'] = 'string';
    if (/UNIQUEIDENTIFIER|UUID/.test(dt)) type = 'uuid';
    else if (/BIT|BOOL/.test(dt)) type = 'bool';
    else if (/DATE|TIME/.test(dt)) type = 'date';
    else if (/DECIMAL|NUMERIC|MONEY|FLOAT|DOUBLE|REAL/.test(dt)) type = 'decimal';
    else if (/INT|SERIAL/.test(dt)) type = 'int';
    specs.push({ name, type });
  }
  return specs;
}

function parseFromCSharp(raw: string): MockFieldSpec[] {
  const specs: MockFieldSpec[] = [];
  const propRe = /public\s+([\w<>?]+)\s+([A-Za-z_]\w*)\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = propRe.exec(raw)) !== null) {
    if (/^(?:class|record|struct|interface|enum|namespace)$/i.test(m[1])) continue;
    const csType = m[1].replace('?', '').toLowerCase();
    let type: MockFieldSpec['type'] = 'string';
    if (csType === 'guid') type = 'uuid';
    else if (csType === 'bool') type = 'bool';
    else if (csType.includes('date')) type = 'date';
    else if (csType === 'decimal' || csType === 'double' || csType === 'float') type = 'decimal';
    else if (csType === 'int' || csType === 'long' || csType === 'short') type = 'int';
    specs.push({ name: m[2], type });
  }
  return specs;
}

function parseFromTypeScript(raw: string): MockFieldSpec[] {
  const specs: MockFieldSpec[] = [];
  const openBrace = raw.indexOf('{');
  const closeBrace = raw.lastIndexOf('}');
  const body = openBrace !== -1 && closeBrace > openBrace ? raw.slice(openBrace + 1, closeBrace) : raw;
  for (const line of body.split(/[;\r\n]+/)) {
    const t = line.trim().replace(/^readonly\s+/, '');
    if (!t || t.startsWith('//') || /^(?:export\s+)?(?:interface|type|class)\b/.test(t) || t === '{' || t === '}') continue;
    const m = /^([A-Za-z_]\w*)\??\s*:\s*([^;=]+?)(?:[;,]|$)/.exec(t);
    if (!m) continue;
    const tsType = m[2].replace(/\|\s*(?:null|undefined)/g, '').trim().toLowerCase();
    let type: MockFieldSpec['type'] = 'string';
    if (tsType === 'boolean') type = 'bool';
    else if (tsType === 'number' || tsType === 'bigint') type = 'decimal';
    else if (tsType === 'date') type = 'date';
    specs.push({ name: m[1], type });
  }
  return specs;
}

import { serializeLiteralByDialect, SqlDialect } from '../sql-tools/sql-dialect.registry';

function csLiteral(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(v))) return `Guid.Parse("${v}")`;
  if (/^\d{4}-\d{2}-\d{2}T/.test(String(v))) return `DateTimeOffset.Parse("${v}")`;
  return JSON.stringify(String(v));
}

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Generates mock rows from a JSON template, JSON Schema, C# DTO, or SQL CREATE TABLE DDL. */
export function generateMockDataset(
  source: string,
  count: number,
  format: MockOutputFormat,
  tableName = 'orders',
  className = 'OrderDto',
  seed = 1,
  dialect: SqlDialect = 'tsql'
): { output: string; rowCount: number; sourceKind: string } {
  const trimmed = source.trim();
  if (!trimmed) return { output: '', rowCount: 0, sourceKind: 'empty' };

  let fields: MockFieldSpec[] = [];
  let sourceKind = 'JSON Template';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && (parsed as Record<string, unknown>)['properties']) {
      sourceKind = 'JSON Schema';
    }
    fields = parseFromJson(parsed) ?? [];
  } else if (/CREATE\s+TABLE\b/i.test(trimmed)) {
    sourceKind = 'SQL DDL';
    fields = parseFromSqlDdl(trimmed);
  } else if (/(?:^|\n)\s*(?:export\s+)?(?:interface|type)\b|^\s*[A-Za-z_]\w*\??\s*:/m.test(trimmed)) {
    sourceKind = 'TypeScript';
    fields = parseFromTypeScript(trimmed);
  } else {
    sourceKind = 'C# DTO';
    fields = parseFromCSharp(trimmed);
  }

  if (!fields.length) {
    throw new Error('Could not detect fields from JSON, JSON Schema, TypeScript, C#, or CREATE TABLE DDL.');
  }

  const safeCount = Math.max(1, Math.min(200, Math.floor(count) || 1));
  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < safeCount; i++) {
    const row: Record<string, unknown> = {};
    for (const f of fields) row[f.name] = makeFakeValue(f, i, seed);
    rows.push(row);
  }

  let output = '';
  const cols = fields.map(f => f.name);
  if (format === 'json') {
    output = JSON.stringify(rows, null, 2);
  } else if (format === 'sql') {
    const safeTbl = tableName.trim() || 'records';
    const colList = cols.join(', ');
    if (dialect === 'oracle' && rows.length > 1) {
      const intoClauses = rows.map(r => `  INTO ${safeTbl} (${colList}) VALUES (${cols.map(c => serializeLiteralByDialect(r[c], dialect)).join(', ')})`).join('\n');
      output = `INSERT ALL\n${intoClauses}\nSELECT 1 FROM dual;`;
    } else {
      const values = rows.map(r => `  (${cols.map(c => serializeLiteralByDialect(r[c], dialect)).join(', ')})`).join(',\n');
      output = `INSERT INTO ${safeTbl} (${colList})\nVALUES\n${values};`;
    }
  } else if (format === 'csv') {
    output = [cols.map(csvCell).join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\n');
  } else if (format === 'typescript') {
    const varName = (tableName.trim() || 'mockItems').replace(/[^A-Za-z0-9_$]/g, '') || 'mockItems';
    output = `export const ${varName} = ${JSON.stringify(rows, null, 2)} as const;`;
  } else {
    const cls = className.trim() || 'SampleRecord';
    const items = rows.map(r => {
      const props = cols.map(c => `${c.charAt(0).toUpperCase() + c.slice(1)} = ${csLiteral(r[c])}`).join(', ');
      return `    new ${cls} { ${props} }`;
    });
    output = `var items = new List<${cls}>\n{\n${items.join(',\n')}\n};`;
  }

  return { output, rowCount: rows.length, sourceKind };
}
