import type { OutputCopyVariant } from '../shared/output-actions';
import { formatSqlExportString } from './sql-formatter.util';

export type SqlDialect =
  | 'tsql'
  | 'postgres'
  | 'mysql'
  | 'mariadb'
  | 'oracle'
  | 'sqlite'
  | 'snowflake'
  | 'bigquery';

export type SqlQuoteStyle = 'brackets' | 'double' | 'backtick';

export interface SqlDialectDataTypes {
  pkInt: string;
  int: string;
  bigint: string;
  decimal: string;
  string: string;
  maxString: string;
  boolean: string;
  datetime: string;
  datetimeTz: string;
  uuid: string;
  json: string;
  binary: string;
}

export interface SqlDialectMeta {
  id: SqlDialect;
  label: string;
  shortLabel: string;
  defaultSchema: string;
  quoteStyle: SqlQuoteStyle;
  quoteOpen: string;
  quoteClose: string;
  stringEscaping: string;
  supportsUnicodeNPrefix: boolean;
  paginationSyntax: string;
  autoIncrementSyntax: string;
  boolTrue: string;
  boolFalse: string;
  currentTimestamp: string;
  uuidGenerator: string;
  concatOperator: string;
  paramPrefix: string;
  supportsNamedParams: boolean;
  inListLiteralLimit: number | null;
  maxParametersLimit: number | null;
  dotnetProvider: string;
  identMaxLength: number;
  dataTypes: SqlDialectDataTypes;
}

export const SQL_DIALECTS: readonly SqlDialectMeta[] = [
  {
    id: 'tsql',
    label: 'SQL Server',
    shortLabel: 'T-SQL',
    defaultSchema: 'dbo',
    quoteStyle: 'brackets',
    quoteOpen: '[',
    quoteClose: ']',
    stringEscaping: "Single-quote doubling (''), N'...' for Unicode",
    supportsUnicodeNPrefix: true,
    paginationSyntax: 'TOP (N) / OFFSET n ROWS FETCH NEXT m ROWS ONLY',
    autoIncrementSyntax: 'IDENTITY(1,1)',
    boolTrue: '1',
    boolFalse: '0',
    currentTimestamp: 'SYSUTCDATETIME()',
    uuidGenerator: 'NEWID()',
    concatOperator: '+ / CONCAT()',
    paramPrefix: '@param',
    supportsNamedParams: true,
    inListLiteralLimit: null,
    maxParametersLimit: 2100,
    dotnetProvider: 'Microsoft.Data.SqlClient',
    identMaxLength: 128,
    dataTypes: {
      pkInt: 'INT IDENTITY(1,1)',
      int: 'INT',
      bigint: 'BIGINT',
      decimal: 'DECIMAL(18, 2)',
      string: 'NVARCHAR(100)',
      maxString: 'NVARCHAR(MAX)',
      boolean: 'BIT',
      datetime: 'DATETIME2',
      datetimeTz: 'DATETIMEOFFSET',
      uuid: 'UNIQUEIDENTIFIER',
      json: 'NVARCHAR(MAX)',
      binary: 'VARBINARY(MAX)',
    },
  },
  {
    id: 'postgres',
    label: 'PostgreSQL',
    shortLabel: 'PostgreSQL',
    defaultSchema: 'public',
    quoteStyle: 'double',
    quoteOpen: '"',
    quoteClose: '"',
    stringEscaping: "Standard single-quote doubling (''); E'...' for escapes",
    supportsUnicodeNPrefix: false,
    paginationSyntax: 'LIMIT n OFFSET m',
    autoIncrementSyntax: 'INTEGER GENERATED ALWAYS AS IDENTITY / SERIAL',
    boolTrue: 'TRUE',
    boolFalse: 'FALSE',
    currentTimestamp: 'CURRENT_TIMESTAMP',
    uuidGenerator: 'gen_random_uuid()',
    concatOperator: '||',
    paramPrefix: '$1',
    supportsNamedParams: false,
    inListLiteralLimit: null,
    maxParametersLimit: 65535,
    dotnetProvider: 'Npgsql',
    identMaxLength: 63,
    dataTypes: {
      pkInt: 'INTEGER GENERATED ALWAYS AS IDENTITY',
      int: 'INTEGER',
      bigint: 'BIGINT',
      decimal: 'NUMERIC(18, 2)',
      string: 'VARCHAR(100)',
      maxString: 'TEXT',
      boolean: 'BOOLEAN',
      datetime: 'TIMESTAMP',
      datetimeTz: 'TIMESTAMPTZ',
      uuid: 'UUID',
      json: 'JSONB',
      binary: 'BYTEA',
    },
  },
  {
    id: 'mysql',
    label: 'MySQL',
    shortLabel: 'MySQL',
    defaultSchema: '',
    quoteStyle: 'backtick',
    quoteOpen: '`',
    quoteClose: '`',
    stringEscaping: "Single-quote doubling ('') or backslash (\\')",
    supportsUnicodeNPrefix: false,
    paginationSyntax: 'LIMIT n OFFSET m',
    autoIncrementSyntax: 'AUTO_INCREMENT',
    boolTrue: 'TRUE',
    boolFalse: 'FALSE',
    currentTimestamp: 'CURRENT_TIMESTAMP',
    uuidGenerator: '(UUID())',
    concatOperator: 'CONCAT()',
    paramPrefix: '?',
    supportsNamedParams: false,
    inListLiteralLimit: null,
    maxParametersLimit: 65535,
    dotnetProvider: 'MySqlConnector',
    identMaxLength: 64,
    dataTypes: {
      pkInt: 'INT AUTO_INCREMENT',
      int: 'INT',
      bigint: 'BIGINT',
      decimal: 'DECIMAL(18, 2)',
      string: 'VARCHAR(100)',
      maxString: 'LONGTEXT',
      boolean: 'TINYINT(1)',
      datetime: 'DATETIME',
      datetimeTz: 'DATETIME',
      uuid: 'CHAR(36)',
      json: 'JSON',
      binary: 'LONGBLOB',
    },
  },
  {
    id: 'mariadb',
    label: 'MariaDB',
    shortLabel: 'MariaDB',
    defaultSchema: '',
    quoteStyle: 'backtick',
    quoteOpen: '`',
    quoteClose: '`',
    stringEscaping: "Single-quote doubling ('') or backslash (\\')",
    supportsUnicodeNPrefix: false,
    paginationSyntax: 'LIMIT n OFFSET m',
    autoIncrementSyntax: 'AUTO_INCREMENT / SEQUENCE',
    boolTrue: 'TRUE',
    boolFalse: 'FALSE',
    currentTimestamp: 'CURRENT_TIMESTAMP',
    uuidGenerator: 'UUID()',
    concatOperator: 'CONCAT()',
    paramPrefix: '?',
    supportsNamedParams: false,
    inListLiteralLimit: null,
    maxParametersLimit: 65535,
    dotnetProvider: 'MySqlConnector',
    identMaxLength: 64,
    dataTypes: {
      pkInt: 'INT AUTO_INCREMENT',
      int: 'INT',
      bigint: 'BIGINT',
      decimal: 'DECIMAL(18, 2)',
      string: 'VARCHAR(100)',
      maxString: 'LONGTEXT',
      boolean: 'BOOLEAN',
      datetime: 'DATETIME',
      datetimeTz: 'DATETIME',
      uuid: 'UUID',
      json: 'LONGTEXT',
      binary: 'LONGBLOB',
    },
  },
  {
    id: 'oracle',
    label: 'Oracle',
    shortLabel: 'Oracle',
    defaultSchema: '',
    quoteStyle: 'double',
    quoteOpen: '"',
    quoteClose: '"',
    stringEscaping: "Single-quote doubling ('') or q'[...]'",
    supportsUnicodeNPrefix: true,
    paginationSyntax: 'OFFSET n ROWS FETCH NEXT m ROWS ONLY (or ROWNUM)',
    autoIncrementSyntax: 'GENERATED BY DEFAULT AS IDENTITY / SEQUENCE',
    boolTrue: '1',
    boolFalse: '0',
    currentTimestamp: 'SYSTIMESTAMP',
    uuidGenerator: 'SYS_GUID()',
    concatOperator: '||',
    paramPrefix: ':param',
    supportsNamedParams: true,
    inListLiteralLimit: 1000,
    maxParametersLimit: 65535,
    dotnetProvider: 'Oracle.ManagedDataAccess.Core',
    identMaxLength: 128,
    dataTypes: {
      pkInt: 'NUMBER(10) GENERATED BY DEFAULT AS IDENTITY',
      int: 'NUMBER(10)',
      bigint: 'NUMBER(19)',
      decimal: 'NUMBER(18, 2)',
      string: 'NVARCHAR2(100)',
      maxString: 'CLOB',
      boolean: 'NUMBER(1)',
      datetime: 'TIMESTAMP',
      datetimeTz: 'TIMESTAMP WITH TIME ZONE',
      uuid: 'RAW(16)',
      json: 'CLOB',
      binary: 'BLOB',
    },
  },
  {
    id: 'sqlite',
    label: 'SQLite',
    shortLabel: 'SQLite',
    defaultSchema: '',
    quoteStyle: 'double',
    quoteOpen: '"',
    quoteClose: '"',
    stringEscaping: "Single-quote doubling ('')",
    supportsUnicodeNPrefix: false,
    paginationSyntax: 'LIMIT n OFFSET m',
    autoIncrementSyntax: 'INTEGER PRIMARY KEY AUTOINCREMENT',
    boolTrue: '1',
    boolFalse: '0',
    currentTimestamp: 'CURRENT_TIMESTAMP',
    uuidGenerator: 'lower(hex(randomblob(16)))',
    concatOperator: '||',
    paramPrefix: '@param / :param',
    supportsNamedParams: true,
    inListLiteralLimit: null,
    maxParametersLimit: 32766,
    dotnetProvider: 'Microsoft.Data.Sqlite',
    identMaxLength: 1024,
    dataTypes: {
      pkInt: 'INTEGER PRIMARY KEY AUTOINCREMENT',
      int: 'INTEGER',
      bigint: 'INTEGER',
      decimal: 'REAL',
      string: 'TEXT',
      maxString: 'TEXT',
      boolean: 'INTEGER',
      datetime: 'TEXT',
      datetimeTz: 'TEXT',
      uuid: 'TEXT',
      json: 'TEXT',
      binary: 'BLOB',
    },
  },
  {
    id: 'snowflake',
    label: 'Snowflake',
    shortLabel: 'Snowflake',
    defaultSchema: 'PUBLIC',
    quoteStyle: 'double',
    quoteOpen: '"',
    quoteClose: '"',
    stringEscaping: "Single-quote doubling ('') or $$...$$",
    supportsUnicodeNPrefix: false,
    paginationSyntax: 'LIMIT n OFFSET m',
    autoIncrementSyntax: 'AUTOINCREMENT / IDENTITY(1,1)',
    boolTrue: 'TRUE',
    boolFalse: 'FALSE',
    currentTimestamp: 'CURRENT_TIMESTAMP()',
    uuidGenerator: 'UUID_STRING()',
    concatOperator: '||',
    paramPrefix: '? / :param',
    supportsNamedParams: true,
    inListLiteralLimit: null,
    maxParametersLimit: null,
    dotnetProvider: 'Snowflake.Data',
    identMaxLength: 255,
    dataTypes: {
      pkInt: 'NUMBER(38,0) AUTOINCREMENT',
      int: 'NUMBER(38,0)',
      bigint: 'NUMBER(38,0)',
      decimal: 'NUMBER(18, 2)',
      string: 'VARCHAR(100)',
      maxString: 'VARCHAR',
      boolean: 'BOOLEAN',
      datetime: 'TIMESTAMP_NTZ',
      datetimeTz: 'TIMESTAMP_TZ',
      uuid: 'VARCHAR(36)',
      json: 'VARIANT',
      binary: 'BINARY',
    },
  },
  {
    id: 'bigquery',
    label: 'BigQuery',
    shortLabel: 'BigQuery',
    defaultSchema: 'dataset',
    quoteStyle: 'backtick',
    quoteOpen: '`',
    quoteClose: '`',
    stringEscaping: "Single-quote doubling ('') or triple-quoted",
    supportsUnicodeNPrefix: false,
    paginationSyntax: 'LIMIT n OFFSET m',
    autoIncrementSyntax: 'Not native (use GENERATE_UUID() surrogate keys)',
    boolTrue: 'TRUE',
    boolFalse: 'FALSE',
    currentTimestamp: 'CURRENT_TIMESTAMP()',
    uuidGenerator: 'GENERATE_UUID()',
    concatOperator: '|| / CONCAT()',
    paramPrefix: '@param',
    supportsNamedParams: true,
    inListLiteralLimit: null,
    maxParametersLimit: null,
    dotnetProvider: 'Google.Cloud.BigQuery.V2',
    identMaxLength: 300,
    dataTypes: {
      pkInt: 'INT64',
      int: 'INT64',
      bigint: 'INT64',
      decimal: 'NUMERIC(18, 2)',
      string: 'STRING',
      maxString: 'STRING',
      boolean: 'BOOL',
      datetime: 'DATETIME',
      datetimeTz: 'TIMESTAMP',
      uuid: 'STRING',
      json: 'JSON',
      binary: 'BYTES',
    },
  },
];

export const ALL_SQL_DIALECT_IDS: readonly SqlDialect[] = SQL_DIALECTS.map(d => d.id);

export const SQL_DIALECT_MAP: Record<SqlDialect, SqlDialectMeta> = SQL_DIALECTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SqlDialect, SqlDialectMeta>
);

export function normalizeSqlDialect(raw?: string | null): SqlDialect {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === 'sqlserver' || v === 'mssql' || v === 'tsql') return 'tsql';
  if (v === 'postgresql' || v === 'pg' || v === 'postgres') return 'postgres';
  if (v === 'mysql') return 'mysql';
  if (v === 'mariadb' || v === 'maria') return 'mariadb';
  if (v === 'oracle' || v === 'plsql') return 'oracle';
  if (v === 'sqlite') return 'sqlite';
  if (v === 'snowflake') return 'snowflake';
  if (v === 'bigquery' || v === 'bq') return 'bigquery';
  return 'tsql';
}

export function quoteIdentifierByDialect(ident: string, dialect: SqlDialect): string {
  const clean = ident.trim();
  const meta = SQL_DIALECT_MAP[dialect] ?? SQL_DIALECT_MAP.tsql;
  if (meta.quoteStyle === 'brackets') {
    return `[${clean.replace(/\]/g, ']]')}]`;
  }
  if (meta.quoteStyle === 'backtick') {
    return `\`${clean.replace(/`/g, '``')}\``;
  }
  return `"${clean.replace(/"/g, '""')}"`;
}

export function quoteSqlLiteralByDialect(val: string, dialect: SqlDialect, unicodePrefix = false): string {
  const meta = SQL_DIALECT_MAP[dialect] ?? SQL_DIALECT_MAP.tsql;
  const prefix = unicodePrefix && meta.supportsUnicodeNPrefix ? 'N' : '';
  return `${prefix}'${val.replace(/'/g, "''")}'`;
}

export function serializeLiteralByDialect(val: unknown, dialect: SqlDialect): string {
  if (val === null || val === undefined) return 'NULL';
  const meta = SQL_DIALECT_MAP[dialect] ?? SQL_DIALECT_MAP.tsql;
  if (typeof val === 'boolean') {
    return val ? meta.boolTrue : meta.boolFalse;
  }
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : 'NULL';
  }
  if (typeof val === 'object') {
    return quoteSqlLiteralByDialect(JSON.stringify(val), dialect);
  }
  return quoteSqlLiteralByDialect(String(val), dialect);
}

/** Shared output copy variants for every SQL output panel: raw, C# verbatim, C# raw literal, and JS template literal. */
export function buildSqlOutputCopyVariants(
  getSql: () => string,
  extra: OutputCopyVariant[] = []
): OutputCopyVariant[] {
  return [
    ...extra,
    {
      id: 'csharp-verbatim',
      label: 'Copy as C# verbatim (@"...")',
      icon: 'code',
      getValue: () => formatSqlExportString(getSql(), 'csharp-verbatim'),
    },
    {
      id: 'csharp-raw',
      label: 'Copy as C# raw string ("""...""")',
      icon: 'data_object',
      getValue: () => formatSqlExportString(getSql(), 'csharp-raw'),
    },
    {
      id: 'js-template',
      label: 'Copy as JS template literal (`...`)',
      icon: 'javascript',
      getValue: () => formatSqlExportString(getSql(), 'js-template'),
    },
  ];
}
