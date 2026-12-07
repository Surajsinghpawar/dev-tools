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

/** Extracts parameter placeholder names from SQL while ignoring strings and comments. */
export function extractSqlParameters(sql: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  let posIndex = 0;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i);
      i = end === -1 ? sql.length : end;
      continue;
    }
    if (ch === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? sql.length : end + 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i++;
      while (i < sql.length) {
        if (sql[i] === q && sql[i + 1] === q) { i += 2; continue; }
        if (sql[i] === q) break;
        i++;
      }
      continue;
    }
    if (ch === '?' && sql[i + 1] !== '?') {
      posIndex++;
      const name = String(posIndex);
      if (!seen.has(name)) { seen.add(name); found.push(name); }
      continue;
    }
    if ((ch === '@' || ch === '$' || (ch === ':' && sql[i + 1] !== ':')) && /[A-Za-z0-9_]/.test(sql[i + 1] ?? '')) {
      let j = i + 1;
      while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j++;
      const token = sql.slice(i, j);
      if (!seen.has(token)) { seen.add(token); found.push(token); }
      i = j - 1;
    }
  }
  return found;
}

/** Parses JSON object, JSON array, or key=value lines into a parameter map. */
export function parseSqlParamInput(rawParams: string): { named: Record<string, unknown>; positional: unknown[] } {
  const trimmed = rawParams.trim();
  if (!trimmed) return { named: {}, positional: [] };

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      const named: Record<string, unknown> = {};
      parsed.forEach((v, idx) => {
        named[String(idx + 1)] = v;
        named[`$${idx + 1}`] = v;
      });
      return { named, positional: parsed };
    }
    if (parsed && typeof parsed === 'object') {
      const named: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(parsed)) {
        named[k] = v;
        if (!k.startsWith('@') && !k.startsWith(':') && !k.startsWith('$')) {
          named[`@${k}`] = v;
          named[`:${k}`] = v;
          named[`$${k}`] = v;
        } else {
          named[k.slice(1)] = v;
        }
      }
      return { named, positional: Object.values(parsed) };
    }
  }

  const named: Record<string, unknown> = {};
  const positional: unknown[] = [];
  for (const rawLine of trimmed.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('--')) continue;
    const eqIdx = line.indexOf('=');
    const colonIdx = line.indexOf(':');
    const sepIdx = eqIdx !== -1 ? eqIdx : colonIdx;
    if (sepIdx === -1) continue;
    const key = line.slice(0, sepIdx).trim();
    const valRaw = line.slice(sepIdx + 1).trim().replace(/,$/, '');
    let parsedVal: unknown = valRaw;
    if (valRaw === 'null' || valRaw === 'NULL') parsedVal = null;
    else if (valRaw === 'true' || valRaw === 'TRUE') parsedVal = true;
    else if (valRaw === 'false' || valRaw === 'FALSE') parsedVal = false;
    else if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(valRaw)) parsedVal = Number(valRaw);
    else if ((valRaw.startsWith('"') && valRaw.endsWith('"')) || (valRaw.startsWith("'") && valRaw.endsWith("'"))) {
      parsedVal = valRaw.slice(1, -1);
    }
    named[key] = parsedVal;
    const cleanKey = key.replace(/^[@:$]/, '');
    named[cleanKey] = parsedVal;
    named[`@${cleanKey}`] = parsedVal;
    named[`:${cleanKey}`] = parsedVal;
    named[`$${cleanKey}`] = parsedVal;
    positional.push(parsedVal);
  }
  return { named, positional };
}

/** Binds named (@p, :p, $p) and positional (?, $1) parameters safely outside quotes/comments. */
export function bindSqlParameters(
  sql: string,
  rawParams: string,
  dialect: SqlDialect = 'postgres'
): { boundSql: string; boundCount: number; missing: string[] } {
  const { named, positional } = parseSqlParamInput(rawParams);
  let out = '';
  let posIdx = 0;
  let boundCount = 0;
  const missingSet = new Set<string>();

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];

    if (ch === '-' && sql[i + 1] === '-') {
      let end = sql.indexOf('\n', i);
      if (end === -1) end = sql.length;
      out += sql.slice(i, end);
      i = end - 1;
      continue;
    }
    if (ch === '/' && sql[i + 1] === '*') {
      let end = sql.indexOf('*/', i + 2);
      end = end === -1 ? sql.length : end + 2;
      out += sql.slice(i, end);
      i = end - 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === q && sql[j + 1] === q) { j += 2; continue; }
        if (sql[j] === q) { j++; break; }
        j++;
      }
      out += sql.slice(i, j);
      i = j - 1;
      continue;
    }

    if (ch === '?' && sql[i + 1] !== '?') {
      const numKey = String(posIdx + 1);
      if (posIdx < positional.length) {
        out += serializeSqlLiteral(positional[posIdx], dialect);
        boundCount++;
      } else if (Object.hasOwn(named, numKey)) {
        out += serializeSqlLiteral(named[numKey], dialect);
        boundCount++;
      } else {
        out += '?';
        missingSet.add(`? (#${posIdx + 1})`);
      }
      posIdx++;
      continue;
    }

    if ((ch === '@' || ch === '$' || (ch === ':' && sql[i + 1] !== ':')) && /[A-Za-z0-9_]/.test(sql[i + 1] ?? '')) {
      let j = i + 1;
      while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j++;
      const token = sql.slice(i, j);
      const bare = token.slice(1);
      if (Object.hasOwn(named, token)) {
        out += serializeSqlLiteral(named[token], dialect);
        boundCount++;
      } else if (Object.hasOwn(named, bare)) {
        out += serializeSqlLiteral(named[bare], dialect);
        boundCount++;
      } else if (ch === '$' && /^\d+$/.test(bare)) {
        const idx = Number(bare) - 1;
        if (idx >= 0 && idx < positional.length) {
          out += serializeSqlLiteral(positional[idx], dialect);
          boundCount++;
        } else {
          out += token;
          missingSet.add(token);
        }
      } else {
        out += token;
        missingSet.add(token);
      }
      i = j - 1;
      continue;
    }

    out += ch;
  }

  return { boundSql: out, boundCount, missing: Array.from(missingSet) };
}
