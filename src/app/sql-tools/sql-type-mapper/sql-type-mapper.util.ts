import { SQL_DIALECTS, SqlDialect } from '../sql-dialect.registry';

export interface SqlTypeRow {
  category: string;
  logicalName: string;
  csharp: string;
  csharpNullable: string;
  typescript: string;
  tsNullable: string;
  notes: string;
  dialects: Record<SqlDialect, string>;
}

export const SQL_TYPE_MATRIX: readonly SqlTypeRow[] = [
  {
    category: 'Numeric',
    logicalName: '32-bit Integer',
    csharp: 'int',
    csharpNullable: 'int?',
    typescript: 'number',
    tsNullable: 'number | null',
    notes: 'Oracle maps NUMBER(10); BigQuery uses INT64 (64-bit).',
    dialects: {
      tsql: 'INT', postgres: 'INTEGER', mysql: 'INT', mariadb: 'INT',
      oracle: 'NUMBER(10)', sqlite: 'INTEGER', snowflake: 'INTEGER', bigquery: 'INT64',
    },
  },
  {
    category: 'Numeric',
    logicalName: '64-bit Integer',
    csharp: 'long',
    csharpNullable: 'long?',
    typescript: 'number',
    tsNullable: 'number | null',
    notes: 'For JS > 2^53-1 IDs, serialize as string in APIs or TS bigint.',
    dialects: {
      tsql: 'BIGINT', postgres: 'BIGINT', mysql: 'BIGINT', mariadb: 'BIGINT',
      oracle: 'NUMBER(19)', sqlite: 'INTEGER', snowflake: 'NUMBER(38,0)', bigquery: 'INT64',
    },
  },
  {
    category: 'Numeric',
    logicalName: 'Exact Decimal (Money)',
    csharp: 'decimal',
    csharpNullable: 'decimal?',
    typescript: 'number',
    tsNullable: 'number | null',
    notes: 'Always prefer DECIMAL/NUMERIC over FLOAT for currency.',
    dialects: {
      tsql: 'DECIMAL(18, 2)', postgres: 'NUMERIC(18, 2)', mysql: 'DECIMAL(18, 2)', mariadb: 'DECIMAL(18, 2)',
      oracle: 'NUMBER(18, 2)', sqlite: 'NUMERIC', snowflake: 'NUMBER(18, 2)', bigquery: 'NUMERIC(18, 2)',
    },
  },
  {
    category: 'Numeric',
    logicalName: '64-bit Floating Point',
    csharp: 'double',
    csharpNullable: 'double?',
    typescript: 'number',
    tsNullable: 'number | null',
    notes: 'IEEE 754 binary float.',
    dialects: {
      tsql: 'FLOAT(53)', postgres: 'DOUBLE PRECISION', mysql: 'DOUBLE', mariadb: 'DOUBLE',
      oracle: 'BINARY_DOUBLE', sqlite: 'REAL', snowflake: 'FLOAT', bigquery: 'FLOAT64',
    },
  },
  {
    category: 'Boolean',
    logicalName: 'Boolean Flag',
    csharp: 'bool',
    csharpNullable: 'bool?',
    typescript: 'boolean',
    tsNullable: 'boolean | null',
    notes: 'Oracle commonly stores NUMBER(1) pre-23c; SQLite uses INTEGER 0/1.',
    dialects: {
      tsql: 'BIT', postgres: 'BOOLEAN', mysql: 'TINYINT(1)', mariadb: 'BOOLEAN',
      oracle: 'NUMBER(1)', sqlite: 'INTEGER', snowflake: 'BOOLEAN', bigquery: 'BOOL',
    },
  },
  {
    category: 'String',
    logicalName: 'Variable Text (Sized)',
    csharp: 'string',
    csharpNullable: 'string?',
    typescript: 'string',
    tsNullable: 'string | null',
    notes: 'Use NVARCHAR / NVARCHAR2 for full Unicode support.',
    dialects: {
      tsql: 'NVARCHAR(255)', postgres: 'VARCHAR(255)', mysql: 'VARCHAR(255)', mariadb: 'VARCHAR(255)',
      oracle: 'NVARCHAR2(255)', sqlite: 'TEXT', snowflake: 'VARCHAR(255)', bigquery: 'STRING',
    },
  },
  {
    category: 'String',
    logicalName: 'Unbounded Text / CLOB',
    csharp: 'string',
    csharpNullable: 'string?',
    typescript: 'string',
    tsNullable: 'string | null',
    notes: 'Large notes, markdown, payloads.',
    dialects: {
      tsql: 'NVARCHAR(MAX)', postgres: 'TEXT', mysql: 'LONGTEXT', mariadb: 'LONGTEXT',
      oracle: 'NCLOB', sqlite: 'TEXT', snowflake: 'VARCHAR', bigquery: 'STRING',
    },
  },
  {
    category: 'Identifier',
    logicalName: 'UUID / GUID',
    csharp: 'Guid',
    csharpNullable: 'Guid?',
    typescript: 'string',
    tsNullable: 'string | null',
    notes: 'Serialized as lowercase 36-char string in JSON & TypeScript.',
    dialects: {
      tsql: 'UNIQUEIDENTIFIER', postgres: 'UUID', mysql: 'CHAR(36)', mariadb: 'UUID',
      oracle: 'RAW(16)', sqlite: 'TEXT', snowflake: 'VARCHAR(36)', bigquery: 'STRING',
    },
  },
  {
    category: 'Date / Time',
    logicalName: 'Date Only',
    csharp: 'DateOnly',
    csharpNullable: 'DateOnly?',
    typescript: 'string',
    tsNullable: 'string | null',
    notes: 'ISO-8601 date string YYYY-MM-DD in JSON.',
    dialects: {
      tsql: 'DATE', postgres: 'DATE', mysql: 'DATE', mariadb: 'DATE',
      oracle: 'DATE', sqlite: 'TEXT', snowflake: 'DATE', bigquery: 'DATE',
    },
  },
  {
    category: 'Date / Time',
    logicalName: 'UTC Timestamp (Offset)',
    csharp: 'DateTimeOffset',
    csharpNullable: 'DateTimeOffset?',
    typescript: 'string',
    tsNullable: 'string | null',
    notes: 'Recommended for API timestamps across time zones.',
    dialects: {
      tsql: 'DATETIMEOFFSET', postgres: 'TIMESTAMPTZ', mysql: 'DATETIME(6)', mariadb: 'DATETIME(6)',
      oracle: 'TIMESTAMP WITH TIME ZONE', sqlite: 'TEXT', snowflake: 'TIMESTAMP_TZ', bigquery: 'TIMESTAMP',
    },
  },
  {
    category: 'Semi-Structured / Binary',
    logicalName: 'JSON Document',
    csharp: 'JsonDocument',
    csharpNullable: 'JsonDocument?',
    typescript: 'Record<string, unknown>',
    tsNullable: 'Record<string, unknown> | null',
    notes: 'Use System.Text.Json.Nodes.JsonNode / JsonDocument or mapped DTO.',
    dialects: {
      tsql: 'NVARCHAR(MAX)', postgres: 'JSONB', mysql: 'JSON', mariadb: 'LONGTEXT',
      oracle: 'CLOB', sqlite: 'TEXT', snowflake: 'VARIANT', bigquery: 'JSON',
    },
  },
  {
    category: 'Semi-Structured / Binary',
    logicalName: 'Binary Blob',
    csharp: 'byte[]',
    csharpNullable: 'byte[]?',
    typescript: 'Uint8Array | string',
    tsNullable: 'Uint8Array | string | null',
    notes: 'Serialized as Base64 string over JSON HTTP APIs.',
    dialects: {
      tsql: 'VARBINARY(MAX)', postgres: 'BYTEA', mysql: 'LONGBLOB', mariadb: 'LONGBLOB',
      oracle: 'BLOB', sqlite: 'BLOB', snowflake: 'BINARY', bigquery: 'BYTES',
    },
  },
];

export function filterSqlTypeMatrix(query: string): SqlTypeRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...SQL_TYPE_MATRIX];
  return SQL_TYPE_MATRIX.filter(row =>
    row.logicalName.toLowerCase().includes(q) ||
    row.category.toLowerCase().includes(q) ||
    row.csharp.toLowerCase().includes(q) ||
    row.typescript.toLowerCase().includes(q) ||
    Object.values(row.dialects).some(v => v.toLowerCase().includes(q))
  );
}

export function buildTypeComparisonSnippet(
  row: SqlTypeRow,
  dialect: SqlDialect,
  nullable: boolean,
  columnName = 'sample_col'
): string {
  const sqlType = row.dialects[dialect];
  const nullKw = nullable ? 'NULL' : 'NOT NULL';
  const dialectLabel = SQL_DIALECTS.find(d => d.id === dialect)?.label ?? dialect;
  const cs = nullable ? row.csharpNullable : row.csharp;
  const ts = nullable ? row.tsNullable : row.typescript;
  return [
    `-- ${dialectLabel} column definition`,
    `${columnName} ${sqlType} ${nullKw}`,
    '',
    '// C# DTO property',
    `public ${cs} SampleCol { get; set; }`,
    '',
    '// TypeScript property',
    `sampleCol${nullable ? '?' : ''}: ${ts};`,
  ].join('\n');
}
