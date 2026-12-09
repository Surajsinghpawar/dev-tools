import type { SqlDialect } from '../sql-tools/sql-dialect.registry';
import { DDLGenerator, getSqlAdapter } from './sql-adapters';
import type {
  SqlAlterTableAst,
  SqlCommentAst,
  SqlForeignKeyConstraintAst,
  SqlFunctionAst,
  SqlIndexAst,
  SqlProcedureAst,
  SqlScriptAst,
  SqlSequenceAst,
  SqlTableAst,
  SqlTriggerAst,
  SqlViewAst,
} from './sql-ast';
import { SqlParser } from './sql-ast-parser';

export type DbSqlDialect = SqlDialect;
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
  identity?: {
    seed: number;
    increment: number;
    generated?: 'ALWAYS' | 'BY DEFAULT' | 'AUTO_INCREMENT' | 'AUTOINCREMENT' | 'SERIAL';
  };
  computedExpression?: string;
  persisted?: boolean;
  isArray?: boolean;
  enumValues?: string[];
  collation?: string;
  defaultConstraintName?: string;
  checkExpression?: string;
  onUpdateCurrentTimestamp?: boolean;
}

export interface DbIndex {
  id: string;
  name: string;
  columns: string[];
  unique: boolean;
  clustered?: boolean;
  includedColumns?: string[];
  whereClause?: string;
}

export interface DbTable {
  id: string;
  name: string;
  schema?: string;
  x: number;
  y: number;
  color: string;
  comment?: string;
  pkConstraintName?: string;
  checks?: Array<{ id: string; name?: string; expression: string }>;
  detectedManyToMany?: boolean;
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
  databaseName?: string;
  schemas?: string[];
  views?: SqlViewAst[];
  materializedViews?: SqlViewAst[];
  procedures?: SqlProcedureAst[];
  functions?: SqlFunctionAst[];
  triggers?: SqlTriggerAst[];
  sequences?: SqlSequenceAst[];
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
  mariadb: 64,
  tsql: 128,
  oracle: 128,
  sqlite: 1024,
  snowflake: 255,
  bigquery: 300,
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

/** Maps a designer column definition to dialect-specific SQL type + identity syntax. */
export function mapColumnTypeForDialect(col: DbColumn, dialect: DbSqlDialect): string {
  return getSqlAdapter(dialect).mapColumnType(col);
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

export function hasUniqueCoverage(table: DbTable, colIds: string[]): boolean {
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
  return new DDLGenerator().generate(model, dialect, options);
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

interface PendingFkRef {
  fromSchema?: string;
  fromTableName: string;
  fromColNames: string[];
  toSchema?: string;
  toTableName: string;
  toColNames: string[];
  name?: string;
  onDelete: DbFkAction;
  onUpdate: DbFkAction;
}

function findTableMatch(tables: DbTable[], name: string, schema?: string): DbTable | undefined {
  const nameLower = name.toLowerCase();
  if (schema) {
    const schemaLower = schema.toLowerCase();
    const exact = tables.find(t => t.name.toLowerCase() === nameLower && (t.schema || '').toLowerCase() === schemaLower);
    if (exact) return exact;
  }
  return tables.find(t => t.name.toLowerCase() === nameLower);
}

/** Parses SQL DDL into a typed AST without converting to ERD model (useful for AST inspection and tooling). */
export function parseSqlDdlToAst(ddl: string): SqlScriptAst {
  return new SqlParser().parse(ddl);
}

/** Detects likely Many-to-Many (M:N) junction tables linking two or more entity tables. */
export function detectManyToManyTables(model: DbSchemaModel): string[] {
  const detectedIds: string[] = [];
  for (const tbl of model.tables) {
    const outgoingRels = model.relations.filter(r => r.fromTableId === tbl.id && r.toTableId !== tbl.id);
    const uniqueTargetTables = new Set(outgoingRels.map(r => r.toTableId));
    if (uniqueTargetTables.size < 2) continue;

    const fkColIds = new Set<string>();
    for (const rel of outgoingRels) {
      const { fromIds } = getRelationColumnPairs(rel);
      for (const id of fromIds) fkColIds.add(id);
    }

    const pkCols = tbl.columns.filter(c => c.primaryKey);
    const pkCoveredByFks = pkCols.length >= 2 && pkCols.every(p => fkColIds.has(p.id));
    const nonFkCols = tbl.columns.filter(c => !fkColIds.has(c.id) && !c.primaryKey);
    const isLeanJunction = nonFkCols.length <= 3;

    if (pkCoveredByFks || (outgoingRels.length >= 2 && isLeanJunction)) {
      detectedIds.push(tbl.id);
    }
  }
  return detectedIds;
}

/** Parses multi-dialect SQL DDL scripts (SSMS/T-SQL, PostgreSQL, MySQL, SQLite) into a DbSchemaModel via tokenizer + AST. */
export function parseSqlDdlToSchema(ddl: string): DbSchemaModel {
  const ast = new SqlParser().parse(ddl);
  const tables: DbTable[] = [];
  const pendingFks: PendingFkRef[] = [];
  const views: SqlViewAst[] = [];
  const materializedViews: SqlViewAst[] = [];
  const procedures: SqlProcedureAst[] = [];
  const functions: SqlFunctionAst[] = [];
  const triggers: SqlTriggerAst[] = [];
  const sequences: SqlSequenceAst[] = [];
  const alterStmts: SqlAlterTableAst[] = [];
  const indexStmts: SqlIndexAst[] = [];
  const commentStmts: SqlCommentAst[] = [];
  let colorIdx = 0;

  for (const stmt of ast.statements) {
    if (stmt.kind === 'table') {
      const tblAst: SqlTableAst = stmt;
      const columns: DbColumn[] = [];
      const indexes: DbIndex[] = [];
      const checks: Array<{ id: string; name?: string; expression: string }> = [];
      const pkCols = new Set<string>();
      const uniqueCols = new Set<string>();
      let pkConstraintName: string | undefined;

      for (const cAst of tblAst.columns) {
        if (cAst.inlinePrimaryKey) pkCols.add(cAst.name.toLowerCase());
        if (cAst.inlineUnique) uniqueCols.add(cAst.name.toLowerCase());
        if (cAst.inlineForeignKey) {
          pendingFks.push({
            fromSchema: tblAst.schema,
            fromTableName: tblAst.name,
            fromColNames: cAst.inlineForeignKey.columns,
            toSchema: cAst.inlineForeignKey.refSchema,
            toTableName: cAst.inlineForeignKey.refTable,
            toColNames: cAst.inlineForeignKey.refColumns,
            name: cAst.inlineForeignKey.name,
            onDelete: cAst.inlineForeignKey.onDelete,
            onUpdate: cAst.inlineForeignKey.onUpdate,
          });
        }
        if (cAst.inlineChecks?.length) {
          for (const chk of cAst.inlineChecks) {
            checks.push({ id: nextDesignerId('chk'), name: chk.name, expression: chk.expression });
          }
        }
        columns.push({
          id: nextDesignerId('col'),
          name: cAst.name,
          type: cAst.baseType,
          length: cAst.length,
          nullable: cAst.inlinePrimaryKey ? false : cAst.nullable,
          primaryKey: Boolean(cAst.inlinePrimaryKey),
          unique: Boolean(cAst.inlineUnique),
          autoIncrement: Boolean(cAst.identity),
          defaultValue: cAst.defaultExpression,
          comment: cAst.comment,
          identity: cAst.identity,
          computedExpression: cAst.computedExpression,
          persisted: cAst.persisted,
          isArray: cAst.isArray,
          enumValues: cAst.enumValues,
          collation: cAst.collation,
          defaultConstraintName: cAst.defaultConstraintName,
          checkExpression: cAst.inlineChecks?.[0]?.expression,
          onUpdateCurrentTimestamp: cAst.onUpdateCurrentTimestamp,
        });
      }

      for (const constraint of tblAst.constraints) {
        if (constraint.kind === 'primaryKey') {
          if (constraint.name) pkConstraintName = constraint.name;
          for (const pkCol of constraint.columns) {
            pkCols.add(pkCol.name.toLowerCase());
          }
        } else if (constraint.kind === 'unique') {
          const isMysqlNonUniqueKey = constraint.name?.startsWith('__mysql_key__');
          if (isMysqlNonUniqueKey) {
            const idxName = constraint.name!.replace(/^__mysql_key__:?/, '') || `ix_${tblAst.name}_${constraint.columns.map(c => c.name).join('_')}`;
            if (constraint.columns.length > 0) {
              indexes.push({
                id: nextDesignerId('idx'),
                name: idxName,
                columns: constraint.columns.map(c => c.name),
                unique: false,
              });
            }
          } else if (constraint.columns.length === 1) {
            uniqueCols.add(constraint.columns[0].name.toLowerCase());
          } else if (constraint.columns.length > 1) {
            indexes.push({
              id: nextDesignerId('idx'),
              name: constraint.name || `ux_${tblAst.name}_${constraint.columns.map(c => c.name).join('_')}`,
              columns: constraint.columns.map(c => c.name),
              unique: true,
              clustered: constraint.clustered,
            });
          }
        } else if (constraint.kind === 'foreignKey') {
          pendingFks.push({
            fromSchema: tblAst.schema,
            fromTableName: tblAst.name,
            fromColNames: constraint.columns,
            toSchema: constraint.refSchema,
            toTableName: constraint.refTable,
            toColNames: constraint.refColumns,
            name: constraint.name,
            onDelete: constraint.onDelete,
            onUpdate: constraint.onUpdate,
          });
        } else if (constraint.kind === 'check') {
          checks.push({ id: nextDesignerId('chk'), name: constraint.name, expression: constraint.expression });
        } else if (constraint.kind === 'default' && constraint.forColumn) {
          const col = columns.find(c => c.name.toLowerCase() === constraint.forColumn!.toLowerCase());
          if (col) {
            col.defaultValue = constraint.expression;
            col.defaultConstraintName = constraint.name;
          }
        }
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
          name: tblAst.name,
          schema: tblAst.schema,
          x: 40,
          y: 40,
          color: TABLE_ACCENT_COLORS[colorIdx % TABLE_ACCENT_COLORS.length],
          comment: tblAst.comment,
          pkConstraintName,
          checks: checks.length ? checks : undefined,
          columns,
          indexes,
        });
        colorIdx += 1;
      }
    } else if (stmt.kind === 'alterTable') {
      alterStmts.push(stmt);
    } else if (stmt.kind === 'index') {
      indexStmts.push(stmt);
    } else if (stmt.kind === 'view') {
      if (stmt.materialized) materializedViews.push(stmt);
      else views.push(stmt);
    } else if (stmt.kind === 'procedure') {
      procedures.push(stmt);
    } else if (stmt.kind === 'function') {
      functions.push(stmt);
    } else if (stmt.kind === 'trigger') {
      triggers.push(stmt);
    } else if (stmt.kind === 'sequence') {
      sequences.push(stmt);
    } else if (stmt.kind === 'comment') {
      commentStmts.push(stmt);
    }
  }

  // Apply ALTER TABLE actions onto parsed tables
  for (const alt of alterStmts) {
    const tbl = findTableMatch(tables, alt.name, alt.schema);
    if (!tbl) continue;

    for (const act of alt.actions) {
      if (act.type === 'addColumn') {
        if (!tbl.columns.some(c => c.name.toLowerCase() === act.column.name.toLowerCase())) {
          const cAst = act.column;
          tbl.columns.push({
            id: nextDesignerId('col'),
            name: cAst.name,
            type: cAst.baseType,
            length: cAst.length,
            nullable: cAst.inlinePrimaryKey ? false : cAst.nullable,
            primaryKey: Boolean(cAst.inlinePrimaryKey),
            unique: Boolean(cAst.inlineUnique),
            autoIncrement: Boolean(cAst.identity),
            defaultValue: cAst.defaultExpression,
            comment: cAst.comment,
            identity: cAst.identity,
            computedExpression: cAst.computedExpression,
            persisted: cAst.persisted,
            isArray: cAst.isArray,
            enumValues: cAst.enumValues,
            collation: cAst.collation,
            defaultConstraintName: cAst.defaultConstraintName,
          });
        }
      } else if (act.type === 'addConstraint') {
        const c = act.constraint;
        if (c.kind === 'foreignKey') {
          pendingFks.push({
            fromSchema: alt.schema,
            fromTableName: alt.name,
            fromColNames: c.columns,
            toSchema: c.refSchema,
            toTableName: c.refTable,
            toColNames: c.refColumns,
            name: c.name,
            onDelete: c.onDelete,
            onUpdate: c.onUpdate,
          });
        } else if (c.kind === 'default' && c.forColumn) {
          const targetCol = tbl.columns.find(col => col.name.toLowerCase() === c.forColumn!.toLowerCase());
          if (targetCol) {
            targetCol.defaultValue = c.expression;
            if (c.name) targetCol.defaultConstraintName = c.name;
          }
        } else if (c.kind === 'primaryKey') {
          if (c.name) tbl.pkConstraintName = c.name;
          for (const pkCol of c.columns) {
            const targetCol = tbl.columns.find(col => col.name.toLowerCase() === pkCol.name.toLowerCase());
            if (targetCol) {
              targetCol.primaryKey = true;
              targetCol.nullable = false;
            }
          }
        } else if (c.kind === 'unique') {
          if (c.columns.length === 1) {
            const targetCol = tbl.columns.find(col => col.name.toLowerCase() === c.columns[0].name.toLowerCase());
            if (targetCol) targetCol.unique = true;
          } else if (c.columns.length > 1) {
            tbl.indexes.push({
              id: nextDesignerId('idx'),
              name: c.name || `ux_${tbl.name}_${c.columns.map(x => x.name).join('_')}`,
              columns: c.columns.map(x => x.name),
              unique: true,
              clustered: c.clustered,
            });
          }
        } else if (c.kind === 'check') {
          tbl.checks = [...(tbl.checks ?? []), { id: nextDesignerId('chk'), name: c.name, expression: c.expression }];
        }
      }
    }
  }

  // Apply CREATE INDEX statements
  for (const idx of indexStmts) {
    const tbl = findTableMatch(tables, idx.tableName, idx.tableSchema);
    if (!tbl || !idx.columns.length) continue;
    tbl.indexes.push({
      id: nextDesignerId('idx'),
      name: idx.name,
      columns: idx.columns.map(c => c.name),
      unique: idx.unique,
      clustered: idx.clustered,
      includedColumns: idx.includeColumns,
      whereClause: idx.whereClause,
    });
  }

  // Apply COMMENT ON / sp_addextendedproperty statements
  for (const cmt of commentStmts) {
    if (!cmt.table || !cmt.text) continue;
    const tbl = findTableMatch(tables, cmt.table, cmt.schema);
    if (!tbl) continue;
    if (cmt.targetType === 'COLUMN' && cmt.column) {
      const col = tbl.columns.find(c => c.name.toLowerCase() === cmt.column!.toLowerCase());
      if (col) col.comment = cmt.text;
    } else if (cmt.targetType === 'TABLE') {
      tbl.comment = cmt.text;
    }
  }

  if (!tables.length && !views.length && !sequences.length) {
    throw new Error('Line 1: No valid CREATE TABLE (...) definitions found.');
  }

  // Resolve FK references (supporting schema-qualified names, composite keys, and deduplication)
  const relations: DbRelation[] = [];
  const seenRelSignatures = new Set<string>();

  for (const fk of pendingFks) {
    const fromTbl = findTableMatch(tables, fk.fromTableName, fk.fromSchema);
    const toTbl = findTableMatch(tables, fk.toTableName, fk.toSchema);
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
    const sig = `${fromTbl.id}:${fromIds.join(',')}->${toTbl.id}:${toIds.join(',')}`;
    if (seenRelSignatures.has(sig)) continue;
    seenRelSignatures.add(sig);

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

  const baseModel: DbSchemaModel = {
    tables,
    relations,
    databaseName: ast.databases[0],
    schemas: ast.schemas.length ? ast.schemas : undefined,
    views: views.length ? views : undefined,
    materializedViews: materializedViews.length ? materializedViews : undefined,
    procedures: procedures.length ? procedures : undefined,
    functions: functions.length ? functions : undefined,
    triggers: triggers.length ? triggers : undefined,
    sequences: sequences.length ? sequences : undefined,
  };

  const m2mIds = new Set(detectManyToManyTables(baseModel));
  if (m2mIds.size > 0) {
    baseModel.tables = baseModel.tables.map(t => (m2mIds.has(t.id) ? { ...t, detectedManyToMany: true } : t));
  }

  return autoLayoutDbTables(baseModel);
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
  const maxTablesPerCol = 7;
  const positioned = new Map<string, { x: number; y: number }>();

  const sortedDepths = Array.from(columnsByDepth.keys()).sort((a, b) => a - b);
  let visualCol = 0;

  for (const d of sortedDepths) {
    const group = columnsByDepth.get(d)!;
    // Split wide/tall root tiers across compact horizontal sub-columns when importing 30-70+ tables
    const subColCount = group.length > maxTablesPerCol ? Math.ceil(group.length / maxTablesPerCol) : 1;
    const chunkSize = Math.ceil(group.length / subColCount);

    for (let sc = 0; sc < subColCount; sc++) {
      const slice = group.slice(sc * chunkSize, (sc + 1) * chunkSize);
      let curY = 44;
      for (const t of slice) {
        positioned.set(t.id, { x: 44 + visualCol * colPitch, y: curY });
        const cardHeight = DB_TABLE_HEADER_HEIGHT + Math.max(1, t.columns.length) * DB_TABLE_ROW_HEIGHT + 24;
        curY += cardHeight + rowGap;
      }
      visualCol++;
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
