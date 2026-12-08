import type { DbFkAction } from './db-schema.util';

export type SqlDialectName = 'tsql' | 'postgres' | 'mysql' | 'sqlite';

export interface SqlQualifiedNameAst {
  database?: string;
  schema?: string;
  name: string;
}

export interface SqlIdentityAst {
  seed: number;
  increment: number;
  generated?: 'ALWAYS' | 'BY DEFAULT' | 'AUTO_INCREMENT' | 'AUTOINCREMENT' | 'SERIAL';
}

export interface SqlIndexColumnAst {
  name: string;
  direction?: 'ASC' | 'DESC';
}

export interface SqlPrimaryKeyConstraintAst {
  kind: 'primaryKey';
  name?: string;
  columns: SqlIndexColumnAst[];
  clustered?: boolean;
  withOptions?: Record<string, string>;
  fileGroup?: string;
}

export interface SqlUniqueConstraintAst {
  kind: 'unique';
  name?: string;
  columns: SqlIndexColumnAst[];
  clustered?: boolean;
  withOptions?: Record<string, string>;
  fileGroup?: string;
}

export interface SqlForeignKeyConstraintAst {
  kind: 'foreignKey';
  name?: string;
  columns: string[];
  refSchema?: string;
  refTable: string;
  refColumns: string[];
  onDelete: DbFkAction;
  onUpdate: DbFkAction;
  notForReplication?: boolean;
}

export interface SqlCheckConstraintAst {
  kind: 'check';
  name?: string;
  expression: string;
  notForReplication?: boolean;
}

export interface SqlDefaultConstraintAst {
  kind: 'default';
  name?: string;
  expression: string;
  forColumn?: string;
}

export type SqlConstraintAst =
  | SqlPrimaryKeyConstraintAst
  | SqlUniqueConstraintAst
  | SqlForeignKeyConstraintAst
  | SqlCheckConstraintAst
  | SqlDefaultConstraintAst;

export interface SqlColumnAst {
  name: string;
  rawType: string;
  baseType: string;
  length?: string;
  precision?: number;
  scale?: number;
  isMax?: boolean;
  isArray?: boolean;
  enumValues?: string[];
  collation?: string;
  nullable: boolean;
  explicitNullable?: boolean;
  identity?: SqlIdentityAst;
  defaultConstraintName?: string;
  defaultExpression?: string;
  computedExpression?: string;
  persisted?: boolean;
  generatedStorage?: 'STORED' | 'VIRTUAL';
  onUpdateCurrentTimestamp?: boolean;
  rowGuidCol?: boolean;
  sparse?: boolean;
  inlinePrimaryKey?: boolean;
  inlineUnique?: boolean;
  inlineForeignKey?: SqlForeignKeyConstraintAst;
  inlineChecks?: SqlCheckConstraintAst[];
  comment?: string;
  line: number;
}

export interface SqlTableAst {
  kind: 'table';
  database?: string;
  schema?: string;
  name: string;
  temporary?: boolean;
  ifNotExists?: boolean;
  columns: SqlColumnAst[];
  constraints: SqlConstraintAst[];
  fileGroup?: string;
  textImageOn?: string;
  tableOptions?: Record<string, string>;
  comment?: string;
  line: number;
}

export type SqlAlterTableActionAst =
  | { type: 'addColumn'; column: SqlColumnAst }
  | { type: 'addConstraint'; constraint: SqlConstraintAst; withCheckMode?: 'CHECK' | 'NOCHECK' }
  | { type: 'checkConstraint'; name?: string; all?: boolean; enable: boolean }
  | { type: 'toggleTrigger'; name?: string; all?: boolean; enable: boolean }
  | { type: 'raw'; clause: string };

export interface SqlAlterTableAst {
  kind: 'alterTable';
  database?: string;
  schema?: string;
  name: string;
  actions: SqlAlterTableActionAst[];
  line: number;
}

export interface SqlIndexAst {
  kind: 'index';
  name: string;
  tableSchema?: string;
  tableName: string;
  unique: boolean;
  clustered?: boolean;
  columns: SqlIndexColumnAst[];
  includeColumns?: string[];
  whereClause?: string;
  withOptions?: Record<string, string>;
  fileGroup?: string;
  line: number;
}

export interface SqlDatabaseAst {
  kind: 'database';
  action: 'create' | 'alter' | 'use';
  name: string;
  line: number;
}

export interface SqlSchemaAst {
  kind: 'schema';
  action: 'create' | 'alter';
  name: string;
  authorization?: string;
  line: number;
}

export interface SqlParameterAst {
  name: string;
  type: string;
  direction?: 'IN' | 'OUT' | 'INOUT' | 'OUTPUT';
  defaultValue?: string;
}

export interface SqlViewAst {
  kind: 'view';
  schema?: string;
  name: string;
  materialized: boolean;
  columns?: string[];
  definitionSql: string;
  withSchemaBinding?: boolean;
  withCheckOption?: boolean;
  line: number;
}

export interface SqlProcedureAst {
  kind: 'procedure';
  schema?: string;
  name: string;
  parameters: SqlParameterAst[];
  bodySql: string;
  line: number;
}

export interface SqlFunctionAst {
  kind: 'function';
  schema?: string;
  name: string;
  functionType: 'scalar' | 'table-valued' | 'inline-table';
  parameters: SqlParameterAst[];
  returnType?: string;
  bodySql: string;
  line: number;
}

export interface SqlTriggerAst {
  kind: 'trigger';
  schema?: string;
  name: string;
  targetSchema?: string;
  targetTable: string;
  timing: 'BEFORE' | 'AFTER' | 'INSTEAD OF';
  events: Array<'INSERT' | 'UPDATE' | 'DELETE'>;
  bodySql: string;
  line: number;
}

export interface SqlSequenceAst {
  kind: 'sequence';
  schema?: string;
  name: string;
  dataType?: string;
  startWith?: number;
  incrementBy?: number;
  minValue?: number;
  maxValue?: number;
  cycle?: boolean;
  cache?: number;
  line: number;
}

export interface SqlCommentAst {
  kind: 'comment';
  targetType: 'TABLE' | 'COLUMN' | 'VIEW' | 'INDEX';
  schema?: string;
  table?: string;
  column?: string;
  text: string;
  line: number;
}

export type SqlStatementAst =
  | SqlDatabaseAst
  | SqlSchemaAst
  | SqlTableAst
  | SqlAlterTableAst
  | SqlIndexAst
  | SqlViewAst
  | SqlProcedureAst
  | SqlFunctionAst
  | SqlTriggerAst
  | SqlSequenceAst
  | SqlCommentAst;

export interface SqlScriptAst {
  statements: SqlStatementAst[];
  detectedDialect: SqlDialectName;
  databases: string[];
  schemas: string[];
}
