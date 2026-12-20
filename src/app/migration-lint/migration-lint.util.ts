export type MigrationDialect = 'postgres' | 'tsql' | 'mysql' | 'sqlite' | 'oracle';

export interface MigrationFinding {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'info';
  line: number;
  title: string;
  detail: string;
  safeRewrite: string;
  snippet: string;
}

export interface MigrationAuditReport {
  score: number;
  grade: 'SAFE' | 'CAUTION' | 'HIGH RISK';
  findings: MigrationFinding[];
  counts: { critical: number; high: number; medium: number; info: number };
  reportText: string;
}

export const SAMPLE_MIGRATION_SQL = `-- Migration V42: Update orders schema
ALTER TABLE orders ADD COLUMN billing_zip VARCHAR(16) NOT NULL;
ALTER TABLE orders ALTER COLUMN status TYPE VARCHAR(20);
ALTER TABLE orders RENAME COLUMN total_amt TO total_amount;
CREATE INDEX idx_orders_customer ON orders(customer_id);
ALTER TABLE orders ADD CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id);
ALTER TABLE orders DROP COLUMN legacy_note;
UPDATE orders SET status = 'archived';`;

function stripSqlCommentsAndStrings(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
    .replace(/--[^\r\n]*/g, '')
    .replace(/'(?:''|[^'])*'/g, "''");
}

/** Audits SQL migration scripts for locking, data-loss, and rolling-deploy risks. */
export function lintMigrationSql(rawSql: string, dialect: MigrationDialect): MigrationAuditReport {
  const findings: MigrationFinding[] = [];
  if (!rawSql.trim()) {
    return {
      score: 100,
      grade: 'SAFE',
      findings,
      counts: { critical: 0, high: 0, medium: 0, info: 0 },
      reportText: 'No migration SQL provided.',
    };
  }

  const lines = rawSql.split(/\r?\n/);
  const cleanedLines = stripSqlCommentsAndStrings(rawSql).split(/\r?\n/);
  let seq = 0;
  const add = (
    severity: MigrationFinding['severity'],
    line: number,
    title: string,
    detail: string,
    safeRewrite: string,
    snippet: string
  ) => {
    findings.push({ id: `mig-${++seq}`, severity, line, title, detail, safeRewrite, snippet: snippet.trim() });
  };

  for (let i = 0; i < cleanedLines.length; i++) {
    const stmt = cleanedLines[i];
    const orig = lines[i] ?? '';
    const lineNo = i + 1;
    if (!stmt.trim()) continue;

    if (/\bDROP\s+TABLE\b/i.test(stmt)) {
      add(
        'critical',
        lineNo,
        'Destructive DROP TABLE',
        'Permanently deletes the table and all rows; breaks any older app instance still querying it.',
        'Phase 1: stop reading/writing & rename to *_deprecated. Phase 2 (next release): DROP TABLE after backup.',
        orig
      );
    }
    if (/\bTRUNCATE\s+(?:TABLE\s+)?\w+/i.test(stmt)) {
      add(
        'critical',
        lineNo,
        'Destructive TRUNCATE TABLE',
        'Irreversibly wipes every row and acquires an exclusive table lock.',
        'Confirm explicit maintenance window and snapshot backup before truncating.',
        orig
      );
    }
    if (/\bALTER\s+TABLE\b[\s\S]*\bDROP\s+COLUMN\b/i.test(stmt)) {
      add(
        'critical',
        lineNo,
        'Destructive DROP COLUMN',
        'Drops data permanently and causes errors in deployed instances still selecting the column.',
        'Expand-and-contract: 1) Remove column usage from app code. 2) Drop column in a subsequent deploy.',
        orig
      );
    }
    if (/\bALTER\s+TABLE\b[\s\S]*\bADD\s+(?:COLUMN\s+)?\w+[\s\S]*\bNOT\s+NULL\b/i.test(stmt) && !/\bDEFAULT\b/i.test(stmt)) {
      add(
        'critical',
        lineNo,
        'ADD COLUMN NOT NULL without DEFAULT',
        'Fails on non-empty tables or forces an exclusive rewrite lock while blocking writes.',
        '1) Add column as NULL. 2) Backfill rows in batches. 3) Add NOT NULL constraint / CHECK.',
        orig
      );
    }
    if (/\bRENAME\s+(?:COLUMN|TABLE)\b|\bSP_RENAME\b/i.test(stmt)) {
      add(
        'high',
        lineNo,
        'Breaking RENAME operation',
        'Immediately breaks running app replicas referencing the old identifier.',
        '1) Add new column. 2) Dual-write in app & backfill. 3) Switch reads. 4) Drop old column later.',
        orig
      );
    }
    if (/\bALTER\s+(?:COLUMN|TABLE)\b[\s\S]*\b(?:TYPE|MODIFY)\b/i.test(stmt)) {
      add(
        'high',
        lineNo,
        'Column type change may rewrite table',
        'Changing column types often acquires ACCESS EXCLUSIVE / Sch-M locks proportional to table size.',
        'Verify metadata-only cast (e.g. widening VARCHAR), otherwise add a shadow column and backfill.',
        orig
      );
    }
    if (/\bCREATE\s+(?:UNIQUE\s+)?INDEX\b/i.test(stmt)) {
      if (dialect === 'postgres' && !/\bCONCURRENTLY\b/i.test(stmt)) {
        add(
          'high',
          lineNo,
          'Blocking CREATE INDEX (PostgreSQL)',
          'Blocks INSERT/UPDATE/DELETE until the entire index build finishes.',
          orig.replace(/CREATE\s+(UNIQUE\s+)?INDEX/i, 'CREATE $1INDEX CONCURRENTLY'),
          orig
        );
      } else if (dialect === 'tsql' && !/\bONLINE\s*=\s*ON\b/i.test(stmt)) {
        add(
          'high',
          lineNo,
          'Blocking CREATE INDEX (SQL Server)',
          'Holds write locks unless built with ONLINE = ON (Enterprise/Azure SQL).',
          `${orig.replace(/;\s*$/, '')} WITH (ONLINE = ON);`,
          orig
        );
      } else if (dialect === 'mysql' && !/\bALGORITHM\s*=\s*INPLACE\b/i.test(stmt)) {
        add(
          'medium',
          lineNo,
          'Check online DDL flags (MySQL)',
          'Explicitly specify ALGORITHM=INPLACE, LOCK=NONE to avoid accidental table copy locks.',
          `${orig.replace(/;\s*$/, '')} ALGORITHM=INPLACE, LOCK=NONE;`,
          orig
        );
      }
    }
    if (/\bADD\s+CONSTRAINT\b[\s\S]*\bFOREIGN\s+KEY\b/i.test(stmt) && dialect === 'postgres' && !/\bNOT\s+VALID\b/i.test(stmt)) {
      add(
        'medium',
        lineNo,
        'Foreign key validates entire table under lock',
        'Scanning existing rows blocks concurrent writes on both tables.',
        `1) ${orig.replace(/;\s*$/, '')} NOT VALID;\n2) ALTER TABLE <table> VALIDATE CONSTRAINT <fk>;`,
        orig
      );
    }
    if (/\b(?:UPDATE|DELETE)\b/i.test(stmt) && !/\bWHERE\b/i.test(stmt)) {
      add(
        'critical',
        lineNo,
        'Unscoped UPDATE / DELETE inside migration',
        'Mutates or deletes every row in one transaction causing bloat, log spikes, and long locks.',
        'Batch updates/deletes in small chunks (e.g. 5,000 rows per transaction) with explicit WHERE filters.',
        orig
      );
    }
    if (/\bDEFAULT\b[\s\S]*\b(?:NOW|GETDATE|GETUTCDATE|NEWID|GEN_RANDOM_UUID)\s*\(/i.test(stmt)) {
      add(
        'info',
        lineNo,
        'Volatile DEFAULT expression',
        'On older engine versions, volatile defaults can trigger a full table rewrite instead of metadata-only add.',
        'Confirm engine supports instant volatile defaults or backfill explicitly in batches.',
        orig
      );
    }
  }

  const counts = {
    critical: findings.filter(f => f.severity === 'critical').length,
    high: findings.filter(f => f.severity === 'high').length,
    medium: findings.filter(f => f.severity === 'medium').length,
    info: findings.filter(f => f.severity === 'info').length,
  };
  const penalty = counts.critical * 25 + counts.high * 12 + counts.medium * 6 + counts.info * 2;
  const score = Math.max(0, 100 - penalty);
  const grade: MigrationAuditReport['grade'] = score >= 85 ? 'SAFE' : score >= 55 ? 'CAUTION' : 'HIGH RISK';

  const reportText = [
    `Migration Risk Report (${dialect.toUpperCase()}) — Score: ${score}/100 (${grade})`,
    `Critical: ${counts.critical} | High: ${counts.high} | Medium: ${counts.medium} | Info: ${counts.info}`,
    '',
    ...findings.map(
      f => `[${f.severity.toUpperCase()}] Line ${f.line}: ${f.title}\n  SQL: ${f.snippet}\n  Why: ${f.detail}\n  Safe rewrite: ${f.safeRewrite}`
    ),
  ].join('\n');

  return { score, grade, findings, counts, reportText };
}
