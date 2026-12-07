import { repairWrappedSql } from './sql-formatter.util';

export type SqlDialect = 'postgres' | 'mysql' | 'tsql' | 'sqlite';

export type InValueMode = 'auto' | 'string' | 'number';
export type InOutputMode = 'in' | 'not-in' | 'values';

export interface SqlInOptions {
  valueMode: InValueMode;
  outputMode: InOutputMode;
  multiline: boolean;
  deduplicate: boolean;
  unicodePrefix?: boolean;
  valuesAlias?: string;
  columnName?: string;
  chunkSize?: number;
}

export interface SqlInResult {
  sql: string;
  totalParsed: number;
  uniqueCount: number;
  duplicatesRemoved: number;
  chunkCount: number;
}

export function quoteSqlString(val: string, unicodePrefix = false): string {
  return `${unicodePrefix ? 'N' : ''}'${val.replace(/'/g, "''")}'`;
}

export function quoteSqlIdent(ident: string, dialect: SqlDialect): string {
  const clean = ident.trim();
  if (dialect === 'mysql') return `\`${clean.replace(/`/g, '``')}\``;
  if (dialect === 'tsql') return `[${clean.replace(/\]/g, ']]')}]`;
  return `"${clean.replace(/"/g, '""')}"`;
}

export function serializeSqlLiteral(val: unknown, dialect: SqlDialect): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') {
    return dialect === 'tsql' || dialect === 'sqlite' ? (val ? '1' : '0') : (val ? 'TRUE' : 'FALSE');
  }
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : 'NULL';
  }
  if (typeof val === 'object') {
    return quoteSqlString(JSON.stringify(val));
  }
  return quoteSqlString(String(val));
}

function parseRawInItems(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  // Support pasting JSON arrays directly like ["a", "b", "c"] or [1, 2, 3]
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) {
        return arr.map(v => v === null || v === undefined ? '' : String(v)).filter(Boolean);
      }
    } catch {
      // Fall back to line/delimiter splitting below
    }
  }

  return trimmed
    .split(/[\r\n,;\t]+/)
    .map(part => part.trim().replace(/^(['"`])(.*)\1$/, '$2').trim())
    .filter(Boolean);
}

/** Converts pasted lists / CSV / JSON arrays into SQL IN, NOT IN, or VALUES clauses. */
export function buildSqlInClause(raw: string, opts: SqlInOptions): SqlInResult {
  const parsed = parseRawInItems(raw);
  if (!parsed.length) {
    return { sql: '', totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 };
  }

  const finalItems = opts.deduplicate ? Array.from(new Set(parsed)) : parsed;
  const duplicatesRemoved = parsed.length - finalItems.length;

  const isNumericAll = opts.valueMode === 'number' ||
    (opts.valueMode === 'auto' && finalItems.every(v => /^-?(0|[1-9]\d*)(\.\d+)?$/.test(v)));

  const unicode = opts.unicodePrefix === true;
  const formatted = finalItems.map(item => {
    if (opts.valueMode === 'number') {
      const n = Number(item);
      if (!Number.isFinite(n)) {
        throw new Error(`"${item}" is not a valid number (switch Value Type to Text or Auto)`);
      }
      return String(n);
    }
    return isNumericAll ? item : quoteSqlString(item, unicode);
  });

  if (opts.outputMode === 'values') {
    const tuples = formatted.map(v => `(${v})`);
    const aliasRaw = opts.valuesAlias?.trim() ?? '';
    const colTrim = opts.columnName?.trim() ?? '';
    const aliasExpr = aliasRaw
      ? (aliasRaw.includes('(') || !colTrim ? aliasRaw : `${aliasRaw}(${colTrim})`)
      : '';
    const sql = aliasExpr
      ? (opts.multiline
          ? `(\n  VALUES\n    ${tuples.join(',\n    ')}\n) AS ${aliasExpr}`
          : `(VALUES ${tuples.join(', ')}) AS ${aliasExpr}`)
      : (opts.multiline ? `VALUES\n  ${tuples.join(',\n  ')}` : `VALUES ${tuples.join(', ')}`);
    return {
      sql,
      totalParsed: parsed.length,
      uniqueCount: finalItems.length,
      duplicatesRemoved,
      chunkCount: 1,
    };
  }

  const op = opts.outputMode === 'not-in' ? 'NOT IN' : 'IN';
  const col = opts.columnName?.trim();
  const chunkSize = opts.chunkSize && opts.chunkSize > 0 ? opts.chunkSize : 0;

  if (chunkSize > 0 && formatted.length > chunkSize) {
    const chunks: string[] = [];
    for (let i = 0; i < formatted.length; i += chunkSize) {
      const slice = formatted.slice(i, i + chunkSize);
      const body = opts.multiline ? `\n  ${slice.join(',\n  ')}\n` : slice.join(', ');
      const clause = `${col ? `${col} ` : ''}${op} (${body})`;
      chunks.push(clause);
    }
    const joiner = opts.outputMode === 'not-in' ? '\nAND ' : '\nOR ';
    return {
      sql: `(\n  ${chunks.join(joiner).replace(/\n/g, '\n  ')}\n)`,
      totalParsed: parsed.length,
      uniqueCount: finalItems.length,
      duplicatesRemoved,
      chunkCount: chunks.length,
    };
  }

  const inner = opts.multiline ? `\n  ${formatted.join(',\n  ')}\n` : formatted.join(', ');
  const sql = `${col ? `${col} ` : ''}${op} (${inner})`;
  return {
    sql,
    totalParsed: parsed.length,
    uniqueCount: finalItems.length,
    duplicatesRemoved,
    chunkCount: 1,
  };
}

export type JsonToSqlMode = 'insert' | 'ddl' | 'both' | 'update' | 'upsert' | 'delete';

export interface JsonToSqlOptions {
  dialect: SqlDialect;
  tableName: string;
  mode: JsonToSqlMode;
  batchInsert: boolean;
  whereKey?: string;
  ifNotExists?: boolean;
  snakeCaseColumns?: boolean;
}

function toSnakeCaseCol(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase();
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/;

function inferSqlColumnType(values: unknown[], dialect: SqlDialect): string {
  const nonNull = values.filter(v => v !== null && v !== undefined);
  if (!nonNull.length) return 'TEXT';

  if (nonNull.every(v => typeof v === 'boolean')) {
    if (dialect === 'tsql') return 'BIT';
    if (dialect === 'mysql') return 'TINYINT(1)';
    if (dialect === 'sqlite') return 'INTEGER';
    return 'BOOLEAN';
  }
  if (nonNull.every(v => typeof v === 'number' && Number.isFinite(v))) {
    const allInts = nonNull.every(v => Number.isInteger(v));
    if (allInts) {
      const fitsInt32 = nonNull.every(v => (v as number) >= -2147483648 && (v as number) <= 2147483647);
      if (dialect === 'sqlite') return 'INTEGER';
      return fitsInt32 ? 'INT' : 'BIGINT';
    }
    return dialect === 'postgres' ? 'DOUBLE PRECISION' : dialect === 'sqlite' ? 'REAL' : 'DECIMAL(18, 4)';
  }
  if (nonNull.some(v => typeof v === 'object')) {
    if (dialect === 'postgres') return 'JSONB';
    if (dialect === 'mysql') return 'JSON';
    if (dialect === 'tsql') return 'NVARCHAR(MAX)';
    return 'TEXT';
  }
  if (nonNull.every(v => typeof v === 'string')) {
    const strs = nonNull as string[];
    if (strs.every(s => UUID_RE.test(s))) {
      if (dialect === 'postgres') return 'UUID';
      if (dialect === 'tsql') return 'UNIQUEIDENTIFIER';
      return 'CHAR(36)';
    }
    if (strs.every(s => ISO_DATE_RE.test(s))) {
      if (dialect === 'postgres') return 'TIMESTAMPTZ';
      if (dialect === 'tsql') return 'DATETIME2';
      if (dialect === 'mysql') return 'DATETIME';
      return 'TEXT';
    }
    const maxLen = Math.max(...strs.map(s => s.length));
    if (maxLen > 255) return dialect === 'tsql' ? 'NVARCHAR(MAX)' : 'TEXT';
    const cap = maxLen <= 50 ? 100 : 255;
    return dialect === 'tsql' ? `NVARCHAR(${cap})` : dialect === 'sqlite' ? 'TEXT' : `VARCHAR(${cap})`;
  }
  return 'TEXT';
}

/** Converts JSON object(s) into CREATE TABLE DDL, INSERT statements, or UPDATE statements. */
export function generateSqlFromJson(rawJson: string, opts: JsonToSqlOptions): string {
  const parsed = JSON.parse(rawJson);
  const rowsRaw = Array.isArray(parsed) ? parsed : [parsed];
  const rows = rowsRaw.filter((r): r is Record<string, unknown> => r !== null && typeof r === 'object' && !Array.isArray(r));
  if (!rows.length) {
    throw new Error('JSON must be an object or non-empty array of objects');
  }

  const colSet = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) colSet.add(key);
  }
  const cols = Array.from(colSet);
  if (!cols.length) {
    throw new Error('Objects have no columns to generate SQL from');
  }

  const rawTable = opts.tableName.trim() || 'my_table';
  const table = quoteSqlIdent(rawTable, opts.dialect);
  const sqlColNames = cols.map(c => (opts.snakeCaseColumns ? toSnakeCaseCol(c) : c));
  const quotedCols = sqlColNames.map(c => quoteSqlIdent(c, opts.dialect));
  const sections: string[] = [];

  if (opts.mode === 'ddl' || opts.mode === 'both') {
    const colDefs = cols.map((col, idx) => {
      const values = rows.map(r => r[col]);
      const nullable = values.some(v => v === null || v === undefined);
      const sqlType = inferSqlColumnType(values, opts.dialect);
      return `  ${quotedCols[idx]} ${sqlType}${nullable ? '' : ' NOT NULL'}`;
    });
    if (opts.ifNotExists) {
      if (opts.dialect === 'tsql') {
        const escapedName = rawTable.replace(/'/g, "''");
        sections.push(`IF OBJECT_ID(N'${escapedName}', N'U') IS NULL\nCREATE TABLE ${table} (\n${colDefs.join(',\n')}\n);`);
      } else {
        sections.push(`CREATE TABLE IF NOT EXISTS ${table} (\n${colDefs.join(',\n')}\n);`);
      }
    } else {
      sections.push(`CREATE TABLE ${table} (\n${colDefs.join(',\n')}\n);`);
    }
  }

  if (opts.mode === 'insert' || opts.mode === 'both') {
    if (opts.batchInsert) {
      const valueTuples = rows.map(row =>
        `  (${cols.map(c => serializeSqlLiteral(row[c], opts.dialect)).join(', ')})`
      );
      sections.push(`INSERT INTO ${table} (${quotedCols.join(', ')})\nVALUES\n${valueTuples.join(',\n')};`);
    } else {
      const stmts = rows.map(row => {
        const vals = cols.map(c => serializeSqlLiteral(row[c], opts.dialect)).join(', ');
        return `INSERT INTO ${table} (${quotedCols.join(', ')}) VALUES (${vals});`;
      });
      sections.push(stmts.join('\n'));
    }
  }

  const resolveWhereKey = (): { rawKey: string; sqlCol: string } => {
    const requested = opts.whereKey?.trim();
    if (!requested) {
      return { rawKey: cols[0], sqlCol: sqlColNames[0] };
    }
    const exactIdx = cols.indexOf(requested);
    if (exactIdx !== -1) {
      return { rawKey: cols[exactIdx], sqlCol: sqlColNames[exactIdx] };
    }
    const snakeIdx = sqlColNames.indexOf(requested);
    if (snakeIdx !== -1) {
      return { rawKey: cols[snakeIdx], sqlCol: sqlColNames[snakeIdx] };
    }
    return { rawKey: requested, sqlCol: opts.snakeCaseColumns ? toSnakeCaseCol(requested) : requested };
  };

  if (opts.mode === 'update') {
    const { rawKey: whereKey, sqlCol: whereSqlCol } = resolveWhereKey();
    const whereQuoted = quoteSqlIdent(whereSqlCol, opts.dialect);
    const setEntries = cols
      .map((rawCol, idx) => ({ rawCol, sqlCol: sqlColNames[idx] }))
      .filter(entry => entry.rawCol !== whereKey);
    if (!setEntries.length) {
      throw new Error('Need at least one non-key column to generate UPDATE statements');
    }
    const stmts = rows.map(row => {
      const sets = setEntries
        .map(e => `${quoteSqlIdent(e.sqlCol, opts.dialect)} = ${serializeSqlLiteral(row[e.rawCol], opts.dialect)}`)
        .join(', ');
      const whereVal = serializeSqlLiteral(row[whereKey], opts.dialect);
      const pred = row[whereKey] === null || row[whereKey] === undefined ? `${whereQuoted} IS NULL` : `${whereQuoted} = ${whereVal}`;
      return `UPDATE ${table} SET ${sets} WHERE ${pred};`;
    });
    sections.push(stmts.join('\n'));
  }

  if (opts.mode === 'upsert') {
    const { rawKey: whereKey, sqlCol: whereSqlCol } = resolveWhereKey();
    const whereQuoted = quoteSqlIdent(whereSqlCol, opts.dialect);
    const updateEntries = cols
      .map((rawCol, idx) => ({ rawCol, sqlCol: sqlColNames[idx], quoted: quotedCols[idx] }))
      .filter(entry => entry.rawCol !== whereKey);

    if (opts.dialect === 'tsql') {
      const valueTuples = rows.map(row =>
        `    (${cols.map(c => serializeSqlLiteral(row[c], opts.dialect)).join(', ')})`
      );
      const updateClause = updateEntries.length
        ? `\nWHEN MATCHED THEN\n  UPDATE SET ${updateEntries.map(e => `target.${e.quoted} = source.${e.quoted}`).join(', ')}`
        : '';
      const insertClause = `\nWHEN NOT MATCHED THEN\n  INSERT (${quotedCols.join(', ')})\n  VALUES (${quotedCols.map(q => `source.${q}`).join(', ')});`;
      sections.push(
        `MERGE INTO ${table} AS target\nUSING (\n  VALUES\n${valueTuples.join(',\n')}\n) AS source (${quotedCols.join(', ')})\nON target.${whereQuoted} = source.${whereQuoted}${updateClause}${insertClause}`
      );
    } else {
      const tuples = opts.batchInsert
        ? `VALUES\n${rows.map(r => `  (${cols.map(c => serializeSqlLiteral(r[c], opts.dialect)).join(', ')})`).join(',\n')}`
        : '';
      const buildUpsert = (rowsSlice: Record<string, unknown>[]): string => {
        const valsBlock = rowsSlice.length > 1
          ? tuples
          : `VALUES (${cols.map(c => serializeSqlLiteral(rowsSlice[0][c], opts.dialect)).join(', ')})`;
        if (opts.dialect === 'mysql') {
          const assignments = (updateEntries.length ? updateEntries : [{ quoted: whereQuoted }])
            .map(e => `${e.quoted} = VALUES(${e.quoted})`)
            .join(', ');
          return `INSERT INTO ${table} (${quotedCols.join(', ')})\n${valsBlock}\nON DUPLICATE KEY UPDATE\n  ${assignments};`;
        }
        const conflictAction = updateEntries.length
          ? `DO UPDATE SET\n  ${updateEntries.map(e => `${e.quoted} = EXCLUDED.${e.quoted}`).join(', ')}`
          : 'DO NOTHING';
        return `INSERT INTO ${table} (${quotedCols.join(', ')})\n${valsBlock}\nON CONFLICT (${whereQuoted}) ${conflictAction};`;
      };
      if (opts.batchInsert) {
        sections.push(buildUpsert(rows));
      } else {
        sections.push(rows.map(r => buildUpsert([r])).join('\n\n'));
      }
    }
  }

  if (opts.mode === 'delete') {
    const { rawKey: whereKey, sqlCol: whereSqlCol } = resolveWhereKey();
    const whereQuoted = quoteSqlIdent(whereSqlCol, opts.dialect);
    if (opts.batchInsert && rows.length > 1) {
      const nonNullVals = rows
        .map(r => r[whereKey])
        .filter(v => v !== null && v !== undefined)
        .map(v => serializeSqlLiteral(v, opts.dialect));
      const hasNull = rows.some(r => r[whereKey] === null || r[whereKey] === undefined);
      const predicates: string[] = [];
      if (nonNullVals.length) predicates.push(`${whereQuoted} IN (${nonNullVals.join(', ')})`);
      if (hasNull) predicates.push(`${whereQuoted} IS NULL`);
      sections.push(`DELETE FROM ${table} WHERE ${predicates.join(' OR ')};`);
    } else {
      const stmts = rows.map(row => {
        const whereVal = serializeSqlLiteral(row[whereKey], opts.dialect);
        const pred = row[whereKey] === null || row[whereKey] === undefined
          ? `${whereQuoted} IS NULL`
          : `${whereQuoted} = ${whereVal}`;
        return `DELETE FROM ${table} WHERE ${pred};`;
      });
      sections.push(stmts.join('\n'));
    }
  }

  return sections.join('\n\n');
}

export interface ParsedSqlParams {
  named: Record<string, unknown>;
  namedLower: Record<string, unknown>;
  positional: unknown[];
  isPurePositional: boolean;
}

const EXEC_BREAK_KEYWORDS = new Set([
  'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'MERGE', 'WITH', 'DECLARE', 'SET',
  'CREATE', 'ALTER', 'DROP', 'TRUNCATE', 'IF', 'ELSE', 'BEGIN', 'END',
  'TRY', 'CATCH', 'RETURN', 'WHILE', 'PRINT', 'THROW', 'RAISERROR', 'GO',
  'EXEC', 'EXECUTE', 'UNION', 'INTERSECT', 'EXCEPT'
]);

/**
 * Walks SQL outside strings, brackets, and comments while understanding T-SQL EXEC/EXECUTE
 * named-argument labels (`EXEC sp @p = @val`, `EXEC @rc = sp`), `DECLARE @var`, and `@@globals`.
 */
export function transformSqlParameters(
  rawSql: string,
  onParam: (token: string, isPositionalQuestion: boolean) => string
): string {
  const sql = repairWrappedSql(rawSql).sql;
  let out = '';
  let parenDepth = 0;
  let stmtMode: '' | 'exec' | 'declare' = '';
  let execState: 'head' | 'args' = 'head';
  let execExpectLabel = false;
  let declareExpectName = false;

  const peekNextNonSpaceChar = (idx: number): string => {
    let k = idx;
    while (k < sql.length && /\s/.test(sql[k])) k++;
    return sql[k] ?? '';
  };

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];

    // Line comment --
    if (ch === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i);
      const stop = end === -1 ? sql.length : end;
      out += sql.slice(i, stop);
      i = stop - 1;
      continue;
    }
    // Block comment /* ... */
    if (ch === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      const stop = end === -1 ? sql.length : end + 2;
      out += sql.slice(i, stop);
      i = stop - 1;
      continue;
    }
    // Quoted literals & identifiers: '...', "...", `...`
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === q && sql[j + 1] === q) { j += 2; continue; }
        if (sql[j] === q) { j++; break; }
        j++;
      }
      if (q !== "'" && stmtMode === 'exec' && execState === 'head' && parenDepth === 0) {
        let k = j;
        while (k < sql.length && /\s/.test(sql[k])) k++;
        if (sql[k] !== '.') {
          execState = 'args';
          execExpectLabel = true;
        }
      }
      out += sql.slice(i, j);
      i = j - 1;
      continue;
    }
    // Bracketed identifier [...]
    if (ch === '[') {
      const end = sql.indexOf(']', i + 1);
      const stop = end === -1 ? sql.length : end + 1;
      if (stmtMode === 'exec' && execState === 'head' && parenDepth === 0) {
        let k = stop;
        while (k < sql.length && /\s/.test(sql[k])) k++;
        if (sql[k] !== '.') {
          execState = 'args';
          execExpectLabel = true;
        }
      }
      out += sql.slice(i, stop);
      i = stop - 1;
      continue;
    }

    if (ch === ';') {
      stmtMode = '';
      execState = 'head';
      execExpectLabel = false;
      declareExpectName = false;
      parenDepth = 0;
      out += ch;
      continue;
    }
    if (ch === '(') {
      if (stmtMode === 'exec' && execState === 'head' && parenDepth === 0) {
        // Dynamic SQL EXEC(@sql) / EXEC('...') uses normal expressions inside parens
        stmtMode = '';
      }
      parenDepth++;
      out += ch;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      out += ch;
      continue;
    }
    if (ch === ',' && parenDepth === 0) {
      if (stmtMode === 'exec' && execState === 'args') execExpectLabel = true;
      if (stmtMode === 'declare') declareExpectName = true;
      out += ch;
      continue;
    }

    // Positional '?'
    if (ch === '?' && sql[i + 1] !== '?') {
      if (stmtMode === 'exec' && execState === 'args') execExpectLabel = false;
      out += onParam('?', true);
      continue;
    }

    // System globals: @@ROWCOUNT, @@IDENTITY, etc.
    if (ch === '@' && sql[i + 1] === '@') {
      let j = i + 2;
      while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j++;
      out += sql.slice(i, j);
      i = j - 1;
      continue;
    }

    // Parameters: @name, :name, $1 / $name
    if ((ch === '@' || ch === '$' || (ch === ':' && sql[i + 1] !== ':')) && /[A-Za-z0-9_]/.test(sql[i + 1] ?? '')) {
      let j = i + 1;
      while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j++;
      const token = sql.slice(i, j);
      const nextChar = peekNextNonSpaceChar(j);

      if (ch === '@') {
        if (stmtMode === 'exec' && execState === 'head' && parenDepth === 0 && nextChar === '=') {
          // Return-code receiver: EXEC @ret = dbo.sp_test ...
          out += token;
          i = j - 1;
          continue;
        }
        if (stmtMode === 'exec' && execState === 'args' && parenDepth === 0 && execExpectLabel && nextChar === '=') {
          // Formal SP parameter label: EXEC sp_test @userId = @val (or = 42)
          execExpectLabel = false;
          out += token;
          i = j - 1;
          continue;
        }
        if (stmtMode === 'declare' && parenDepth === 0 && declareExpectName) {
          // Declared variable name: DECLARE @userId INT [= @input]
          declareExpectName = false;
          out += token;
          i = j - 1;
          continue;
        }
      }

      if (stmtMode === 'exec' && execState === 'args' && parenDepth === 0) {
        execExpectLabel = false;
      }
      out += onParam(token, false);
      i = j - 1;
      continue;
    }

    // SQL words / statement tracking
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j++;
      const word = sql.slice(i, j);
      const upper = word.toUpperCase();
      const prevNonSpace = (() => {
        let p = i - 1;
        while (p >= 0 && /\s/.test(sql[p])) p--;
        return p >= 0 ? sql[p] : '';
      })();

      if (parenDepth === 0) {
        if (prevNonSpace !== '.' && EXEC_BREAK_KEYWORDS.has(upper)) {
          if (upper === 'EXEC' || upper === 'EXECUTE') {
            stmtMode = 'exec';
            execState = 'head';
            execExpectLabel = false;
            declareExpectName = false;
          } else if (upper === 'DECLARE') {
            stmtMode = 'declare';
            declareExpectName = true;
            execExpectLabel = false;
          } else {
            stmtMode = '';
            execState = 'head';
            execExpectLabel = false;
            declareExpectName = false;
          }
        } else if (stmtMode === 'exec' && execState === 'head') {
          let k = j;
          while (k < sql.length && /\s/.test(sql[k])) k++;
          if (sql[k] !== '.') {
            execState = 'args';
            execExpectLabel = true;
          }
        }
      }

      out += word;
      i = j - 1;
      continue;
    }

    out += ch;
  }

  return out;
}

/** Extracts parameter placeholder names from SQL while ignoring strings, comments, and SP argument labels. */
export function extractSqlParameters(rawSql: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  let posIndex = 0;

  transformSqlParameters(rawSql, (token, isPositionalQuestion) => {
    const key = isPositionalQuestion ? String(++posIndex) : token;
    if (!seen.has(key)) {
      seen.add(key);
      found.push(key);
    }
    return token;
  });

  return found;
}

function tryParseRelaxedJson(raw: string): unknown {
  let out = '';
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inDouble) {
      out += ch;
      if (ch === '\\' && i + 1 < raw.length) {
        out += raw[++i];
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\' && i + 1 < raw.length) {
        const next = raw[++i];
        out += next === "'" ? "'" : `\\${next}`;
      } else if (ch === "'" && raw[i + 1] === "'") {
        out += "'";
        i++;
      } else if (ch === "'") {
        out += '"';
        inSingle = false;
      } else if (ch === '"') {
        out += '\\"';
      } else {
        out += ch;
      }
      continue;
    }
    if (ch === '"') { inDouble = true; out += ch; continue; }
    if (ch === "'") { inSingle = true; out += '"'; continue; }
    out += ch;
  }

  const normalized = out
    .replace(/([{,]\s*)([@:$]?[A-Za-z_][A-Za-z0-9_$-]*)(\s*:)/g, '$1"$2"$3')
    .replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(normalized);
}

function parseParamScalar(valRaw: string): unknown {
  const trimmed = valRaw.trim();
  if (trimmed === 'null' || trimmed === 'NULL') return null;
  if (trimmed === 'true' || trimmed === 'TRUE') return true;
  if (trimmed === 'false' || trimmed === 'FALSE') return false;
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (/^[Nn]'[\s\S]*'$/.test(trimmed)) {
    return trimmed.slice(2, -1).replace(/''/g, "'");
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/""/g, '"');
  }
  return trimmed;
}

function splitParamAssignments(line: string): string[] {
  const parts: string[] = [];
  let inSingle = false;
  let inDouble = false;
  let start = 0;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inSingle) {
      if (ch === "'" && line[i + 1] === "'") { i++; continue; }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\' && i + 1 < line.length) { i++; continue; }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '"') { inDouble = true; continue; }
    if (ch === ',') {
      const rest = line.slice(i + 1);
      if (/^\s*(?:DECLARE\s+|SET\s+)?[@:$]?[A-Za-z_][A-Za-z0-9_]*\s*(?:[A-Za-z_][A-Za-z0-9_]*(?:\([^)]*\))?\s+)?(?:=|:)/i.test(rest)) {
        parts.push(line.slice(start, i));
        start = i + 1;
      }
    }
  }
  parts.push(line.slice(start));
  return parts;
}

function splitUnquotedCommas(text: string): string[] {
  const parts: string[] = [];
  let inSingle = false;
  let inDouble = false;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inSingle) {
      if (ch === "'" && text[i + 1] === "'") { i++; continue; }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\' && i + 1 < text.length) { i++; continue; }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '"') { inDouble = true; continue; }
    if (ch === ',') {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/** Parses JSON object, JSON array, or key=value / DECLARE / SET / scalar lines into a parameter map. */
export function parseSqlParamInput(rawParams: string): ParsedSqlParams {
  const trimmed = rawParams.trim();
  if (!trimmed) return { named: {}, namedLower: {}, positional: [], isPurePositional: false };

  const registerNamed = (
    named: Record<string, unknown>,
    namedLower: Record<string, unknown>,
    rawKey: string,
    val: unknown
  ) => {
    const clean = rawKey.replace(/^[@:$]/, '');
    const keys = rawKey.startsWith('@') || rawKey.startsWith(':') || rawKey.startsWith('$')
      ? [rawKey, clean]
      : [rawKey, `@${clean}`, `:${clean}`, `$${clean}`];
    for (const k of keys) {
      if (!k) continue;
      named[k] = val;
      namedLower[k.toLowerCase()] = val;
    }
  };

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      parsed = tryParseRelaxedJson(trimmed);
    }
    if (Array.isArray(parsed)) {
      const named: Record<string, unknown> = {};
      const namedLower: Record<string, unknown> = {};
      parsed.forEach((v, idx) => {
        named[String(idx + 1)] = v;
        named[`$${idx + 1}`] = v;
        namedLower[String(idx + 1)] = v;
        namedLower[`$${idx + 1}`] = v;
      });
      return { named, namedLower, positional: parsed, isPurePositional: true };
    }
    if (parsed && typeof parsed === 'object') {
      const named: Record<string, unknown> = {};
      const namedLower: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(parsed)) {
        registerNamed(named, namedLower, k, v);
      }
      return { named, namedLower, positional: Object.values(parsed), isPurePositional: false };
    }
  }

  const named: Record<string, unknown> = {};
  const namedLower: Record<string, unknown> = {};
  const positional: unknown[] = [];
  let hasNamedEntry = false;

  for (const rawLine of trimmed.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('--')) continue;

    for (const rawEntry of splitParamAssignments(line)) {
      const entry = rawEntry.trim().replace(/^[;,]+|[;,]+$/g, '').trim();
      if (!entry) continue;
      const cleanedDecl = entry.replace(/^(?:DECLARE|SET)\s+/i, '');
      const eqIdx = cleanedDecl.indexOf('=');
      const colonIdx = cleanedDecl.indexOf(':');
      const sepIdx = eqIdx !== -1 ? eqIdx : colonIdx;
      if (sepIdx === -1) continue;

      hasNamedEntry = true;
      const keyPart = cleanedDecl.slice(0, sepIdx).trim();
      const keyTokenMatch = /^([@:$]?[A-Za-z_][A-Za-z0-9_]*)/.exec(keyPart);
      const key = keyTokenMatch ? keyTokenMatch[1] : keyPart;
      const valRaw = cleanedDecl.slice(sepIdx + 1).trim().replace(/[;,]+$/, '').trim();
      const parsedVal = parseParamScalar(valRaw);
      registerNamed(named, namedLower, key, parsedVal);
      positional.push(parsedVal);
    }
  }

  if (!hasNamedEntry) {
    const rawItems: unknown[] = [];
    for (const rawLine of trimmed.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || line.startsWith('--')) continue;
      for (const piece of splitUnquotedCommas(line)) {
        const cleaned = piece.trim().replace(/;$/, '').trim();
        if (cleaned) rawItems.push(parseParamScalar(cleaned));
      }
    }
    if (rawItems.length) {
      rawItems.forEach((v, idx) => {
        named[String(idx + 1)] = v;
        named[`$${idx + 1}`] = v;
        namedLower[String(idx + 1)] = v;
        namedLower[`$${idx + 1}`] = v;
      });
      return { named, namedLower, positional: rawItems, isPurePositional: true };
    }
  }

  return { named, namedLower, positional, isPurePositional: false };
}

export function resolveParamLookup(
  parsed: ParsedSqlParams,
  token: string
): { found: boolean; value: unknown } {
  const bare = /^[@:$]/.test(token) ? token.slice(1) : token;
  if (Object.hasOwn(parsed.named, token)) return { found: true, value: parsed.named[token] };
  if (Object.hasOwn(parsed.named, bare)) return { found: true, value: parsed.named[bare] };
  const lowerToken = token.toLowerCase();
  const lowerBare = bare.toLowerCase();
  if (Object.hasOwn(parsed.namedLower, lowerToken)) return { found: true, value: parsed.namedLower[lowerToken] };
  if (Object.hasOwn(parsed.namedLower, lowerBare)) return { found: true, value: parsed.namedLower[lowerBare] };
  return { found: false, value: undefined };
}

/** Binds named (@p, :p, $p) and positional (?, $1) parameters safely outside quotes/comments. */
export function bindSqlParameters(
  rawSql: string,
  rawParams: string,
  dialect: SqlDialect = 'postgres'
): { boundSql: string; boundCount: number; missing: string[] } {
  const parsed = parseSqlParamInput(rawParams);
  let posIdx = 0;
  let namedPosCursor = 0;
  let boundCount = 0;
  const missingSet = new Set<string>();
  const namedPosMap = new Map<string, number>();

  const boundSql = transformSqlParameters(rawSql, (token, isPositionalQuestion) => {
    if (isPositionalQuestion) {
      const numKey = String(posIdx + 1);
      if (posIdx < parsed.positional.length) {
        boundCount++;
        const outVal = serializeSqlLiteral(parsed.positional[posIdx], dialect);
        posIdx++;
        return outVal;
      }
      if (Object.hasOwn(parsed.named, numKey)) {
        boundCount++;
        posIdx++;
        return serializeSqlLiteral(parsed.named[numKey], dialect);
      }
      missingSet.add(`? (#${posIdx + 1})`);
      posIdx++;
      return '?';
    }

    const looked = resolveParamLookup(parsed, token);
    if (looked.found) {
      boundCount++;
      return serializeSqlLiteral(looked.value, dialect);
    }

    const bare = token.slice(1);
    if (token.startsWith('$') && /^\d+$/.test(bare)) {
      const idx = Number(bare) - 1;
      if (idx >= 0 && idx < parsed.positional.length) {
        boundCount++;
        return serializeSqlLiteral(parsed.positional[idx], dialect);
      }
    } else if (parsed.isPurePositional && parsed.positional.length > 0) {
      const mapKey = bare.toLowerCase();
      let idx = namedPosMap.get(mapKey);
      if (idx === undefined) {
        idx = namedPosCursor++;
        namedPosMap.set(mapKey, idx);
      }
      if (idx < parsed.positional.length) {
        boundCount++;
        return serializeSqlLiteral(parsed.positional[idx], dialect);
      }
    }

    missingSet.add(token);
    return token;
  });

  return { boundSql, boundCount, missing: Array.from(missingSet) };
}
