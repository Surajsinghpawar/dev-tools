import { formatSql } from '../sql-formatter.util';
import { SQL_DIALECT_MAP, SqlDialect } from '../sql-dialect.registry';

export type DialectTarget = SqlDialect;

export interface DialectConversionResult {
  sql: string;
  notes: string[];
  warnings: string[];
}

/** Transforms SQL segments outside string literals and comments to avoid corrupting text values. */
function mapOutsideStringsAndComments(sql: string, fn: (codeSegment: string) => string): string {
  const tokenRe = /--[^\r\n]*|\/\*[\s\S]*?\*\/|[NnEe]?'(?:''|\\.|[^'\\])*'/g;
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(sql)) !== null) {
    if (m.index > last) out += fn(sql.slice(last, m.index));
    out += m[0];
    last = tokenRe.lastIndex;
  }
  if (last < sql.length) out += fn(sql.slice(last));
  return out;
}

function convertIdentifiers(seg: string, to: SqlDialect, notes: Set<string>): string {
  const style = SQL_DIALECT_MAP[to]?.quoteStyle ?? 'double';
  if (style === 'brackets') {
    return seg
      .replace(/`([^`]+)`/g, (_, id) => { notes.add('Backtick identifiers → [brackets]'); return `[${id}]`; })
      .replace(/"([^"]+)"/g, (_, id) => { notes.add('Quoted identifiers → [brackets]'); return `[${id}]`; });
  }
  if (style === 'backtick') {
    return seg
      .replace(/\[([^\]]+)\]/g, (_, id) => { notes.add('Bracket identifiers → `backticks`'); return `\`${id}\``; })
      .replace(/"([^"]+)"/g, (_, id) => { notes.add('Quoted identifiers → `backticks`'); return `\`${id}\``; });
  }
  return seg
    .replace(/\[([^\]]+)\]/g, (_, id) => { notes.add('Bracket identifiers → "double quotes"'); return `"${id}"`; })
    .replace(/`([^`]+)`/g, (_, id) => { notes.add('Backtick identifiers → "double quotes"'); return `"${id}"`; });
}

function detectUnconvertibleWarnings(sqlOutside: string, from: SqlDialect, to: SqlDialect, warnings: Set<string>): void {
  if (/\(\s*\+\s*\)/.test(sqlOutside) && to !== 'oracle') {
    warnings.add('Oracle legacy outer join "(+)" cannot be rewritten reliably; convert manually to explicit LEFT / RIGHT JOIN.');
  }
  if (/\bCONNECT\s+BY\b|\bSTART\s+WITH\b/i.test(sqlOutside) && to !== 'oracle') {
    warnings.add('Hierarchical CONNECT BY / START WITH clause requires manual conversion to a WITH RECURSIVE CTE.');
  }
  if (/\b(?:CROSS|OUTER)\s+APPLY\b/i.test(sqlOutside) && to !== 'tsql') {
    if (to === 'sqlite' || to === 'mysql' || to === 'mariadb' || to === 'bigquery') {
      warnings.add(`${SQL_DIALECT_MAP[to].label} does not support APPLY; rewrite manually with JOIN / subquery / UNNEST.`);
    }
  }
  if (from === 'tsql' && /(?:^|\s)#{1,2}[A-Za-z_]\w*/.test(sqlOutside) && to !== 'tsql') {
    warnings.add('T-SQL #temp / ##global temp table references detected; target dialect requires CREATE TEMPORARY TABLE or a CTE.');
  }
  if (/\bPIVOT\b|\bUNPIVOT\b/i.test(sqlOutside)) {
    warnings.add('PIVOT / UNPIVOT syntax varies significantly by database; review conditional aggregation behavior manually.');
  }
  if (/\bMERGE\s+INTO\b/i.test(sqlOutside) && (to === 'sqlite' || to === 'mysql' || to === 'mariadb')) {
    warnings.add(`${SQL_DIALECT_MAP[to].label} does not support MERGE INTO; use ON CONFLICT / ON DUPLICATE KEY UPDATE instead.`);
  }
  if (/\bROWNUM\b/i.test(sqlOutside) && to !== 'oracle') {
    warnings.add('Oracle ROWNUM filtering detected; verify sort order and rewrite using TOP / LIMIT / ROW_NUMBER().');
  }
  if (/\bTOP\s+\(?\s*\d+\s*\)?\s+WITH\s+TIES\b/i.test(sqlOutside) && to !== 'tsql') {
    warnings.add('TOP ... WITH TIES semantics differ from LIMIT; rewrite with DENSE_RANK() / RANK() window filters to preserve ties.');
  }
  if (/\b(?:LISTAGG|STRING_AGG|GROUP_CONCAT)\s*\(/i.test(sqlOutside)) {
    warnings.add('String aggregation syntax differs (STRING_AGG vs GROUP_CONCAT vs LISTAGG WITH GROUP) — verify delimiter & ORDER BY.');
  }
  if (to === 'bigquery' && /\b(?:IDENTITY|AUTO_?INCREMENT|AUTOINCREMENT|SERIAL|BIGSERIAL)\b/i.test(sqlOutside)) {
    warnings.add('BigQuery does not support auto-increment IDENTITY columns; consider GENERATE_UUID() surrogate keys.');
  }
}

function normalizeIntermediate(seg: string, from: SqlDialect, notes: Set<string>): string {
  let s = seg;
  if (from === 'postgres') {
    s = s.replace(/([A-Za-z0-9_."'\)\]]+)::([A-Za-z_][A-Za-z0-9_]*(?:\([^)]*\))?)/g, (_, expr, typ) => {
      notes.add('PostgreSQL ::cast → CAST(... AS ...)');
      return `CAST(${expr} AS ${typ})`;
    });
    s = s.replace(/\bILIKE\b/gi, () => { notes.add('ILIKE → LIKE'); return 'LIKE'; });
  }
  if (from === 'tsql') {
    s = s.replace(/\s+WITH\s*\(\s*NOLOCK\s*\)/gi, () => {
      notes.add('Removed SQL Server WITH (NOLOCK) table hint');
      return '';
    });
  }
  return s;
}

function convertToTarget(seg: string, from: SqlDialect, to: SqlDialect, notes: Set<string>): string {
  let s = seg;

  if (to === 'tsql') {
    s = s.replace(/\bUUID\b|\bRAW\s*\(\s*16\s*\)|\bCHAR\s*\(\s*36\s*\)/gi, () => { notes.add('UUID → UNIQUEIDENTIFIER'); return 'UNIQUEIDENTIFIER'; });
    s = s.replace(/\bBOOLEAN\b|\bBOOL\b|\bTINYINT\s*\(\s*1\s*\)|\bNUMBER\s*\(\s*1\s*\)/gi, () => { notes.add('BOOLEAN → BIT'); return 'BIT'; });
    s = s.replace(/\bTIMESTAMPTZ\b|\bTIMESTAMP_TZ\b|\bTIMESTAMP\s+WITH\s+TIME\s+ZONE\b/gi, () => { notes.add('TIMESTAMPTZ → DATETIMEOFFSET'); return 'DATETIMEOFFSET'; });
    s = s.replace(/\bTIMESTAMP_NTZ\b|\bTIMESTAMP\b/gi, () => { notes.add('TIMESTAMP → DATETIME2'); return 'DATETIME2'; });
    s = s.replace(/\b(?:BIGSERIAL|NUMBER\s*\(\s*19\s*\)\s+GENERATED[\s\S]*?IDENTITY)\b/gi, () => { notes.add('BIGSERIAL/IDENTITY → BIGINT IDENTITY(1,1)'); return 'BIGINT IDENTITY(1,1)'; });
    s = s.replace(/\bSERIAL\b/gi, () => { notes.add('SERIAL → INT IDENTITY(1,1)'); return 'INT IDENTITY(1,1)'; });
    s = s.replace(/\b(?:INTEGER|INT|BIGINT|NUMBER\s*\(\s*\d+\s*\))\s+GENERATED\s+(?:ALWAYS|BY\s+DEFAULT(?:\s+ON\s+NULL)?)\s+AS\s+IDENTITY\b/gi, m => {
      notes.add('GENERATED AS IDENTITY → IDENTITY(1,1)');
      return `${/BIGINT|19/i.test(m) ? 'BIGINT' : 'INT'} IDENTITY(1,1)`;
    });
    s = s.replace(/\b(?:AUTO_?INCREMENT|AUTOINCREMENT)\b/gi, () => { notes.add('AUTO_INCREMENT → IDENTITY(1,1)'); return 'IDENTITY(1,1)'; });
    s = s.replace(/\b(?:N?CLOB|LONGTEXT|TEXT|VARIANT)\b/gi, () => { notes.add('TEXT/CLOB → NVARCHAR(MAX)'); return 'NVARCHAR(MAX)'; });
    s = s.replace(/\b(?:NVARCHAR2|VARCHAR2|VARCHAR)\s*\(/gi, () => { notes.add('VARCHAR/VARCHAR2 → NVARCHAR('); return 'NVARCHAR('; });
    s = s.replace(/\bSTRING\b/gi, () => { notes.add('STRING → NVARCHAR(MAX)'); return 'NVARCHAR(MAX)'; });
    s = s.replace(/\bNUMBER\s*\(\s*19\s*\)/gi, () => 'BIGINT');
    s = s.replace(/\bNUMBER\s*\(\s*10\s*\)|\bINT64\b/gi, m => /64/i.test(m) ? 'BIGINT' : 'INT');
    s = s.replace(/\bNUMBER\s*\(/gi, () => { notes.add('NUMBER → DECIMAL'); return 'DECIMAL('; });
    s = s.replace(/\b(?:IFNULL|NVL|COALESCE)\s*\(/gi, () => { notes.add('COALESCE/IFNULL/NVL → ISNULL'); return 'ISNULL('; });
    s = s.replace(/\b(?:NOW|CURRENT_TIMESTAMP|SYSTIMESTAMP)\s*\(\s*\)|\b(?:SYSTIMESTAMP|SYSDATE)\b/gi, () => { notes.add('Timestamp func → GETUTCDATE()'); return 'GETUTCDATE()'; });
    s = s.replace(/\b(?:gen_random_uuid|UUID|SYS_GUID|GENERATE_UUID|UUID_STRING)\s*\(\s*\)/gi, () => { notes.add('UUID generator → NEWID()'); return 'NEWID()'; });
    s = s.replace(/\b(?:CHAR_LENGTH|LENGTH)\s*\(/gi, () => { notes.add('LENGTH() → LEN()'); return 'LEN('; });
    return s;
  }

  if (to === 'postgres') {
    s = s.replace(/\bUNIQUEIDENTIFIER\b|\bRAW\s*\(\s*16\s*\)|\bCHAR\s*\(\s*36\s*\)/gi, () => { notes.add('UUID type → UUID'); return 'UUID'; });
    s = s.replace(/\bBIT\b|\bBOOL\b|\bTINYINT\s*\(\s*1\s*\)|\bNUMBER\s*\(\s*1\s*\)/gi, () => { notes.add('BIT/TINYINT(1) → BOOLEAN'); return 'BOOLEAN'; });
    s = s.replace(/\bDATETIMEOFFSET\b|\bTIMESTAMP_TZ\b|\bTIMESTAMP\s+WITH\s+TIME\s+ZONE\b/gi, () => { notes.add('DATETIMEOFFSET → TIMESTAMPTZ'); return 'TIMESTAMPTZ'; });
    s = s.replace(/\bDATETIME2?(?:\s*\(\s*\d+\s*\))?|\bTIMESTAMP_NTZ\b/gi, () => { notes.add('DATETIME → TIMESTAMP'); return 'TIMESTAMP'; });
    s = s.replace(/\b(?:N?VARCHAR\s*\(\s*MAX\s*\)|N?CLOB|LONGTEXT|STRING)\b/gi, () => { notes.add('MAX/CLOB/STRING → TEXT'); return 'TEXT'; });
    s = s.replace(/\b(?:NVARCHAR2?|VARCHAR2)\s*\(/gi, () => { notes.add('NVARCHAR/VARCHAR2 → VARCHAR('); return 'VARCHAR('; });
    s = s.replace(/\b(?:INT|BIGINT)\s+IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\)/gi, m => {
      notes.add('IDENTITY(1,1) → GENERATED ALWAYS AS IDENTITY');
      return `${/^BIGINT/i.test(m) ? 'BIGINT' : 'INTEGER'} GENERATED ALWAYS AS IDENTITY`;
    });
    s = s.replace(/\b(?:AUTO_?INCREMENT|AUTOINCREMENT)\b/gi, () => { notes.add('AUTO_INCREMENT → GENERATED ALWAYS AS IDENTITY'); return 'GENERATED ALWAYS AS IDENTITY'; });
    s = s.replace(/\bNUMBER\s*\(\s*19\s*\)|\bINT64\b/gi, () => 'BIGINT');
    s = s.replace(/\bNUMBER\s*\(\s*\d+\s*\)/gi, () => 'INTEGER');
    s = s.replace(/\bNUMBER\s*\(/gi, () => 'NUMERIC(');
    s = s.replace(/\bVARIANT\b/gi, () => { notes.add('VARIANT → JSONB'); return 'JSONB'; });
    s = s.replace(/\b(?:ISNULL|IFNULL|NVL)\s*\(/gi, () => { notes.add('ISNULL/IFNULL/NVL → COALESCE'); return 'COALESCE('; });
    s = s.replace(/\b(?:GETUTCDATE|GETDATE|SYSDATETIMEOFFSET)\s*\(\s*\)|\b(?:SYSTIMESTAMP|SYSDATE)\b/gi, () => { notes.add('Clock func → NOW()'); return 'NOW()'; });
    s = s.replace(/\b(?:NEWID|UUID|SYS_GUID|GENERATE_UUID|UUID_STRING)\s*\(\s*\)/gi, () => { notes.add('UUID generator → gen_random_uuid()'); return 'gen_random_uuid()'; });
    s = s.replace(/\b(?:LEN|CHAR_LENGTH)\s*\(/gi, () => { notes.add('LEN() → LENGTH()'); return 'LENGTH('; });
    return s;
  }

  if (to === 'mysql' || to === 'mariadb') {
    const isMaria = to === 'mariadb';
    s = s.replace(/\bUNIQUEIDENTIFIER\b|\bRAW\s*\(\s*16\s*\)/gi, () => isMaria ? 'UUID' : 'CHAR(36)');
    if (!isMaria) s = s.replace(/\bUUID\b/gi, () => 'CHAR(36)');
    s = s.replace(/\bBIT\b|\bBOOL(?:EAN)?\b|\bNUMBER\s*\(\s*1\s*\)/gi, () => { notes.add('BOOL → ' + (isMaria ? 'BOOLEAN' : 'TINYINT(1)')); return isMaria ? 'BOOLEAN' : 'TINYINT(1)'; });
    s = s.replace(/\bDATETIMEOFFSET\b|\bTIMESTAMPTZ\b|\bTIMESTAMP_TZ\b|\bTIMESTAMP_NTZ\b|\bDATETIME2?(?:\s*\(\s*\d+\s*\))?/gi, () => { notes.add('Temporal → DATETIME'); return 'DATETIME'; });
    s = s.replace(/\bN?VARCHAR\s*\(\s*MAX\s*\)|\bN?CLOB\b|\bSTRING\b/gi, () => 'LONGTEXT');
    s = s.replace(/\b(?:NVARCHAR2?|VARCHAR2)\s*\(/gi, () => 'VARCHAR(');
    s = s.replace(/\b(?:INT|BIGINT|INTEGER)\s+IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\)/gi, m => {
      notes.add('IDENTITY → AUTO_INCREMENT');
      return `${/^BIGINT/i.test(m) ? 'BIGINT' : 'INT'} AUTO_INCREMENT`;
    });
    s = s.replace(/\bGENERATED\s+(?:ALWAYS|BY\s+DEFAULT(?:\s+ON\s+NULL)?)\s+AS\s+IDENTITY\b/gi, () => 'AUTO_INCREMENT');
    s = s.replace(/\bBIGSERIAL\b/gi, () => 'BIGINT AUTO_INCREMENT');
    s = s.replace(/\bSERIAL\b/gi, () => 'INT AUTO_INCREMENT');
    s = s.replace(/\bAUTOINCREMENT\b/gi, () => 'AUTO_INCREMENT');
    s = s.replace(/\bNUMBER\s*\(\s*19\s*\)|\bINT64\b/gi, () => 'BIGINT');
    s = s.replace(/\bNUMBER\s*\(\s*\d+\s*\)/gi, () => 'INT');
    s = s.replace(/\bNUMBER\s*\(/gi, () => 'DECIMAL(');
    s = s.replace(/\bJSONB\b|\bVARIANT\b/gi, () => isMaria ? 'LONGTEXT' : 'JSON');
    s = s.replace(/\b(?:ISNULL|NVL)\s*\(/gi, () => { notes.add('ISNULL/NVL → IFNULL'); return 'IFNULL('; });
    s = s.replace(/\b(?:GETUTCDATE|GETDATE|SYSDATETIMEOFFSET)\s*\(\s*\)|\b(?:SYSTIMESTAMP|SYSDATE)\b/gi, () => { notes.add('Timestamp func → NOW()'); return 'NOW()'; });
    s = s.replace(/\b(?:NEWID|gen_random_uuid|SYS_GUID|GENERATE_UUID|UUID_STRING)\s*\(\s*\)/gi, () => { notes.add('UUID generator → UUID()'); return 'UUID()'; });
    s = s.replace(/\b(?:LEN)\s*\(/gi, () => { notes.add('LEN() → CHAR_LENGTH()'); return 'CHAR_LENGTH('; });
    return s;
  }

  if (to === 'oracle') {
    s = s.replace(/\bUNIQUEIDENTIFIER\b|\bUUID\b|\bCHAR\s*\(\s*36\s*\)/gi, () => { notes.add('UUID/UNIQUEIDENTIFIER → RAW(16)'); return 'RAW(16)'; });
    s = s.replace(/\bN?VARCHAR\s*\(\s*MAX\s*\)|\bTEXT\b|\bLONGTEXT\b|\bSTRING\b/gi, () => { notes.add('TEXT/VARCHAR(MAX) → CLOB'); return 'CLOB'; });
    s = s.replace(/\bNVARCHAR\s*\(/gi, () => { notes.add('NVARCHAR → NVARCHAR2'); return 'NVARCHAR2('; });
    s = s.replace(/\bVARCHAR\s*\(/gi, () => { notes.add('VARCHAR → VARCHAR2'); return 'VARCHAR2('; });
    s = s.replace(/\bBIT\b|\bBOOLEAN\b|\bBOOL\b|\bTINYINT\s*\(\s*1\s*\)/gi, () => { notes.add('BOOL/BIT → NUMBER(1)'); return 'NUMBER(1)'; });
    s = s.replace(/\bBIGINT\s+IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\)|\bBIGSERIAL\b/gi, () => {
      notes.add('BIGSERIAL/BIGINT IDENTITY → NUMBER(19) GENERATED BY DEFAULT AS IDENTITY');
      return 'NUMBER(19) GENERATED BY DEFAULT AS IDENTITY';
    });
    s = s.replace(/\b(?:INT|INTEGER)\s+IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\)|\bSERIAL\b/gi, () => {
      notes.add('IDENTITY/SERIAL → NUMBER(10) GENERATED BY DEFAULT AS IDENTITY');
      return 'NUMBER(10) GENERATED BY DEFAULT AS IDENTITY';
    });
    s = s.replace(/\b(?:AUTO_?INCREMENT|AUTOINCREMENT)\b/gi, () => { notes.add('AUTO_INCREMENT → GENERATED BY DEFAULT AS IDENTITY'); return 'GENERATED BY DEFAULT AS IDENTITY'; });
    s = s.replace(/\b(?:BIGINT|INT64)\b/gi, () => { notes.add('BIGINT → NUMBER(19)'); return 'NUMBER(19)'; });
    s = s.replace(/\b(?:INT|INTEGER)\b/gi, () => { notes.add('INT → NUMBER(10)'); return 'NUMBER(10)'; });
    s = s.replace(/\b(?:DECIMAL|NUMERIC)\s*\(/gi, () => { notes.add('DECIMAL/NUMERIC → NUMBER'); return 'NUMBER('; });
    s = s.replace(/\bDATETIMEOFFSET\b|\bTIMESTAMPTZ\b|\bTIMESTAMP_TZ\b/gi, () => { notes.add('TIMESTAMPTZ → TIMESTAMP WITH TIME ZONE'); return 'TIMESTAMP WITH TIME ZONE'; });
    s = s.replace(/\bDATETIME2?(?:\s*\(\s*\d+\s*\))?|\bTIMESTAMP_NTZ\b/gi, () => { notes.add('DATETIME → TIMESTAMP'); return 'TIMESTAMP'; });
    s = s.replace(/\b(?:ISNULL|IFNULL)\s*\(/gi, () => { notes.add('ISNULL/IFNULL() → NVL()'); return 'NVL('; });
    s = s.replace(/\b(?:GETUTCDATE|GETDATE|SYSDATETIMEOFFSET|NOW|CURRENT_TIMESTAMP)\s*\(\s*\)/gi, () => { notes.add('Clock func → SYSTIMESTAMP'); return 'SYSTIMESTAMP'; });
    s = s.replace(/\b(?:NEWID|gen_random_uuid|UUID|GENERATE_UUID|UUID_STRING)\s*\(\s*\)/gi, () => { notes.add('UUID generator → SYS_GUID()'); return 'SYS_GUID()'; });
    return s;
  }

  if (to === 'sqlite') {
    s = s.replace(/\bUNIQUEIDENTIFIER\b|\bUUID\b|\bRAW\s*\(\s*16\s*\)/gi, () => { notes.add('UUID → TEXT'); return 'TEXT'; });
    s = s.replace(/\bN?VARCHAR(?:2)?\s*\([^)]*\)|\bLONGTEXT\b|\bCLOB\b|\bJSONB?\b|\bVARIANT\b|\bSTRING\b/gi, () => 'TEXT');
    s = s.replace(/\b(?:BIT|BOOLEAN|BOOL|TINYINT\s*\(\s*1\s*\)|NUMBER\s*\(\s*1\s*\)|BIGINT|BIGSERIAL|SERIAL|INT64)\b/gi, () => 'INTEGER');
    s = s.replace(/\b(?:INT|INTEGER)\s+IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\)/gi, () => 'INTEGER AUTOINCREMENT');
    s = s.replace(/\bGENERATED\s+(?:ALWAYS|BY\s+DEFAULT(?:\s+ON\s+NULL)?)\s+AS\s+IDENTITY\b|\bAUTO_?INCREMENT\b/gi, () => 'AUTOINCREMENT');
    s = s.replace(/\b(?:DECIMAL|NUMERIC|DOUBLE\s+PRECISION|FLOAT64)\b/gi, () => 'REAL');
    s = s.replace(/\b(?:DATETIMEOFFSET|TIMESTAMPTZ|DATETIME2?|TIMESTAMP(?:\s+WITH\s+TIME\s+ZONE)?)\b/gi, () => 'TEXT');
    s = s.replace(/\b(?:ISNULL|IFNULL|NVL)\s*\(/gi, () => { notes.add('Null check → COALESCE'); return 'COALESCE('; });
    s = s.replace(/\b(?:GETUTCDATE|GETDATE|SYSDATETIMEOFFSET|NOW)\s*\(\s*\)|\b(?:SYSTIMESTAMP|SYSDATE)\b/gi, () => { notes.add('Clock func → CURRENT_TIMESTAMP'); return 'CURRENT_TIMESTAMP'; });
    s = s.replace(/\b(?:NEWID|gen_random_uuid|UUID|SYS_GUID|GENERATE_UUID|UUID_STRING)\s*\(\s*\)/gi, () => { notes.add('UUID → SQLite randomblob hex'); return 'lower(hex(randomblob(16)))'; });
    return s;
  }

  if (to === 'snowflake') {
    s = s.replace(/\bUNIQUEIDENTIFIER\b|\bUUID\b|\bRAW\s*\(\s*16\s*\)/gi, () => 'VARCHAR(36)');
    s = s.replace(/\bN?VARCHAR\s*\(\s*MAX\s*\)|\bTEXT\b|\bN?CLOB\b|\bLONGTEXT\b|\bSTRING\b/gi, () => 'VARCHAR');
    s = s.replace(/\bNVARCHAR2?\s*\(|\bVARCHAR2\s*\(/gi, () => 'VARCHAR(');
    s = s.replace(/\bBIT\b|\bTINYINT\s*\(\s*1\s*\)|\bNUMBER\s*\(\s*1\s*\)|\bBOOL\b/gi, () => 'BOOLEAN');
    s = s.replace(/\bDATETIMEOFFSET\b|\bTIMESTAMPTZ\b|\bTIMESTAMP\s+WITH\s+TIME\s+ZONE\b/gi, () => 'TIMESTAMP_TZ');
    s = s.replace(/\bDATETIME2?(?:\s*\(\s*\d+\s*\))?\b/gi, () => 'TIMESTAMP_NTZ');
    s = s.replace(/\b(?:INT|INTEGER)\s+IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\)|\b(?:SERIAL|BIGSERIAL|INT64)\b/gi, () => 'NUMBER(38,0) AUTOINCREMENT');
    s = s.replace(/\bJSONB?\b|\bSTRUCT\b/gi, () => 'VARIANT');
    s = s.replace(/\b(?:ISNULL|NVL|IFNULL)\s*\(/gi, () => 'COALESCE(');
    s = s.replace(/\b(?:NEWID|gen_random_uuid|UUID|SYS_GUID|GENERATE_UUID)\s*\(\s*\)/gi, () => 'UUID_STRING()');
    s = s.replace(/\b(?:GETUTCDATE|GETDATE|NOW)\s*\(\s*\)|\b(?:SYSTIMESTAMP|SYSDATE)\b/gi, () => 'CURRENT_TIMESTAMP()');
    return s;
  }

  if (to === 'bigquery') {
    s = s.replace(/\bUNIQUEIDENTIFIER\b|\bUUID\b|\bRAW\s*\(\s*16\s*\)|\bN?VARCHAR(?:2)?\s*\([^)]*\)|\bTEXT\b|\bN?CLOB\b|\bLONGTEXT\b/gi, () => 'STRING');
    s = s.replace(/\bBIT\b|\bBOOLEAN\b|\bTINYINT\s*\(\s*1\s*\)|\bNUMBER\s*\(\s*1\s*\)/gi, () => 'BOOL');
    s = s.replace(/\b(?:BIGSERIAL|SERIAL|INT|INTEGER|BIGINT|SMALLINT|TINYINT)\b/gi, () => 'INT64');
    s = s.replace(/\b(?:DOUBLE\s+PRECISION|DOUBLE|FLOAT)\b/gi, () => 'FLOAT64');
    s = s.replace(/\bDECIMAL\s*\(/gi, () => 'NUMERIC(');
    s = s.replace(/\bDATETIMEOFFSET\b|\bTIMESTAMPTZ\b|\bTIMESTAMP\s+WITH\s+TIME\s+ZONE\b|\bTIMESTAMP_TZ\b/gi, () => 'TIMESTAMP');
    s = s.replace(/\bJSONB?\b|\bVARIANT\b/gi, () => 'JSON');
    s = s.replace(/\b(?:ISNULL|NVL|IFNULL)\s*\(/gi, () => 'COALESCE(');
    s = s.replace(/\b(?:NEWID|gen_random_uuid|UUID|SYS_GUID|UUID_STRING)\s*\(\s*\)/gi, () => 'GENERATE_UUID()');
    s = s.replace(/\b(?:GETUTCDATE|GETDATE|NOW)\s*\(\s*\)|\b(?:SYSTIMESTAMP|SYSDATE)\b/gi, () => 'CURRENT_TIMESTAMP()');
    return s;
  }

  return s;
}

function convertTopLimit(sql: string, from: SqlDialect, to: SqlDialect, notes: Set<string>): string {
  const usesFetchFirst = (d: SqlDialect) => d === 'oracle';
  if (usesFetchFirst(to) && !usesFetchFirst(from)) {
    if (from === 'tsql') {
      return sql.replace(/\bSELECT\s+(DISTINCT\s+)?TOP\s+\(?\s*(\d+)\s*\)?\s+([\s\S]*?)(;|$)/gi, (full, dist, n, body, end) => {
        if (/\bFETCH\s+FIRST\b/i.test(body)) return full;
        notes.add(`SELECT TOP ${n} → FETCH FIRST ${n} ROWS ONLY`);
        return `SELECT ${dist ?? ''}${body.trimEnd()} FETCH FIRST ${n} ROWS ONLY${end}`;
      });
    }
    return sql.replace(/\bLIMIT\s+(\d+)\s*(;|$)/gi, (_, n, end) => {
      notes.add(`LIMIT ${n} → FETCH FIRST ${n} ROWS ONLY`);
      return `FETCH FIRST ${n} ROWS ONLY${end}`;
    });
  }
  if (usesFetchFirst(from) && !usesFetchFirst(to)) {
    return sql.replace(/\bSELECT\s+(DISTINCT\s+)?([\s\S]*?)\s+FETCH\s+(?:FIRST|NEXT)\s+(\d+)\s+ROWS?\s+ONLY\s*(;|$)/gi, (_, dist, body, n, end) => {
      if (to === 'tsql') {
        notes.add(`FETCH FIRST ${n} ROWS ONLY → SELECT TOP ${n}`);
        return `SELECT ${dist ?? ''}TOP ${n} ${body.trimEnd()}${end}`;
      }
      notes.add(`FETCH FIRST ${n} ROWS ONLY → LIMIT ${n}`);
      return `SELECT ${dist ?? ''}${body.trimEnd()} LIMIT ${n}${end}`;
    });
  }
  if (from === 'tsql' && to !== 'tsql') {
    return sql.replace(/\bSELECT\s+(DISTINCT\s+)?TOP\s+\(?\s*(\d+)\s*\)?\s+([\s\S]*?)(;|$)/gi, (full, dist, n, body, end) => {
      if (/\bLIMIT\s+\d+/i.test(body)) return full;
      notes.add(`SELECT TOP ${n} → LIMIT ${n}`);
      return `SELECT ${dist ?? ''}${body.trimEnd()} LIMIT ${n}${end}`;
    });
  }
  if (to === 'tsql' && from !== 'tsql') {
    return sql.replace(/\bSELECT\s+(DISTINCT\s+)?([\s\S]*?)\s+LIMIT\s+(\d+)\s*(;|$)/gi, (_, dist, body, n, end) => {
      notes.add(`LIMIT ${n} → SELECT TOP ${n}`);
      return `SELECT ${dist ?? ''}TOP ${n} ${body.trimEnd()}${end}`;
    });
  }
  return sql;
}

/** Translates SQL queries and DDL any-to-any across SQL Server, PostgreSQL, MySQL, MariaDB, Oracle, SQLite, Snowflake, and BigQuery. */
export function convertSqlDialect(
  sql: string,
  from: SqlDialect,
  to: SqlDialect,
  pretty = true
): DialectConversionResult {
  if (!sql.trim()) return { sql: '', notes: [], warnings: [] };
  if (from === to) {
    return {
      sql: pretty ? formatSql(sql, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true }) : sql,
      notes: ['Source and target dialects are identical.'],
      warnings: [],
    };
  }

  const notes = new Set<string>();
  const warnings = new Set<string>();

  let out = mapOutsideStringsAndComments(sql, seg => {
    detectUnconvertibleWarnings(seg, from, to, warnings);
    let next = convertIdentifiers(seg, to, notes);
    next = normalizeIntermediate(next, from, notes);
    next = convertToTarget(next, from, to, notes);
    return next;
  });

  const tokenRe = /--[^\r\n]*|\/\*[\s\S]*?\*\/|[NnEe]?'(?:''|\\.|[^'\\])*'/g;
  const savedLiterals: string[] = [];
  const masked = out.replace(tokenRe, match => {
    const idx = savedLiterals.push(match) - 1;
    return `\u0000__SQL_LIT_${idx}__\u0000`;
  });
  out = convertTopLimit(masked, from, to, notes).replace(
    /\u0000__SQL_LIT_(\d+)__\u0000/g,
    (_, idx) => savedLiterals[Number(idx)] ?? ''
  );

  return {
    sql: pretty ? formatSql(out, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true }) : out.trim(),
    notes: Array.from(notes),
    warnings: Array.from(warnings),
  };
}
