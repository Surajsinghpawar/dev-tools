import { quoteSqlIdent } from '../sql-tools/sql-tools.util';
import type {
  DbColumn,
  DbDdlOptions,
  DbRelation,
  DbSchemaModel,
  DbSqlDialect,
  DbTable,
} from './db-schema.util';
import {
  escapeSqlStringLiteral,
  getRelationColumnPairs,
  sanitizeSqlComment,
  sortTablesTopologically,
} from './db-schema.util';
import type {
  SqlFunctionAst,
  SqlProcedureAst,
  SqlSequenceAst,
  SqlTriggerAst,
  SqlViewAst,
} from './sql-ast';

export interface SqlDialectAdapter {
  readonly dialect: DbSqlDialect;
  quoteIdentifier(ident: string): string;
  formatTableName(table: DbTable): string;
  mapColumnType(col: DbColumn): string;
  formatIdentity(col: DbColumn): string | null;
  formatDefaultExpression(rawDefault: string, col: DbColumn): string;
  formatColumnDefinition(col: DbColumn, includeComments: boolean, isSqliteInlinePk: boolean): string;
  formatCreateTableHeader(table: DbTable, ifNotExists: boolean, includeComments: boolean): string;
  formatCreateIndex(table: DbTable, indexIndex: number): string | null;
  formatComments(table: DbTable, includeComments: boolean): string[];
  formatSequence(seq: SqlSequenceAst): string;
  formatView(view: SqlViewAst): string;
}

abstract class BaseSqlAdapter implements SqlDialectAdapter {
  abstract readonly dialect: DbSqlDialect;

  quoteIdentifier(ident: string): string {
    return quoteSqlIdent(ident, this.dialect);
  }

  formatTableName(table: DbTable): string {
    const name = this.quoteIdentifier(table.name || 'table_name');
    if (table.schema?.trim() && this.dialect !== 'sqlite') {
      return `${this.quoteIdentifier(table.schema.trim())}.${name}`;
    }
    return name;
  }

  abstract mapColumnType(col: DbColumn): string;
  abstract formatIdentity(col: DbColumn): string | null;

  formatDefaultExpression(rawDefault: string, col: DbColumn): string {
    const val = rawDefault.trim().replace(/[\r\n]+/g, ' ');
    const upper = val.toUpperCase();
    if (upper === 'CURRENT_TIMESTAMP' || upper === 'NOW()' || upper === 'GETDATE()' || upper === 'GETUTCDATE()' || upper === 'SYSUTCDATETIME()') {
      return this.dialect === 'tsql' ? 'SYSUTCDATETIME()' : 'CURRENT_TIMESTAMP';
    }
    if (upper === 'NEWID()' || upper === 'GEN_RANDOM_UUID()' || upper === 'UUID()') {
      if (this.dialect === 'tsql') return 'NEWID()';
      if (this.dialect === 'postgres') return 'gen_random_uuid()';
      if (this.dialect === 'mysql') return '(UUID())';
      return "''";
    }
    const baseType = (col.type || '').toUpperCase();
    if ((baseType === 'BOOLEAN' || baseType === 'BIT') && (upper === 'TRUE' || upper === 'FALSE' || val === '1' || val === '0')) {
      const isTrue = upper === 'TRUE' || val === '1';
      return (this.dialect === 'tsql' || this.dialect === 'oracle' || this.dialect === 'sqlite')
        ? (isTrue ? '1' : '0')
        : (isTrue ? 'TRUE' : 'FALSE');
    }
    if (val.startsWith("'") && val.endsWith("'") && val.length >= 2) {
      const inner = val.slice(1, -1).replace(/''/g, "'");
      return `'${escapeSqlStringLiteral(inner)}'`;
    }
    if (val.startsWith("N'") && val.endsWith("'") && val.length >= 3) {
      const inner = val.slice(2, -1).replace(/''/g, "'");
      return `${this.dialect === 'tsql' ? 'N' : ''}'${escapeSqlStringLiteral(inner)}'`;
    }
    const isTextLike = baseType.includes('CHAR') || baseType === 'TEXT' || baseType === 'NTEXT' || baseType === 'UUID' || baseType === 'ENUM';
    if (isTextLike && !/^\(.*\)$/.test(val) && !/^-?\d+(\.\d+)?$/.test(val)) {
      return `'${escapeSqlStringLiteral(val)}'`;
    }
    return val;
  }

  formatColumnDefinition(col: DbColumn, includeComments: boolean, isSqliteInlinePk: boolean): string {
    const colName = this.quoteIdentifier(col.name || 'col');

    // Computed / generated column handling
    if (col.computedExpression?.trim()) {
      const cleanExpr = col.computedExpression.trim();
      if (this.dialect === 'tsql') {
        return `  ${colName} AS (${cleanExpr})${col.persisted ? ' PERSISTED' : ''}`;
      }
      const mapped = this.mapColumnType(col);
      return `  ${colName} ${mapped === 'COMPUTED' ? 'TEXT' : mapped} GENERATED ALWAYS AS (${cleanExpr}) STORED`;
    }

    const parts: string[] = [colName, this.mapColumnType(col)];

    if (isSqliteInlinePk && col.primaryKey) {
      parts.push('PRIMARY KEY AUTOINCREMENT');
    } else {
      parts.push(col.nullable && !col.primaryKey ? 'NULL' : 'NOT NULL');
      if (col.unique && !col.primaryKey) parts.push('UNIQUE');
    }

    if (col.defaultValue?.trim()) {
      parts.push(`DEFAULT ${this.formatDefaultExpression(col.defaultValue, col)}`);
    }

    if ((this.dialect === 'mysql' || this.dialect === 'mariadb') && col.onUpdateCurrentTimestamp) {
      parts.push('ON UPDATE CURRENT_TIMESTAMP');
    }

    if (col.checkExpression?.trim()) {
      parts.push(`CHECK (${col.checkExpression.trim()})`);
    }

    let line = `  ${parts.join(' ')}`;
    if (includeComments && col.comment?.trim()) {
      const clean = sanitizeSqlComment(col.comment);
      if (clean) {
        if (this.dialect === 'mysql' || this.dialect === 'mariadb') {
          line += ` COMMENT '${escapeSqlStringLiteral(clean)}'`;
        } else {
          line += ` -- ${clean}`;
        }
      }
    }
    return line;
  }

  formatCreateTableHeader(table: DbTable, ifNotExists: boolean, includeComments: boolean): string {
    const qTable = this.formatTableName(table);
    let header = '';
    if (includeComments && table.comment?.trim()) {
      const clean = sanitizeSqlComment(table.comment);
      if (clean) header += `-- ${sanitizeSqlComment(table.name)}: ${clean}\n`;
    }
    if (ifNotExists) {
      if (this.dialect === 'tsql') {
        const fullLiteral = table.schema?.trim()
          ? `${escapeSqlStringLiteral(table.schema.trim())}.${escapeSqlStringLiteral(table.name)}`
          : escapeSqlStringLiteral(table.name);
        header += `IF OBJECT_ID(N'${fullLiteral}', N'U') IS NULL\n`;
        header += `CREATE TABLE ${qTable} (\n`;
      } else if (this.dialect === 'oracle') {
        header += `-- Oracle 23c+ supports IF NOT EXISTS\nCREATE TABLE IF NOT EXISTS ${qTable} (\n`;
      } else {
        header += `CREATE TABLE IF NOT EXISTS ${qTable} (\n`;
      }
    } else {
      header += `CREATE TABLE ${qTable} (\n`;
    }
    return header;
  }

  formatCreateIndex(table: DbTable, idxPosition: number): string | null {
    const idx = table.indexes[idxPosition];
    if (!idx || !idx.columns.length) return null;
    const uniqueKw = idx.unique ? 'UNIQUE ' : '';
    const idxName = this.quoteIdentifier(idx.name || `ix_${table.name}_${idx.columns.join('_')}`);
    const qTable = this.formatTableName(table);
    const colList = idx.columns.map(c => this.quoteIdentifier(c)).join(', ');
    let stmt = `CREATE ${uniqueKw}INDEX ${idxName} ON ${qTable} (${colList})`;
    if (idx.includedColumns?.length && (this.dialect === 'tsql' || this.dialect === 'postgres')) {
      stmt += ` INCLUDE (${idx.includedColumns.map(c => this.quoteIdentifier(c)).join(', ')})`;
    }
    if (idx.whereClause?.trim() && this.dialect !== 'mysql' && this.dialect !== 'mariadb') {
      stmt += ` WHERE ${idx.whereClause.trim()}`;
    }
    return `${stmt};`;
  }

  formatComments(table: DbTable, includeComments: boolean): string[] {
    if (!includeComments) return [];
    const out: string[] = [];
    if (this.dialect === 'postgres' || this.dialect === 'oracle') {
      const qTable = this.formatTableName(table);
      if (table.comment?.trim()) {
        out.push(`COMMENT ON TABLE ${qTable} IS '${escapeSqlStringLiteral(sanitizeSqlComment(table.comment))}';`);
      }
      for (const col of table.columns) {
        if (col.comment?.trim()) {
          out.push(`COMMENT ON COLUMN ${qTable}.${this.quoteIdentifier(col.name)} IS '${escapeSqlStringLiteral(sanitizeSqlComment(col.comment))}';`);
        }
      }
    }
    return out;
  }

  formatSequence(seq: SqlSequenceAst): string {
    const qName = seq.schema && this.dialect !== 'sqlite'
      ? `${this.quoteIdentifier(seq.schema)}.${this.quoteIdentifier(seq.name)}`
      : this.quoteIdentifier(seq.name);
    const parts = [`CREATE SEQUENCE ${qName}`];
    if (seq.startWith !== undefined) parts.push(`START WITH ${seq.startWith}`);
    if (seq.incrementBy !== undefined) parts.push(`INCREMENT BY ${seq.incrementBy}`);
    return `${parts.join(' ')};`;
  }

  formatView(view: SqlViewAst): string {
    const qName = view.schema && this.dialect !== 'sqlite'
      ? `${this.quoteIdentifier(view.schema)}.${this.quoteIdentifier(view.name)}`
      : this.quoteIdentifier(view.name);
    const matKw = view.materialized && this.dialect === 'postgres' ? 'MATERIALIZED ' : '';
    return `CREATE ${matKw}VIEW ${qName} AS\n${view.definitionSql.trim()};`;
  }
}

export class SqlServerAdapter extends BaseSqlAdapter {
  readonly dialect: DbSqlDialect = 'tsql';

  formatIdentity(col: DbColumn): string | null {
    if (!col.autoIncrement && !col.identity) return null;
    const seed = col.identity?.seed ?? 1;
    const inc = col.identity?.increment ?? 1;
    return `IDENTITY(${seed},${inc})`;
  }

  mapColumnType(col: DbColumn): string {
    const rawBase = (col.type || 'VARCHAR').trim().toUpperCase().replace(/\(.*\)/, '').trim();
    const len = col.length?.trim();

    if (col.autoIncrement || col.identity) {
      const intType = rawBase === 'BIGINT' ? 'BIGINT' : rawBase === 'SMALLINT' ? 'SMALLINT' : 'INT';
      return `${intType} ${this.formatIdentity(col)}`;
    }

    switch (rawBase) {
      case 'UUID':
      case 'UNIQUEIDENTIFIER':
        return 'UNIQUEIDENTIFIER';
      case 'BOOLEAN':
      case 'BOOL':
      case 'BIT':
        return 'BIT';
      case 'NVARCHAR':
        return `NVARCHAR(${len || '255'})`;
      case 'VARCHAR':
        return `VARCHAR(${len || '255'})`;
      case 'TEXT':
      case 'NTEXT':
        return 'NVARCHAR(MAX)';
      case 'ENUM':
        return `NVARCHAR(${len || '100'})`;
      case 'DECIMAL':
      case 'NUMERIC':
        return `DECIMAL(${len || '18, 2'})`;
      case 'FLOAT':
      case 'DOUBLE':
        return rawBase;
      case 'TIMESTAMPTZ':
      case 'DATETIMEOFFSET':
        return 'DATETIMEOFFSET';
      case 'DATETIME':
      case 'DATETIME2':
      case 'TIMESTAMP':
        return 'DATETIME2';
      case 'JSON':
      case 'JSONB':
        return 'NVARCHAR(MAX)';
      case 'BYTEA':
      case 'VARBINARY':
      case 'BLOB':
        return `VARBINARY(${len || 'MAX'})`;
      default:
        return len ? `${rawBase}(${len})` : rawBase;
    }
  }
}

export class PostgreSqlAdapter extends BaseSqlAdapter {
  readonly dialect: DbSqlDialect = 'postgres';

  formatIdentity(col: DbColumn): string | null {
    if (!col.autoIncrement && !col.identity) return null;
    return 'GENERATED BY DEFAULT AS IDENTITY';
  }

  mapColumnType(col: DbColumn): string {
    const rawBase = (col.type || 'VARCHAR').trim().toUpperCase().replace(/\(.*\)/, '').trim();
    const len = col.length?.trim();
    const arrSuffix = col.isArray ? '[]' : '';

    if (col.autoIncrement || col.identity) {
      return rawBase === 'BIGINT' || rawBase === 'BIGSERIAL' ? 'BIGSERIAL' : 'SERIAL';
    }

    switch (rawBase) {
      case 'UUID':
      case 'UNIQUEIDENTIFIER':
        return `UUID${arrSuffix}`;
      case 'BOOLEAN':
      case 'BOOL':
      case 'BIT':
        return `BOOLEAN${arrSuffix}`;
      case 'NVARCHAR':
      case 'VARCHAR':
        return `VARCHAR(${len && len.toUpperCase() !== 'MAX' ? len : '255'})${arrSuffix}`;
      case 'TEXT':
      case 'NTEXT':
      case 'ENUM':
        return `TEXT${arrSuffix}`;
      case 'DECIMAL':
      case 'NUMERIC':
        return `${rawBase === 'NUMERIC' ? 'NUMERIC' : 'DECIMAL'}(${len || '18, 2'})${arrSuffix}`;
      case 'FLOAT':
      case 'DOUBLE':
        return `DOUBLE PRECISION${arrSuffix}`;
      case 'TIMESTAMPTZ':
      case 'DATETIMEOFFSET':
        return `TIMESTAMPTZ${arrSuffix}`;
      case 'DATETIME':
      case 'DATETIME2':
      case 'TIMESTAMP':
        return `TIMESTAMP${arrSuffix}`;
      case 'JSON':
      case 'JSONB':
        return `JSONB${arrSuffix}`;
      case 'BYTEA':
      case 'VARBINARY':
      case 'BLOB':
        return `BYTEA${arrSuffix}`;
      default:
        return `${len ? `${rawBase}(${len})` : rawBase}${arrSuffix}`;
    }
  }
}

export class MySqlAdapter extends BaseSqlAdapter {
  readonly dialect: DbSqlDialect = 'mysql';

  formatIdentity(col: DbColumn): string | null {
    return col.autoIncrement || col.identity ? 'AUTO_INCREMENT' : null;
  }

  mapColumnType(col: DbColumn): string {
    const rawBase = (col.type || 'VARCHAR').trim().toUpperCase().replace(/\(.*\)/, '').trim();
    const len = col.length?.trim();

    if (col.autoIncrement || col.identity) {
      const intType = rawBase === 'BIGINT' ? 'BIGINT' : rawBase === 'SMALLINT' ? 'SMALLINT' : 'INT';
      return `${intType} AUTO_INCREMENT`;
    }

    if (col.enumValues?.length) {
      return `ENUM(${col.enumValues.map(v => `'${escapeSqlStringLiteral(v)}'`).join(', ')})`;
    }

    switch (rawBase) {
      case 'UUID':
      case 'UNIQUEIDENTIFIER':
        return 'CHAR(36)';
      case 'BOOLEAN':
      case 'BOOL':
      case 'BIT':
        return 'TINYINT(1)';
      case 'NVARCHAR':
      case 'VARCHAR':
        return `VARCHAR(${len && len.toUpperCase() !== 'MAX' ? len : '255'})`;
      case 'TEXT':
      case 'NTEXT':
        return 'TEXT';
      case 'DECIMAL':
      case 'NUMERIC':
        return `DECIMAL(${len || '18, 2'})`;
      case 'TIMESTAMPTZ':
      case 'DATETIMEOFFSET':
      case 'DATETIME':
      case 'DATETIME2':
        return 'DATETIME';
      case 'JSON':
      case 'JSONB':
        return 'JSON';
      case 'BYTEA':
      case 'VARBINARY':
      case 'BLOB':
        return 'BLOB';
      default:
        return len ? `${rawBase}(${len})` : rawBase;
    }
  }
}

export class SqliteAdapter extends BaseSqlAdapter {
  readonly dialect: DbSqlDialect = 'sqlite';

  formatIdentity(col: DbColumn): string | null {
    return col.autoIncrement || col.identity ? 'AUTOINCREMENT' : null;
  }

  mapColumnType(col: DbColumn): string {
    const rawBase = (col.type || 'VARCHAR').trim().toUpperCase().replace(/\(.*\)/, '').trim();
    if (col.autoIncrement || col.identity) return 'INTEGER';
    switch (rawBase) {
      case 'UUID':
      case 'UNIQUEIDENTIFIER':
      case 'NVARCHAR':
      case 'VARCHAR':
      case 'TEXT':
      case 'NTEXT':
      case 'TIMESTAMPTZ':
      case 'DATETIMEOFFSET':
      case 'DATETIME':
      case 'DATETIME2':
      case 'TIMESTAMP':
      case 'DATE':
      case 'JSON':
      case 'JSONB':
      case 'ENUM':
        return 'TEXT';
      case 'BOOLEAN':
      case 'BOOL':
      case 'BIT':
      case 'INT':
      case 'BIGINT':
      case 'SMALLINT':
      case 'TINYINT':
        return 'INTEGER';
      case 'DECIMAL':
      case 'NUMERIC':
      case 'FLOAT':
      case 'DOUBLE':
      case 'REAL':
        return 'REAL';
      case 'BYTEA':
      case 'VARBINARY':
      case 'BLOB':
        return 'BLOB';
      default:
        return col.length ? `${rawBase}(${col.length})` : rawBase;
    }
  }
}

export class MariaDbSqlAdapter extends MySqlAdapter {
  override readonly dialect: DbSqlDialect = 'mariadb';

  override mapColumnType(col: DbColumn): string {
    const rawBase = (col.type || 'VARCHAR').trim().toUpperCase().replace(/\(.*\)/, '').trim();
    if (rawBase === 'UUID' || rawBase === 'UNIQUEIDENTIFIER') return 'UUID';
    if (rawBase === 'BOOLEAN' || rawBase === 'BOOL') return 'BOOLEAN';
    return super.mapColumnType(col);
  }
}

export class OracleSqlAdapter extends BaseSqlAdapter {
  readonly dialect: DbSqlDialect = 'oracle';

  formatIdentity(col: DbColumn): string | null {
    return col.autoIncrement || col.identity ? 'GENERATED BY DEFAULT AS IDENTITY' : null;
  }

  mapColumnType(col: DbColumn): string {
    const rawBase = (col.type || 'VARCHAR').trim().toUpperCase().replace(/\(.*\)/, '').trim();
    const len = col.length?.trim();
    if (col.autoIncrement || col.identity) {
      return `${rawBase === 'BIGINT' ? 'NUMBER(19)' : 'NUMBER(10)'} GENERATED BY DEFAULT AS IDENTITY`;
    }
    switch (rawBase) {
      case 'UUID':
      case 'UNIQUEIDENTIFIER':
        return 'RAW(16)';
      case 'BOOLEAN':
      case 'BOOL':
      case 'BIT':
        return 'NUMBER(1)';
      case 'INT':
      case 'INTEGER':
      case 'SMALLINT':
        return 'NUMBER(10)';
      case 'BIGINT':
        return 'NUMBER(19)';
      case 'TINYINT':
        return 'NUMBER(3)';
      case 'NVARCHAR':
        return !len || len.toUpperCase() === 'MAX' ? 'NCLOB' : `NVARCHAR2(${len})`;
      case 'VARCHAR':
      case 'VARCHAR2':
        return !len || len.toUpperCase() === 'MAX' ? 'CLOB' : `VARCHAR2(${len})`;
      case 'TEXT':
      case 'NTEXT':
      case 'JSON':
      case 'JSONB':
        return 'CLOB';
      case 'DECIMAL':
      case 'NUMERIC':
        return `NUMBER(${len || '18, 2'})`;
      case 'TIMESTAMPTZ':
      case 'DATETIMEOFFSET':
        return 'TIMESTAMP WITH TIME ZONE';
      case 'DATETIME':
      case 'DATETIME2':
      case 'TIMESTAMP':
        return 'TIMESTAMP';
      case 'BYTEA':
      case 'VARBINARY':
      case 'BLOB':
        return 'BLOB';
      default:
        return len ? `${rawBase}(${len})` : rawBase;
    }
  }
}

export class SnowflakeSqlAdapter extends BaseSqlAdapter {
  readonly dialect: DbSqlDialect = 'snowflake';

  formatIdentity(col: DbColumn): string | null {
    return col.autoIncrement || col.identity ? 'AUTOINCREMENT' : null;
  }

  mapColumnType(col: DbColumn): string {
    const rawBase = (col.type || 'VARCHAR').trim().toUpperCase().replace(/\(.*\)/, '').trim();
    const len = col.length?.trim();
    if (col.autoIncrement || col.identity) return 'NUMBER(38,0) AUTOINCREMENT';
    switch (rawBase) {
      case 'UUID':
      case 'UNIQUEIDENTIFIER':
        return 'VARCHAR(36)';
      case 'BOOLEAN':
      case 'BOOL':
      case 'BIT':
        return 'BOOLEAN';
      case 'INT':
      case 'INTEGER':
      case 'BIGINT':
      case 'SMALLINT':
      case 'TINYINT':
        return 'NUMBER(38,0)';
      case 'NVARCHAR':
      case 'VARCHAR':
        return len && len.toUpperCase() !== 'MAX' ? `VARCHAR(${len})` : 'VARCHAR';
      case 'TEXT':
      case 'NTEXT':
        return 'VARCHAR';
      case 'JSON':
      case 'JSONB':
        return 'VARIANT';
      case 'TIMESTAMPTZ':
      case 'DATETIMEOFFSET':
        return 'TIMESTAMP_TZ';
      case 'DATETIME':
      case 'DATETIME2':
      case 'TIMESTAMP':
        return 'TIMESTAMP_NTZ';
      case 'DECIMAL':
      case 'NUMERIC':
        return `NUMBER(${len || '18, 2'})`;
      case 'BYTEA':
      case 'VARBINARY':
      case 'BLOB':
        return 'BINARY';
      default:
        return len ? `${rawBase}(${len})` : rawBase;
    }
  }
}

export class BigQuerySqlAdapter extends BaseSqlAdapter {
  readonly dialect: DbSqlDialect = 'bigquery';

  formatIdentity(): string | null {
    return null;
  }

  mapColumnType(col: DbColumn): string {
    const rawBase = (col.type || 'STRING').trim().toUpperCase().replace(/\(.*\)/, '').trim();
    const len = col.length?.trim();
    switch (rawBase) {
      case 'UUID':
      case 'UNIQUEIDENTIFIER':
      case 'VARCHAR':
      case 'NVARCHAR':
      case 'TEXT':
      case 'NTEXT':
        return 'STRING';
      case 'BOOLEAN':
      case 'BOOL':
      case 'BIT':
        return 'BOOL';
      case 'INT':
      case 'INTEGER':
      case 'BIGINT':
      case 'SMALLINT':
      case 'TINYINT':
        return 'INT64';
      case 'FLOAT':
      case 'DOUBLE':
      case 'REAL':
        return 'FLOAT64';
      case 'DECIMAL':
      case 'NUMERIC':
        return `NUMERIC(${len || '18, 2'})`;
      case 'JSON':
      case 'JSONB':
        return 'JSON';
      case 'TIMESTAMPTZ':
      case 'DATETIMEOFFSET':
      case 'TIMESTAMP':
        return 'TIMESTAMP';
      case 'DATETIME':
      case 'DATETIME2':
        return 'DATETIME';
      case 'BYTEA':
      case 'VARBINARY':
      case 'BLOB':
        return 'BYTES';
      default:
        return rawBase;
    }
  }
}

export function getSqlAdapter(dialect: DbSqlDialect): SqlDialectAdapter {
  switch (dialect) {
    case 'tsql': return new SqlServerAdapter();
    case 'postgres': return new PostgreSqlAdapter();
    case 'mysql': return new MySqlAdapter();
    case 'mariadb': return new MariaDbSqlAdapter();
    case 'oracle': return new OracleSqlAdapter();
    case 'sqlite': return new SqliteAdapter();
    case 'snowflake': return new SnowflakeSqlAdapter();
    case 'bigquery': return new BigQuerySqlAdapter();
  }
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

function buildForeignKeyClause(
  rel: DbRelation,
  fromTable: DbTable,
  toTable: DbTable,
  adapter: SqlDialectAdapter
): string | null {
  const { fromIds, toIds } = getRelationColumnPairs(rel);
  if (!fromIds.length || fromIds.length !== toIds.length) return null;

  const fromCols = fromIds.map(id => fromTable.columns.find(c => c.id === id)).filter((c): c is DbColumn => Boolean(c));
  const toCols = toIds.map(id => toTable.columns.find(c => c.id === id)).filter((c): c is DbColumn => Boolean(c));
  if (fromCols.length !== fromIds.length || toCols.length !== toIds.length) return null;

  const fkName = adapter.quoteIdentifier(rel.name?.trim() || `fk_${fromTable.name}_${fromCols.map(c => c.name).join('_')}`);
  const fromList = fromCols.map(c => adapter.quoteIdentifier(c.name)).join(', ');
  const toList = toCols.map(c => adapter.quoteIdentifier(c.name)).join(', ');

  let fkClause = `CONSTRAINT ${fkName} FOREIGN KEY (${fromList}) REFERENCES ${adapter.formatTableName(toTable)} (${toList})`;
  if (rel.onDelete && rel.onDelete !== 'NO ACTION') fkClause += ` ON DELETE ${rel.onDelete}`;
  if (rel.onUpdate && rel.onUpdate !== 'NO ACTION') {
    if (adapter.dialect !== 'tsql' || rel.onUpdate !== 'RESTRICT') {
      fkClause += ` ON UPDATE ${rel.onUpdate}`;
    }
  }
  return fkClause;
}

/** Coordinates DDL export across dialects using the dialect Adapter + topological ordering. */
export class DDLGenerator {
  generate(model: DbSchemaModel, dialect: DbSqlDialect = 'tsql', options: DbDdlOptions = {}): string {
    if (!model.tables.length && !model.views?.length && !model.sequences?.length) {
      return '-- Add tables to generate SQL DDL';
    }

    const adapter = getSqlAdapter(dialect);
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

    // Emit explicit schemas when non-dbo/non-public schemas exist
    if (dialect !== 'sqlite' && model.schemas?.length) {
      const customSchemas = model.schemas.filter(s => s && !['dbo', 'public'].includes(s.toLowerCase()));
      for (const s of customSchemas) {
        if (dialect === 'postgres' || dialect === 'mysql') {
          statements.push(`CREATE SCHEMA IF NOT EXISTS ${adapter.quoteIdentifier(s)};`);
        }
      }
    }

    if (model.sequences?.length && dialect !== 'sqlite') {
      for (const seq of model.sequences) {
        statements.push(adapter.formatSequence(seq));
      }
    }

    const deferredAlterFks: string[] = [];

    for (const table of orderedTables) {
      const lines: string[] = [];
      const pkCols = table.columns.filter(c => c.primaryKey);
      const useSqliteInlinePk = dialect === 'sqlite' && pkCols.length === 1 && pkCols[0].autoIncrement;

      for (const col of table.columns) {
        lines.push(adapter.formatColumnDefinition(col, includeComments, useSqliteInlinePk));
      }

      if (pkCols.length > 0 && !useSqliteInlinePk) {
        const pkName = adapter.quoteIdentifier(table.pkConstraintName?.trim() || `pk_${table.name}`);
        const pkColList = pkCols.map(c => adapter.quoteIdentifier(c.name)).join(', ');
        lines.push(`  CONSTRAINT ${pkName} PRIMARY KEY (${pkColList})`);
      }

      if (table.checks?.length) {
        for (const chk of table.checks) {
          const chkName = chk.name?.trim() ? `CONSTRAINT ${adapter.quoteIdentifier(chk.name.trim())} ` : '';
          lines.push(`  ${chkName}CHECK (${chk.expression})`);
        }
      }

      if (includeFks) {
        const rels = model.relations.filter(r => r.fromTableId === table.id);
        for (const rel of rels) {
          const toTable = tablesById.get(rel.toTableId);
          if (!toTable) continue;
          const { fromIds } = getRelationColumnPairs(rel);
          const fromCols = fromIds.map(id => table.columns.find(c => c.id === id)).filter((c): c is DbColumn => Boolean(c));

          if (rel.cardinality === '1:1' && fromCols.length > 0 && !hasUniqueCoverage(table, fromIds)) {
            const uqName = adapter.quoteIdentifier(`uq_${table.name}_${fromCols.map(c => c.name).join('_')}`);
            const uqList = fromCols.map(c => adapter.quoteIdentifier(c.name)).join(', ');
            lines.push(`  CONSTRAINT ${uqName} UNIQUE (${uqList})`);
          }

          const fkClause = buildForeignKeyClause(rel, table, toTable, adapter);
          if (!fkClause) continue;

          const fromIdx = tableOrderIndex.get(table.id) ?? 0;
          const toIdx = tableOrderIndex.get(toTable.id) ?? 0;
          const isSelfRef = table.id === toTable.id;
          const isForwardOrCycle = toIdx >= fromIdx;

          if ((isSelfRef || isForwardOrCycle) && dialect !== 'sqlite') {
            deferredAlterFks.push(`ALTER TABLE ${adapter.formatTableName(table)} ADD ${fkClause};`);
          } else {
            lines.push(`  ${fkClause}`);
          }
        }
      }

      const header = adapter.formatCreateTableHeader(table, ifNotExists, includeComments);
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
        for (let i = 0; i < table.indexes.length; i++) {
          const idxSql = adapter.formatCreateIndex(table, i);
          if (idxSql) statements.push(idxSql);
        }
      }

      if (includeComments && (dialect === 'postgres' || dialect === 'oracle')) {
        const pgComments = adapter.formatComments(table, includeComments);
        if (pgComments.length) statements.push(pgComments.join('\n'));
      }
    }

    if (deferredAlterFks.length > 0) {
      statements.push(deferredAlterFks.join('\n'));
    }

    if (model.views?.length) {
      for (const view of model.views) {
        statements.push(adapter.formatView(view));
      }
    }

    if (model.materializedViews?.length) {
      for (const mv of model.materializedViews) {
        statements.push(adapter.formatView(mv));
      }
    }

    return statements.join('\n\n');
  }
}

export function buildProceduresSummary(procedures: SqlProcedureAst[] = [], functions: SqlFunctionAst[] = [], triggers: SqlTriggerAst[] = []): number {
  return procedures.length + functions.length + triggers.length;
}
