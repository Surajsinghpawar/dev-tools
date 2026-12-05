import { formatSql } from '../sql-formatter.util';
import { SqlDialect } from '../sql-tools.util';

export interface DialectConversionResult {
  sql: string;
  notes: string[];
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
  if (to === 'tsql') {
    return seg
      .replace(/`([^`]+)`/g, (_, id) => { notes.add('Backtick identifiers → [brackets]'); return `[${id}]`; })
      .replace(/"([^"]+)"/g, (_, id) => { notes.add('Quoted identifiers → [brackets]'); return `[${id}]`; });
  }
  if (to === 'mysql') {
    return seg
      .replace(/\[([^\]]+)\]/g, (_, id) => { notes.add('Bracket identifiers → `backticks`'); return `\`${id}\``; })
      .replace(/"([^"]+)"/g, (_, id) => { notes.add('Quoted identifiers → `backticks`'); return `\`${id}\``; });
  }
  return seg
    .replace(/\[([^\]]+)\]/g, (_, id) => { notes.add('Bracket identifiers → "double quotes"'); return `"${id}"`; })
    .replace(/`([^`]+)`/g, (_, id) => { notes.add('Backtick identifiers → "double quotes"'); return `"${id}"`; });
}

function convertDataTypesAndFunctions(seg: string, from: SqlDialect, to: SqlDialect, notes: Set<string>): string {
  let s = seg;

  if (from === 'tsql' && to !== 'tsql') {
    s = s.replace(/\bUNIQUEIDENTIFIER\b/gi, () => {
      notes.add(to === 'postgres' ? 'UNIQUEIDENTIFIER → UUID' : to === 'mysql' ? 'UNIQUEIDENTIFIER → CHAR(36)' : 'UNIQUEIDENTIFIER → TEXT');
      return to === 'postgres' ? 'UUID' : to === 'mysql' ? 'CHAR(36)' : 'TEXT';
    });
    s = s.replace(/\bN?VARCHAR\s*\(\s*MAX\s*\)/gi, () => {
      notes.add('NVARCHAR/VARCHAR(MAX) → TEXT');
      return 'TEXT';
    });
    s = s.replace(/\bNVARCHAR\s*\(/gi, () => {
      notes.add('NVARCHAR → VARCHAR');
      return to === 'sqlite' ? 'TEXT(' : 'VARCHAR(';
    });
    s = s.replace(/\bBIT\b/gi, () => {
      notes.add(to === 'postgres' ? 'BIT → BOOLEAN' : to === 'mysql' ? 'BIT → TINYINT(1)' : 'BIT → INTEGER');
      return to === 'postgres' ? 'BOOLEAN' : to === 'mysql' ? 'TINYINT(1)' : 'INTEGER';
    });
    s = s.replace(/\bDATETIMEOFFSET\b/gi, () => {
      notes.add('DATETIMEOFFSET → ' + (to === 'postgres' ? 'TIMESTAMPTZ' : to === 'mysql' ? 'DATETIME' : 'TEXT'));
      return to === 'postgres' ? 'TIMESTAMPTZ' : to === 'mysql' ? 'DATETIME' : 'TEXT';
    });
    s = s.replace(/\bDATETIME2?(?:\s*\(\s*\d+\s*\))?/gi, () => {
      notes.add('DATETIME → ' + (to === 'postgres' ? 'TIMESTAMP' : to === 'mysql' ? 'DATETIME' : 'TEXT'));
      return to === 'postgres' ? 'TIMESTAMP' : to === 'mysql' ? 'DATETIME' : 'TEXT';
    });
    s = s.replace(/\b(?:INT|BIGINT)\s+IDENTITY\s*\(\s*\d+\s*,\s*\d+\s*\)/gi, (full) => {
      const isBig = /^BIGINT/i.test(full);
      if (to === 'postgres') {
        notes.add('IDENTITY(1,1) → GENERATED ALWAYS AS IDENTITY');
        return `${isBig ? 'BIGINT' : 'INTEGER'} GENERATED ALWAYS AS IDENTITY`;
      }
      if (to === 'mysql') {
        notes.add('IDENTITY(1,1) → AUTO_INCREMENT');
        return `${isBig ? 'BIGINT' : 'INT'} AUTO_INCREMENT`;
      }
      notes.add('IDENTITY(1,1) → AUTOINCREMENT');
      return 'INTEGER AUTOINCREMENT';
    });
    s = s.replace(/\bISNULL\s*\(/gi, () => {
      notes.add(to === 'mysql' ? 'ISNULL() → IFNULL()' : 'ISNULL() → COALESCE()');
      return to === 'mysql' ? 'IFNULL(' : 'COALESCE(';
    });
    s = s.replace(/\b(?:GETUTCDATE|GETDATE|SYSDATETIMEOFFSET)\s*\(\s*\)/gi, () => {
      notes.add('GETDATE()/GETUTCDATE() → ' + (to === 'sqlite' ? 'CURRENT_TIMESTAMP' : 'NOW()'));
      return to === 'sqlite' ? 'CURRENT_TIMESTAMP' : 'NOW()';
    });
    s = s.replace(/\bNEWID\s*\(\s*\)/gi, () => {
      notes.add('NEWID() → ' + (to === 'postgres' ? 'gen_random_uuid()' : to === 'mysql' ? 'UUID()' : 'lower(hex(randomblob(16)))'));
      return to === 'postgres' ? 'gen_random_uuid()' : to === 'mysql' ? 'UUID()' : 'lower(hex(randomblob(16)))';
    });
    s = s.replace(/\bLEN\s*\(/gi, () => {
      notes.add(to === 'mysql' ? 'LEN() → CHAR_LENGTH()' : 'LEN() → LENGTH()');
      return to === 'mysql' ? 'CHAR_LENGTH(' : 'LENGTH(';
    });
    s = s.replace(/\s+WITH\s*\(\s*NOLOCK\s*\)/gi, () => {
      notes.add('Removed SQL Server WITH (NOLOCK) table hint');
      return '';
    });
  } else if (to === 'tsql' && from !== 'tsql') {
    s = s.replace(/\bUUID\b|\bCHAR\s*\(\s*36\s*\)/gi, () => {
      notes.add('UUID/CHAR(36) → UNIQUEIDENTIFIER');
      return 'UNIQUEIDENTIFIER';
    });
    s = s.replace(/\bBOOLEAN\b|\bTINYINT\s*\(\s*1\s*\)/gi, () => {
      notes.add('BOOLEAN → BIT');
      return 'BIT';
    });
    s = s.replace(/\bTIMESTAMPTZ\b/gi, () => { notes.add('TIMESTAMPTZ → DATETIMEOFFSET'); return 'DATETIMEOFFSET'; });
    s = s.replace(/\bTIMESTAMP\b/gi, () => { notes.add('TIMESTAMP → DATETIME2'); return 'DATETIME2'; });
    s = s.replace(/\b(?:BIGSERIAL|SERIAL)\b/gi, (m) => {
      notes.add('SERIAL → INT IDENTITY(1,1)');
      return m.toUpperCase() === 'BIGSERIAL' ? 'BIGINT IDENTITY(1,1)' : 'INT IDENTITY(1,1)';
    });
    s = s.replace(/\b(?:INTEGER|INT|BIGINT)\s+GENERATED\s+(?:ALWAYS|BY\s+DEFAULT)\s+AS\s+IDENTITY/gi, (m) => {
      notes.add('GENERATED AS IDENTITY → IDENTITY(1,1)');
      return `${/^BIGINT/i.test(m) ? 'BIGINT' : 'INT'} IDENTITY(1,1)`;
    });
    s = s.replace(/\bAUTO_?INCREMENT\b/gi, () => { notes.add('AUTO_INCREMENT → IDENTITY(1,1)'); return 'IDENTITY(1,1)'; });
    s = s.replace(/\bTEXT\b/gi, () => { notes.add('TEXT → NVARCHAR(MAX)'); return 'NVARCHAR(MAX)'; });
    s = s.replace(/\bVARCHAR\s*\(/gi, () => { notes.add('VARCHAR → NVARCHAR'); return 'NVARCHAR('; });
    s = s.replace(/\b(?:IFNULL|COALESCE)\s*\(/gi, () => { notes.add('COALESCE/IFNULL → ISNULL'); return 'ISNULL('; });
    s = s.replace(/\bNOW\s*\(\s*\)/gi, () => { notes.add('NOW() → GETUTCDATE()'); return 'GETUTCDATE()'; });
    s = s.replace(/\b(?:gen_random_uuid|UUID)\s*\(\s*\)/gi, () => { notes.add('UUID generator → NEWID()'); return 'NEWID()'; });
    s = s.replace(/\b(?:CHAR_LENGTH|LENGTH)\s*\(/gi, () => { notes.add('LENGTH() → LEN()'); return 'LEN('; });
  } else if (from !== to) {
    // Postgres <-> MySQL <-> SQLite direct helpers
    if (to === 'postgres') {
      s = s.replace(/\bIFNULL\s*\(/gi, () => { notes.add('IFNULL() → COALESCE()'); return 'COALESCE('; });
      s = s.replace(/\bAUTO_?INCREMENT\b/gi, () => { notes.add('AUTO_INCREMENT → GENERATED ALWAYS AS IDENTITY'); return 'GENERATED ALWAYS AS IDENTITY'; });
      s = s.replace(/\bTINYINT\s*\(\s*1\s*\)/gi, () => { notes.add('TINYINT(1) → BOOLEAN'); return 'BOOLEAN'; });
    } else if (to === 'mysql') {
      s = s.replace(/\bBOOLEAN\b/gi, () => { notes.add('BOOLEAN → TINYINT(1)'); return 'TINYINT(1)'; });
      s = s.replace(/\bUUID\b/gi, () => { notes.add('UUID → CHAR(36)'); return 'CHAR(36)'; });
      s = s.replace(/\bSERIAL\b/gi, () => { notes.add('SERIAL → INT AUTO_INCREMENT'); return 'INT AUTO_INCREMENT'; });
    }
  }

  return s;
}

function convertTopLimit(sql: string, from: SqlDialect, to: SqlDialect, notes: Set<string>): string {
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

/** Translates SQL queries and DDL across SQL Server, PostgreSQL, MySQL, and SQLite. */
export function convertSqlDialect(
  sql: string,
  from: SqlDialect,
  to: SqlDialect,
  pretty = true
): DialectConversionResult {
  if (!sql.trim()) return { sql: '', notes: [] };
  if (from === to) {
    return {
      sql: pretty ? formatSql(sql, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true }) : sql,
      notes: ['Source and target dialects are identical.'],
    };
  }

  const notes = new Set<string>();
  let out = mapOutsideStringsAndComments(sql, seg => {
    let next = convertIdentifiers(seg, to, notes);
    next = convertDataTypesAndFunctions(next, from, to, notes);
    return next;
  });

  out = convertTopLimit(out, from, to, notes);

  return {
    sql: pretty ? formatSql(out, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true }) : out.trim(),
    notes: Array.from(notes),
  };
}
