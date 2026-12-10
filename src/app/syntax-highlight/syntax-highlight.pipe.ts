import { Pipe, PipeTransform } from '@angular/core';

export type SyntaxLanguage =
  | 'json'
  | 'typescript'
  | 'csharp'
  | 'java'
  | 'sql'
  | 'connstr'
  | 'stacktrace'
  | 'yaml'
  | 'xml'
  | 'properties';
export type SyntaxTokenType = 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punctuation' | 'whitespace'
  | 'keyword' | 'type' | 'function' | 'property' | 'comment' | 'identifier' | 'param' | 'error';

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
const JAVA_KEYWORDS = new Set([
  'package', 'import', 'public', 'private', 'protected', 'static', 'final', 'abstract',
  'class', 'interface', 'record', 'enum', 'extends', 'implements', 'permits', 'sealed', 'non-sealed',
  'void', 'return', 'new', 'this', 'super', 'if', 'else', 'for', 'while', 'do', 'switch', 'case',
  'default', 'break', 'continue', 'try', 'catch', 'finally', 'throw', 'throws', 'var', 'true', 'false', 'null'
]);
const JAVA_TYPES = new Set([
  'String', 'Long', 'Integer', 'Double', 'Float', 'BigDecimal', 'Boolean', 'Byte', 'Short', 'Character',
  'Object', 'UUID', 'Instant', 'LocalDate', 'LocalDateTime', 'OffsetDateTime', 'ZonedDateTime', 'Duration',
  'List', 'ArrayList', 'Set', 'HashSet', 'Map', 'HashMap', 'Optional', 'Stream', 'ResponseEntity',
  'RestClient', 'WebClient', 'HttpExchange', 'long', 'int', 'double', 'float', 'boolean', 'byte', 'char', 'short'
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
  private readonly codePattern = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|@[A-Za-z_]\w*|"""[\s\S]*?"""|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[LlFfDd]?|[A-Za-z_$][\w$]*|[{}()[\].,:;<>?=|&!+\-*\/%]/g;

  private readonly sqlPattern = /--[^\r\n]*|\/\*[\s\S]*?\*\/|[NnEe]?'(?:''|\\.|[^'\\])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\[[^\]]+\]|#{1,2}[A-Za-z_]\w*|@@?[A-Za-z_]\w*|[:$][A-Za-z_]\w*|\$\d+|\?(?!\?)|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|::|->>|#>>|<>|!=|<=|>=|\|\||->|#>|:=|\+=|-=|\*=|\/=|%=|[{}()[\].,:;<>?=|&!+\-*\/%]/g;

  transform(source: string | null | undefined, language: SyntaxLanguage = 'json'): SyntaxToken[] {
    if (!source) return [];
    // Guard large payloads so huge generated outputs never stall DOM span creation
    if (source.length > 60_000) {
      return [{ text: source, type: 'identifier' }];
    }
    if (language === 'json') return this.tokenizeJson(source);
    if (language === 'sql') return this.tokenizeSqlSyntax(source);
    if (language === 'connstr') return this.tokenizeConnectionString(source);
    if (language === 'stacktrace') return this.tokenizeStackTrace(source);
    if (language === 'yaml') return this.tokenizeYaml(source);
    if (language === 'xml') return this.tokenizeXml(source);
    if (language === 'properties') return this.tokenizeProperties(source);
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

  private tokenizeCode(source: string, language: 'typescript' | 'csharp' | 'java'): SyntaxToken[] {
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

  private tokenizeYaml(source: string): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    const lines = source.split(/(\r?\n)/);
    for (const part of lines) {
      if (part === '\n' || part === '\r\n' || !part) {
        if (part) tokens.push({ text: part, type: 'whitespace' });
        continue;
      }
      if (/^\s*(?:---| \.\.\.|\.\.\.)\s*$/.test(part)) {
        tokens.push({ text: part, type: 'punctuation' });
        continue;
      }
      if (/^\s*#/.test(part)) {
        tokens.push({ text: part, type: 'comment' });
        continue;
      }

      const keyMatch = /^(\s*(?:-\s+)?)([^#:\r\n]+?)(:)(\s*)(.*)$/.exec(part);
      if (keyMatch) {
        const [, lead, key, colon, sp, rest] = keyMatch;
        if (lead) {
          const dashIdx = lead.indexOf('-');
          if (dashIdx !== -1) {
            if (dashIdx > 0) tokens.push({ text: lead.slice(0, dashIdx), type: 'whitespace' });
            tokens.push({ text: '-', type: 'punctuation' });
            if (dashIdx + 1 < lead.length) tokens.push({ text: lead.slice(dashIdx + 1), type: 'whitespace' });
          } else {
            tokens.push({ text: lead, type: 'whitespace' });
          }
        }
        tokens.push({ text: key, type: 'key' });
        tokens.push({ text: colon, type: 'punctuation' });
        if (sp) tokens.push({ text: sp, type: 'whitespace' });
        if (rest) this.pushYamlValue(rest, tokens);
        continue;
      }

      const listMatch = /^(\s*)(-)(\s+)(.*)$/.exec(part);
      if (listMatch) {
        if (listMatch[1]) tokens.push({ text: listMatch[1], type: 'whitespace' });
        tokens.push({ text: '-', type: 'punctuation' });
        tokens.push({ text: listMatch[3], type: 'whitespace' });
        if (listMatch[4]) this.pushYamlValue(listMatch[4], tokens);
        continue;
      }

      tokens.push({ text: part, type: 'string' });
    }
    return tokens;
  }

  private pushYamlValue(rest: string, tokens: SyntaxToken[]): void {
    let val = rest;
    let comment = '';
    if (!/^["']/.test(rest)) {
      const hashIdx = rest.search(/\s+#/);
      if (hashIdx !== -1) {
        val = rest.slice(0, hashIdx);
        comment = rest.slice(hashIdx);
      }
    }
    const trimmed = val.trim();
    if (!trimmed) {
      if (val) tokens.push({ text: val, type: 'whitespace' });
    } else if (/^(?:true|false|yes|no|on|off)$/i.test(trimmed)) {
      tokens.push({ text: val, type: 'boolean' });
    } else if (/^(?:null|~)$/i.test(trimmed)) {
      tokens.push({ text: val, type: 'null' });
    } else if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
      tokens.push({ text: val, type: 'number' });
    } else if (/^\$\{[^}]+\}$/.test(trimmed)) {
      tokens.push({ text: val, type: 'param' });
    } else if (/^[|>&*]/.test(trimmed) || trimmed.startsWith('{') || trimmed.startsWith('[')) {
      tokens.push({ text: val, type: 'punctuation' });
    } else {
      tokens.push({ text: val, type: 'string' });
    }
    if (comment) tokens.push({ text: comment, type: 'comment' });
  }

  private tokenizeXml(source: string): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/?[A-Za-z_][\w:.-]*|\/?>|\s+|[A-Za-z_][\w:.-]*(?=\s*=)|=|"(?:[^"]*)"|'(?:[^']*)'|[^<]+/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(source)) !== null) {
      const val = match[0];
      let type: SyntaxTokenType = 'identifier';
      if (val.startsWith('<!--')) type = 'comment';
      else if (val.startsWith('<![CDATA[') || val.startsWith('<?')) type = 'param';
      else if (val.startsWith('</') || val.startsWith('<')) {
        tokens.push({ text: val.startsWith('</') ? '</' : '<', type: 'punctuation' });
        tokens.push({ text: val.slice(val.startsWith('</') ? 2 : 1), type: 'keyword' });
        continue;
      } else if (val === '>' || val === '/>' || val === '=') type = 'punctuation';
      else if (val.startsWith('"') || val.startsWith("'")) type = 'string';
      else if (/^\s+$/.test(val)) type = 'whitespace';
      else if (/^[A-Za-z_][\w:.-]*$/.test(val) && source[re.lastIndex] === '=') type = 'property';
      tokens.push({ text: val, type });
    }
    return tokens;
  }

  private tokenizeProperties(source: string): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    const lines = source.split(/(\r?\n)/);
    for (const part of lines) {
      if (part === '\n' || part === '\r\n' || !part) {
        if (part) tokens.push({ text: part, type: 'whitespace' });
        continue;
      }
      if (/^\s*[#!]/.test(part)) {
        tokens.push({ text: part, type: 'comment' });
        continue;
      }
      const sepMatch = /^([^=:\r\n]+?)([=:])(.*)$/.exec(part);
      if (sepMatch) {
        tokens.push({ text: sepMatch[1], type: 'key' });
        tokens.push({ text: sepMatch[2], type: 'punctuation' });
        const val = sepMatch[3];
        const trimmed = val.trim();
        if (/^(?:true|false)$/i.test(trimmed)) tokens.push({ text: val, type: 'boolean' });
        else if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) tokens.push({ text: val, type: 'number' });
        else if (/\$\{[^}]+\}/.test(val)) {
          const phRe = /\$\{[^}]+\}/g;
          let last = 0;
          let m: RegExpExecArray | null;
          while ((m = phRe.exec(val)) !== null) {
            if (m.index > last) tokens.push({ text: val.slice(last, m.index), type: 'string' });
            tokens.push({ text: m[0], type: 'param' });
            last = phRe.lastIndex;
          }
          if (last < val.length) tokens.push({ text: val.slice(last), type: 'string' });
        } else {
          tokens.push({ text: val, type: 'string' });
        }
      } else {
        tokens.push({ text: part, type: 'identifier' });
      }
    }
    return tokens;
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

  private tokenizeStackTrace(source: string): SyntaxToken[] {
    const trimmed = source.trim();
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']') && !/^\[[A-Za-z0-9_ -]+\]\s*(?:\r?\n|$)/.test(trimmed))
    ) {
      return this.tokenizeJson(source);
    }

    const tokens: SyntaxToken[] = [];
    const parts = source.split(/(\r?\n)/);
    for (const part of parts) {
      if (!part) continue;
      if (part === '\n' || part === '\r\n') {
        tokens.push({ text: part, type: 'whitespace' });
        continue;
      }
      this.tokenizeStackLine(part, tokens);
    }
    return tokens;
  }

  private tokenizeStackLine(line: string, tokens: SyntaxToken[]): void {
    const sectionMatch = /^(\s*)(\[)([^\]]+)(\])(\s*)$/.exec(line);
    if (sectionMatch) {
      if (sectionMatch[1]) tokens.push({ text: sectionMatch[1], type: 'whitespace' });
      tokens.push({ text: '[', type: 'punctuation' });
      tokens.push({ text: sectionMatch[3], type: 'keyword' });
      tokens.push({ text: ']', type: 'punctuation' });
      if (sectionMatch[5]) tokens.push({ text: sectionMatch[5], type: 'whitespace' });
      return;
    }

    if (/^\s*---.*---\s*$/.test(line)) {
      tokens.push({ text: line, type: 'comment' });
      return;
    }

    const levelMatch = /^(\s*)([A-Za-z]+)(\s*)$/.exec(line);
    if (levelMatch) {
      const lvl = levelMatch[2].toLowerCase();
      let lvlType: SyntaxTokenType | null = null;
      if (lvl === 'error' || lvl === 'fatal' || lvl === 'critical' || lvl === 'err' || lvl === 'ftl') lvlType = 'error';
      else if (lvl === 'warning' || lvl === 'warn' || lvl === 'wrn') lvlType = 'param';
      else if (lvl === 'information' || lvl === 'info' || lvl === 'inf') lvlType = 'function';
      else if (lvl === 'debug' || lvl === 'verbose' || lvl === 'trace' || lvl === 'dbg') lvlType = 'comment';
      if (lvlType) {
        if (levelMatch[1]) tokens.push({ text: levelMatch[1], type: 'whitespace' });
        tokens.push({ text: levelMatch[2], type: lvlType });
        if (levelMatch[3]) tokens.push({ text: levelMatch[3], type: 'whitespace' });
        return;
      }
    }

    const atMatch = /^(\s*)(at)(\s+)(.+)$/.exec(line);
    if (atMatch) {
      if (atMatch[1]) tokens.push({ text: atMatch[1], type: 'whitespace' });
      tokens.push({ text: atMatch[2], type: 'keyword' });
      tokens.push({ text: atMatch[3], type: 'whitespace' });
      this.tokenizeFrameBody(atMatch[4], tokens);
      return;
    }

    const pyMatch = /^(\s*)(File)(\s+)("[^"]+")(,\s*)(line)(\s+)(\d+)(,\s*)(in)(\s+)(.+)$/.exec(line);
    if (pyMatch) {
      if (pyMatch[1]) tokens.push({ text: pyMatch[1], type: 'whitespace' });
      tokens.push({ text: pyMatch[2], type: 'keyword' });
      tokens.push({ text: pyMatch[3], type: 'whitespace' });
      tokens.push({ text: pyMatch[4], type: 'string' });
      tokens.push({ text: pyMatch[5], type: 'punctuation' });
      tokens.push({ text: pyMatch[6], type: 'keyword' });
      tokens.push({ text: pyMatch[7], type: 'whitespace' });
      tokens.push({ text: pyMatch[8], type: 'number' });
      tokens.push({ text: pyMatch[9], type: 'punctuation' });
      tokens.push({ text: pyMatch[10], type: 'keyword' });
      tokens.push({ text: pyMatch[11], type: 'whitespace' });
      tokens.push({ text: pyMatch[12], type: 'function' });
      return;
    }

    const excMatch = /^(\s*(?:--->|Caused by:|Unhandled exception\.)?\s*)([A-Za-z_$][\w$.]*(?:Exception|Error|Fault|Failure))(?:\s*(:)(.*))?$/.exec(line);
    if (excMatch) {
      if (excMatch[1]) {
        tokens.push({
          text: excMatch[1],
          type: excMatch[1].includes('Unhandled') ? 'error' : 'comment',
        });
      }
      tokens.push({ text: excMatch[2], type: 'error' });
      if (excMatch[3]) {
        tokens.push({ text: ':', type: 'punctuation' });
        if (excMatch[4]) this.tokenizeInlineLogText(excMatch[4], tokens);
      }
      return;
    }

    this.tokenizeInlineLogText(line, tokens);
  }

  private tokenizeFrameBody(body: string, tokens: SyntaxToken[]): void {
    const dotnetLoc = /^(.+?)(\s+)(in)(\s+)(.+?)(:(?:line\s+)?)(\d+(?::\d+)?)$/.exec(body);
    if (dotnetLoc) {
      this.tokenizeMethodSignature(dotnetLoc[1], tokens);
      tokens.push({ text: dotnetLoc[2], type: 'whitespace' });
      tokens.push({ text: dotnetLoc[3], type: 'keyword' });
      tokens.push({ text: dotnetLoc[4], type: 'whitespace' });
      tokens.push({ text: dotnetLoc[5], type: 'string' });
      this.pushLineMarker(dotnetLoc[6], dotnetLoc[7], tokens);
      return;
    }

    const parenLoc = /^(.+?)(\s*)(\()([^()]+?)(?::(\d+(?::\d+)?))?(\))(\s*)$/.exec(body);
    if (parenLoc && /[./\\:]|Native Method|Unknown Source/.test(parenLoc[4])) {
      this.tokenizeMethodSignature(parenLoc[1], tokens);
      if (parenLoc[2]) tokens.push({ text: parenLoc[2], type: 'whitespace' });
      tokens.push({ text: '(', type: 'punctuation' });
      tokens.push({
        text: parenLoc[4],
        type: /Native Method|Unknown Source/.test(parenLoc[4]) ? 'comment' : 'string',
      });
      if (parenLoc[5]) this.pushLineMarker(':', parenLoc[5], tokens);
      tokens.push({ text: ')', type: 'punctuation' });
      if (parenLoc[7]) tokens.push({ text: parenLoc[7], type: 'whitespace' });
      return;
    }

    this.tokenizeMethodSignature(body, tokens);
  }

  private pushLineMarker(prefix: string, numbers: string, tokens: SyntaxToken[]): void {
    const lineWord = /^(:)(line)(\s+)$/.exec(prefix);
    if (lineWord) {
      tokens.push({ text: ':', type: 'punctuation' });
      tokens.push({ text: 'line', type: 'keyword' });
      tokens.push({ text: lineWord[3], type: 'whitespace' });
    } else {
      tokens.push({ text: prefix, type: 'punctuation' });
    }
    const parts = numbers.split(/(:)/);
    for (const p of parts) {
      if (!p) continue;
      tokens.push({ text: p, type: p === ':' ? 'punctuation' : 'number' });
    }
  }

  private tokenizeMethodSignature(sig: string, tokens: SyntaxToken[]): void {
    const parenIdx = sig.indexOf('(');
    const target = parenIdx === -1 ? sig : sig.slice(0, parenIdx);
    const rest = parenIdx === -1 ? '' : sig.slice(parenIdx);

    const urlLoc = /^([^()\s]+?(?:\.[A-Za-z0-9]+|:[\\/][^()\s]+))(:)(\d+(?::\d+)?)$/.exec(target);
    if (urlLoc && !rest) {
      tokens.push({ text: urlLoc[1], type: 'string' });
      this.pushLineMarker(urlLoc[2], urlLoc[3], tokens);
      return;
    }

    const asyncMatch = /^(async\s+)(.+)$/.exec(target);
    let callable = target;
    if (asyncMatch) {
      tokens.push({ text: asyncMatch[1], type: 'keyword' });
      callable = asyncMatch[2];
    }

    const lastDot = callable.lastIndexOf('.');
    if (lastDot > 0) {
      tokens.push({ text: callable.slice(0, lastDot), type: 'type' });
      tokens.push({ text: '.', type: 'punctuation' });
      tokens.push({ text: callable.slice(lastDot + 1), type: 'function' });
    } else {
      tokens.push({ text: callable, type: 'function' });
    }

    if (!rest) return;
    if (!rest.startsWith('(') || !rest.includes(')')) {
      tokens.push({ text: rest, type: 'punctuation' });
      return;
    }

    const closeIdx = rest.lastIndexOf(')');
    const inner = rest.slice(1, closeIdx);
    const after = rest.slice(closeIdx + 1);
    tokens.push({ text: '(', type: 'punctuation' });
    this.tokenizeParamList(inner, tokens);
    tokens.push({ text: ')', type: 'punctuation' });
    if (after) tokens.push({ text: after, type: 'punctuation' });
  }

  private tokenizeParamList(inner: string, tokens: SyntaxToken[]): void {
    if (!inner) return;
    const chunks = inner.split(/(,)/);
    for (const chunk of chunks) {
      if (!chunk) continue;
      if (chunk === ',') {
        tokens.push({ text: ',', type: 'punctuation' });
        continue;
      }
      const pair = /^(\s*)(.+?)(\s+)([A-Za-z_]\w*)(\s*)$/.exec(chunk);
      if (pair) {
        if (pair[1]) tokens.push({ text: pair[1], type: 'whitespace' });
        tokens.push({ text: pair[2], type: 'type' });
        tokens.push({ text: pair[3], type: 'whitespace' });
        tokens.push({ text: pair[4], type: 'param' });
        if (pair[5]) tokens.push({ text: pair[5], type: 'whitespace' });
      } else {
        tokens.push({ text: chunk, type: 'type' });
      }
    }
  }

  private tokenizeInlineLogText(text: string, tokens: SyntaxToken[]): void {
    const inlineRe = /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?|https?:\/\/[^\s"'<>]+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b[A-Za-z_][\w.]*(?:Exception|Error|Fault|Failure)\b|\b(?:0x)?[0-9a-fA-F]{12,64}\b|#\d+|\b\d+(?:\.\d+)?\b|[{}()[\],:=]/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = inlineRe.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ text: text.slice(lastIndex, match.index), type: 'identifier' });
      }
      const val = match[0];
      let type: SyntaxTokenType = 'identifier';
      if (/^["']/.test(val) || /^https?:\/\//.test(val)) type = 'string';
      else if (/^0x[0-9a-fA-F]+$|^(?=.*[a-fA-F])[0-9a-fA-F]{12,64}$/.test(val)) type = 'param';
      else if (/^\d{4}-\d{2}-\d{2}[T ]/.test(val) || val.startsWith('#') || /^\d+(?:\.\d+)?$/.test(val)) type = 'number';
      else if (/(?:Exception|Error|Fault|Failure)$/.test(val)) type = 'error';
      else type = 'punctuation';
      tokens.push({ text: val, type });
      lastIndex = inlineRe.lastIndex;
    }
    if (lastIndex < text.length) {
      tokens.push({ text: text.slice(lastIndex), type: 'identifier' });
    }
  }

  private classifyCodeToken(
    value: string,
    source: string,
    afterToken: number,
    language: 'typescript' | 'csharp' | 'java'
  ): SyntaxTokenType {
    if (value.startsWith('//') || value.startsWith('/*')) return 'comment';
    if (language === 'java' && value.startsWith('@')) return 'param';
    if (/^["'`]/.test(value)) return 'string';
    if (/^-?\d/.test(value)) return 'number';
    if (/^[{}()[\].,:;<>?=|&!+\-*\/%]$/.test(value)) return 'punctuation';

    const keywords = language === 'typescript'
      ? TYPESCRIPT_KEYWORDS
      : language === 'java'
        ? JAVA_KEYWORDS
        : CSHARP_KEYWORDS;
    if (keywords.has(value)) return 'keyword';

    const types = language === 'typescript'
      ? TYPESCRIPT_TYPES
      : language === 'java'
        ? JAVA_TYPES
        : CSHARP_TYPES;
    if (types.has(value)) return 'type';

    const previous = tokensSignificantBefore(source, afterToken - value.length);
    if (previous && ['interface', 'type', 'class', 'struct', 'record', 'enum', 'namespace'].includes(previous)) {
      return 'type';
    }

    const rest = source.slice(afterToken);
    if (language === 'typescript' && /^\s*:/.test(rest)) return 'property';
    if (language === 'csharp' && /^\s*\{\s*(?:get|set|init)\b/.test(rest)) return 'property';
    if (language === 'java' && /^\s*\(/.test(rest) && !JAVA_KEYWORDS.has(value)) return 'function';
    if (/^[A-Z]/.test(value)) return 'type';
    return 'identifier';
  }
}

function tokensSignificantBefore(source: string, index: number): string {
  const preceding = source.slice(0, index).trimEnd();
  const match = /([A-Za-z_$][\w$]*)$/.exec(preceding);
  return match?.[1] ?? '';
}
