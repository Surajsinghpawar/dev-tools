export type SqlKeywordCase = 'upper' | 'lower' | 'preserve';
export type SqlIndentStyle = '2' | '4' | 'tab';

export interface SqlFormatOptions {
  keywordCase: SqlKeywordCase;
  indent: SqlIndentStyle;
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
  const len = sql.length;

  while (i < len) {
    const ch = sql[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Line comment --
    if (ch === '-' && sql[i + 1] === '-') {
      let end = sql.indexOf('\n', i);
      if (end === -1) end = len;
      const val = sql.slice(i, end).trimEnd();
      tokens.push({ type: 'line-comment', value: val, upper: val });
      i = end;
      continue;
    }

    // Block comment /* ... */
    if (ch === '/' && sql[i + 1] === '*') {
      let end = sql.indexOf('*/', i + 2);
      end = end === -1 ? len : end + 2;
      const val = sql.slice(i, end);
      tokens.push({ type: 'block-comment', value: val, upper: val });
      i = end;
      continue;
    }

    // Single-quoted string literal (including T-SQL N'...' and Postgres E'...')
    if (ch === "'" || ((ch === 'N' || ch === 'n' || ch === 'E' || ch === 'e') && sql[i + 1] === "'")) {
      let j = ch === "'" ? i + 1 : i + 2;
      while (j < len) {
        if (sql[j] === "'" && sql[j + 1] === "'") { j += 2; continue; }
        if (sql[j] === '\\' && j + 1 < len) { j += 2; continue; }
        if (sql[j] === "'") { j++; break; }
        j++;
      }
      const val = sql.slice(i, j);
      tokens.push({ type: 'string', value: val, upper: val });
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
        tokens.push({ type: 'ident', value: val, upper: val.toUpperCase() });
        i = j;
        continue;
      }
    }

    // Double-quoted or backtick identifier
    if (ch === '"' || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < len) {
        if (sql[j] === quote && sql[j + 1] === quote) { j += 2; continue; }
        if (sql[j] === quote) { j++; break; }
        j++;
      }
      const val = sql.slice(i, j);
      tokens.push({ type: 'ident', value: val, upper: val });
      i = j;
      continue;
    }

    // T-SQL bracketed identifier [...]
    if (ch === '[') {
      const end = sql.indexOf(']', i + 1);
      if (end !== -1) {
        const val = sql.slice(i, end + 1);
        tokens.push({ type: 'ident', value: val, upper: val });
        i = end + 1;
        continue;
      }
    }

    // Parameters & system globals: @@ROWCOUNT, @name, :name, $1 / $name, ?
    if (ch === '?' && sql[i + 1] !== '?') {
      tokens.push({ type: 'param', value: '?', upper: '?' });
      i++;
      continue;
    }
    if (ch === '@' && sql[i + 1] === '@' && i + 2 < len && /[A-Za-z_]/.test(sql[i + 2])) {
      let j = i + 3;
      while (j < len && /[A-Za-z0-9_]/.test(sql[j])) j++;
      const val = sql.slice(i, j);
      tokens.push({ type: 'param', value: val, upper: val.toUpperCase() });
      i = j;
      continue;
    }
    if ((ch === '@' || ch === '$' || (ch === ':' && sql[i + 1] !== ':')) && i + 1 < len && /[A-Za-z0-9_]/.test(sql[i + 1])) {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_.]/.test(sql[j])) j++;
      const val = sql.slice(i, j);
      tokens.push({ type: 'param', value: val, upper: val });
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
      tokens.push({ type: 'number', value: val, upper: val });
      i = j;
      continue;
    }

    // Words (keywords / identifiers)
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_$]/.test(sql[j])) j++;
      const val = sql.slice(i, j);
      tokens.push({ type: 'word', value: val, upper: val.toUpperCase() });
      i = j;
      continue;
    }

    // Punctuation
    if (ch === '(' || ch === ')' || ch === ',' || ch === ';' || ch === '.') {
      tokens.push({ type: 'punct', value: ch, upper: ch });
      i++;
      continue;
    }

    // Multi-char operators
    const two = sql.slice(i, i + 2);
    const three = sql.slice(i, i + 3);
    if (three === '->>' || three === '#>>') {
      tokens.push({ type: 'op', value: three, upper: three });
      i += 3;
      continue;
    }
    if (['<>', '!=', '<=', '>=', '||', '::', '->', '#>', ':=', '+=', '-=', '*=', '/=', '%=', '!<', '!>'].includes(two)) {
      tokens.push({ type: 'op', value: two, upper: two });
      i += 2;
      continue;
    }

    tokens.push({ type: 'op', value: ch, upper: ch });
    i++;
  }

  return tokens;
}

function formatWord(tok: SqlToken, kwCase: SqlKeywordCase): string {
  if (tok.type !== 'word' || !SQL_KEYWORDS.has(tok.upper)) return tok.value;
  if (kwCase === 'upper') return tok.upper;
  if (kwCase === 'lower') return tok.value.toLowerCase();
  return tok.value;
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
  kwCase: SqlKeywordCase
): string | null {
  if (closeIdx === -1) return null;
  if ((prevClause === 'CREATE TABLE' && parenDepth === 0) || prevClause === 'VALUES') return null;

  let estLen = 2;
  const innerParts: string[] = [];
  for (let i = openIdx + 1; i < closeIdx; i++) {
    const t = tokens[i];
    if (t.type === 'line-comment' || t.type === 'block-comment') return null;
    if (t.type === 'word' && (t.upper === 'SELECT' || t.upper === 'WITH')) return null;
    const text = formatWord(t, kwCase);
    estLen += text.length + 1;
    if (estLen > 68) return null;
    innerParts.push(text);
  }
  void innerParts;
  return renderFlatRange(tokens, openIdx, closeIdx, kwCase);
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

function renderFlatRange(tokens: SqlToken[], start: number, end: number, kwCase: SqlKeywordCase): string {
  let out = '';
  let prev: SqlToken | null = null;
  for (let i = start; i <= end; i++) {
    const tok = tokens[i];
    if (needsSpaceBetween(prev, tok)) out += ' ';
    out += formatWord(tok, kwCase);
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

  const appendToken = (tok: SqlToken, textOverride?: string) => {
    const text = textOverride ?? formatWord(tok, kwCase);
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
      const synthTok: SqlToken = { type: 'word', value: renderedWords, upper: phrase };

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
        appendToken(tok);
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
      const compact = isSimpleCompactParen(tokens, i, closeIdx, activeClause, parenDepth, kwCase);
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
      currentLine += ',';
      const inBlockList = blockStack.some(b => b.kind === 'ddl' || b.kind === 'paren');
      if (
        activeClause === 'SELECT' ||
        activeClause === 'SET' ||
        activeClause === 'GROUP BY' ||
        activeClause === 'ORDER BY' ||
        activeClause === 'CREATE TABLE' ||
        activeClause === 'VALUES' ||
        inBlockList
      ) {
        flushLine();
        const blockBase = blockStack.length ? blockStack[blockStack.length - 1].baseIndent : 0;
        indentLevel = activeClause === 'CREATE TABLE' || inBlockList ? blockBase : blockBase + 1;
      } else {
        lastToken = tok;
      }
      continue;
    }

    appendToken(tok);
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
  const add = (rule: string, message: string, severity: 'warn' | 'info' = 'warn') => {
    if (!seen.has(rule)) {
      seen.add(rule);
      warnings.push({ rule, message, severity });
    }
  };

  for (const stmt of statements) {
    if (!stmt.length) continue;
    const words = stmt.filter(t => t.type === 'word').map(t => t.upper);
    const hasWhere = words.includes('WHERE');

    if (stmt[0].type === 'word' && stmt[0].upper === 'UPDATE' && !hasWhere) {
      add('update-no-where', 'UPDATE statement has no WHERE clause.', 'warn');
    }
    if (stmt[0].type === 'word' && stmt[0].upper === 'DELETE' && !hasWhere) {
      add('delete-no-where', 'DELETE statement has no WHERE clause.', 'warn');
    }
    if (words.includes('NOLOCK')) {
      add('nolock', 'NOLOCK hint can return uncommitted or skipped rows.', 'info');
    }

    for (let i = 0; i < stmt.length; i++) {
      const cur = stmt[i];
      const next = stmt[i + 1];
      const next2 = stmt[i + 2];
      const next3 = stmt[i + 3];
      if (cur.type === 'word' && cur.upper === 'SELECT' && next?.value === '*') {
        add('select-star', 'Avoid SELECT * in production queries; specify columns.', 'info');
      }
      if (
        cur.type === 'word' && cur.upper === 'NOT' &&
        next?.type === 'word' && next.upper === 'IN' &&
        next2?.value === '(' &&
        next3?.type === 'word' && next3.upper === 'SELECT'
      ) {
        add('not-in-subquery', 'NOT IN (SELECT ...) fails if subquery contains NULL; prefer NOT EXISTS.', 'warn');
      }
      if (
        cur.type === 'word' && (cur.upper === 'LIKE' || cur.upper === 'ILIKE') &&
        next?.type === 'string' && /^N?'%/.test(next.value)
      ) {
        add('leading-wildcard', 'Leading wildcard LIKE "%..." prevents index seeks.', 'info');
      }
    }
  }
  return warnings;
}
