export type DdlTargetMode = 'csharp' | 'typescript' | 'json';

interface ParsedColumn {
  name: string;
  sqlType: string;
  nullable: boolean;
}

function cleanIdent(raw: string): string {
  const parts = raw.trim().split('.');
  const last = parts[parts.length - 1].trim();
  return last.replace(/^[\["`]|[\]"`]$/g, '').trim();
}

function toPascalName(name: string): string {
  const cleaned = name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_\s\-]/g, ' ')
    .split(/[\s_\-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return cleaned || 'Entity';
}

function toCamelName(name: string): string {
  const p = toPascalName(name);
  return p.charAt(0).toLowerCase() + p.slice(1);
}

function splitTopLevelCommas(body: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inQuote = false;
  let quoteChar = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inQuote) {
      cur += ch;
      if (ch === quoteChar && body[i - 1] !== '\\') inQuote = false;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      inQuote = true;
      quoteChar = ch;
      cur += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function mapSqlTypeToCSharp(sqlType: string, nullable: boolean): string {
  const base = sqlType.toUpperCase().replace(/\(.*\)/, '').trim();
  let cs = 'string';
  let isValueType = false;
  switch (base) {
    case 'INT':
    case 'INTEGER':
    case 'SERIAL':
    case 'MEDIUMINT':
      cs = 'int'; isValueType = true; break;
    case 'BIGINT':
    case 'BIGSERIAL':
      cs = 'long'; isValueType = true; break;
    case 'SMALLINT':
      cs = 'short'; isValueType = true; break;
    case 'TINYINT':
      cs = 'byte'; isValueType = true; break;
    case 'BIT':
    case 'BOOL':
    case 'BOOLEAN':
      cs = 'bool'; isValueType = true; break;
    case 'DECIMAL':
    case 'NUMERIC':
    case 'MONEY':
    case 'SMALLMONEY':
      cs = 'decimal'; isValueType = true; break;
    case 'FLOAT':
    case 'DOUBLE':
    case 'DOUBLE PRECISION':
      cs = 'double'; isValueType = true; break;
    case 'REAL':
      cs = 'float'; isValueType = true; break;
    case 'UNIQUEIDENTIFIER':
    case 'UUID':
      cs = 'Guid'; isValueType = true; break;
    case 'DATE':
    case 'DATETIME':
    case 'DATETIME2':
    case 'SMALLDATETIME':
    case 'TIMESTAMP':
      cs = 'DateTime'; isValueType = true; break;
    case 'DATETIMEOFFSET':
    case 'TIMESTAMPTZ':
      cs = 'DateTimeOffset'; isValueType = true; break;
    case 'VARBINARY':
    case 'BINARY':
    case 'BLOB':
    case 'BYTEA':
      cs = 'byte[]'; break;
    default:
      cs = 'string';
  }
  return nullable || !isValueType && nullable ? `${cs}?` : cs;
}

function mapSqlTypeToTs(sqlType: string): { ts: string; sample: unknown } {
  const base = sqlType.toUpperCase().replace(/\(.*\)/, '').trim();
  switch (base) {
    case 'INT':
    case 'INTEGER':
    case 'BIGINT':
    case 'SMALLINT':
    case 'TINYINT':
    case 'SERIAL':
    case 'BIGSERIAL':
    case 'MEDIUMINT':
      return { ts: 'number', sample: 1 };
    case 'DECIMAL':
    case 'NUMERIC':
    case 'MONEY':
    case 'SMALLMONEY':
    case 'FLOAT':
    case 'DOUBLE':
    case 'DOUBLE PRECISION':
    case 'REAL':
      return { ts: 'number', sample: 99.95 };
    case 'BIT':
    case 'BOOL':
    case 'BOOLEAN':
      return { ts: 'boolean', sample: true };
    case 'DATE':
    case 'DATETIME':
    case 'DATETIME2':
    case 'SMALLDATETIME':
    case 'TIMESTAMP':
    case 'DATETIMEOFFSET':
    case 'TIMESTAMPTZ':
      return { ts: 'string', sample: '2026-01-15T10:30:00Z' };
    case 'UNIQUEIDENTIFIER':
    case 'UUID':
      return { ts: 'string', sample: '550e8400-e29b-41d4-a716-446655440000' };
    case 'JSON':
    case 'JSONB':
      return { ts: 'Record<string, unknown>', sample: {} };
    default:
      return { ts: 'string', sample: 'sample' };
  }
}

export function parseCreateTableDdl(ddl: string): { tableName: string; columns: ParsedColumn[] } {
  const withoutComments = ddl
    .replace(/--[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  const headerMatch = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s(]+)\s*\(/i.exec(withoutComments);
  if (!headerMatch) {
    throw new Error('Could not find a CREATE TABLE (...) definition');
  }
  const tableName = cleanIdent(headerMatch[1]);
  const openIdx = headerMatch.index + headerMatch[0].length - 1;
  let depth = 0;
  let closeIdx = -1;
  for (let i = openIdx; i < withoutComments.length; i++) {
    if (withoutComments[i] === '(') depth++;
    else if (withoutComments[i] === ')') {
      depth--;
      if (depth === 0) { closeIdx = i; break; }
    }
  }
  if (closeIdx === -1) throw new Error('Unclosed CREATE TABLE (...) parenthesis');

  const body = withoutComments.slice(openIdx + 1, closeIdx);
  const defs = splitTopLevelCommas(body);
  const columns: ParsedColumn[] = [];

  for (const def of defs) {
    if (/^(?:CONSTRAINT|PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|INDEX|KEY)\b/i.test(def)) continue;
    const colMatch = /^(\[[^\]]+\]|"[^"]+"|`[^`]+`|[A-Za-z_][A-Za-z0-9_$]*)\s+([A-Za-z_][A-Za-z0-9_]*(?:\s+PRECISION)?(?:\s*\([^)]*\))?)(.*)$/i.exec(def);
    if (!colMatch) continue;
    const name = cleanIdent(colMatch[1]);
    const sqlType = colMatch[2].trim();
    const tail = colMatch[3].toUpperCase();
    const isPkOrNotNull = /\bNOT\s+NULL\b/.test(tail) || /\bPRIMARY\s+KEY\b/.test(tail);
    columns.push({ name, sqlType, nullable: !isPkOrNotNull });
  }

  if (!columns.length) throw new Error('No column definitions found inside CREATE TABLE');
  return { tableName, columns };
}

export function ddlToModel(ddl: string, target: DdlTargetMode, namespace = 'MyApp.Models'): string {
  const { tableName, columns } = parseCreateTableDdl(ddl);
  const className = toPascalName(tableName);

  if (target === 'csharp') {
    const props = columns.map(col => {
      const csType = mapSqlTypeToCSharp(col.sqlType, col.nullable);
      return `    public ${csType} ${toPascalName(col.name)} { get; set; }`;
    });
    const cls = [`public class ${className}`, '{', ...props, '}'].join('\n');
    return namespace.trim() ? `namespace ${namespace.trim()};\n\n${cls}` : cls;
  }

  if (target === 'typescript') {
    const props = columns.map(col => {
      const { ts } = mapSqlTypeToTs(col.sqlType);
      const q = col.nullable ? '?' : '';
      const nullUnion = col.nullable ? ' | null' : '';
      return `  ${toCamelName(col.name)}${q}: ${ts}${nullUnion};`;
    });
    return [`export interface ${className} {`, ...props, '}'].join('\n');
  }

  const sampleObj: Record<string, unknown> = {};
  for (const col of columns) {
    sampleObj[col.name] = col.nullable && col.name.toLowerCase().includes('deleted')
      ? null
      : mapSqlTypeToTs(col.sqlType).sample;
  }
  return JSON.stringify(sampleObj, null, 2);
}
