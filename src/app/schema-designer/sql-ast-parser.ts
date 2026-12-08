import type { DbFkAction } from './db-schema.util';
import {
  SqlAlterTableActionAst,
  SqlAlterTableAst,
  SqlCheckConstraintAst,
  SqlColumnAst,
  SqlCommentAst,
  SqlConstraintAst,
  SqlDatabaseAst,
  SqlDefaultConstraintAst,
  SqlDialectName,
  SqlForeignKeyConstraintAst,
  SqlFunctionAst,
  SqlIdentityAst,
  SqlIndexAst,
  SqlIndexColumnAst,
  SqlParameterAst,
  SqlPrimaryKeyConstraintAst,
  SqlProcedureAst,
  SqlQualifiedNameAst,
  SqlSchemaAst,
  SqlScriptAst,
  SqlSequenceAst,
  SqlStatementAst,
  SqlTableAst,
  SqlTriggerAst,
  SqlUniqueConstraintAst,
  SqlViewAst,
} from './sql-ast';
import { SqlToken, tokenizeSql } from './sql-tokenizer';

const COLUMN_STOP_WORDS = new Set([
  'NOT',
  'NULL',
  'PRIMARY',
  'UNIQUE',
  'DEFAULT',
  'CONSTRAINT',
  'CHECK',
  'REFERENCES',
  'IDENTITY',
  'GENERATED',
  'AUTO_INCREMENT',
  'AUTOINCREMENT',
  'COLLATE',
  'AS',
  'ROWGUIDCOL',
  'SPARSE',
  'FILESTREAM',
  'COMMENT',
  'ON',
  'WITH',
  'MASKED',
  'ENCRYPTED',
  'HIDDEN',
  'PERSISTED',
]);

const MULTI_WORD_TYPE_SECONDS = new Set([
  'VARYING',
  'PRECISION',
  'ZONE',
  'TIME',
  'UNSIGNED',
  'SIGNED',
  'ZEROFILL',
]);

export class TokenCursor {
  public pos = 0;

  constructor(
    public readonly tokens: SqlToken[],
    public readonly source: string
  ) {}

  eof(offset = 0): boolean {
    return this.pos + offset >= this.tokens.length;
  }

  peek(offset = 0): SqlToken | undefined {
    return this.tokens[this.pos + offset];
  }

  peekUpper(offset = 0): string {
    return this.tokens[this.pos + offset]?.upper ?? '';
  }

  next(): SqlToken | undefined {
    const tok = this.tokens[this.pos];
    if (tok) this.pos++;
    return tok;
  }

  line(): number {
    return this.peek()?.line ?? this.tokens[this.tokens.length - 1]?.line ?? 1;
  }

  isWord(upperWord: string, offset = 0): boolean {
    const tok = this.peek(offset);
    return Boolean(tok && tok.kind === 'word' && tok.upper === upperWord);
  }

  isIdentOrWord(upperWord?: string, offset = 0): boolean {
    const tok = this.peek(offset);
    if (!tok || (tok.kind !== 'word' && tok.kind !== 'identifier')) return false;
    return upperWord ? tok.upper === upperWord : true;
  }

  isSymbol(sym: string, offset = 0): boolean {
    const tok = this.peek(offset);
    return Boolean(tok && (tok.kind === 'symbol' || tok.kind === 'operator') && tok.value === sym);
  }

  matchSymbol(sym: string): boolean {
    if (!this.isSymbol(sym)) return false;
    this.pos++;
    return true;
  }

  matchWord(...words: string[]): boolean {
    for (let i = 0; i < words.length; i++) {
      if (!this.isWord(words[i], i)) return false;
    }
    this.pos += words.length;
    return true;
  }

  matchAnyWord(...words: string[]): boolean {
    const tok = this.peek();
    if (!tok || tok.kind !== 'word') return false;
    if (words.includes(tok.upper)) {
      this.pos++;
      return true;
    }
    return false;
  }

  /** True when current position sits on ';' or a standalone T-SQL 'GO' batch delimiter. */
  isBatchSeparator(offset = 0): boolean {
    const tok = this.peek(offset);
    if (!tok) return true;
    if (tok.kind === 'symbol' && tok.value === ';') return true;
    if (tok.kind === 'word' && tok.upper === 'GO') {
      const idx = this.pos + offset;
      const prev = this.tokens[idx - 1];
      const next = this.tokens[idx + 1];
      const startOk = idx === 0 || tok.precededByNewline || prev?.value === ';';
      const endOk = !next || next.precededByNewline || next.value === ';';
      return startOk && endOk;
    }
    return false;
  }

  consumeBatchSeparators(): void {
    while (!this.eof() && this.isBatchSeparator()) {
      this.pos++;
    }
  }

  readIdentifier(): string | undefined {
    const tok = this.peek();
    if (!tok) return undefined;
    if (tok.kind === 'identifier' || tok.kind === 'word') {
      this.pos++;
      return tok.value;
    }
    return undefined;
  }

  readQualifiedName(): SqlQualifiedNameAst | undefined {
    const first = this.readIdentifier();
    if (!first) return undefined;
    const parts: string[] = [first];
    while (this.isSymbol('.')) {
      this.pos++;
      // Support SQL Server server..table or db..table double-dot syntax cleanly
      if (this.isSymbol('.')) {
        continue;
      }
      const part = this.readIdentifier();
      if (!part) break;
      parts.push(part);
    }
    if (parts.length === 1) return { name: parts[0] };
    if (parts.length === 2) return { schema: parts[0], name: parts[1] };
    return {
      database: parts[parts.length - 3],
      schema: parts[parts.length - 2],
      name: parts[parts.length - 1],
    };
  }

  /** Consumes `( ... )` using balanced symbol parentheses and returns inner tokens + exact source slice. */
  sliceBalancedParens(errorContext?: string): { innerTokens: SqlToken[]; rawText: string; line: number } {
    const open = this.peek();
    if (!open || !this.isSymbol('(')) {
      throw new Error(`Line ${this.line()}: Expected '(' ${errorContext ? `in ${errorContext}` : ''}.`.trim());
    }
    const startLine = open.line;
    this.pos++; // consume '('
    const startIdx = this.pos;
    let depth = 1;
    let endIdx = -1;

    while (!this.eof()) {
      const cur = this.peek()!;
      if (cur.kind === 'symbol' && cur.value === '(') {
        depth++;
      } else if (cur.kind === 'symbol' && cur.value === ')') {
        depth--;
        if (depth === 0) {
          endIdx = this.pos;
          this.pos++; // consume closing ')'
          break;
        }
      }
      this.pos++;
    }

    if (endIdx === -1) {
      throw new Error(`Line ${startLine}: Unclosed ${errorContext || 'parenthesis'}.`);
    }

    const innerTokens = this.tokens.slice(startIdx, endIdx);
    const rawText = innerTokens.length > 0
      ? this.source.slice(innerTokens[0].offset, innerTokens[innerTokens.length - 1].endOffset).trim()
      : '';
    return { innerTokens, rawText, line: startLine };
  }

  readParenthesizedIdentList(stripSortDirection = false): SqlIndexColumnAst[] {
    const { innerTokens } = this.sliceBalancedParens('column list');
    const items = splitTokenListAtTopCommas(innerTokens);
    const result: SqlIndexColumnAst[] = [];
    for (const part of items) {
      if (!part.length) continue;
      let colName = '';
      let direction: 'ASC' | 'DESC' | undefined;
      for (const t of part) {
        if (t.kind === 'word' && (t.upper === 'ASC' || t.upper === 'DESC')) {
          if (!stripSortDirection) direction = t.upper as 'ASC' | 'DESC';
          continue;
        }
        if ((t.kind === 'identifier' || t.kind === 'word') && !colName) {
          colName = t.value;
        }
      }
      if (colName) result.push(direction ? { name: colName, direction } : { name: colName });
    }
    return result;
  }

  readWithOptions(): Record<string, string> | undefined {
    if (!this.matchWord('WITH') || !this.isSymbol('(')) return undefined;
    const { innerTokens } = this.sliceBalancedParens('WITH (...) options');
    const options: Record<string, string> = {};
    for (const item of splitTokenListAtTopCommas(innerTokens)) {
      const eqIdx = item.findIndex(t => t.value === '=');
      if (eqIdx > 0) {
        const key = item.slice(0, eqIdx).map(t => t.value).join(' ').toUpperCase();
        const val = item.slice(eqIdx + 1).map(t => t.raw).join(' ').trim();
        options[key] = val;
      } else if (item.length > 0) {
        options[item.map(t => t.value).join(' ').toUpperCase()] = 'ON';
      }
    }
    return options;
  }

  captureUntil(stopPredicate: (cursor: TokenCursor) => boolean): string {
    const startOffset = this.peek()?.offset ?? -1;
    let lastEndOffset = -1;
    let depth = 0;

    while (!this.eof()) {
      if (depth === 0 && (this.isBatchSeparator() || stopPredicate(this))) {
        break;
      }
      const tok = this.next()!;
      if (tok.kind === 'symbol' && tok.value === '(') depth++;
      else if (tok.kind === 'symbol' && tok.value === ')') depth = Math.max(0, depth - 1);
      lastEndOffset = tok.endOffset;
    }

    if (startOffset === -1 || lastEndOffset === -1 || lastEndOffset <= startOffset) return '';
    return this.source.slice(startOffset, lastEndOffset).trim();
  }

  skipBalancedParenIfPresent(): string | undefined {
    if (!this.isSymbol('(')) return undefined;
    return `(${this.sliceBalancedParens('expression').rawText})`;
  }

  skipTsqlStorageOptions(): { fileGroup?: string; textImageOn?: string } {
    const meta: { fileGroup?: string; textImageOn?: string } = {};
    let progress = true;
    while (progress && !this.eof() && !this.isBatchSeparator()) {
      progress = false;
      if (this.matchWord('ON') && this.isIdentOrWord()) {
        meta.fileGroup = this.readIdentifier();
        progress = true;
        continue;
      }
      if (this.matchWord('TEXTIMAGE_ON') && this.isIdentOrWord()) {
        meta.textImageOn = this.readIdentifier();
        progress = true;
        continue;
      }
      if (this.matchWord('FILESTREAM_ON') && this.isIdentOrWord()) {
        this.readIdentifier();
        progress = true;
        continue;
      }
      if (this.isWord('WITH') && this.isSymbol('(', 1)) {
        this.readWithOptions();
        progress = true;
      }
    }
    return meta;
  }

  /** Consumes an entire procedural / script batch up to GO or top-level semicolon outside BEGIN..END. */
  captureStatementBody(): string {
    const startOffset = this.peek()?.offset ?? -1;
    let lastEndOffset = -1;
    let beginDepth = 0;
    let parenDepth = 0;

    while (!this.eof()) {
      const tok = this.peek()!;
      // T-SQL GO ALWAYS ends the batch cleanly
      if (tok.kind === 'word' && tok.upper === 'GO' && this.isBatchSeparator()) {
        break;
      }
      if (tok.kind === 'symbol' && tok.value === ';' && beginDepth === 0 && parenDepth === 0) {
        this.pos++;
        break;
      }
      this.pos++;
      if (tok.kind === 'symbol' && tok.value === '(') {
        parenDepth++;
      } else if (tok.kind === 'symbol' && tok.value === ')') {
        parenDepth = Math.max(0, parenDepth - 1);
      } else if (tok.kind === 'word' && tok.upper === 'BEGIN') {
        const nextUpper = this.peek()?.kind === 'word' ? this.peek()!.upper : '';
        // Ignore BEGIN TRAN / BEGIN TRANSACTION / BEGIN WORK; count block BEGIN / BEGIN TRY / BEGIN CATCH
        if (nextUpper !== 'TRAN' && nextUpper !== 'TRANSACTION' && nextUpper !== 'WORK' && nextUpper !== 'DISTRIBUTED') {
          beginDepth++;
        }
      } else if (tok.kind === 'word' && tok.upper === 'CASE') {
        beginDepth++;
      } else if (tok.kind === 'word' && tok.upper === 'END') {
        beginDepth = Math.max(0, beginDepth - 1);
      }
      lastEndOffset = tok.endOffset;
    }

    if (startOffset === -1 || lastEndOffset === -1 || lastEndOffset <= startOffset) return '';
    return this.source.slice(startOffset, lastEndOffset).trim();
  }
}

export function splitTokenListAtTopCommas(tokens: SqlToken[]): SqlToken[][] {
  const groups: SqlToken[][] = [];
  let current: SqlToken[] = [];
  let depth = 0;
  for (const tok of tokens) {
    if (tok.kind === 'symbol' && tok.value === '(') depth++;
    else if (tok.kind === 'symbol' && tok.value === ')') depth = Math.max(0, depth - 1);
    if (tok.kind === 'symbol' && tok.value === ',' && depth === 0) {
      groups.push(current);
      current = [];
      continue;
    }
    current.push(tok);
  }
  if (current.length > 0) groups.push(current);
  return groups;
}

function normalizeReferentialAction(cursor: TokenCursor): DbFkAction {
  if (cursor.matchWord('CASCADE')) return 'CASCADE';
  if (cursor.matchWord('RESTRICT')) return 'RESTRICT';
  if (cursor.matchWord('SET', 'NULL')) return 'SET NULL';
  if (cursor.matchWord('SET', 'DEFAULT')) return 'NO ACTION';
  if (cursor.matchWord('NO', 'ACTION')) return 'NO ACTION';
  cursor.readIdentifier();
  return 'NO ACTION';
}

function normalizeBaseSqlType(rawBase: string, length?: string): string {
  const upper = rawBase.trim().toUpperCase();
  if (upper === 'UNIQUEIDENTIFIER') return 'UUID';
  if (upper === 'BIT' || upper === 'BOOL') return 'BOOLEAN';
  if (upper === 'TINYINT' && length === '1') return 'BOOLEAN';
  if (upper === 'DATETIMEOFFSET') return 'TIMESTAMPTZ';
  if (upper === 'TIMESTAMP WITH TIME ZONE') return 'TIMESTAMPTZ';
  if (upper === 'TIMESTAMP WITHOUT TIME ZONE') return 'TIMESTAMP';
  if (upper === 'DATETIME2') return 'DATETIME';
  if (upper === 'NUMERIC') return 'DECIMAL';
  if (upper === 'DOUBLE PRECISION') return 'DOUBLE';
  if (upper === 'CHARACTER VARYING') return 'VARCHAR';
  if (upper === 'NATIONAL CHARACTER VARYING') return 'NVARCHAR';
  if (upper === 'NATIONAL VARCHAR') return 'NVARCHAR';
  if (upper === 'SERIAL' || upper === 'SMALLSERIAL') return 'INT';
  if (upper === 'BIGSERIAL') return 'BIGINT';
  if (upper === 'INTEGER' || upper === 'INT4') return 'INT';
  if (upper === 'INT8') return 'BIGINT';
  if (upper === 'INT2') return 'SMALLINT';
  if (upper === 'BYTEA') return 'BYTEA';
  return upper;
}

function readReferentialClauses(cursor: TokenCursor): { onDelete: DbFkAction; onUpdate: DbFkAction; notForReplication?: boolean } {
  let onDelete: DbFkAction = 'NO ACTION';
  let onUpdate: DbFkAction = 'NO ACTION';
  let notForReplication = false;

  while (!cursor.eof() && !cursor.isBatchSeparator()) {
    if (cursor.matchWord('ON', 'DELETE')) {
      onDelete = normalizeReferentialAction(cursor);
      continue;
    }
    if (cursor.matchWord('ON', 'UPDATE')) {
      onUpdate = normalizeReferentialAction(cursor);
      continue;
    }
    if (cursor.matchWord('NOT', 'FOR', 'REPLICATION')) {
      notForReplication = true;
      continue;
    }
    if (cursor.matchWord('MATCH')) {
      cursor.matchAnyWord('FULL', 'PARTIAL', 'SIMPLE');
      continue;
    }
    if (cursor.matchWord('DEFERRABLE') || cursor.matchWord('NOT', 'DEFERRABLE')) {
      cursor.matchWord('INITIALLY');
      cursor.matchAnyWord('DEFERRED', 'IMMEDIATE');
      continue;
    }
    break;
  }

  return { onDelete, onUpdate, notForReplication: notForReplication || undefined };
}

export class ConstraintParser {
  static canStartTableConstraint(cursor: TokenCursor): boolean {
    if (cursor.isWord('CONSTRAINT')) return true;
    if (cursor.isWord('PRIMARY') && cursor.isWord('KEY', 1)) return true;
    if (cursor.isWord('FOREIGN') && cursor.isWord('KEY', 1)) return true;
    if (cursor.isWord('UNIQUE')) return true;
    if (cursor.isWord('CHECK')) return true;
    if (cursor.isWord('DEFAULT')) return true;
    // MySQL KEY / INDEX inline inside CREATE TABLE
    if (cursor.isWord('KEY') || cursor.isWord('INDEX') || cursor.isWord('FULLTEXT') || cursor.isWord('SPATIAL')) return true;
    return false;
  }

  static parseConstraint(cursor: TokenCursor): SqlConstraintAst | undefined {
    let name: string | undefined;
    if (cursor.matchWord('CONSTRAINT')) {
      name = cursor.readIdentifier();
    }

    if (cursor.matchWord('PRIMARY', 'KEY')) {
      let clustered: boolean | undefined;
      if (cursor.matchWord('CLUSTERED')) clustered = true;
      else if (cursor.matchWord('NONCLUSTERED')) clustered = false;
      const columns = cursor.isSymbol('(') ? cursor.readParenthesizedIdentList(false) : [];
      const withOptions = cursor.readWithOptions();
      const storage = cursor.skipTsqlStorageOptions();
      const pk: SqlPrimaryKeyConstraintAst = {
        kind: 'primaryKey',
        name,
        columns,
        clustered,
        withOptions,
        fileGroup: storage.fileGroup,
      };
      return pk;
    }

    if (cursor.matchWord('UNIQUE')) {
      cursor.matchAnyWord('KEY', 'INDEX');
      let clustered: boolean | undefined;
      if (cursor.matchWord('CLUSTERED')) clustered = true;
      else if (cursor.matchWord('NONCLUSTERED')) clustered = false;
      // Optional MySQL constraint/index name after UNIQUE [KEY|INDEX]
      if (!cursor.isSymbol('(') && cursor.isIdentOrWord() && !name) {
        name = cursor.readIdentifier();
      }
      const columns = cursor.isSymbol('(') ? cursor.readParenthesizedIdentList(false) : [];
      const withOptions = cursor.readWithOptions();
      const storage = cursor.skipTsqlStorageOptions();
      const uq: SqlUniqueConstraintAst = {
        kind: 'unique',
        name,
        columns,
        clustered,
        withOptions,
        fileGroup: storage.fileGroup,
      };
      return uq;
    }

    if (cursor.matchWord('FOREIGN', 'KEY')) {
      // Optional MySQL FK index name before column list
      if (!cursor.isSymbol('(') && cursor.isIdentOrWord() && !name) {
        name = cursor.readIdentifier();
      }
      const columns = cursor.isSymbol('(') ? cursor.readParenthesizedIdentList(true).map(c => c.name) : [];
      if (!cursor.matchWord('REFERENCES')) {
        throw new Error(`Line ${cursor.line()}: Expected REFERENCES in FOREIGN KEY constraint.`);
      }
      const refTarget = cursor.readQualifiedName();
      if (!refTarget) {
        throw new Error(`Line ${cursor.line()}: Missing referenced table in FOREIGN KEY constraint.`);
      }
      const refColumns = cursor.isSymbol('(') ? cursor.readParenthesizedIdentList(true).map(c => c.name) : ['id'];
      const actions = readReferentialClauses(cursor);
      const fk: SqlForeignKeyConstraintAst = {
        kind: 'foreignKey',
        name,
        columns,
        refSchema: refTarget.schema,
        refTable: refTarget.name,
        refColumns,
        onDelete: actions.onDelete,
        onUpdate: actions.onUpdate,
        notForReplication: actions.notForReplication,
      };
      return fk;
    }

    if (cursor.matchWord('CHECK')) {
      const notForRepPre = cursor.matchWord('NOT', 'FOR', 'REPLICATION');
      const expr = cursor.isSymbol('(')
        ? cursor.sliceBalancedParens('CHECK expression').rawText
        : cursor.captureUntil(c => c.isWord('NOT') || c.isWord('ENFORCED'));
      const notForRepPost = cursor.matchWord('NOT', 'FOR', 'REPLICATION');
      cursor.matchWord('NOT', 'ENFORCED');
      cursor.matchWord('ENFORCED');
      const chk: SqlCheckConstraintAst = {
        kind: 'check',
        name,
        expression: expr,
        notForReplication: notForRepPre || notForRepPost || undefined,
      };
      return chk;
    }

    if (cursor.matchWord('DEFAULT')) {
      const expr = unwrapOuterParens(
        cursor.isSymbol('(')
          ? cursor.sliceBalancedParens('DEFAULT expression').rawText
          : cursor.captureUntil(c => c.isWord('FOR'))
      );
      let forColumn: string | undefined;
      if (cursor.matchWord('FOR')) {
        forColumn = cursor.readIdentifier();
      }
      cursor.matchWord('WITH', 'VALUES');
      const def: SqlDefaultConstraintAst = {
        kind: 'default',
        name,
        expression: expr,
        forColumn,
      };
      return def;
    }

    // MySQL inline KEY / INDEX / FULLTEXT / SPATIAL idx_name (col1, col2) inside CREATE TABLE -> model as non-unique or ignore safely
    if (cursor.matchAnyWord('KEY', 'INDEX', 'FULLTEXT', 'SPATIAL')) {
      cursor.matchAnyWord('KEY', 'INDEX');
      const idxName = !cursor.isSymbol('(') ? cursor.readIdentifier() : undefined;
      const columns = cursor.isSymbol('(') ? cursor.readParenthesizedIdentList(false) : [];
      cursor.readWithOptions();
      return {
        kind: 'unique',
        name: idxName ? `__mysql_key__:${idxName}` : '__mysql_key__',
        columns,
      };
    }

    return undefined;
  }
}

export class ColumnParser {
  static parseColumn(tokens: SqlToken[], source: string, tableName: string): SqlColumnAst {
    const cursor = new TokenCursor(tokens, source);
    const startLine = cursor.line();
    const rawSnippet = tokens.length > 0
      ? source.slice(tokens[0].offset, tokens[tokens.length - 1].endOffset).trim()
      : '';

    const colName = cursor.readIdentifier();
    if (!colName || cursor.eof()) {
      throw new Error(`Line ${startLine}: Could not parse definition "${rawSnippet}" in table "${tableName}".`);
    }

    // Computed column without explicit type: [col] AS (expr) [PERSISTED] [NULL|NOT NULL]
    if (cursor.matchWord('AS')) {
      const expr = cursor.isSymbol('(')
        ? cursor.sliceBalancedParens('computed column expression').rawText
        : cursor.captureUntil(c => c.isWord('PERSISTED') || c.isWord('NOT') || c.isWord('NULL'));
      const persisted = cursor.matchWord('PERSISTED');
      let nullable = true;
      let explicitNullable = false;
      if (cursor.matchWord('NOT', 'NULL')) {
        nullable = false;
        explicitNullable = true;
      } else if (cursor.matchWord('NULL')) {
        nullable = true;
        explicitNullable = true;
      }
      return {
        name: colName,
        rawType: 'COMPUTED',
        baseType: 'COMPUTED',
        nullable,
        explicitNullable,
        computedExpression: expr,
        persisted,
        line: startLine,
      };
    }

    // Parse data type (bracketed [int], [nvarchar], [datetime2], or unquoted INT / DOUBLE PRECISION / CHARACTER VARYING / ENUM / TEXT[])
    const typeFirst = cursor.peek();
    if (!typeFirst || (typeFirst.kind !== 'identifier' && typeFirst.kind !== 'word')) {
      throw new Error(`Line ${startLine}: Could not parse definition "${rawSnippet}" in table "${tableName}".`);
    }
    const typeNameStart = cursor.readIdentifier()!;
    const typeWords = [typeNameStart];

    // Consume multi-word unquoted type continuations (DOUBLE PRECISION, CHARACTER VARYING, TIMESTAMP WITH TIME ZONE, INT UNSIGNED)
    while (typeFirst.kind === 'word' && !cursor.eof()) {
      const nextTok = cursor.peek()!;
      if (nextTok.kind === 'word' && (MULTI_WORD_TYPE_SECONDS.has(nextTok.upper) || (typeWords[0].toUpperCase().startsWith('TIMESTAMP') || typeWords[0].toUpperCase().startsWith('TIME')) && (nextTok.upper === 'WITH' || nextTok.upper === 'WITHOUT' || nextTok.upper === 'TIME' || nextTok.upper === 'ZONE'))) {
        typeWords.push(cursor.readIdentifier()!);
        continue;
      }
      if (nextTok.kind === 'word' && nextTok.upper === 'VARYING') {
        typeWords.push(cursor.readIdentifier()!);
        continue;
      }
      break;
    }

    const rawBaseType = typeWords.join(' ');
    const upperRawBase = rawBaseType.toUpperCase();

    // ENUM('a','b') / SET('a','b') vs normal (len) / (p, s) / (MAX)
    let length: string | undefined;
    let precision: number | undefined;
    let scale: number | undefined;
    let isMax = false;
    let enumValues: string[] | undefined;

    if (cursor.isSymbol('(')) {
      const { innerTokens, rawText } = cursor.sliceBalancedParens('type parameters');
      if (upperRawBase === 'ENUM' || upperRawBase === 'SET') {
        enumValues = innerTokens.filter(t => t.kind === 'string').map(t => t.value);
      } else {
        length = rawText;
        if (rawText.toUpperCase() === 'MAX') {
          isMax = true;
        } else if (rawText.includes(',')) {
          const [pRaw, sRaw] = rawText.split(',').map(x => Number(x.trim()));
          if (Number.isFinite(pRaw)) precision = pRaw;
          if (Number.isFinite(sRaw)) scale = sRaw;
        } else {
          const singleNum = Number(rawText.trim());
          if (Number.isFinite(singleNum)) precision = singleNum;
        }
      }
    }

    // PostgreSQL array suffix TEXT[] / INT[]
    let isArray = false;
    if (cursor.isSymbol('[') && cursor.isSymbol(']', 1)) {
      cursor.next();
      cursor.next();
      isArray = true;
    }

    // Post-length unsigned / varying / timezone modifiers (e.g. INT(11) UNSIGNED)
    while (!cursor.eof()) {
      if (cursor.matchWord('UNSIGNED') || cursor.matchWord('SIGNED') || cursor.matchWord('ZEROFILL')) continue;
      if (cursor.matchWord('WITH', 'TIME', 'ZONE')) {
        if (!rawBaseType.toUpperCase().includes('TIME ZONE')) {
          typeWords.push('WITH', 'TIME', 'ZONE');
        }
        continue;
      }
      if (cursor.matchWord('WITHOUT', 'TIME', 'ZONE')) continue;
      break;
    }

    const effectiveRawBase = typeWords.join(' ');
    const baseType = normalizeBaseSqlType(effectiveRawBase, length);
    const rawType = isArray ? `${effectiveRawBase}${length ? `(${length})` : ''}[]` : (length ? `${effectiveRawBase}(${length})` : effectiveRawBase);

    const col: SqlColumnAst = {
      name: colName,
      rawType,
      baseType,
      length: baseType === 'BOOLEAN' && effectiveRawBase.toUpperCase() === 'TINYINT' && length === '1' ? undefined : length,
      precision,
      scale,
      isMax: isMax || undefined,
      isArray: isArray || undefined,
      enumValues: enumValues && enumValues.length > 0 ? enumValues : undefined,
      nullable: true,
      line: startLine,
    };

    if (upperRawBase === 'SERIAL' || upperRawBase === 'SMALLSERIAL' || upperRawBase === 'BIGSERIAL') {
      col.identity = { seed: 1, increment: 1, generated: 'SERIAL' };
      col.nullable = false;
    }

    // Parse remaining column modifiers in flexible order
    while (!cursor.eof()) {
      if (cursor.matchWord('COLLATE')) {
        col.collation = cursor.readIdentifier() || cursor.peek()?.value;
        continue;
      }
      if (cursor.matchWord('IDENTITY')) {
        let seed = 1;
        let increment = 1;
        if (cursor.isSymbol('(')) {
          const { rawText } = cursor.sliceBalancedParens('IDENTITY');
          const parts = rawText.split(',').map(p => Number(p.trim()));
          if (Number.isFinite(parts[0])) seed = parts[0];
          if (Number.isFinite(parts[1])) increment = parts[1];
        }
        col.identity = { seed, increment };
        col.nullable = false;
        continue;
      }
      if (cursor.matchWord('AUTO_INCREMENT')) {
        col.identity = { seed: 1, increment: 1, generated: 'AUTO_INCREMENT' };
        continue;
      }
      if (cursor.matchWord('AUTOINCREMENT')) {
        col.identity = { seed: 1, increment: 1, generated: 'AUTOINCREMENT' };
        continue;
      }
      if (cursor.matchWord('GENERATED')) {
        let mode: 'ALWAYS' | 'BY DEFAULT' = 'BY DEFAULT';
        if (cursor.matchWord('ALWAYS')) {
          mode = 'ALWAYS';
        } else {
          cursor.matchWord('BY', 'DEFAULT');
        }
        cursor.matchWord('AS');
        if (cursor.matchWord('IDENTITY')) {
          let seed = 1;
          let increment = 1;
          if (cursor.isSymbol('(')) {
            const { rawText } = cursor.sliceBalancedParens('IDENTITY');
            const mInc = /INCREMENT\s+BY\s+(-?\d+)/i.exec(rawText);
            const mStart = /START\s+WITH\s+(-?\d+)/i.exec(rawText);
            if (mStart) seed = Number(mStart[1]);
            if (mInc) increment = Number(mInc[1]);
          }
          col.identity = { seed, increment, generated: mode };
          col.nullable = false;
        } else if (cursor.isSymbol('(')) {
          col.computedExpression = cursor.sliceBalancedParens('GENERATED expression').rawText;
          if (cursor.matchWord('STORED')) col.generatedStorage = 'STORED';
          else if (cursor.matchWord('VIRTUAL')) col.generatedStorage = 'VIRTUAL';
        }
        continue;
      }
      if (cursor.matchWord('AS')) {
        if (cursor.isSymbol('(')) {
          col.computedExpression = cursor.sliceBalancedParens('AS computed expression').rawText;
          if (cursor.matchWord('PERSISTED')) col.persisted = true;
          else if (cursor.matchWord('STORED')) col.generatedStorage = 'STORED';
          else if (cursor.matchWord('VIRTUAL')) col.generatedStorage = 'VIRTUAL';
        }
        continue;
      }
      if (cursor.matchWord('ROWGUIDCOL')) {
        col.rowGuidCol = true;
        continue;
      }
      if (cursor.matchWord('SPARSE') || cursor.matchWord('FILESTREAM') || cursor.matchWord('UNSIGNED')) {
        if (cursor.peek(-1)?.upper === 'SPARSE') col.sparse = true;
        continue;
      }
      if (cursor.matchWord('NOT', 'FOR', 'REPLICATION')) {
        continue;
      }
      if (cursor.matchWord('MASKED') || cursor.matchWord('ENCRYPTED')) {
        if (cursor.isWord('WITH') && cursor.isSymbol('(', 1)) cursor.readWithOptions();
        continue;
      }
      if (cursor.matchWord('CONSTRAINT')) {
        const inlineConstraintName = cursor.readIdentifier();
        if (cursor.matchWord('DEFAULT')) {
          col.defaultConstraintName = inlineConstraintName;
          col.defaultExpression = readDefaultExpr(cursor);
        } else if (cursor.matchWord('PRIMARY', 'KEY')) {
          cursor.matchAnyWord('CLUSTERED', 'NONCLUSTERED');
          col.inlinePrimaryKey = true;
          col.nullable = false;
        } else if (cursor.matchWord('UNIQUE')) {
          cursor.matchAnyWord('CLUSTERED', 'NONCLUSTERED');
          col.inlineUnique = true;
        } else if (cursor.matchWord('CHECK')) {
          const expr = cursor.isSymbol('(') ? cursor.sliceBalancedParens('CHECK').rawText : cursor.captureUntil(c => COLUMN_STOP_WORDS.has(c.peekUpper()));
          col.inlineChecks = [...(col.inlineChecks ?? []), { kind: 'check', name: inlineConstraintName, expression: expr }];
        } else if (cursor.matchWord('REFERENCES')) {
          col.inlineForeignKey = readInlineReferences(cursor, colName, inlineConstraintName);
        }
        continue;
      }
      if (cursor.matchWord('DEFAULT')) {
        col.defaultExpression = readDefaultExpr(cursor);
        continue;
      }
      if (cursor.matchWord('NOT', 'NULL')) {
        col.nullable = false;
        col.explicitNullable = true;
        continue;
      }
      if (cursor.matchWord('NULL')) {
        col.nullable = true;
        col.explicitNullable = true;
        continue;
      }
      if (cursor.matchWord('PRIMARY', 'KEY')) {
        cursor.matchAnyWord('CLUSTERED', 'NONCLUSTERED');
        cursor.matchAnyWord('ASC', 'DESC');
        col.inlinePrimaryKey = true;
        col.nullable = false;
        if (cursor.matchWord('AUTOINCREMENT')) {
          col.identity = { seed: 1, increment: 1, generated: 'AUTOINCREMENT' };
        }
        continue;
      }
      if (cursor.matchWord('UNIQUE')) {
        cursor.matchAnyWord('CLUSTERED', 'NONCLUSTERED', 'KEY');
        col.inlineUnique = true;
        continue;
      }
      if (cursor.matchWord('CHECK')) {
        const expr = cursor.isSymbol('(') ? cursor.sliceBalancedParens('CHECK').rawText : cursor.captureUntil(c => COLUMN_STOP_WORDS.has(c.peekUpper()));
        col.inlineChecks = [...(col.inlineChecks ?? []), { kind: 'check', expression: expr }];
        continue;
      }
      if (cursor.matchWord('REFERENCES')) {
        col.inlineForeignKey = readInlineReferences(cursor, colName);
        continue;
      }
      if (cursor.matchWord('ON', 'UPDATE')) {
        if (cursor.matchWord('CURRENT_TIMESTAMP')) {
          cursor.skipBalancedParenIfPresent();
          col.onUpdateCurrentTimestamp = true;
        }
        continue;
      }
      if (cursor.matchWord('COMMENT')) {
        const tok = cursor.peek();
        if (tok?.kind === 'string') {
          cursor.next();
          col.comment = tok.value;
        }
        continue;
      }
      if (cursor.matchWord('WITH')) {
        cursor.skipBalancedParenIfPresent();
        continue;
      }
      // Consume unrecognized single modifier cleanly to prevent stalls, unless nothing moved
      cursor.next();
    }

    return col;
  }
}

function readDefaultExpr(cursor: TokenCursor): string {
  const startOffset = cursor.peek()?.offset ?? -1;
  if (startOffset === -1) return '';

  // Single token literal / keyword or parenthesized default `((0))` / `(getdate())`
  if (cursor.isSymbol('(')) {
    const { rawText } = cursor.sliceBalancedParens('DEFAULT value');
    // Unwrap redundant outer T-SQL SSMS parens like `((0))` -> `0` or `(getdate())` -> `getdate()`
    return unwrapOuterParens(rawText);
  }

  let lastEnd = -1;
  let depth = 0;
  while (!cursor.eof()) {
    const tok = cursor.peek()!;
    if (depth === 0 && lastEnd !== -1) {
      if (tok.kind === 'word' && COLUMN_STOP_WORDS.has(tok.upper)) break;
      if (tok.kind === 'word' && (tok.upper === 'NOT' || tok.upper === 'NULL' || tok.upper === 'PRIMARY' || tok.upper === 'UNIQUE' || tok.upper === 'COMMENT' || tok.upper === 'CHECK' || tok.upper === 'REFERENCES' || tok.upper === 'ON' || tok.upper === 'CONSTRAINT')) {
        break;
      }
    }
    cursor.next();
    if (tok.kind === 'symbol' && tok.value === '(') depth++;
    else if (tok.kind === 'symbol' && tok.value === ')') depth = Math.max(0, depth - 1);
    lastEnd = tok.endOffset;
    if (depth === 0 && (tok.kind === 'string' || tok.kind === 'number' || (tok.kind === 'word' && !cursor.isSymbol('(')))) {
      // Handle unary '-' followed by number like `-1`
      if (tok.value === '-' && cursor.peek()?.kind === 'number') {
        lastEnd = cursor.next()!.endOffset;
      }
      // Handle `CURRENT_TIMESTAMP(6)` or Postgres `expr::type`
      if (cursor.isSymbol('(')) {
        cursor.skipBalancedParenIfPresent();
        lastEnd = cursor.tokens[cursor.pos - 1].endOffset;
      }
      if (cursor.isSymbol('::')) {
        cursor.next();
        cursor.readIdentifier();
        cursor.skipBalancedParenIfPresent();
        lastEnd = cursor.tokens[cursor.pos - 1].endOffset;
      }
      break;
    }
  }
  return lastEnd > startOffset ? cursor.source.slice(startOffset, lastEnd).trim() : '';
}

function unwrapOuterParens(raw: string): string {
  let cur = raw.trim();
  while (cur.startsWith('(') && cur.endsWith(')')) {
    let depth = 0;
    let wrapsEntire = true;
    for (let i = 0; i < cur.length; i++) {
      if (cur[i] === '(') depth++;
      else if (cur[i] === ')') {
        depth--;
        if (depth === 0 && i < cur.length - 1) {
          wrapsEntire = false;
          break;
        }
      }
    }
    if (!wrapsEntire) break;
    cur = cur.slice(1, -1).trim();
  }
  return cur;
}

function readInlineReferences(cursor: TokenCursor, colName: string, name?: string): SqlForeignKeyConstraintAst {
  const refTarget = cursor.readQualifiedName();
  if (!refTarget) {
    throw new Error(`Line ${cursor.line()}: Expected target table after REFERENCES.`);
  }
  const refColumns = cursor.isSymbol('(') ? cursor.readParenthesizedIdentList(true).map(c => c.name) : ['id'];
  const actions = readReferentialClauses(cursor);
  return {
    kind: 'foreignKey',
    name,
    columns: [colName],
    refSchema: refTarget.schema,
    refTable: refTarget.name,
    refColumns,
    onDelete: actions.onDelete,
    onUpdate: actions.onUpdate,
    notForReplication: actions.notForReplication,
  };
}

export class TableParser {
  static parse(cursor: TokenCursor, temporary: boolean, ifNotExists: boolean, startLine: number): SqlTableAst {
    const qual = cursor.readQualifiedName();
    if (!qual) {
      throw new Error(`Line ${startLine}: Expected table name in CREATE TABLE.`);
    }

    // Check CREATE TABLE ... AS SELECT ... (CTAS) without column paren list
    if (!cursor.isSymbol('(')) {
      if (cursor.matchWord('AS')) {
        cursor.captureStatementBody();
        return {
          kind: 'table',
          database: qual.database,
          schema: qual.schema,
          name: qual.name,
          temporary,
          ifNotExists,
          columns: [],
          constraints: [],
          line: startLine,
        };
      }
      throw new Error(`Line ${startLine}: Expected '(' in CREATE TABLE (${qual.name}).`);
    }

    let innerTokens: SqlToken[];
    try {
      innerTokens = cursor.sliceBalancedParens(`CREATE TABLE (${qual.name}) parenthesis`).innerTokens;
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (msg.includes('Unclosed')) {
        throw new Error(`Line ${startLine}: Unclosed CREATE TABLE (${qual.name}) parenthesis.`);
      }
      throw e;
    }

    const defs = splitTokenListAtTopCommas(innerTokens);
    const columns: SqlColumnAst[] = [];
    const constraints: SqlConstraintAst[] = [];

    for (const defTokens of defs) {
      if (!defTokens.length) continue;
      const defCursor = new TokenCursor(defTokens, cursor.source);
      if (ConstraintParser.canStartTableConstraint(defCursor)) {
        const constraint = ConstraintParser.parseConstraint(defCursor);
        if (constraint) {
          constraints.push(constraint);
          continue;
        }
      }
      const col = ColumnParser.parseColumn(defTokens, cursor.source, qual.name);
      columns.push(col);
    }

    const storage = cursor.skipTsqlStorageOptions();
    const tableOptions: Record<string, string> = {};
    let tableComment: string | undefined;

    while (!cursor.eof() && !cursor.isBatchSeparator()) {
      if (cursor.matchWord('WITHOUT', 'ROWID') || cursor.matchWord('STRICT')) {
        tableOptions[cursor.tokens[cursor.pos - 1].upper] = 'ON';
        continue;
      }
      if (cursor.matchWord('ENGINE') || cursor.matchWord('DEFAULT', 'CHARSET') || cursor.matchWord('CHARSET') || cursor.matchWord('COLLATE') || cursor.matchWord('AUTO_INCREMENT')) {
        const optKey = cursor.tokens[cursor.pos - 1].upper;
        cursor.matchSymbol('=');
        const valTok = cursor.next();
        if (valTok) tableOptions[optKey] = valTok.value;
        continue;
      }
      if (cursor.matchWord('DEFAULT', 'CHARACTER', 'SET')) {
        cursor.matchSymbol('=');
        const valTok = cursor.next();
        if (valTok) tableOptions['CHARSET'] = valTok.value;
        continue;
      }
      if (cursor.matchWord('COMMENT')) {
        cursor.matchSymbol('=');
        const valTok = cursor.peek();
        if (valTok?.kind === 'string') {
          cursor.next();
          tableComment = valTok.value;
        }
        continue;
      }
      if (cursor.matchWord('INHERITS') || cursor.matchWord('PARTITION', 'BY')) {
        cursor.skipBalancedParenIfPresent();
        continue;
      }
      if (cursor.matchWord('TABLESPACE') || cursor.matchWord('ON') || cursor.matchWord('TEXTIMAGE_ON')) {
        const opt = cursor.readIdentifier();
        if (opt && !storage.fileGroup) storage.fileGroup = opt;
        continue;
      }
      cursor.next();
    }
    cursor.consumeBatchSeparators();

    return {
      kind: 'table',
      database: qual.database,
      schema: qual.schema,
      name: qual.name,
      temporary,
      ifNotExists,
      columns,
      constraints,
      fileGroup: storage.fileGroup,
      textImageOn: storage.textImageOn,
      tableOptions: Object.keys(tableOptions).length ? tableOptions : undefined,
      comment: tableComment,
      line: startLine,
    };
  }
}

export class IndexParser {
  static parse(cursor: TokenCursor, unique: boolean, clustered: boolean | undefined, startLine: number): SqlIndexAst | undefined {
    cursor.matchWord('CONCURRENTLY');
    cursor.matchWord('IF', 'NOT', 'EXISTS');
    const name = cursor.readIdentifier();
    if (!name || !cursor.matchWord('ON')) {
      cursor.captureStatementBody();
      return undefined;
    }
    const tableQual = cursor.readQualifiedName();
    if (!tableQual) {
      cursor.captureStatementBody();
      return undefined;
    }
    if (cursor.matchWord('USING')) {
      cursor.readIdentifier();
    }
    const columns = cursor.isSymbol('(') ? cursor.readParenthesizedIdentList(false) : [];
    let includeColumns: string[] | undefined;
    if (cursor.matchWord('INCLUDE') && cursor.isSymbol('(')) {
      includeColumns = cursor.readParenthesizedIdentList(true).map(c => c.name);
    }
    let whereClause: string | undefined;
    if (cursor.matchWord('WHERE')) {
      whereClause = cursor.captureUntil(c => c.isWord('WITH') || c.isWord('ON') || c.isWord('TABLESPACE'));
    }
    const withOptions = cursor.readWithOptions();
    const storage = cursor.skipTsqlStorageOptions();
    while (!cursor.eof() && !cursor.isBatchSeparator()) {
      cursor.next();
    }
    cursor.consumeBatchSeparators();

    return {
      kind: 'index',
      name,
      tableSchema: tableQual.schema,
      tableName: tableQual.name,
      unique,
      clustered,
      columns,
      includeColumns,
      whereClause: whereClause || undefined,
      withOptions,
      fileGroup: storage.fileGroup,
      line: startLine,
    };
  }
}

export class AlterTableParser {
  static parse(cursor: TokenCursor, startLine: number): SqlAlterTableAst {
    cursor.matchWord('ONLY');
    cursor.matchWord('IF', 'EXISTS');
    const qual = cursor.readQualifiedName();
    if (!qual) {
      throw new Error(`Line ${startLine}: Expected table name in ALTER TABLE.`);
    }

    const actions: SqlAlterTableActionAst[] = [];

    while (!cursor.eof() && !cursor.isBatchSeparator()) {
      let withCheckMode: 'CHECK' | 'NOCHECK' | undefined;
      if (cursor.matchWord('WITH', 'CHECK')) withCheckMode = 'CHECK';
      else if (cursor.matchWord('WITH', 'NOCHECK')) withCheckMode = 'NOCHECK';

      if (cursor.matchWord('CHECK', 'CONSTRAINT')) {
        const all = cursor.matchWord('ALL');
        const name = all ? undefined : cursor.readIdentifier();
        actions.push({ type: 'checkConstraint', name, all, enable: true });
        cursor.matchSymbol(',');
        continue;
      }

      if (cursor.matchWord('NOCHECK', 'CONSTRAINT')) {
        const all = cursor.matchWord('ALL');
        const name = all ? undefined : cursor.readIdentifier();
        actions.push({ type: 'checkConstraint', name, all, enable: false });
        cursor.matchSymbol(',');
        continue;
      }

      if (cursor.matchAnyWord('ENABLE', 'DISABLE') && cursor.matchWord('TRIGGER')) {
        const enable = cursor.tokens[cursor.pos - 2].upper === 'ENABLE';
        const all = cursor.matchWord('ALL');
        const name = all ? undefined : cursor.readIdentifier();
        actions.push({ type: 'toggleTrigger', name, all, enable });
        cursor.matchSymbol(',');
        continue;
      }

      if (cursor.matchWord('ADD')) {
        // Parse comma-separated ADD items cleanly unless it stops at WITH/GO/;
        if (ConstraintParser.canStartTableConstraint(cursor)) {
          const constraint = ConstraintParser.parseConstraint(cursor);
          if (constraint) {
            actions.push({ type: 'addConstraint', constraint, withCheckMode });
            cursor.matchSymbol(',');
            continue;
          }
        }
        // ADD [COLUMN] col_def ...
        cursor.matchWord('COLUMN');
        const colEndPos = findTopLevelCommaOrBatchEnd(cursor);
        const colTokens = cursor.tokens.slice(cursor.pos, colEndPos);
        cursor.pos = colEndPos;
        if (colTokens.length > 0) {
          actions.push({ type: 'addColumn', column: ColumnParser.parseColumn(colTokens, cursor.source, qual.name) });
        }
        cursor.matchSymbol(',');
        continue;
      }

      // Consume remaining unsupported ALTER TABLE sub-clause up to ',' or batch separator
      const clause = cursor.captureUntil(c => c.isSymbol(','));
      if (clause) actions.push({ type: 'raw', clause });
      cursor.matchSymbol(',');
    }

    cursor.consumeBatchSeparators();

    return {
      kind: 'alterTable',
      database: qual.database,
      schema: qual.schema,
      name: qual.name,
      actions,
      line: startLine,
    };
  }
}

function findTopLevelCommaOrBatchEnd(cursor: TokenCursor): number {
  let idx = cursor.pos;
  let depth = 0;
  while (idx < cursor.tokens.length) {
    const tok = cursor.tokens[idx];
    if (depth === 0) {
      if (tok.kind === 'symbol' && (tok.value === ',' || tok.value === ';')) break;
      if (tok.kind === 'word' && tok.upper === 'GO' && cursor.isBatchSeparator(idx - cursor.pos)) break;
    }
    if (tok.kind === 'symbol' && tok.value === '(') depth++;
    else if (tok.kind === 'symbol' && tok.value === ')') depth = Math.max(0, depth - 1);
    idx++;
  }
  return idx;
}

export class ViewParser {
  static parse(cursor: TokenCursor, materialized: boolean, startLine: number): SqlViewAst | undefined {
    cursor.matchWord('IF', 'NOT', 'EXISTS');
    const qual = cursor.readQualifiedName();
    if (!qual) {
      cursor.captureStatementBody();
      return undefined;
    }

    let columns: string[] | undefined;
    if (cursor.isSymbol('(')) {
      columns = cursor.readParenthesizedIdentList(true).map(c => c.name);
    }

    let withSchemaBinding = false;
    if (cursor.matchWord('WITH')) {
      while (!cursor.eof() && !cursor.isWord('AS')) {
        if (cursor.isWord('SCHEMABINDING')) withSchemaBinding = true;
        cursor.next();
      }
    }

    cursor.matchWord('AS');
    const body = cursor.captureStatementBody();
    const withCheckOption = /WITH\s+(?:LOCAL\s+|CASCADED\s+)?CHECK\s+OPTION\s*$/i.test(body);

    return {
      kind: 'view',
      schema: qual.schema,
      name: qual.name,
      materialized,
      columns,
      definitionSql: body,
      withSchemaBinding: withSchemaBinding || undefined,
      withCheckOption: withCheckOption || undefined,
      line: startLine,
    };
  }
}

function parseParameterListTokens(innerTokens: SqlToken[], source: string): SqlParameterAst[] {
  const params: SqlParameterAst[] = [];
  for (const group of splitTokenListAtTopCommas(innerTokens)) {
    if (!group.length) continue;
    const c = new TokenCursor(group, source);
    let direction: SqlParameterAst['direction'];
    if (c.matchWord('INOUT')) direction = 'INOUT';
    else if (c.matchWord('OUT') || c.matchWord('OUTPUT')) direction = 'OUT';
    else if (c.matchWord('IN')) direction = 'IN';

    const name = c.readIdentifier() || '';
    if (!name) continue;

    let defaultValue: string | undefined;
    const typeParts: string[] = [];
    while (!c.eof()) {
      if (c.matchSymbol('=')) {
        defaultValue = c.captureUntil(() => false);
        break;
      }
      if (c.matchWord('OUT') || c.matchWord('OUTPUT')) {
        direction = 'OUTPUT';
        continue;
      }
      if (c.matchWord('READONLY')) continue;
      const tok = c.next()!;
      typeParts.push(tok.raw);
    }
    params.push({
      name,
      type: typeParts.join(' ').trim() || 'ANY',
      direction,
      defaultValue,
    });
  }
  return params;
}

export class ProcedureParser {
  static parse(cursor: TokenCursor, startLine: number): SqlProcedureAst | undefined {
    cursor.matchWord('IF', 'NOT', 'EXISTS');
    const qual = cursor.readQualifiedName();
    if (!qual) {
      cursor.captureStatementBody();
      return undefined;
    }

    let parameters: SqlParameterAst[] = [];
    if (cursor.isSymbol('(')) {
      const { innerTokens } = cursor.sliceBalancedParens('procedure parameters');
      parameters = parseParameterListTokens(innerTokens, cursor.source);
    } else if (!cursor.isWord('AS') && !cursor.isWord('WITH') && !cursor.isWord('BEGIN')) {
      // T-SQL procedures often omit outer parentheses around @params
      const paramTokens: SqlToken[] = [];
      while (!cursor.eof() && !cursor.isWord('AS') && !cursor.isWord('WITH') && !cursor.isBatchSeparator()) {
        paramTokens.push(cursor.next()!);
      }
      if (paramTokens.length > 0) {
        parameters = parseParameterListTokens(paramTokens, cursor.source);
      }
    }

    while (!cursor.eof() && !cursor.isWord('AS') && !cursor.isWord('BEGIN') && !cursor.isBatchSeparator()) {
      cursor.next();
    }
    cursor.matchWord('AS');
    const bodySql = cursor.captureStatementBody();

    return {
      kind: 'procedure',
      schema: qual.schema,
      name: qual.name,
      parameters,
      bodySql,
      line: startLine,
    };
  }
}

export class FunctionParser {
  static parse(cursor: TokenCursor, startLine: number): SqlFunctionAst | undefined {
    cursor.matchWord('IF', 'NOT', 'EXISTS');
    const qual = cursor.readQualifiedName();
    if (!qual) {
      cursor.captureStatementBody();
      return undefined;
    }

    let parameters: SqlParameterAst[] = [];
    if (cursor.isSymbol('(')) {
      const { innerTokens } = cursor.sliceBalancedParens('function parameters');
      parameters = parseParameterListTokens(innerTokens, cursor.source);
    }

    let returnType: string | undefined;
    let functionType: SqlFunctionAst['functionType'] = 'scalar';
    if (cursor.matchWord('RETURNS')) {
      if (cursor.isWord('TABLE')) {
        functionType = 'inline-table';
        cursor.next();
        if (cursor.isSymbol('(')) cursor.skipBalancedParenIfPresent();
        returnType = 'TABLE';
      } else if (cursor.peek()?.value.startsWith('@') && cursor.isWord('TABLE', 1)) {
        functionType = 'table-valued';
        const retVar = cursor.next()!.value;
        cursor.next(); // TABLE
        const def = cursor.skipBalancedParenIfPresent() || '';
        returnType = `${retVar} TABLE ${def}`.trim();
      } else {
        returnType = cursor.captureUntil(c => c.isWord('AS') || c.isWord('WITH') || c.isWord('BEGIN') || c.isWord('LANGUAGE') || c.isWord('RETURN'));
      }
    }

    while (!cursor.eof() && !cursor.isWord('AS') && !cursor.isWord('BEGIN') && !cursor.isWord('RETURN') && !cursor.isBatchSeparator()) {
      cursor.next();
    }
    cursor.matchWord('AS');
    const bodySql = cursor.captureStatementBody();

    return {
      kind: 'function',
      schema: qual.schema,
      name: qual.name,
      functionType,
      parameters,
      returnType: returnType || undefined,
      bodySql,
      line: startLine,
    };
  }
}

export class TriggerParser {
  static parse(cursor: TokenCursor, startLine: number): SqlTriggerAst | undefined {
    cursor.matchWord('IF', 'NOT', 'EXISTS');
    const qual = cursor.readQualifiedName();
    if (!qual) {
      cursor.captureStatementBody();
      return undefined;
    }

    let timing: SqlTriggerAst['timing'] = 'AFTER';
    const events: SqlTriggerAst['events'] = [];
    let targetSchema: string | undefined;
    let targetTable = '';

    // Parse timing/events/ON target across T-SQL (`ON tbl AFTER INSERT, UPDATE`) and PG/MySQL (`BEFORE INSERT ON tbl`)
    while (!cursor.eof() && !cursor.isWord('AS') && !cursor.isWord('BEGIN')) {
      if (cursor.isBatchSeparator()) break;
      if (cursor.matchWord('ON') && !targetTable) {
        const targetQual = cursor.readQualifiedName();
        if (targetQual) {
          targetSchema = targetQual.schema;
          targetTable = targetQual.name;
        }
        continue;
      }
      if (cursor.matchWord('BEFORE')) {
        timing = 'BEFORE';
        continue;
      }
      if (cursor.matchWord('AFTER')) {
        timing = 'AFTER';
        continue;
      }
      if (cursor.matchWord('INSTEAD', 'OF')) {
        timing = 'INSTEAD OF';
        continue;
      }
      if (cursor.matchWord('INSERT')) {
        events.push('INSERT');
        continue;
      }
      if (cursor.matchWord('UPDATE')) {
        events.push('UPDATE');
        continue;
      }
      if (cursor.matchWord('DELETE')) {
        events.push('DELETE');
        continue;
      }
      if (cursor.matchWord('FOR', 'EACH') || cursor.matchWord('WHEN') || cursor.matchWord('EXECUTE')) {
        break;
      }
      if (cursor.matchWord('FOR')) {
        timing = 'AFTER';
        continue;
      }
      cursor.next();
      if (targetTable && cursor.isWord('AS')) break;
    }

    cursor.matchWord('AS');
    const bodySql = cursor.captureStatementBody();

    return {
      kind: 'trigger',
      schema: qual.schema,
      name: qual.name,
      targetSchema,
      targetTable: targetTable || qual.name,
      timing,
      events: events.length ? events : ['INSERT'],
      bodySql,
      line: startLine,
    };
  }
}

export class SequenceParser {
  static parse(cursor: TokenCursor, startLine: number): SqlSequenceAst | undefined {
    cursor.matchWord('IF', 'NOT', 'EXISTS');
    const qual = cursor.readQualifiedName();
    if (!qual) {
      cursor.captureStatementBody();
      return undefined;
    }

    const seq: SqlSequenceAst = {
      kind: 'sequence',
      schema: qual.schema,
      name: qual.name,
      line: startLine,
    };

    while (!cursor.eof() && !cursor.isBatchSeparator()) {
      if (cursor.matchWord('AS')) {
        seq.dataType = cursor.readIdentifier();
        continue;
      }
      if (cursor.matchWord('START', 'WITH') || cursor.matchWord('START')) {
        const val = Number(cursor.next()?.value);
        if (Number.isFinite(val)) seq.startWith = val;
        continue;
      }
      if (cursor.matchWord('INCREMENT', 'BY') || cursor.matchWord('INCREMENT')) {
        const val = Number(cursor.next()?.value);
        if (Number.isFinite(val)) seq.incrementBy = val;
        continue;
      }
      if (cursor.matchWord('MINVALUE')) {
        const val = Number(cursor.next()?.value);
        if (Number.isFinite(val)) seq.minValue = val;
        continue;
      }
      if (cursor.matchWord('MAXVALUE')) {
        const val = Number(cursor.next()?.value);
        if (Number.isFinite(val)) seq.maxValue = val;
        continue;
      }
      if (cursor.matchWord('CACHE')) {
        const val = Number(cursor.next()?.value);
        if (Number.isFinite(val)) seq.cache = val;
        continue;
      }
      if (cursor.matchWord('CYCLE')) {
        seq.cycle = true;
        continue;
      }
      if (cursor.matchWord('NO', 'CYCLE')) {
        seq.cycle = false;
        continue;
      }
      cursor.next();
    }
    cursor.consumeBatchSeparators();
    return seq;
  }
}

export class CommentParser {
  static parsePostgresComment(cursor: TokenCursor, startLine: number): SqlCommentAst | undefined {
    if (!cursor.matchWord('ON')) {
      cursor.captureStatementBody();
      return undefined;
    }
    let targetType: SqlCommentAst['targetType'] = 'TABLE';
    if (cursor.matchWord('TABLE')) targetType = 'TABLE';
    else if (cursor.matchWord('COLUMN')) targetType = 'COLUMN';
    else if (cursor.matchWord('VIEW')) targetType = 'VIEW';
    else if (cursor.matchWord('INDEX')) targetType = 'INDEX';

    const qual = cursor.readQualifiedName();
    if (!cursor.matchWord('IS') || !qual) {
      cursor.captureStatementBody();
      return undefined;
    }
    const textTok = cursor.peek();
    let text = '';
    if (textTok?.kind === 'string') {
      cursor.next();
      text = textTok.value;
    }
    cursor.consumeBatchSeparators();

    if (targetType === 'COLUMN') {
      // qual holds schema.table.column or table.column
      const schema = qual.database;
      const table = qual.schema;
      const column = qual.name;
      return { kind: 'comment', targetType, schema, table, column, text, line: startLine };
    }
    return {
      kind: 'comment',
      targetType,
      schema: qual.schema,
      table: qual.name,
      text,
      line: startLine,
    };
  }

  static parseExtendedProperty(rawArgsTokens: SqlToken[], startLine: number): SqlCommentAst | undefined {
    // Handles EXEC [sys.]sp_addextendedproperty @name=N'MS_Description', @value=N'...', @level0name=..., @level1name=..., @level2name=...
    let propName = '';
    let value = '';
    let schema: string | undefined;
    let table: string | undefined;
    let column: string | undefined;

    for (let i = 0; i < rawArgsTokens.length; i++) {
      const tok = rawArgsTokens[i];
      if ((tok.kind === 'word' || tok.kind === 'identifier') && rawArgsTokens[i + 1]?.value === '=') {
        const key = tok.upper;
        const valTok = rawArgsTokens[i + 2];
        const strVal = valTok?.kind === 'string' ? valTok.value : '';
        if (key === '@NAME') propName = strVal;
        else if (key === '@VALUE') value = strVal;
        else if (key === '@LEVEL0NAME') schema = strVal;
        else if (key === '@LEVEL1NAME') table = strVal;
        else if (key === '@LEVEL2NAME') column = strVal;
        i += 2;
      }
    }

    if (!value || (propName && propName.toUpperCase() !== 'MS_DESCRIPTION')) return undefined;
    if (!table) return undefined;
    return {
      kind: 'comment',
      targetType: column ? 'COLUMN' : 'TABLE',
      schema,
      table,
      column,
      text: value,
      line: startLine,
    };
  }
}

function detectDialectFromTokens(tokens: SqlToken[]): SqlDialectName {
  let hasBracket = false;
  let hasBacktick = false;
  let hasDouble = false;

  for (const tok of tokens) {
    if (tok.kind === 'identifier') {
      if (tok.quoteStyle === 'bracket') hasBracket = true;
      else if (tok.quoteStyle === 'backtick') hasBacktick = true;
      else if (tok.quoteStyle === 'double') hasDouble = true;
    } else if (tok.kind === 'word') {
      if (tok.upper === 'IDENTITY' || tok.upper === 'NVARCHAR' || tok.upper === 'UNIQUEIDENTIFIER' || tok.upper === 'CLUSTERED') {
        return 'tsql';
      }
      if (tok.upper === 'SERIAL' || tok.upper === 'BIGSERIAL' || tok.upper === 'JSONB' || tok.upper === 'TIMESTAMPTZ') {
        return 'postgres';
      }
      if (tok.upper === 'AUTO_INCREMENT') return 'mysql';
      if (tok.upper === 'AUTOINCREMENT') return 'sqlite';
    }
  }

  if (hasBracket) return 'tsql';
  if (hasBacktick) return 'mysql';
  if (hasDouble) return 'postgres';
  return 'tsql';
}

/**
 * Coordinates tokenization and modular DDL statement parsers into a full SQL Script AST.
 */
export class SqlParser {
  parse(sql: string): SqlScriptAst {
    if (!sql.trim()) {
      throw new Error('Line 1: Empty SQL DDL input.');
    }

    const { tokens, source } = tokenizeSql(sql);
    const cursor = new TokenCursor(tokens, source);
    const statements: SqlStatementAst[] = [];
    const databases = new Set<string>();
    const schemas = new Set<string>();

    while (!cursor.eof()) {
      cursor.consumeBatchSeparators();
      if (cursor.eof()) break;

      const startLine = cursor.line();

      if (cursor.matchWord('USE')) {
        const dbName = cursor.readIdentifier();
        if (dbName) {
          databases.add(dbName);
          statements.push({ kind: 'database', action: 'use', name: dbName, line: startLine });
        }
        cursor.captureStatementBody();
        continue;
      }

      if (cursor.matchWord('CREATE')) {
        cursor.matchWord('OR', 'ALTER');
        cursor.matchWord('OR', 'REPLACE');

        if (cursor.matchWord('DATABASE')) {
          cursor.matchWord('IF', 'NOT', 'EXISTS');
          const dbName = cursor.readIdentifier();
          if (dbName) {
            databases.add(dbName);
            statements.push({ kind: 'database', action: 'create', name: dbName, line: startLine });
          }
          cursor.captureStatementBody();
          continue;
        }

        if (cursor.matchWord('SCHEMA')) {
          cursor.matchWord('IF', 'NOT', 'EXISTS');
          const schemaName = cursor.readIdentifier();
          let auth: string | undefined;
          if (cursor.matchWord('AUTHORIZATION')) auth = cursor.readIdentifier();
          if (schemaName) {
            schemas.add(schemaName);
            statements.push({ kind: 'schema', action: 'create', name: schemaName, authorization: auth, line: startLine });
          }
          cursor.captureStatementBody();
          continue;
        }

        const temporary = cursor.matchAnyWord('TEMP', 'TEMPORARY');
        if (temporary) cursor.matchWord('GLOBAL');
        if (cursor.matchWord('TABLE')) {
          const ifNotExists = cursor.matchWord('IF', 'NOT', 'EXISTS');
          const tbl = TableParser.parse(cursor, temporary, ifNotExists, startLine);
          if (tbl.schema) schemas.add(tbl.schema);
          if (tbl.database) databases.add(tbl.database);
          statements.push(tbl);
          continue;
        }

        const isUnique = cursor.matchWord('UNIQUE');
        let clustered: boolean | undefined;
        if (cursor.matchWord('CLUSTERED')) clustered = true;
        else if (cursor.matchWord('NONCLUSTERED')) clustered = false;
        if (cursor.matchWord('INDEX') || cursor.matchWord('FULLTEXT', 'INDEX') || cursor.matchWord('SPATIAL', 'INDEX')) {
          const idx = IndexParser.parse(cursor, isUnique, clustered, startLine);
          if (idx) statements.push(idx);
          continue;
        }

        const materialized = cursor.matchWord('MATERIALIZED');
        if (cursor.matchWord('VIEW')) {
          const view = ViewParser.parse(cursor, materialized, startLine);
          if (view) statements.push(view);
          continue;
        }

        if (cursor.matchAnyWord('PROCEDURE', 'PROC')) {
          const proc = ProcedureParser.parse(cursor, startLine);
          if (proc) statements.push(proc);
          continue;
        }

        if (cursor.matchWord('FUNCTION')) {
          const fn = FunctionParser.parse(cursor, startLine);
          if (fn) statements.push(fn);
          continue;
        }

        if (cursor.matchWord('TRIGGER')) {
          const trg = TriggerParser.parse(cursor, startLine);
          if (trg) statements.push(trg);
          continue;
        }

        if (cursor.matchWord('SEQUENCE')) {
          const seq = SequenceParser.parse(cursor, startLine);
          if (seq) statements.push(seq);
          continue;
        }

        // Other CREATE statements (TYPE, ROLE, USER, SYNONYM, etc.)
        cursor.captureStatementBody();
        continue;
      }

      if (cursor.matchWord('ALTER')) {
        if (cursor.matchWord('TABLE')) {
          const alterTbl = AlterTableParser.parse(cursor, startLine);
          statements.push(alterTbl);
          continue;
        }
        if (cursor.matchWord('DATABASE')) {
          const dbName = cursor.readIdentifier();
          if (dbName) statements.push({ kind: 'database', action: 'alter', name: dbName, line: startLine });
          cursor.captureStatementBody();
          continue;
        }
        if (cursor.matchWord('VIEW')) {
          const view = ViewParser.parse(cursor, false, startLine);
          if (view) statements.push(view);
          continue;
        }
        if (cursor.matchAnyWord('PROCEDURE', 'PROC')) {
          const proc = ProcedureParser.parse(cursor, startLine);
          if (proc) statements.push(proc);
          continue;
        }
        if (cursor.matchWord('FUNCTION')) {
          const fn = FunctionParser.parse(cursor, startLine);
          if (fn) statements.push(fn);
          continue;
        }
        if (cursor.matchWord('TRIGGER')) {
          const trg = TriggerParser.parse(cursor, startLine);
          if (trg) statements.push(trg);
          continue;
        }
        cursor.captureStatementBody();
        continue;
      }

      if (cursor.matchWord('COMMENT')) {
        const cmt = CommentParser.parsePostgresComment(cursor, startLine);
        if (cmt) statements.push(cmt);
        continue;
      }

      if (cursor.matchAnyWord('EXEC', 'EXECUTE')) {
        const procName = cursor.readQualifiedName();
        const argTokens: SqlToken[] = [];
        while (!cursor.eof() && !cursor.isBatchSeparator()) {
          argTokens.push(cursor.next()!);
        }
        cursor.consumeBatchSeparators();
        if (procName && procName.name.toLowerCase() === 'sp_addextendedproperty') {
          const cmt = CommentParser.parseExtendedProperty(argTokens, startLine);
          if (cmt) statements.push(cmt);
        }
        continue;
      }

      // Guarded IF NOT EXISTS / IF OBJECT_ID(...) CREATE TABLE wrapper (T-SQL generated scripts)
      if (cursor.matchWord('IF')) {
        // Consume condition header tokens until CREATE TABLE / ALTER TABLE / BEGIN / batch end
        while (!cursor.eof() && !cursor.isBatchSeparator()) {
          if (cursor.isWord('CREATE') || cursor.isWord('ALTER') || cursor.isWord('BEGIN')) break;
          cursor.next();
        }
        cursor.matchWord('BEGIN');
        continue;
      }

      // Top-level END matching IF ... BEGIN ... END or benign session statements (SET, PRAGMA, DROP, PRINT, DELIMITER)
      cursor.captureStatementBody();
    }

    return {
      statements,
      detectedDialect: detectDialectFromTokens(tokens),
      databases: Array.from(databases),
      schemas: Array.from(schemas),
    };
  }
}
