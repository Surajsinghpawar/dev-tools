import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ContextMenuService } from '../shared/context-menu.service';
import { ToolActionsService } from '../shared/tool-actions.service';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SqlInBuilder } from './sql-in/sql-in';
import { SqlParamsTool } from './sql-params/sql-params';
import { formatSql, formatSqlExportString, lintSql, minifySql, removeSqlNoLock, repairWrappedSql } from './sql-formatter.util';
import * as spDapperUtil from './sql-sp-dapper/sql-sp-dapper.util';
import * as sqlToolsUtil from './sql-tools.util';
import { bindSqlParameters, buildSqlInClause, extractSqlParameters, generateSqlFromJson } from './sql-tools.util';
import { defaultConnConfig, generateConnectionStrings, parseConnectionString } from './sql-conn/sql-conn.util';
import { ddlToModel } from './sql-ddl-model/sql-ddl-model.util';

describe('sql-formatter.util', () => {
  it('formats SELECT/JOIN/WHERE/CASE statements while preserving literals and comments', () => {
    const raw = `select u.id, u.name, case when u.age >= 18 then 'adult -- not comment' else 'minor' end as grp from users u left join orders o on o.user_id = u.id and o.status = 'select from' where u.active = true and u.id in (1, 2, 3) order by u.id desc;`;
    const formatted = formatSql(raw, { keywordCase: 'upper', indent: '2' });

    expect(formatted).toContain('SELECT');
    expect(formatted).toContain('FROM users u');
    expect(formatted).toContain('  LEFT JOIN orders o');
    expect(formatted).toContain(`'adult -- not comment'`);
    expect(formatted).toContain(`'select from'`);
    expect(formatted).toContain('IN (1, 2, 3)');
  });

  it('minifies multi-line SQL safely by removing line comments', () => {
    const raw = `-- header comment\nSELECT id, -- inline note\n  name\nFROM users\nWHERE id = 1;`;
    expect(minifySql(raw, 'upper')).toBe('SELECT id, name FROM users WHERE id = 1;');
  });

  it('formats CREATE TABLE DDL with indented column definitions', () => {
    const raw = `create table users (id int primary key, email varchar(255) not null, created_at timestamptz);`;
    const formatted = formatSql(raw, { keywordCase: 'upper', indent: '2' });
    expect(formatted).toContain('CREATE TABLE users (');
    expect(formatted).toContain('  id INT PRIMARY KEY,');
    expect(formatted).toContain('  email VARCHAR(255) NOT NULL,');
  });

  it('formats consecutive DECLARE and stored procedure statements without semicolons', () => {
    const declares = formatSql(`DECLARE @UnitPrice DECIMAL(10, 2) DECLARE @CurrentStock INT;`, {
      keywordCase: 'upper',
      indent: '2',
    });
    expect(declares).toBe(`DECLARE @UnitPrice DECIMAL(10, 2)\nDECLARE @CurrentStock INT;`);

    const sp = formatSql(
      `create procedure dbo.UpdateStock @Id int as begin declare @UnitPrice decimal(10, 2) declare @CurrentStock int select @UnitPrice = Price from Products where Id = @Id if @CurrentStock > 0 begin set @CurrentStock = @CurrentStock - 1 print 'Updated' end else begin throw 50000, 'Out', 1 end return @CurrentStock end`,
      { keywordCase: 'upper', indent: '2' }
    );
    expect(sp).toBe([
      'CREATE PROCEDURE dbo.UpdateStock @Id INT AS',
      'BEGIN',
      '  DECLARE @UnitPrice DECIMAL(10, 2)',
      '  DECLARE @CurrentStock INT',
      '  SELECT @UnitPrice = Price',
      '  FROM Products',
      '  WHERE Id = @Id',
      '  IF @CurrentStock > 0',
      '  BEGIN',
      '    SET @CurrentStock = @CurrentStock - 1',
      "    PRINT 'Updated'",
      '  END',
      '  ELSE',
      '  BEGIN',
      "    THROW 50000, 'Out', 1",
      '  END',
      '  RETURN @CurrentStock',
      'END',
    ].join('\n'));
  });

  it('preserves T-SQL temp tables, @@globals, N-strings, +=, WITH (NOLOCK), TRY/CATCH, and GO', () => {
    const raw = `drop procedure if exists dbo.SyncOrders go create table #Tmp (Id int) insert into #Tmp (Id) select o.Id from dbo.Orders o with (nolock) where o.Note = N'ok' begin try set @Cnt += 1 if @@ROWCOUNT = 0 print N'none' end try begin catch throw end catch`;
    const formatted = formatSql(raw, { keywordCase: 'upper', indent: '2' });

    expect(formatted).toContain('DROP PROCEDURE IF EXISTS dbo.SyncOrders');
    expect(formatted).toContain('GO');
    expect(formatted).toContain('CREATE TABLE #Tmp (\n  Id INT\n)');
    expect(formatted).toContain('INSERT INTO #Tmp (Id)');
    expect(formatted).toContain('FROM dbo.Orders o WITH (NOLOCK)');
    expect(formatted).toContain("WHERE o.Note = N'ok'");
    expect(formatted).toContain('BEGIN TRY');
    expect(formatted).toContain('  SET @Cnt += 1');
    expect(formatted).toContain('  IF @@ROWCOUNT = 0');
    expect(formatted).toContain("  PRINT N'none'");
    expect(formatted).toContain('END TRY');
    expect(formatted).toContain('BEGIN CATCH');
    expect(formatted).toContain('  THROW');
    expect(formatted).toContain('END CATCH');
  });

  it('supports Functions casing, 1st-column newline alignment, comma-first, and maxLineWidth', () => {
    const sql = 'SELECT o.id, count(o.id), sum(o.total) FROM orders o WHERE o.id IN (1, 2, 3);';
    const upperFn = formatSql(sql, {
      keywordCase: 'upper',
      functionCase: 'lower',
      indent: '2',
      firstColumnOnNewLine: true,
      commaFirst: true,
    });
    expect(upperFn).toContain('SELECT\n  o.id\n  , count(o.id)\n  , sum(o.total)\nFROM orders o');

    const withUpperFn = formatSql('select count(id), sum(amt) from t;', {
      keywordCase: 'upper',
      functionCase: 'upper',
      indent: '2',
      firstColumnOnNewLine: true,
    });
    expect(withUpperFn).toBe('SELECT\n  COUNT(id),\n  SUM(amt)\nFROM t;');
  });

  it('reports line numbers in lintSql, strips NOLOCK safely, and formats developer string exports', () => {
    const sample = "SELECT *\nFROM dbo.Orders WITH (NOLOCK)\nWHERE note = 'with (nolock)';\nDELETE FROM dbo.Temp;";
    const warnings = lintSql(sample);
    expect(warnings.find(w => w.rule === 'select-star')?.line).toBe(1);
    expect(warnings.find(w => w.rule === 'nolock')?.line).toBe(2);
    expect(warnings.find(w => w.rule === 'delete-no-where')?.line).toBe(4);

    const cleaned = removeSqlNoLock(sample);
    expect(cleaned).not.toContain('WITH (NOLOCK)');
    expect(cleaned).toContain("'with (nolock)'");

    expect(formatSqlExportString('SELECT "a"\nFROM t', 'csharp-verbatim')).toBe('@"SELECT ""a""\nFROM t"');
    expect(formatSqlExportString('SELECT "a"', 'csharp-raw')).toBe('"""\nSELECT "a"\n"""');
    expect(formatSqlExportString('SELECT `${x}`', 'js-template')).toBe('`SELECT \\`\\${x}\\``');
    expect(formatSqlExportString('SELECT\n1', 'json-string')).toBe('"SELECT\\n1"');
  });
});

describe('sql-tools.util', () => {
  it('builds deduplicated and chunked IN clauses cleanly', () => {
    const res = buildSqlInClause('10\n20\n10\n30\n40\n50', {
      valueMode: 'auto',
      outputMode: 'in',
      multiline: false,
      deduplicate: true,
      columnName: 'user_id',
      chunkSize: 2,
    });
    expect(res.totalParsed).toBe(6);
    expect(res.uniqueCount).toBe(5);
    expect(res.duplicatesRemoved).toBe(1);
    expect(res.chunkCount).toBe(3);
    expect(res.sql).toContain('user_id IN (10, 20)');
    expect(res.sql).toContain('OR user_id IN (30, 40)');
    expect(res.sql).toContain('OR user_id IN (50)');
  });

  it('generates PostgreSQL CREATE TABLE + batched INSERT from JSON array', () => {
    const sql = generateSqlFromJson(
      JSON.stringify([
        { id: 1, name: "O'Connor", ok: true, payload: { a: 1 } },
        { id: 2, name: 'Lee', ok: null, payload: { a: 2 } },
      ]),
      { dialect: 'postgres', tableName: 'accounts', mode: 'both', batchInsert: true }
    );
    expect(sql).toContain('CREATE TABLE "accounts"');
    expect(sql).toContain('"id" INT NOT NULL');
    expect(sql).toContain('"ok" BOOLEAN');
    expect(sql).toContain('"payload" JSONB NOT NULL');
    expect(sql).toContain(`'O''Connor'`);
    expect(sql).toContain('TRUE');
    expect(sql).toContain('NULL');
  });

  it('generates dialect-specific UPDATE statements', () => {
    const sql = generateSqlFromJson(
      JSON.stringify([{ id: 7, status: 'closed' }]),
      { dialect: 'tsql', tableName: 'tickets', mode: 'update', batchInsert: false, whereKey: 'id' }
    );
    expect(sql).toBe(`UPDATE [tickets] SET [status] = 'closed' WHERE [id] = 7;`);
  });

  it('extracts and binds named and positional SQL parameters without touching strings', () => {
    const sql = `SELECT * FROM logs WHERE msg = '@ignore' AND org = @orgId AND level = :level AND code = $1`;
    expect(extractSqlParameters(sql)).toEqual(['@orgId', ':level', '$1']);

    const named = bindSqlParameters(
      `SELECT * FROM users WHERE literal = '@org' AND org = @org AND active = @active`,
      JSON.stringify({ org: "acme's", active: true }),
      'postgres'
    );
    expect(named.boundCount).toBe(2);
    expect(named.missing).toEqual([]);
    expect(named.boundSql).toBe(`SELECT * FROM users WHERE literal = '@org' AND org = 'acme''s' AND active = TRUE`);

    const positional = bindSqlParameters(`SELECT * FROM t WHERE a = $1 AND b = $2`, '[10, "hi"]', 'postgres');
    expect(positional.boundSql).toBe(`SELECT * FROM t WHERE a = 10 AND b = 'hi'`);
  });
});

describe('syntaxHighlight sql & connstr', () => {
  const pipe = new SyntaxHighlightPipe();

  it('tokenizes SQL keywords, identifiers, types, params, and literals distinctly', () => {
    const tokens = pipe.transform(`SELECT [OrderId], u.email, COUNT(u.id), CAST(1 AS INT) FROM [dbo].[Orders] WHERE @id = 'abc' -- note`, 'sql');
    expect(tokens.some(t => t.type === 'keyword' && t.text === 'SELECT')).toBe(true);
    expect(tokens.some(t => t.type === 'property' && t.text === '[OrderId]')).toBe(true);
    expect(tokens.some(t => t.type === 'property' && t.text === 'email')).toBe(true);
    expect(tokens.some(t => t.type === 'function' && t.text === 'COUNT')).toBe(true);
    expect(tokens.some(t => t.type === 'type' && t.text === 'INT')).toBe(true);
    expect(tokens.some(t => t.type === 'param' && t.text === '@id')).toBe(true);
    expect(tokens.some(t => t.type === 'string' && t.text === `'abc'`)).toBe(true);
    expect(tokens.some(t => t.type === 'comment' && t.text === '-- note')).toBe(true);
  });

  it('tokenizes Key=Value and URI connection strings with distinct key and value colors', () => {
    const adoTokens = pipe.transform('Server=localhost,1433;Database=AppDb;Encrypt=True;', 'connstr');
    expect(adoTokens.some(t => t.type === 'property' && t.text === 'Server')).toBe(true);
    expect(adoTokens.some(t => t.type === 'boolean' && t.text === 'True')).toBe(true);

    const uriTokens = pipe.transform('postgresql://alice:secret@db.internal:5432/app?sslmode=require', 'connstr');
    expect(uriTokens.some(t => t.type === 'keyword' && t.text === 'postgresql://')).toBe(true);
    expect(uriTokens.some(t => t.type === 'number' && t.text === '5432')).toBe(true);
    expect(uriTokens.some(t => t.type === 'property' && t.text === 'sslmode')).toBe(true);
  });
});

describe('sql-conn.util', () => {
  it('defaults to SQL Server and generates ADO.NET, ODBC, JDBC, URI, and appsettings outputs', () => {
    const cfg = defaultConnConfig();
    expect(cfg.provider).toBe('sqlserver');
    const outputs = generateConnectionStrings(cfg);
    expect(outputs.find(o => o.id === 'ado')?.value).toContain('Server=localhost,1433;Database=AppDb;User Id=sa;');
    expect(outputs.find(o => o.id === 'odbc')?.value).toContain('ODBC Driver 18 for SQL Server');
    expect(outputs.find(o => o.id === 'jdbc')?.value).toContain('jdbc:sqlserver://localhost:1433');
    expect(outputs.find(o => o.id === 'appsettings')?.value).toContain('"ConnectionStrings"');
  });

  it('generates and parses all other database providers cleanly', () => {
    const pg = generateConnectionStrings(defaultConnConfig('postgres'));
    expect(pg.find(o => o.id === 'uri')?.value).toContain('postgresql://postgres:');

    const mongo = generateConnectionStrings({ ...defaultConnConfig('mongodb'), srv: true, host: 'cluster0.mongodb.net' });
    expect(mongo.find(o => o.id === 'uri')?.value).toContain('mongodb+srv://');

    const redis = generateConnectionStrings({ ...defaultConnConfig('redis'), ssl: 'require', password: 'pw' });
    expect(redis.find(o => o.id === 'uri')?.value).toContain('rediss://');

    const parsedSql = parseConnectionString('Server=tcp:myserver.database.windows.net,1433;Initial Catalog=Sales;User Id=admin;Password=Pass!;Encrypt=True;TrustServerCertificate=False;');
    expect(parsedSql.provider).toBe('sqlserver');
    expect(parsedSql.host).toBe('myserver.database.windows.net');
    expect(parsedSql.database).toBe('Sales');
    expect(parsedSql.trustCert).toBe(false);

    const parsedPg = parseConnectionString('postgresql://appuser:s3cr3t@pg.local:5433/prod?sslmode=verify-full');
    expect(parsedPg.provider).toBe('postgres');
    expect(parsedPg.port).toBe('5433');
    expect(parsedPg.ssl).toBe('verify-full');
  });
});

describe('sql-ddl-model.util', () => {
  it('converts T-SQL CREATE TABLE DDL to C#, TypeScript, and JSON', () => {
    const ddl = `CREATE TABLE [dbo].[Orders] (
      [OrderId] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
      [Total] DECIMAL(18, 2) NOT NULL,
      [IsPaid] BIT NOT NULL,
      [Notes] NVARCHAR(MAX) NULL,
      [CreatedAt] DATETIMEOFFSET NOT NULL
    );`;
    const cs = ddlToModel(ddl, 'csharp', 'App.Entities');
    expect(cs).toContain('namespace App.Entities;');
    expect(cs).toContain('public Guid OrderId { get; set; }');
    expect(cs).toContain('public decimal Total { get; set; }');
    expect(cs).toContain('public string? Notes { get; set; }');
    expect(cs).toContain('public DateTimeOffset CreatedAt { get; set; }');

    const ts = ddlToModel(ddl, 'typescript');
    expect(ts).toContain('export interface Orders');
    expect(ts).toContain('notes?: string | null;');

    const json = JSON.parse(ddlToModel(ddl, 'json'));
    expect(json.IsPaid).toBe(true);
    expect(typeof json.Total).toBe('number');
  });
});

describe('stored procedure formatting and wrapped token repair', () => {
  it('repairs hard-wrapped usp_getTimesheetManagerEmployees chunks and formats cleanly', () => {
    const wrappedSp = [
      "CREATE Procedure usp_getTimesheetManagerEmployees (                   @loggedInUserId int               )               AS               BEGIN                   DROP TABLE IF EXISTS #tempManagerReportees;                                  DECLARE @devTeamI",
      "ds varchar(max) = '',                           @isUserRoleAllowed bit = 0;                                   IF EXISTS (                       SELECT sysRoleId                       FROM mstEmployee me                       INNER JOIN mstRole mr ON me.sy",
      "sRoleId = mr.roleId                       WHERE empId = @loggedInUserId AND mr.roleCode NOT IN (105, 107)                   )                       SET @isUserRoleAllowed = 1;                   ELSE                       SET @isUserRoleAllowed = 0;",
      "                                  SELECT empId                    INTO #tempManagerReportees                   FROM dbo.udf_myEnggTeamMembers(@loggedInUserId, 'B');                                   SELECT           x.empId,           x.EmployeeFullName + CASE",
      "                                  WHEN elh.taskName IS NOT NULL                                    THEN ' [' + elh.taskName + ']'                                   ELSE ''                                END AS EmployeeFullName,           x.defaultBuId,",
      "        x.contractHrs,           x.defaultEnggTeamId,           x.defaultEnggTeamMapId,       CAST(x.lastWorkingDate AS DATE) as lastWorkingDate   FROM       (           SELECT               me.empId,               me.EmployeeFullName,               ISNUL",
      "L(mb.BuId, 0) AS defaultBuId,               CASE                   WHEN me.contractHrs > 0 THEN me.contractHrs                   WHEN etf.contractHrs > 0 THEN etf.contractHrs                   ELSE 40               END AS contractHrs,               ISNULL",
      "(me.defaultFunctionalTeamId, 0) AS defaultEnggTeamId,               ISNULL(mem.mapEnggTeamMemberId, 0) AS defaultEnggTeamMapId,           leh.toDate as lastWorkingDate       FROM mstEmployee me           INNER JOIN #tempManagerReportees temEmp",
      "               ON temEmp.empId = me.empId           LEFT JOIN mapEnggTeamMember mem               ON mem.empId = me.empId               AND mem.enggTeamId = me.defaultFunctionalTeamId               AND mem.isDeleted = 0           LEFT JOIN MapEmployeeBu mb",
      "               ON mb.EmployeeId = me.empId               AND mb.IsDefault = 1               AND mb.isDeleted = 0           LEFT JOIN mstEnggTeam etf               ON etf.enggTeamId = me.defaultFunctionalTeamId         LEFT JOIN tblEmployeeLeaveHistory leh         ON",
      "leh.EmpId = me.EmpId         AND leh.IsDeleted = 0         AND leh.IsActive = 1         AND leh.StatusCode = 101         AND leh.LeaveTypeId IN         (             SELECT TaskId             FROM mstTask             WHERE TaskName IN ('Retirement', 'Ter",
      "mination')         )       WHERE @isUserRoleAllowed = 1             AND me.isActive = 1             AND me.isDeleted = 0                  UNION                  SELECT               me.empId,               me.EmployeeFullName,               ISNULL(mb.BuId",
      ", 0) AS defaultBuId,               CASE                   WHEN me.contractHrs > 0 THEN me.contractHrs                   WHEN etf.contractHrs > 0 THEN etf.contractHrs                   ELSE 40               END AS contractHrs,               ISNULL(me.defau",
      "ltFunctionalTeamId, 0) AS defaultEnggTeamId,               ISNULL(mem.mapEnggTeamMemberId, 0) AS defaultEnggTeamMapId,           leh.toDate as lastWorkingDate       FROM mstEmployee me           LEFT JOIN mapEnggTeamMember mem               ON mem.empId =",
      "me.empId               AND mem.enggTeamId = me.defaultFunctionalTeamId               AND mem.isDeleted = 0           LEFT JOIN MapEmployeeBu mb               ON mb.EmployeeId = me.empId               AND mb.IsDefault = 1               AND mb.isDeleted =",
      "0           LEFT JOIN mstEnggTeam etf               ON etf.enggTeamId = me.defaultFunctionalTeamId         LEFT JOIN tblEmployeeLeaveHistory leh         ON leh.EmpId = me.EmpId         AND leh.IsDeleted = 0         AND leh.IsActive = 1         AND leh.Sta",
      "tusCode = 101         AND leh.LeaveTypeId IN         (             SELECT TaskId             FROM mstTask             WHERE TaskName IN ('Retirement', 'Termination')         )       WHERE me.empId = @loggedInUserId       ) x       OUTER APPLY       (",
      "      SELECT TOP 1 *           FROM tblEmployeeLeaveHistory elh      LEFT JOIN mstTask t           ON t.taskId = elh.LeaveTypeId      WHERE elh.empId = x.empId             AND elh.statusCode = 101             AND CAST(ISNULL(elh.toDate, GETDATE()) AS DATE",
      ") >= CAST(GETDATE() AS DATE)          and t.taskName not in ('Termination','Retirement')     ORDER BY elh.toDate DESC, elh.EmployeeLeaveHistoryId DESC       ) elh                order by x.EmployeeFullName                          DROP TABLE IF EXISTS #te",
      "mpManagerReportees;                   DROP TABLE IF EXISTS #AllowedRoleIds;               END"
    ].join('\n\n');

    const repaired = repairWrappedSql(wrappedSp);
    expect(repaired.repairedCount).toBeGreaterThan(0);

    const formatted = formatSql(wrappedSp, {
      keywordCase: 'upper',
      indent: '2'
    });

    // Repaired split tokens
    expect(formatted).toContain('@devTeamIds VARCHAR(MAX)');
    expect(formatted).not.toContain('@devTeamI ds');
    expect(formatted).toContain('me.sysRoleId');
    expect(formatted).toContain('ISNULL(mb.BuId, 0)');
    expect(formatted).toContain("WHERE TaskName IN ('Retirement', 'Termination')");
    expect(formatted).toContain('me.defaultFunctionalTeamId');
    expect(formatted).toContain('leh.StatusCode = 101');
    expect(formatted).toContain('#tempManagerReportees');
    expect(formatted).toContain('ON leh.EmpId = me.EmpId');

    // Structural T-SQL stored procedure formatting
    expect(formatted).toContain('BEGIN');
    expect(formatted).toContain('END');
    expect(formatted).toContain('  DROP TABLE IF EXISTS #tempManagerReportees;');
    expect(formatted).toContain('  IF EXISTS (');
    expect(formatted).toContain('    SELECT sysRoleId');
    expect(formatted).toContain('  SET @isUserRoleAllowed = 1;');
    expect(formatted).toContain('  ELSE');
    expect(formatted).toContain('  SELECT empId');
    expect(formatted).toContain('  INTO #tempManagerReportees');
    expect(formatted).toContain('  FROM (');
    expect(formatted).toContain('OUTER APPLY (');
    expect(formatted).toContain('NOT IN (');
    expect(formatted).toContain('  DROP TABLE IF EXISTS #AllowedRoleIds;');
  });

  it('repairs isolated broken tokens without corrupting multi-line strings or adjacent alias lines', () => {
    const isolated = [
      'SELECT',
      "  'line1",
      "line2' AS multi_text,",
      '  ISNUL',
      'L(u.na',
      'me, @defau',
      'ltVal) AS display_name',
      'FROM #Tmp',
      't',
      'WHERE t.id = @user',
      'Id;'
    ].join('\n');

    const repaired = repairWrappedSql(isolated);
    expect(repaired.sql).toContain("'line1\nline2'");
    expect(repaired.sql).toContain('ISNULL(u.name, @defaultVal)');
    expect(repaired.sql).toContain('FROM #Tmp\nt\nWHERE');
    expect(repaired.sql).toContain('@userId');

    const formatted = formatSql(isolated, { keywordCase: 'upper', indent: '2' });
    expect(formatted).toContain("'line1\nline2'");
    expect(formatted).toContain('ISNULL(u.name, @defaultVal)');
    expect(formatted).toContain('FROM #Tmp t');
    expect(formatted).toContain('WHERE t.id = @userId;');
  });

  it('formats CTE comma transitions and CASE boolean conditions properly', () => {
    const sql = `WITH a AS (SELECT id FROM t1 WHERE active = 1), b AS (SELECT id, CASE WHEN x = 1 AND y = 2 THEN 1 ELSE 0 END AS flag FROM t2) SELECT a.id, b.flag FROM a INNER JOIN b ON a.id = b.id;`;
    const formatted = formatSql(sql, { keywordCase: 'upper', indent: '2' });

    expect(formatted).toContain('WITH a AS (');
    expect(formatted).toContain('),\n  b AS (');
    expect(formatted).toContain('SELECT a.id');
    expect(formatted).toContain('WHEN x = 1 AND y = 2 THEN 1');
  });

  it('extracts/binds wrapped SP parameters while ignoring @@system variables and converts wrapped SP to Dapper', () => {
    const wrappedMiniSp = [
      'CREATE PROCEDURE usp_Demo @devTeamI',
      'ds VARCHAR(MAX), @isAllo',
      'wed BIT = 0 AS BEGIN SELECT @@ROWCOUNT AS rc, * FROM t WHERE id = @devTeamI',
      'ds AND flag = @isAllo',
      'wed; END'
    ].join('\n\n');

    const params = sqlToolsUtil.extractSqlParameters(wrappedMiniSp);
    expect(params).toEqual(['@devTeamIds', '@isAllowed']);

    const bound = sqlToolsUtil.bindSqlParameters(
      'SELECT @@ROWCOUNT AS rc WHERE team = @devTeamI\n\nds AND ok = @isAllo\n\nwed',
      '@devTeamIds=1,2\n@isAllowed=true',
      'tsql'
    );
    expect(bound.boundCount).toBe(2);
    expect(bound.boundSql).toContain('@@ROWCOUNT');
    expect(bound.boundSql).toContain("team = '1,2'");

    const dapper = spDapperUtil.convertStoredProcToDapper(wrappedMiniSp);
    expect(dapper.procName).toBe('usp_Demo');
    expect(dapper.params.length).toBe(2);
    expect(dapper.csharpCode).toContain('devTeamIds');
    expect(dapper.csharpCode).toContain('isAllowed');
  });
});

describe('SQL Param Builder stored procedure (EXEC) and UI workflows', () => {
  it('extracts and binds EXEC sp_test @userId across JSON, relaxed JSON, key=value, DECLARE/SET, and scalar inputs', () => {
    expect(extractSqlParameters('exec sp_test @userId')).toEqual(['@userId']);
    expect(bindSqlParameters('exec sp_test @userId', '{ "userId": 42 }', 'tsql').boundSql).toBe('exec sp_test 42');
    expect(bindSqlParameters('exec sp_test @userId', "{ userId: 42, }", 'tsql').boundSql).toBe('exec sp_test 42');
    expect(bindSqlParameters('exec sp_test @userId', 'userid = 42', 'tsql').boundSql).toBe('exec sp_test 42');
    expect(bindSqlParameters('exec sp_test @userId', 'DECLARE @userId INT = 42;', 'tsql').boundSql).toBe('exec sp_test 42');
    expect(bindSqlParameters('exec sp_test @userId', '42', 'tsql').boundSql).toBe('exec sp_test 42');
  });

  it('handles named EXEC parameters, return codes, literals, and DECLARE without corrupting argument labels', () => {
    expect(extractSqlParameters('EXEC sp_test @userId = 42')).toEqual([]);
    expect(bindSqlParameters('EXEC sp_test @userId = 42', '{ "userId": 99 }', 'tsql').boundSql).toBe('EXEC sp_test @userId = 42');

    expect(extractSqlParameters('EXEC dbo.sp_test @userId = @userId, @status = @status')).toEqual(['@userId', '@status']);
    const namedSp = bindSqlParameters(
      'EXEC dbo.sp_test @userId = @userId, @status = @status',
      "@userId = 7, @status = 'active';",
      'tsql'
    );
    expect(namedSp.boundCount).toBe(2);
    expect(namedSp.missing).toEqual([]);
    expect(namedSp.boundSql).toBe("EXEC dbo.sp_test @userId = 7, @status = 'active'");

    expect(extractSqlParameters('EXEC @rc = dbo.sp_test @userId = @uid')).toEqual(['@uid']);
    expect(bindSqlParameters('EXEC @rc = dbo.sp_test @userId = @uid', 'uid = 5', 'tsql').boundSql).toBe(
      'EXEC @rc = dbo.sp_test @userId = 5'
    );

    const withDecl = bindSqlParameters('DECLARE @userId INT = @uid;\nEXEC sp_test @userId;', '{ "uid": 5, "userId": 9 }', 'tsql');
    expect(withDecl.boundSql).toBe('DECLARE @userId INT = 5;\nEXEC sp_test 9;');
  });

  it('renders inline @userId input in SqlParamsTool when adding exec sp_test @userId and binds typed output', async () => {
    await TestBed.configureTestingModule({
      imports: [SqlParamsTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(SqlParamsTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();

    const sqlEl = fixture.nativeElement.querySelector('pre.editable') as HTMLElement;
    sqlEl.innerText = 'exec sp_test @userId';
    comp.onSqlInput({ target: sqlEl } as unknown as Event);
    await new Promise((r) => setTimeout(r, 15));
    fixture.detectChanges();

    expect(comp.detectedParams()).toEqual(['@userId']);
    expect(comp.paramsInput()).toBe('');

    const paramInput = fixture.nativeElement.querySelector('.param-builder-grid input.param-input') as HTMLInputElement;
    expect(paramInput).toBeTruthy();

    paramInput.value = '42';
    comp.onParamFieldInput('@userId', { target: paramInput } as unknown as Event);
    fixture.detectChanges();

    expect(comp.boundCount()).toBe(1);
    expect(comp.missingParams()).toEqual([]);
    expect(comp.output()).toContain('EXEC sp_test 42');

    comp.setOutputMode('dapper');
    fixture.detectChanges();
    expect(comp.output()).toContain('userId = 42');
    expect(comp.output()).not.toContain('userId = "42"');
  }, 15000);

  it('extracts and updates literal-valued EXEC args like exec sp_test @userID=null, empId=45 on right side', async () => {
    const sql = 'exec sp_test @userID=null, empId=45';
    const inspected = sqlToolsUtil.inspectSqlParameters(sql, true);
    expect(inspected.map(i => i.key)).toEqual(['@userID', 'empId']);
    expect(inspected[0].hasInlineValue).toBe(true);
    expect(inspected[0].defaultValue).toBeNull();
    expect(inspected[1].defaultValue).toBe(45);

    await TestBed.configureTestingModule({
      imports: [SqlParamsTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(SqlParamsTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();

    const sqlEl = fixture.nativeElement.querySelector('pre.editable') as HTMLElement;
    sqlEl.innerText = sql;
    comp.onSqlInput({ target: sqlEl } as unknown as Event);
    await new Promise(r => setTimeout(r, 15));
    fixture.detectChanges();

    expect(comp.detectedParams()).toEqual(['@userID', 'empId']);
    const inputs = Array.from(
      fixture.nativeElement.querySelectorAll('.param-builder-grid input.param-input')
    ) as HTMLInputElement[];
    expect(inputs).toHaveLength(2);
    expect(inputs[0].value).toBe('null');
    expect(inputs[1].value).toBe('45');

    inputs[0].value = '101';
    comp.onParamFieldInput('@userID', { target: inputs[0] } as unknown as Event);
    inputs[1].value = '99';
    comp.onParamFieldInput('empId', { target: inputs[1] } as unknown as Event);
    fixture.detectChanges();

    expect(comp.output()).toContain('@userID = 101');
    expect(comp.output()).toContain('empId = 99');
    expect(comp.boundCount()).toBe(2);
    expect(comp.missingParams()).toEqual([]);
  }, 15000);

  it('generates SQL CREATE TABLE + INSERT from CSV and auto-detects JSON vs CSV in SqlInsert', () => {
    const csv = [
      'id,fullName,is_active,score,joined_at,notes',
      '1,"Ada, Lovelace",true,99.5,2026-01-15T10:30:00Z,',
      '2,Alan Turing,false,88,2026-02-01T12:00:00Z,Pioneer',
    ].join('\n');

    const res = sqlToolsUtil.generateSqlFromStructuredInput(csv, {
      dialect: 'postgres',
      tableName: 'scientists',
      mode: 'both',
      batchInsert: true,
      snakeCaseColumns: true,
      inputFormat: 'auto',
      delimiter: 'auto',
    });

    expect(res.detectedFormat).toBe('csv');
    expect(res.rowCount).toBe(2);
    expect(res.sql).toContain('CREATE TABLE "scientists"');
    expect(res.sql).toContain('"full_name" VARCHAR(100) NOT NULL');
    expect(res.sql).toContain('"is_active" BOOLEAN NOT NULL');
    expect(res.sql).toContain('"score" DOUBLE PRECISION NOT NULL');
    expect(res.sql).toContain('"joined_at" TIMESTAMPTZ NOT NULL');
    expect(res.sql).toContain('"notes" VARCHAR(100)');
    expect(res.sql).not.toContain('"notes" VARCHAR(100) NOT NULL');
    expect(res.sql).toContain(`(1, 'Ada, Lovelace', TRUE, 99.5, '2026-01-15T10:30:00Z', NULL)`);
  });

  it('supports both per-row tuples and single-row tuple in VALUES mode (util + SqlInBuilder)', async () => {
    const raw = 'sdasda,asd,asda,asdd';

    const rowsRes = buildSqlInClause(raw, {
      valueMode: 'auto',
      outputMode: 'values',
      valuesLayout: 'rows',
      multiline: false,
      deduplicate: true,
    });
    expect(rowsRes.sql).toBe(`VALUES ('sdasda'), ('asd'), ('asda'), ('asdd')`);

    const singleTupleRes = buildSqlInClause(raw, {
      valueMode: 'auto',
      outputMode: 'values',
      valuesLayout: 'tuple',
      multiline: false,
      deduplicate: true,
    });
    expect(singleTupleRes.sql).toBe(`VALUES ('sdasda', 'asd', 'asda', 'asdd')`);

    const multilineTupleRes = buildSqlInClause(raw, {
      valueMode: 'auto',
      outputMode: 'values',
      valuesLayout: 'tuple',
      multiline: true,
      deduplicate: true,
      valuesAlias: 'v(a, b, c, d)',
    });
    expect(multilineTupleRes.sql).toBe(`(VALUES (\n  'sdasda',\n  'asd',\n  'asda',\n  'asdd'\n)) AS v(a, b, c, d)`);

    await TestBed.configureTestingModule({
      imports: [SqlInBuilder],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(SqlInBuilder);
    const comp = fixture.componentInstance;
    comp.onPanelPaste(raw);
    comp.setOutputMode('values');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const singleBtn = Array.from(host.querySelectorAll('button')).find(b =>
      b.textContent?.includes("Single ('a', 'b')")
    ) as HTMLButtonElement | undefined;
    expect(singleBtn).toBeTruthy();
    singleBtn!.click();
    fixture.detectChanges();

    expect(comp.output()).toBe(`VALUES ('sdasda', 'asd', 'asda', 'asdd')`);

    // Multi-row CSV input with INSERT INTO table wrapper
    const multiRowRes = buildSqlInClause('101,Alice,42\n102,Bob,99\n101,Alice,42', {
      valueMode: 'auto',
      outputMode: 'values',
      valuesLayout: 'multi-row',
      multiline: false,
      deduplicate: true,
      insertTable: 'dbo.users',
      columnName: 'id, name, score',
    });
    expect(multiRowRes.duplicatesRemoved).toBe(1);
    expect(multiRowRes.sql).toBe(`INSERT INTO dbo.users (id, name, score)\nVALUES (101, 'Alice', 42), (102, 'Bob', 99);`);

    // ToolActionsService registers Ctrl+K actions & ContextMenuService opens on <pre>
    const actions = TestBed.inject(ToolActionsService).getActiveActions();
    expect(actions.some(a => a.id === 'values-single')).toBe(true);
    expect(actions.some(a => a.id === 'values-multi-row')).toBe(true);

    const preEl = host.querySelector('pre') as HTMLElement;
    preEl.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 80, clientY: 80 }));
    const ctxMenu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(ctxMenu?.textContent).toContain("VALUES Single Row ('a', 'b')");
    expect(ctxMenu?.textContent).toContain('VALUES Multi-Row CSV');
    TestBed.inject(ContextMenuService).close();
  }, 15000);
});
