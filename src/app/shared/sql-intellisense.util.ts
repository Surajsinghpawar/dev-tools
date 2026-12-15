export interface SqlCompletionTableInfo {
  schema?: string;
  name: string;
  columns: Array<{ name: string; type: string; primaryKey?: boolean }>;
}

export type SqlSuggestionKind = 'table' | 'column' | 'keyword' | 'function' | 'snippet';

export interface SqlSuggestionItem {
  label: string;
  kind: SqlSuggestionKind;
  insertText: string;
  detail?: string;
  isSnippet?: boolean;
  sortOrder?: string;
}

export interface SqlCompletionContext {
  prefix: string;
  replaceStart: number;
  replaceEnd: number;
  qualifier?: string;
  clause: 'dot' | 'table' | 'expression';
  referencedTables: string[];
  aliases: Record<string, string>;
  suggestions: SqlSuggestionItem[];
}

const RESERVED_ALIAS_WORDS = new Set([
  'ON',
  'USING',
  'WHERE',
  'GROUP',
  'ORDER',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'JOIN',
  'INNER',
  'LEFT',
  'RIGHT',
  'FULL',
  'CROSS',
  'OUTER',
  'UNION',
  'EXCEPT',
  'INTERSECT',
  'SET',
  'VALUES',
  'SELECT',
  'FROM',
  'INTO',
  'AS',
  'AND',
  'OR',
]);

export const SQL_COMPLETION_KEYWORDS = [
  'SELECT',
  'DISTINCT',
  'FROM',
  'WHERE',
  'INNER JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'ON',
  'AND',
  'OR',
  'NOT',
  'IN',
  'NOT IN',
  'BETWEEN',
  'LIKE',
  'IS NULL',
  'IS NOT NULL',
  'AS',
  'GROUP BY',
  'HAVING',
  'ORDER BY',
  'ASC',
  'DESC',
  'LIMIT',
  'OFFSET',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'UNION',
  'UNION ALL',
  'SHOW TABLES',
  'CREATE TABLE',
  'INSERT INTO',
  'VALUES',
  'UPDATE',
  'DELETE FROM',
] as const;

export const SQL_COMPLETION_FUNCTIONS: Array<{ label: string; insertText: string; detail: string }> = [
  { label: 'COUNT(*)', insertText: 'COUNT(*)', detail: 'Aggregate row count' },
  { label: 'COUNT(col)', insertText: 'COUNT(${1:column})', detail: 'Count non-null values' },
  { label: 'SUM(col)', insertText: 'SUM(${1:column})', detail: 'Aggregate sum' },
  { label: 'AVG(col)', insertText: 'AVG(${1:column})', detail: 'Aggregate average' },
  { label: 'MIN(col)', insertText: 'MIN(${1:column})', detail: 'Minimum value' },
  { label: 'MAX(col)', insertText: 'MAX(${1:column})', detail: 'Maximum value' },
  { label: 'COALESCE(a, b)', insertText: 'COALESCE(${1:expr}, ${2:fallback})', detail: 'First non-null expression' },
  { label: 'UPPER(text)', insertText: 'UPPER(${1:column})', detail: 'Uppercase string' },
  { label: 'LOWER(text)', insertText: 'LOWER(${1:column})', detail: 'Lowercase string' },
  { label: 'TRIM(text)', insertText: 'TRIM(${1:column})', detail: 'Trim surrounding spaces' },
  { label: 'LENGTH(text)', insertText: 'LENGTH(${1:column})', detail: 'String length' },
  { label: 'ROUND(num, d)', insertText: 'ROUND(${1:column}, ${2:2})', detail: 'Round numeric value' },
  { label: 'ABS(num)', insertText: 'ABS(${1:column})', detail: 'Absolute numeric value' },
];

/** Extracts inline CREATE TABLE definitions from the live editor buffer so newly typed tables autocomplete immediately. */
export function extractInlineCreateTables(sql: string): SqlCompletionTableInfo[] {
  const out: SqlCompletionTableInfo[] = [];
  const createRe = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:(?:\[?[A-Za-z_][A-Za-z0-9_]*\]?\.)?\[?([A-Za-z_][A-Za-z0-9_]*)\]?)\s*\(([\s\S]*?)\)\s*(?:;|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = createRe.exec(sql)) !== null) {
    const name = m[1];
    const body = m[2] ?? '';
    const columns: Array<{ name: string; type: string; primaryKey?: boolean }> = [];
    for (const rawPart of body.split(',')) {
      const line = rawPart.trim();
      if (!line || /^(?:PRIMARY|FOREIGN|CONSTRAINT|UNIQUE|CHECK|INDEX|KEY)\b/i.test(line)) continue;
      const colMatch = /^\[?([A-Za-z_][A-Za-z0-9_]*)\]?\s+([A-Za-z0-9_().,\s]+?)(?:\s+(?:NOT\s+NULL|NULL|PRIMARY\s+KEY|UNIQUE|DEFAULT\b.*))?$/i.exec(line);
      if (colMatch) {
        columns.push({
          name: colMatch[1],
          type: colMatch[2].trim().split(/\s+/)[0] || 'TEXT',
          primaryKey: /\bPRIMARY\s+KEY\b/i.test(line),
        });
      }
    }
    if (name) out.push({ name, columns });
  }
  return out;
}

/** Resolves `FROM` / `JOIN` / `UPDATE` / `INTO` table references and optional aliases from SQL text. */
export function extractSqlAliases(sql: string): { aliases: Record<string, string>; tables: string[] } {
  const aliases: Record<string, string> = {};
  const tables: string[] = [];
  const seenTables = new Set<string>();
  const refRe =
    /\b(?:FROM|JOIN|UPDATE|INTO)\s+(?:(?:\[?[A-Za-z_][A-Za-z0-9_]*\]?\.)?\[?([A-Za-z_][A-Za-z0-9_]*)\]?)(?:\s+(?:AS\s+)?([A-Za-z_][A-Za-z0-9_]*))?/gi;
  let m: RegExpExecArray | null;
  while ((m = refRe.exec(sql)) !== null) {
    const tableName = m[1];
    const rawAlias = m[2];
    if (!seenTables.has(tableName.toLowerCase())) {
      seenTables.add(tableName.toLowerCase());
      tables.push(tableName);
    }
    if (rawAlias && !RESERVED_ALIAS_WORDS.has(rawAlias.toUpperCase())) {
      aliases[rawAlias.toLowerCase()] = tableName;
    }
  }
  return { aliases, tables };
}

/** Merges context provider tables with inline CREATE TABLE definitions (deduplicating by table name). */
export function mergeCompletionTables(
  sql: string,
  providerTables: readonly SqlCompletionTableInfo[]
): SqlCompletionTableInfo[] {
  const byKey = new Map<string, SqlCompletionTableInfo>();
  for (const tbl of providerTables) {
    byKey.set(`${tbl.schema?.toLowerCase() ?? ''}:${tbl.name.toLowerCase()}`, tbl);
  }
  for (const inlineTbl of extractInlineCreateTables(sql)) {
    const key = `:${inlineTbl.name.toLowerCase()}`;
    if (!byKey.has(key)) {
      byKey.set(key, inlineTbl);
    }
  }
  return Array.from(byKey.values());
}

/** Computes context-aware SQL autocomplete suggestions for Monaco and fallback textarea editors. */
export function computeSqlSuggestions(
  sql: string,
  cursorOffset: number,
  providerTables: readonly SqlCompletionTableInfo[]
): SqlCompletionContext {
  const safeOffset = Math.max(0, Math.min(cursorOffset, sql.length));
  const before = sql.slice(0, safeOffset);
  const allTables = mergeCompletionTables(sql, providerTables);
  const tableByLower = new Map(allTables.map(t => [t.name.toLowerCase(), t]));

  // Active statement slice (after last semicolon) so aliases stay scoped cleanly
  const lastSemi = before.lastIndexOf(';');
  const stmtScope = lastSemi >= 0 ? sql.slice(lastSemi + 1) : sql;
  const { aliases, tables: referencedTables } = extractSqlAliases(stmtScope);

  // 1. Check `qualifier.partial` pattern
  const dotMatch = /([A-Za-z_][A-Za-z0-9_]*)\.\s*([A-Za-z0-9_]*)$/.exec(before);
  if (dotMatch) {
    const qualifier = dotMatch[1];
    const prefix = dotMatch[2] ?? '';
    const replaceStart = safeOffset - prefix.length;
    const resolvedName = aliases[qualifier.toLowerCase()] ?? qualifier;
    const matchedTbl = tableByLower.get(resolvedName.toLowerCase());
    const prefixLower = prefix.toLowerCase();

    const suggestions: SqlSuggestionItem[] = [];
    const targetTables = matchedTbl ? [matchedTbl] : allTables;
    for (const tbl of targetTables) {
      for (const col of tbl.columns) {
        if (prefixLower && !col.name.toLowerCase().includes(prefixLower)) continue;
        suggestions.push({
          label: col.name,
          kind: 'column',
          insertText: col.name,
          detail: `${tbl.name}.${col.name} (${col.type}${col.primaryKey ? ' PK' : ''})`,
          sortOrder: `0_${col.name.toLowerCase()}`,
        });
      }
    }

    return {
      prefix,
      replaceStart,
      replaceEnd: safeOffset,
      qualifier,
      clause: 'dot',
      referencedTables,
      aliases,
      suggestions,
    };
  }

  const wordMatch = /([A-Za-z_][A-Za-z0-9_]*)$/.exec(before);
  const prefix = wordMatch ? wordMatch[1] : '';
  const replaceStart = safeOffset - prefix.length;
  const prefixLower = prefix.toLowerCase();
  const beforeWord = before.slice(0, replaceStart);

  // 2. Check table-expecting clause (`FROM `, `JOIN `, `INTO `, `UPDATE `, `TABLE `)
  const isTableClause = /\b(?:FROM|JOIN|INTO|UPDATE|TABLE)\s+(?:[A-Za-z_][A-Za-z0-9_]*,\s*)*$/i.test(beforeWord);
  const suggestions: SqlSuggestionItem[] = [];
  const seenLabels = new Set<string>();

  const pushUnique = (item: SqlSuggestionItem) => {
    const k = `${item.kind}:${item.label.toLowerCase()}`;
    if (seenLabels.has(k)) return;
    seenLabels.add(k);
    suggestions.push(item);
  };

  if (isTableClause) {
    for (const tbl of allTables) {
      if (prefixLower && !tbl.name.toLowerCase().includes(prefixLower)) continue;
      const qual = tbl.schema ? `${tbl.schema}.${tbl.name}` : tbl.name;
      pushUnique({
        label: qual,
        kind: 'table',
        insertText: tbl.schema ? `[${tbl.schema}].[${tbl.name}]` : tbl.name,
        detail: `Table (${tbl.columns.length} cols)`,
        sortOrder: `0_${tbl.name.toLowerCase()}`,
      });
    }
    return {
      prefix,
      replaceStart,
      replaceEnd: safeOffset,
      clause: 'table',
      referencedTables,
      aliases,
      suggestions,
    };
  }

  // 3. Expression / statement context: prioritize referenced tables' columns, then tables, keywords, functions
  const refSet = new Set(referencedTables.map(t => t.toLowerCase()));
  const orderedTables = [
    ...allTables.filter(t => refSet.has(t.name.toLowerCase())),
    ...allTables.filter(t => !refSet.has(t.name.toLowerCase())),
  ];

  const aliasForTable = new Map<string, string>();
  for (const [al, tName] of Object.entries(aliases)) {
    aliasForTable.set(tName.toLowerCase(), al);
  }

  for (const tbl of orderedTables) {
    const inScope = refSet.has(tbl.name.toLowerCase());
    const alias = aliasForTable.get(tbl.name.toLowerCase());
    const colPrefix = inScope && orderedTables.filter(t => refSet.has(t.name.toLowerCase())).length > 1 ? `${alias ?? tbl.name}.` : '';
    for (const col of tbl.columns) {
      const insertText = `${colPrefix}${col.name}`;
      if (
        prefixLower &&
        !col.name.toLowerCase().includes(prefixLower) &&
        !tbl.name.toLowerCase().includes(prefixLower)
      ) {
        continue;
      }
      pushUnique({
        label: colPrefix ? `${colPrefix}${col.name}` : `${col.name} (${tbl.name})`,
        kind: 'column',
        insertText,
        detail: `${tbl.name}.${col.name} · ${col.type}${col.primaryKey ? ' PK' : ''}`,
        sortOrder: `${inScope ? '0' : '2'}_${col.name.toLowerCase()}`,
      });
    }
  }

  for (const tbl of allTables) {
    const qual = tbl.schema ? `${tbl.schema}.${tbl.name}` : tbl.name;
    if (prefixLower && !qual.toLowerCase().includes(prefixLower)) continue;
    pushUnique({
      label: qual,
      kind: 'table',
      insertText: tbl.schema ? `[${tbl.schema}].[${tbl.name}]` : tbl.name,
      detail: `Table (${tbl.columns.length} cols)`,
      sortOrder: `1_${tbl.name.toLowerCase()}`,
    });
  }

  for (const fn of SQL_COMPLETION_FUNCTIONS) {
    if (prefixLower && !fn.label.toLowerCase().includes(prefixLower)) continue;
    pushUnique({
      label: fn.label,
      kind: 'function',
      insertText: fn.insertText,
      isSnippet: fn.insertText.includes('${'),
      detail: fn.detail,
      sortOrder: `3_${fn.label.toLowerCase()}`,
    });
  }

  for (const kw of SQL_COMPLETION_KEYWORDS) {
    if (prefixLower && !kw.toLowerCase().includes(prefixLower)) continue;
    pushUnique({
      label: kw,
      kind: 'keyword',
      insertText: kw,
      detail: 'SQL keyword',
      sortOrder: `4_${kw.toLowerCase()}`,
    });
  }

  return {
    prefix,
    replaceStart,
    replaceEnd: safeOffset,
    clause: 'expression',
    referencedTables,
    aliases,
    suggestions,
  };
}
