import { quoteSqlIdent } from '../sql-tools/sql-tools.util';

export type DbSqlDialect = 'tsql' | 'postgres' | 'mysql' | 'sqlite';
export type DbCardinality = '1:1' | '1:N' | 'N:1';
export type DbFkAction = 'NO ACTION' | 'CASCADE' | 'SET NULL' | 'RESTRICT';

export interface DbColumn {
  id: string;
  name: string;
  type: string;
  length?: string;
  nullable: boolean;
  primaryKey: boolean;
  unique: boolean;
  autoIncrement: boolean;
  defaultValue?: string;
  comment?: string;
}

export interface DbIndex {
  id: string;
  name: string;
  columns: string[];
  unique: boolean;
}

export interface DbTable {
  id: string;
  name: string;
  schema?: string;
  x: number;
  y: number;
  color: string;
  comment?: string;
  columns: DbColumn[];
  indexes: DbIndex[];
}

export interface DbRelation {
  id: string;
  name?: string;
  fromTableId: string;
  fromColumnId: string;
  toTableId: string;
  toColumnId: string;
  /** Optional composite FK column IDs (defaults to [fromColumnId] / [toColumnId] when omitted). */
  fromColumnIds?: string[];
  toColumnIds?: string[];
  cardinality: DbCardinality;
  onDelete: DbFkAction;
  onUpdate: DbFkAction;
}

export interface DbSchemaModel {
  tables: DbTable[];
  relations: DbRelation[];
}

export interface DbDdlOptions {
  ifNotExists?: boolean;
  includeForeignKeys?: boolean;
  includeIndexes?: boolean;
  includeComments?: boolean;
}

export interface SchemaDiagnostic {
  id: string;
  severity: 'error' | 'warning';
  code:
    | 'set-null-not-null'
    | 'multiple-cascade-paths'
    | 'circular-fk'
    | 'fk-type-mismatch'
    | 'fk-non-unique-target'
    | 'fk-arity-mismatch'
    | 'missing-pk'
    | 'duplicate-table'
    | 'duplicate-column'
    | 'identifier-too-long';
  message: string;
  tableId?: string;
  relationId?: string;
  columnId?: string;
  fixKind?: 'make-nullable' | 'add-pk' | 'make-unique' | 'set-no-action';
}

export interface RelationGeometry {
  path: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  midX: number;
  midY: number;
  startSide: 'left' | 'right';
  endSide: 'left' | 'right';
}

export const DB_TABLE_WIDTH = 264;
export const DB_TABLE_HEADER_HEIGHT = 38;
export const DB_TABLE_ROW_HEIGHT = 28;

export const COMMON_SQL_TYPES = [
  'INT',
  'BIGINT',
  'SMALLINT',
  'UUID',
  'VARCHAR',
  'NVARCHAR',
  'TEXT',
  'DECIMAL',
  'FLOAT',
  'BOOLEAN',
  'DATE',
  'DATETIME',
  'TIMESTAMPTZ',
  'JSONB',
  'BYTEA',
] as const;

export const TABLE_ACCENT_COLORS = [
  '#3b82f6',
  '#8b5cf6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
] as const;

export const DIALECT_IDENTIFIER_LIMITS: Record<DbSqlDialect, number> = {
  postgres: 63,
  mysql: 64,
  tsql: 128,
  sqlite: 1024,
};

let idCounter = 1;

/** Generates a short unique ID for designer entities. */
export function nextDesignerId(prefix = 'id'): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

/** Strips newlines and block-comment closers so comments cannot inject executable SQL. */
export function sanitizeSqlComment(comment: string): string {
  return comment
    .replace(/[\r\n]+/g, ' ')
    .replace(/\/\*/g, '/ *')
    .replace(/\*\//g, '* /')
    .trim();
}

/** Escapes single quotes inside a SQL string literal body. */
export function escapeSqlStringLiteral(raw: string): string {
  return raw.replace(/'/g, "''");
}

/** Returns normalized source and target column ID lists for single or composite foreign keys. */
export function getRelationColumnPairs(rel: DbRelation): { fromIds: string[]; toIds: string[] } {
  const fromIds = rel.fromColumnIds && rel.fromColumnIds.length > 0 ? rel.fromColumnIds : [rel.fromColumnId];
  const toIds = rel.toColumnIds && rel.toColumnIds.length > 0 ? rel.toColumnIds : [rel.toColumnId];
  return {
    fromIds: fromIds.filter(Boolean),
    toIds: toIds.filter(Boolean),
  };
}

/** Creates a realistic multi-table e-commerce sample database schema for the visual ERD designer. */
export function createSampleDbSchema(): DbSchemaModel {
  const customersId = 'tbl_customers';
  const ordersId = 'tbl_orders';
  const productsId = 'tbl_products';
  const orderItemsId = 'tbl_order_items';

  return {
    tables: [
      {
        id: customersId,
        name: 'customers',
        x: 40,
        y: 50,
        color: '#3b82f6',
        comment: 'Registered customer accounts',
        columns: [
          { id: 'col_c_id', name: 'id', type: 'BIGINT', nullable: false, primaryKey: true, unique: false, autoIncrement: true },
          { id: 'col_c_email', name: 'email', type: 'VARCHAR', length: '150', nullable: false, primaryKey: false, unique: true, autoIncrement: false },
          { id: 'col_c_name', name: 'full_name', type: 'NVARCHAR', length: '120', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          { id: 'col_c_tier', name: 'tier', type: 'VARCHAR', length: '24', nullable: false, primaryKey: false, unique: false, autoIncrement: false, defaultValue: "'standard'" },
          { id: 'col_c_created', name: 'created_at', type: 'TIMESTAMPTZ', nullable: false, primaryKey: false, unique: false, autoIncrement: false, defaultValue: 'CURRENT_TIMESTAMP' },
        ],
        indexes: [],
      },
      {
        id: ordersId,
        name: 'orders',
        x: 380,
        y: 40,
        color: '#8b5cf6',
        comment: 'Customer purchase orders',
        columns: [
          { id: 'col_o_id', name: 'id', type: 'BIGINT', nullable: false, primaryKey: true, unique: false, autoIncrement: true },
          { id: 'col_o_cust', name: 'customer_id', type: 'BIGINT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          { id: 'col_o_num', name: 'order_number', type: 'VARCHAR', length: '40', nullable: false, primaryKey: false, unique: true, autoIncrement: false },
          { id: 'col_o_status', name: 'status', type: 'VARCHAR', length: '24', nullable: false, primaryKey: false, unique: false, autoIncrement: false, defaultValue: "'pending'" },
          { id: 'col_o_total', name: 'total_amount', type: 'DECIMAL', length: '12,2', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          { id: 'col_o_created', name: 'created_at', type: 'TIMESTAMPTZ', nullable: false, primaryKey: false, unique: false, autoIncrement: false, defaultValue: 'CURRENT_TIMESTAMP' },
        ],
        indexes: [
          { id: 'idx_orders_cust', name: 'ix_orders_customer_id', columns: ['customer_id'], unique: false },
        ],
      },
      {
        id: productsId,
        name: 'products',
        x: 40,
        y: 300,
        color: '#10b981',
        comment: 'Sellable catalog items',
        columns: [
          { id: 'col_p_id', name: 'id', type: 'BIGINT', nullable: false, primaryKey: true, unique: false, autoIncrement: true },
          { id: 'col_p_sku', name: 'sku', type: 'VARCHAR', length: '40', nullable: false, primaryKey: false, unique: true, autoIncrement: false },
          { id: 'col_p_title', name: 'title', type: 'NVARCHAR', length: '160', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          { id: 'col_p_price', name: 'unit_price', type: 'DECIMAL', length: '10,2', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          { id: 'col_p_stock', name: 'in_stock', type: 'BOOLEAN', nullable: false, primaryKey: false, unique: false, autoIncrement: false, defaultValue: '1' },
        ],
        indexes: [],
      },
      {
        id: orderItemsId,
        name: 'order_items',
        x: 720,
        y: 160,
        color: '#f59e0b',
        comment: 'Line items joining orders and products',
        columns: [
          { id: 'col_oi_id', name: 'id', type: 'BIGINT', nullable: false, primaryKey: true, unique: false, autoIncrement: true },
          { id: 'col_oi_order', name: 'order_id', type: 'BIGINT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          { id: 'col_oi_product', name: 'product_id', type: 'BIGINT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          { id: 'col_oi_qty', name: 'quantity', type: 'INT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          { id: 'col_oi_price', name: 'unit_price', type: 'DECIMAL', length: '10,2', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
        ],
        indexes: [
          { id: 'idx_oi_order_prod', name: 'ux_order_items_order_product', columns: ['order_id', 'product_id'], unique: true },
        ],
      },
    ],
    relations: [
      {
        id: 'rel_orders_customer',
        name: 'fk_orders_customer',
        fromTableId: ordersId,
        fromColumnId: 'col_o_cust',
        toTableId: customersId,
        toColumnId: 'col_c_id',
        cardinality: 'N:1',
        onDelete: 'CASCADE',
        onUpdate: 'NO ACTION',
      },
      {
        id: 'rel_items_order',
        name: 'fk_order_items_order',
        fromTableId: orderItemsId,
        fromColumnId: 'col_oi_order',
        toTableId: ordersId,
        toColumnId: 'col_o_id',
        cardinality: 'N:1',
        onDelete: 'CASCADE',
        onUpdate: 'NO ACTION',
      },
      {
        id: 'rel_items_product',
        name: 'fk_order_items_product',
        fromTableId: orderItemsId,
        fromColumnId: 'col_oi_product',
        toTableId: productsId,
        toColumnId: 'col_p_id',
        cardinality: 'N:1',
        onDelete: 'RESTRICT',
        onUpdate: 'NO ACTION',
      },
    ],
  };
}

function cleanSqlIdent(raw: string): string {
  const parts = splitQualifiedSqlIdent(raw);
  return parts[parts.length - 1] ?? '';
}

function splitQualifiedSqlIdent(raw: string): string[] {
  const tokens: string[] = [];
  let cur = '';
  let inBracket = false;
  let quoteChar = '';
  const trimmed = raw.trim();

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (inBracket) {
      if (ch === ']' && trimmed[i + 1] === ']') {
        cur += ']';
        i++;
      } else if (ch === ']') {
        inBracket = false;
      } else {
        cur += ch;
      }
      continue;
    }
    if (quoteChar) {
      if (ch === quoteChar && trimmed[i + 1] === quoteChar) {
        cur += ch;
        i++;
      } else if (ch === quoteChar) {
        quoteChar = '';
      } else {
        cur += ch;
      }
      continue;
    }
    if (ch === '[') {
      inBracket = true;
    } else if (ch === '"' || ch === '`') {
      quoteChar = ch;
    } else if (ch === '.') {
      if (cur.trim()) tokens.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) tokens.push(cur.trim());
  return tokens;
}

function formatQualifiedTable(table: DbTable, dialect: DbSqlDialect): string {
  const name = quoteSqlIdent(table.name || 'table_name', dialect);
  if (table.schema?.trim() && dialect !== 'sqlite') {
    return `${quoteSqlIdent(table.schema.trim(), dialect)}.${name}`;
  }
  return name;
}

/** Maps a designer column definition to dialect-specific SQL type + identity syntax. */
export function mapColumnTypeForDialect(col: DbColumn, dialect: DbSqlDialect): string {
  const rawBase = (col.type || 'VARCHAR').trim().toUpperCase();
  const base = rawBase.replace(/\(.*\)/, '').trim();
  const len = col.length?.trim();

  if (col.autoIncrement) {
    if (dialect === 'postgres') {
      return base === 'BIGINT' || base === 'BIGSERIAL' ? 'BIGSERIAL' : 'SERIAL';
    }
    if (dialect === 'tsql') {
      const intType = base === 'BIGINT' ? 'BIGINT' : base === 'SMALLINT' ? 'SMALLINT' : 'INT';
      return `${intType} IDENTITY(1,1)`;
    }
    if (dialect === 'mysql') {
      const intType = base === 'BIGINT' ? 'BIGINT' : base === 'SMALLINT' ? 'SMALLINT' : 'INT';
      return `${intType} AUTO_INCREMENT`;
    }
    if (dialect === 'sqlite') {
      return 'INTEGER';
    }
  }

  switch (base) {
    case 'UUID':
    case 'UNIQUEIDENTIFIER':
      if (dialect === 'tsql') return 'UNIQUEIDENTIFIER';
      if (dialect === 'postgres') return 'UUID';
      if (dialect === 'mysql') return 'CHAR(36)';
      return 'TEXT';
    case 'BOOLEAN':
    case 'BOOL':
    case 'BIT':
      if (dialect === 'tsql') return 'BIT';
      if (dialect === 'postgres') return 'BOOLEAN';
      if (dialect === 'mysql') return 'TINYINT(1)';
      return 'INTEGER';
    case 'NVARCHAR':
      if (dialect === 'tsql') return `NVARCHAR(${len || '255'})`;
      if (dialect === 'sqlite') return 'TEXT';
      return `VARCHAR(${len && len.toUpperCase() !== 'MAX' ? len : '255'})`;
    case 'VARCHAR':
      if (dialect === 'sqlite') return 'TEXT';
      return `VARCHAR(${len || '255'})`;
    case 'TEXT':
    case 'NTEXT':
      if (dialect === 'tsql') return 'NVARCHAR(MAX)';
      return 'TEXT';
    case 'DECIMAL':
    case 'NUMERIC':
      if (dialect === 'sqlite') return 'REAL';
      return `${base === 'NUMERIC' && dialect === 'postgres' ? 'NUMERIC' : 'DECIMAL'}(${len || '18, 2'})`;
    case 'FLOAT':
    case 'DOUBLE':
      if (dialect === 'postgres') return 'DOUBLE PRECISION';
      if (dialect === 'sqlite') return 'REAL';
      return base;
    case 'TIMESTAMPTZ':
    case 'DATETIMEOFFSET':
      if (dialect === 'tsql') return 'DATETIMEOFFSET';
      if (dialect === 'postgres') return 'TIMESTAMPTZ';
      if (dialect === 'mysql') return 'DATETIME';
      return 'TEXT';
    case 'DATETIME':
    case 'DATETIME2':
      if (dialect === 'tsql') return 'DATETIME2';
      if (dialect === 'postgres') return 'TIMESTAMP';
      if (dialect === 'mysql') return 'DATETIME';
      return 'TEXT';
    case 'TIMESTAMP':
      if (dialect === 'tsql') return 'DATETIME2';
      if (dialect === 'sqlite') return 'TEXT';
      return 'TIMESTAMP';
    case 'JSON':
    case 'JSONB':
      if (dialect === 'tsql') return 'NVARCHAR(MAX)';
      if (dialect === 'postgres') return 'JSONB';
      if (dialect === 'mysql') return 'JSON';
      return 'TEXT';
    case 'BYTEA':
    case 'VARBINARY':
    case 'BLOB':
      if (dialect === 'tsql') return `VARBINARY(${len || 'MAX'})`;
      if (dialect === 'postgres') return 'BYTEA';
      return 'BLOB';
    case 'SERIAL':
      return dialect === 'postgres' ? 'SERIAL' : mapColumnTypeForDialect({ ...col, type: 'INT', autoIncrement: true }, dialect);
    case 'BIGSERIAL':
      return dialect === 'postgres' ? 'BIGSERIAL' : mapColumnTypeForDialect({ ...col, type: 'BIGINT', autoIncrement: true }, dialect);
    default:
      return len ? `${base}(${len})` : base;
  }
}

function formatDefaultLiteral(rawDefault: string, col: DbColumn, dialect: DbSqlDialect): string {
  const val = rawDefault.trim().replace(/[\r\n]+/g, ' ');
  const upper = val.toUpperCase();
  if (upper === 'CURRENT_TIMESTAMP' || upper === 'NOW()' || upper === 'GETDATE()' || upper === 'GETUTCDATE()') {
    if (dialect === 'tsql') return 'SYSUTCDATETIME()';
    return 'CURRENT_TIMESTAMP';
  }
  if (upper === 'NEWID()' || upper === 'GEN_RANDOM_UUID()' || upper === 'UUID()') {
    if (dialect === 'tsql') return 'NEWID()';
    if (dialect === 'postgres') return 'gen_random_uuid()';
    if (dialect === 'mysql') return '(UUID())';
    return "''";
  }
  if ((col.type.toUpperCase() === 'BOOLEAN' || col.type.toUpperCase() === 'BIT') && (upper === 'TRUE' || upper === 'FALSE' || val === '1' || val === '0')) {
    const isTrue = upper === 'TRUE' || val === '1';
    return dialect === 'tsql' || dialect === 'sqlite' ? (isTrue ? '1' : '0') : (isTrue ? 'TRUE' : 'FALSE');
  }
  if (val.startsWith("'") && val.endsWith("'") && val.length >= 2) {
    const inner = val.slice(1, -1).replace(/''/g, "'");
    return `'${escapeSqlStringLiteral(inner)}'`;
  }
  const tUpper = col.type.toUpperCase();
  const isTextLike = tUpper.includes('CHAR') || tUpper === 'TEXT' || tUpper === 'NTEXT' || tUpper === 'UUID';
  if (isTextLike && !/^\(.*\)$/.test(val) && !/^-?\d+(\.\d+)?$/.test(val)) {
    return `'${escapeSqlStringLiteral(val)}'`;
  }
  return val;
}

/** Orders tables topologically so referenced parent tables appear before dependent child tables; handles cycles gracefully. */
export function sortTablesTopologically(model: DbSchemaModel): DbTable[] {
  const byId = new Map(model.tables.map(t => [t.id, t]));
  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const t of model.tables) {
    inDegree.set(t.id, 0);
    dependents.set(t.id, []);
  }

  for (const rel of model.relations) {
    if (rel.fromTableId === rel.toTableId) continue;
    if (!byId.has(rel.fromTableId) || !byId.has(rel.toTableId)) continue;
    dependents.get(rel.toTableId)!.push(rel.fromTableId);
    inDegree.set(rel.fromTableId, (inDegree.get(rel.fromTableId) ?? 0) + 1);
  }

  const queue = model.tables.filter(t => (inDegree.get(t.id) ?? 0) === 0).map(t => t.id);
  const visited = new Set<string>();
  const ordered: DbTable[] = [];

  while (queue.length > 0) {
    const curId = queue.shift()!;
    if (visited.has(curId)) continue;
    visited.add(curId);
    const tbl = byId.get(curId);
    if (tbl) ordered.push(tbl);
    for (const depId of dependents.get(curId) ?? []) {
      const nextDeg = (inDegree.get(depId) ?? 1) - 1;
      inDegree.set(depId, nextDeg);
      if (nextDeg <= 0) queue.push(depId);
    }
  }

  for (const t of model.tables) {
    if (!visited.has(t.id)) ordered.push(t);
  }
  return ordered;
}

function buildFkClause(
  rel: DbRelation,
  fromTable: DbTable,
  toTable: DbTable,
  dialect: DbSqlDialect
): string | null {
  const { fromIds, toIds } = getRelationColumnPairs(rel);
  if (!fromIds.length || fromIds.length !== toIds.length) return null;

  const fromCols = fromIds.map(id => fromTable.columns.find(c => c.id === id)).filter((c): c is DbColumn => Boolean(c));
  const toCols = toIds.map(id => toTable.columns.find(c => c.id === id)).filter((c): c is DbColumn => Boolean(c));
  if (fromCols.length !== fromIds.length || toCols.length !== toIds.length) return null;

  const fkName = quoteSqlIdent(rel.name?.trim() || `fk_${fromTable.name}_${fromCols.map(c => c.name).join('_')}`, dialect);
  const fromList = fromCols.map(c => quoteSqlIdent(c.name, dialect)).join(', ');
  const toList = toCols.map(c => quoteSqlIdent(c.name, dialect)).join(', ');

  let fkClause = `CONSTRAINT ${fkName} FOREIGN KEY (${fromList}) REFERENCES ${formatQualifiedTable(toTable, dialect)} (${toList})`;
  if (rel.onDelete && rel.onDelete !== 'NO ACTION') fkClause += ` ON DELETE ${rel.onDelete}`;
  if (rel.onUpdate && rel.onUpdate !== 'NO ACTION') {
    if (dialect !== 'tsql' || rel.onUpdate !== 'RESTRICT') {
      fkClause += ` ON UPDATE ${rel.onUpdate}`;
    }
  }
  return fkClause;
}

function hasUniqueCoverage(table: DbTable, colIds: string[]): boolean {
  const cols = colIds.map(id => table.columns.find(c => c.id === id)).filter((c): c is DbColumn => Boolean(c));
  if (cols.length !== colIds.length || cols.length === 0) return false;
  if (cols.length === 1 && cols[0].unique) return true;
  const pkCols = table.columns.filter(c => c.primaryKey);
  if (pkCols.length === cols.length && pkCols.every(p => cols.some(c => c.id === p.id))) return true;
  const colNames = cols.map(c => c.name.toLowerCase());
  return table.indexes.some(
    ix => ix.unique && ix.columns.length === colNames.length && ix.columns.every((name, idx) => name.toLowerCase() === colNames[idx])
  );
}

/** Generates multi-table SQL DDL (CREATE TABLE, PK, FK, 1:1 UNIQUE, INDEX, deferred cyclic ALTER TABLEs) for the selected dialect. */
export function generateDbSchemaDdl(
  model: DbSchemaModel,
  dialect: DbSqlDialect = 'tsql',
  options: DbDdlOptions = {}
): string {
  if (!model.tables.length) return '-- Add tables to generate SQL DDL';

  const ifNotExists = options.ifNotExists ?? false;
  const includeFks = options.includeForeignKeys ?? true;
  const includeIndexes = options.includeIndexes ?? true;
  const includeComments = options.includeComments ?? true;

  const tablesById = new Map(model.tables.map(t => [t.id, t]));
  const orderedTables = sortTablesTopologically(model);
  const tableOrderIndex = new Map(orderedTables.map((t, idx) => [t.id, idx]));

  const statements: string[] = [];
  if (dialect === 'sqlite' && includeFks) {
    statements.push('PRAGMA foreign_keys = ON;');
  }

  const deferredAlterFks: string[] = [];

  for (const table of orderedTables) {
    const lines: string[] = [];
    const pkCols = table.columns.filter(c => c.primaryKey);
    const useSqliteInlinePk = dialect === 'sqlite' && pkCols.length === 1 && pkCols[0].autoIncrement;

    for (const col of table.columns) {
      const parts: string[] = [quoteSqlIdent(col.name || 'col', dialect), mapColumnTypeForDialect(col, dialect)];
      if (useSqliteInlinePk && col.primaryKey) {
        parts.push('PRIMARY KEY AUTOINCREMENT');
      } else {
        parts.push(col.nullable && !col.primaryKey ? 'NULL' : 'NOT NULL');
        if (col.unique && !col.primaryKey) parts.push('UNIQUE');
      }
      if (col.defaultValue?.trim()) {
        parts.push(`DEFAULT ${formatDefaultLiteral(col.defaultValue, col, dialect)}`);
      }
      let line = `  ${parts.join(' ')}`;
      if (includeComments && col.comment?.trim() && dialect !== 'mysql') {
        const cleanComment = sanitizeSqlComment(col.comment);
        if (cleanComment) line += ` -- ${cleanComment}`;
      }
      lines.push(line);
    }

    if (pkCols.length > 0 && !useSqliteInlinePk) {
      const pkName = quoteSqlIdent(`pk_${table.name}`, dialect);
      const pkColList = pkCols.map(c => quoteSqlIdent(c.name, dialect)).join(', ');
      lines.push(`  CONSTRAINT ${pkName} PRIMARY KEY (${pkColList})`);
    }

    if (includeFks) {
      const rels = model.relations.filter(r => r.fromTableId === table.id);
      for (const rel of rels) {
        const toTable = tablesById.get(rel.toTableId);
        if (!toTable) continue;
        const { fromIds } = getRelationColumnPairs(rel);
        const fromCols = fromIds.map(id => table.columns.find(c => c.id === id)).filter((c): c is DbColumn => Boolean(c));

        // 1:1 cardinality requires a UNIQUE constraint on the FK column(s) unless already PK or UNIQUE
        if (rel.cardinality === '1:1' && fromCols.length > 0 && !hasUniqueCoverage(table, fromIds)) {
          const uqName = quoteSqlIdent(`uq_${table.name}_${fromCols.map(c => c.name).join('_')}`, dialect);
          const uqList = fromCols.map(c => quoteSqlIdent(c.name, dialect)).join(', ');
          lines.push(`  CONSTRAINT ${uqName} UNIQUE (${uqList})`);
        }

        const fkClause = buildFkClause(rel, table, toTable, dialect);
        if (!fkClause) continue;

        const fromIdx = tableOrderIndex.get(table.id) ?? 0;
        const toIdx = tableOrderIndex.get(toTable.id) ?? 0;
        const isSelfRef = table.id === toTable.id;
        const isForwardOrCycle = toIdx >= fromIdx; // includes self-ref and back-edges in cycles

        // Defer cycles & self-references to ALTER TABLE after all CREATE TABLEs (except SQLite which lacks ALTER TABLE ADD CONSTRAINT)
        if ((isSelfRef || isForwardOrCycle) && dialect !== 'sqlite') {
          deferredAlterFks.push(`ALTER TABLE ${formatQualifiedTable(table, dialect)} ADD ${fkClause};`);
        } else {
          lines.push(`  ${fkClause}`);
        }
      }
    }

    const qTable = formatQualifiedTable(table, dialect);
    let header = '';
    if (includeComments && table.comment?.trim()) {
      const cleanComment = sanitizeSqlComment(table.comment);
      if (cleanComment) header += `-- ${sanitizeSqlComment(table.name)}: ${cleanComment}\n`;
    }
    if (ifNotExists) {
      if (dialect === 'tsql') {
        const fullLiteral = table.schema?.trim()
          ? `${escapeSqlStringLiteral(table.schema.trim())}.${escapeSqlStringLiteral(table.name)}`
          : escapeSqlStringLiteral(table.name);
        header += `IF OBJECT_ID(N'${fullLiteral}', N'U') IS NULL\n`;
        header += `CREATE TABLE ${qTable} (\n`;
      } else {
        header += `CREATE TABLE IF NOT EXISTS ${qTable} (\n`;
      }
    } else {
      header += `CREATE TABLE ${qTable} (\n`;
    }

    const tableBody = lines.map((l, idx) => {
      const commentIdx = l.indexOf(' -- ');
      const isLast = idx === lines.length - 1;
      if (isLast) return l;
      if (commentIdx !== -1) {
        return `${l.slice(0, commentIdx)},${l.slice(commentIdx)}`;
      }
      return `${l},`;
    }).join('\n');

    statements.push(`${header}${tableBody}\n);`);

    if (includeIndexes && table.indexes.length > 0) {
      for (const idx of table.indexes) {
        if (!idx.columns.length) continue;
        const uniqueKw = idx.unique ? 'UNIQUE ' : '';
        const idxName = quoteSqlIdent(idx.name || `ix_${table.name}_${idx.columns.join('_')}`, dialect);
        const colList = idx.columns.map(c => quoteSqlIdent(c, dialect)).join(', ');
        statements.push(`CREATE ${uniqueKw}INDEX ${idxName} ON ${qTable} (${colList});`);
      }
    }
  }

  if (deferredAlterFks.length > 0) {
    statements.push(deferredAlterFks.join('\n'));
  }

  return statements.join('\n\n');
}

/** Normalizes SQL types across dialects for FK compatibility checks. */
function normalizeComparableBaseType(rawType: string): string {
  const base = rawType.trim().toUpperCase().replace(/\(.*\)/, '').trim();
  switch (base) {
    case 'INTEGER':
    case 'SERIAL':
    case 'INT4':
      return 'INT';
    case 'BIGSERIAL':
    case 'INT8':
      return 'BIGINT';
    case 'INT2':
      return 'SMALLINT';
    case 'UNIQUEIDENTIFIER':
      return 'UUID';
    case 'BIT':
    case 'BOOL':
      return 'BOOLEAN';
    case 'NUMERIC':
      return 'DECIMAL';
    case 'NVARCHAR':
    case 'VARCHAR2':
    case 'NVARCHAR2':
      return 'VARCHAR';
    case 'DATETIMEOFFSET':
      return 'TIMESTAMPTZ';
    case 'DATETIME2':
      return 'DATETIME';
    default:
      return base;
  }
}

/** Validates a DbSchemaModel for DDL correctness, cascade paths, circular FKs, PKs, duplicates, and identifier lengths. */
export function validateDbSchema(model: DbSchemaModel, dialect: DbSqlDialect): SchemaDiagnostic[] {
  const diagnostics: SchemaDiagnostic[] = [];
  const tablesById = new Map(model.tables.map(t => [t.id, t]));
  const limit = DIALECT_IDENTIFIER_LIMITS[dialect];

  // 1. Duplicate table names (case-insensitive within same schema) & missing PKs & duplicate columns & identifier lengths
  const seenTables = new Map<string, string>();
  for (const table of model.tables) {
    const schemaPrefix = (table.schema || '').trim().toLowerCase();
    const tblKey = `${schemaPrefix}.${table.name.trim().toLowerCase()}`;
    if (seenTables.has(tblKey)) {
      diagnostics.push({
        id: `dup_tbl_${table.id}`,
        severity: 'error',
        code: 'duplicate-table',
        message: `Duplicate table name "${table.name}"${table.schema ? ` in schema "${table.schema}"` : ''}.`,
        tableId: table.id,
      });
    } else {
      seenTables.set(tblKey, table.id);
    }

    if (table.name.length > limit) {
      diagnostics.push({
        id: `len_tbl_${table.id}`,
        severity: 'warning',
        code: 'identifier-too-long',
        message: `Table "${table.name}" exceeds ${dialect.toUpperCase()} identifier limit (${table.name.length}/${limit}).`,
        tableId: table.id,
      });
    }

    if (!table.columns.some(c => c.primaryKey)) {
      diagnostics.push({
        id: `no_pk_${table.id}`,
        severity: 'warning',
        code: 'missing-pk',
        message: `Table "${table.name}" has no Primary Key column.`,
        tableId: table.id,
        fixKind: 'add-pk',
      });
    }

    const seenCols = new Set<string>();
    for (const col of table.columns) {
      const colLower = col.name.trim().toLowerCase();
      if (seenCols.has(colLower)) {
        diagnostics.push({
          id: `dup_col_${col.id}`,
          severity: 'error',
          code: 'duplicate-column',
          message: `Duplicate column "${col.name}" in table "${table.name}".`,
          tableId: table.id,
          columnId: col.id,
        });
      } else {
        seenCols.add(colLower);
      }

      if (col.name.length > limit) {
        diagnostics.push({
          id: `len_col_${col.id}`,
          severity: 'warning',
          code: 'identifier-too-long',
          message: `Column "${table.name}.${col.name}" exceeds ${dialect.toUpperCase()} limit (${col.name.length}/${limit}).`,
          tableId: table.id,
          columnId: col.id,
        });
      }
    }

    for (const ix of table.indexes) {
      if (ix.name.length > limit) {
        diagnostics.push({
          id: `len_idx_${ix.id}`,
          severity: 'warning',
          code: 'identifier-too-long',
          message: `Index "${ix.name}" exceeds ${dialect.toUpperCase()} limit (${ix.name.length}/${limit}).`,
          tableId: table.id,
        });
      }
    }
  }

  // 2. Foreign key checks: arity, SET NULL on NOT NULL, type mismatch, non-unique target, identifier length
  for (const rel of model.relations) {
    const fromTable = tablesById.get(rel.fromTableId);
    const toTable = tablesById.get(rel.toTableId);
    if (!fromTable || !toTable) continue;

    const { fromIds, toIds } = getRelationColumnPairs(rel);
    if (fromIds.length !== toIds.length || fromIds.length === 0) {
      diagnostics.push({
        id: `arity_${rel.id}`,
        severity: 'error',
        code: 'fk-arity-mismatch',
        message: `FK "${rel.name || fromTable.name}" has mismatched source/target column counts.`,
        relationId: rel.id,
        tableId: fromTable.id,
      });
      continue;
    }

    const fromCols = fromIds.map(id => fromTable.columns.find(c => c.id === id));
    const toCols = toIds.map(id => toTable.columns.find(c => c.id === id));
    if (fromCols.some(c => !c) || toCols.some(c => !c)) continue;

    const resolvedFrom = fromCols as DbColumn[];
    const resolvedTo = toCols as DbColumn[];

    const fkConstraintName = rel.name?.trim() || `fk_${fromTable.name}_${resolvedFrom.map(c => c.name).join('_')}`;
    if (fkConstraintName.length > limit) {
      diagnostics.push({
        id: `len_fk_${rel.id}`,
        severity: 'warning',
        code: 'identifier-too-long',
        message: `FK constraint "${fkConstraintName}" exceeds ${dialect.toUpperCase()} limit (${fkConstraintName.length}/${limit}).`,
        relationId: rel.id,
        tableId: fromTable.id,
      });
    }

    // SET NULL requires nullable FK columns
    if (rel.onDelete === 'SET NULL' || rel.onUpdate === 'SET NULL') {
      for (const fCol of resolvedFrom) {
        if (!fCol.nullable || fCol.primaryKey) {
          diagnostics.push({
            id: `setnull_${rel.id}_${fCol.id}`,
            severity: 'error',
            code: 'set-null-not-null',
            message: `FK "${fromTable.name}.${fCol.name}" uses SET NULL, which is invalid on a NOT NULL${fCol.primaryKey ? ' / PK' : ''} column.`,
            tableId: fromTable.id,
            relationId: rel.id,
            columnId: fCol.id,
            fixKind: fCol.primaryKey ? 'set-no-action' : 'make-nullable',
          });
        }
      }
    }

    // Target column(s) must be PK or UNIQUE
    if (!hasUniqueCoverage(toTable, toIds)) {
      diagnostics.push({
        id: `nonuniq_${rel.id}`,
        severity: 'error',
        code: 'fk-non-unique-target',
        message: `Referenced column(s) "${toTable.name}(${resolvedTo.map(c => c.name).join(', ')})" must be a PRIMARY KEY or UNIQUE.`,
        tableId: toTable.id,
        relationId: rel.id,
        columnId: resolvedTo.length === 1 ? resolvedTo[0].id : undefined,
        fixKind: resolvedTo.length === 1 ? 'make-unique' : undefined,
      });
    }

    // Column type & length compatibility
    for (let i = 0; i < resolvedFrom.length; i++) {
      const fCol = resolvedFrom[i];
      const tCol = resolvedTo[i];
      const fBase = normalizeComparableBaseType(fCol.type);
      const tBase = normalizeComparableBaseType(tCol.type);
      if (fBase !== tBase) {
        diagnostics.push({
          id: `typemis_${rel.id}_${fCol.id}`,
          severity: 'error',
          code: 'fk-type-mismatch',
          message: `FK type mismatch: "${fromTable.name}.${fCol.name}" (${fCol.type}) references "${toTable.name}.${tCol.name}" (${tCol.type}).`,
          tableId: fromTable.id,
          relationId: rel.id,
          columnId: fCol.id,
        });
      } else if ((fCol.length || '') !== (tCol.length || '') && (fCol.length || tCol.length)) {
        diagnostics.push({
          id: `lenmis_${rel.id}_${fCol.id}`,
          severity: 'warning',
          code: 'fk-type-mismatch',
          message: `FK length mismatch: "${fromTable.name}.${fCol.name}" (${fCol.type}(${fCol.length || 'default'})) vs "${toTable.name}.${tCol.name}" (${tCol.type}(${tCol.length || 'default'})).`,
          tableId: fromTable.id,
          relationId: rel.id,
          columnId: fCol.id,
        });
      }
    }
  }

  // 3. Circular & self-referencing FK detection
  const adj = new Map<string, string[]>();
  for (const t of model.tables) adj.set(t.id, []);
  for (const rel of model.relations) {
    if (rel.fromTableId === rel.toTableId) {
      diagnostics.push({
        id: `self_fk_${rel.id}`,
        severity: 'warning',
        code: 'circular-fk',
        message: `Self-referencing FK on "${tablesById.get(rel.fromTableId)?.name}"${dialect === 'sqlite' ? ' (inline in SQLite)' : ' (emitted via ALTER TABLE after CREATE TABLE)'}.`,
        relationId: rel.id,
        tableId: rel.fromTableId,
      });
      continue;
    }
    adj.get(rel.fromTableId)?.push(rel.toTableId);
  }

  const ordered = sortTablesTopologically(model);
  const orderPos = new Map(ordered.map((t, i) => [t.id, i]));
  for (const rel of model.relations) {
    if (rel.fromTableId === rel.toTableId) continue;
    const fPos = orderPos.get(rel.fromTableId) ?? 0;
    const tPos = orderPos.get(rel.toTableId) ?? 0;
    if (tPos > fPos) {
      const fName = tablesById.get(rel.fromTableId)?.name ?? rel.fromTableId;
      const tName = tablesById.get(rel.toTableId)?.name ?? rel.toTableId;
      diagnostics.push({
        id: `cycle_fk_${rel.id}`,
        severity: dialect === 'sqlite' ? 'error' : 'warning',
        code: 'circular-fk',
        message: dialect === 'sqlite'
          ? `Circular FK between "${fName}" and "${tName}" cannot be deferred with ALTER TABLE in SQLite.`
          : `Circular FK "${fName} → ${tName}" deferred to ALTER TABLE ... ADD CONSTRAINT after table creation.`,
        relationId: rel.id,
        tableId: rel.fromTableId,
      });
    }
  }

  // 4. SQL Server Error 1785: Multiple cascade paths (on DELETE CASCADE or UPDATE CASCADE)
  if (dialect === 'tsql') {
    for (const actionKind of ['onDelete', 'onUpdate'] as const) {
      const cascadeEdges = new Map<string, Array<{ childId: string; relId: string }>>();
      for (const t of model.tables) cascadeEdges.set(t.id, []);
      for (const rel of model.relations) {
        if (rel[actionKind] === 'CASCADE') {
          cascadeEdges.get(rel.toTableId)?.push({ childId: rel.fromTableId, relId: rel.id });
        }
      }

      const reportedPairs = new Set<string>();
      for (const startTbl of model.tables) {
        const pathCount = new Map<string, number>();
        const stack: Array<{ nodeId: string; visited: Set<string> }> = [
          { nodeId: startTbl.id, visited: new Set([startTbl.id]) },
        ];
        while (stack.length > 0) {
          const cur = stack.pop()!;
          for (const edge of cascadeEdges.get(cur.nodeId) ?? []) {
            if (cur.visited.has(edge.childId)) {
              const pairKey = `${actionKind}:${edge.childId}`;
              if (!reportedPairs.has(pairKey)) {
                reportedPairs.add(pairKey);
                const targetName = tablesById.get(edge.childId)?.name ?? edge.childId;
                diagnostics.push({
                  id: `cascade_cycle_${actionKind}_${edge.childId}`,
                  severity: 'error',
                  code: 'multiple-cascade-paths',
                  message: `SQL Server Error 1785 risk: cyclic ${actionKind === 'onDelete' ? 'ON DELETE' : 'ON UPDATE'} CASCADE involving "${targetName}".`,
                  tableId: edge.childId,
                  relationId: edge.relId,
                  fixKind: 'set-no-action',
                });
              }
              continue;
            }
            const nextCount = (pathCount.get(edge.childId) ?? 0) + 1;
            pathCount.set(edge.childId, nextCount);
            if (nextCount === 2) {
              const pairKey = `${actionKind}:${startTbl.id}->${edge.childId}`;
              if (!reportedPairs.has(pairKey)) {
                reportedPairs.add(pairKey);
                const targetName = tablesById.get(edge.childId)?.name ?? edge.childId;
                diagnostics.push({
                  id: `cascade_multi_${actionKind}_${startTbl.id}_${edge.childId}`,
                  severity: 'error',
                  code: 'multiple-cascade-paths',
                  message: `SQL Server Error 1785: multiple ${actionKind === 'onDelete' ? 'ON DELETE' : 'ON UPDATE'} CASCADE paths from "${startTbl.name}" to "${targetName}".`,
                  tableId: edge.childId,
                  relationId: edge.relId,
                  fixKind: 'set-no-action',
                });
              }
            }
            const nextVisited = new Set(cur.visited);
            nextVisited.add(edge.childId);
            stack.push({ nodeId: edge.childId, visited: nextVisited });
          }
        }
      }
    }
  }

  return diagnostics;
}

/** Applies one-click quick fixes for supported validation diagnostics without mutating input. */
export function applyDiagnosticQuickFix(model: DbSchemaModel, diag: SchemaDiagnostic): DbSchemaModel {
  if (!diag.fixKind) return model;
  if (diag.fixKind === 'make-nullable' && diag.tableId && diag.columnId) {
    return {
      ...model,
      tables: model.tables.map(t =>
        t.id !== diag.tableId
          ? t
          : { ...t, columns: t.columns.map(c => (c.id === diag.columnId ? { ...c, nullable: true } : c)) }
      ),
    };
  }
  if (diag.fixKind === 'make-unique' && diag.tableId && diag.columnId) {
    return {
      ...model,
      tables: model.tables.map(t =>
        t.id !== diag.tableId
          ? t
          : { ...t, columns: t.columns.map(c => (c.id === diag.columnId ? { ...c, unique: true } : c)) }
      ),
    };
  }
  if (diag.fixKind === 'add-pk' && diag.tableId) {
    return {
      ...model,
      tables: model.tables.map(t => {
        if (t.id !== diag.tableId) return t;
        const idCol = t.columns.find(c => c.name.toLowerCase() === 'id');
        if (idCol) {
          return {
            ...t,
            columns: t.columns.map(c => (c.id === idCol.id ? { ...c, primaryKey: true, nullable: false } : c)),
          };
        }
        return {
          ...t,
          columns: [
            { id: nextDesignerId('col'), name: 'id', type: 'BIGINT', nullable: false, primaryKey: true, unique: false, autoIncrement: true },
            ...t.columns,
          ],
        };
      }),
    };
  }
  if (diag.fixKind === 'set-no-action' && diag.relationId) {
    return {
      ...model,
      relations: model.relations.map(r =>
        r.id === diag.relationId
          ? {
              ...r,
              onDelete: r.onDelete === 'CASCADE' || r.onDelete === 'SET NULL' ? 'NO ACTION' : r.onDelete,
              onUpdate: r.onUpdate === 'CASCADE' || r.onUpdate === 'SET NULL' ? 'NO ACTION' : r.onUpdate,
            }
          : r
      ),
    };
  }
  return model;
}

/** Generates a Mermaid erDiagram representation of the database schema. */
export function generateMermaidErDiagram(model: DbSchemaModel): string {
  if (!model.tables.length) return 'erDiagram';

  const tablesById = new Map(model.tables.map(t => [t.id, t]));
  const fkColsByTable = new Map<string, Set<string>>();
  for (const rel of model.relations) {
    if (!fkColsByTable.has(rel.fromTableId)) fkColsByTable.set(rel.fromTableId, new Set());
    const { fromIds } = getRelationColumnPairs(rel);
    for (const id of fromIds) fkColsByTable.get(rel.fromTableId)!.add(id);
  }

  const lines: string[] = ['erDiagram'];

  for (const table of model.tables) {
    const safeTable = table.name.replace(/[^A-Za-z0-9_]/g, '_') || 'table';
    lines.push(`  ${safeTable} {`);
    for (const col of table.columns) {
      const safeType = (col.type || 'varchar').toLowerCase().replace(/[^a-z0-9_]/g, '');
      const safeCol = col.name.replace(/[^A-Za-z0-9_]/g, '_') || 'col';
      const isFk = fkColsByTable.get(table.id)?.has(col.id) ?? false;
      const flags: string[] = [];
      if (col.primaryKey) flags.push('PK');
      if (isFk) flags.push('FK');
      if (col.unique && !col.primaryKey) flags.push('UK');
      const flagStr = flags.length ? ` ${flags.join(',')}` : '';
      lines.push(`    ${safeType} ${safeCol}${flagStr}`);
    }
    lines.push('  }');
  }

  for (const rel of model.relations) {
    const fromTable = tablesById.get(rel.fromTableId);
    const toTable = tablesById.get(rel.toTableId);
    const { fromIds } = getRelationColumnPairs(rel);
    const fromCols = fromIds.map(id => fromTable?.columns.find(c => c.id === id)?.name).filter(Boolean);
    if (!fromTable || !toTable || !fromCols.length) continue;

    const pName = toTable.name.replace(/[^A-Za-z0-9_]/g, '_');
    const cName = fromTable.name.replace(/[^A-Za-z0-9_]/g, '_');
    const connector = rel.cardinality === '1:1' ? '||--||' : '||--o{';
    lines.push(`  ${pName} ${connector} ${cName} : "${fromCols.join(', ')}"`);
  }

  return lines.join('\n');
}

function splitTopLevelCommas(body: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inQuote = false;
  let quoteChar = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inQuote) {
      cur += ch;
      if (ch === quoteChar && body[i - 1] !== '\\') {
        if (body[i + 1] === quoteChar) {
          cur += body[i + 1];
          i++;
        } else {
          inQuote = false;
        }
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      inQuote = true;
      quoteChar = ch;
      cur += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function normalizeParsedType(rawType: string): { type: string; length?: string } {
  const m = /^([A-Za-z_][A-Za-z0-9_ ]*?)\s*(?:\(([^)]+)\))?$/.exec(rawType.trim());
  if (!m) return { type: rawType.toUpperCase() };
  let base = m[1].trim().toUpperCase();
  const len = m[2]?.trim();

  if (base === 'UNIQUEIDENTIFIER') base = 'UUID';
  else if (base === 'BIT' || base === 'BOOL') base = 'BOOLEAN';
  else if (base === 'TINYINT' && len === '1') return { type: 'BOOLEAN' };
  else if (base === 'DATETIMEOFFSET') base = 'TIMESTAMPTZ';
  else if (base === 'DATETIME2') base = 'DATETIME';
  else if (base === 'NUMERIC') base = 'DECIMAL';
  else if (base === 'DOUBLE PRECISION') base = 'DOUBLE';
  else if (base === 'SERIAL') base = 'INT';
  else if (base === 'BIGSERIAL') base = 'BIGINT';
  else if (base === 'INTEGER') base = 'INT';

  return len ? { type: base, length: len } : { type: base };
}

/** Replaces comments with spaces while preserving line breaks so line-number errors remain exact. */
function stripCommentsPreservingLines(ddl: string): string {
  let out = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;

  while (i < ddl.length) {
    const ch = ddl[i];
    const next = ddl[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === "'" && next === "'") {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i++;
      continue;
    }
    if (inDouble) {
      out += ch;
      if (ch === '"') inDouble = false;
      i++;
      continue;
    }
    if (inBacktick) {
      out += ch;
      if (ch === '`') inBacktick = false;
      i++;
      continue;
    }

    if (ch === "'") { inSingle = true; out += ch; i++; continue; }
    if (ch === '"') { inDouble = true; out += ch; i++; continue; }
    if (ch === '`') { inBacktick = true; out += ch; i++; continue; }

    if (ch === '-' && next === '-') {
      while (i < ddl.length && ddl[i] !== '\n') {
        out += ddl[i] === '\r' ? '\r' : ' ';
        i++;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < ddl.length && !(ddl[i] === '*' && ddl[i + 1] === '/')) {
        out += ddl[i] === '\n' || ddl[i] === '\r' ? ddl[i] : ' ';
        i++;
      }
      if (i < ddl.length) {
        out += '  ';
        i += 2;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function lineNumberAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text[i] === '\n') line++;
  }
  return line;
}

/** Parses one or more SQL CREATE TABLE / INDEX / ALTER TABLE DDL statements into a DbSchemaModel with line-numbered errors. */
export function parseSqlDdlToSchema(ddl: string): DbSchemaModel {
  if (!ddl.trim()) {
    throw new Error('Line 1: Empty SQL DDL input.');
  }
  const cleanDdl = stripCommentsPreservingLines(ddl);

  const tables: DbTable[] = [];
  const pendingFks: Array<{
    fromTableName: string;
    fromColNames: string[];
    toTableName: string;
    toColNames: string[];
    name?: string;
    onDelete: DbFkAction;
    onUpdate: DbFkAction;
  }> = [];

  const identPattern = '(?:\\[[^\\]]+\\]|"[^"]+"|`[^`]+`|[A-Za-z_][A-Za-z0-9_$]*)';
  const qualIdentPattern = `${identPattern}(?:\\s*\\.\\s*${identPattern})*`;
  const createTableRe = new RegExp(`CREATE\\s+(?:TEMP(?:ORARY)?\\s+)?TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(${qualIdentPattern})\\s*\\(`, 'gi');
  let match: RegExpExecArray | null;
  let colorIdx = 0;

  while ((match = createTableRe.exec(cleanDdl)) !== null) {
    const startLine = lineNumberAt(cleanDdl, match.index);
    const rawParts = splitQualifiedSqlIdent(match[1]);
    const schemaName = rawParts.length > 1 ? rawParts[rawParts.length - 2] : undefined;
    const tableName = rawParts[rawParts.length - 1] || 'table';

    const openIdx = match.index + match[0].length - 1;
    let depth = 0;
    let closeIdx = -1;
    let inQuote = false;
    let quoteChar = '';

    for (let i = openIdx; i < cleanDdl.length; i++) {
      const ch = cleanDdl[i];
      if (inQuote) {
        if (ch === quoteChar && cleanDdl[i - 1] !== '\\') inQuote = false;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        inQuote = true;
        quoteChar = ch;
        continue;
      }
      if (ch === '(') depth++;
      else if (ch === ')') {
        depth--;
        if (depth === 0) {
          closeIdx = i;
          break;
        }
      }
    }
    if (closeIdx === -1) {
      throw new Error(`Line ${startLine}: Unclosed CREATE TABLE (${tableName}) parenthesis.`);
    }

    const body = cleanDdl.slice(openIdx + 1, closeIdx);
    const defs = splitTopLevelCommas(body);
    const columns: DbColumn[] = [];
    const indexes: DbIndex[] = [];
    const pkCols = new Set<string>();
    const uniqueCols = new Set<string>();

    for (const def of defs) {
      const pkMatch = /^(?:CONSTRAINT\s+(?:\[[^\]]+\]|"[^"]+"|`[^`]+`|[A-Za-z0-9_$]+)\s+)?PRIMARY\s+KEY(?:\s+(?:CLUSTERED|NONCLUSTERED))?\s*\(([^)]+)\)/i.exec(def);
      if (pkMatch) {
        for (const rawCol of pkMatch[1].split(',')) {
          const cleaned = cleanSqlIdent(rawCol.replace(/\b(?:ASC|DESC)\b/gi, '').trim()).toLowerCase();
          if (cleaned) pkCols.add(cleaned);
        }
        continue;
      }

      const fkMatch = new RegExp(
        `^(?:CONSTRAINT\\s+(${identPattern})\\s+)?FOREIGN\\s+KEY\\s*\\(([^)]+)\\)\\s*REFERENCES\\s+(${qualIdentPattern})\\s*(?:\\(([^)]+)\\))?(.*)$`,
        'i'
      ).exec(def);
      if (fkMatch) {
        const fkName = fkMatch[1] ? cleanSqlIdent(fkMatch[1]) : undefined;
        const fromColNames = fkMatch[2].split(',').map(c => cleanSqlIdent(c)).filter(Boolean);
        const toTableName = cleanSqlIdent(fkMatch[3]);
        const toColNames = fkMatch[4]
          ? fkMatch[4].split(',').map(c => cleanSqlIdent(c)).filter(Boolean)
          : ['id'];
        const fkTail = (fkMatch[5] ?? '').toUpperCase();
        const delM = /ON\s+DELETE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION)/.exec(fkTail);
        const updM = /ON\s+UPDATE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION)/.exec(fkTail);
        pendingFks.push({
          fromTableName: tableName,
          fromColNames,
          toTableName,
          toColNames,
          name: fkName,
          onDelete: (delM?.[1]?.replace(/\s+/g, ' ') as DbFkAction) || 'NO ACTION',
          onUpdate: (updM?.[1]?.replace(/\s+/g, ' ') as DbFkAction) || 'NO ACTION',
        });
        continue;
      }

      const ukMatch = new RegExp(
        `^(?:CONSTRAINT\\s+(${identPattern})\\s+)?UNIQUE(?:\\s+(?:KEY|INDEX|CLUSTERED|NONCLUSTERED))?(?:\\s+${identPattern})?\\s*\\(([^)]+)\\)`,
        'i'
      ).exec(def);
      if (ukMatch) {
        const uCols = ukMatch[2].split(',').map(c => cleanSqlIdent(c.replace(/\b(?:ASC|DESC)\b/gi, ''))).filter(Boolean);
        if (uCols.length === 1) {
          uniqueCols.add(uCols[0].toLowerCase());
        } else if (uCols.length > 1) {
          indexes.push({
            id: nextDesignerId('idx'),
            name: ukMatch[1] ? cleanSqlIdent(ukMatch[1]) : `ux_${tableName}_${uCols.join('_')}`,
            columns: uCols,
            unique: true,
          });
        }
        continue;
      }

      const keyIdxMatch = /^(?:INDEX|KEY)\s+(?:\[[^\]]+\]|"[^"]+"|`[^`]+`|[A-Za-z0-9_$]+)\s*\(([^)]+)\)/i.exec(def);
      if (keyIdxMatch) {
        const kCols = keyIdxMatch[1].split(',').map(c => cleanSqlIdent(c.replace(/\b(?:ASC|DESC)\b/gi, ''))).filter(Boolean);
        if (kCols.length > 0) {
          indexes.push({
            id: nextDesignerId('idx'),
            name: `ix_${tableName}_${kCols.join('_')}`,
            columns: kCols,
            unique: false,
          });
        }
        continue;
      }

      if (/^(?:CONSTRAINT|CHECK)\b/i.test(def)) continue;

      const colMatch = /^(\[[^\]]+\]|"[^"]+"|`[^`]+`|[A-Za-z_][A-Za-z0-9_$]*)\s+([A-Za-z_][A-Za-z0-9_]*(?:\s+PRECISION|\s+VARYING)?(?:\s*\([^)]*\))?)(.*)$/i.exec(def);
      if (!colMatch) {
        if (def.trim()) {
          throw new Error(`Line ${startLine}: Could not parse definition "${def.slice(0, 60)}" in table "${tableName}".`);
        }
        continue;
      }

      const colName = cleanSqlIdent(colMatch[1]);
      const rawType = colMatch[2].replace(/\s+VARYING/i, '').trim();
      const tail = colMatch[3] ?? '';
      const tailUpper = tail.toUpperCase();
      const normalized = normalizeParsedType(rawType);
      const isInlinePk = /\bPRIMARY\s+KEY\b/.test(tailUpper);
      const isNotNull = isInlinePk || /\bNOT\s+NULL\b/.test(tailUpper);
      const isUnique = /\bUNIQUE\b/.test(tailUpper);
      const isAi = /\b(?:IDENTITY(?:\s*\([^)]*\))?|AUTO_INCREMENT|AUTOINCREMENT|GENERATED\s+(?:ALWAYS|BY\s+DEFAULT)\s+AS\s+IDENTITY)\b/.test(tailUpper)
        || /^SERIAL$|^BIGSERIAL$/i.test(rawType.trim());

      const defMatch = /\bDEFAULT\s+((?:'(?:''|[^'])*'|\([^)]*\)|[^\s,]+))/i.exec(tail);
      let defaultValue = defMatch ? defMatch[1].trim() : undefined;
      if (defaultValue && defaultValue.startsWith('(') && defaultValue.endsWith(')') && !/\(/.test(defaultValue.slice(1, -1))) {
        defaultValue = defaultValue.slice(1, -1).trim();
      }

      const commentMatch = /\bCOMMENT\s+'((?:''|[^'])*)'/i.exec(tail);
      const comment = commentMatch ? commentMatch[1].replace(/''/g, "'") : undefined;

      const refMatch = new RegExp(`\\bREFERENCES\\s+(${qualIdentPattern})\\s*(?:\\(([^)]+)\\))?(.*)$`, 'i').exec(tail);
      if (refMatch) {
        const refTail = (refMatch[3] ?? '').toUpperCase();
        const delM = /ON\s+DELETE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION)/.exec(refTail);
        const updM = /ON\s+UPDATE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION)/.exec(refTail);
        pendingFks.push({
          fromTableName: tableName,
          fromColNames: [colName],
          toTableName: cleanSqlIdent(refMatch[1]),
          toColNames: refMatch[2] ? [cleanSqlIdent(refMatch[2])] : ['id'],
          onDelete: (delM?.[1]?.replace(/\s+/g, ' ') as DbFkAction) || 'NO ACTION',
          onUpdate: (updM?.[1]?.replace(/\s+/g, ' ') as DbFkAction) || 'NO ACTION',
        });
      }

      columns.push({
        id: nextDesignerId('col'),
        name: colName,
        type: normalized.type,
        length: normalized.length,
        nullable: !isNotNull,
        primaryKey: isInlinePk,
        unique: isUnique,
        autoIncrement: isAi,
        defaultValue,
        comment,
      });
    }

    for (const col of columns) {
      if (pkCols.has(col.name.toLowerCase())) {
        col.primaryKey = true;
        col.nullable = false;
      }
      if (uniqueCols.has(col.name.toLowerCase())) {
        col.unique = true;
      }
    }

    if (columns.length > 0) {
      tables.push({
        id: nextDesignerId('tbl'),
        name: tableName,
        schema: schemaName,
        x: 40,
        y: 40,
        color: TABLE_ACCENT_COLORS[colorIdx % TABLE_ACCENT_COLORS.length],
        columns,
        indexes,
      });
      colorIdx += 1;
    }

    createTableRe.lastIndex = closeIdx + 1;
  }

  if (!tables.length) {
    throw new Error('Line 1: No valid CREATE TABLE (...) definitions found.');
  }

  const alterFkRe = new RegExp(
    `ALTER\\s+TABLE\\s+(${qualIdentPattern})\\s+ADD\\s+(?:CONSTRAINT\\s+(${identPattern})\\s+)?FOREIGN\\s+KEY\\s*\\(([^)]+)\\)\\s*REFERENCES\\s+(${qualIdentPattern})\\s*(?:\\(([^)]+)\\))?([^;]*)`,
    'gi'
  );
  let altMatch: RegExpExecArray | null;
  while ((altMatch = alterFkRe.exec(cleanDdl)) !== null) {
    const tail = (altMatch[6] ?? '').toUpperCase();
    const delM = /ON\s+DELETE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION)/.exec(tail);
    const updM = /ON\s+UPDATE\s+(CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION)/.exec(tail);
    pendingFks.push({
      fromTableName: cleanSqlIdent(altMatch[1]),
      fromColNames: altMatch[3].split(',').map(c => cleanSqlIdent(c)).filter(Boolean),
      toTableName: cleanSqlIdent(altMatch[4]),
      toColNames: altMatch[5] ? altMatch[5].split(',').map(c => cleanSqlIdent(c)).filter(Boolean) : ['id'],
      name: altMatch[2] ? cleanSqlIdent(altMatch[2]) : undefined,
      onDelete: (delM?.[1]?.replace(/\s+/g, ' ') as DbFkAction) || 'NO ACTION',
      onUpdate: (updM?.[1]?.replace(/\s+/g, ' ') as DbFkAction) || 'NO ACTION',
    });
  }

  const idxRe = new RegExp(
    `CREATE\\s+(UNIQUE\\s+)?(?:CLUSTERED\\s+|NONCLUSTERED\\s+)?INDEX\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(${identPattern})\\s+ON\\s+(${qualIdentPattern})\\s*\\(([^)]+)\\)`,
    'gi'
  );
  let idxMatch: RegExpExecArray | null;
  while ((idxMatch = idxRe.exec(cleanDdl)) !== null) {
    const targetName = cleanSqlIdent(idxMatch[3]).toLowerCase();
    const table = tables.find(t => t.name.toLowerCase() === targetName);
    if (!table) continue;
    const cols = idxMatch[4].split(',').map(c => cleanSqlIdent(c.replace(/\b(?:ASC|DESC)\b/gi, ''))).filter(Boolean);
    if (cols.length > 0) {
      table.indexes.push({
        id: nextDesignerId('idx'),
        name: cleanSqlIdent(idxMatch[2]),
        columns: cols,
        unique: Boolean(idxMatch[1]),
      });
    }
  }

  const tableByLowerName = new Map(tables.map(t => [t.name.toLowerCase(), t]));
  const relations: DbRelation[] = [];
  for (const fk of pendingFks) {
    const fromTbl = tableByLowerName.get(fk.fromTableName.toLowerCase());
    const toTbl = tableByLowerName.get(fk.toTableName.toLowerCase());
    if (!fromTbl || !toTbl) continue;

    const fromCols = fk.fromColNames
      .map(n => fromTbl.columns.find(c => c.name.toLowerCase() === n.toLowerCase()))
      .filter((c): c is DbColumn => Boolean(c));
    const toCols = fk.toColNames
      .map(n => toTbl.columns.find(c => c.name.toLowerCase() === n.toLowerCase()))
      .filter((c): c is DbColumn => Boolean(c));

    if (!toCols.length && fk.toColNames.length === 1) {
      const pk = toTbl.columns.find(c => c.primaryKey);
      if (pk) toCols.push(pk);
    }

    if (!fromCols.length || fromCols.length !== toCols.length) continue;

    const fromIds = fromCols.map(c => c.id);
    const toIds = toCols.map(c => c.id);
    const isOneToOne = hasUniqueCoverage(fromTbl, fromIds);

    relations.push({
      id: nextDesignerId('rel'),
      name: fk.name || `fk_${fromTbl.name}_${fromCols.map(c => c.name).join('_')}`,
      fromTableId: fromTbl.id,
      fromColumnId: fromIds[0],
      toTableId: toTbl.id,
      toColumnId: toIds[0],
      fromColumnIds: fromIds.length > 1 ? fromIds : undefined,
      toColumnIds: toIds.length > 1 ? toIds : undefined,
      cardinality: isOneToOne ? '1:1' : 'N:1',
      onDelete: fk.onDelete,
      onUpdate: fk.onUpdate,
    });
  }

  return autoLayoutDbTables({ tables, relations });
}

/** Arranges database tables into clean topological columns/rows on the ERD canvas without overlap. */
export function autoLayoutDbTables(model: DbSchemaModel): DbSchemaModel {
  if (!model.tables.length) return model;

  const depths = new Map<string, number>();
  for (const t of model.tables) depths.set(t.id, 0);

  for (let pass = 0; pass < model.tables.length; pass++) {
    let changed = false;
    for (const rel of model.relations) {
      if (rel.fromTableId === rel.toTableId) continue;
      const parentDepth = depths.get(rel.toTableId) ?? 0;
      const childDepth = depths.get(rel.fromTableId) ?? 0;
      if (childDepth <= parentDepth && parentDepth + 1 < model.tables.length) {
        depths.set(rel.fromTableId, parentDepth + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  const columnsByDepth = new Map<number, DbTable[]>();
  for (const t of model.tables) {
    const d = depths.get(t.id) ?? 0;
    if (!columnsByDepth.has(d)) columnsByDepth.set(d, []);
    columnsByDepth.get(d)!.push(t);
  }

  const colPitch = 340;
  const rowGap = 48;
  const positioned = new Map<string, { x: number; y: number }>();

  const sortedDepths = Array.from(columnsByDepth.keys()).sort((a, b) => a - b);
  for (const d of sortedDepths) {
    const group = columnsByDepth.get(d)!;
    let curY = 44;
    for (const t of group) {
      positioned.set(t.id, { x: 44 + d * colPitch, y: curY });
      const cardHeight = DB_TABLE_HEADER_HEIGHT + Math.max(1, t.columns.length) * DB_TABLE_ROW_HEIGHT + 24;
      curY += cardHeight + rowGap;
    }
  }

  return {
    ...model,
    tables: model.tables.map(t => {
      const pos = positioned.get(t.id);
      return pos ? { ...t, x: pos.x, y: pos.y } : t;
    }),
  };
}

/** Computes exact SVG bezier path coordinates between source and target table columns. */
export function computeRelationGeometry(
  fromTable: DbTable,
  fromColIndex: number,
  toTable: DbTable,
  toColIndex: number,
  tableWidth = DB_TABLE_WIDTH
): RelationGeometry {
  const safeFromIdx = Math.max(0, fromColIndex);
  const safeToIdx = Math.max(0, toColIndex);
  const startY = fromTable.y + DB_TABLE_HEADER_HEIGHT + safeFromIdx * DB_TABLE_ROW_HEIGHT + DB_TABLE_ROW_HEIGHT / 2;
  const endY = toTable.y + DB_TABLE_HEADER_HEIGHT + safeToIdx * DB_TABLE_ROW_HEIGHT + DB_TABLE_ROW_HEIGHT / 2;

  if (fromTable.id === toTable.id) {
    const x = fromTable.x + tableWidth;
    const loopOffset = 58;
    const path = `M ${x} ${startY} C ${x + loopOffset} ${startY}, ${x + loopOffset} ${endY}, ${x} ${endY}`;
    return {
      path,
      startX: x,
      startY,
      endX: x,
      endY,
      midX: x + loopOffset * 0.75,
      midY: (startY + endY) / 2,
      startSide: 'right',
      endSide: 'right',
    };
  }

  const fromCenter = fromTable.x + tableWidth / 2;
  const toCenter = toTable.x + tableWidth / 2;
  const startSide: 'left' | 'right' = fromCenter <= toCenter ? 'right' : 'left';
  const endSide: 'left' | 'right' = fromCenter <= toCenter ? 'left' : 'right';

  const startX = startSide === 'right' ? fromTable.x + tableWidth : fromTable.x;
  const endX = endSide === 'left' ? toTable.x : toTable.x + tableWidth;

  const dx = Math.max(56, Math.abs(endX - startX) * 0.45);
  const cp1x = startSide === 'right' ? startX + dx : startX - dx;
  const cp2x = endSide === 'left' ? endX - dx : endX + dx;

  const path = `M ${startX} ${startY} C ${cp1x} ${startY}, ${cp2x} ${endY}, ${endX} ${endY}`;
  return {
    path,
    startX,
    startY,
    endX,
    endY,
    midX: (startX + endX) / 2,
    midY: (startY + endY) / 2,
    startSide,
    endSide,
  };
}
