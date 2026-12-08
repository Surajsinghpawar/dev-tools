export type SqlTokenKind =
  | 'word'
  | 'identifier'
  | 'string'
  | 'number'
  | 'symbol'
  | 'operator';

export type SqlIdentQuoteStyle = 'none' | 'bracket' | 'double' | 'backtick';

export interface SqlToken {
  kind: SqlTokenKind;
  value: string;
  upper: string;
  raw: string;
  quoteStyle?: SqlIdentQuoteStyle;
  isUnicodeString?: boolean;
  line: number;
  column: number;
  offset: number;
  endOffset: number;
  precededByNewline: boolean;
}

export interface SqlTokenizerResult {
  tokens: SqlToken[];
  comments: Array<{ text: string; block: boolean; line: number; column: number }>;
  source: string;
}

const TWO_CHAR_OPERATORS = new Set([
  '<>',
  '!=',
  '<=',
  '>=',
  '::',
  '+=',
  '-=',
  '*=',
  '/=',
  '||',
  '&&',
]);

const SINGLE_SYMBOLS = new Set(['(', ')', ',', ';', '.', '[', ']', '{', '}', ':']);
const OPERATOR_CHARS = new Set(['=', '<', '>', '!', '+', '-', '*', '/', '%', '&', '|', '^', '~', '@', '#']);

function isWordStart(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    ch === '_' ||
    ch === '@' ||
    ch === '#' ||
    ch === '$'
  );
}

function isWordPart(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    isWordStart(ch) ||
    (code >= 48 && code <= 57)
  );
}

function isDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 48 && code <= 57;
}

/**
 * Lexical scanner for T-SQL, PostgreSQL, MySQL, and SQLite DDL scripts.
 * Runs in single-pass O(N) time while tracking exact 1-based line and column offsets.
 */
export function tokenizeSql(input: string): SqlTokenizerResult {
  const tokens: SqlToken[] = [];
  const comments: Array<{ text: string; block: boolean; line: number; column: number }> = [];
  const len = input.length;

  let i = 0;
  let line = 1;
  let column = 1;
  let precededByNewline = false;

  const advanceChar = (): string => {
    const ch = input[i++];
    if (ch === '\n') {
      line++;
      column = 1;
      precededByNewline = true;
    } else if (ch === '\r') {
      if (input[i] === '\n') i++;
      line++;
      column = 1;
      precededByNewline = true;
    } else {
      column++;
    }
    return ch;
  };

  while (i < len) {
    const startOffset = i;
    const startLine = line;
    const startCol = column;
    const ch = input[i];
    const next = input[i + 1];

    // Whitespace (preserving line/column and newline flag)
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v') {
      advanceChar();
      continue;
    }

    // Line comment: -- ...
    if (ch === '-' && next === '-') {
      advanceChar();
      advanceChar();
      let body = '';
      while (i < len && input[i] !== '\n' && input[i] !== '\r') {
        body += advanceChar();
      }
      comments.push({ text: body.trim(), block: false, line: startLine, column: startCol });
      continue;
    }

    // MySQL hash line comment: # ... (at line start or preceded by space)
    if (ch === '#' && precededByNewline) {
      advanceChar();
      let body = '';
      while (i < len && input[i] !== '\n' && input[i] !== '\r') {
        body += advanceChar();
      }
      comments.push({ text: body.trim(), block: false, line: startLine, column: startCol });
      continue;
    }

    // Block comment: /* ... */ (supports nesting for T-SQL)
    if (ch === '/' && next === '*') {
      advanceChar();
      advanceChar();
      let depth = 1;
      let body = '';
      while (i < len && depth > 0) {
        if (input[i] === '/' && input[i + 1] === '*') {
          body += advanceChar() + advanceChar();
          depth++;
        } else if (input[i] === '*' && input[i + 1] === '/') {
          advanceChar();
          advanceChar();
          depth--;
          if (depth > 0) body += '*/';
        } else {
          body += advanceChar();
        }
      }
      comments.push({ text: body.trim(), block: true, line: startLine, column: startCol });
      continue;
    }

    const tokenNewline = precededByNewline;
    precededByNewline = false;

    // Bracketed identifier: [User Name] with ]] escape (note: empty [] after a word like TEXT[] is array suffix, not identifier)
    if (ch === '[' && next !== ']') {
      advanceChar();
      let val = '';
      let closed = false;
      while (i < len) {
        if (input[i] === ']') {
          if (input[i + 1] === ']') {
            val += ']';
            advanceChar();
            advanceChar();
            continue;
          }
          advanceChar();
          closed = true;
          break;
        }
        val += advanceChar();
      }
      if (!closed) {
        throw new Error(`Line ${startLine}: Unclosed bracketed identifier "[${val.slice(0, 30)}".`);
      }
      tokens.push({
        kind: 'identifier',
        value: val,
        upper: val.toUpperCase(),
        raw: input.slice(startOffset, i),
        quoteStyle: 'bracket',
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // Double-quoted identifier: "Order Details" with "" escape
    if (ch === '"') {
      advanceChar();
      let val = '';
      let closed = false;
      while (i < len) {
        if (input[i] === '"') {
          if (input[i + 1] === '"') {
            val += '"';
            advanceChar();
            advanceChar();
            continue;
          }
          advanceChar();
          closed = true;
          break;
        }
        val += advanceChar();
      }
      if (!closed) {
        throw new Error(`Line ${startLine}: Unclosed double-quoted identifier.`);
      }
      tokens.push({
        kind: 'identifier',
        value: val,
        upper: val.toUpperCase(),
        raw: input.slice(startOffset, i),
        quoteStyle: 'double',
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // Backtick identifier: `film_actor` with `` escape
    if (ch === '`') {
      advanceChar();
      let val = '';
      let closed = false;
      while (i < len) {
        if (input[i] === '`') {
          if (input[i + 1] === '`') {
            val += '`';
            advanceChar();
            advanceChar();
            continue;
          }
          advanceChar();
          closed = true;
          break;
        }
        val += advanceChar();
      }
      if (!closed) {
        throw new Error(`Line ${startLine}: Unclosed backtick identifier.`);
      }
      tokens.push({
        kind: 'identifier',
        value: val,
        upper: val.toUpperCase(),
        raw: input.slice(startOffset, i),
        quoteStyle: 'backtick',
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // National character literal N'...' or standard string literal '...'
    if (ch === "'" || ((ch === 'N' || ch === 'n') && next === "'")) {
      const isUnicode = ch === 'N' || ch === 'n';
      if (isUnicode) advanceChar();
      advanceChar(); // opening '
      let val = '';
      let closed = false;
      while (i < len) {
        if (input[i] === "'") {
          if (input[i + 1] === "'") {
            val += "'";
            advanceChar();
            advanceChar();
            continue;
          }
          advanceChar();
          closed = true;
          break;
        }
        if (input[i] === '\\' && input[i + 1] !== undefined) {
          advanceChar();
          val += advanceChar();
          continue;
        }
        val += advanceChar();
      }
      if (!closed) {
        throw new Error(`Line ${startLine}: Unclosed string literal.`);
      }
      tokens.push({
        kind: 'string',
        value: val,
        upper: val.toUpperCase(),
        raw: input.slice(startOffset, i),
        isUnicodeString: isUnicode,
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // PostgreSQL dollar-quoted string $$...$$ or $tag$...$tag$
    if (ch === '$') {
      const tagMatch = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(input.slice(i));
      if (tagMatch) {
        const delim = tagMatch[0];
        for (let k = 0; k < delim.length; k++) advanceChar();
        const closeIdx = input.indexOf(delim, i);
        const endBodyIdx = closeIdx === -1 ? len : closeIdx;
        let val = '';
        while (i < endBodyIdx) {
          val += advanceChar();
        }
        if (closeIdx !== -1) {
          for (let k = 0; k < delim.length; k++) advanceChar();
        }
        tokens.push({
          kind: 'string',
          value: val,
          upper: val.toUpperCase(),
          raw: input.slice(startOffset, i),
          line: startLine,
          column: startCol,
          offset: startOffset,
          endOffset: i,
          precededByNewline: tokenNewline,
        });
        continue;
      }
    }

    // Numeric literal (hex 0x..., integer, or decimal)
    if (isDigit(ch) || (ch === '.' && next !== undefined && isDigit(next))) {
      let numStr = '';
      if (ch === '0' && (next === 'x' || next === 'X')) {
        numStr += advanceChar() + advanceChar();
        while (i < len && /[0-9A-Fa-f]/.test(input[i])) {
          numStr += advanceChar();
        }
      } else {
        let seenDot = false;
        while (i < len) {
          const cur = input[i];
          if (isDigit(cur)) {
            numStr += advanceChar();
          } else if (cur === '.' && !seenDot && input[i + 1] !== undefined && isDigit(input[i + 1])) {
            seenDot = true;
            numStr += advanceChar();
          } else if ((cur === 'e' || cur === 'E') && (isDigit(input[i + 1] ?? '') || input[i + 1] === '+' || input[i + 1] === '-')) {
            numStr += advanceChar();
            if (input[i] === '+' || input[i] === '-') numStr += advanceChar();
          } else {
            break;
          }
        }
      }
      tokens.push({
        kind: 'number',
        value: numStr,
        upper: numStr.toUpperCase(),
        raw: numStr,
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // Words (keywords or unquoted identifiers)
    if (isWordStart(ch)) {
      let word = '';
      while (i < len && isWordPart(input[i])) {
        word += advanceChar();
      }
      tokens.push({
        kind: 'word',
        value: word,
        upper: word.toUpperCase(),
        raw: word,
        quoteStyle: 'none',
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // Two-character operators
    if (next !== undefined && TWO_CHAR_OPERATORS.has(ch + next)) {
      const op = advanceChar() + advanceChar();
      tokens.push({
        kind: 'operator',
        value: op,
        upper: op,
        raw: op,
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // Single punctuation / symbols
    if (SINGLE_SYMBOLS.has(ch)) {
      const sym = advanceChar();
      tokens.push({
        kind: 'symbol',
        value: sym,
        upper: sym,
        raw: sym,
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // Single operators
    if (OPERATOR_CHARS.has(ch)) {
      const op = advanceChar();
      tokens.push({
        kind: 'operator',
        value: op,
        upper: op,
        raw: op,
        line: startLine,
        column: startCol,
        offset: startOffset,
        endOffset: i,
        precededByNewline: tokenNewline,
      });
      continue;
    }

    // Unknown/other punctuation character — consume cleanly rather than looping infinitely
    const other = advanceChar();
    tokens.push({
      kind: 'symbol',
      value: other,
      upper: other.toUpperCase(),
      raw: other,
      line: startLine,
      column: startCol,
      offset: startOffset,
      endOffset: i,
      precededByNewline: tokenNewline,
    });
  }

  return { tokens, comments, source: input };
}
