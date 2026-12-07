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
  'CURSOR', 'OPEN', 'CLOSE', 'DEALLOCATE', 'READONLY', 'OUTPUT', 'OR', 'ALTER'
]);

const SQL_FUNCTION_NAMES = new Set([
  'COUNT', 'COUNT_BIG', 'SUM', 'AVG', 'MIN', 'MAX',
  'COALESCE', 'ISNULL', 'NULLIF', 'IIF', 'CHOOSE',
  'CAST', 'CONVERT', 'TRY_CAST', 'TRY_CONVERT', 'PARSE', 'TRY_PARSE',
  'GETDATE', 'GETUTCDATE', 'SYSDATETIME', 'SYSUTCDATETIME', 'CURRENT_TIMESTAMP', 'NOW',
  'DATEADD', 'DATEDIFF', 'DATEPART', 'DATENAME', 'DATE_TRUNC', 'EXTRACT', 'EOMONTH',
  'YEAR', 'MONTH', 'DAY', 'TO_CHAR', 'TO_DATE', 'TO_TIMESTAMP',
  'LEN', 'LENGTH', 'CHAR_LENGTH', 'DATALENGTH', 'LOWER', 'UPPER', 'TRIM', 'LTRIM', 'RTRIM',
  'SUBSTRING', 'SUBSTR', 'LEFT', 'RIGHT', 'REPLACE', 'STUFF', 'CHARINDEX', 'PATINDEX', 'INSTR',
  'CONCAT', 'CONCAT_WS', 'STRING_AGG', 'STRING_SPLIT', 'FORMAT', 'REPLICATE', 'REVERSE',
  'ROUND', 'FLOOR', 'CEILING', 'CEIL', 'ABS', 'POWER', 'SQRT', 'SIGN', 'MOD',
  'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'NTILE', 'LAG', 'LEAD', 'FIRST_VALUE', 'LAST_VALUE',
  'JSON_VALUE', 'JSON_QUERY', 'JSON_MODIFY', 'OPENJSON', 'JSON_EXTRACT', 'JSONB_EXTRACT_PATH_TEXT',
  'NEWID', 'GEN_RANDOM_UUID', 'UUID_GENERATE_V4', 'EXISTS'
]);

const NON_FUNC_CONTEXT_CLAUSES = new Set([
  'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE', 'TRUNCATE TABLE', 'INSERT INTO', 'MERGE INTO'
]);

const MAJOR_CLAUSES = new Set([
  'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY',
  'LIMIT', 'OFFSET', 'FETCH', 'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT',
  'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'RETURNING',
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
  activeClause: string
): boolean {
  if (tok.type !== 'word' || nextTok?.value !== '(') return false;
  if (NON_FUNCTION_WORDS.has(tok.upper)) return false;
  if (activeClause === 'WITH' || NON_FUNC_CONTEXT_CLAUSES.has(activeClause)) return false;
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
  activeClause = ''
): string {
  if (tok.type !== 'word') return tok.value;
  if (isFunctionToken(tok, nextTok, activeClause)) {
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
    const text = formatWord(t, kwCase, fnCase, tokens[i + 1], prevClause);
    estLen += text.length + 1;
    if (estLen > maxLineWidth) return null;
  }
  return renderFlatRange(tokens, openIdx, closeIdx, kwCase, fnCase, prevClause);
}

function needsSpaceBetween(prev: SqlToken | null, curr: SqlToken): boolean {
  if (!prev) return false;
  if (prev.value === '(' || curr.value === ')' || curr.value === ',' || curr.value === ';') return false;
  if (prev.value === '.' || curr.value === '.' || prev.value === '::' || curr.value === '::') return false;
  if (prev.type === 'word' && curr.value === '(') {
    return ['IN', 'NOT', 'ON', 'AS', 'VALUES', 'EXISTS', 'AND', 'OR', 'USING', 'CHECK', 'WHEN', 'CASE', 'WHERE', 'WITH'].includes(prev.upper);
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
    if (needsSpaceBetween(prev, tok)) out += ' ';
    out += formatWord(tok, kwCase, fnCase, tokens[i + 1], activeClause);
    prev = tok;
  }
  return out;
}

/** Formats raw SQL into consistently indented, readable multi-line statements. */
export function formatSql(sql: string, options: SqlFormatOptions): string {
  if (!sql.trim()) return '';
  const tokens = tokenizeSql(sql);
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
  const blockStack: Array<{ kind: 'subquery' | 'ddl' | 'paren' | 'case' | 'begin'; baseIndent: number }> = [];

  const flushLine = () => {
    const trimmed = currentLine.trimEnd();
    if (trimmed) {
      lines.push(indentUnit.repeat(Math.max(0, indentLevel)) + trimmed);
    }
    currentLine = '';
    lastToken = null;
  };

  const appendToken = (tok: SqlToken, textOverride?: string, nextTok?: SqlToken) => {
    const text = textOverride ?? formatWord(tok, kwCase, fnCase, nextTok, activeClause);
    if (currentLine && needsSpaceBetween(lastToken, tok)) {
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

    // Statement terminator
    if (tok.value === ';') {
      currentLine += ';';
      flushLine();
      indentLevel = 0;
      parenDepth = 0;
      blockStack.length = 0;
      activeClause = '';
      if (options.blankLinesBetweenStatements !== false && i < tokens.length - 1) {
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

      if ((tok.upper === 'AND' || tok.upper === 'OR') && (activeClause === 'WHERE' || activeClause === 'HAVING' || activeClause === 'JOIN' || activeClause === 'ON')) {
        if (currentLine) flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = blockBase + 1;
        appendToken(tok);
        continue;
      }

      if (tok.upper === 'CASE') {
        blockStack.push({ kind: 'case', baseIndent: indentLevel + 1 });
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
          continue;
        }
      }
    }

    // Parentheses handling
    if (tok.value === '(') {
      const closeIdx = findMatchingParen(tokens, i);
      const compact = isSimpleCompactParen(tokens, i, closeIdx, activeClause, parenDepth, kwCase, fnCase, maxWidth);
      if (compact !== null) {
        if (needsSpaceBetween(lastToken, tok) && currentLine) {
          currentLine += ' ';
        }
        currentLine += compact;
        lastToken = tokens[closeIdx];
        i = closeIdx;
        continue;
      }

      const nextTok = tokens[i + 1];
      const isSubquery = nextTok?.type === 'word' && (nextTok.upper === 'SELECT' || nextTok.upper === 'WITH');
      const isDdl = activeClause === 'CREATE TABLE' && parenDepth === 0;

      if ((isDdl || needsSpaceBetween(lastToken, tok)) && currentLine) currentLine += ' ';
      currentLine += '(';
      flushLine();
      parenDepth++;
      const nextIndent = indentLevel + 1;
      blockStack.push({
        kind: isSubquery ? 'subquery' : isDdl ? 'ddl' : 'paren',
        baseIndent: nextIndent,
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
      currentLine = ')';
      lastToken = tok;
      continue;
    }

    // Comma breaks for SELECT, CREATE TABLE, GROUP BY, ORDER BY, SET, expanded lists
    if (tok.value === ',') {
      const inBlockList = blockStack.some(b => b.kind === 'ddl' || b.kind === 'paren');
      const shouldBreakList =
        activeClause === 'SELECT' ||
        activeClause === 'SET' ||
        activeClause === 'GROUP BY' ||
        activeClause === 'ORDER BY' ||
        activeClause === 'CREATE TABLE' ||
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

    appendToken(tok, undefined, tokens[i + 1]);
  }

  if (currentLine) flushLine();
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Minifies SQL to a compact single line per statement, stripping comments cleanly. */
export function minifySql(sql: string, keywordCase: SqlKeywordCase = 'preserve'): string {
  if (!sql.trim()) return '';
  const tokens = tokenizeSql(sql).filter(t => t.type !== 'line-comment' && t.type !== 'block-comment');
  if (!tokens.length) return '';

  let out = '';
  let prev: SqlToken | null = null;
  for (const tok of tokens) {
    if (needsSpaceBetween(prev, tok)) out += ' ';
    out += formatWord(tok, keywordCase);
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
export function lintSql(sql: string): SqlLintWarning[] {
  if (!sql.trim()) return [];
  const tokens = tokenizeSql(sql).filter(t => t.type !== 'line-comment' && t.type !== 'block-comment');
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
      add('nolock', 'NOLOCK hint can return uncommitted or skipped rows.', nolockTok.line, 'info');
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
