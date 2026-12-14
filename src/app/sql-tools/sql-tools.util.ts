import { CsvDelimiter, detectCsvDelimiter, inferSqlScalarFromCsvCell, parseCsvRows } from '../shared/csv.util';
import { formatSqlExportString, repairWrappedSql } from './sql-formatter.util';
import {
  quoteIdentifierByDialect,
  serializeLiteralByDialect,
  SQL_DIALECT_MAP,
  SqlDialect,
} from './sql-dialect.registry';

export type { SqlDialect } from './sql-dialect.registry';

export type InValueMode = 'auto' | 'string' | 'number';
export type InOutputMode = 'in' | 'not-in' | 'values';
export type InValuesLayout = 'rows' | 'tuple' | 'multi-row';

export interface SqlInOptions {
  valueMode: InValueMode;
  outputMode: InOutputMode;
  valuesLayout?: InValuesLayout;
  insertTable?: string;
  multiline: boolean;
  deduplicate: boolean;
  unicodePrefix?: boolean;
  valuesAlias?: string;
  columnName?: string;
  chunkSize?: number;
  dialect?: SqlDialect;
}

export interface SqlInResult {
  sql: string;
  totalParsed: number;
  uniqueCount: number;
  duplicatesRemoved: number;
  chunkCount: number;
  warnings?: string[];
}

export function quoteSqlString(val: string, unicodePrefix = false): string {
  return `${unicodePrefix ? 'N' : ''}'${val.replace(/'/g, "''")}'`;
}

export function quoteSqlIdent(ident: string, dialect: SqlDialect): string {
  return quoteIdentifierByDialect(ident, dialect);
}

export function serializeSqlLiteral(val: unknown, dialect: SqlDialect): string {
  return serializeLiteralByDialect(val, dialect);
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

const IN_NUMBER_RE = /^-?(0|[1-9]\d*)(\.\d+)?$/;

function stripOuterQuotes(part: string): string {
  return part.trim().replace(/^(['"`])(.*)\1$/, '$2').trim();
}

function formatSqlInToken(item: string, opts: Pick<SqlInOptions, 'valueMode' | 'unicodePrefix'>, forceQuote: boolean): string {
  const unicode = opts.unicodePrefix === true;
  if (opts.valueMode === 'number') {
    const n = Number(item);
    if (!Number.isFinite(n) || item === '') {
      throw new Error(`"${item}" is not a valid number (switch Value Type to Text or Auto)`);
    }
    return String(n);
  }
  if (forceQuote || opts.valueMode === 'string') {
    return quoteSqlString(item, unicode);
  }
  return IN_NUMBER_RE.test(item) ? item : quoteSqlString(item, unicode);
}

function parseRawInRows(raw: string): string[][] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        if (parsed.every(Array.isArray)) {
          return parsed
            .map(row => (row as unknown[]).map(v => v === null || v === undefined ? '' : String(v).trim()))
            .filter(row => row.some(Boolean));
        }
        const single = parsed.map(v => v === null || v === undefined ? '' : String(v).trim()).filter(Boolean);
        return single.length ? [single] : [];
      }
    } catch {
      // Fall through to line-delimited parsing
    }
  }
  return trimmed
    .split(/\r?\n/)
    .map(line => line.split(/[,;\t]+/).map(stripOuterQuotes).filter(Boolean))
    .filter(row => row.length > 0);
}

function wrapValuesClause(
  baseValuesSql: string,
  opts: Pick<SqlInOptions, 'insertTable' | 'valuesAlias' | 'columnName' | 'multiline'>,
  indentAliasRows: boolean
): string {
  const insertTbl = opts.insertTable?.trim() ?? '';
  const aliasRaw = opts.valuesAlias?.trim() ?? '';
  const colTrim = opts.columnName?.trim() ?? '';
  if (insertTbl) {
    return `INSERT INTO ${insertTbl}${colTrim ? ` (${colTrim})` : ''}\n${baseValuesSql};`;
  }
  const aliasExpr = aliasRaw
    ? (aliasRaw.includes('(') || !colTrim ? aliasRaw : `${aliasRaw}(${colTrim})`)
    : '';
  if (!aliasExpr) return baseValuesSql;
  return opts.multiline && indentAliasRows
    ? `(\n  ${baseValuesSql.replace(/\n/g, '\n  ')}\n) AS ${aliasExpr}`
    : `(${baseValuesSql}) AS ${aliasExpr}`;
}

/** Converts pasted lists / CSV / JSON arrays into SQL IN, NOT IN, or VALUES clauses. */
export function buildSqlInClause(raw: string, opts: SqlInOptions): SqlInResult {
  const layout: InValuesLayout = opts.valuesLayout ?? 'rows';
  if (opts.outputMode === 'values' && layout === 'multi-row') {
    const rawRows = parseRawInRows(raw);
    if (!rawRows.length) {
      return { sql: '', totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 };
    }
    const tupleStrings = rawRows.map(cells => `(${cells.map(c => formatSqlInToken(c, opts, false)).join(', ')})`);
    const finalTuples = opts.deduplicate ? Array.from(new Set(tupleStrings)) : tupleStrings;
    const baseValuesSql = opts.multiline
      ? `VALUES\n  ${finalTuples.join(',\n  ')}`
      : `VALUES ${finalTuples.join(', ')}`;

    return {
      sql: wrapValuesClause(baseValuesSql, opts, true),
      totalParsed: rawRows.reduce((sum, r) => sum + r.length, 0),
      uniqueCount: finalTuples.length,
      duplicatesRemoved: tupleStrings.length - finalTuples.length,
      chunkCount: 1,
    };
  }

  const parsed = parseRawInItems(raw);
  if (!parsed.length) {
    return { sql: '', totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 };
  }

  const finalItems = opts.deduplicate ? Array.from(new Set(parsed)) : parsed;
  const duplicatesRemoved = parsed.length - finalItems.length;

  const isNumericAll = opts.valueMode === 'number' ||
    (opts.valueMode === 'auto' && finalItems.every(v => IN_NUMBER_RE.test(v)));

  const formatted = finalItems.map(item => formatSqlInToken(item, opts, !isNumericAll));

  if (opts.outputMode === 'values') {
    const baseValuesSql = layout === 'tuple'
      ? (opts.multiline ? `VALUES (\n  ${formatted.join(',\n  ')}\n)` : `VALUES (${formatted.join(', ')})`)
      : (() => {
          const tuples = formatted.map(v => `(${v})`);
          return opts.multiline ? `VALUES\n  ${tuples.join(',\n  ')}` : `VALUES ${tuples.join(', ')}`;
        })();

    return {
      sql: wrapValuesClause(baseValuesSql, opts, layout === 'rows'),
      totalParsed: parsed.length,
      uniqueCount: finalItems.length,
      duplicatesRemoved,
      chunkCount: 1,
    };
  }

  const op = opts.outputMode === 'not-in' ? 'NOT IN' : 'IN';
  const col = opts.columnName?.trim();
  const chunkSize = opts.chunkSize && opts.chunkSize > 0 ? opts.chunkSize : 0;
  const warnings: string[] = [];
  if (opts.dialect === 'oracle') {
    const effectiveMaxChunk = chunkSize > 0 ? chunkSize : finalItems.length;
    if (effectiveMaxChunk > 1000) {
      warnings.push('Oracle allows at most 1,000 items inside a single IN (...) list (ORA-01795). Set Chunk size <= 1000.');
    }
  } else if (opts.dialect === 'tsql' && finalItems.length > 2100) {
    warnings.push('SQL Server RPC limits parameterized IN lists to 2,100 parameters; consider a TVP, temp table, or STRING_SPLIT for bound parameters.');
  }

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
      warnings,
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
    warnings,
  };
}

export type JsonToSqlMode = 'insert' | 'ddl' | 'both' | 'update' | 'upsert' | 'delete' | 'to-json' | 'to-csv';

export interface JsonToSqlOptions {
  dialect: SqlDialect;
  tableName: string;
  mode: JsonToSqlMode;
  batchInsert: boolean;
  whereKey?: string;
  ifNotExists?: boolean;
  snakeCaseColumns?: boolean;
}

export interface CsvToSqlOptions extends JsonToSqlOptions {
  delimiter?: CsvDelimiter | 'auto';
  inputFormat?: 'auto' | 'json' | 'csv';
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
  const meta = SQL_DIALECT_MAP[dialect] ?? SQL_DIALECT_MAP.tsql;
  const nonNull = values.filter(v => v !== null && v !== undefined);
  if (!nonNull.length) return dialect === 'oracle' ? 'NVARCHAR2(255)' : dialect === 'bigquery' ? 'STRING' : 'TEXT';

  if (nonNull.every(v => typeof v === 'boolean')) {
    return meta.dataTypes.boolean;
  }
  if (nonNull.every(v => typeof v === 'number' && Number.isFinite(v))) {
    const allInts = nonNull.every(v => Number.isInteger(v));
    if (allInts) {
      const fitsInt32 = nonNull.every(v => (v as number) >= -2147483648 && (v as number) <= 2147483647);
      if (dialect === 'sqlite') return 'INTEGER';
      if (dialect === 'postgres' || dialect === 'tsql' || dialect === 'mysql' || dialect === 'mariadb') {
        return fitsInt32 ? 'INT' : 'BIGINT';
      }
      return fitsInt32 ? meta.dataTypes.int : meta.dataTypes.bigint;
    }
    if (dialect === 'postgres') return 'DOUBLE PRECISION';
    if (dialect === 'sqlite') return 'REAL';
    if (dialect === 'bigquery') return 'NUMERIC(18, 4)';
    if (dialect === 'oracle') return 'NUMBER(18, 4)';
    return 'DECIMAL(18, 4)';
  }
  if (nonNull.some(v => typeof v === 'object')) {
    return meta.dataTypes.json;
  }
  if (nonNull.every(v => typeof v === 'string')) {
    const strs = nonNull as string[];
    if (strs.every(s => UUID_RE.test(s))) {
      return meta.dataTypes.uuid;
    }
    if (strs.every(s => ISO_DATE_RE.test(s))) {
      return dialect === 'tsql' ? 'DATETIME2' : meta.dataTypes.datetimeTz;
    }
    const maxLen = Math.max(...strs.map(s => s.length));
    if (dialect === 'bigquery') return 'STRING';
    if (dialect === 'sqlite') return 'TEXT';
    if (maxLen > 255) return meta.dataTypes.maxString;
    const cap = maxLen <= 50 ? 100 : 255;
    if (dialect === 'oracle') return `NVARCHAR2(${cap})`;
    if (dialect === 'tsql') return `NVARCHAR(${cap})`;
    return `VARCHAR(${cap})`;
  }
  return meta.dataTypes.maxString;
}

/** Converts normalized row objects into CREATE TABLE DDL, INSERT, UPDATE, MERGE/UPSERT, or DELETE SQL. */
export function generateSqlFromRecords(rows: Record<string, unknown>[], opts: JsonToSqlOptions, colsOverride?: string[]): string {
  if (!rows.length && !colsOverride?.length) {
    throw new Error('Input has no columns or rows to generate SQL from');
  }

  const colSet = new Set<string>(colsOverride ?? []);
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
      const nullable = rows.length ? values.some(v => v === null || v === undefined) : true;
      const sqlType = inferSqlColumnType(values, opts.dialect);
      return `  ${quotedCols[idx]} ${sqlType}${nullable ? '' : ' NOT NULL'}`;
    });
    if (opts.ifNotExists) {
      if (opts.dialect === 'tsql') {
        const escapedName = rawTable.replace(/'/g, "''");
        sections.push(`IF OBJECT_ID(N'${escapedName}', N'U') IS NULL\nCREATE TABLE ${table} (\n${colDefs.join(',\n')}\n);`);
      } else if (opts.dialect === 'oracle') {
        const createBody = `CREATE TABLE ${table} (\n${colDefs.join(',\n')}\n)`.replace(/'/g, "''");
        sections.push(`BEGIN\n  EXECUTE IMMEDIATE '${createBody}';\nEXCEPTION\n  WHEN OTHERS THEN IF SQLCODE != -955 THEN RAISE; END IF;\nEND;\n/`);
      } else {
        sections.push(`CREATE TABLE IF NOT EXISTS ${table} (\n${colDefs.join(',\n')}\n);`);
      }
    } else {
      sections.push(`CREATE TABLE ${table} (\n${colDefs.join(',\n')}\n);`);
    }
  }

  if (opts.mode === 'insert' || opts.mode === 'both') {
    if (opts.dialect === 'oracle' && opts.batchInsert && rows.length > 1) {
      const intoClauses = rows.map(row => {
        const vals = cols.map(c => serializeSqlLiteral(row[c], opts.dialect)).join(', ');
        return `  INTO ${table} (${quotedCols.join(', ')}) VALUES (${vals})`;
      });
      sections.push(`INSERT ALL\n${intoClauses.join('\n')}\nSELECT 1 FROM dual;`);
    } else if (opts.batchInsert) {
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

    if (opts.dialect === 'tsql' || opts.dialect === 'snowflake' || opts.dialect === 'bigquery') {
      const valueTuples = rows.map(row =>
        `    (${cols.map(c => serializeSqlLiteral(row[c], opts.dialect)).join(', ')})`
      );
      const asPrefix = opts.dialect === 'bigquery' ? '' : 'AS ';
      const updateClause = updateEntries.length
        ? `\nWHEN MATCHED THEN\n  UPDATE SET ${updateEntries.map(e => `target.${e.quoted} = source.${e.quoted}`).join(', ')}`
        : '';
      const insertClause = `\nWHEN NOT MATCHED THEN\n  INSERT (${quotedCols.join(', ')})\n  VALUES (${quotedCols.map(q => `source.${q}`).join(', ')});`;
      sections.push(
        `MERGE INTO ${table} ${asPrefix}target\nUSING (\n  SELECT * FROM (VALUES\n${valueTuples.join(',\n')}\n  ) ${asPrefix}v (${quotedCols.join(', ')})\n) ${asPrefix}source\nON target.${whereQuoted} = source.${whereQuoted}${updateClause}${insertClause}`
      );
      if (opts.dialect === 'tsql') {
        sections[sections.length - 1] = `MERGE INTO ${table} AS target\nUSING (\n  VALUES\n${valueTuples.join(',\n')}\n) AS source (${quotedCols.join(', ')})\nON target.${whereQuoted} = source.${whereQuoted}${updateClause}${insertClause}`;
      }
    } else if (opts.dialect === 'oracle') {
      const selects = rows.map(row =>
        `  SELECT ${cols.map((c, idx) => `${serializeSqlLiteral(row[c], opts.dialect)} AS ${quotedCols[idx]}`).join(', ')} FROM dual`
      );
      const updateClause = updateEntries.length
        ? `\nWHEN MATCHED THEN\n  UPDATE SET ${updateEntries.map(e => `target.${e.quoted} = source.${e.quoted}`).join(', ')}`
        : '';
      const insertClause = `\nWHEN NOT MATCHED THEN\n  INSERT (${quotedCols.join(', ')})\n  VALUES (${quotedCols.map(q => `source.${q}`).join(', ')});`;
      sections.push(
        `MERGE INTO ${table} target\nUSING (\n${selects.join('\n  UNION ALL\n')}\n) source\nON (target.${whereQuoted} = source.${whereQuoted})${updateClause}${insertClause}`
      );
    } else {
      const tuples = opts.batchInsert
        ? `VALUES\n${rows.map(r => `  (${cols.map(c => serializeSqlLiteral(r[c], opts.dialect)).join(', ')})`).join(',\n')}`
        : '';
      const buildUpsert = (rowsSlice: Record<string, unknown>[]): string => {
        const valsBlock = rowsSlice.length > 1
          ? tuples
          : `VALUES (${cols.map(c => serializeSqlLiteral(rowsSlice[0][c], opts.dialect)).join(', ')})`;
        if (opts.dialect === 'mysql' || opts.dialect === 'mariadb') {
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

function parseJsonRowsForSql(rawJson: string): Record<string, unknown>[] {
  const parsed = JSON.parse(rawJson);
  const rowsRaw = Array.isArray(parsed) ? parsed : [parsed];
  const rows = rowsRaw.filter((r): r is Record<string, unknown> => r !== null && typeof r === 'object' && !Array.isArray(r));
  if (!rows.length) {
    throw new Error('JSON must be an object or non-empty array of objects');
  }
  return rows;
}

function parseCsvRowsForSql(
  rawCsv: string,
  opts: Pick<CsvToSqlOptions, 'delimiter' | 'mode'>
): { rows: Record<string, unknown>[]; cols: string[] } {
  const trimmed = rawCsv.trim();
  if (!trimmed) {
    throw new Error('Paste CSV rows with a header row first');
  }
  const delimiter = !opts.delimiter || opts.delimiter === 'auto' ? detectCsvDelimiter(trimmed) : opts.delimiter;
  const matrix = parseCsvRows(trimmed, delimiter);
  if (!matrix.length || !matrix[0].some(c => c.trim().length > 0)) {
    throw new Error('CSV must include a non-empty header row');
  }

  const seenHeaders = new Map<string, number>();
  const headers = matrix[0].map((rawH, idx) => {
    const base = rawH.trim() || `col_${idx + 1}`;
    const safe = base === '__proto__' || base === 'constructor' || base === 'prototype' ? `col_${idx + 1}` : base;
    const count = seenHeaders.get(safe) ?? 0;
    seenHeaders.set(safe, count + 1);
    return count > 0 ? `${safe}_${count + 1}` : safe;
  });

  const dataRows = matrix.slice(1);
  if (!dataRows.length && opts.mode !== 'ddl') {
    throw new Error('CSV must include a header row and at least one data row');
  }

  const records = dataRows.map(cells => {
    const obj: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      obj[h] = i < cells.length ? inferSqlScalarFromCsvCell(cells[i]) : null;
    });
    return obj;
  });
  return { rows: records, cols: headers };
}

/** Converts JSON object(s) into CREATE TABLE DDL, INSERT statements, or UPDATE statements. */
export function generateSqlFromJson(rawJson: string, opts: JsonToSqlOptions): string {
  return generateSqlFromRecords(parseJsonRowsForSql(rawJson), opts);
}

/** Converts CSV (auto-detecting delimiter and SQL column types) into CREATE TABLE DDL and/or DML scripts. */
export function generateSqlFromCsv(rawCsv: string, opts: CsvToSqlOptions): string {
  const { rows, cols } = parseCsvRowsForSql(rawCsv, opts);
  return generateSqlFromRecords(rows, opts, cols);
}

/** Auto-detects JSON vs CSV (or SQL INSERT when mode is to-json/to-csv) and converts cleanly. */
export function generateSqlFromStructuredInput(
  rawInput: string,
  opts: CsvToSqlOptions
): { sql: string; detectedFormat: 'json' | 'csv' | 'sql'; rowCount: number; colCount: number } {
  if (opts.mode === 'to-json' || opts.mode === 'to-csv') {
    const parsed = parseSqlInsertToRecords(rawInput);
    const out = opts.mode === 'to-json'
      ? JSON.stringify(parsed.rows, null, 2)
      : serializeRecordsToCsv(parsed.rows, parsed.columns);
    return {
      sql: out,
      detectedFormat: 'sql',
      rowCount: parsed.rows.length,
      colCount: parsed.columns.length,
    };
  }
  const trimmed = rawInput.trim();
  const format = opts.inputFormat ?? 'auto';
  const useJson = format === 'json' || (format === 'auto' && (trimmed.startsWith('{') || trimmed.startsWith('[')));

  if (useJson) {
    const rows = parseJsonRowsForSql(rawInput);
    const colSet = new Set<string>();
    for (const r of rows) for (const k of Object.keys(r)) colSet.add(k);
    return {
      sql: generateSqlFromRecords(rows, opts),
      detectedFormat: 'json',
      rowCount: rows.length,
      colCount: colSet.size,
    };
  }

  const { rows, cols } = parseCsvRowsForSql(rawInput, opts);
  return {
    sql: generateSqlFromRecords(rows, opts, cols),
    detectedFormat: 'csv',
    rowCount: rows.length,
    colCount: cols.length,
  };
}

function unquoteSqlIdentToken(raw: string): string {
  const parts = raw.trim().split('.');
  const last = parts[parts.length - 1].trim();
  return last.replace(/^[\["`]|[\]"`]$/g, '').trim();
}

function splitTopLevelSqlItems(text: string): string[] {
  const items: string[] = [];
  let cur = '';
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inSingle) {
      cur += ch;
      if (ch === "'" && text[i + 1] === "'") { cur += text[++i]; }
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      cur += ch;
      if (ch === '"' && text[i + 1] === '"') { cur += text[++i]; }
      else if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") { inSingle = true; cur += ch; continue; }
    if (ch === '"') { inDouble = true; cur += ch; continue; }
    if (ch === '(' || ch === '[') { depth++; cur += ch; continue; }
    if (ch === ')' || ch === ']') { depth = Math.max(0, depth - 1); cur += ch; continue; }
    if (ch === ',' && depth === 0) { items.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

function parseSqlScalarToken(rawToken: string): unknown {
  const tok = rawToken.trim();
  if (!tok || /^NULL$/i.test(tok)) return null;
  if (/^TRUE$/i.test(tok)) return true;
  if (/^FALSE$/i.test(tok)) return false;
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(tok)) {
    const n = Number(tok);
    if (Number.isFinite(n)) return n;
  }
  const strMatch = /^(?:N|E)?'([\s\S]*)'$/i.exec(tok);
  if (strMatch) {
    return strMatch[1].replace(/''/g, "'");
  }
  return tok;
}

function extractBalancedGroup(sql: string, openIdx: number): { content: string; closeIdx: number } | null {
  if (sql[openIdx] !== '(') return null;
  let depth = 0;
  let inSingle = false;
  for (let i = openIdx; i < sql.length; i++) {
    const ch = sql[i];
    if (inSingle) {
      if (ch === "'" && sql[i + 1] === "'") { i++; continue; }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        return { content: sql.slice(openIdx + 1, i), closeIdx: i };
      }
    }
  }
  return null;
}

/** Parses SQL INSERT INTO (...) VALUES (...), (...) and Oracle INSERT ALL INTO ... scripts into JSON rows. */
export function parseSqlInsertToRecords(rawSql: string): {
  tableName: string;
  columns: string[];
  rows: Record<string, unknown>[];
} {
  const cleaned = rawSql
    .replace(/--[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();
  if (!cleaned) {
    throw new Error('Paste SQL INSERT statements first');
  }

  const rows: Record<string, unknown>[] = [];
  const colOrder: string[] = [];
  const colSeen = new Set<string>();
  let tableName = 'rows';

  const re = /\bINTO\s+((?:\[[^\]]+\]|"[^"]+"|`[^`]+`|[A-Za-z_][A-Za-z0-9_$]*)(?:\.(?:\[[^\]]+\]|"[^"]+"|`[^`]+`|[A-Za-z_][A-Za-z0-9_$]*))?)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    if (tableName === 'rows') tableName = unquoteSqlIdentToken(m[1]);
    let cursor = m.index + m[0].length;
    while (cursor < cleaned.length && /\s/.test(cleaned[cursor])) cursor++;

    let cols: string[] = [];
    if (cleaned[cursor] === '(') {
      const colGroup = extractBalancedGroup(cleaned, cursor);
      if (colGroup) {
        cols = splitTopLevelSqlItems(colGroup.content).map(unquoteSqlIdentToken);
        for (const c of cols) {
          if (!colSeen.has(c)) { colSeen.add(c); colOrder.push(c); }
        }
        cursor = colGroup.closeIdx + 1;
      }
    }

    const rest = cleaned.slice(cursor);
    const valMatch = /^\s*VALUES\s*/i.exec(rest);
    if (!valMatch) continue;
    cursor += valMatch[0].length;

    while (cursor < cleaned.length) {
      while (cursor < cleaned.length && /\s/.test(cleaned[cursor])) cursor++;
      if (cleaned[cursor] !== '(') break;
      const valGroup = extractBalancedGroup(cleaned, cursor);
      if (!valGroup) break;
      const vals = splitTopLevelSqlItems(valGroup.content).map(parseSqlScalarToken);
      const record: Record<string, unknown> = {};
      vals.forEach((v, idx) => {
        const key = cols[idx] ?? `col_${idx + 1}`;
        if (!colSeen.has(key)) { colSeen.add(key); colOrder.push(key); }
        record[key] = v;
      });
      rows.push(record);
      cursor = valGroup.closeIdx + 1;
      while (cursor < cleaned.length && /\s/.test(cleaned[cursor])) cursor++;
      if (cleaned[cursor] === ',') {
        cursor++;
        continue;
      }
      break;
    }
    re.lastIndex = Math.max(re.lastIndex, cursor);
  }

  if (!rows.length) {
    throw new Error('Could not parse SQL INSERT INTO ... VALUES (...) statements');
  }
  return { tableName, columns: colOrder, rows };
}

function serializeRecordsToCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const escCell = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const headerLine = columns.map(escCell).join(',');
  const dataLines = rows.map(r => columns.map(c => escCell(r[c])).join(','));
  return [headerLine, ...dataLines].join('\n');
}

export interface ParsedSqlParams {
  named: Record<string, unknown>;
  namedLower: Record<string, unknown>;
  positional: unknown[];
  isPurePositional: boolean;
}

export interface TransformSqlParamsOptions {
  onAssignedExecArg?: (argName: string, rawValueSpan: string, parsedDefault: unknown) => string;
}

export interface ExtractedSqlParamInfo {
  key: string;
  hasInlineValue: boolean;
  defaultValue?: unknown;
  rawDefault?: string;
}

const EXEC_BREAK_KEYWORDS = new Set([
  'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'MERGE', 'WITH', 'DECLARE', 'SET',
  'CREATE', 'ALTER', 'DROP', 'TRUNCATE', 'IF', 'ELSE', 'BEGIN', 'END',
  'TRY', 'CATCH', 'RETURN', 'WHILE', 'PRINT', 'THROW', 'RAISERROR', 'GO',
  'EXEC', 'EXECUTE', 'UNION', 'INTERSECT', 'EXCEPT'
]);

function scanExecAssignedRhs(
  sql: string,
  eqIdx: number
): { isPlaceholder: boolean; valStart: number; valEnd: number; rawValue: string } | null {
  let valStart = eqIdx + 1;
  while (valStart < sql.length && /\s/.test(sql[valStart])) valStart++;
  if (valStart >= sql.length) return null;

  const ch = sql[valStart];
  const next = sql[valStart + 1] ?? '';
  if (
    (ch === '@' && next !== '@' && /[A-Za-z0-9_]/.test(next)) ||
    (ch === '$' && /[A-Za-z0-9_]/.test(next)) ||
    (ch === ':' && next !== ':' && /[A-Za-z0-9_]/.test(next)) ||
    (ch === '?' && next !== '?')
  ) {
    return { isPlaceholder: true, valStart, valEnd: valStart, rawValue: '' };
  }
  if (ch === ',' || ch === ';') return null;

  let k = valStart;
  let parenDepth = 0;
  while (k < sql.length) {
    const c = sql[k];
    if (c === '-' && sql[k + 1] === '-') break;
    if (c === '/' && sql[k + 1] === '*') break;
    if ((c === 'N' || c === 'n') && sql[k + 1] === "'") {
      k += 2;
      while (k < sql.length) {
        if (sql[k] === "'" && sql[k + 1] === "'") { k += 2; continue; }
        if (sql[k] === "'") { k++; break; }
        k++;
      }
      continue;
    }
    if (c === "'" || c === '"') {
      const q = c;
      k++;
      while (k < sql.length) {
        if (sql[k] === q && sql[k + 1] === q) { k += 2; continue; }
        if (sql[k] === q) { k++; break; }
        k++;
      }
      continue;
    }
    if (c === '(') {
      parenDepth++;
      k++;
      continue;
    }
    if (c === ')') {
      if (parenDepth === 0) break;
      parenDepth--;
      k++;
      continue;
    }
    if (parenDepth === 0 && (c === ',' || c === ';')) break;
    if (parenDepth === 0 && /[A-Za-z_]/.test(c)) {
      const prev = k > valStart ? sql[k - 1] : ' ';
      if (/\s/.test(prev)) {
        let wEnd = k + 1;
        while (wEnd < sql.length && /[A-Za-z0-9_]/.test(sql[wEnd])) wEnd++;
        const word = sql.slice(k, wEnd).toUpperCase();
        if (EXEC_BREAK_KEYWORDS.has(word)) break;
        k = wEnd;
        continue;
      }
    }
    k++;
  }

  let valEnd = k;
  while (valEnd > valStart && /\s/.test(sql[valEnd - 1])) valEnd--;
  if (valEnd <= valStart) return null;
  return { isPlaceholder: false, valStart, valEnd, rawValue: sql.slice(valStart, valEnd) };
}

/**
 * Walks SQL outside strings, brackets, and comments while understanding T-SQL EXEC/EXECUTE
 * named-argument labels (`EXEC sp @p = @val`, `EXEC @rc = sp`), `DECLARE @var`, and `@@globals`.
 */
export function transformSqlParameters(
  rawSql: string,
  onParam: (token: string, isPositionalQuestion: boolean) => string,
  options?: TransformSqlParamsOptions
): string {
  const sql = repairWrappedSql(rawSql).sql;
  let out = '';
  let parenDepth = 0;
  let stmtMode: '' | 'exec' | 'declare' = '';
  let execState: 'head' | 'args' = 'head';
  let execExpectLabel = false;
  let declareExpectName = false;

  const findNextEqualsIdx = (idx: number): number => {
    let k = idx;
    while (k < sql.length && /\s/.test(sql[k])) k++;
    return sql[k] === '=' ? k : -1;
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
      const eqIdx = findNextEqualsIdx(j);
      const hasEquals = eqIdx !== -1;

      if (ch === '@') {
        if (stmtMode === 'exec' && execState === 'head' && parenDepth === 0 && hasEquals) {
          // Return-code receiver: EXEC @ret = dbo.sp_test ...
          out += token;
          i = j - 1;
          continue;
        }
        if (stmtMode === 'exec' && execState === 'args' && parenDepth === 0 && execExpectLabel && hasEquals) {
          // Formal SP parameter label: EXEC sp_test @userId = @val (or = 42 / = null)
          if (options?.onAssignedExecArg) {
            const rhs = scanExecAssignedRhs(sql, eqIdx);
            if (rhs && !rhs.isPlaceholder) {
              const replacement = options.onAssignedExecArg(token, rhs.rawValue, parseParamScalar(rhs.rawValue));
              execExpectLabel = false;
              out += token + sql.slice(j, rhs.valStart) + replacement;
              i = rhs.valEnd - 1;
              continue;
            }
          }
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
        } else if (stmtMode === 'exec' && execState === 'args' && execExpectLabel) {
          const eqIdx = findNextEqualsIdx(j);
          if (eqIdx !== -1 && options?.onAssignedExecArg) {
            const rhs = scanExecAssignedRhs(sql, eqIdx);
            if (rhs && !rhs.isPlaceholder) {
              const replacement = options.onAssignedExecArg(word, rhs.rawValue, parseParamScalar(rhs.rawValue));
              execExpectLabel = false;
              out += word + sql.slice(j, rhs.valStart) + replacement;
              i = rhs.valEnd - 1;
              continue;
            }
          }
          execExpectLabel = false;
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
export function extractSqlParameters(rawSql: string, includeAssignedExecValues = false): string[] {
  return inspectSqlParameters(rawSql, includeAssignedExecValues).map(p => p.key);
}

/**
 * Extracts SQL parameter metadata including optional inline literal EXEC/EXECUTE argument
 * values (e.g. `exec sp_test @userID=null, empId=45`) so the UI can inspect and update them.
 */
export function inspectSqlParameters(
  rawSql: string,
  includeAssignedExecValues = true
): ExtractedSqlParamInfo[] {
  const found: ExtractedSqlParamInfo[] = [];
  const byKey = new Map<string, ExtractedSqlParamInfo>();
  let posIndex = 0;

  transformSqlParameters(
    rawSql,
    (token, isPositionalQuestion) => {
      const key = isPositionalQuestion ? String(++posIndex) : token;
      if (!byKey.has(key)) {
        const info: ExtractedSqlParamInfo = { key, hasInlineValue: false };
        byKey.set(key, info);
        found.push(info);
      }
      return token;
    },
    includeAssignedExecValues
      ? {
          onAssignedExecArg: (argName, rawValue, parsedDefault) => {
            if (!byKey.has(argName)) {
              const info: ExtractedSqlParamInfo = {
                key: argName,
                hasInlineValue: true,
                defaultValue: parsedDefault,
                rawDefault: rawValue,
              };
              byKey.set(argName, info);
              found.push(info);
            }
            return rawValue;
          },
        }
      : undefined
  );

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
  dialect: SqlDialect = 'postgres',
  opts?: { includeAssignedExecValues?: boolean }
): { boundSql: string; boundCount: number; missing: string[] } {
  const parsed = parseSqlParamInput(rawParams);
  let posIdx = 0;
  let namedPosCursor = 0;
  let boundCount = 0;
  const missingSet = new Set<string>();
  const namedPosMap = new Map<string, number>();

  const boundSql = transformSqlParameters(
    rawSql,
    (token, isPositionalQuestion) => {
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
    },
    opts?.includeAssignedExecValues
      ? {
          onAssignedExecArg: (argName, rawValueSpan) => {
            const looked = resolveParamLookup(parsed, argName);
            boundCount++;
            if (looked.found) {
              return serializeSqlLiteral(looked.value, dialect);
            }
            return rawValueSpan;
          },
        }
      : undefined
  );

  return { boundSql, boundCount, missing: Array.from(missingSet) };
}
