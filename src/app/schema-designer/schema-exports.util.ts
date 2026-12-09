import { quoteSqlIdent } from '../sql-tools/sql-tools.util';
import {
  computeRelationGeometry,
  DB_TABLE_HEADER_HEIGHT,
  DB_TABLE_ROW_HEIGHT,
  DB_TABLE_WIDTH,
  DbColumn,
  DbRelation,
  DbSchemaModel,
  DbSqlDialect,
  DbTable,
  generateDbSchemaDdl,
  getRelationColumnPairs,
  mapColumnTypeForDialect,
  nextDesignerId,
  sortTablesTopologically,
  TABLE_ACCENT_COLORS,
} from './db-schema.util';

export interface SchemaSnapshot {
  id: string;
  name: string;
  createdAt: string;
  model: DbSchemaModel;
}

export interface SchemaDiffResult {
  hasChanges: boolean;
  summary: {
    tablesAdded: number;
    tablesRemoved: number;
    tablesModified: number;
    relationsChanged: number;
  };
  alterSql: string;
}

function toPascal(name: string): string {
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_\s-]+/g, ' ')
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('') || 'Entity';
}

function toCamel(name: string): string {
  const p = toPascal(name);
  return p.charAt(0).toLowerCase() + p.slice(1);
}

/** Exports a DbSchemaModel to DBML (Database Markup Language). */
export function generateDbmlSchema(model: DbSchemaModel): string {
  if (!model.tables.length) return '// Add tables to generate DBML';

  const tablesById = new Map(model.tables.map(t => [t.id, t]));
  const lines: string[] = [];

  for (const tbl of model.tables) {
    const tblName = tbl.schema ? `${tbl.schema}.${tbl.name}` : tbl.name;
    lines.push(`Table ${tblName} {`);
    for (const col of tbl.columns) {
      const lenPart = col.length ? `(${col.length})` : '';
      const typeStr = `${col.type.toLowerCase()}${lenPart}`;
      const settings: string[] = [];
      if (col.primaryKey) settings.push('pk');
      if (col.autoIncrement) settings.push('increment');
      if (!col.nullable && !col.primaryKey) settings.push('not null');
      if (col.unique && !col.primaryKey) settings.push('unique');
      if (col.defaultValue?.trim()) {
        const dv = col.defaultValue.trim();
        settings.push(`default: ${dv.startsWith("'") || /^-?\d+(\.\d+)?$/.test(dv) ? dv : `\`${dv}\``}`);
      }
      if (col.comment?.trim()) settings.push(`note: '${col.comment.replace(/'/g, "\\'")}'`);
      const attrStr = settings.length ? ` [${settings.join(', ')}]` : '';
      lines.push(`  ${col.name} ${typeStr}${attrStr}`);
    }
    if (tbl.indexes.length > 0) {
      lines.push('');
      lines.push('  indexes {');
      for (const ix of tbl.indexes) {
        if (!ix.columns.length) continue;
        const colsPart = ix.columns.length > 1 ? `(${ix.columns.join(', ')})` : ix.columns[0];
        const attrs: string[] = [`name: '${ix.name}'`];
        if (ix.unique) attrs.push('unique');
        lines.push(`    ${colsPart} [${attrs.join(', ')}]`);
      }
      lines.push('  }');
    }
    if (tbl.comment?.trim()) {
      lines.push(`  Note: '${tbl.comment.replace(/'/g, "\\'")}'`);
    }
    lines.push('}');
    lines.push('');
  }

  for (const rel of model.relations) {
    const fromTbl = tablesById.get(rel.fromTableId);
    const toTbl = tablesById.get(rel.toTableId);
    if (!fromTbl || !toTbl) continue;
    const { fromIds, toIds } = getRelationColumnPairs(rel);
    const fromCols = fromIds.map(id => fromTbl.columns.find(c => c.id === id)?.name).filter(Boolean);
    const toCols = toIds.map(id => toTbl.columns.find(c => c.id === id)?.name).filter(Boolean);
    if (!fromCols.length || fromCols.length !== toCols.length) continue;

    const fromExpr = fromCols.length > 1 ? `${fromTbl.name}.(${fromCols.join(', ')})` : `${fromTbl.name}.${fromCols[0]}`;
    const toExpr = toCols.length > 1 ? `${toTbl.name}.(${toCols.join(', ')})` : `${toTbl.name}.${toCols[0]}`;
    const sym = rel.cardinality === '1:1' ? '-' : '>';
    const opts: string[] = [];
    if (rel.onDelete !== 'NO ACTION') opts.push(`delete: ${rel.onDelete.toLowerCase()}`);
    if (rel.onUpdate !== 'NO ACTION') opts.push(`update: ${rel.onUpdate.toLowerCase()}`);
    const optStr = opts.length ? ` [${opts.join(', ')}]` : '';
    lines.push(`Ref ${rel.name || `${fromTbl.name}_${toTbl.name}`}: ${fromExpr} ${sym} ${toExpr}${optStr}`);
  }

  return lines.join('\n').trim();
}

function mapColToPrismaType(col: DbColumn): string {
  const base = col.type.toUpperCase().replace(/\(.*\)/, '').trim();
  switch (base) {
    case 'INT':
    case 'INTEGER':
    case 'SMALLINT':
    case 'TINYINT':
    case 'SERIAL':
      return 'Int';
    case 'BIGINT':
    case 'BIGSERIAL':
      return 'BigInt';
    case 'DECIMAL':
    case 'NUMERIC':
    case 'MONEY':
      return 'Decimal';
    case 'FLOAT':
    case 'DOUBLE':
    case 'REAL':
      return 'Float';
    case 'BOOLEAN':
    case 'BOOL':
    case 'BIT':
      return 'Boolean';
    case 'DATE':
    case 'DATETIME':
    case 'DATETIME2':
    case 'TIMESTAMP':
    case 'TIMESTAMPTZ':
    case 'DATETIMEOFFSET':
      return 'DateTime';
    case 'JSON':
    case 'JSONB':
      return 'Json';
    case 'BYTEA':
    case 'VARBINARY':
    case 'BLOB':
      return 'Bytes';
    default:
      return 'String';
  }
}

/** Exports a DbSchemaModel to Prisma Schema (models, relations, indexes). */
export function generatePrismaSchema(model: DbSchemaModel, dialect: DbSqlDialect = 'postgres'): string {
  if (!model.tables.length) return '// Add tables to generate schema.prisma';
  const provider = dialect === 'tsql' ? 'sqlserver' : (dialect === 'mysql' || dialect === 'mariadb') ? 'mysql' : dialect === 'sqlite' ? 'sqlite' : 'postgresql';
  const tablesById = new Map(model.tables.map(t => [t.id, t]));
  const lines: string[] = [
    'datasource db {',
    `  provider = "${provider}"`,
    '  url      = env("DATABASE_URL")',
    '}',
    '',
    'generator client {',
    '  provider = "prisma-client-js"',
    '}',
    '',
  ];

  for (const tbl of model.tables) {
    const modelName = toPascal(tbl.name);
    const pkCols = tbl.columns.filter(c => c.primaryKey);
    const outRels = model.relations.filter(r => r.fromTableId === tbl.id);
    const inRels = model.relations.filter(r => r.toTableId === tbl.id);

    lines.push(`model ${modelName} {`);
    for (const col of tbl.columns) {
      const pType = mapColToPrismaType(col);
      const q = col.nullable && !col.primaryKey ? '?' : '';
      const attrs: string[] = [];
      if (col.primaryKey && pkCols.length === 1) attrs.push('@id');
      if (col.autoIncrement) attrs.push('@default(autoincrement())');
      else if (col.type.toUpperCase() === 'UUID' && col.primaryKey) attrs.push('@default(uuid())');
      else if (col.defaultValue?.toUpperCase().includes('TIMESTAMP')) attrs.push('@default(now())');
      if (col.unique && !col.primaryKey) attrs.push('@unique');
      const camel = toCamel(col.name);
      if (camel !== col.name) attrs.push(`@map("${col.name}")`);
      lines.push(`  ${camel} ${pType}${q}${attrs.length ? ' ' + attrs.join(' ') : ''}`);
    }

    for (const rel of outRels) {
      const toTbl = tablesById.get(rel.toTableId);
      if (!toTbl) continue;
      const { fromIds, toIds } = getRelationColumnPairs(rel);
      const fromNames = fromIds.map(id => tbl.columns.find(c => c.id === id)?.name).filter(Boolean).map(n => toCamel(n!));
      const toNames = toIds.map(id => toTbl.columns.find(c => c.id === id)?.name).filter(Boolean).map(n => toCamel(n!));
      if (!fromNames.length || fromNames.length !== toNames.length) continue;

      const targetModel = toPascal(toTbl.name);
      const relProp = toCamel(toTbl.name);
      const actionMap: Record<string, string> = {
        CASCADE: 'Cascade',
        'SET NULL': 'SetNull',
        RESTRICT: 'Restrict',
        'NO ACTION': 'NoAction',
      };
      const relOpts = [`fields: [${fromNames.join(', ')}]`, `references: [${toNames.join(', ')}]`];
      if (rel.onDelete !== 'NO ACTION') relOpts.push(`onDelete: ${actionMap[rel.onDelete] || 'NoAction'}`);
      if (rel.onUpdate !== 'NO ACTION') relOpts.push(`onUpdate: ${actionMap[rel.onUpdate] || 'NoAction'}`);
      lines.push(`  ${relProp} ${targetModel} @relation(${relOpts.join(', ')})`);
    }

    for (const rel of inRels) {
      const fromTbl = tablesById.get(rel.fromTableId);
      if (!fromTbl || fromTbl.id === tbl.id) continue;
      const listProp = `${toCamel(fromTbl.name)}List`;
      const targetModel = toPascal(fromTbl.name);
      lines.push(`  ${listProp} ${targetModel}${rel.cardinality === '1:1' ? '?' : '[]'}`);
    }

    if (pkCols.length > 1) {
      lines.push(`  @@id([${pkCols.map(c => toCamel(c.name)).join(', ')}])`);
    }
    for (const ix of tbl.indexes) {
      if (!ix.columns.length) continue;
      const mappedCols = ix.columns.map(c => toCamel(c)).join(', ');
      lines.push(ix.unique ? `  @@unique([${mappedCols}])` : `  @@index([${mappedCols}])`);
    }
    if (toPascal(tbl.name).toLowerCase() !== tbl.name.toLowerCase() || tbl.name.includes('_')) {
      lines.push(`  @@map("${tbl.name}")`);
    }
    lines.push('}');
    lines.push('');
  }

  return lines.join('\n').trim();
}

function mapColToCSharpType(col: DbColumn): { cs: string; isValueType: boolean } {
  const base = col.type.toUpperCase().replace(/\(.*\)/, '').trim();
  let cs = 'string';
  let isValueType = false;
  switch (base) {
    case 'INT': case 'INTEGER': case 'SERIAL': cs = 'int'; isValueType = true; break;
    case 'BIGINT': case 'BIGSERIAL': cs = 'long'; isValueType = true; break;
    case 'SMALLINT': cs = 'short'; isValueType = true; break;
    case 'TINYINT': cs = 'byte'; isValueType = true; break;
    case 'BOOLEAN': case 'BOOL': case 'BIT': cs = 'bool'; isValueType = true; break;
    case 'DECIMAL': case 'NUMERIC': case 'MONEY': cs = 'decimal'; isValueType = true; break;
    case 'FLOAT': case 'DOUBLE': cs = 'double'; isValueType = true; break;
    case 'REAL': cs = 'float'; isValueType = true; break;
    case 'UUID': case 'UNIQUEIDENTIFIER': cs = 'Guid'; isValueType = true; break;
    case 'DATE': case 'DATETIME': case 'DATETIME2': case 'TIMESTAMP': cs = 'DateTime'; isValueType = true; break;
    case 'TIMESTAMPTZ': case 'DATETIMEOFFSET': cs = 'DateTimeOffset'; isValueType = true; break;
    case 'BYTEA': case 'VARBINARY': case 'BLOB': cs = 'byte[]'; break;
    default: cs = 'string';
  }
  return { cs: col.nullable && !col.primaryKey ? `${cs}?` : cs, isValueType };
}

/** Exports a DbSchemaModel to C# EF Core entity classes + AppDbContext fluent FK configuration. */
export function generateEfCoreSchema(model: DbSchemaModel, namespace = 'MyApp.Data'): string {
  if (!model.tables.length) return '// Add tables to generate EF Core models';

  const tablesById = new Map(model.tables.map(t => [t.id, t]));
  const lines: string[] = [
    'using System;',
    'using System.Collections.Generic;',
    'using System.ComponentModel.DataAnnotations;',
    'using System.ComponentModel.DataAnnotations.Schema;',
    'using Microsoft.EntityFrameworkCore;',
    '',
    `namespace ${namespace};`,
    '',
  ];

  for (const tbl of model.tables) {
    const className = toPascal(tbl.name);
    const pkCols = tbl.columns.filter(c => c.primaryKey);
    const schemaAttr = tbl.schema ? `, Schema = "${tbl.schema}"` : '';
    lines.push(`[Table("${tbl.name}"${schemaAttr})]`);
    lines.push(`public class ${className}`);
    lines.push('{');

    for (const col of tbl.columns) {
      const propName = toPascal(col.name);
      const { cs } = mapColToCSharpType(col);
      if (col.primaryKey && pkCols.length === 1) lines.push('    [Key]');
      if (!col.nullable && cs === 'string') lines.push('    [Required]');
      if ((col.type.toUpperCase().includes('CHAR')) && col.length && /^\d+$/.test(col.length.trim())) {
        lines.push(`    [MaxLength(${col.length.trim()})]`);
      }
      if (col.name !== propName) lines.push(`    [Column("${col.name}")]`);
      const init = !col.nullable && cs === 'string' ? ' = string.Empty;' : '';
      lines.push(`    public ${cs} ${propName} { get; set; }${init}`);
    }

    for (const rel of model.relations.filter(r => r.fromTableId === tbl.id)) {
      const target = tablesById.get(rel.toTableId);
      if (target) lines.push(`    public ${toPascal(target.name)}? ${toPascal(target.name)} { get; set; }`);
    }
    for (const rel of model.relations.filter(r => r.toTableId === tbl.id)) {
      const child = tablesById.get(rel.fromTableId);
      if (!child || child.id === tbl.id) continue;
      const childClass = toPascal(child.name);
      if (rel.cardinality === '1:1') {
        lines.push(`    public ${childClass}? ${childClass} { get; set; }`);
      } else {
        lines.push(`    public ICollection<${childClass}> ${childClass}s { get; set; } = new List<${childClass}>();`);
      }
    }

    lines.push('}');
    lines.push('');
  }

  lines.push('public class AppDbContext : DbContext');
  lines.push('{');
  lines.push('    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }');
  for (const tbl of model.tables) {
    lines.push(`    public DbSet<${toPascal(tbl.name)}> ${toPascal(tbl.name)}s => Set<${toPascal(tbl.name)}>();`);
  }
  lines.push('');
  lines.push('    protected override void OnModelCreating(ModelBuilder modelBuilder)');
  lines.push('    {');
  for (const tbl of model.tables) {
    const pkCols = tbl.columns.filter(c => c.primaryKey);
    if (pkCols.length > 1) {
      const keys = pkCols.map(c => `e.${toPascal(c.name)}`).join(', ');
      lines.push(`        modelBuilder.Entity<${toPascal(tbl.name)}>().HasKey(e => new { ${keys} });`);
    }
    for (const rel of model.relations.filter(r => r.fromTableId === tbl.id)) {
      const target = tablesById.get(rel.toTableId);
      if (!target) continue;
      const { fromIds } = getRelationColumnPairs(rel);
      const fromProps = fromIds.map(id => tbl.columns.find(c => c.id === id)?.name).filter(Boolean).map(n => `e.${toPascal(n!)}`);
      if (!fromProps.length) continue;
      const fkExpr = fromProps.length === 1 ? fromProps[0] : `new { ${fromProps.join(', ')} }`;
      const deleteMap: Record<string, string> = {
        CASCADE: 'DeleteBehavior.Cascade',
        'SET NULL': 'DeleteBehavior.SetNull',
        RESTRICT: 'DeleteBehavior.Restrict',
        'NO ACTION': 'DeleteBehavior.NoAction',
      };
      const navMulti = rel.cardinality === '1:1' ? '.WithOne()' : '.WithMany()';
      lines.push(
        `        modelBuilder.Entity<${toPascal(tbl.name)}>().HasOne(e => e.${toPascal(target.name)})${navMulti}.HasForeignKey(e => ${fkExpr}).OnDelete(${deleteMap[rel.onDelete] || 'DeleteBehavior.NoAction'});`
      );
    }
  }
  lines.push('    }');
  lines.push('}');

  return lines.join('\n').trim();
}

function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Generates a self-contained SVG diagram snapshot of the ER diagram for SVG/PNG export. */
export function generateSchemaSvgSnapshot(model: DbSchemaModel): string {
  if (!model.tables.length) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="120"><rect width="400" height="120" fill="#0f172a"/><text x="200" y="64" fill="#94a3b8" text-anchor="middle" font-family="sans-serif" font-size="14">Empty Schema</text></svg>';
  }

  let maxX = 800;
  let maxY = 480;
  for (const t of model.tables) {
    const h = DB_TABLE_HEADER_HEIGHT + Math.max(1, t.columns.length) * DB_TABLE_ROW_HEIGHT + 12;
    maxX = Math.max(maxX, t.x + DB_TABLE_WIDTH + 60);
    maxY = Math.max(maxY, t.y + h + 60);
  }

  const tablesById = new Map(model.tables.map(t => [t.id, t]));
  const fkColIds = new Set<string>();
  for (const r of model.relations) {
    for (const id of getRelationColumnPairs(r).fromIds) fkColIds.add(id);
  }

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX}" height="${maxY}" viewBox="0 0 ${maxX} ${maxY}">`,
    `<rect width="${maxX}" height="${maxY}" fill="#0b1020"/>`,
  ];

  for (const rel of model.relations) {
    const fromTbl = tablesById.get(rel.fromTableId);
    const toTbl = tablesById.get(rel.toTableId);
    if (!fromTbl || !toTbl) continue;
    const { fromIds, toIds } = getRelationColumnPairs(rel);
    const fIdx = fromTbl.columns.findIndex(c => c.id === fromIds[0]);
    const tIdx = toTbl.columns.findIndex(c => c.id === toIds[0]);
    if (fIdx === -1 || tIdx === -1) continue;
    const geom = computeRelationGeometry(fromTbl, fIdx, toTbl, tIdx);
    parts.push(`<path d="${geom.path}" fill="none" stroke="#64748b" stroke-width="2"/>`);
    parts.push(
      `<rect x="${geom.midX - 14}" y="${geom.midY - 9}" width="28" height="18" rx="9" fill="#0f172a" stroke="#475569"/>`,
      `<text x="${geom.midX}" y="${geom.midY + 4}" fill="#e2e8f0" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700">${escapeXml(rel.cardinality)}</text>`
    );
  }

  for (const t of model.tables) {
    const h = DB_TABLE_HEADER_HEIGHT + Math.max(1, t.columns.length) * DB_TABLE_ROW_HEIGHT;
    const title = t.schema ? `${t.schema}.${t.name}` : t.name;
    parts.push(
      `<g transform="translate(${t.x}, ${t.y})">`,
      `<rect width="${DB_TABLE_WIDTH}" height="${h}" rx="10" fill="#111827" stroke="#334155" stroke-width="1.2"/>`,
      `<rect width="${DB_TABLE_WIDTH}" height="4" rx="2" fill="${escapeXml(t.color)}"/>`,
      `<text x="12" y="25" fill="#f8fafc" font-family="sans-serif" font-size="12.5" font-weight="700">${escapeXml(title)}</text>`,
      `<line x1="0" y1="${DB_TABLE_HEADER_HEIGHT}" x2="${DB_TABLE_WIDTH}" y2="${DB_TABLE_HEADER_HEIGHT}" stroke="#1e293b"/>`
    );

    t.columns.forEach((col, ci) => {
      const y = DB_TABLE_HEADER_HEIGHT + ci * DB_TABLE_ROW_HEIGHT;
      const badge = col.primaryKey ? 'PK' : fkColIds.has(col.id) ? 'FK' : col.unique ? 'UQ' : '';
      const badgeColor = col.primaryKey ? '#fde047' : fkColIds.has(col.id) ? '#7dd3fc' : '#c4b5fd';
      const typeLabel = `${col.type}${col.length ? `(${col.length})` : ''}${col.nullable && !col.primaryKey ? '?' : ''}`;
      if (badge) {
        parts.push(`<text x="10" y="${y + 18}" fill="${badgeColor}" font-family="sans-serif" font-size="9.5" font-weight="700">${badge}</text>`);
      }
      parts.push(
        `<text x="34" y="${y + 18}" fill="#e2e8f0" font-family="monospace" font-size="11.5">${escapeXml(col.name)}</text>`,
        `<text x="${DB_TABLE_WIDTH - 10}" y="${y + 18}" fill="#94a3b8" text-anchor="end" font-family="monospace" font-size="10.5">${escapeXml(typeLabel)}</text>`
      );
    });
    parts.push('</g>');
  }

  parts.push('</svg>');
  return parts.join('\n');
}

function columnSignature(col: DbColumn, dialect: DbSqlDialect): string {
  return `${mapColumnTypeForDialect(col, dialect)}|${col.nullable && !col.primaryKey ? 'NULL' : 'NOT NULL'}|${col.defaultValue || ''}`;
}

function qualifiedName(table: DbTable, dialect: DbSqlDialect): string {
  const q = quoteSqlIdent(table.name, dialect);
  return table.schema?.trim() && dialect !== 'sqlite' ? `${quoteSqlIdent(table.schema.trim(), dialect)}.${q}` : q;
}

/** Compares two DbSchemaModel versions and generates a SQL ALTER migration script. */
export function diffDbSchemas(
  baseModel: DbSchemaModel,
  targetModel: DbSchemaModel,
  dialect: DbSqlDialect = 'tsql'
): SchemaDiffResult {
  const baseByName = new Map(baseModel.tables.map(t => [t.name.toLowerCase(), t]));
  const targetByName = new Map(targetModel.tables.map(t => [t.name.toLowerCase(), t]));

  const stmts: string[] = [];
  let tablesAdded = 0;
  let tablesRemoved = 0;
  let tablesModified = 0;
  let relationsChanged = 0;

  // 1. Added tables
  const addedTables = sortTablesTopologically(targetModel).filter(t => !baseByName.has(t.name.toLowerCase()));
  if (addedTables.length > 0) {
    tablesAdded = addedTables.length;
    const subModel: DbSchemaModel = {
      tables: addedTables,
      relations: targetModel.relations.filter(r => {
        const ft = targetModel.tables.find(t => t.id === r.fromTableId);
        const tt = targetModel.tables.find(t => t.id === r.toTableId);
        return Boolean(ft && tt && !baseByName.has(ft.name.toLowerCase()) && !baseByName.has(tt.name.toLowerCase()));
      }),
    };
    stmts.push(`-- New Tables (${addedTables.length})\n${generateDbSchemaDdl(subModel, dialect)}`);
  }

  // 2. Modified tables (columns & indexes)
  for (const targetTbl of targetModel.tables) {
    const baseTbl = baseByName.get(targetTbl.name.toLowerCase());
    if (!baseTbl) continue;

    const tblOps: string[] = [];
    const qTbl = qualifiedName(targetTbl, dialect);
    const baseCols = new Map(baseTbl.columns.map(c => [c.name.toLowerCase(), c]));
    const targetCols = new Map(targetTbl.columns.map(c => [c.name.toLowerCase(), c]));

    for (const col of targetTbl.columns) {
      const prev = baseCols.get(col.name.toLowerCase());
      const colDef = `${quoteSqlIdent(col.name, dialect)} ${mapColumnTypeForDialect(col, dialect)} ${col.nullable && !col.primaryKey ? 'NULL' : 'NOT NULL'}`;
      if (!prev) {
        tblOps.push(`ALTER TABLE ${qTbl} ADD ${dialect === 'postgres' ? 'COLUMN ' : ''}${colDef};`);
      } else if (columnSignature(prev, dialect) !== columnSignature(col, dialect)) {
        if (dialect === 'mysql') {
          tblOps.push(`ALTER TABLE ${qTbl} MODIFY COLUMN ${colDef};`);
        } else if (dialect === 'postgres') {
          tblOps.push(`ALTER TABLE ${qTbl} ALTER COLUMN ${quoteSqlIdent(col.name, dialect)} TYPE ${mapColumnTypeForDialect(col, dialect)};`);
        } else if (dialect === 'tsql') {
          tblOps.push(`ALTER TABLE ${qTbl} ALTER COLUMN ${colDef};`);
        } else {
          tblOps.push(`-- SQLite requires table rebuild to alter column "${col.name}"`);
        }
      }
    }

    for (const prev of baseTbl.columns) {
      if (!targetCols.has(prev.name.toLowerCase())) {
        tblOps.push(`ALTER TABLE ${qTbl} DROP COLUMN ${quoteSqlIdent(prev.name, dialect)};`);
      }
    }

    const baseIdx = new Map(baseTbl.indexes.map(i => [i.name.toLowerCase(), i]));
    const targetIdx = new Map(targetTbl.indexes.map(i => [i.name.toLowerCase(), i]));
    for (const ix of targetTbl.indexes) {
      const prevIx = baseIdx.get(ix.name.toLowerCase());
      if (!prevIx || prevIx.unique !== ix.unique || prevIx.columns.join(',') !== ix.columns.join(',')) {
        if (prevIx) tblOps.push(`DROP INDEX ${quoteSqlIdent(prevIx.name, dialect)}${dialect === 'mysql' || dialect === 'tsql' ? ` ON ${qTbl}` : ''};`);
        if (ix.columns.length) {
          tblOps.push(`CREATE ${ix.unique ? 'UNIQUE ' : ''}INDEX ${quoteSqlIdent(ix.name, dialect)} ON ${qTbl} (${ix.columns.map(c => quoteSqlIdent(c, dialect)).join(', ')});`);
        }
      }
    }
    for (const prevIx of baseTbl.indexes) {
      if (!targetIdx.has(prevIx.name.toLowerCase())) {
        tblOps.push(`DROP INDEX ${quoteSqlIdent(prevIx.name, dialect)}${dialect === 'mysql' || dialect === 'tsql' ? ` ON ${qTbl}` : ''};`);
      }
    }

    if (tblOps.length > 0) {
      tablesModified++;
      stmts.push(`-- Table ${targetTbl.name} changes\n${tblOps.join('\n')}`);
    }
  }

  // 3. Relation diffs between persisting tables
  const relKey = (m: DbSchemaModel, r: DbRelation): string => {
    const ft = m.tables.find(t => t.id === r.fromTableId);
    const tt = m.tables.find(t => t.id === r.toTableId);
    const { fromIds, toIds } = getRelationColumnPairs(r);
    const fNames = fromIds.map(id => ft?.columns.find(c => c.id === id)?.name || '').join(',');
    const tNames = toIds.map(id => tt?.columns.find(c => c.id === id)?.name || '').join(',');
    return `${ft?.name.toLowerCase()}(${fNames})->${tt?.name.toLowerCase()}(${tNames})[${r.onDelete}/${r.onUpdate}/${r.cardinality}]`;
  };

  const baseRels = new Map(baseModel.relations.map(r => [relKey(baseModel, r), r]));
  const targetRels = new Map(targetModel.relations.map(r => [relKey(targetModel, r), r]));
  const fkOps: string[] = [];

  for (const [k, r] of baseRels.entries()) {
    if (!targetRels.has(k)) {
      const ft = baseModel.tables.find(t => t.id === r.fromTableId);
      if (ft && targetByName.has(ft.name.toLowerCase())) {
        relationsChanged++;
        const fkName = r.name || `fk_${ft.name}`;
        fkOps.push(
          dialect === 'mysql'
            ? `ALTER TABLE ${qualifiedName(ft, dialect)} DROP FOREIGN KEY ${quoteSqlIdent(fkName, dialect)};`
            : `ALTER TABLE ${qualifiedName(ft, dialect)} DROP CONSTRAINT ${quoteSqlIdent(fkName, dialect)};`
        );
      }
    }
  }
  for (const [k, r] of targetRels.entries()) {
    if (!baseRels.has(k)) {
      const ft = targetModel.tables.find(t => t.id === r.fromTableId);
      const tt = targetModel.tables.find(t => t.id === r.toTableId);
      if (ft && tt && baseByName.has(ft.name.toLowerCase())) {
        relationsChanged++;
        const { fromIds, toIds } = getRelationColumnPairs(r);
        const fCols = fromIds.map(id => ft.columns.find(c => c.id === id)?.name).filter(Boolean) as string[];
        const tCols = toIds.map(id => tt.columns.find(c => c.id === id)?.name).filter(Boolean) as string[];
        if (fCols.length && fCols.length === tCols.length) {
          const fkName = quoteSqlIdent(r.name || `fk_${ft.name}_${fCols.join('_')}`, dialect);
          fkOps.push(
            `ALTER TABLE ${qualifiedName(ft, dialect)} ADD CONSTRAINT ${fkName} FOREIGN KEY (${fCols.map(c => quoteSqlIdent(c, dialect)).join(', ')}) REFERENCES ${qualifiedName(tt, dialect)} (${tCols.map(c => quoteSqlIdent(c, dialect)).join(', ')}) ON DELETE ${r.onDelete};`
          );
        }
      }
    }
  }
  if (fkOps.length > 0) {
    stmts.push(`-- Foreign Key changes\n${fkOps.join('\n')}`);
  }

  // 4. Dropped tables
  const dropped = baseModel.tables.filter(t => !targetByName.has(t.name.toLowerCase()));
  if (dropped.length > 0) {
    tablesRemoved = dropped.length;
    stmts.push(
      `-- Dropped Tables (${dropped.length})\n` +
      dropped.map(t => `DROP TABLE IF EXISTS ${qualifiedName(t, dialect)};`).join('\n')
    );
  }

  const hasChanges = stmts.length > 0;
  return {
    hasChanges,
    summary: { tablesAdded, tablesRemoved, tablesModified, relationsChanged },
    alterSql: hasChanges ? stmts.join('\n\n') : '-- No structural differences between schemas',
  };
}

/** Creates a Many-to-Many (N:M) junction table linking two existing tables with a composite PK and two CASCADE FKs. */
export function createManyToManyJunction(
  model: DbSchemaModel,
  tableAId: string,
  tableBId: string,
  customName?: string,
  includeCreatedAt = true
): DbSchemaModel {
  const tableA = model.tables.find(t => t.id === tableAId);
  const tableB = model.tables.find(t => t.id === tableBId);
  if (!tableA || !tableB) return model;

  const pkA = tableA.columns.find(c => c.primaryKey) ?? tableA.columns[0];
  const pkB = tableB.columns.find(c => c.primaryKey) ?? tableB.columns[0];
  if (!pkA || !pkB) return model;

  const junctionName = (customName?.trim() || `${tableA.name}_${tableB.name}`).replace(/\s+/g, '_');
  const colAId = nextDesignerId('col');
  const colBId = nextDesignerId('col');
  const colAName = `${tableA.name}_${pkA.name}`;
  const colBName = tableB.id === tableA.id ? `related_${tableB.name}_${pkB.name}` : `${tableB.name}_${pkB.name}`;

  const columns: DbColumn[] = [
    { id: colAId, name: colAName, type: pkA.type, length: pkA.length, nullable: false, primaryKey: true, unique: false, autoIncrement: false },
    { id: colBId, name: colBName, type: pkB.type, length: pkB.length, nullable: false, primaryKey: true, unique: false, autoIncrement: false },
  ];
  if (includeCreatedAt) {
    columns.push({
      id: nextDesignerId('col'),
      name: 'created_at',
      type: 'TIMESTAMPTZ',
      nullable: false,
      primaryKey: false,
      unique: false,
      autoIncrement: false,
      defaultValue: 'CURRENT_TIMESTAMP',
    });
  }

  const jId = nextDesignerId('tbl');
  const newTable: DbTable = {
    id: jId,
    name: junctionName,
    schema: tableA.schema,
    x: Math.round((tableA.x + tableB.x) / 2),
    y: Math.round((tableA.y + tableB.y) / 2) + 120,
    color: TABLE_ACCENT_COLORS[model.tables.length % TABLE_ACCENT_COLORS.length],
    comment: `Many-to-many junction between ${tableA.name} and ${tableB.name}`,
    columns,
    indexes: [],
  };

  const relA: DbRelation = {
    id: nextDesignerId('rel'),
    name: `fk_${junctionName}_${tableA.name}`,
    fromTableId: jId,
    fromColumnId: colAId,
    toTableId: tableA.id,
    toColumnId: pkA.id,
    cardinality: 'N:1',
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION',
  };
  const relB: DbRelation = {
    id: nextDesignerId('rel'),
    name: `fk_${junctionName}_${tableB.name}`,
    fromTableId: jId,
    fromColumnId: colBId,
    toTableId: tableB.id,
    toColumnId: pkB.id,
    cardinality: 'N:1',
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION',
  };

  return {
    tables: [...model.tables, newTable],
    relations: [...model.relations, relA, relB],
  };
}
