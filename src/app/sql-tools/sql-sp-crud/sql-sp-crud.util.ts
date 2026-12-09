import { quoteIdentifierByDialect, SQL_DIALECT_MAP, SqlDialect } from '../sql-dialect.registry';
import { parseCreateTableDdl } from '../sql-ddl-model/sql-ddl-model.util';

export const SAMPLE_CRUD_DDL = `CREATE TABLE dbo.Products (
  ProductId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  Sku NVARCHAR(40) NOT NULL,
  Title NVARCHAR(150) NOT NULL,
  UnitPrice DECIMAL(18, 2) NOT NULL,
  IsDeleted BIT NOT NULL
);`;

export function generateStoredProcedureCrud(ddl: string, dialect: SqlDialect): string {
  const { tableName, columns } = parseCreateTableDdl(ddl);
  const cleanName = tableName.replace(/[^A-Za-z0-9_]/g, '');
  const meta = SQL_DIALECT_MAP[dialect] ?? SQL_DIALECT_MAP.tsql;
  const qTbl = quoteIdentifierByDialect(tableName, dialect);
  const pk = columns.find(c => c.isPrimaryKey) ?? columns[0];
  const nonPk = columns.filter(c => c.name !== pk.name);
  const qCols = columns.map(c => quoteIdentifierByDialect(c.name, dialect));
  const qNonPk = nonPk.map(c => quoteIdentifierByDialect(c.name, dialect));
  const qPk = quoteIdentifierByDialect(pk.name, dialect);

  if (dialect === 'postgres') {
    const fnInParams = nonPk.map(c => `p_${c.name.toLowerCase()} ${c.sqlType}`).join(', ');
    const setList = qNonPk.map((q, i) => `${q} = p_${nonPk[i].name.toLowerCase()}`).join(', ');
    return [
      `-- PostgreSQL Functions for ${cleanName}`,
      `CREATE OR REPLACE FUNCTION fn_${cleanName.toLowerCase()}_get_by_id(p_id ${pk.sqlType})`,
      `RETURNS SETOF ${qTbl} LANGUAGE sql AS $$`,
      `  SELECT ${qCols.join(', ')} FROM ${qTbl} WHERE ${qPk} = p_id;`,
      `$$;`,
      '',
      `CREATE OR REPLACE FUNCTION fn_${cleanName.toLowerCase()}_upsert(p_id ${pk.sqlType}, ${fnInParams})`,
      `RETURNS ${pk.sqlType} LANGUAGE plpgsql AS $$`,
      `DECLARE v_id ${pk.sqlType};`,
      `BEGIN`,
      `  INSERT INTO ${qTbl} (${qPk}, ${qNonPk.join(', ')})`,
      `  VALUES (p_id, ${nonPk.map(c => `p_${c.name.toLowerCase()}`).join(', ')})`,
      `  ON CONFLICT (${qPk}) DO UPDATE SET ${setList}`,
      `  RETURNING ${qPk} INTO v_id;`,
      `  RETURN v_id;`,
      `END; $$;`,
      '',
      `CREATE OR REPLACE FUNCTION fn_${cleanName.toLowerCase()}_delete(p_id ${pk.sqlType})`,
      `RETURNS VOID LANGUAGE sql AS $$`,
      `  DELETE FROM ${qTbl} WHERE ${qPk} = p_id;`,
      `$$;`,
    ].join('\n');
  }

  if (dialect === 'mysql' || dialect === 'mariadb') {
    const pNonPk = nonPk.map(c => `IN p_${c.name} ${c.sqlType}`).join(',\n  ');
    const setList = qNonPk.map((q, i) => `${q} = p_${nonPk[i].name}`).join(', ');
    return [
      `-- ${meta.label} CRUD Stored Procedures for ${cleanName}`,
      `DELIMITER //`,
      `CREATE PROCEDURE sp_${cleanName}_GetById(IN p_${pk.name} ${pk.sqlType})`,
      `BEGIN`,
      `  SELECT ${qCols.join(', ')} FROM ${qTbl} WHERE ${qPk} = p_${pk.name};`,
      `END //`,
      '',
      `CREATE PROCEDURE sp_${cleanName}_Insert(\n  ${pNonPk}\n)`,
      `BEGIN`,
      `  INSERT INTO ${qTbl} (${qNonPk.join(', ')}) VALUES (${nonPk.map(c => `p_${c.name}`).join(', ')});`,
      `  SELECT LAST_INSERT_ID() AS NewId;`,
      `END //`,
      '',
      `CREATE PROCEDURE sp_${cleanName}_Update(\n  IN p_${pk.name} ${pk.sqlType},\n  ${pNonPk}\n)`,
      `BEGIN`,
      `  UPDATE ${qTbl} SET ${setList} WHERE ${qPk} = p_${pk.name};`,
      `END //`,
      '',
      `CREATE PROCEDURE sp_${cleanName}_Delete(IN p_${pk.name} ${pk.sqlType})`,
      `BEGIN`,
      `  DELETE FROM ${qTbl} WHERE ${qPk} = p_${pk.name};`,
      `END //`,
      `DELIMITER ;`,
    ].join('\n');
  }

  if (dialect === 'oracle') {
    const pNonPk = nonPk.map(c => `p_${c.name} IN ${c.sqlType}`).join(',\n  ');
    const setList = qNonPk.map((q, i) => `${q} = p_${nonPk[i].name}`).join(', ');
    return [
      `-- Oracle PL/SQL CRUD Procedures for ${cleanName}`,
      `CREATE OR REPLACE PROCEDURE sp_${cleanName}_GetById(p_${pk.name} IN ${pk.sqlType}, p_cursor OUT SYS_REFCURSOR) AS`,
      `BEGIN`,
      `  OPEN p_cursor FOR SELECT ${qCols.join(', ')} FROM ${qTbl} WHERE ${qPk} = p_${pk.name};`,
      `END sp_${cleanName}_GetById;`,
      `/`,
      '',
      `CREATE OR REPLACE PROCEDURE sp_${cleanName}_Update(p_${pk.name} IN ${pk.sqlType}, ${pNonPk}) AS`,
      `BEGIN`,
      `  UPDATE ${qTbl} SET ${setList} WHERE ${qPk} = p_${pk.name};`,
      `END sp_${cleanName}_Update;`,
      `/`,
      '',
      `CREATE OR REPLACE PROCEDURE sp_${cleanName}_Delete(p_${pk.name} IN ${pk.sqlType}) AS`,
      `BEGIN`,
      `  DELETE FROM ${qTbl} WHERE ${qPk} = p_${pk.name};`,
      `END sp_${cleanName}_Delete;`,
      `/`,
    ].join('\n');
  }

  // Default: SQL Server T-SQL (also fallback readable DDL for SQLite/Snowflake/BigQuery)
  const pNonPk = nonPk.map(c => `  @${c.name} ${c.sqlType}`).join(',\n');
  const setList = qNonPk.map((q, i) => `    ${q} = @${nonPk[i].name}`).join(',\n');
  return [
    `-- T-SQL CRUD Stored Procedures for ${cleanName}`,
    `CREATE OR ALTER PROCEDURE [dbo].[usp_${cleanName}_GetById]`,
    `  @${pk.name} ${pk.sqlType}`,
    `AS`,
    `BEGIN`,
    `  SET NOCOUNT ON;`,
    `  SELECT ${qCols.join(', ')} FROM ${qTbl} WHERE ${qPk} = @${pk.name};`,
    `END;`,
    `GO`,
    '',
    `CREATE OR ALTER PROCEDURE [dbo].[usp_${cleanName}_Insert]`,
    pNonPk,
    `AS`,
    `BEGIN`,
    `  SET NOCOUNT ON;`,
    `  INSERT INTO ${qTbl} (${qNonPk.join(', ')})`,
    `  VALUES (${nonPk.map(c => `@${c.name}`).join(', ')});`,
    `  SELECT SCOPE_IDENTITY() AS NewId;`,
    `END;`,
    `GO`,
    '',
    `CREATE OR ALTER PROCEDURE [dbo].[usp_${cleanName}_Update]`,
    `  @${pk.name} ${pk.sqlType},`,
    pNonPk,
    `AS`,
    `BEGIN`,
    `  SET NOCOUNT ON;`,
    `  UPDATE ${qTbl}`,
    `  SET`,
    setList,
    `  WHERE ${qPk} = @${pk.name};`,
    `END;`,
    `GO`,
    '',
    `CREATE OR ALTER PROCEDURE [dbo].[usp_${cleanName}_Delete]`,
    `  @${pk.name} ${pk.sqlType}`,
    `AS`,
    `BEGIN`,
    `  SET NOCOUNT ON;`,
    `  DELETE FROM ${qTbl} WHERE ${qPk} = @${pk.name};`,
    `END;`,
    `GO`,
  ].join('\n');
}
