import { detectCsvDelimiter, inferSqlScalarFromCsvCell, parseCsvRows } from '../shared/csv.util';
import { tryFixRelaxedJson } from '../shared/text-metrics.util';
import { parseCreateTableDdl } from '../sql-tools/sql-ddl-model/sql-ddl-model.util';

export type SqlRow = Record<string, unknown>;

export interface MemoryTable {
  name: string;
  columns: string[];
  rows: SqlRow[];
}

export interface SqlQueryResult {
  statement: string;
  kind: 'select' | 'dml' | 'ddl' | 'info';
  columns: string[];
  rows: SqlRow[];
  affectedRows: number;
  message: string;
  planSteps: string[];
  durationMs: number;
}

export interface SqlBatchResult {
  tables: MemoryTable[];
  results: SqlQueryResult[];
  lastResult: SqlQueryResult | null;
  error?: string;
}

type SqlTokKind = 'word' | 'number' | 'string' | 'ident' | 'op' | 'punct' | 'eof';

interface SqlTok {
  kind: SqlTokKind;
  value: string;
  upper: string;
}

const SQL_KEYWORDS = new Set([
  'SELECT', 'DISTINCT', 'FROM', 'WHERE', 'AS', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'TRUE', 'FALSE',
  'LIKE', 'ILIKE', 'BETWEEN', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'CROSS', 'ON', 'GROUP', 'BY', 'HAVING',
  'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'INSERT', 'INTO',
  'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'TABLE', 'DROP', 'IF', 'EXISTS', 'SHOW', 'TABLES', 'DESCRIBE',
]);

function tokenizeSqlExpr(input: string): SqlTok[] {
  const toks: SqlTok[] = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '-' && input[i + 1] === '-') {
      while (i < n && input[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && input[i + 1] === '*') {
      i += 2;
      while (i < n && !(input[i] === '*' && input[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === "'") {
      i++;
      let s = '';
      while (i < n) {
        if (input[i] === "'" && input[i + 1] === "'") {
          s += "'";
          i += 2;
        } else if (input[i] === "'") {
          i++;
          break;
        } else {
          s += input[i++];
        }
      }
      toks.push({ kind: 'string', value: s, upper: s });
      continue;
    }
    if (ch === '"' || ch === '`' || ch === '[') {
      const endCh = ch === '[' ? ']' : ch;
      i++;
      let s = '';
      while (i < n && input[i] !== endCh) {
        s += input[i++];
      }
      if (input[i] === endCh) i++;
      toks.push({ kind: 'ident', value: s, upper: s.toUpperCase() });
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] ?? ''))) {
      let num = '';
      while (i < n && /[0-9.]/.test(input[i])) num += input[i++];
      toks.push({ kind: 'number', value: num, upper: num });
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let w = '';
      while (i < n && /[A-Za-z0-9_$]/.test(input[i])) w += input[i++];
      const u = w.toUpperCase();
      toks.push({ kind: 'word', value: w, upper: u });
      continue;
    }
    const two = input.slice(i, i + 2);
    if (['!=', '<>', '<=', '>=', '||'].includes(two)) {
      toks.push({ kind: 'op', value: two, upper: two });
      i += 2;
      continue;
    }
    if ('=<>+-*/%'.includes(ch)) {
      toks.push({ kind: 'op', value: ch, upper: ch });
      i++;
      continue;
    }
    if ('(),.;*'.includes(ch)) {
      toks.push({ kind: 'punct', value: ch, upper: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected SQL token "${ch}"`);
  }

  toks.push({ kind: 'eof', value: '', upper: '' });
  return toks;
}

/** Splits a SQL script into individual statements outside quotes and comments. */
export function splitSqlStatements(sql: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1] ?? '';

    if (inLineComment) {
      cur += ch;
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      cur += ch;
      if (ch === '*' && next === '/') {
        cur += next;
        i++;
        inBlockComment = false;
      }
      continue;
    }
    if (inSingle) {
      cur += ch;
      if (ch === "'" && next === "'") {
        cur += next;
        i++;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      cur += ch;
      if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === '-' && next === '-') {
      inLineComment = true;
      cur += ch;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      cur += ch;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      cur += ch;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      cur += ch;
      continue;
    }
    if (ch === ';') {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

type ExprNode =
  | { type: 'lit'; value: unknown }
  | { type: 'col'; table?: string; name: string }
  | { type: 'unary'; op: string; arg: ExprNode }
  | { type: 'bin'; op: string; left: ExprNode; right: ExprNode }
  | { type: 'isNull'; arg: ExprNode; negated: boolean }
  | { type: 'in'; arg: ExprNode; list: ExprNode[]; negated: boolean }
  | { type: 'between'; arg: ExprNode; low: ExprNode; high: ExprNode; negated: boolean }
  | { type: 'like'; arg: ExprNode; pattern: ExprNode; negated: boolean; caseInsensitive: boolean }
  | { type: 'call'; name: string; args: ExprNode[]; star?: boolean; distinct?: boolean }
  | { type: 'case'; whens: Array<{ cond: ExprNode; res: ExprNode }>; elseExpr?: ExprNode };

class SqlParser {
  private pos = 0;
  constructor(private readonly toks: SqlTok[]) {}

  peek(offset = 0): SqlTok {
    return this.toks[Math.min(this.pos + offset, this.toks.length - 1)];
  }
  next(): SqlTok {
    const t = this.peek();
    if (this.pos < this.toks.length - 1) this.pos++;
    return t;
  }
  matchWord(word: string): boolean {
    const t = this.peek();
    if (t.kind === 'word' && t.upper === word) {
      this.pos++;
      return true;
    }
    return false;
  }
  matchVal(val: string): boolean {
    if (this.peek().value === val) {
      this.pos++;
      return true;
    }
    return false;
  }
  expectVal(val: string): void {
    if (!this.matchVal(val)) {
      throw new Error(`Expected "${val}" near "${this.peek().value || 'end of query'}"`);
    }
  }
  expectIdent(): string {
    const t = this.peek();
    if (t.kind === 'ident' || t.kind === 'word') {
      this.pos++;
      return t.value;
    }
    throw new Error(`Expected identifier near "${t.value || 'end of query'}"`);
  }

  parseExpr(): ExprNode {
    return this.parseOr();
  }
  private parseOr(): ExprNode {
    let left = this.parseAnd();
    while (this.matchWord('OR')) {
      left = { type: 'bin', op: 'OR', left, right: this.parseAnd() };
    }
    return left;
  }
  private parseAnd(): ExprNode {
    let left = this.parseNot();
    while (this.matchWord('AND')) {
      left = { type: 'bin', op: 'AND', left, right: this.parseNot() };
    }
    return left;
  }
  private parseNot(): ExprNode {
    if (this.matchWord('NOT')) {
      return { type: 'unary', op: 'NOT', arg: this.parseNot() };
    }
    return this.parseComparison();
  }
  private parseComparison(): ExprNode {
    const left = this.parseAdd();

    if (this.matchWord('IS')) {
      const negated = this.matchWord('NOT');
      if (!this.matchWord('NULL')) throw new Error('Expected NULL after IS');
      return { type: 'isNull', arg: left, negated };
    }

    const negated = this.matchWord('NOT');
    if (this.matchWord('IN')) {
      this.expectVal('(');
      const list: ExprNode[] = [];
      if (!this.matchVal(')')) {
        do {
          list.push(this.parseExpr());
        } while (this.matchVal(','));
        this.expectVal(')');
      }
      return { type: 'in', arg: left, list, negated };
    }
    if (this.matchWord('BETWEEN')) {
      const low = this.parseAdd();
      if (!this.matchWord('AND')) throw new Error('Expected AND in BETWEEN');
      const high = this.parseAdd();
      return { type: 'between', arg: left, low, high, negated };
    }
    if (this.matchWord('LIKE') || this.matchWord('ILIKE')) {
      const ci = this.toks[this.pos - 1].upper === 'ILIKE';
      return { type: 'like', arg: left, pattern: this.parseAdd(), negated, caseInsensitive: ci };
    }
    if (negated) {
      throw new Error('Unexpected NOT without IN / BETWEEN / LIKE');
    }

    const t = this.peek();
    if (t.kind === 'op' && ['=', '!=', '<>', '<', '<=', '>', '>='].includes(t.value)) {
      this.next();
      return { type: 'bin', op: t.value, left, right: this.parseAdd() };
    }
    return left;
  }

  private parseAdd(): ExprNode {
    let left = this.parseMul();
    while (this.peek().kind === 'op' && ['+', '-', '||'].includes(this.peek().value)) {
      const op = this.next().value;
      left = { type: 'bin', op, left, right: this.parseMul() };
    }
    return left;
  }

  private parseMul(): ExprNode {
    let left = this.parseUnary();
    while (this.peek().kind === 'op' && ['*', '/', '%'].includes(this.peek().value)) {
      const op = this.next().value;
      left = { type: 'bin', op, left, right: this.parseUnary() };
    }
    return left;
  }

  private parseUnary(): ExprNode {
    if (this.peek().kind === 'op' && (this.peek().value === '-' || this.peek().value === '+')) {
      const op = this.next().value;
      return { type: 'unary', op, arg: this.parseUnary() };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): ExprNode {
    const t = this.peek();
    if (t.kind === 'number') {
      this.next();
      return { type: 'lit', value: Number(t.value) };
    }
    if (t.kind === 'string') {
      this.next();
      return { type: 'lit', value: t.value };
    }
    if (this.matchWord('NULL')) return { type: 'lit', value: null };
    if (this.matchWord('TRUE')) return { type: 'lit', value: true };
    if (this.matchWord('FALSE')) return { type: 'lit', value: false };
    if (this.matchWord('CASE')) {
      const whens: Array<{ cond: ExprNode; res: ExprNode }> = [];
      while (this.matchWord('WHEN')) {
        const cond = this.parseExpr();
        if (!this.matchWord('THEN')) throw new Error('Expected THEN in CASE expression');
        const res = this.parseExpr();
        whens.push({ cond, res });
      }
      const elseExpr = this.matchWord('ELSE') ? this.parseExpr() : undefined;
      if (!this.matchWord('END')) throw new Error('Expected END in CASE expression');
      return { type: 'case', whens, elseExpr };
    }
    if (this.matchVal('(')) {
      const e = this.parseExpr();
      this.expectVal(')');
      return e;
    }
    if (t.kind === 'word' || t.kind === 'ident') {
      this.next();
      if (t.kind === 'word' && this.matchVal('(')) {
        const fnName = t.upper;
        if (this.peek().value === '*' || (this.peek().kind === 'op' && this.peek().value === '*')) {
          this.next();
          this.expectVal(')');
          return { type: 'call', name: fnName, args: [], star: true };
        }
        const distinct = this.matchWord('DISTINCT');
        const args: ExprNode[] = [];
        if (!this.matchVal(')')) {
          do {
            args.push(this.parseExpr());
          } while (this.matchVal(','));
          this.expectVal(')');
        }
        return { type: 'call', name: fnName, args, distinct };
      }
      if (this.matchVal('.')) {
        if (this.peek().value === '*') {
          this.next();
          return { type: 'col', table: t.value, name: '*' };
        }
        const colName = this.expectIdent();
        return { type: 'col', table: t.value, name: colName };
      }
      return { type: 'col', name: t.value };
    }
    throw new Error(`Unexpected token "${t.value || 'EOF'}" in SQL expression`);
  }
}

const AGGREGATE_FNS = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX']);

function containsAggregate(expr: ExprNode): boolean {
  switch (expr.type) {
    case 'call':
      return AGGREGATE_FNS.has(expr.name) || expr.args.some(containsAggregate);
    case 'unary':
      return containsAggregate(expr.arg);
    case 'bin':
      return containsAggregate(expr.left) || containsAggregate(expr.right);
    case 'isNull':
      return containsAggregate(expr.arg);
    case 'in':
      return containsAggregate(expr.arg) || expr.list.some(containsAggregate);
    case 'between':
      return containsAggregate(expr.arg) || containsAggregate(expr.low) || containsAggregate(expr.high);
    case 'like':
      return containsAggregate(expr.arg) || containsAggregate(expr.pattern);
    case 'case':
      return expr.whens.some(w => containsAggregate(w.cond) || containsAggregate(w.res)) ||
        Boolean(expr.elseExpr && containsAggregate(expr.elseExpr));
    default:
      return false;
  }
}

interface RowCtx {
  aliases: Map<string, SqlRow>;
  merged: SqlRow;
}

function resolveColValue(ctx: RowCtx, table: string | undefined, name: string): unknown {
  if (table) {
    const row = ctx.aliases.get(table.toLowerCase());
    if (row) {
      const found = Object.keys(row).find(k => k.toLowerCase() === name.toLowerCase());
      if (found) return row[found];
    }
  }
  const direct = Object.keys(ctx.merged).find(k => k.toLowerCase() === name.toLowerCase());
  return direct ? ctx.merged[direct] : undefined;
}

function compareSqlValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

function likeToRegex(pattern: string, caseInsensitive: boolean): RegExp {
  let re = '^';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '%') re += '.*';
    else if (ch === '_') re += '.';
    else re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  re += '$';
  return new RegExp(re, caseInsensitive ? 'is' : 's');
}

function evalScalarFunc(name: string, args: unknown[]): unknown {
  switch (name) {
    case 'UPPER': return args[0] == null ? null : String(args[0]).toUpperCase();
    case 'LOWER': return args[0] == null ? null : String(args[0]).toLowerCase();
    case 'TRIM': return args[0] == null ? null : String(args[0]).trim();
    case 'LENGTH':
    case 'LEN': return args[0] == null ? null : String(args[0]).length;
    case 'ABS': return args[0] == null ? null : Math.abs(Number(args[0]));
    case 'ROUND': {
      if (args[0] == null) return null;
      const d = args[1] != null ? Number(args[1]) : 0;
      const factor = 10 ** d;
      return Math.round(Number(args[0]) * factor) / factor;
    }
    case 'COALESCE':
    case 'IFNULL':
      for (const a of args) {
        if (a !== null && a !== undefined) return a;
      }
      return null;
    case 'CONCAT':
      return args.map(a => (a == null ? '' : String(a))).join('');
    default:
      throw new Error(`Unsupported SQL function "${name}"`);
  }
}

function evalExpr(expr: ExprNode, ctx: RowCtx, groupRows?: RowCtx[]): unknown {
  switch (expr.type) {
    case 'lit':
      return expr.value;
    case 'col':
      return resolveColValue(ctx, expr.table, expr.name);
    case 'unary': {
      const v = evalExpr(expr.arg, ctx, groupRows);
      if (expr.op === 'NOT') return v == null ? null : !Boolean(v);
      if (expr.op === '-') return v == null ? null : -Number(v);
      return v == null ? null : Number(v);
    }
    case 'isNull': {
      const v = evalExpr(expr.arg, ctx, groupRows);
      const isN = v === null || v === undefined;
      return expr.negated ? !isN : isN;
    }
    case 'in': {
      const v = evalExpr(expr.arg, ctx, groupRows);
      const vals = expr.list.map(x => evalExpr(x, ctx, groupRows));
      const matched = vals.some(item => compareSqlValues(v, item) === 0);
      return expr.negated ? !matched : matched;
    }
    case 'between': {
      const v = evalExpr(expr.arg, ctx, groupRows);
      const lo = evalExpr(expr.low, ctx, groupRows);
      const hi = evalExpr(expr.high, ctx, groupRows);
      if (v == null || lo == null || hi == null) return false;
      const inRange = compareSqlValues(v, lo) >= 0 && compareSqlValues(v, hi) <= 0;
      return expr.negated ? !inRange : inRange;
    }
    case 'like': {
      const v = evalExpr(expr.arg, ctx, groupRows);
      const p = evalExpr(expr.pattern, ctx, groupRows);
      if (v == null || p == null) return false;
      const ok = likeToRegex(String(p), expr.caseInsensitive).test(String(v));
      return expr.negated ? !ok : ok;
    }
    case 'case': {
      for (const w of expr.whens) {
        if (evalExpr(w.cond, ctx, groupRows)) return evalExpr(w.res, ctx, groupRows);
      }
      return expr.elseExpr ? evalExpr(expr.elseExpr, ctx, groupRows) : null;
    }
    case 'bin': {
      if (expr.op === 'AND') {
        return Boolean(evalExpr(expr.left, ctx, groupRows)) && Boolean(evalExpr(expr.right, ctx, groupRows));
      }
      if (expr.op === 'OR') {
        return Boolean(evalExpr(expr.left, ctx, groupRows)) || Boolean(evalExpr(expr.right, ctx, groupRows));
      }
      const l = evalExpr(expr.left, ctx, groupRows);
      const r = evalExpr(expr.right, ctx, groupRows);
      if (expr.op === '||') return `${l ?? ''}${r ?? ''}`;
      if (['+', '-', '*', '/', '%'].includes(expr.op)) {
        if (l == null || r == null) return null;
        const nl = Number(l);
        const nr = Number(r);
        if (expr.op === '+') return nl + nr;
        if (expr.op === '-') return nl - nr;
        if (expr.op === '*') return nl * nr;
        if (expr.op === '/') return nr === 0 ? null : nl / nr;
        return nr === 0 ? null : nl % nr;
      }
      if (l == null || r == null) return false;
      const cmp = compareSqlValues(l, r);
      if (expr.op === '=') return cmp === 0;
      if (expr.op === '!=' || expr.op === '<>') return cmp !== 0;
      if (expr.op === '<') return cmp < 0;
      if (expr.op === '<=') return cmp <= 0;
      if (expr.op === '>') return cmp > 0;
      if (expr.op === '>=') return cmp >= 0;
      return false;
    }
    case 'call': {
      if (AGGREGATE_FNS.has(expr.name)) {
        const rows = groupRows ?? [ctx];
        if (expr.name === 'COUNT') {
          if (expr.star) return rows.length;
          const vals = rows.map(r => evalExpr(expr.args[0], r)).filter(v => v !== null && v !== undefined);
          return expr.distinct ? new Set(vals.map(String)).size : vals.length;
        }
        const vals = rows.map(r => evalExpr(expr.args[0], r)).filter(v => v !== null && v !== undefined);
        if (!vals.length) return null;
        if (expr.name === 'SUM') return vals.reduce<number>((s, v) => s + Number(v), 0);
        if (expr.name === 'AVG') return vals.reduce<number>((s, v) => s + Number(v), 0) / vals.length;
        if (expr.name === 'MIN') return vals.reduce((m, v) => (compareSqlValues(v, m) < 0 ? v : m));
        if (expr.name === 'MAX') return vals.reduce((m, v) => (compareSqlValues(v, m) > 0 ? v : m));
      }
      const evalArgs = expr.args.map(a => evalExpr(a, ctx, groupRows));
      return evalScalarFunc(expr.name, evalArgs);
    }
  }
}

function exprDefaultLabel(expr: ExprNode, idx: number): string {
  if (expr.type === 'col') return expr.name;
  if (expr.type === 'call') return expr.star ? `${expr.name.toLowerCase()}_all` : expr.name.toLowerCase();
  return `col_${idx + 1}`;
}

function resolveTable(tables: Map<string, MemoryTable>, rawName: string): MemoryTable {
  const clean = rawName.replace(/^.*\./, '').toLowerCase();
  const tbl = tables.get(clean);
  if (!tbl) throw new Error(`Table "${rawName}" does not exist. Mount JSON/CSV or run CREATE TABLE first.`);
  return tbl;
}

/**
 * Mounts JSON (object or array) or CSV/TSV text into a named in-memory SQL table.
 */
export function mountDataAsTable(tableName: string, rawData: string): MemoryTable {
  const cleanName = tableName.trim().replace(/[^A-Za-z0-9_]/g, '') || 'data';
  const trimmed = rawData.trim();
  if (!trimmed) throw new Error('Provide JSON or CSV data to mount as a table.');

  let rows: SqlRow[] = [];
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      const fixed = tryFixRelaxedJson(trimmed);
      if (!fixed) throw new Error('Invalid JSON payload.');
      parsed = JSON.parse(fixed);
    }
    rows = Array.isArray(parsed)
      ? parsed.filter((r): r is SqlRow => Boolean(r && typeof r === 'object' && !Array.isArray(r)))
      : parsed && typeof parsed === 'object'
        ? [parsed as SqlRow]
        : [];
  } else {
    const delim = detectCsvDelimiter(trimmed);
    const csvRows = parseCsvRows(trimmed, delim);
    if (csvRows.length < 2) throw new Error('CSV must include a header row and at least one data row.');
    const headers = csvRows[0].map((h, i) => h.trim() || `col_${i + 1}`);
    rows = csvRows.slice(1).map(r => {
      const obj: SqlRow = {};
      headers.forEach((h, i) => {
        obj[h] = inferSqlScalarFromCsvCell(r[i] ?? '');
      });
      return obj;
    });
  }

  if (!rows.length) throw new Error('Mounted dataset contains zero object rows.');
  const colSet = new Set<string>();
  for (const r of rows) {
    for (const k of Object.keys(r)) colSet.add(k);
  }
  return {
    name: cleanName,
    columns: Array.from(colSet),
    rows: rows.map(r => ({ ...r })),
  };
}

function cloneTables(initialTables: MemoryTable[]): Map<string, MemoryTable> {
  const map = new Map<string, MemoryTable>();
  for (const t of initialTables) {
    map.set(t.name.toLowerCase(), {
      name: t.name,
      columns: [...t.columns],
      rows: t.rows.map(r => ({ ...r })),
    });
  }
  return map;
}

function executeSelect(stmt: string, toks: SqlTok[], tables: Map<string, MemoryTable>): SqlQueryResult {
  const t0 = Date.now();
  const p = new SqlParser(toks);
  const planSteps: string[] = [];
  p.matchWord('SELECT');
  const distinct = p.matchWord('DISTINCT');

  // Parse SELECT list
  const selectItems: Array<{ star: boolean; table?: string; expr?: ExprNode; alias?: string }> = [];
  do {
    if (p.peek().value === '*' || (p.peek().kind === 'op' && p.peek().value === '*')) {
      p.next();
      selectItems.push({ star: true });
    } else {
      const expr = p.parseExpr();
      if (expr.type === 'col' && expr.name === '*') {
        selectItems.push({ star: true, table: expr.table });
      } else {
        let alias: string | undefined;
        if (p.matchWord('AS')) {
          alias = p.expectIdent();
        } else if (
          (p.peek().kind === 'word' || p.peek().kind === 'ident') &&
          !SQL_KEYWORDS.has(p.peek().upper)
        ) {
          alias = p.expectIdent();
        }
        selectItems.push({ star: false, expr, alias });
      }
    }
  } while (p.matchVal(','));

  // Optional SELECT without FROM (e.g. SELECT 1 + 2 AS sum)
  let rowContexts: RowCtx[] = [{ aliases: new Map(), merged: {} }];
  const joinedTables: Array<{ alias: string; table: MemoryTable }> = [];

  if (p.matchWord('FROM')) {
    const tblName = p.expectIdent();
    const baseTbl = resolveTable(tables, tblName);
    let baseAlias = baseTbl.name;
    if (p.matchWord('AS')) baseAlias = p.expectIdent();
    else if ((p.peek().kind === 'word' || p.peek().kind === 'ident') && !SQL_KEYWORDS.has(p.peek().upper)) {
      baseAlias = p.expectIdent();
    }

    joinedTables.push({ alias: baseAlias, table: baseTbl });
    rowContexts = baseTbl.rows.map(r => {
      const aliases = new Map<string, SqlRow>([[baseAlias.toLowerCase(), r], [baseTbl.name.toLowerCase(), r]]);
      return { aliases, merged: { ...r } };
    });
    planSteps.push(`Seq Scan on ${baseTbl.name} (${baseTbl.rows.length} rows)`);

    // JOINs
    while (
      p.peek().kind === 'word' &&
      ['JOIN', 'INNER', 'LEFT', 'RIGHT', 'CROSS'].includes(p.peek().upper)
    ) {
      let joinKind = 'INNER';
      if (p.matchWord('LEFT')) { p.matchWord('OUTER'); joinKind = 'LEFT'; }
      else if (p.matchWord('RIGHT')) { p.matchWord('OUTER'); joinKind = 'RIGHT'; }
      else if (p.matchWord('CROSS')) { joinKind = 'CROSS'; }
      else { p.matchWord('INNER'); }

      if (!p.matchWord('JOIN')) throw new Error('Expected JOIN keyword');
      const joinTblName = p.expectIdent();
      const joinTbl = resolveTable(tables, joinTblName);
      let joinAlias = joinTbl.name;
      if (p.matchWord('AS')) joinAlias = p.expectIdent();
      else if ((p.peek().kind === 'word' || p.peek().kind === 'ident') && !SQL_KEYWORDS.has(p.peek().upper)) {
        joinAlias = p.expectIdent();
      }
      joinedTables.push({ alias: joinAlias, table: joinTbl });

      const onExpr = joinKind !== 'CROSS' && p.matchWord('ON') ? p.parseExpr() : null;
      const nextContexts: RowCtx[] = [];

      const matchedRightIndices = new Set<number>();
      for (const leftCtx of rowContexts) {
        let matchedAny = false;
        for (let rIdx = 0; rIdx < joinTbl.rows.length; rIdx++) {
          const rightRow = joinTbl.rows[rIdx];
          const aliases = new Map(leftCtx.aliases);
          aliases.set(joinAlias.toLowerCase(), rightRow);
          aliases.set(joinTbl.name.toLowerCase(), rightRow);
          const merged = { ...leftCtx.merged, ...rightRow };
          const candidate: RowCtx = { aliases, merged };
          if (!onExpr || Boolean(evalExpr(onExpr, candidate))) {
            nextContexts.push(candidate);
            matchedAny = true;
            matchedRightIndices.add(rIdx);
          }
        }
        if (!matchedAny && joinKind === 'LEFT') {
          const nullRow: SqlRow = {};
          for (const c of joinTbl.columns) nullRow[c] = null;
          const aliases = new Map(leftCtx.aliases);
          aliases.set(joinAlias.toLowerCase(), nullRow);
          nextContexts.push({ aliases, merged: { ...nullRow, ...leftCtx.merged } });
        }
      }
      if (joinKind === 'RIGHT') {
        const nullLeftBase: SqlRow = {};
        for (const t of joinedTables.slice(0, -1)) {
          for (const c of t.table.columns) nullLeftBase[c] = null;
        }
        for (let rIdx = 0; rIdx < joinTbl.rows.length; rIdx++) {
          if (matchedRightIndices.has(rIdx)) continue;
          const rightRow = joinTbl.rows[rIdx];
          const aliases = new Map<string, SqlRow>();
          for (const t of joinedTables.slice(0, -1)) {
            const nullTblRow: SqlRow = {};
            for (const c of t.table.columns) nullTblRow[c] = null;
            aliases.set(t.alias.toLowerCase(), nullTblRow);
            aliases.set(t.table.name.toLowerCase(), nullTblRow);
          }
          aliases.set(joinAlias.toLowerCase(), rightRow);
          aliases.set(joinTbl.name.toLowerCase(), rightRow);
          nextContexts.push({ aliases, merged: { ...nullLeftBase, ...rightRow } });
        }
      }
      rowContexts = nextContexts;
      planSteps.push(`${joinKind} JOIN ${joinTbl.name} -> ${rowContexts.length} rows`);
    }
  }

  // WHERE
  if (p.matchWord('WHERE')) {
    const whereExpr = p.parseExpr();
    rowContexts = rowContexts.filter(ctx => Boolean(evalExpr(whereExpr, ctx)));
    planSteps.push(`Filter (WHERE) -> ${rowContexts.length} rows`);
  }

  // GROUP BY & Aggregates
  const groupExprs: ExprNode[] = [];
  if (p.matchWord('GROUP')) {
    if (!p.matchWord('BY')) throw new Error('Expected BY after GROUP');
    do {
      groupExprs.push(p.parseExpr());
    } while (p.matchVal(','));
  }

  const hasAgg = selectItems.some(it => it.expr && containsAggregate(it.expr));
  let havingExpr: ExprNode | null = null;
  if (p.matchWord('HAVING')) {
    havingExpr = p.parseExpr();
  }

  // ORDER BY
  const orderSpecs: Array<{ expr: ExprNode; dir: 'ASC' | 'DESC' }> = [];
  if (p.matchWord('ORDER')) {
    if (!p.matchWord('BY')) throw new Error('Expected BY after ORDER');
    do {
      const expr = p.parseExpr();
      let dir: 'ASC' | 'DESC' = 'ASC';
      if (p.matchWord('DESC')) dir = 'DESC';
      else p.matchWord('ASC');
      orderSpecs.push({ expr, dir });
    } while (p.matchVal(','));
  }

  // LIMIT / OFFSET
  let limit: number | null = null;
  let offset = 0;
  if (p.matchWord('LIMIT')) {
    const l = evalExpr(p.parseExpr(), { aliases: new Map(), merged: {} });
    limit = Math.max(0, Number(l));
    if (p.matchWord('OFFSET')) {
      offset = Math.max(0, Number(evalExpr(p.parseExpr(), { aliases: new Map(), merged: {} })));
    }
  }

  // Expand * columns
  const expandColumns = (): string[] => {
    const cols: string[] = [];
    for (let i = 0; i < selectItems.length; i++) {
      const it = selectItems[i];
      if (it.star) {
        if (it.table) {
          const jt = joinedTables.find(j => j.alias.toLowerCase() === it.table!.toLowerCase() || j.table.name.toLowerCase() === it.table!.toLowerCase());
          if (jt) cols.push(...jt.table.columns);
        } else {
          for (const jt of joinedTables) {
            for (const c of jt.table.columns) {
              if (!cols.includes(c)) cols.push(c);
            }
          }
        }
      } else {
        cols.push(it.alias ?? exprDefaultLabel(it.expr!, i));
      }
    }
    return cols;
  };

  let outCols = expandColumns();
  let outputRecords: Array<{ row: SqlRow; ctx: RowCtx; group?: RowCtx[] }> = [];

  if (groupExprs.length > 0 || hasAgg) {
    const groups = new Map<string, RowCtx[]>();
    for (const ctx of rowContexts) {
      const key = groupExprs.length ? JSON.stringify(groupExprs.map(ge => evalExpr(ge, ctx))) : '__all__';
      const bucket = groups.get(key);
      if (bucket) bucket.push(ctx);
      else groups.set(key, [ctx]);
    }
    if (groups.size === 0 && groupExprs.length === 0) {
      groups.set('__all__', []);
    }

    for (const grp of groups.values()) {
      const rep = grp[0] ?? { aliases: new Map(), merged: {} };
      if (havingExpr && !evalExpr(havingExpr, rep, grp)) continue;
      const outRow: SqlRow = {};
      selectItems.forEach((it, idx) => {
        if (!it.star && it.expr) {
          const label = it.alias ?? exprDefaultLabel(it.expr, idx);
          outRow[label] = evalExpr(it.expr, rep, grp);
        }
      });
      outputRecords.push({ row: outRow, ctx: { aliases: rep.aliases, merged: { ...rep.merged, ...outRow } }, group: grp });
    }
    planSteps.push(`Aggregate (${outputRecords.length} groups)`);
  } else {
    for (const ctx of rowContexts) {
      const outRow: SqlRow = {};
      for (let i = 0; i < selectItems.length; i++) {
        const it = selectItems[i];
        if (it.star) {
          for (const c of outCols) {
            outRow[c] = it.table ? resolveColValue(ctx, it.table, c) : ctx.merged[c];
          }
        } else if (it.expr) {
          const label = it.alias ?? exprDefaultLabel(it.expr, i);
          outRow[label] = evalExpr(it.expr, ctx);
        }
      }
      outputRecords.push({ row: outRow, ctx: { aliases: ctx.aliases, merged: { ...ctx.merged, ...outRow } } });
    }
  }

  if (distinct) {
    const seen = new Set<string>();
    outputRecords = outputRecords.filter(rec => {
      const k = JSON.stringify(rec.row);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    planSteps.push(`Distinct -> ${outputRecords.length} rows`);
  }

  if (orderSpecs.length > 0) {
    outputRecords.sort((a, b) => {
      for (const spec of orderSpecs) {
        const va = evalExpr(spec.expr, a.ctx, a.group);
        const vb = evalExpr(spec.expr, b.ctx, b.group);
        const cmp = compareSqlValues(va, vb);
        if (cmp !== 0) return spec.dir === 'DESC' ? -cmp : cmp;
      }
      return 0;
    });
    planSteps.push(`Sort (ORDER BY)`);
  }

  if (offset > 0 || limit !== null) {
    outputRecords = outputRecords.slice(offset, limit !== null ? offset + limit : undefined);
    planSteps.push(`Limit -> ${outputRecords.length} rows`);
  }

  const finalRows = outputRecords.map(r => r.row);
  if (outCols.length === 0 && finalRows.length > 0) {
    outCols = Object.keys(finalRows[0]);
  }

  return {
    statement: stmt,
    kind: 'select',
    columns: outCols,
    rows: finalRows,
    affectedRows: finalRows.length,
    message: `${finalRows.length} row${finalRows.length === 1 ? '' : 's'} returned`,
    planSteps,
    durationMs: Date.now() - t0,
  };
}

/**
 * Executes one or more SQL statements (CREATE TABLE, INSERT, UPDATE, DELETE, SELECT, SHOW TABLES)
 * against mounted JSON/CSV tables 100% locally in memory.
 */
export function executeSqlBatch(sqlScript: string, initialTables: MemoryTable[] = []): SqlBatchResult {
  const tables = cloneTables(initialTables);
  const stmts = splitSqlStatements(sqlScript);
  if (!stmts.length) {
    return { tables: Array.from(tables.values()), results: [], lastResult: null };
  }

  const results: SqlQueryResult[] = [];

  try {
    for (const stmt of stmts) {
      const toks = tokenizeSqlExpr(stmt);
      const head = toks[0]?.upper;

      if (head === 'SELECT') {
        results.push(executeSelect(stmt, toks, tables));
        continue;
      }

      if (head === 'SHOW' && toks[1]?.upper === 'TABLES') {
        const rows = Array.from(tables.values()).map(t => ({
          table_name: t.name,
          columns: t.columns.length,
          row_count: t.rows.length,
        }));
        results.push({
          statement: stmt,
          kind: 'info',
          columns: ['table_name', 'columns', 'row_count'],
          rows,
          affectedRows: rows.length,
          message: `${rows.length} mounted table${rows.length === 1 ? '' : 's'}`,
          planSteps: ['Catalog lookup'],
          durationMs: 0,
        });
        continue;
      }

      if (head === 'DESCRIBE' || head === 'DESC') {
        const tbl = resolveTable(tables, toks[1]?.value ?? '');
        const rows = tbl.columns.map(c => ({ column_name: c, table_name: tbl.name }));
        results.push({
          statement: stmt,
          kind: 'info',
          columns: ['column_name', 'table_name'],
          rows,
          affectedRows: rows.length,
          message: `${rows.length} columns in ${tbl.name}`,
          planSteps: ['Schema lookup'],
          durationMs: 0,
        });
        continue;
      }

      if (head === 'CREATE' && toks[1]?.upper === 'TABLE') {
        const parsed = parseCreateTableDdl(stmt);
        const key = parsed.tableName.toLowerCase();
        tables.set(key, {
          name: parsed.tableName,
          columns: parsed.columns.map(c => c.name),
          rows: [],
        });
        results.push({
          statement: stmt,
          kind: 'ddl',
          columns: [],
          rows: [],
          affectedRows: 0,
          message: `Created table ${parsed.tableName} (${parsed.columns.length} columns)`,
          planSteps: [`Create Table ${parsed.tableName}`],
          durationMs: 0,
        });
        continue;
      }

      if (head === 'DROP' && toks[1]?.upper === 'TABLE') {
        const p = new SqlParser(toks);
        p.next(); p.next();
        p.matchWord('IF'); p.matchWord('EXISTS');
        const tblName = p.expectIdent();
        tables.delete(tblName.replace(/^.*\./, '').toLowerCase());
        results.push({
          statement: stmt,
          kind: 'ddl',
          columns: [],
          rows: [],
          affectedRows: 0,
          message: `Dropped table ${tblName}`,
          planSteps: [`Drop Table ${tblName}`],
          durationMs: 0,
        });
        continue;
      }

      if (head === 'INSERT') {
        const p = new SqlParser(toks);
        p.next();
        p.matchWord('INTO');
        const tblName = p.expectIdent();
        const tbl = resolveTable(tables, tblName);

        let cols = [...tbl.columns];
        if (p.matchVal('(')) {
          cols = [];
          do {
            cols.push(p.expectIdent());
          } while (p.matchVal(','));
          p.expectVal(')');
        }
        if (!p.matchWord('VALUES')) throw new Error('Expected VALUES in INSERT statement');

        let inserted = 0;
        do {
          p.expectVal('(');
          const vals: unknown[] = [];
          if (!p.matchVal(')')) {
            do {
              vals.push(evalExpr(p.parseExpr(), { aliases: new Map(), merged: {} }));
            } while (p.matchVal(','));
            p.expectVal(')');
          }
          const row: SqlRow = {};
          for (const c of tbl.columns) row[c] = null;
          cols.forEach((c, idx) => {
            if (!tbl.columns.includes(c)) tbl.columns.push(c);
            row[c] = vals[idx] ?? null;
          });
          tbl.rows.push(row);
          inserted++;
        } while (p.matchVal(','));

        results.push({
          statement: stmt,
          kind: 'dml',
          columns: [],
          rows: [],
          affectedRows: inserted,
          message: `Inserted ${inserted} row${inserted === 1 ? '' : 's'} into ${tbl.name}`,
          planSteps: [`Insert ${inserted} rows into ${tbl.name}`],
          durationMs: 0,
        });
        continue;
      }

      if (head === 'UPDATE') {
        const p = new SqlParser(toks);
        p.next();
        const tblName = p.expectIdent();
        const tbl = resolveTable(tables, tblName);
        if (!p.matchWord('SET')) throw new Error('Expected SET in UPDATE statement');
        const assignments: Array<{ col: string; expr: ExprNode }> = [];
        do {
          const col = p.expectIdent();
          p.expectVal('=');
          assignments.push({ col, expr: p.parseExpr() });
        } while (p.matchVal(','));
        const whereExpr = p.matchWord('WHERE') ? p.parseExpr() : null;

        let updated = 0;
        for (const r of tbl.rows) {
          const ctx: RowCtx = { aliases: new Map([[tbl.name.toLowerCase(), r]]), merged: r };
          if (!whereExpr || Boolean(evalExpr(whereExpr, ctx))) {
            for (const a of assignments) {
              r[a.col] = evalExpr(a.expr, ctx);
            }
            updated++;
          }
        }
        results.push({
          statement: stmt,
          kind: 'dml',
          columns: [],
          rows: [],
          affectedRows: updated,
          message: `Updated ${updated} row${updated === 1 ? '' : 's'} in ${tbl.name}`,
          planSteps: [`Update ${updated} rows in ${tbl.name}`],
          durationMs: 0,
        });
        continue;
      }

      if (head === 'DELETE') {
        const p = new SqlParser(toks);
        p.next();
        p.matchWord('FROM');
        const tblName = p.expectIdent();
        const tbl = resolveTable(tables, tblName);
        const whereExpr = p.matchWord('WHERE') ? p.parseExpr() : null;
        const before = tbl.rows.length;
        if (!whereExpr) {
          tbl.rows = [];
        } else {
          tbl.rows = tbl.rows.filter(r => !evalExpr(whereExpr, { aliases: new Map([[tbl.name.toLowerCase(), r]]), merged: r }));
        }
        const deleted = before - tbl.rows.length;
        results.push({
          statement: stmt,
          kind: 'dml',
          columns: [],
          rows: [],
          affectedRows: deleted,
          message: `Deleted ${deleted} row${deleted === 1 ? '' : 's'} from ${tbl.name}`,
          planSteps: [`Delete ${deleted} rows from ${tbl.name}`],
          durationMs: 0,
        });
        continue;
      }

      throw new Error(`Unsupported SQL statement starting with "${head ?? stmt}"`);
    }

    return {
      tables: Array.from(tables.values()),
      results,
      lastResult: results[results.length - 1] ?? null,
    };
  } catch (e) {
    return {
      tables: Array.from(tables.values()),
      results,
      lastResult: results[results.length - 1] ?? null,
      error: e instanceof Error ? e.message : 'SQL execution failed',
    };
  }
}

export function serializeResultRowsToCsv(columns: string[], rows: SqlRow[]): string {
  const esc = (v: unknown): string => {
    const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    columns.map(esc).join(','),
    ...rows.map(r => columns.map(c => esc(r[c])).join(',')),
  ].join('\n');
}

export const SQL_PLAYGROUND_SAMPLES: Array<{
  id: string;
  label: string;
  tables: Array<{ name: string; rawData: string }>;
  query: string;
}> = [
  {
    id: 'orders-join',
    label: 'JSON Join & Analytics',
    tables: [
      {
        name: 'users',
        rawData: JSON.stringify([
          { id: 1, name: 'Ada Lovelace', tier: 'pro', country: 'UK' },
          { id: 2, name: 'Grace Hopper', tier: 'enterprise', country: 'US' },
          { id: 3, name: 'Linus Torvalds', tier: 'pro', country: 'FI' },
        ], null, 2),
      },
      {
        name: 'orders',
        rawData: JSON.stringify([
          { order_id: 101, user_id: 1, total: 120.5, status: 'paid' },
          { order_id: 102, user_id: 2, total: 540.0, status: 'paid' },
          { order_id: 103, user_id: 1, total: 89.0, status: 'paid' },
          { order_id: 104, user_id: 3, total: 45.0, status: 'refunded' },
          { order_id: 105, user_id: 2, total: 310.0, status: 'paid' },
        ], null, 2),
      },
    ],
    query: `-- Query mounted JSON tables directly with JOIN + GROUP BY + ORDER BY
SELECT u.name,
       u.tier,
       COUNT(*) AS order_count,
       ROUND(SUM(o.total), 2) AS total_spent
FROM users u
INNER JOIN orders o ON u.id = o.user_id
WHERE o.status = 'paid'
GROUP BY u.name, u.tier
ORDER BY total_spent DESC;`,
  },
  {
    id: 'ddl-seed',
    label: 'CREATE TABLE + INSERT + SELECT',
    tables: [],
    query: `CREATE TABLE products (
  id INT PRIMARY KEY,
  sku VARCHAR(30) NOT NULL,
  category VARCHAR(40) NOT NULL,
  price DECIMAL(10, 2) NOT NULL
);

INSERT INTO products (id, sku, category, price) VALUES
  (1, 'KB-01', 'Hardware', 149.00),
  (2, 'MS-02', 'Hardware', 79.50),
  (3, 'LIC-99', 'Software', 299.00);

SELECT category, COUNT(*) AS items, ROUND(AVG(price), 2) AS avg_price
FROM products
GROUP BY category
ORDER BY avg_price DESC;`,
  },
];
