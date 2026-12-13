import { DotnetApiStyle, generateDotnetEndpoints } from '../dotnet-tools/dotnet-endpoints/dotnet-endpoints.util';
import { generateDtoValidationCode, parseCSharpDtoForValidation } from '../dotnet-tools/dto-validator/dto-validator.util';
import { generateAngularForm } from '../dotnet-tools/ng-form/ng-form.util';
import { generateAngularServiceFromCSharp } from '../dotnet-tools/ng-service-gen/ng-service-gen.util';
import { tryFixRelaxedJson } from '../shared/text-metrics.util';
import { ddlToModel, parseCreateTableDdl } from '../sql-tools/sql-ddl-model/sql-ddl-model.util';
import { SqlDialect } from '../sql-tools/sql-dialect.registry';
import { generateStoredProcedureCrud } from '../sql-tools/sql-sp-crud/sql-sp-crud.util';
import { generateSqlFromRecords } from '../sql-tools/sql-tools.util';

export type SliceInputKind = 'auto' | 'ddl' | 'json' | 'csharp';
export type SliceLayer = 'sql' | 'dotnet' | 'angular' | 'tests';

export interface SliceFile {
  path: string;
  name: string;
  layer: SliceLayer;
  language: 'sql' | 'csharp' | 'typescript' | 'html' | 'json' | 'http';
  content: string;
}

export interface SliceOptions {
  inputKind?: SliceInputKind;
  entityName?: string;
  namespace?: string;
  dialect?: SqlDialect;
  apiStyle?: DotnetApiStyle;
  routePrefix?: string;
  useMaterialForm?: boolean;
  includeEfContext?: boolean;
}

export interface FullStackSliceResult {
  detectedKind: 'ddl' | 'json' | 'csharp';
  entityName: string;
  tableName: string;
  files: SliceFile[];
  totalLines: number;
  totalBytes: number;
}

function toPascal(raw: string, fallback = 'Item'): string {
  const cleaned = raw
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_\s-]+/g, ' ')
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  return cleaned || fallback;
}

function toKebab(raw: string): string {
  return toPascal(raw, 'item')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();
}

function toSnake(raw: string): string {
  return toPascal(raw, 'item')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase();
}

function mapCSharpTypeToSql(csType: string, dialect: SqlDialect): string {
  const base = csType.replace('?', '').trim().toLowerCase();
  if (base === 'int' || base === 'int32') return dialect === 'postgres' ? 'INT' : 'INT';
  if (base === 'long' || base === 'int64') return 'BIGINT';
  if (base === 'bool' || base === 'boolean') return dialect === 'tsql' ? 'BIT' : 'BOOLEAN';
  if (base === 'decimal' || base === 'double' || base === 'float') return 'DECIMAL(18, 2)';
  if (base === 'guid') return dialect === 'tsql' ? 'UNIQUEIDENTIFIER' : dialect === 'postgres' ? 'UUID' : 'CHAR(36)';
  if (base === 'datetime' || base === 'datetimeoffset') {
    return dialect === 'tsql' ? 'DATETIME2' : dialect === 'postgres' ? 'TIMESTAMPTZ' : 'DATETIME';
  }
  return dialect === 'tsql' ? 'NVARCHAR(150)' : 'VARCHAR(150)';
}

function csharpDtoToDdl(source: string, tableName: string, dialect: SqlDialect): string {
  const { props } = parseCSharpDtoForValidation(source);
  const cols = props.map((p, idx) => {
    const sqlType = mapCSharpTypeToSql(p.type, dialect);
    const nullClause = p.nullable ? 'NULL' : 'NOT NULL';
    const pkClause = idx === 0 && /^(?:id|[a-z]+id)$/i.test(p.name) ? ' PRIMARY KEY' : '';
    return `  ${p.name} ${sqlType} ${nullClause}${pkClause}`;
  });
  return `CREATE TABLE ${tableName} (\n${cols.join(',\n')}\n);`;
}

export function detectSliceInputKind(raw: string): 'ddl' | 'json' | 'csharp' {
  const t = raw.trim();
  if (/CREATE\s+TABLE\b/i.test(t)) return 'ddl';
  if (t.startsWith('{') || t.startsWith('[')) return 'json';
  if (/\b(?:class|record)\s+[A-Za-z_]\w*/.test(t)) return 'csharp';
  return 'json';
}

/**
 * Generates a cohesive multi-layer full-stack feature slice (SQL + .NET + Angular + .http/JSON tests)
 * from a single SQL CREATE TABLE DDL, JSON sample, or C# DTO.
 */
export function generateFullStackSlice(rawInput: string, opts: SliceOptions = {}): FullStackSliceResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Paste a SQL CREATE TABLE script, JSON payload, or C# DTO class first.');
  }

  const dialect: SqlDialect = opts.dialect ?? 'postgres';
  const apiStyle: DotnetApiStyle = opts.apiStyle ?? 'minimal';
  const namespace = opts.namespace?.trim() || 'MyApp.Features';
  const useMaterialForm = opts.useMaterialForm ?? true;
  const includeEfContext = opts.includeEfContext ?? true;

  const detectedKind: 'ddl' | 'json' | 'csharp' =
    opts.inputKind && opts.inputKind !== 'auto' ? opts.inputKind : detectSliceInputKind(trimmed);

  let ddlText = trimmed;
  let tableName = toSnake(opts.entityName || 'orders');

  if (detectedKind === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      const repaired = tryFixRelaxedJson(trimmed);
      if (!repaired) throw new Error('Could not parse input as valid JSON.');
      parsed = JSON.parse(repaired);
    }
    const rows: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r)))
      : parsed && typeof parsed === 'object'
        ? [parsed as Record<string, unknown>]
        : [];
    if (!rows.length) throw new Error('JSON input must be an object or array of objects.');
    ddlText = generateSqlFromRecords(rows, {
      tableName,
      dialect,
      mode: 'ddl',
      batchInsert: false,
      snakeCaseColumns: true,
    });
  } else if (detectedKind === 'csharp') {
    const parsedDto = parseCSharpDtoForValidation(trimmed);
    const derivedName = opts.entityName?.trim() || parsedDto.className.replace(/(?:Dto|Request|Model)$/i, '') || 'Item';
    tableName = toSnake(derivedName);
    ddlText = csharpDtoToDdl(trimmed, tableName, dialect);
  } else {
    const parsedDdl = parseCreateTableDdl(trimmed);
    tableName = opts.entityName?.trim() ? toSnake(opts.entityName) : parsedDdl.tableName;
  }

  const parsedDdl = parseCreateTableDdl(ddlText);
  const rawEntity = opts.entityName?.trim() || parsedDdl.tableName;
  const entity = toPascal(rawEntity, 'Entity').replace(/([^s])s$/i, '$1') || toPascal(rawEntity, 'Entity');
  const plural = entity.endsWith('s') ? entity : `${entity}s`;
  const kebab = toKebab(entity);
  const pluralKebab = toKebab(plural);
  const routePrefix = opts.routePrefix?.trim() || `/api/${pluralKebab}`;

  // 1. SQL Layer
  const crudSql = generateStoredProcedureCrud(ddlText, dialect);

  // 2. .NET Layer
  const csharpModelCode = ddlToModel(
    ddlText,
    includeEfContext ? 'efcore-dbcontext' : 'csharp',
    `${namespace}.${plural}`,
    { efAnnotations: true }
  );
  // Also build clean DTO without DbContext for Validator & Endpoint scaffolding
  const csharpDtoOnly = ddlToModel(ddlText, 'csharp', '', { efAnnotations: true });
  const validatorCode = generateDtoValidationCode(csharpDtoOnly, 'fluent-validation');
  const endpointCode = generateDotnetEndpoints(csharpDtoOnly, apiStyle, routePrefix);

  // Always derive a controller view for ng-service-gen so the Angular HttpClient service matches all CRUD routes
  const controllerSource =
    apiStyle === 'controller' ? endpointCode : generateDotnetEndpoints(csharpDtoOnly, 'controller', routePrefix);
  const ngServiceCode = generateAngularServiceFromCSharp(controllerSource);

  // 3. Angular Layer
  const tsInterfaceCode = ddlToModel(ddlText, 'typescript');
  const ngForm = generateAngularForm(csharpDtoOnly, {
    formName: `${entity.charAt(0).toLowerCase() + entity.slice(1)}Form`,
    useMaterial: useMaterialForm,
  });

  // 4. Test Fixtures & .http Requests
  const sampleJson = ddlToModel(ddlText, 'json');
  const httpSpec = [
    `@baseUrl = https://localhost:5001`,
    '',
    `### List ${plural}`,
    `GET {{baseUrl}}${routePrefix}`,
    'Accept: application/json',
    '',
    `### Get ${entity} by id`,
    `GET {{baseUrl}}${routePrefix}/1`,
    'Accept: application/json',
    '',
    `### Create ${entity}`,
    `POST {{baseUrl}}${routePrefix}`,
    'Content-Type: application/json',
    '',
    sampleJson,
    '',
    `### Update ${entity}`,
    `PUT {{baseUrl}}${routePrefix}/1`,
    'Content-Type: application/json',
    '',
    sampleJson,
    '',
    `### Delete ${entity}`,
    `DELETE {{baseUrl}}${routePrefix}/1`,
  ].join('\n');

  const ddlClassName = toPascal(parsedDdl.tableName, entity);

  const files: SliceFile[] = [
    {
      path: `${kebab}-slice/sql/01_${toSnake(parsedDdl.tableName)}.sql`,
      name: `01_${toSnake(parsedDdl.tableName)}.sql`,
      layer: 'sql',
      language: 'sql',
      content: ddlText,
    },
    {
      path: `${kebab}-slice/sql/02_${toSnake(parsedDdl.tableName)}_crud.sql`,
      name: `02_${toSnake(parsedDdl.tableName)}_crud.sql`,
      layer: 'sql',
      language: 'sql',
      content: crudSql,
    },
    {
      path: `${kebab}-slice/dotnet/Models/${ddlClassName}.cs`,
      name: `${ddlClassName}.cs`,
      layer: 'dotnet',
      language: 'csharp',
      content: csharpModelCode,
    },
    {
      path: `${kebab}-slice/dotnet/Validators/${ddlClassName}Validator.cs`,
      name: `${ddlClassName}Validator.cs`,
      layer: 'dotnet',
      language: 'csharp',
      content: `namespace ${namespace}.${plural};\n\n${validatorCode}`,
    },
    {
      path: `${kebab}-slice/dotnet/${apiStyle === 'controller' ? `Controllers/${plural}Controller.cs` : `Endpoints/${ddlClassName}Endpoints.cs`}`,
      name: apiStyle === 'controller' ? `${plural}Controller.cs` : `${ddlClassName}Endpoints.cs`,
      layer: 'dotnet',
      language: 'csharp',
      content: `namespace ${namespace}.${plural};\n\n${endpointCode}`,
    },
    {
      path: `${kebab}-slice/angular/models/${kebab}.model.ts`,
      name: `${kebab}.model.ts`,
      layer: 'angular',
      language: 'typescript',
      content: tsInterfaceCode,
    },
    {
      path: `${kebab}-slice/angular/services/${kebab}.service.ts`,
      name: `${kebab}.service.ts`,
      layer: 'angular',
      language: 'typescript',
      content: ngServiceCode,
    },
    {
      path: `${kebab}-slice/angular/forms/${kebab}-form.ts`,
      name: `${kebab}-form.ts`,
      layer: 'angular',
      language: 'typescript',
      content: `${ngForm.ts}\n\n${ngForm.matTable}`,
    },
    {
      path: `${kebab}-slice/angular/forms/${kebab}-form.html`,
      name: `${kebab}-form.html`,
      layer: 'angular',
      language: 'html',
      content: ngForm.html,
    },
    {
      path: `${kebab}-slice/tests/${kebab}.http`,
      name: `${kebab}.http`,
      layer: 'tests',
      language: 'http',
      content: httpSpec,
    },
    {
      path: `${kebab}-slice/tests/${kebab}.fixture.json`,
      name: `${kebab}.fixture.json`,
      layer: 'tests',
      language: 'json',
      content: sampleJson,
    },
  ];

  const totalLines = files.reduce((acc, f) => acc + f.content.split(/\r?\n/).length, 0);
  const totalBytes = files.reduce((acc, f) => acc + new TextEncoder().encode(f.content).length, 0);

  return {
    detectedKind,
    entityName: entity,
    tableName: parsedDdl.tableName,
    files,
    totalLines,
    totalBytes,
  };
}

// === Zero-dependency PKZIP Archive Builder (STORE method 0 + IEEE 802.3 CRC-32) ===

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Builds a standards-compliant PKZIP binary archive in memory from text files. */
export function buildZipArchive(files: ReadonlyArray<{ path: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.path.replace(/^\/+/, ''));
    const dataBytes = encoder.encode(file.content);
    const crc = computeCrc32(dataBytes);

    // Local File Header (30 bytes + filename)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lfh.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression: STORE (0)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field len
    lfh.set(nameBytes, 30);

    // Central Directory Header (46 bytes + filename)
    const cdh = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdh.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cdh.set(nameBytes, 46);

    localParts.push(lfh, dataBytes);
    centralParts.push(cdh);
    offset += lfh.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const part of localParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  out.set(eocd, cursor);
  return out;
}

export const SLICE_SAMPLES: Array<{ id: string; label: string; kind: SliceInputKind; payload: string }> = [
  {
    id: 'orders-ddl',
    label: 'SQL DDL (Orders)',
    kind: 'ddl',
    payload: `CREATE TABLE dbo.Orders (
  OrderId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  CustomerEmail NVARCHAR(120) NOT NULL,
  TotalAmount DECIMAL(18, 2) NOT NULL,
  Status NVARCHAR(32) NOT NULL,
  Notes NVARCHAR(500) NULL,
  IsExpedited BIT NOT NULL
);`,
  },
  {
    id: 'product-json',
    label: 'JSON Payload (Product)',
    kind: 'json',
    payload: `{
  "product_id": 1042,
  "sku": "SKU-9001",
  "title": "Mechanical Keyboard",
  "price": 149.99,
  "in_stock": true,
  "support_url": "https://shop.example.com/kb"
}`,
  },
  {
    id: 'customer-dto',
    label: 'C# DTO (Customer)',
    kind: 'csharp',
    payload: `public class CustomerDto
{
    public int Id { get; set; }
    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public bool IsActive { get; set; }
}`,
  },
];
