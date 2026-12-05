import '@angular/compiler';
import { describe, expect, it } from 'vitest';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { formatSql, formatSqlExportString, lintSql, minifySql, removeSqlNoLock } from './sql-formatter.util';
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
