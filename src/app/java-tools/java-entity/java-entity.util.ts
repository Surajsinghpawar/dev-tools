export type JavaInputMode = 'json' | 'ddl';
export type JavaModelStyle = 'record' | 'lombok' | 'jpa';

export interface JavaGenOptions {
  packageName: string;
  className: string;
  style: JavaModelStyle;
  includeJackson: boolean;
  includeValidation: boolean;
}

interface JavaField {
  originalName: string;
  fieldName: string;
  type: string;
  nullable: boolean;
  isPrimaryKey?: boolean;
  maxLength?: number;
  columnType?: string;
}

function toCamel(raw: string): string {
  const clean = raw
    .replace(/^[\["`]|[\]"`]$/g, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w, i) => (i === 0 ? w.charAt(0).toLowerCase() + w.slice(1) : w.charAt(0).toUpperCase() + w.slice(1)))
    .join('');
  return /^\d/.test(clean) ? `_${clean}` : (clean || 'field');
}

function toPascal(raw: string): string {
  const c = toCamel(raw).replace(/^_/, '');
  return c.charAt(0).toUpperCase() + c.slice(1) || 'Entity';
}

function splitTopCommas(body: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inQ = false;
  let q = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inQ) {
      cur += ch;
      if (ch === q && body[i - 1] !== '\\') inQ = false;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      inQ = true;
      q = ch;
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

function inferJsonJavaType(
  key: string,
  val: unknown,
  nestedDefs: string[],
  imports: Set<string>,
  opts: JavaGenOptions
): string {
  if (val === null || val === undefined) return 'Object';
  if (typeof val === 'boolean') return 'Boolean';
  if (typeof val === 'number') {
    if (!Number.isInteger(val)) {
      if (/(price|amount|total|balance|salary|rate|tax|cost)/i.test(key)) {
        imports.add('import java.math.BigDecimal;');
        return 'BigDecimal';
      }
      return 'Double';
    }
    if (Math.abs(val) > 2_147_483_647 || /(?:^|_)id$/i.test(key)) return 'Long';
    return 'Integer';
  }
  if (typeof val === 'string') {
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val)) {
      imports.add('import java.util.UUID;');
      return 'UUID';
    }
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/.test(val)) {
      imports.add('import java.time.Instant;');
      return 'Instant';
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      imports.add('import java.time.LocalDate;');
      return 'LocalDate';
    }
    return 'String';
  }
  if (Array.isArray(val)) {
    imports.add('import java.util.List;');
    if (!val.length) return 'List<Object>';
    const singular = toPascal(key.replace(/s$/, '') || 'Item');
    const elemType = inferJsonJavaType(singular, val[0], nestedDefs, imports, opts);
    return `List<${elemType}>`;
  }
  if (typeof val === 'object') {
    const nestedName = toPascal(key);
    nestedDefs.push(buildJsonClass(val as Record<string, unknown>, nestedName, nestedDefs, imports, opts));
    return nestedName;
  }
  return 'Object';
}

function fieldAnnotations(field: JavaField, opts: JavaGenOptions, imports: Set<string>, isJpa: boolean): string[] {
  const anns: string[] = [];
  if (isJpa) {
    if (field.isPrimaryKey) {
      imports.add('import jakarta.persistence.Id;');
      imports.add('import jakarta.persistence.GeneratedValue;');
      imports.add('import jakarta.persistence.GenerationType;');
      anns.push('@Id');
      anns.push(
        field.type === 'UUID'
          ? '@GeneratedValue(strategy = GenerationType.UUID)'
          : '@GeneratedValue(strategy = GenerationType.IDENTITY)'
      );
    }
    const colParts: string[] = [];
    if (field.originalName !== field.fieldName) colParts.push(`name = "${field.originalName}"`);
    if (!field.nullable && !field.isPrimaryKey) colParts.push('nullable = false');
    if (field.maxLength) colParts.push(`length = ${field.maxLength}`);
    if (colParts.length) {
      imports.add('import jakarta.persistence.Column;');
      anns.push(`@Column(${colParts.join(', ')})`);
    }
  }
  if (opts.includeJackson && field.originalName !== field.fieldName) {
    imports.add('import com.fasterxml.jackson.annotation.JsonProperty;');
    anns.push(`@JsonProperty("${field.originalName}")`);
  }
  if (opts.includeValidation && !field.nullable && !field.isPrimaryKey) {
    if (field.type === 'String') {
      imports.add('import jakarta.validation.constraints.NotBlank;');
      anns.push('@NotBlank');
    } else {
      imports.add('import jakarta.validation.constraints.NotNull;');
      anns.push('@NotNull');
    }
    if (field.maxLength) {
      imports.add('import jakarta.validation.constraints.Size;');
      anns.push(`@Size(max = ${field.maxLength})`);
    }
  }
  return anns;
}

function buildClassFromFields(
  name: string,
  tableName: string | null,
  fields: JavaField[],
  imports: Set<string>,
  opts: JavaGenOptions,
  isRoot: boolean
): string {
  const isJpa = opts.style === 'jpa' && isRoot;
  const classAnns: string[] = [];

  if (opts.style === 'lombok') {
    imports.add('import lombok.AllArgsConstructor;');
    imports.add('import lombok.Builder;');
    imports.add('import lombok.Data;');
    imports.add('import lombok.NoArgsConstructor;');
    classAnns.push('@Data', '@Builder', '@NoArgsConstructor', '@AllArgsConstructor');
  } else if (isJpa) {
    imports.add('import jakarta.persistence.Entity;');
    imports.add('import jakarta.persistence.Table;');
    classAnns.push('@Entity', `@Table(name = "${tableName || name.toLowerCase()}")`);
  }

  if (opts.style === 'record' && !isJpa) {
    const params = fields.map(f => {
      const anns = fieldAnnotations(f, opts, imports, false).join(' ');
      return `        ${anns ? anns + ' ' : ''}${f.type} ${f.fieldName}`;
    });
    return `${classAnns.join('\n')}${classAnns.length ? '\n' : ''}public record ${name}(\n${params.join(',\n')}\n) {}`;
  }

  const lines = fields.map(f => {
    const anns = fieldAnnotations(f, opts, imports, isJpa);
    const annBlock = anns.map(a => `    ${a}`).join('\n');
    const decl = `    private ${f.type} ${f.fieldName};`;
    return annBlock ? `${annBlock}\n${decl}` : decl;
  });

  if (opts.style === 'jpa' && !classAnns.includes('@Data')) {
    const getters = fields.map(f => {
      const cap = f.fieldName.charAt(0).toUpperCase() + f.fieldName.slice(1);
      return `    public ${f.type} get${cap}() { return ${f.fieldName}; }\n    public void set${cap}(${f.type} ${f.fieldName}) { this.${f.fieldName} = ${f.fieldName}; }`;
    });
    return `${classAnns.join('\n')}\npublic class ${name} {\n${lines.join('\n\n')}\n\n${getters.join('\n\n')}\n}`;
  }

  return `${classAnns.join('\n')}\npublic class ${name} {\n${lines.join('\n\n')}\n}`;
}

function buildJsonClass(
  obj: Record<string, unknown>,
  name: string,
  nestedDefs: string[],
  imports: Set<string>,
  opts: JavaGenOptions,
  isRoot = false
): string {
  const fields: JavaField[] = Object.entries(obj).map(([k, v]) => ({
    originalName: k,
    fieldName: toCamel(k),
    type: inferJsonJavaType(k, v, nestedDefs, imports, opts),
    nullable: v === null,
    isPrimaryKey: isRoot && /^id$/i.test(k),
  }));
  return buildClassFromFields(name, null, fields, imports, opts, isRoot);
}

function mapSqlTypeToJava(sqlType: string, imports: Set<string>): { type: string; maxLength?: number } {
  const upper = sqlType.toUpperCase();
  const base = upper.replace(/\(.*\)/, '').trim();
  const lenMatch = /\((\d+)\)/.exec(upper);
  const maxLength = lenMatch ? Number(lenMatch[1]) : undefined;

  if (base === 'BIGINT' || base === 'BIGSERIAL' || base === 'INT8') return { type: 'Long' };
  if (base === 'INT' || base === 'INTEGER' || base === 'SERIAL' || base === 'SMALLINT' || base === 'TINYINT') return { type: 'Integer' };
  if (base === 'DECIMAL' || base === 'NUMERIC' || base === 'MONEY') {
    imports.add('import java.math.BigDecimal;');
    return { type: 'BigDecimal' };
  }
  if (base === 'FLOAT' || base === 'REAL' || base === 'DOUBLE') return { type: 'Double' };
  if (base === 'BIT' || base === 'BOOLEAN' || base === 'BOOL') return { type: 'Boolean' };
  if (base === 'UUID' || base === 'UNIQUEIDENTIFIER') {
    imports.add('import java.util.UUID;');
    return { type: 'UUID' };
  }
  if (base === 'DATE') {
    imports.add('import java.time.LocalDate;');
    return { type: 'LocalDate' };
  }
  if (base === 'TIMESTAMP' || base === 'TIMESTAMPTZ' || base === 'DATETIMEOFFSET') {
    imports.add('import java.time.Instant;');
    return { type: 'Instant' };
  }
  if (base === 'DATETIME' || base === 'DATETIME2') {
    imports.add('import java.time.LocalDateTime;');
    return { type: 'LocalDateTime' };
  }
  return { type: 'String', maxLength };
}

function parseDdlToJava(rawDdl: string, opts: JavaGenOptions): string {
  const tableMatch = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s(]+)\s*\(([\s\S]*)\)/i.exec(rawDdl);
  if (!tableMatch) {
    throw new Error('Could not find CREATE TABLE (...) statement.');
  }
  const rawTable = tableMatch[1].split('.').pop()!.replace(/^[\["`]|[\]"`]$/g, '');
  const className = opts.className.trim() || toPascal(rawTable);
  const body = tableMatch[2];
  const entries = splitTopCommas(body);
  const pkSet = new Set<string>();
  const fields: JavaField[] = [];
  const imports = new Set<string>();

  for (const entry of entries) {
    const pkMatch = /^(?:CONSTRAINT\s+\S+\s+)?PRIMARY\s+KEY\s*\(([^)]+)\)/i.exec(entry);
    if (pkMatch) {
      pkMatch[1].split(',').forEach(col => pkSet.add(col.replace(/^[\s\["`]|[\s\]"`]$/g, '').toLowerCase()));
      continue;
    }
    if (/^(?:CONSTRAINT|FOREIGN\s+KEY|UNIQUE|INDEX|KEY|CHECK)\b/i.test(entry)) continue;

    const colMatch = /^([`"\[]?[A-Za-z_][A-Za-z0-9_]*[`"\]]?)\s+([A-Za-z0-9_]+(?:\s*\([^)]*\))?)(.*)$/i.exec(entry);
    if (!colMatch) continue;
    const rawName = colMatch[1].replace(/^[\["`]|[\]"`]$/g, '');
    const rest = colMatch[3].toUpperCase();
    const mapped = mapSqlTypeToJava(colMatch[2], imports);
    const isPk = /\bPRIMARY\s+KEY\b/.test(rest) || pkSet.has(rawName.toLowerCase());
    if (isPk) pkSet.add(rawName.toLowerCase());

    fields.push({
      originalName: rawName,
      fieldName: toCamel(rawName),
      type: mapped.type,
      maxLength: mapped.maxLength,
      nullable: !isPk && !/\bNOT\s+NULL\b/.test(rest),
      isPrimaryKey: isPk,
    });
  }

  for (const f of fields) {
    if (pkSet.has(f.originalName.toLowerCase())) f.isPrimaryKey = true;
  }

  if (!fields.length) throw new Error('No table columns found inside CREATE TABLE (...).');

  const bodyCode = buildClassFromFields(className, rawTable, fields, imports, opts, true);
  const importBlock = imports.size ? Array.from(imports).sort().join('\n') + '\n\n' : '';
  return `package ${opts.packageName.trim() || 'com.example.entity'};\n\n${importBlock}${bodyCode}`;
}

export function generateJavaModels(raw: string, inputMode: JavaInputMode, opts: JavaGenOptions): string {
  if (!raw.trim()) return '';
  if (inputMode === 'ddl') {
    return parseDdlToJava(raw, opts);
  }
  const parsed = JSON.parse(raw);
  const sample = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!sample || typeof sample !== 'object' || Array.isArray(sample)) {
    throw new Error('JSON input must be an object or array of objects.');
  }
  const imports = new Set<string>();
  const nestedDefs: string[] = [];
  const rootName = opts.className.trim() || 'OrderDto';
  const mainClass = buildJsonClass(sample as Record<string, unknown>, rootName, nestedDefs, imports, opts, true);
  const importBlock = imports.size ? Array.from(imports).sort().join('\n') + '\n\n' : '';
  const nestedBlock = nestedDefs.length ? '\n\n' + nestedDefs.join('\n\n') : '';
  return `package ${opts.packageName.trim() || 'com.example.model'};\n\n${importBlock}${mainClass}${nestedBlock}`;
}
