import { Pipe, PipeTransform } from '@angular/core';

export type SyntaxLanguage = 'json' | 'typescript' | 'csharp' | 'sql' | 'connstr';
export type SyntaxTokenType = 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punctuation' | 'whitespace'
  | 'keyword' | 'type' | 'function' | 'property' | 'comment' | 'identifier' | 'param';

export interface SyntaxToken {
  text: string;
  type: SyntaxTokenType;
}

const TYPESCRIPT_KEYWORDS = new Set([
  'export', 'interface', 'type', 'extends', 'implements', 'readonly', 'public', 'private',
  'protected', 'static', 'class', 'enum', 'const', 'let', 'var', 'async', 'return'
]);
const CSHARP_KEYWORDS = new Set([
  'using', 'namespace', 'public', 'private', 'protected', 'internal', 'static', 'class',
  'struct', 'record', 'enum', 'partial', 'sealed', 'get', 'set', 'init', 'return', 'new',
  'readonly', 'required'
]);
const TYPESCRIPT_TYPES = new Set([
  'string', 'number', 'boolean', 'null', 'undefined', 'any', 'unknown', 'never', 'void',
  'object', 'Array', 'Promise'
]);
const CSHARP_TYPES = new Set([
  'string', 'bool', 'byte', 'char', 'decimal', 'double', 'float', 'int', 'long', 'object',
  'short', 'void', 'List'
]);

const SQL_KEYWORDS = new Set([
  'SELECT', 'DISTINCT', 'ALL', 'TOP', 'PERCENT', 'TIES', 'FROM', 'WHERE', 'AND', 'OR', 'NOT',
  'IN', 'IS', 'AS', 'ON', 'USING', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL',
  'OUTER', 'CROSS', 'NATURAL', 'APPLY', 'LATERAL', 'GROUP', 'BY', 'HAVING', 'ORDER',
  'ASC', 'DESC', 'NULLS', 'FIRST', 'LAST', 'LIMIT', 'OFFSET', 'FETCH', 'NEXT', 'PRIOR',
  'ROWS', 'ROW', 'ONLY', 'UNION', 'INTERSECT', 'EXCEPT', 'INSERT', 'INTO', 'VALUES',
  'UPDATE', 'SET', 'DELETE', 'MERGE', 'MATCHED', 'SOURCE', 'TARGET', 'RETURNING',
  'CONFLICT', 'DO', 'NOTHING', 'UPSERT', 'DUPLICATE', 'WITH', 'RECURSIVE', 'WITHIN',
  'CREATE', 'ALTER', 'DROP', 'TRUNCATE', 'RENAME', 'TABLE', 'VIEW', 'MATERIALIZED',
  'INDEX', 'UNIQUE', 'CLUSTERED', 'NONCLUSTERED', 'INCLUDE', 'TEMP', 'TEMPORARY',
  'IF', 'EXISTS', 'ANY', 'SOME', 'PRIMARY', 'KEY', 'KEYS', 'FOREIGN', 'REFERENCES',
  'CHECK', 'DEFAULT', 'CONSTRAINT', 'ADD', 'COLUMN', 'CASCADE', 'RESTRICT', 'NO', 'ACTION',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'CAST', 'OVER', 'PARTITION', 'QUALIFY',
  'WINDOW', 'FILTER', 'GROUPING', 'SETS', 'ROLLUP', 'CUBE', 'PIVOT', 'UNPIVOT',
  'BETWEEN', 'LIKE', 'ILIKE', 'SIMILAR', 'TO', 'ESCAPE', 'GLOB', 'REGEXP', 'RLIKE',
  'MATCH', 'AGAINST', 'CONTAINS', 'FREETEXT', 'FOR', 'OF', 'EACH',
  'BEGIN', 'COMMIT', 'ROLLBACK', 'SAVE', 'SAVEPOINT', 'TRANSACTION', 'TRAN',
  'ISOLATION', 'LEVEL', 'READ', 'COMMITTED', 'UNCOMMITTED', 'REPEATABLE', 'SERIALIZABLE', 'SNAPSHOT',
  'REPLACE', 'EXPLAIN', 'ANALYZE', 'DESCRIBE', 'SHOW', 'PRAGMA', 'VACUUM', 'REINDEX',
  'AUTO_INCREMENT', 'AUTOINCREMENT', 'IDENTITY', 'GENERATED', 'ALWAYS', 'STORED', 'VIRTUAL',
  'GO', 'DECLARE', 'EXEC', 'EXECUTE', 'CALL', 'PROCEDURE', 'PROC', 'FUNCTION',
  'RETURNS', 'RETURN', 'TRIGGER', 'AFTER', 'BEFORE', 'INSTEAD',
  'WHILE', 'LOOP', 'BREAK', 'CONTINUE', 'TRY', 'CATCH', 'THROW', 'RAISERROR', 'PRINT',
  'GRANT', 'REVOKE', 'DENY', 'USE', 'DATABASE', 'SCHEMA', 'OUTPUT', 'INSERTED', 'DELETED',
  'NOLOCK', 'HOLDLOCK', 'UPDLOCK', 'ROWLOCK', 'TABLOCK', 'READPAST', 'OPTION', 'RECOMPILE', 'MAXDOP',
  'COLLATE', 'ENGINE', 'CHARSET', 'UNSIGNED', 'ZEROFILL', 'COMMENT', 'ENABLE', 'DISABLE',
  'WAITFOR', 'DELAY', 'ROWNUM'
]);

const SQL_TYPES = new Set([
  'INT', 'INTEGER', 'BIGINT', 'SMALLINT', 'TINYINT', 'MEDIUMINT', 'DECIMAL', 'NUMERIC',
  'FLOAT', 'DOUBLE', 'PRECISION', 'REAL', 'MONEY', 'SMALLMONEY', 'BOOLEAN',
  'BOOL', 'BIT', 'CHAR', 'NCHAR', 'VARCHAR', 'NVARCHAR', 'VARCHAR2', 'TEXT', 'NTEXT',
  'TINYTEXT', 'MEDIUMTEXT', 'LONGTEXT', 'DATE', 'TIME', 'TIMESTAMP', 'TIMESTAMPTZ',
  'DATETIME', 'DATETIME2', 'SMALLDATETIME', 'DATETIMEOFFSET', 'INTERVAL', 'YEAR',
  'UUID', 'UNIQUEIDENTIFIER', 'SERIAL', 'BIGSERIAL', 'JSON', 'JSONB', 'XML',
  'BLOB', 'CLOB', 'NCLOB', 'BYTEA', 'VARBINARY', 'BINARY', 'ROWVERSION',
  'SYSNAME', 'HIERARCHYID', 'GEOGRAPHY', 'GEOMETRY', 'INET', 'CIDR', 'MACADDR', 'ENUM'
]);

const SQL_NO_PAREN_FUNCTIONS = new Set([
  'CURRENT_TIMESTAMP', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_USER',
  'SESSION_USER', 'SYSTEM_USER', 'SYSDATE', 'SYSTIMESTAMP', 'ROWID'
]);

@Pipe({
  name: 'syntaxHighlight',
  standalone: true
})
export class SyntaxHighlightPipe implements PipeTransform {
  private readonly jsonPattern = /"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\],:]/g;
  private readonly codePattern = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[A-Za-z_$][\w$]*|[{}()[\].,:;<>?=|&!+\-*\/%]/g;

  private readonly sqlPattern = /--[^\r\n]*|\/\*[\s\S]*?\*\/|[NnEe]?'(?:''|\\.|[^'\\])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\[[^\]]+\]|#{1,2}[A-Za-z_]\w*|@@?[A-Za-z_]\w*|[:$][A-Za-z_]\w*|\$\d+|\?(?!\?)|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|::|->>|#>>|<>|!=|<=|>=|\|\||->|#>|:=|\+=|-=|\*=|\/=|%=|[{}()[\].,:;<>?=|&!+\-*\/%]/g;

  transform(source: string | null | undefined, language: SyntaxLanguage = 'json'): SyntaxToken[] {
    if (!source) return [];
    if (language === 'json') return this.tokenizeJson(source);
    if (language === 'sql') return this.tokenizeSqlSyntax(source);
    if (language === 'connstr') return this.tokenizeConnectionString(source);
    return this.tokenizeCode(source, language);
  }

  private tokenizeJson(source: string): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    this.jsonPattern.lastIndex = 0;

    while ((match = this.jsonPattern.exec(source)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ text: source.slice(lastIndex, match.index), type: 'whitespace' });
      }

      const value = match[0];
      let type: SyntaxTokenType;
      if (value.startsWith('"')) {
        type = source.slice(this.jsonPattern.lastIndex).trimStart().startsWith(':') ? 'key' : 'string';
      } else if (value === 'true' || value === 'false') {
        type = 'boolean';
      } else if (value === 'null') {
        type = 'null';
      } else if (/^-?\d/.test(value)) {
        type = 'number';
      } else {
        type = 'punctuation';
      }
      tokens.push({ text: value, type });
      lastIndex = this.jsonPattern.lastIndex;
    }

    if (lastIndex < source.length) {
      tokens.push({ text: source.slice(lastIndex), type: 'whitespace' });
    }
    return tokens;
  }

  private tokenizeCode(source: string, language: 'typescript' | 'csharp'): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    this.codePattern.lastIndex = 0;

    while ((match = this.codePattern.exec(source)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ text: source.slice(lastIndex, match.index), type: 'whitespace' });
      }

      const value = match[0];
      tokens.push({ text: value, type: this.classifyCodeToken(value, source, this.codePattern.lastIndex, language) });
      lastIndex = this.codePattern.lastIndex;
    }

    if (lastIndex < source.length) {
      tokens.push({ text: source.slice(lastIndex), type: 'whitespace' });
    }
    return tokens;
  }

  private tokenizeSqlSyntax(source: string): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    this.sqlPattern.lastIndex = 0;

    while ((match = this.sqlPattern.exec(source)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ text: source.slice(lastIndex, match.index), type: 'whitespace' });
      }
      const value = match[0];
      tokens.push({ text: value, type: this.classifySqlToken(value, source, this.sqlPattern.lastIndex) });
      lastIndex = this.sqlPattern.lastIndex;
    }

    if (lastIndex < source.length) {
      tokens.push({ text: source.slice(lastIndex), type: 'whitespace' });
    }
    return tokens;
  }

  private classifySqlToken(value: string, source: string, afterToken: number): SyntaxTokenType {
    if (value.startsWith('--') || value.startsWith('/*')) return 'comment';
    if (value.startsWith("'") || (/^[NnEe]'/.test(value) && value.length >= 3)) return 'string';
    if (value.startsWith('"') || value.startsWith('`') || (value.startsWith('[') && value.endsWith(']')) || value.startsWith('#')) return 'property';
    if (value.startsWith('@') || value.startsWith('$') || (value.startsWith(':') && value !== '::' && value !== ':=') || value === '?') {
      return 'param';
    }
    if (/^-?\d/.test(value)) return 'number';
    if (/^(?:UNION|::|->>|#>>|<>|!=|<=|>=|\|\||->|#>|:=|[{}()[\].,:;<>?=|&!+\-*\/%])$/.test(value) && !/^[A-Za-z]/.test(value)) {
      return 'punctuation';
    }

    const upper = value.toUpperCase();
    if (upper === 'TRUE' || upper === 'FALSE') return 'boolean';
    if (upper === 'NULL') return 'null';
    if (SQL_KEYWORDS.has(upper)) return 'keyword';
    if (SQL_TYPES.has(upper)) return 'type';
    if (SQL_NO_PAREN_FUNCTIONS.has(upper) || /^\s*\(/.test(source.slice(afterToken))) return 'function';
    const beforeToken = source.slice(0, afterToken - value.length);
    if (/\.\s*$/.test(beforeToken)) return 'property';
    return 'identifier';
  }

  private tokenizeConnectionString(source: string): SyntaxToken[] {
    const trimmed = source.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return this.tokenizeJson(source);
    }

    const tokens: SyntaxToken[] = [];
    const lines = source.split(/(\r?\n)/);

    for (const part of lines) {
      if (part === '\n' || part === '\r\n' || !part) {
        if (part) tokens.push({ text: part, type: 'whitespace' });
        continue;
      }

      if (part.trimStart().startsWith('#') || part.trimStart().startsWith('//')) {
        tokens.push({ text: part, type: 'comment' });
        continue;
      }

      // Highlight URI / JDBC URLs
      const schemeMatch = /^(jdbc:[a-z0-9+.:-]+:\/\/|[a-z][a-z0-9+.-]*:\/\/)(.*)$/i.exec(part);
      if (schemeMatch) {
        tokens.push({ text: schemeMatch[1], type: 'keyword' });
        const rest = schemeMatch[2];
        const qIdx = rest.indexOf('?');
        const body = qIdx === -1 ? rest : rest.slice(0, qIdx);
        const query = qIdx === -1 ? '' : rest.slice(qIdx);

        const atIdx = body.lastIndexOf('@');
        let hostAndPath = body;
        if (atIdx !== -1) {
          const auth = body.slice(0, atIdx);
          const colonIdx = auth.indexOf(':');
          if (colonIdx !== -1) {
            tokens.push({ text: auth.slice(0, colonIdx), type: 'property' });
            tokens.push({ text: ':', type: 'punctuation' });
            tokens.push({ text: auth.slice(colonIdx + 1), type: 'string' });
          } else {
            tokens.push({ text: auth, type: 'property' });
          }
          tokens.push({ text: '@', type: 'punctuation' });
          hostAndPath = body.slice(atIdx + 1);
        }

        const slashIdx = hostAndPath.indexOf('/');
        const hostPort = slashIdx === -1 ? hostAndPath : hostAndPath.slice(0, slashIdx);
        const dbPath = slashIdx === -1 ? '' : hostAndPath.slice(slashIdx);
        const portIdx = hostPort.lastIndexOf(':');
        if (portIdx !== -1 && /^\d+$/.test(hostPort.slice(portIdx + 1))) {
          tokens.push({ text: hostPort.slice(0, portIdx), type: 'type' });
          tokens.push({ text: ':', type: 'punctuation' });
          tokens.push({ text: hostPort.slice(portIdx + 1), type: 'number' });
        } else {
          tokens.push({ text: hostPort, type: 'type' });
        }
        if (dbPath) {
          tokens.push({ text: dbPath, type: 'string' });
        }

        if (query) {
          this.pushDelimitedKvTokens(query, tokens, ['?', '&']);
        }
        continue;
      }

      // Highlight .env VAR=... or Key=Value;... strings
      this.pushDelimitedKvTokens(part, tokens, [';']);
    }

    return tokens;
  }

  private pushDelimitedKvTokens(text: string, tokens: SyntaxToken[], delimiters: string[]): void {
    const escaped = delimiters.map(d => '\\' + d).join('');
    const segRe = new RegExp(`([^${escaped}]+)|([${escaped}])`, 'g');
    let m: RegExpExecArray | null;
    while ((m = segRe.exec(text)) !== null) {
      if (m[2]) {
        tokens.push({ text: m[2], type: 'punctuation' });
        continue;
      }
      const seg = m[1];
      const eqIdx = seg.indexOf('=');
      if (eqIdx === -1) {
        tokens.push({ text: seg, type: 'identifier' });
        continue;
      }
      const key = seg.slice(0, eqIdx);
      const val = seg.slice(eqIdx + 1);
      tokens.push({ text: key, type: 'property' });
      tokens.push({ text: '=', type: 'punctuation' });
      const valTrim = val.trim();
      const lowerVal = valTrim.toLowerCase();
      let valType: SyntaxTokenType = 'string';
      if (lowerVal === 'true' || lowerVal === 'false') valType = 'boolean';
      else if (/^-?\d+(\.\d+)?$/.test(valTrim)) valType = 'number';
      tokens.push({ text: val, type: valType });
    }
  }

  private classifyCodeToken(
    value: string,
    source: string,
    afterToken: number,
    language: 'typescript' | 'csharp'
  ): SyntaxTokenType {
    if (value.startsWith('//') || value.startsWith('/*')) return 'comment';
    if (/^["'`]/.test(value)) return 'string';
    if (/^-?\d/.test(value)) return 'number';
    if (/^[{}()[\].,:;<>?=|&!+\-*\/%]$/.test(value)) return 'punctuation';

    const keywords = language === 'typescript' ? TYPESCRIPT_KEYWORDS : CSHARP_KEYWORDS;
    if (keywords.has(value)) return 'keyword';

    const types = language === 'typescript' ? TYPESCRIPT_TYPES : CSHARP_TYPES;
    if (types.has(value)) return 'type';

    const previous = tokensSignificantBefore(source, afterToken - value.length);
    if (previous && ['interface', 'type', 'class', 'struct', 'record', 'enum', 'namespace'].includes(previous)) {
      return 'type';
    }

    const rest = source.slice(afterToken);
    if (language === 'typescript' && /^\s*:/.test(rest)) return 'property';
    if (language === 'csharp' && /^\s*\{\s*(?:get|set|init)\b/.test(rest)) return 'property';
    if (/^[A-Z]/.test(value)) return 'type';
    return 'identifier';
  }
}

function tokensSignificantBefore(source: string, index: number): string {
  const preceding = source.slice(0, index).trimEnd();
  const match = /([A-Za-z_$][\w$]*)$/.exec(preceding);
  return match?.[1] ?? '';
}
