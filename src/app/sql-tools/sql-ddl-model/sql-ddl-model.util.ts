import { generateJavaModels } from '../../java-tools/java-entity/java-entity.util';

export type DdlTargetMode =
  | 'csharp'
  | 'csharp-record'
  | 'efcore-dbcontext'
  | 'typescript'
  | 'java-jpa'
  | 'java-record'
  | 'java-lombok'
  | 'json';

export interface DdlModelOptions {
  efAnnotations?: boolean;
  includeJackson?: boolean;
  includeValidation?: boolean;
}

export interface ParsedColumn {
  name: string;
  sqlType: string;
  nullable: boolean;
  isPrimaryKey?: boolean;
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
    case 'INT4':
      cs = 'int'; isValueType = true; break;
    case 'BIGINT':
    case 'BIGSERIAL':
    case 'INT8':
    case 'INT64':
      cs = 'long'; isValueType = true; break;
    case 'SMALLINT':
    case 'INT2':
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
    case 'NUMBER': {
      const m = /\((\d+)(?:\s*,\s*(\d+))?\)/.exec(sqlType);
      const p = m ? Number(m[1]) : 18;
      const s = m && m[2] ? Number(m[2]) : 0;
      if (s === 0 && p === 1) { cs = 'bool'; isValueType = true; }
      else if (s === 0 && p <= 10) { cs = 'int'; isValueType = true; }
      else if (s === 0 && p <= 19) { cs = 'long'; isValueType = true; }
      else { cs = 'decimal'; isValueType = true; }
      break;
    }
    case 'FLOAT':
    case 'DOUBLE':
    case 'DOUBLE PRECISION':
    case 'FLOAT64':
      cs = 'double'; isValueType = true; break;
    case 'REAL':
      cs = 'float'; isValueType = true; break;
    case 'UNIQUEIDENTIFIER':
    case 'UUID':
      cs = 'Guid'; isValueType = true; break;
    case 'RAW':
      if (/RAW\s*\(\s*16\s*\)/i.test(sqlType)) { cs = 'Guid'; isValueType = true; }
      else { cs = 'byte[]'; }
      break;
    case 'DATE':
    case 'DATETIME':
    case 'DATETIME2':
    case 'SMALLDATETIME':
    case 'TIMESTAMP':
    case 'TIMESTAMP_NTZ':
      cs = 'DateTime'; isValueType = true; break;
    case 'DATETIMEOFFSET':
    case 'TIMESTAMPTZ':
    case 'TIMESTAMP WITH TIME ZONE':
    case 'TIMESTAMP_TZ':
      cs = 'DateTimeOffset'; isValueType = true; break;
    case 'VARBINARY':
    case 'BINARY':
    case 'BLOB':
    case 'BYTEA':
    case 'BYTES':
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
    case 'INT64':
    case 'NUMBER':
    case 'DECIMAL':
    case 'NUMERIC':
    case 'MONEY':
    case 'SMALLMONEY':
    case 'FLOAT':
    case 'FLOAT64':
    case 'DOUBLE':
    case 'DOUBLE PRECISION':
    case 'REAL':
      if (/^NUMBER\s*\(\s*1\s*\)$/i.test(sqlType.trim())) return { ts: 'boolean', sample: true };
      return { ts: /INT|SERIAL|INT64/i.test(base) ? 'number' : 'number', sample: /INT|SERIAL|INT64/i.test(base) ? 1 : 99.95 };
    case 'BIT':
    case 'BOOL':
    case 'BOOLEAN':
      return { ts: 'boolean', sample: true };
    case 'DATE':
    case 'DATETIME':
    case 'DATETIME2':
    case 'SMALLDATETIME':
    case 'TIMESTAMP':
    case 'TIMESTAMP_NTZ':
    case 'TIMESTAMP_TZ':
    case 'TIMESTAMP WITH TIME ZONE':
    case 'DATETIMEOFFSET':
    case 'TIMESTAMPTZ':
      return { ts: 'string', sample: '2026-01-15T10:30:00Z' };
    case 'UNIQUEIDENTIFIER':
    case 'UUID':
    case 'RAW':
      return { ts: 'string', sample: '550e8400-e29b-41d4-a716-446655440000' };
    case 'JSON':
    case 'JSONB':
    case 'VARIANT':
    case 'STRUCT':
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
  const pkCols = new Set<string>();

  for (const def of defs) {
    const pkMatch = /^(?:CONSTRAINT\s+(?:\[[^\]]+\]|"[^"]+"|`[^`]+`|[A-Za-z0-9_$]+)\s+)?PRIMARY\s+KEY\b[^(]*\(([^)]+)\)/i.exec(def);
    if (pkMatch) {
      for (const rawCol of pkMatch[1].split(',')) {
        const cleaned = cleanIdent(rawCol.replace(/\b(?:ASC|DESC)\b/gi, '').trim()).toLowerCase();
        if (cleaned) pkCols.add(cleaned);
      }
      continue;
    }
    if (/^(?:CONSTRAINT|PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|INDEX|KEY)\b/i.test(def)) continue;
    const colMatch = /^(\[[^\]]+\]|"[^"]+"|`[^`]+`|[A-Za-z_][A-Za-z0-9_$]*)\s+([A-Za-z_][A-Za-z0-9_]*(?:\s+PRECISION)?(?:\s*\([^)]*\))?)(.*)$/i.exec(def);
    if (!colMatch) continue;
    const name = cleanIdent(colMatch[1]);
    const sqlType = colMatch[2].trim();
    const tail = colMatch[3].toUpperCase();
    const isInlinePk = /\bPRIMARY\s+KEY\b/.test(tail);
    const isNotNull = isInlinePk || /\bNOT\s+NULL\b/.test(tail);
    columns.push({ name, sqlType, nullable: !isNotNull, isPrimaryKey: isInlinePk });
  }

  for (const col of columns) {
    if (pkCols.has(col.name.toLowerCase())) {
      col.isPrimaryKey = true;
      col.nullable = false;
    }
  }

  if (!columns.length) throw new Error('No column definitions found inside CREATE TABLE');
  return { tableName, columns };
}

export function ddlToModel(
  ddl: string,
  target: DdlTargetMode,
  namespace = 'MyApp.Models',
  options?: DdlModelOptions
): string {
  if (target === 'java-jpa' || target === 'java-record' || target === 'java-lombok') {
    const style = target === 'java-jpa' ? 'jpa' : target === 'java-lombok' ? 'lombok' : 'record';
    const trimmedNs = namespace.trim();
    const packageName = trimmedNs && trimmedNs !== 'MyApp.Models' ? trimmedNs : 'com.example.entity';
    return generateJavaModels(ddl, 'ddl', {
      packageName,
      className: '',
      style,
      includeJackson: options?.includeJackson ?? false,
      includeValidation: options?.includeValidation ?? true,
    });
  }

  const { tableName, columns } = parseCreateTableDdl(ddl);
  const className = toPascalName(tableName);
  const ef = options?.efAnnotations === true;

  if (target === 'csharp' || target === 'csharp-record' || target === 'efcore-dbcontext') {
    const useEf = ef || target === 'efcore-dbcontext';
    const usings = target === 'efcore-dbcontext'
      ? 'using System.ComponentModel.DataAnnotations;\nusing System.ComponentModel.DataAnnotations.Schema;\nusing Microsoft.EntityFrameworkCore;\n\n'
      : useEf
        ? 'using System.ComponentModel.DataAnnotations;\nusing System.ComponentModel.DataAnnotations.Schema;\n\n'
        : '';
    const nsPrefix = namespace.trim() ? `namespace ${namespace.trim()};\n\n` : '';
    const tableAttr = useEf ? `[Table("${tableName}")]\n` : '';

    if (target === 'csharp-record') {
      const params = columns.map(col => {
        const csType = mapSqlTypeToCSharp(col.sqlType, col.nullable);
        const propName = toPascalName(col.name);
        const attrs: string[] = [];
        if (useEf && col.isPrimaryKey) attrs.push('[property: Key]');
        if (useEf && col.name !== propName) attrs.push(`[property: Column("${col.name}")]`);
        const prefix = attrs.length ? `${attrs.join(' ')} ` : '';
        return `    ${prefix}${csType} ${propName}`;
      });
      const rec = `${tableAttr}public record ${className}(\n${params.join(',\n')}\n);`;
      return `${usings}${nsPrefix}${rec}`;
    }

    const props = columns.map(col => {
      const csType = mapSqlTypeToCSharp(col.sqlType, col.nullable);
      const propName = toPascalName(col.name);
      const lenMatch = /\((\d+)\)/.exec(col.sqlType);
      const attrs: string[] = [];
      if (useEf && col.isPrimaryKey) attrs.push('    [Key]');
      if (useEf && !col.nullable && csType === 'string') attrs.push('    [Required]');
      if (useEf && csType === 'string' && lenMatch) attrs.push(`    [MaxLength(${lenMatch[1]})]`);
      if (useEf && col.name !== propName) attrs.push(`    [Column("${col.name}")]`);
      const propLine = `    public ${csType} ${propName} { get; set; }`;
      return attrs.length ? `${attrs.join('\n')}\n${propLine}` : propLine;
    });
    const cls = [`${tableAttr}public class ${className}`, '{', ...props, '}'].join('\n');
    if (target !== 'efcore-dbcontext') {
      return `${usings}${nsPrefix}${cls}`;
    }

    const dbSetName = className.endsWith('s') ? `${className}Set` : `${className}s`;
    const pkCols = columns.filter(c => c.isPrimaryKey);
    const fluentLines: string[] = [`            entity.ToTable("${tableName}");`];
    if (pkCols.length === 1) {
      fluentLines.push(`            entity.HasKey(e => e.${toPascalName(pkCols[0].name)});`);
    } else if (pkCols.length > 1) {
      fluentLines.push(`            entity.HasKey(e => new { ${pkCols.map(c => `e.${toPascalName(c.name)}`).join(', ')} });`);
    }
    for (const col of columns) {
      const propName = toPascalName(col.name);
      const lenMatch = /\((\d+)\)/.exec(col.sqlType);
      const chain: string[] = [`            entity.Property(e => e.${propName})`];
      if (col.name !== propName) chain.push(`.HasColumnName("${col.name}")`);
      if (!col.nullable) chain.push('.IsRequired()');
      if (lenMatch && /CHAR|TEXT|CLOB/i.test(col.sqlType)) chain.push(`.HasMaxLength(${lenMatch[1]})`);
      if (chain.length > 1) fluentLines.push(chain.join('') + ';');
    }

    const dbContext = [
      '',
      `public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)`,
      '{',
      `    public DbSet<${className}> ${dbSetName} => Set<${className}>();`,
      '',
      '    protected override void OnModelCreating(ModelBuilder modelBuilder)',
      '    {',
      `        modelBuilder.Entity<${className}>(entity =>`,
      '        {',
      ...fluentLines,
      '        });',
      '    }',
      '}',
    ].join('\n');
    return `${usings}${nsPrefix}${cls}${dbContext}`;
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
