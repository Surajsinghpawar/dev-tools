import { describe, expect, it } from 'vitest';
import {
  createSampleDbSchema,
  detectManyToManyTables,
  generateDbSchemaDdl,
  parseSqlDdlToAst,
  parseSqlDdlToSchema,
} from './db-schema.util';
import { tokenizeSql } from './sql-tokenizer';

describe('SQL Tokenizer, AST Parser & Dialect Adapters', () => {
  it('tokenizes SSMS brackets, escapes, N-strings, dollar-quotes, comments, and line numbers accurately', () => {
    const sql = `-- leading comment
/* multi-line
   block comment */
CREATE TABLE [dbo].[Order]]Details] (
  [User Name] [nvarchar](200) DEFAULT N'O''Reilly',
  [Notes] TEXT
);
SELECT $$hello; /* not comment */$$;`;

    const { tokens } = tokenizeSql(sql);
    const tblIdent = tokens.find(t => t.kind === 'identifier' && t.value.includes('Details'));
    expect(tblIdent?.value).toBe('Order]Details');
    expect(tblIdent?.line).toBe(4);

    const colIdent = tokens.find(t => t.kind === 'identifier' && t.value === 'User Name');
    expect(colIdent?.line).toBe(5);

    const nStr = tokens.find(t => t.kind === 'string' && t.isUnicodeString);
    expect(nStr?.value).toBe("O'Reilly");

    const dollarStr = tokens.find(t => t.kind === 'string' && !t.isUnicodeString);
    expect(dollarStr?.value).toBe('hello; /* not comment */');
  });

  it('parses the real-world SSMS T-SQL export patterns ([int], COLLATE, CLUSTERED, WITH, computed cols, INCLUDE indexes, ALTER DEFAULT/FK)', () => {
    const ssmsDdl = `
/****** Object:  Table [dbo].[ERPConfig_DefaultProductFamily]    Script Date: 07-Dec-26 5:30:10 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[ERPConfig_DefaultProductFamily](
	[ID] [int] IDENTITY(1,1) NOT NULL,
	[snowflakeBranchCode] [nvarchar](200) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
	[Branchid] [int] NULL,
	[ProductFamilyId] [int] NULL,
	[lobid] [int] NULL,
	[Bucode] [nvarchar](400) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
	[CreatedBy] [int] NULL,
	[CreatedDate] [date] NULL,
PRIMARY KEY CLUSTERED
(
	[ID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
CREATE TABLE [dbo].[mapBusinessUnitBranch](
	[buBranchId] [int] IDENTITY(1,1) NOT NULL,
	[buId] [int] NOT NULL,
	[branchId] [int] NULL,
	[isDefault] [bit] NULL,
	[isDeleted] [bit] NULL,
	[Rate] [decimal](5, 2) NOT NULL,
	[Notes] [nvarchar](max) NULL,
	[ComputedMonth] AS (datepart(month,[CreatedDate])) PERSISTED,
	[CreatedDate] [datetime2](7) NULL,
 CONSTRAINT [PK_mapBusinessUnitBranch_buBranchId] PRIMARY KEY CLUSTERED
(
	[buBranchId] ASC
)WITH (PAD_INDEX = OFF, FILLFACTOR = 80) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
CREATE NONCLUSTERED INDEX [IX_ERPConfig_Branch] ON [dbo].[ERPConfig_DefaultProductFamily]
(
	[Branchid] ASC,
	[ProductFamilyId] DESC
)
INCLUDE([snowflakeBranchCode],[Bucode])
WHERE ([Branchid] IS NOT NULL)
WITH (PAD_INDEX = OFF) ON [PRIMARY]
GO
ALTER TABLE [dbo].[ERPConfig_DefaultProductFamily] ADD CONSTRAINT [DF_ERPConfig_CreatedDate] DEFAULT (getdate()) FOR [CreatedDate]
GO
ALTER TABLE [dbo].[mapBusinessUnitBranch] ADD DEFAULT ((0)) FOR [isDeleted]
GO
ALTER TABLE [dbo].[ERPConfig_DefaultProductFamily] WITH CHECK ADD CONSTRAINT [FK_ERP_Branch] FOREIGN KEY([Branchid])
REFERENCES [dbo].[mapBusinessUnitBranch] ([buBranchId]) ON DELETE CASCADE
GO
ALTER TABLE [dbo].[ERPConfig_DefaultProductFamily] CHECK CONSTRAINT [FK_ERP_Branch]
GO
`;

    const model = parseSqlDdlToSchema(ssmsDdl);
    expect(model.tables).toHaveLength(2);
    expect(model.relations).toHaveLength(1);

    const erpTbl = model.tables.find(t => t.name === 'ERPConfig_DefaultProductFamily')!;
    expect(erpTbl.schema).toBe('dbo');
    const idCol = erpTbl.columns.find(c => c.name === 'ID')!;
    expect(idCol.type).toBe('INT');
    expect(idCol.autoIncrement).toBe(true);
    expect(idCol.primaryKey).toBe(true);
    expect(idCol.nullable).toBe(false);
    expect(idCol.identity).toEqual({ seed: 1, increment: 1 });

    const sfCol = erpTbl.columns.find(c => c.name === 'snowflakeBranchCode')!;
    expect(sfCol.type).toBe('NVARCHAR');
    expect(sfCol.length).toBe('200');
    expect(sfCol.collation).toBe('SQL_Latin1_General_CP1_CI_AS');

    const createdCol = erpTbl.columns.find(c => c.name === 'CreatedDate')!;
    expect(createdCol.defaultValue).toBe('getdate()');
    expect(createdCol.defaultConstraintName).toBe('DF_ERPConfig_CreatedDate');

    expect(erpTbl.indexes).toHaveLength(1);
    expect(erpTbl.indexes[0].columns).toEqual(['Branchid', 'ProductFamilyId']);
    expect(erpTbl.indexes[0].includedColumns).toEqual(['snowflakeBranchCode', 'Bucode']);
    expect(erpTbl.indexes[0].whereClause).toContain('[Branchid] IS NOT NULL');

    const mapTbl = model.tables.find(t => t.name === 'mapBusinessUnitBranch')!;
    expect(mapTbl.pkConstraintName).toBe('PK_mapBusinessUnitBranch_buBranchId');
    expect(mapTbl.columns.find(c => c.name === 'isDeleted')?.defaultValue).toBe('0');
    expect(mapTbl.columns.find(c => c.name === 'Rate')?.length).toBe('5, 2');
    expect(mapTbl.columns.find(c => c.name === 'Notes')?.length?.toUpperCase()).toBe('MAX');
    const compCol = mapTbl.columns.find(c => c.name === 'ComputedMonth')!;
    expect(compCol.computedExpression).toBe('datepart(month,[CreatedDate])');
    expect(compCol.persisted).toBe(true);
  });

  it('parses PostgreSQL, MySQL, and SQLite objects (ENUM, arrays, sequences, views, triggers, procs, functions, comments)', () => {
    const pgSql = `
      CREATE SCHEMA IF NOT EXISTS analytics;
      CREATE SEQUENCE analytics.order_seq START WITH 100 INCREMENT BY 5;
      CREATE TABLE "analytics"."User Profile" (
        "id" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        "Order" TEXT NOT NULL,
        "tags" TEXT[] NOT NULL DEFAULT '{}'::text[],
        "meta" JSONB NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "chk_order_nonempty" CHECK (length("Order") > 0)
      );
      COMMENT ON TABLE "analytics"."User Profile" IS 'Reserved keyword and array test';
      COMMENT ON COLUMN "analytics"."User Profile"."meta" IS 'Metadata payload';
      CREATE MATERIALIZED VIEW analytics.mv_users AS SELECT id, tags FROM "analytics"."User Profile";
      CREATE FUNCTION analytics.count_users() RETURNS INT AS $$ SELECT 1; $$ LANGUAGE SQL;
      CREATE TRIGGER trg_user_audit AFTER INSERT ON "analytics"."User Profile" FOR EACH ROW EXECUTE FUNCTION audit_fn();
    `;

    const pgModel = parseSqlDdlToSchema(pgSql);
    expect(pgModel.schemas).toContain('analytics');
    expect(pgModel.sequences).toHaveLength(1);
    expect(pgModel.sequences![0].startWith).toBe(100);
    expect(pgModel.materializedViews).toHaveLength(1);
    expect(pgModel.functions).toHaveLength(1);
    expect(pgModel.triggers).toHaveLength(1);

    const userTbl = pgModel.tables[0];
    expect(userTbl.name).toBe('User Profile');
    expect(userTbl.comment).toBe('Reserved keyword and array test');
    expect(userTbl.checks).toHaveLength(1);
    const idCol = userTbl.columns.find(c => c.name === 'id')!;
    expect(idCol.identity?.generated).toBe('ALWAYS');
    const tagsCol = userTbl.columns.find(c => c.name === 'tags')!;
    expect(tagsCol.isArray).toBe(true);
    expect(userTbl.columns.find(c => c.name === 'meta')?.comment).toBe('Metadata payload');

    // MySQL ENUM + ON UPDATE CURRENT_TIMESTAMP + inline COMMENT + M:N auto-detection
    const mysqlSql = `
      CREATE TABLE \`users\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`status\` ENUM('active', 'suspended', 'pending') NOT NULL DEFAULT 'active' COMMENT 'Account state',
        \`updated_at\` DATETIME NOT NULL ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE \`roles\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(60) NOT NULL UNIQUE
      );
      CREATE TABLE \`user_roles\` (
        \`user_id\` INT NOT NULL,
        \`role_id\` INT NOT NULL,
        \`assigned_at\` DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`user_id\`, \`role_id\`),
        KEY \`ix_role\` (\`role_id\`),
        CONSTRAINT \`fk_ur_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_ur_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON DELETE CASCADE
      );
    `;

    const mysqlModel = parseSqlDdlToSchema(mysqlSql);
    expect(mysqlModel.tables).toHaveLength(3);
    const uStatus = mysqlModel.tables[0].columns.find(c => c.name === 'status')!;
    expect(uStatus.enumValues).toEqual(['active', 'suspended', 'pending']);
    expect(uStatus.comment).toBe('Account state');
    expect(mysqlModel.tables[0].columns.find(c => c.name === 'updated_at')?.onUpdateCurrentTimestamp).toBe(true);

    const m2m = detectManyToManyTables(mysqlModel);
    const urTbl = mysqlModel.tables.find(t => t.name === 'user_roles')!;
    expect(m2m).toContain(urTbl.id);
    expect(urTbl.detectedManyToMany).toBe(true);
    expect(urTbl.indexes.some(ix => ix.name === 'ix_role' && !ix.unique)).toBe(true);
  });

  it('parses T-SQL procedures, triggers, views, sp_addextendedproperty and translates sample schema cleanly to all 4 dialects', () => {
    const tsqlProcs = `
      CREATE DATABASE AppDb;
      GO
      USE AppDb;
      GO
      CREATE TABLE [dbo].[User] (
        [UserId] [uniqueidentifier] ROWGUIDCOL NOT NULL PRIMARY KEY DEFAULT NEWID(),
        [Email] [nvarchar](120) NOT NULL UNIQUE
      );
      GO
      CREATE OR ALTER PROCEDURE [dbo].[sp_GetUser]
        @Email nvarchar(120),
        @IncludeInactive bit = 0
      AS
      BEGIN
        CREATE TABLE #tempUsers (Id INT);
        SELECT * FROM [dbo].[User] WHERE [Email] = @Email;
      END
      GO
      EXEC sys.sp_addextendedproperty @name=N'MS_Description', @value=N'Application login table', @level0type=N'SCHEMA', @level0name=N'dbo', @level1type=N'TABLE', @level1name=N'User';
      GO
    `;

    const ast = parseSqlDdlToAst(tsqlProcs);
    expect(ast.databases).toContain('AppDb');
    // Crucial check: CREATE TABLE #tempUsers inside the stored procedure MUST NOT pollute top-level schema tables!
    const model = parseSqlDdlToSchema(tsqlProcs);
    expect(model.tables).toHaveLength(1);
    expect(model.tables[0].name).toBe('User');
    expect(model.tables[0].comment).toBe('Application login table');
    expect(model.procedures).toHaveLength(1);
    expect(model.procedures![0].parameters).toHaveLength(2);

    // Export sample schema across all 4 dialects and re-parse cleanly
    const sample = createSampleDbSchema();
    for (const dialect of ['tsql', 'postgres', 'mysql', 'sqlite'] as const) {
      const ddl = generateDbSchemaDdl(sample, dialect);
      const reimported = parseSqlDdlToSchema(ddl);
      expect(reimported.tables).toHaveLength(sample.tables.length);
      expect(reimported.relations).toHaveLength(sample.relations.length);
    }
  });
});
