export type SqlKeywordCase = 'upper' | 'lower' | 'preserve';
export type SqlIndentStyle = '2' | '4' | 'tab';
export type SqlStringExportFormat =
  | 'csharp-verbatim'
  | 'csharp-raw'
  | 'java-textblock'
  | 'python-triple'
  | 'js-template'
  | 'json-string';

export interface SqlFormatOptions {
  keywordCase: SqlKeywordCase;
  functionCase?: SqlKeywordCase;
  indent: SqlIndentStyle;
  firstColumnOnNewLine?: boolean;
  commaFirst?: boolean;
  maxLineWidth?: number;
  blankLinesBetweenStatements?: boolean;
}

type TokenType =
  | 'word'
  | 'number'
  | 'string'
  | 'ident'
  | 'line-comment'
  | 'block-comment'
  | 'op'
  | 'punct'
  | 'param';

interface SqlToken {
  type: TokenType;
  value: string;
  upper: string;
  line: number;
}

const SQL_KEYWORDS = new Set([
  'SELECT', 'DISTINCT', 'ALL', 'TOP', 'FROM', 'WHERE', 'AND', 'OR', 'NOT',
  'IN', 'IS', 'NULL', 'TRUE', 'FALSE', 'AS', 'ON', 'USING', 'JOIN',
  'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'NATURAL', 'APPLY',
  'GROUP', 'BY', 'HAVING', 'ORDER', 'ASC', 'DESC', 'NULLS', 'FIRST', 'LAST',
  'LIMIT', 'OFFSET', 'FETCH', 'NEXT', 'ROWS', 'ONLY', 'UNION', 'INTERSECT', 'EXCEPT',
  'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'MERGE', 'MATCHED',
  'RETURNING', 'CONFLICT', 'DO', 'NOTHING', 'WITH', 'RECURSIVE',
  'CREATE', 'ALTER', 'DROP', 'TRUNCATE', 'TABLE', 'VIEW', 'INDEX', 'UNIQUE',
  'IF', 'EXISTS', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'CHECK', 'DEFAULT',
  'CONSTRAINT', 'ADD', 'COLUMN', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
  'CAST', 'OVER', 'PARTITION', 'WINDOW', 'BETWEEN', 'LIKE', 'ILIKE', 'SIMILAR',
  'TO', 'ESCAPE', 'FOR', 'BEGIN', 'COMMIT', 'ROLLBACK', 'TRANSACTION',
  'REPLACE', 'EXPLAIN', 'ANALYZE', 'CASCADE', 'RESTRICT', 'AUTO_INCREMENT',
  'AUTOINCREMENT', 'SERIAL', 'BIGSERIAL', 'IDENTITY', 'GENERATED', 'ALWAYS',
  'INT', 'INTEGER', 'BIGINT', 'SMALLINT', 'TINYINT', 'DECIMAL', 'NUMERIC',
  'FLOAT', 'DOUBLE', 'PRECISION', 'REAL', 'MONEY', 'SMALLMONEY', 'BOOLEAN', 'BOOL', 'BIT', 'CHAR',
  'VARCHAR', 'NVARCHAR', 'NCHAR', 'TEXT', 'NTEXT', 'DATE', 'TIME', 'TIMESTAMP',
  'TIMESTAMPTZ', 'DATETIME', 'DATETIME2', 'SMALLDATETIME', 'DATETIMEOFFSET', 'UUID', 'UNIQUEIDENTIFIER',
  'JSON', 'JSONB', 'XML', 'BLOB', 'BYTEA', 'GO', 'DECLARE', 'EXEC', 'EXECUTE', 'NOLOCK',
  'PRINT', 'THROW', 'RAISERROR', 'RETURN', 'RETURNS', 'PROC', 'PROCEDURE', 'FUNCTION',
  'TRIGGER', 'TRY', 'CATCH', 'WHILE', 'BREAK', 'CONTINUE', 'TRAN', 'WORK', 'NOCOUNT',
  'CURSOR', 'OPEN', 'CLOSE', 'DEALLOCATE', 'READONLY', 'OUTPUT', 'OUT', 'VARYING',
  'RANGE', 'UNBOUNDED', 'PRECEDING', 'FOLLOWING', 'CURRENT', 'ROW', 'OFF', 'PERCENT', 'TIES',
  'XACT_ABORT', 'ANSI_NULLS', 'QUOTED_IDENTIFIER', 'SP_EXECUTESQL', 'PIVOT', 'UNPIVOT',
  'WITHIN', 'ROLLUP', 'CUBE', 'GROUPING', 'SETS', 'LATERAL', 'VARBINARY', 'IMAGE', 'SQL_VARIANT',
  'SYSNAME', 'TEMP', 'TEMPORARY', 'GOTO', 'WAITFOR', 'DELAY', 'OPTION', 'RECOMPILE', 'MAXDOP',
  'CALL', 'SOURCE', 'TARGET',
  'CONNECT', 'START', 'PRIOR', 'LEVEL', 'DUAL', 'ROWNUM', 'ROWID', 'NOCOPY',
  'PRAGMA', 'AUTONOMOUS_TRANSACTION', 'EXCEPTION', 'RAISE', 'ELSIF', 'LOOP',
  'BULK', 'COLLECT', 'FORALL', 'MINUS', 'SEQUENCE', 'QUALIFY', 'SAFE_CAST', 'RETURNING'
]);

const SQL_DATA_TYPES = new Set([
  'INT', 'INTEGER', 'BIGINT', 'SMALLINT', 'TINYINT', 'MEDIUMINT', 'INT64', 'FLOAT64', 'DECIMAL', 'NUMERIC',
  'FLOAT', 'DOUBLE', 'PRECISION', 'REAL', 'MONEY', 'SMALLMONEY', 'BOOLEAN', 'BOOL', 'BIT',
  'CHAR', 'NCHAR', 'VARCHAR', 'NVARCHAR', 'VARCHAR2', 'NVARCHAR2', 'STRING', 'TEXT', 'NTEXT', 'CLOB', 'NCLOB',
  'DATE', 'TIME', 'TIMESTAMP', 'TIMESTAMPTZ', 'TIMESTAMP_NTZ', 'TIMESTAMP_TZ', 'DATETIME', 'DATETIME2', 'SMALLDATETIME',
  'DATETIMEOFFSET', 'UUID', 'UNIQUEIDENTIFIER', 'JSON', 'JSONB', 'VARIANT', 'STRUCT', 'XML', 'BLOB', 'BYTEA', 'BYTES',
  'VARBINARY', 'BINARY', 'RAW', 'SERIAL', 'BIGSERIAL', 'SYSNAME', 'SYS_REFCURSOR', 'IMAGE', 'SQL_VARIANT'
]);

const SQL_FUNCTION_NAMES = new Set([
  'COUNT', 'COUNT_BIG', 'SUM', 'AVG', 'MIN', 'MAX',
  'COALESCE', 'ISNULL', 'IFNULL', 'NVL', 'NVL2', 'DECODE', 'NULLIF', 'IIF', 'CHOOSE',
  'CAST', 'CONVERT', 'TRY_CAST', 'TRY_CONVERT', 'PARSE', 'TRY_PARSE', 'SAFE_CAST', 'SAFE_DIVIDE',
  'GETDATE', 'GETUTCDATE', 'SYSDATETIME', 'SYSUTCDATETIME', 'SYSDATE', 'SYSTIMESTAMP', 'CURRENT_TIMESTAMP', 'NOW',
  'DATEADD', 'DATE_ADD', 'DATEDIFF', 'TIMESTAMP_DIFF', 'DATEPART', 'DATENAME', 'DATE_TRUNC', 'EXTRACT', 'EOMONTH',
  'YEAR', 'MONTH', 'DAY', 'TO_CHAR', 'TO_DATE', 'TO_TIMESTAMP',
  'LEN', 'LENGTH', 'CHAR_LENGTH', 'DATALENGTH', 'LOWER', 'UPPER', 'TRIM', 'LTRIM', 'RTRIM',
  'SUBSTRING', 'SUBSTR', 'LEFT', 'RIGHT', 'REPLACE', 'STUFF', 'CHARINDEX', 'PATINDEX', 'INSTR',
  'CONCAT', 'CONCAT_WS', 'STRING_AGG', 'GROUP_CONCAT', 'LISTAGG', 'STRING_SPLIT', 'FORMAT', 'REPLICATE', 'REVERSE',
  'ROUND', 'FLOOR', 'CEILING', 'CEIL', 'ABS', 'POWER', 'SQRT', 'SIGN', 'MOD',
  'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'NTILE', 'LAG', 'LEAD', 'FIRST_VALUE', 'LAST_VALUE',
  'JSON_VALUE', 'JSON_QUERY', 'JSON_MODIFY', 'OPENJSON', 'JSON_EXTRACT', 'JSONB_EXTRACT_PATH_TEXT',
  'NEWID', 'GEN_RANDOM_UUID', 'UUID_GENERATE_V4', 'SYS_GUID', 'GENERATE_UUID', 'UUID_STRING', 'EXISTS'
]);

const NON_FUNC_CONTEXT_CLAUSES = new Set([
  'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE', 'TRUNCATE TABLE', 'INSERT INTO', 'MERGE INTO'
]);

const MAJOR_CLAUSES = new Set([
  'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY',
  'LIMIT', 'OFFSET', 'FETCH', 'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT',
  'INSERT', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'RETURNING',
  'ON CONFLICT', 'DO UPDATE', 'DO NOTHING', 'WITH', 'WITH RECURSIVE',
  'CREATE TABLE', 'CREATE OR REPLACE', 'ALTER TABLE', 'DROP TABLE',
  'CREATE PROCEDURE', 'CREATE OR ALTER PROCEDURE', 'ALTER PROCEDURE', 'DROP PROCEDURE',
  'CREATE PROC', 'CREATE OR ALTER PROC', 'ALTER PROC', 'DROP PROC',
  'CREATE FUNCTION', 'CREATE OR ALTER FUNCTION', 'ALTER FUNCTION', 'DROP FUNCTION',
  'CREATE VIEW', 'CREATE OR ALTER VIEW', 'ALTER VIEW', 'DROP VIEW',
  'CREATE TRIGGER', 'CREATE OR ALTER TRIGGER', 'ALTER TRIGGER', 'DROP TRIGGER',
  'CREATE INDEX', 'CREATE UNIQUE INDEX', 'DROP INDEX', 'TRUNCATE TABLE',
  'DECLARE', 'EXEC', 'EXECUTE', 'PRINT', 'THROW', 'RAISERROR', 'RETURN',
  'WHILE', 'BREAK', 'CONTINUE', 'ELSE IF', 'GO',
  'BEGIN TRANSACTION', 'BEGIN TRAN', 'BEGIN WORK',
  'COMMIT TRANSACTION', 'COMMIT TRAN', 'ROLLBACK TRANSACTION', 'ROLLBACK TRAN',
  'WINDOW', 'MERGE INTO',
]);

const DDL_OBJECT_WORDS = new Set([
  'TABLE', 'VIEW', 'INDEX', 'DATABASE', 'SCHEMA', 'COLUMN', 'CONSTRAINT',
  'TRIGGER', 'PROCEDURE', 'PROC', 'FUNCTION', 'TYPE', 'SEQUENCE'
]);

const JOIN_CLAUSES = new Set([
  'JOIN', 'INNER JOIN', 'LEFT JOIN', 'LEFT OUTER JOIN',
  'RIGHT JOIN', 'RIGHT OUTER JOIN', 'FULL JOIN', 'FULL OUTER JOIN',
  'CROSS JOIN', 'NATURAL JOIN', 'CROSS APPLY', 'OUTER APPLY',
]);

const MULTI_WORD_PREFIXES: string[][] = [
  ['CREATE', 'OR', 'ALTER', 'PROCEDURE'],
  ['CREATE', 'OR', 'ALTER', 'PROC'],
  ['CREATE', 'OR', 'ALTER', 'FUNCTION'],
  ['CREATE', 'OR', 'ALTER', 'VIEW'],
  ['CREATE', 'OR', 'ALTER', 'TRIGGER'],
  ['CREATE', 'OR', 'REPLACE'],
  ['CREATE', 'UNIQUE', 'INDEX'],
  ['CREATE', 'PROCEDURE'],
  ['ALTER', 'PROCEDURE'],
  ['DROP', 'PROCEDURE'],
  ['CREATE', 'PROC'],
  ['ALTER', 'PROC'],
  ['DROP', 'PROC'],
  ['CREATE', 'FUNCTION'],
  ['ALTER', 'FUNCTION'],
  ['DROP', 'FUNCTION'],
  ['CREATE', 'VIEW'],
  ['ALTER', 'VIEW'],
  ['DROP', 'VIEW'],
  ['CREATE', 'TRIGGER'],
  ['ALTER', 'TRIGGER'],
  ['DROP', 'TRIGGER'],
  ['CREATE', 'INDEX'],
  ['DROP', 'INDEX'],
  ['TRUNCATE', 'TABLE'],
  ['BEGIN', 'TRANSACTION'],
  ['BEGIN', 'TRAN'],
  ['BEGIN', 'WORK'],
  ['COMMIT', 'TRANSACTION'],
  ['COMMIT', 'TRAN'],
  ['ROLLBACK', 'TRANSACTION'],
  ['ROLLBACK', 'TRAN'],
  ['BEGIN', 'TRY'],
  ['END', 'TRY'],
  ['BEGIN', 'CATCH'],
  ['END', 'CATCH'],
  ['ELSE', 'IF'],
  ['LEFT', 'OUTER', 'JOIN'],
  ['RIGHT', 'OUTER', 'JOIN'],
  ['FULL', 'OUTER', 'JOIN'],
  ['UNION', 'ALL'],
  ['WITH', 'RECURSIVE'],
  ['GROUP', 'BY'],
  ['ORDER', 'BY'],
  ['PARTITION', 'BY'],
  ['INSERT', 'INTO'],
  ['DELETE', 'FROM'],
  ['MERGE', 'INTO'],
  ['CREATE', 'TABLE'],
  ['ALTER', 'TABLE'],
  ['DROP', 'TABLE'],
  ['INNER', 'JOIN'],
  ['LEFT', 'JOIN'],
  ['RIGHT', 'JOIN'],
  ['FULL', 'JOIN'],
  ['CROSS', 'JOIN'],
  ['NATURAL', 'JOIN'],
  ['CROSS', 'APPLY'],
  ['OUTER', 'APPLY'],
  ['ON', 'CONFLICT'],
  ['DO', 'UPDATE'],
  ['DO', 'NOTHING'],
  ['IS', 'NOT', 'NULL'],
  ['IS', 'NULL'],
  ['NOT', 'NULL'],
  ['NOT', 'IN'],
];

const SHORT_JOIN_SKIP = new Set(['AS', 'AT', 'BY', 'DO', 'GO', 'IF', 'IN', 'IS', 'NO', 'OF', 'ON', 'OR', 'TO']);
const CLAUSE_BREAK_RIGHT_WORDS = new Set([
  'SELECT', 'DISTINCT', 'TOP', 'INTO', 'FROM', 'WHERE', 'AND', 'OR', 'INNER', 'LEFT',
  'RIGHT', 'FULL', 'OUTER', 'CROSS', 'NATURAL', 'APPLY', 'JOIN', 'ON', 'GROUP', 'ORDER',
  'HAVING', 'UNION', 'INTERSECT', 'EXCEPT', 'BEGIN', 'END', 'IF', 'ELSE', 'CASE', 'WHEN',
  'THEN', 'DECLARE', 'SET', 'DROP', 'CREATE', 'ALTER', 'INSERT', 'UPDATE', 'DELETE',
  'VALUES', 'AS', 'GO', 'RETURN', 'RETURNS', 'THROW', 'RAISERROR', 'PRINT', 'EXEC',
  'EXECUTE', 'WITH', 'INT', 'BIGINT', 'SMALLINT', 'TINYINT', 'BIT', 'VARCHAR', 'NVARCHAR',
  'CHAR', 'NCHAR', 'DECIMAL', 'NUMERIC', 'FLOAT', 'DATE', 'DATETIME', 'DATETIME2',
  'DATETIMEOFFSET', 'UNIQUEIDENTIFIER', 'OUT', 'OUTPUT', 'READONLY'
]);

function scanLexicalStateAtEnd(
  text: string,
  state: { inSingle: boolean; inDouble: boolean; inBracket: boolean; inBlockComment: boolean }
): { inSingle: boolean; inDouble: boolean; inBracket: boolean; inBlockComment: boolean; endsInLineComment: boolean } {
  let { inSingle, inDouble, inBracket, inBlockComment } = state;
  let inLineComment = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1] ?? '';
    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') { inBlockComment = false; i++; }
      continue;
    }
    if (inSingle) {
      if (ch === "'" && next === "'") { i++; continue; }
      if (ch === '\\' && i + 1 < text.length) { i++; continue; }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && next === '"') { i++; continue; }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (inBracket) {
      if (ch === ']') inBracket = false;
      continue;
    }
    if (ch === '-' && next === '-') { inLineComment = true; i++; continue; }
    if (ch === '/' && next === '*') { inBlockComment = true; i++; continue; }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '"') { inDouble = true; continue; }
    if (ch === '[') { inBracket = true; continue; }
  }
  return { inSingle, inDouble, inBracket, inBlockComment, endsInLineComment: inLineComment };
}

function stitchFixedWidthChunks(chunks: string[]): { text: string; repairs: number } {
  let acc = chunks[0];
  let repairs = 0;
  let curState = scanLexicalStateAtEnd(chunks[0], {
    inSingle: false,
    inDouble: false,
    inBracket: false,
    inBlockComment: false,
  });

  for (let idx = 1; idx < chunks.length; idx++) {
    const next = chunks[idx];
    const lastChar = acc.slice(-1);
    const firstChar = next[0] ?? '';

    let sep = '';
    if (curState.inSingle || curState.inDouble || curState.inBracket || curState.inBlockComment) {
      sep = '';
      if (lastChar && firstChar && !/\s/.test(lastChar) && !/\s/.test(firstChar)) repairs++;
    } else if (curState.endsInLineComment) {
      const leadLead = /^([A-Za-z_]+)/.exec(next.trimStart())?.[1]?.toUpperCase() ?? '';
      sep = CLAUSE_BREAK_RIGHT_WORDS.has(leadLead) && !/^--/.test(next.trimStart()) ? '\n' : ' ';
    } else if (!lastChar || /\s/.test(lastChar) || !firstChar || /\s/.test(firstChar)) {
      sep = '';
    } else if (firstChar === ',' || firstChar === ';' || firstChar === ')' || firstChar === '.') {
      sep = '';
    } else if (firstChar === '(') {
      const prevWord = /([A-Za-z_][A-Za-z0-9_]*)$/.exec(acc)?.[1]?.toUpperCase() ?? '';
      sep = SQL_FUNCTION_NAMES.has(prevWord) || SQL_DATA_TYPES.has(prevWord) || !SQL_KEYWORDS.has(prevWord) ? '' : ' ';
    } else if (lastChar === '=' || lastChar === '(' || lastChar === '.' || lastChar === ',' || lastChar === '+' || lastChar === '-') {
      sep = '';
    } else {
      const prevTok = /([@#:$A-Za-z0-9_.]+)$/.exec(acc)?.[1] ?? '';
      const nextTok = /^([A-Za-z0-9_]+)/.exec(next)?.[1] ?? '';
      const prevTail = prevTok.split('.').pop() ?? prevTok;
      const prevTailU = prevTail.toUpperCase();
      const nextU = nextTok.toUpperCase();
      const mergedU = (prevTail + nextTok).toUpperCase();

      if (SQL_KEYWORDS.has(mergedU) || SQL_FUNCTION_NAMES.has(mergedU)) {
        sep = '';
        repairs++;
      } else if ((SQL_KEYWORDS.has(prevTailU) || SQL_FUNCTION_NAMES.has(prevTailU)) && !prevTok.includes('.') && !/^[@#$:]/.test(prevTok)) {
        sep = ' ';
      } else if (CLAUSE_BREAK_RIGHT_WORDS.has(nextU) && !/^[@#$:]/.test(prevTok) && !prevTok.includes('.')) {
        sep = ' ';
      } else if (CLAUSE_BREAK_RIGHT_WORDS.has(nextU) && /^[@#$:]/.test(prevTok) && SQL_DATA_TYPES.has(nextU)) {
        sep = ' ';
      } else if (/^\d+$/.test(prevTok) && /^\d+$/.test(nextTok)) {
        sep = '';
        repairs++;
      } else if (prevTok && nextTok) {
        sep = '';
        repairs++;
      } else {
        sep = ' ';
      }
    }

    acc += sep + next;
    curState = scanLexicalStateAtEnd(sep + next, {
      inSingle: curState.inSingle,
      inDouble: curState.inDouble,
      inBracket: curState.inBracket,
      inBlockComment: curState.inBlockComment,
    });
  }

  return { text: acc, repairs };
}

function repairSplitTokensOutsideLiterals(sql: string): { text: string; repairs: number } {
  const tokenRe = /(--[^\n]*|\/\*[\s\S]*?\*\/|[NnEe]?'(?:''|\\.|[^'\\])*'|"(?:""|[^"])*"|\[[^\]]*\])/g;
  const segments: Array<{ raw: string; code: boolean }> = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(sql)) !== null) {
    if (m.index > last) segments.push({ raw: sql.slice(last, m.index), code: true });
    segments.push({ raw: m[0], code: false });
    last = tokenRe.lastIndex;
  }
  if (last < sql.length) segments.push({ raw: sql.slice(last), code: true });

  let repairs = 0;
  const out = segments
    .map(seg => {
      if (!seg.code) {
        if (seg.raw.startsWith('[') && seg.raw.includes('\n')) {
          repairs++;
          return seg.raw.replace(/\n+/g, '');
        }
        return seg.raw;
      }
      let s = seg.raw;

      // 1. Broken @params, @@globals, #temp, ##globalTemp split across newlines with col-0 continuation
      s = s.replace(
        /((?:@{1,2}|#{1,2})[A-Za-z_][A-Za-z0-9_]*)\n(?:[ \t]*\n)*([A-Za-z0-9_]+)/g,
        (full, left: string, right: string, offset: number, whole: string) => {
          const rightU = right.toUpperCase();
          if (SQL_KEYWORDS.has(rightU) || SQL_FUNCTION_NAMES.has(rightU)) return full;
          if (left.startsWith('#')) {
            const beforeCtx = whole.slice(Math.max(0, offset - 32), offset).trim().toUpperCase();
            if (/\b(?:FROM|JOIN|APPLY|INTO|UPDATE|USING)$/.test(beforeCtx) && /^[A-Za-z][A-Za-z0-9]{0,3}$/.test(right)) {
              const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              const mergedRe = new RegExp(`(?<![@#\\w])${esc(left + right)}\\b`, 'i');
              if (!mergedRe.test(whole)) {
                return full;
              }
            }
          }
          repairs++;
          return left + right;
        }
      );

      // 2. Broken qualified identifiers (alias.colPart + colRest) split across newlines
      s = s.replace(
        /(\b[A-Za-z_][A-Za-z0-9_]*\.[A-Za-z_][A-Za-z0-9_]*)\n(?:[ \t]*\n)*([A-Za-z0-9_]+)(?=[ \t]*(?:[=<>!+\-*,);]|$|\s+(?:AS|IN|IS|NOT|AND|OR|BETWEEN|LIKE)\b))/gi,
        (full, left: string, right: string, offset: number, whole: string) => {
          const rightU = right.toUpperCase();
          if (SQL_KEYWORDS.has(rightU) || SQL_FUNCTION_NAMES.has(rightU)) return full;
          const beforeCtx = whole.slice(Math.max(0, offset - 32), offset).trim().toUpperCase();
          if (/\b(?:FROM|JOIN|INTO|EXEC|EXECUTE|PROCEDURE|PROC|TABLE|VIEW)$/.test(beforeCtx) && /^[A-Za-z]{1,4}$/.test(right)) {
            return full;
          }
          repairs++;
          return left + right;
        }
      );

      // 3. Broken SQL keywords / functions split mid-word across newlines
      s = s.replace(
        /\b([A-Za-z]{2,})\n(?:[ \t]*\n)*([A-Za-z]+)\b/g,
        (full, left: string, right: string) => {
          const leftU = left.toUpperCase();
          const rightU = right.toUpperCase();
          if (SHORT_JOIN_SKIP.has(leftU) || SQL_KEYWORDS.has(leftU) || SQL_KEYWORDS.has(rightU)) return full;
          const mergedU = leftU + rightU;
          if (SQL_KEYWORDS.has(mergedU) || SQL_FUNCTION_NAMES.has(mergedU)) {
            repairs++;
            return left + right;
          }
          return full;
        }
      );

      return s;
    })
    .join('');

  return { text: out, repairs };
}

/**
 * Repairs SQL / Stored Procedures accidentally hard-wrapped across lines (e.g., by SSMS text output,
 * chat tools, or terminals slicing `@param`, `table.column`, keywords, or `'strings'` mid-token).
 */
export function repairWrappedSql(sql: string): { sql: string; repairedCount: number } {
  if (!sql) return { sql: '', repairedCount: 0 };
  let working = sql.replace(/\r\n?/g, '\n');
  let totalRepairs = 0;

  const checkAndStitch = (chunks: string[]) => {
    if (chunks.length < 4) return false;
    const prefixLens = chunks.slice(0, -1).map(c => c.length);
    const sorted = [...prefixLens].sort((a, b) => a - b);
    const medianLen = sorted[Math.floor(sorted.length * 0.5)];
    if (medianLen < 60) return false;
    const tolerance = Math.max(24, Math.round(medianLen * 0.18));
    const nearMedianCount = prefixLens.filter(len => Math.abs(len - medianLen) <= tolerance).length;
    if (nearMedianCount < Math.max(3, Math.ceil(prefixLens.length * 0.6))) return false;
    const candidate = stitchFixedWidthChunks(chunks);
    if (candidate.repairs > 0) {
      working = candidate.text;
      totalRepairs += candidate.repairs;
      return true;
    }
    return false;
  };

  const paraChunks = working.split(/\n{2,}/);
  if (!checkAndStitch(paraChunks)) {
    const lineChunks = working.split('\n');
    checkAndStitch(lineChunks);
  }

  const isolated = repairSplitTokensOutsideLiterals(working);
  working = isolated.text;
  totalRepairs += isolated.repairs;

  return { sql: working, repairedCount: totalRepairs };
}

export function tokenizeSql(sql: string): SqlToken[] {
  const tokens: SqlToken[] = [];
  let i = 0;
  let line = 1;
  const len = sql.length;

  const push = (type: TokenType, value: string, upper: string, tokLine: number) => {
    tokens.push({ type, value, upper, line: tokLine });
  };

  while (i < len) {
    const ch = sql[i];

    if (/\s/.test(ch)) {
      if (ch === '\n') line++;
      i++;
      continue;
    }

    // Line comment --
    if (ch === '-' && sql[i + 1] === '-') {
      let end = sql.indexOf('\n', i);
      if (end === -1) end = len;
      const val = sql.slice(i, end).trimEnd();
      push('line-comment', val, val, line);
      i = end;
      continue;
    }

    // Block comment /* ... */
    if (ch === '/' && sql[i + 1] === '*') {
      const startLine = line;
      let end = sql.indexOf('*/', i + 2);
      end = end === -1 ? len : end + 2;
      const val = sql.slice(i, end);
      for (let k = i; k < end; k++) if (sql[k] === '\n') line++;
      push('block-comment', val, val, startLine);
      i = end;
      continue;
    }

    // Single-quoted string literal (including T-SQL N'...' and Postgres E'...')
    if (ch === "'" || ((ch === 'N' || ch === 'n' || ch === 'E' || ch === 'e') && sql[i + 1] === "'")) {
      const startLine = line;
      let j = ch === "'" ? i + 1 : i + 2;
      while (j < len) {
        if (sql[j] === '\n') line++;
        if (sql[j] === "'" && sql[j + 1] === "'") { j += 2; continue; }
        if (sql[j] === '\\' && j + 1 < len) { if (sql[j + 1] === '\n') line++; j += 2; continue; }
        if (sql[j] === "'") { j++; break; }
        j++;
      }
      const val = sql.slice(i, j);
      push('string', val, val, startLine);
      i = j;
      continue;
    }

    // T-SQL local or global temp tables (#temp, ##global)
    if (ch === '#') {
      const hashStart = sql[i + 1] === '#' ? i + 2 : i + 1;
      if (hashStart < len && /[A-Za-z_]/.test(sql[hashStart])) {
        let j = hashStart + 1;
        while (j < len && /[A-Za-z0-9_$]/.test(sql[j])) j++;
        const val = sql.slice(i, j);
        push('ident', val, val.toUpperCase(), line);
        i = j;
        continue;
      }
    }

    // Double-quoted or backtick identifier
    if (ch === '"' || ch === '`') {
      const quote = ch;
      const startLine = line;
      let j = i + 1;
      while (j < len) {
        if (sql[j] === '\n') line++;
        if (sql[j] === quote && sql[j + 1] === quote) { j += 2; continue; }
        if (sql[j] === quote) { j++; break; }
        j++;
      }
      const val = sql.slice(i, j);
      push('ident', val, val, startLine);
      i = j;
      continue;
    }

    // T-SQL bracketed identifier [...]
    if (ch === '[') {
      const end = sql.indexOf(']', i + 1);
      if (end !== -1) {
        const val = sql.slice(i, end + 1);
        push('ident', val, val, line);
        i = end + 1;
        continue;
      }
    }

    // Parameters & system globals: @@ROWCOUNT, @name, :name, $1 / $name, ?
    if (ch === '?' && sql[i + 1] !== '?') {
      push('param', '?', '?', line);
      i++;
      continue;
    }
    if (ch === '@' && sql[i + 1] === '@' && i + 2 < len && /[A-Za-z_]/.test(sql[i + 2])) {
      let j = i + 3;
      while (j < len && /[A-Za-z0-9_]/.test(sql[j])) j++;
      const val = sql.slice(i, j);
      push('param', val, val.toUpperCase(), line);
      i = j;
      continue;
    }
    if ((ch === '@' || ch === '$' || (ch === ':' && sql[i + 1] !== ':')) && i + 1 < len && /[A-Za-z0-9_]/.test(sql[i + 1])) {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_.]/.test(sql[j])) j++;
      const val = sql.slice(i, j);
      push('param', val, val, line);
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(sql[i + 1] ?? ''))) {
      let j = i;
      if (sql[j] === '0' && (sql[j + 1] === 'x' || sql[j + 1] === 'X')) {
        j += 2;
        while (j < len && /[0-9a-fA-F]/.test(sql[j])) j++;
      } else {
        while (j < len && /[0-9.]/.test(sql[j])) j++;
        if ((sql[j] === 'e' || sql[j] === 'E') && /[+\-0-9]/.test(sql[j + 1] ?? '')) {
          j++;
          if (sql[j] === '+' || sql[j] === '-') j++;
          while (j < len && /[0-9]/.test(sql[j])) j++;
        }
      }
      const val = sql.slice(i, j);
      push('number', val, val, line);
      i = j;
      continue;
    }

    // Words (keywords / identifiers)
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_$]/.test(sql[j])) j++;
      const val = sql.slice(i, j);
      push('word', val, val.toUpperCase(), line);
      i = j;
      continue;
    }

    // Punctuation
    if (ch === '(' || ch === ')' || ch === ',' || ch === ';' || ch === '.') {
      push('punct', ch, ch, line);
      i++;
      continue;
    }

    // Multi-char operators
    const two = sql.slice(i, i + 2);
    const three = sql.slice(i, i + 3);
    if (three === '->>' || three === '#>>') {
      push('op', three, three, line);
      i += 3;
      continue;
    }
    if (['<>', '!=', '<=', '>=', '||', '::', '->', '#>', ':=', '+=', '-=', '*=', '/=', '%=', '!<', '!>'].includes(two)) {
      push('op', two, two, line);
      i += 2;
      continue;
    }

    push('op', ch, ch, line);
    i++;
  }

  return tokens;
}

const NON_FUNCTION_WORDS = new Set([
  'IN', 'NOT', 'ON', 'AS', 'VALUES', 'EXISTS', 'AND', 'OR',
  'USING', 'CHECK', 'WHEN', 'CASE', 'WHERE', 'WITH', 'OVER', 'FILTER'
]);

function isFunctionToken(
  tok: SqlToken,
  nextTok: SqlToken | undefined,
  activeClause: string,
  prevTok?: SqlToken
): boolean {
  if (tok.type !== 'word' || nextTok?.value !== '(') return false;
  if (NON_FUNCTION_WORDS.has(tok.upper) || tok.upper === 'OVER') return false;
  if (activeClause === 'WITH' || NON_FUNC_CONTEXT_CLAUSES.has(activeClause)) return false;
  if (prevTok?.value !== '.' && /^CREATE\b|^ALTER\b/.test(activeClause) && /\b(?:PROCEDURE|PROC|TRIGGER)$/.test(activeClause)) {
    return false;
  }
  return SQL_FUNCTION_NAMES.has(tok.upper) || !SQL_KEYWORDS.has(tok.upper);
}

function applyWordCase(raw: string, upper: string, mode: SqlKeywordCase): string {
  if (mode === 'upper') return upper;
  if (mode === 'lower') return raw.toLowerCase();
  return raw;
}

function formatWord(
  tok: SqlToken,
  kwCase: SqlKeywordCase,
  fnCase: SqlKeywordCase = 'preserve',
  nextTok?: SqlToken,
  activeClause = '',
  prevTok?: SqlToken,
  prev2Tok?: SqlToken
): string {
  if (tok.type !== 'word') return tok.value;
  if (
    tok.upper === 'MAX' &&
    nextTok?.value === ')' &&
    prevTok?.value === '(' &&
    prev2Tok &&
    (prev2Tok.upper === 'VARCHAR' || prev2Tok.upper === 'NVARCHAR' || prev2Tok.upper === 'VARBINARY')
  ) {
    return applyWordCase(tok.value, tok.upper, kwCase);
  }
  if (isFunctionToken(tok, nextTok, activeClause, prevTok)) {
    return applyWordCase(tok.value, tok.upper, fnCase);
  }
  if (!SQL_KEYWORDS.has(tok.upper)) return tok.value;
  return applyWordCase(tok.value, tok.upper, kwCase);
}

function matchPhrase(tokens: SqlToken[], idx: number): { phrase: string; count: number } | null {
  for (const words of MULTI_WORD_PREFIXES) {
    if (idx + words.length > tokens.length) continue;
    let ok = true;
    for (let k = 0; k < words.length; k++) {
      if (tokens[idx + k].type !== 'word' || tokens[idx + k].upper !== words[k]) {
        ok = false;
        break;
      }
    }
    if (ok) return { phrase: words.join(' '), count: words.length };
  }
  return null;
}

function findMatchingParen(tokens: SqlToken[], openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < tokens.length; i++) {
    if (tokens[i].value === '(') depth++;
    else if (tokens[i].value === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function isSimpleCompactParen(
  tokens: SqlToken[],
  openIdx: number,
  closeIdx: number,
  prevClause: string,
  parenDepth: number,
  kwCase: SqlKeywordCase,
  fnCase: SqlKeywordCase,
  maxLineWidth: number
): string | null {
  if (closeIdx === -1) return null;
  if ((prevClause === 'CREATE TABLE' && parenDepth === 0) || prevClause === 'VALUES') return null;

  let estLen = 2;
  for (let i = openIdx + 1; i < closeIdx; i++) {
    const t = tokens[i];
    if (t.type === 'line-comment' || t.type === 'block-comment') return null;
    if (t.type === 'word' && (t.upper === 'SELECT' || t.upper === 'WITH')) return null;
    const text = formatWord(t, kwCase, fnCase, tokens[i + 1], prevClause, tokens[i - 1], tokens[i - 2]);
    estLen += text.length + 1;
    if (estLen > maxLineWidth) return null;
  }
  return renderFlatRange(tokens, openIdx, closeIdx, kwCase, fnCase, prevClause);
}

function needsSpaceBetween(prev: SqlToken | null, curr: SqlToken, activeClause = ''): boolean {
  if (!prev) return false;
  if (prev.value === '(' || curr.value === ')' || curr.value === ',' || curr.value === ';') return false;
  if (prev.value === '.' || curr.value === '.' || prev.value === '::' || curr.value === '::') return false;
  if (prev.type === 'word' && curr.value === '(') {
    if (prev.upper.includes(' ')) return true;
    if (SQL_DATA_TYPES.has(prev.upper)) return false;
    if (prev.upper === 'VALUES' || prev.upper === 'EXISTS' || prev.upper === 'OVER') return true;
    if (SQL_FUNCTION_NAMES.has(prev.upper)) return false;
    if (SQL_KEYWORDS.has(prev.upper)) return true;
    if (/^(?:CREATE|ALTER)\b/.test(activeClause) && /\b(?:PROCEDURE|PROC)$/.test(activeClause)) return true;
    return false;
  }
  return true;
}

function renderFlatRange(
  tokens: SqlToken[],
  start: number,
  end: number,
  kwCase: SqlKeywordCase,
  fnCase: SqlKeywordCase = 'preserve',
  activeClause = ''
): string {
  let out = '';
  let prev: SqlToken | null = null;
  for (let i = start; i <= end; i++) {
    const tok = tokens[i];
    if (needsSpaceBetween(prev, tok, activeClause)) out += ' ';
    out += formatWord(tok, kwCase, fnCase, tokens[i + 1], activeClause, tokens[i - 1], tokens[i - 2]);
    prev = tok;
  }
  return out;
}

/** Formats raw SQL into consistently indented, readable multi-line statements. */
export function formatSql(sql: string, options: SqlFormatOptions): string {
  if (!sql.trim()) return '';
  const repaired = repairWrappedSql(sql).sql;
  const tokens = tokenizeSql(repaired);
  if (!tokens.length) return '';

  const indentUnit = options.indent === 'tab' ? '\t' : options.indent === '4' ? '    ' : '  ';
  const kwCase = options.keywordCase;
  const fnCase = options.functionCase ?? 'preserve';
  const maxWidth = options.maxLineWidth && options.maxLineWidth > 20 ? options.maxLineWidth : 68;
  const firstColNewLine = Boolean(options.firstColumnOnNewLine);
  const commaFirst = Boolean(options.commaFirst);

  const lines: string[] = [];
  let currentLine = '';
  let indentLevel = 0;
  let lastToken: SqlToken | null = null;
  let activeClause = '';
  let parenDepth = 0;
  const blockStack: Array<{ kind: 'subquery' | 'ddl' | 'paren' | 'case' | 'begin'; baseIndent: number; prevClause?: string }> = [];

  const flushLine = () => {
    const trimmed = currentLine.trimEnd();
    if (trimmed) {
      lines.push(indentUnit.repeat(Math.max(0, indentLevel)) + trimmed);
    }
    currentLine = '';
    lastToken = null;
  };

  const appendToken = (tok: SqlToken, textOverride?: string, nextTok?: SqlToken, prevTok?: SqlToken, prev2Tok?: SqlToken) => {
    const text = textOverride ?? formatWord(tok, kwCase, fnCase, nextTok, activeClause, prevTok, prev2Tok);
    if (currentLine && needsSpaceBetween(lastToken, tok, activeClause)) {
      currentLine += ' ';
    }
    currentLine += text;
    lastToken = tok;
  };

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];

    // Comments
    if (tok.type === 'line-comment' || tok.type === 'block-comment') {
      if (currentLine && tok.type === 'line-comment') {
        currentLine += ' ' + tok.value;
        flushLine();
      } else {
        if (currentLine) flushLine();
        lines.push(indentUnit.repeat(Math.max(0, indentLevel)) + tok.value);
      }
      continue;
    }

    // Statement terminator (preserve active BEGIN ... END nesting inside stored procedures)
    if (tok.value === ';') {
      currentLine += ';';
      flushLine();
      while (blockStack.length && blockStack[blockStack.length - 1].kind !== 'begin') {
        blockStack.pop();
      }
      indentLevel = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
      parenDepth = 0;
      activeClause = '';
      if (options.blankLinesBetweenStatements !== false && i < tokens.length - 1 && !blockStack.length) {
        lines.push('');
      }
      continue;
    }

    // Check multi-word SQL clause / keyword phrases
    const phraseMatch = matchPhrase(tokens, i);
    if (phraseMatch) {
      const { phrase, count } = phraseMatch;
      const renderedWords = tokens
        .slice(i, i + count)
        .map(t => formatWord(t, kwCase))
        .join(' ');
      const synthTok: SqlToken = { type: 'word', value: renderedWords, upper: phrase, line: tok.line };

      if (phrase === 'BEGIN TRY' || phrase === 'BEGIN CATCH') {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase;
        appendToken(synthTok, renderedWords);
        flushLine();
        const nextIndent = blockBase + 1;
        blockStack.push({ kind: 'begin', baseIndent: nextIndent });
        indentLevel = nextIndent;
        activeClause = phrase;
        i += count - 1;
        continue;
      }

      if (phrase === 'END TRY' || phrase === 'END CATCH') {
        const top = blockStack[blockStack.length - 1];
        if (top?.kind === 'begin') {
          if (currentLine) flushLine();
          blockStack.pop();
          indentLevel = Math.max(0, top.baseIndent - 1);
          appendToken(synthTok, renderedWords);
          activeClause = phrase;
          i += count - 1;
          continue;
        }
      }

      if (MAJOR_CLAUSES.has(phrase)) {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase;
        activeClause = phrase;
        appendToken(synthTok, renderedWords);
        i += count - 1;
        continue;
      }

      if (JOIN_CLAUSES.has(phrase)) {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase + 1;
        activeClause = 'JOIN';
        appendToken(synthTok, renderedWords);
        i += count - 1;
        continue;
      }

      appendToken(synthTok, renderedWords);
      i += count - 1;
      continue;
    }

    // Single-word SQL major clauses & structural keywords
    if (tok.type === 'word') {
      if (tok.upper === 'BEGIN') {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase;
        appendToken(tok);
        flushLine();
        const nextIndent = blockBase + 1;
        blockStack.push({ kind: 'begin', baseIndent: nextIndent });
        indentLevel = nextIndent;
        activeClause = 'BEGIN';
        continue;
      }

      const prevLastWord = lastToken?.upper.split(' ').pop() ?? '';
      if (tok.upper === 'IF' && !DDL_OBJECT_WORDS.has(prevLastWord)) {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase;
        activeClause = 'IF';
        appendToken(tok);
        continue;
      }

      if (tok.upper === 'GO') {
        if (currentLine) flushLine();
        indentLevel = 0;
        parenDepth = 0;
        blockStack.length = 0;
        activeClause = '';
        appendToken(tok);
        flushLine();
        if (options.blankLinesBetweenStatements !== false && i < tokens.length - 1) {
          lines.push('');
        }
        continue;
      }

      if (tok.upper === 'WITH' && (tokens[i + 1]?.value === '(' || activeClause.startsWith('CREATE ') || activeClause.startsWith('ALTER '))) {
        appendToken(tok);
        continue;
      }

      if (tok.upper === 'INTO' && activeClause === 'SELECT') {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase;
        activeClause = 'INTO';
        appendToken(tok, undefined, tokens[i + 1], tokens[i - 1], tokens[i - 2]);
        continue;
      }

      if (MAJOR_CLAUSES.has(tok.upper) && !(tok.upper === 'SET' && lastToken?.upper === 'CHARACTER')) {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase;
        activeClause = tok.upper;
        appendToken(tok, undefined, tokens[i + 1]);

        if (tok.upper === 'SELECT' && firstColNewLine) {
          // Keep SELECT modifiers (DISTINCT, ALL, TOP N / TOP (N)) on the SELECT header line
          while (i + 1 < tokens.length) {
            const nxt = tokens[i + 1];
            if (nxt.type === 'word' && (nxt.upper === 'DISTINCT' || nxt.upper === 'ALL')) {
              i++;
              appendToken(nxt, undefined, tokens[i + 1]);
            } else if (nxt.type === 'word' && nxt.upper === 'TOP') {
              i++;
              appendToken(nxt, undefined, tokens[i + 1]);
              if (tokens[i + 1]?.value === '(') {
                const closeTop = findMatchingParen(tokens, i + 1);
                if (closeTop !== -1) {
                  for (let k = i + 1; k <= closeTop; k++) {
                    appendToken(tokens[k], undefined, tokens[k + 1]);
                  }
                  i = closeTop;
                }
              } else if (tokens[i + 1]) {
                i++;
                appendToken(tokens[i], undefined, tokens[i + 1]);
              }
            } else {
              break;
            }
          }
          flushLine();
          indentLevel = blockBase + 1;
        }
        continue;
      }

      if (JOIN_CLAUSES.has(tok.upper)) {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase + 1;
        activeClause = 'JOIN';
        appendToken(tok);
        continue;
      }

      if ((tok.upper === 'AND' || tok.upper === 'OR') && blockStack[blockStack.length - 1]?.kind !== 'case' && (activeClause === 'WHERE' || activeClause === 'HAVING' || activeClause === 'JOIN' || activeClause === 'ON')) {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase + 1;
        appendToken(tok);
        continue;
      }

      if (tok.upper === 'CASE') {
        blockStack.push({ kind: 'case', baseIndent: indentLevel + 1, prevClause: activeClause });
        appendToken(tok);
        continue;
      }
      if (tok.upper === 'WHEN' || tok.upper === 'ELSE') {
        const top = blockStack[blockStack.length - 1];
        if (top?.kind === 'case') {
          if (currentLine) flushLine();
          indentLevel = top.baseIndent;
          appendToken(tok);
          continue;
        }
        if (tok.upper === 'ELSE') {
          if (currentLine) flushLine();
          const blockBase = top ? top.baseIndent : 0;
          indentLevel = blockBase;
          activeClause = 'ELSE';
          appendToken(tok);
          continue;
        }
      }
      if (tok.upper === 'END') {
        const top = blockStack[blockStack.length - 1];
        if (top?.kind === 'case' || top?.kind === 'begin') {
          if (currentLine) flushLine();
          blockStack.pop();
          indentLevel = Math.max(0, top.baseIndent - 1);
          appendToken(tok);
          if (top.kind === 'begin') activeClause = 'END';
          else if (top.prevClause !== undefined) activeClause = top.prevClause;
          continue;
        }
      }
    }

    // Parentheses handling
    if (tok.value === '(') {
      const closeIdx = findMatchingParen(tokens, i);
      const compact = isSimpleCompactParen(tokens, i, closeIdx, activeClause, parenDepth, kwCase, fnCase, maxWidth);
      if (compact !== null) {
        if (needsSpaceBetween(lastToken, tok, activeClause) && currentLine) {
          currentLine += ' ';
        }
        currentLine += compact;
        lastToken = tokens[closeIdx];
        i = closeIdx;
        continue;
      }

      const nextTok = tokens[i + 1];
      const isSubquery = nextTok?.type === 'word' && (nextTok.upper === 'SELECT' || nextTok.upper === 'WITH');
      const isDdl = (activeClause === 'CREATE TABLE' || lastToken?.upper === 'TABLE') && parenDepth === 0;

      if ((isDdl || needsSpaceBetween(lastToken, tok, activeClause)) && currentLine) currentLine += ' ';
      currentLine += '(';
      flushLine();
      parenDepth++;
      const nextIndent = indentLevel + 1;
      blockStack.push({
        kind: isSubquery ? 'subquery' : isDdl ? 'ddl' : 'paren',
        baseIndent: nextIndent,
        prevClause: activeClause,
      });
      indentLevel = nextIndent;
      lastToken = null;
      continue;
    }

    if (tok.value === ')') {
      if (currentLine) flushLine();
      parenDepth = Math.max(0, parenDepth - 1);
      const popped = blockStack.pop();
      indentLevel = Math.max(0, (popped?.baseIndent ?? indentLevel) - 1);
      if (popped?.prevClause !== undefined) activeClause = popped.prevClause;
      currentLine = ')';
      lastToken = tok;
      continue;
    }

    // Comma breaks for SELECT, DECLARE, CREATE TABLE, CTEs, GROUP BY, ORDER BY, SET, expanded lists
    if (tok.value === ',') {
      const inBlockList = blockStack.some(b => b.kind === 'ddl' || b.kind === 'paren');
      const shouldBreakList =
        activeClause === 'SELECT' ||
        activeClause === 'DECLARE' ||
        activeClause === 'WITH' ||
        activeClause === 'SET' ||
        activeClause === 'GROUP BY' ||
        activeClause === 'ORDER BY' ||
        activeClause === 'CREATE TABLE' ||
        activeClause === 'CREATE PROCEDURE' ||
        activeClause === 'CREATE OR ALTER PROCEDURE' ||
        activeClause === 'CREATE PROC' ||
        activeClause === 'ALTER PROCEDURE' ||
        activeClause === 'VALUES' ||
        inBlockList;

      if (shouldBreakList) {
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        const nextListIndent = activeClause === 'CREATE TABLE' || inBlockList ? blockBase : blockBase + 1;
        if (commaFirst) {
          flushLine();
          indentLevel = nextListIndent;
          currentLine = ',';
          lastToken = tok;
        } else {
          currentLine += ',';
          flushLine();
          indentLevel = nextListIndent;
        }
      } else {
        currentLine += ',';
        lastToken = tok;
      }
      continue;
    }

    if (maxWidth > 0 && currentLine.length >= maxWidth && (tok.type === 'word' || tok.type === 'param' || tok.type === 'ident') && lastToken?.value === ',') {
      flushLine();
      const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
      indentLevel = Math.max(indentLevel, blockBase + 1);
    }

    appendToken(tok, undefined, tokens[i + 1], tokens[i - 1], tokens[i - 2]);
  }

  if (currentLine) flushLine();
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Minifies SQL to a compact single line per statement, stripping comments cleanly. */
export function minifySql(sql: string, keywordCase: SqlKeywordCase = 'preserve'): string {
  if (!sql.trim()) return '';
  const repaired = repairWrappedSql(sql).sql;
  const tokens = tokenizeSql(repaired).filter(t => t.type !== 'line-comment' && t.type !== 'block-comment');
  if (!tokens.length) return '';

  let out = '';
  let prev: SqlToken | null = null;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (needsSpaceBetween(prev, tok)) out += ' ';
    out += formatWord(tok, keywordCase, 'preserve', tokens[i + 1], '', tokens[i - 1], tokens[i - 2]);
    prev = tok;
  }
  return out.trim();
}

export interface SqlLintWarning {
  rule: string;
  message: string;
  severity: 'warn' | 'info';
  line: number;
}

/** Detects common SQL safety and performance anti-patterns without false positives inside strings/comments. */
export function lintSql(sql: string, dialect = 'tsql'): SqlLintWarning[] {
  if (!sql.trim()) return [];
  const repaired = repairWrappedSql(sql).sql;
  const tokens = tokenizeSql(repaired).filter(t => t.type !== 'line-comment' && t.type !== 'block-comment');
  const statements: SqlToken[][] = [[]];
  for (const tok of tokens) {
    if (tok.type === 'punct' && tok.value === ';') {
      statements.push([]);
    } else {
      statements[statements.length - 1].push(tok);
    }
  }

  const warnings: SqlLintWarning[] = [];
  const seen = new Set<string>();
  const add = (rule: string, message: string, line: number, severity: 'warn' | 'info' = 'warn') => {
    if (!seen.has(rule)) {
      seen.add(rule);
      warnings.push({ rule, message, severity, line });
    }
  };

  for (const stmt of statements) {
    if (!stmt.length) continue;
    const words = stmt.filter(t => t.type === 'word').map(t => t.upper);
    const hasWhere = words.includes('WHERE');

    if (stmt[0].type === 'word' && stmt[0].upper === 'UPDATE' && !hasWhere) {
      add('update-no-where', 'UPDATE statement has no WHERE clause.', stmt[0].line, 'warn');
    }
    if (stmt[0].type === 'word' && stmt[0].upper === 'DELETE' && !hasWhere) {
      add('delete-no-where', 'DELETE statement has no WHERE clause.', stmt[0].line, 'warn');
    }
    const nolockTok = stmt.find(t => t.type === 'word' && t.upper === 'NOLOCK');
    if (nolockTok) {
      if (dialect === 'tsql') {
        add('nolock', 'NOLOCK hint can return uncommitted or skipped rows.', nolockTok.line, 'info');
      } else {
        add('nolock-dialect', `WITH (NOLOCK) is SQL Server-only and invalid in ${dialect.toUpperCase()}.`, nolockTok.line, 'warn');
      }
    }
    if (dialect !== 'tsql') {
      const topTok = stmt.find((t, idx) => t.type === 'word' && t.upper === 'TOP' && (stmt[idx + 1]?.type === 'number' || stmt[idx + 1]?.value === '('));
      if (topTok) {
        add('top-dialect', `SELECT TOP (N) is T-SQL syntax; use LIMIT or FETCH FIRST in ${dialect}.`, topTok.line, 'info');
      }
    }
    if (dialect !== 'oracle') {
      const rownumTok = stmt.find(t => t.type === 'word' && t.upper === 'ROWNUM');
      if (rownumTok) {
        add('rownum-dialect', `ROWNUM is Oracle-specific; use TOP/LIMIT or ROW_NUMBER() in ${dialect}.`, rownumTok.line, 'info');
      }
    }

    for (let i = 0; i < stmt.length; i++) {
      const cur = stmt[i];
      const next = stmt[i + 1];
      const next2 = stmt[i + 2];
      const next3 = stmt[i + 3];
      if (cur.type === 'word' && cur.upper === 'SELECT' && next?.value === '*') {
        add('select-star', 'Avoid SELECT * in production queries; specify columns.', cur.line, 'info');
      }
      if (
        cur.type === 'word' && cur.upper === 'NOT' &&
        next?.type === 'word' && next.upper === 'IN' &&
        next2?.value === '(' &&
        next3?.type === 'word' && next3.upper === 'SELECT'
      ) {
        add('not-in-subquery', 'NOT IN (SELECT ...) fails if subquery contains NULL; prefer NOT EXISTS.', cur.line, 'warn');
      }
      if (
        cur.type === 'word' && (cur.upper === 'LIKE' || cur.upper === 'ILIKE') &&
        next?.type === 'string' && /^N?'%/.test(next.value)
      ) {
        add('leading-wildcard', 'Leading wildcard LIKE "%..." prevents index seeks.', cur.line, 'info');
      }
      if (
        cur.type === 'word' &&
        (cur.upper === 'YEAR' || cur.upper === 'MONTH' || cur.upper === 'DAY' || cur.upper === 'LOWER' || cur.upper === 'UPPER' || cur.upper === 'ISNULL' || cur.upper === 'COALESCE') &&
        next?.value === '(' &&
        hasWhere
      ) {
        const whereIdx = words.indexOf('WHERE');
        const beforeThis = stmt.slice(0, i).some(t => t.type === 'word' && t.upper === 'WHERE');
        if (whereIdx !== -1 && beforeThis && next2 && next2.type === 'word') {
          add('non-sargable', `Wrapping column "${next2.value}" in ${cur.upper}() inside WHERE may block index seeks.`, cur.line, 'warn');
        }
      }
      if (
        cur.type === 'word' &&
        /(?:^|_)id$/i.test(cur.value) &&
        (next?.value === '=' || next?.value === '<>' || next?.value === '!=') &&
        next2?.type === 'string' &&
        /^N?'\d+'$/i.test(next2.value)
      ) {
        const beforeThis = stmt.slice(0, i).some(t => t.type === 'word' && (t.upper === 'WHERE' || t.upper === 'ON' || t.upper === 'AND' || t.upper === 'OR'));
        if (beforeThis) {
          add('implicit-conversion', `Numeric string literal compared to "${cur.value}" may cause implicit type conversion.`, cur.line, 'info');
        }
      }
    }
  }
  return warnings;
}

/** Safely strips WITH (NOLOCK) / (NOLOCK) / NOLOCK hints outside string literals and comments. */
export function removeSqlNoLock(sql: string): string {
  if (!sql) return sql;
  return sql.replace(
    /('(?:''|\\.|[^'])*'|--[^\n]*|\/\*[\s\S]*?\*\/)|(\s*,?\s*\bWITH\s*\(\s*NOLOCK\s*\)|\s*\(\s*NOLOCK\s*\)|\s*\bNOLOCK\b\s*,?)/gi,
    (match, literalOrComment) => (literalOrComment ? match : '')
  );
}

/** Formats formatted SQL for embedding directly into application source code. */
export function formatSqlExportString(sql: string, format: SqlStringExportFormat): string {
  switch (format) {
    case 'csharp-verbatim':
      return `@"${sql.replace(/"/g, '""')}"`;
    case 'csharp-raw': {
      let maxQuotes = 2;
      const runs = sql.match(/"+/g);
      if (runs) {
        for (const run of runs) {
          if (run.length > maxQuotes) maxQuotes = run.length;
        }
      }
      const fence = '"'.repeat(Math.max(3, maxQuotes + 1));
      return `${fence}\n${sql}\n${fence}`;
    }
    case 'java-textblock': {
      const escaped = sql.replace(/\\/g, '\\\\').replace(/"""/g, '\\"""');
      return `"""\n${escaped}\n"""`;
    }
    case 'python-triple': {
      const escaped = sql.replace(/\\/g, '\\\\').replace(/"""/g, '\\"""');
      return `"""\n${escaped}\n"""`;
    }
    case 'js-template':
      return '`' + sql.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`';
    case 'json-string':
      return JSON.stringify(sql);
  }
}
