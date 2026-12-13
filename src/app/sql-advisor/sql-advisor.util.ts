import { DbSchemaModel, DbSqlDialect, parseSqlDdlToSchema } from '../schema-designer/db-schema.util';
import { quoteSqlIdent } from '../sql-tools/sql-tools.util';

export type SqlFindingSeverity = 'critical' | 'high' | 'warn' | 'info';
export type SqlFindingCategory = 'index' | 'sargability' | 'security' | 'safety' | 'stored-proc' | 'performance';

export interface SqlAdvisorFinding {
  id: string;
  severity: SqlFindingSeverity;
  category: SqlFindingCategory;
  line: number;
  title: string;
  detail: string;
  snippet?: string;
  fixHint: string;
  rewrittenExample?: string;
}

export interface RecommendedIndex {
  id: string;
  tableName: string;
  indexName: string;
  keyColumns: string[];
  includeColumns: string[];
  reason: string;
  alreadyCovered: boolean;
  ddl: string;
}

export interface TableCoverageRow {
  tableName: string;
  columnCount: number;
  existingIndexes: number;
  queriedColumns: string[];
  uncoveredFilterCols: string[];
  missingFkIndexes: string[];
}

export interface SqlAdvisorReport {
  dialect: DbSqlDialect;
  healthScore: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  schemaTablesCount: number;
  findings: SqlAdvisorFinding[];
  recommendedIndexes: RecommendedIndex[];
  tableCoverage: TableCoverageRow[];
  indexMigrationScript: string;
  suggestedRewriteScript: string;
  counts: {
    critical: number;
    high: number;
    warn: number;
    info: number;
    missingIndexes: number;
  };
  parseError?: string;
}

export interface SqlAdvisorPreset {
  id: string;
  label: string;
  dialect: DbSqlDialect;
  description: string;
  ddl: string;
  sql: string;
}

const SEVERITY_ORDER: Record<SqlFindingSeverity, number> = {
  critical: 0,
  high: 1,
  warn: 2,
  info: 3,
};

const SEVERITY_PENALTY: Record<SqlFindingSeverity, number> = {
  critical: 22,
  high: 12,
  warn: 6,
  info: 1,
};

function stripSqlCommentsAndStrings(sql: string): string {
  return sql
    .replace(/--[^\r\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ');
}

function lineNumberAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text[i] === '\n') line++;
  }
  return line;
}

function normalizeColRef(raw: string): { tableAlias?: string; colName: string } {
  const clean = raw.replace(/["`[\]]/g, '').trim();
  const dot = clean.lastIndexOf('.');
  if (dot > 0) {
    return {
      tableAlias: clean.slice(0, dot).toLowerCase(),
      colName: clean.slice(dot + 1).toLowerCase(),
    };
  }
  return { colName: clean.toLowerCase() };
}

function extractAliasToTableMap(sqlClean: string, schema: DbSchemaModel): Map<string, string> {
  const map = new Map<string, string>();
  const validTables = new Map(schema.tables.map(t => [t.name.toLowerCase(), t.name]));

  for (const t of schema.tables) {
    map.set(t.name.toLowerCase(), t.name);
  }

  const fromJoinRe = /\b(?:FROM|JOIN|UPDATE|DELETE\s+FROM)\s+(?:["`[]?[A-Za-z0-9_]+["`\]]?\.)?(["`[]?[A-Za-z0-9_]+["`\]]?)(?:\s+(?:AS\s+)?([A-Za-z0-9_]+))?/gi;
  let m: RegExpExecArray | null;
  while ((m = fromJoinRe.exec(sqlClean)) !== null) {
    const rawTbl = m[1].replace(/["`[\]]/g, '');
    const alias = m[2];
    const resolved = validTables.get(rawTbl.toLowerCase()) ?? rawTbl;
    map.set(rawTbl.toLowerCase(), resolved);
    if (alias && !/^(WHERE|ON|SET|JOIN|LEFT|RIGHT|INNER|OUTER|CROSS|GROUP|ORDER|HAVING|UNION|VALUES)$/i.test(alias)) {
      map.set(alias.toLowerCase(), resolved);
    }
  }
  return map;
}

function isColumnLeadingIndexed(tableName: string, colName: string, schema: DbSchemaModel): boolean {
  const tbl = schema.tables.find(t => t.name.toLowerCase() === tableName.toLowerCase());
  if (!tbl) return false;
  const col = tbl.columns.find(c => c.name.toLowerCase() === colName.toLowerCase());
  if (col && (col.primaryKey || col.unique)) return true;
  return tbl.indexes.some(idx => idx.columns[0]?.toLowerCase() === colName.toLowerCase());
}

function indexCoversColumns(tableName: string, cols: string[], schema: DbSchemaModel): boolean {
  if (cols.length === 0) return true;
  const tbl = schema.tables.find(t => t.name.toLowerCase() === tableName.toLowerCase());
  if (!tbl) return false;
  if (cols.length === 1) {
    return isColumnLeadingIndexed(tableName, cols[0], schema);
  }
  return tbl.indexes.some(idx =>
    cols.every((c, i) => idx.columns[i]?.toLowerCase() === c.toLowerCase())
  );
}

function buildCreateIndexDdl(
  tableName: string,
  keyCols: string[],
  includeCols: string[],
  dialect: DbSqlDialect
): { indexName: string; ddl: string } {
  const cleanKeys = keyCols.map(c => quoteSqlIdent(c, dialect)).join(', ');
  const safeIdxSuffix = keyCols.map(c => c.replace(/[^A-Za-z0-9_]/g, '')).join('_');
  const indexName = `idx_${tableName.toLowerCase()}_${safeIdxSuffix}`.slice(0, 60);
  const qTbl = quoteSqlIdent(tableName, dialect);
  const qIdx = quoteSqlIdent(indexName, dialect);

  let ddl = `CREATE INDEX ${qIdx} ON ${qTbl} (${cleanKeys})`;
  if (includeCols.length > 0 && (dialect === 'tsql' || dialect === 'postgres')) {
    const qInc = includeCols.map(c => quoteSqlIdent(c, dialect)).join(', ');
    ddl += ` INCLUDE (${qInc})`;
  }
  ddl += ';';
  return { indexName, ddl };
}

function generateRewrittenQuery(sql: string, dialect: DbSqlDialect): string {
  let out = sql.trim();
  if (!out) return '-- Provide a SQL query or stored procedure to inspect.';

  // Rewrite YEAR(col) = YYYY -> half-open date range
  out = out.replace(
    /\bYEAR\(\s*([A-Za-z0-9_.\[\]"`]+)\s*\)\s*=\s*(\d{4})\b/gi,
    (_m, col: string, yrStr: string) => {
      const yr = Number(yrStr);
      return `${col} >= '${yr}-01-01' AND ${col} < '${yr + 1}-01-01'`;
    }
  );

  // Rewrite NOT IN (SELECT x FROM ...) hint comment
  if (/\bNOT\s+IN\s*\(\s*SELECT\b/i.test(out)) {
    out = `-- Tip: Consider rewriting NOT IN (SELECT ...) to NOT EXISTS (...) for NULL safety.\n${out}`;
  }

  // Add SET NOCOUNT ON suggestion for T-SQL CREATE PROCEDURE
  if (dialect === 'tsql' && /\bCREATE\s+(?:OR\s+ALTER\s+)?PROC(?:EDURE)?\b/i.test(out) && !/\bSET\s+NOCOUNT\s+ON\b/i.test(out)) {
    out = out.replace(/\bAS\b/i, 'AS\n  SET NOCOUNT ON;');
  }

  return out;
}

export function analyzeSqlAdvisor(options: {
  ddl?: string;
  sql: string;
  dialect?: DbSqlDialect;
}): SqlAdvisorReport {
  const dialect: DbSqlDialect = options.dialect ?? 'tsql';
  const ddlRaw = options.ddl ?? '';
  const sqlRaw = options.sql ?? '';
  const findings: SqlAdvisorFinding[] = [];

  let schema: DbSchemaModel = { tables: [], relations: [] };
  let parseError: string | undefined;

  if (ddlRaw.trim()) {
    try {
      schema = parseSqlDdlToSchema(ddlRaw);
    } catch (e) {
      parseError = e instanceof Error ? e.message : 'Unable to parse CREATE TABLE DDL.';
    }
  }

  const sqlClean = stripSqlCommentsAndStrings(sqlRaw);
  const aliasMap = extractAliasToTableMap(sqlClean, schema);
  const firstTable = schema.tables[0]?.name ?? Array.from(aliasMap.values())[0] ?? 'target_table';

  const filterColsByTable = new Map<string, Set<string>>();
  const sortColsByTable = new Map<string, Set<string>>();
  const selectColsByTable = new Map<string, Set<string>>();

  const addTableCol = (map: Map<string, Set<string>>, aliasOrUnqualified: string | undefined, colName: string) => {
    if (!colName || /^(null|true|false|and|or|not|select|from|where)$/i.test(colName)) return;
    let resolvedTable = firstTable;
    if (aliasOrUnqualified) {
      resolvedTable = aliasMap.get(aliasOrUnqualified.toLowerCase()) ?? aliasOrUnqualified;
    } else if (schema.tables.length > 0) {
      const owner = schema.tables.find(t => t.columns.some(c => c.name.toLowerCase() === colName.toLowerCase()));
      if (owner) resolvedTable = owner.name;
    }
    const set = map.get(resolvedTable) ?? new Set<string>();
    set.add(colName);
    map.set(resolvedTable, set);
  };

  // 1. SELECT * detection
  const selectStarRe = /\bSELECT\s+(?:TOP\s+\d+\s+)?(?:DISTINCT\s+)?\*/gi;
  let m: RegExpExecArray | null;
  while ((m = selectStarRe.exec(sqlClean)) !== null) {
    findings.push({
      id: `selstar-${findings.length}`,
      severity: 'warn',
      category: 'performance',
      line: lineNumberAt(sqlClean, m.index),
      title: 'SELECT * prevents covering index optimization',
      detail: 'Returning all columns forces Key Lookups / Clustered Table Scans and breaks downstream schema evolution.',
      snippet: m[0],
      fixHint: 'Project only the explicit columns needed by the caller so covering INCLUDE indexes can satisfy reads.',
    });
  }

  // 2. Non-SARGable function wrapping columns in WHERE/ON
  const nonSargFnRe = /\b(YEAR|MONTH|DAY|LOWER|UPPER|LTRIM|RTRIM|TRIM|COALESCE|ISNULL|SUBSTRING|CONVERT|CAST|DATEPART)\s*\(\s*([A-Za-z0-9_.\[\]"`]+)\s*(?:,[^)]*)?\)\s*(=|<>|!=|>=?|<=?|LIKE|IN)/gi;
  while ((m = nonSargFnRe.exec(sqlClean)) !== null) {
    const fnName = m[1].toUpperCase();
    const rawCol = m[2];
    const line = lineNumberAt(sqlClean, m.index);
    const { tableAlias, colName } = normalizeColRef(rawCol);
    addTableCol(filterColsByTable, tableAlias, colName);

    const rewritten =
      fnName === 'YEAR'
        ? `${rawCol} >= '2026-01-01' AND ${rawCol} < '2027-01-01'`
        : fnName === 'LOWER' || fnName === 'UPPER'
          ? `Use a case-insensitive collation or persisted computed/functional index on ${fnName}(${rawCol})`
          : `Avoid wrapping ${rawCol} inside ${fnName}(...) in WHERE predicates`;

    findings.push({
      id: `nonsarg-fn-${findings.length}`,
      severity: 'high',
      category: 'sargability',
      line,
      title: `Non-SARGable predicate: ${fnName}(${rawCol})`,
      detail: `Wrapping indexed column ${rawCol} inside ${fnName}() blocks B-Tree Index Seek and degrades the query to an Index/Table Scan.`,
      snippet: m[0],
      fixHint: `Rewrite the predicate to compare ${rawCol} directly against a transformed constant or range.`,
      rewrittenExample: rewritten,
    });
  }

  // 3. Leading wildcard LIKE '%...'
  const likeWildcardRe = /([A-Za-z0-9_.\[\]"`]+)\s+LIKE\s+N?'%[^']*'/gi;
  while ((m = likeWildcardRe.exec(sqlClean)) !== null) {
    findings.push({
      id: `like-wild-${findings.length}`,
      severity: 'high',
      category: 'sargability',
      line: lineNumberAt(sqlClean, m.index),
      title: `Leading wildcard in LIKE prevents B-Tree seek`,
      detail: `Pattern on ${m[1]} starts with '%', forcing a full scan of every row.`,
      snippet: m[0],
      fixHint:
        dialect === 'postgres'
          ? `Use prefix match ('term%'), Full-Text Search (tsvector), or a pg_trgm GIN index.`
          : `Use prefix match ('term%') where possible, or Full-Text Indexing (CONTAINS).`,
    });
  }

  // 4. Arithmetic on column before comparison (WHERE price * 1.1 > 100)
  const mathLeftRe = /\bWHERE[\s\S]{0,120}?([A-Za-z0-9_.\[\]"`]+)\s*([+\-*/])\s*\d+(?:\.\d+)?\s*(=|>=?|<=?|<>)/gi;
  while ((m = mathLeftRe.exec(sqlClean)) !== null) {
    findings.push({
      id: `math-left-${findings.length}`,
      severity: 'high',
      category: 'sargability',
      line: lineNumberAt(sqlClean, m.index),
      title: `Arithmetic expression on column (${m[1]} ${m[2]} ...) blocks Index Seek`,
      detail: `Computing on column ${m[1]} on the left-hand side of ${m[3]} disables index seek usage.`,
      snippet: `${m[1]} ${m[2]} ... ${m[3]} ...`,
      fixHint: `Move arithmetic to the constant/parameter side so ${m[1]} stands alone.`,
    });
  }

  // 5. UPDATE / DELETE without WHERE clause
  const dmlBlockRe = /(?:^|;)\s*(UPDATE\s+[^\s;]+[\s\S]*?|DELETE\s+(?:FROM\s+)?[^\s;]+[\s\S]*?)(?=;|$)/gi;
  while ((m = dmlBlockRe.exec(sqlClean)) !== null) {
    const stmt = m[1];
    if (!/\bWHERE\b/i.test(stmt)) {
      const verb = stmt.trim().split(/\s+/)[0].toUpperCase();
      findings.push({
        id: `dml-nowhere-${findings.length}`,
        severity: 'critical',
        category: 'safety',
        line: lineNumberAt(sqlClean, m.index),
        title: `${verb} statement without WHERE clause`,
        detail: `Executing ${verb} with no WHERE filter mutates or deletes EVERY row in the table.`,
        snippet: stmt.trim().slice(0, 90),
        fixHint: `Add an explicit WHERE filter (and wrap bulk mutations inside BEGIN TRANSACTION / ROLLBACK check).`,
      });
    }
  }

  // 6. Dynamic SQL Injection risk: EXEC(@sql) / sp_executesql with string concatenation
  const dynSqlRe = /\b(?:EXEC(?:UTE)?\s*\(\s*@|\bEXECUTE\s+IMMEDIATE\b|\bSET\s+@[A-Za-z0-9_]+\s*=\s*['"][^'"]*['"]\s*\+\s*@)/gi;
  while ((m = dynSqlRe.exec(sqlClean)) !== null) {
    findings.push({
      id: `dynsql-${findings.length}`,
      severity: 'critical',
      category: 'security',
      line: lineNumberAt(sqlClean, m.index),
      title: 'Dynamic SQL concatenation risk (SQL Injection & plan bloat)',
      detail: 'Concatenating variables directly into EXEC(@sql) or EXECUTE IMMEDIATE exposes SQL injection vectors and prevents query plan reuse.',
      snippet: m[0],
      fixHint:
        dialect === 'postgres'
          ? 'Use parameterized EXECUTE ... USING $1, $2 or format(%I) for identifiers.'
          : 'Switch to sys.sp_executesql @sql, N\'@param ...\', @param = @val with strongly typed parameters.',
    });
  }

  // 7. NOT IN (SELECT ...) nullable trap
  const notInSubRe = /\bNOT\s+IN\s*\(\s*SELECT\b/gi;
  while ((m = notInSubRe.exec(sqlClean)) !== null) {
    findings.push({
      id: `notin-${findings.length}`,
      severity: 'high',
      category: 'safety',
      line: lineNumberAt(sqlClean, m.index),
      title: 'NOT IN (SELECT ...) fails silently when subquery yields NULL',
      detail: 'If the subquery returns even one NULL value, NOT IN evaluates every row to UNKNOWN and returns zero rows.',
      snippet: m[0],
      fixHint: 'Replace with NOT EXISTS (SELECT 1 FROM ... WHERE ...) or LEFT JOIN ... WHERE key IS NULL.',
      rewrittenExample: 'WHERE NOT EXISTS (SELECT 1 FROM child c WHERE c.parent_id = p.id)',
    });
  }

  // 8. Cursor / RBAR loop detection
  const cursorRe = /\bDECLARE\s+[A-Za-z0-9_]+\s+(?:LOCAL\s+|FAST_FORWARD\s+)*CURSOR\b/gi;
  while ((m = cursorRe.exec(sqlClean)) !== null) {
    findings.push({
      id: `cursor-${findings.length}`,
      severity: 'warn',
      category: 'stored-proc',
      line: lineNumberAt(sqlClean, m.index),
      title: 'Row-by-row CURSOR (RBAR) loop detected',
      detail: 'Cursors hold locks longer and process rows sequentially instead of leveraging set-based engine plans.',
      snippet: m[0],
      fixHint: 'Rewrite with set-based UPDATE/MERGE/CTE operations; if unavoidable in T-SQL, add LOCAL FAST_FORWARD READ_ONLY.',
    });
  }

  // 9. Stored procedure hygiene checks (SET NOCOUNT ON, NOLOCK)
  if (/\bCREATE\s+(?:OR\s+ALTER\s+)?PROC(?:EDURE)?\b/i.test(sqlClean) && dialect === 'tsql') {
    if (!/\bSET\s+NOCOUNT\s+ON\b/i.test(sqlClean)) {
      findings.push({
        id: `nocount-${findings.length}`,
        severity: 'info',
        category: 'stored-proc',
        line: 1,
        title: 'Stored procedure missing SET NOCOUNT ON',
        detail: 'Without SET NOCOUNT ON, SQL Server sends extra DONE_IN_PROC row-count packets after every internal statement.',
        fixHint: 'Add SET NOCOUNT ON; right at the top of the procedure body.',
      });
    }
    if (!/\bBEGIN\s+TRY\b/i.test(sqlClean) && /\b(INSERT|UPDATE|DELETE|MERGE)\b/i.test(sqlClean)) {
      findings.push({
        id: `trycatch-${findings.length}`,
        severity: 'warn',
        category: 'stored-proc',
        line: 1,
        title: 'Mutating stored procedure lacks TRY...CATCH error guard',
        detail: 'Write procedures without TRY...CATCH / XACT_STATE() rollback risk leaving partial transactions open on failure.',
        fixHint: 'Wrap multi-step writes in BEGIN TRY ... COMMIT ... END TRY BEGIN CATCH ... ROLLBACK; THROW; END CATCH.',
      });
    }
  }

  if (/\bWITH\s*\(\s*NOLOCK\s*\)/i.test(sqlClean)) {
    findings.push({
      id: `nolock-${findings.length}`,
      severity: 'warn',
      category: 'safety',
      line: 1,
      title: 'WITH (NOLOCK) permits dirty/phantom reads & page-split errors',
      detail: 'NOLOCK reads uncommitted data and can skip or double-count rows during concurrent page splits.',
      fixHint: 'Enable READ_COMMITTED_SNAPSHOT (RCSI) on the database instead of sprinkling NOLOCK hints.',
    });
  }

  // 10. Collect WHERE / JOIN / ORDER BY / GROUP BY columns for Index Advisor
  const eqFilterRe = /\b(?:WHERE|AND|ON)\s+([A-Za-z0-9_.\[\]"`]+)\s*(?:=|IN\b|>=?|<=?|BETWEEN)/gi;
  while ((m = eqFilterRe.exec(sqlClean)) !== null) {
    const { tableAlias, colName } = normalizeColRef(m[1]);
    addTableCol(filterColsByTable, tableAlias, colName);
  }

  const orderGroupRe = /\b(?:ORDER|GROUP)\s+BY\s+([A-Za-z0-9_.\[\]"`]+(?:\s*,\s*[A-Za-z0-9_.\[\]"`]+)*)/gi;
  while ((m = orderGroupRe.exec(sqlClean)) !== null) {
    for (const part of m[1].split(',')) {
      const cleaned = part.replace(/\b(ASC|DESC)\b/gi, '').trim();
      if (!cleaned) continue;
      const { tableAlias, colName } = normalizeColRef(cleaned);
      addTableCol(sortColsByTable, tableAlias, colName);
    }
  }

  // Extract simple SELECT projection columns for INCLUDE suggestions
  const selProjRe = /\bSELECT\s+(?:TOP\s+\d+\s+)?(?:DISTINCT\s+)?([\s\S]{1,220}?)\bFROM\b/gi;
  while ((m = selProjRe.exec(sqlClean)) !== null) {
    const body = m[1];
    if (body.includes('*')) continue;
    for (const piece of body.split(',')) {
      const noAlias = piece.trim().split(/\s+AS\s+/i)[0].trim();
      if (!/^[A-Za-z0-9_.\[\]"`]+$/.test(noAlias)) continue;
      const { tableAlias, colName } = normalizeColRef(noAlias);
      addTableCol(selectColsByTable, tableAlias, colName);
    }
  }

  // Missing FK indexes from DDL relations
  const recommendedIndexes: RecommendedIndex[] = [];
  const seenIdxKeys = new Set<string>();
  const tableById = new Map(schema.tables.map(t => [t.id, t]));
  const missingFksByTable = new Map<string, string[]>();

  for (const rel of schema.relations) {
    const child = tableById.get(rel.fromTableId);
    const col = child?.columns.find(c => c.id === rel.fromColumnId);
    if (!child || !col) continue;
    if (!isColumnLeadingIndexed(child.name, col.name, schema)) {
      const list = missingFksByTable.get(child.name) ?? [];
      list.push(col.name);
      missingFksByTable.set(child.name, list);

      const key = `${child.name.toLowerCase()}:${col.name.toLowerCase()}`;
      if (!seenIdxKeys.has(key)) {
        seenIdxKeys.add(key);
        const { indexName, ddl } = buildCreateIndexDdl(child.name, [col.name], [], dialect);
        recommendedIndexes.push({
          id: `idx-fk-${recommendedIndexes.length}`,
          tableName: child.name,
          indexName,
          keyColumns: [col.name],
          includeColumns: [],
          reason: `Unindexed Foreign Key ${child.name}.${col.name} slows parent deletes/updates and child JOINs.`,
          alreadyCovered: false,
          ddl,
        });
        findings.push({
          id: `fk-idx-${findings.length}`,
          severity: 'high',
          category: 'index',
          line: 1,
          title: `Missing Foreign Key index on ${child.name}.${col.name}`,
          detail: `Foreign key ${child.name}.${col.name} has no leading index in CREATE TABLE DDL, risking lock escalation and slow JOINs.`,
          fixHint: `Add ${ddl}`,
        });
      }
    }
  }

  // Recommend composite indexes per table for filter + sort + INCLUDE
  const allQueriedTables = new Set<string>([
    ...filterColsByTable.keys(),
    ...sortColsByTable.keys(),
    ...schema.tables.map(t => t.name),
  ]);

  const tableCoverage: TableCoverageRow[] = [];

  for (const tblName of allQueriedTables) {
    const schemaTbl = schema.tables.find(t => t.name.toLowerCase() === tblName.toLowerCase());
    const validColSet = schemaTbl ? new Set(schemaTbl.columns.map(c => c.name.toLowerCase())) : null;

    const rawFilters = Array.from(filterColsByTable.get(tblName) ?? []).filter(
      c => !validColSet || validColSet.has(c.toLowerCase())
    );
    const rawSorts = Array.from(sortColsByTable.get(tblName) ?? []).filter(
      c => (!validColSet || validColSet.has(c.toLowerCase())) && !rawFilters.includes(c)
    );
    const keyCols = [...rawFilters, ...rawSorts].slice(0, 4);
    const includes = Array.from(selectColsByTable.get(tblName) ?? [])
      .filter(c => (!validColSet || validColSet.has(c.toLowerCase())) && !keyCols.includes(c))
      .slice(0, 5);

    const uncovered = rawFilters.filter(c => !isColumnLeadingIndexed(tblName, c, schema));

    if (schemaTbl || rawFilters.length > 0 || rawSorts.length > 0) {
      tableCoverage.push({
        tableName: tblName,
        columnCount: schemaTbl?.columns.length ?? 0,
        existingIndexes: schemaTbl?.indexes.length ?? 0,
        queriedColumns: [...rawFilters, ...rawSorts],
        uncoveredFilterCols: uncovered,
        missingFkIndexes: missingFksByTable.get(tblName) ?? [],
      });
    }

    if (keyCols.length > 0) {
      const covered = schemaTbl ? indexCoversColumns(tblName, keyCols, schema) : false;
      const sig = `${tblName.toLowerCase()}:${keyCols.join(',').toLowerCase()}`;
      if (!covered && !seenIdxKeys.has(sig)) {
        seenIdxKeys.add(sig);
        const { indexName, ddl } = buildCreateIndexDdl(tblName, keyCols, includes, dialect);
        recommendedIndexes.push({
          id: `idx-q-${recommendedIndexes.length}`,
          tableName: tblName,
          indexName,
          keyColumns: keyCols,
          includeColumns: includes,
          reason:
            rawSorts.length > 0
              ? `Supports WHERE (${rawFilters.join(', ') || 'filter'}) and eliminates Sort spill for ORDER/GROUP BY (${rawSorts.join(', ')}).`
              : `Covers WHERE/JOIN filter column(s): ${keyCols.join(', ')}.`,
          alreadyCovered: false,
          ddl,
        });
      }
    }
  }

  findings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const rawPenalty =
    findings.reduce((sum, f) => sum + SEVERITY_PENALTY[f.severity], 0) +
    recommendedIndexes.length * 4;
  const healthScore = sqlRaw.trim() ? Math.max(5, Math.min(100, 100 - rawPenalty)) : 100;
  const grade: SqlAdvisorReport['grade'] =
    healthScore >= 90 ? 'A' : healthScore >= 75 ? 'B' : healthScore >= 60 ? 'C' : healthScore >= 40 ? 'D' : 'F';

  const indexMigrationScript =
    recommendedIndexes.length > 0
      ? [
          `-- Recommended Index Migration Script (${dialect.toUpperCase()})`,
          ...recommendedIndexes.map(ix => `-- ${ix.reason}\n${ix.ddl}`),
        ].join('\n\n')
      : `-- No missing indexes detected for the provided schema & query (${dialect.toUpperCase()}).`;

  const suggestedRewriteScript = generateRewrittenQuery(sqlRaw, dialect);

  return {
    dialect,
    healthScore,
    grade,
    schemaTablesCount: schema.tables.length,
    findings,
    recommendedIndexes,
    tableCoverage,
    indexMigrationScript,
    suggestedRewriteScript,
    counts: {
      critical: findings.filter(f => f.severity === 'critical').length,
      high: findings.filter(f => f.severity === 'high').length,
      warn: findings.filter(f => f.severity === 'warn').length,
      info: findings.filter(f => f.severity === 'info').length,
      missingIndexes: recommendedIndexes.length,
    },
    parseError,
  };
}

export const SQL_ADVISOR_PRESETS: SqlAdvisorPreset[] = [
  {
    id: 'tsql-order-proc',
    label: 'T-SQL Order Search Proc (Non-SARGable + Injection)',
    dialect: 'tsql',
    description: 'Procedure with dynamic EXEC concatenation, YEAR(created_at), SELECT *, missing FK index, and missing SET NOCOUNT ON.',
    ddl: `CREATE TABLE customers (
  id BIGINT PRIMARY KEY,
  email VARCHAR(255) NOT NULL
);

CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id),
  status VARCHAR(32) NOT NULL,
  total_cents INT NOT NULL,
  created_at DATETIME2 NOT NULL
);`,
    sql: `CREATE OR ALTER PROCEDURE dbo.sp_SearchOrders
  @Status VARCHAR(32),
  @Year INT,
  @SortCol NVARCHAR(64)
AS
BEGIN
  DECLARE @sql NVARCHAR(MAX);
  SET @sql = 'SELECT * FROM orders o WHERE o.status = ''' + @Status + ''' ORDER BY ' + @SortCol;
  EXEC(@sql);

  SELECT *
  FROM orders o
  WHERE o.status = @Status
    AND YEAR(o.created_at) = @Year
  ORDER BY o.created_at DESC;
END`,
  },
  {
    id: 'pg-ledger-analytics',
    label: 'PostgreSQL Ledger Query (Missing Composite Index)',
    dialect: 'postgres',
    description: 'High-volume analytical filter combining equality, leading wildcard LIKE, and ORDER BY without supporting composite index.',
    ddl: `CREATE TABLE tenants (
  id UUID PRIMARY KEY,
  slug VARCHAR(80) UNIQUE NOT NULL
);

CREATE TABLE invoices (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  customer_email VARCHAR(255) NOT NULL,
  status VARCHAR(24) NOT NULL,
  amount_cents BIGINT NOT NULL,
  issued_at TIMESTAMP NOT NULL
);`,
    sql: `SELECT i.id, i.amount_cents, i.issued_at
FROM invoices i
JOIN tenants t ON t.id = i.tenant_id
WHERE i.status = 'overdue'
  AND LOWER(i.customer_email) = 'billing@acme.io'
  AND i.customer_email LIKE '%@acme.io'
ORDER BY i.issued_at DESC;`,
  },
  {
    id: 'dml-hazard-audit',
    label: 'DML Safety Audit (Missing WHERE + NOT IN + Cursor)',
    dialect: 'tsql',
    description: 'Catches unguarded UPDATE without WHERE, NULL-unsafe NOT IN subquery, and RBAR CURSOR loop.',
    ddl: `CREATE TABLE accounts (
  id INT PRIMARY KEY,
  tier VARCHAR(20) NOT NULL,
  balance DECIMAL(12,2) NOT NULL
);

CREATE TABLE suspended_ids (
  account_id INT NULL
);`,
    sql: `SELECT id, balance
FROM accounts
WHERE id NOT IN (SELECT account_id FROM suspended_ids);

DECLARE acc_cursor CURSOR FOR SELECT id FROM accounts;
UPDATE accounts SET tier = 'legacy';`,
  },
];
