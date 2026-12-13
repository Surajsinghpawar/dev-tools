import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { SqlAdvisorTool } from './sql-advisor';
import { analyzeSqlAdvisor, SQL_ADVISOR_PRESETS } from './sql-advisor.util';

describe('SQL Index Advisor & Stored-Proc Linter', () => {
  it('flags dynamic EXEC injection, YEAR() non-SARGable filters, SELECT *, and missing FK index in T-SQL procs', () => {
    const p = SQL_ADVISOR_PRESETS[0];
    const report = analyzeSqlAdvisor({ ddl: p.ddl, sql: p.sql, dialect: 'tsql' });

    expect(report.schemaTablesCount).toBe(2);
    expect(report.counts.critical).toBeGreaterThanOrEqual(1);
    expect(report.findings.some(f => f.category === 'security' && f.severity === 'critical')).toBe(true);
    expect(report.findings.some(f => f.category === 'sargability' && f.title.includes('YEAR'))).toBe(true);
    expect(report.findings.some(f => f.title.includes('SELECT *'))).toBe(true);
    expect(report.findings.some(f => f.title.includes('SET NOCOUNT ON'))).toBe(true);
    expect(report.recommendedIndexes.some(i => i.tableName === 'orders' && i.keyColumns.includes('customer_id'))).toBe(true);
    expect(report.healthScore).toBeLessThan(70);
  });

  it('recommends composite Postgres INCLUDE indexes and catches leading wildcard LIKE', () => {
    const p = SQL_ADVISOR_PRESETS[1];
    const report = analyzeSqlAdvisor({ ddl: p.ddl, sql: p.sql, dialect: 'postgres' });

    expect(report.findings.some(f => f.title.includes('Leading wildcard'))).toBe(true);
    expect(report.findings.some(f => f.title.includes('LOWER'))).toBe(true);
    const invIdx = report.recommendedIndexes.find(
      i => i.tableName === 'invoices' && i.keyColumns.includes('status') && i.keyColumns.includes('issued_at')
    );
    expect(invIdx).toBeTruthy();
    expect(invIdx!.ddl).toContain('INCLUDE');
  });

  it('catches unguarded UPDATE without WHERE, NOT IN null traps, and cursors', () => {
    const p = SQL_ADVISOR_PRESETS[2];
    const report = analyzeSqlAdvisor({ ddl: p.ddl, sql: p.sql, dialect: 'tsql' });

    expect(report.findings.some(f => f.severity === 'critical' && f.title.includes('without WHERE'))).toBe(true);
    expect(report.findings.some(f => f.severity === 'high' && f.title.includes('NOT IN'))).toBe(true);
    expect(report.findings.some(f => f.category === 'stored-proc' && f.title.includes('CURSOR'))).toBe(true);
  });

  it('rewrites YEAR(col) predicates to half-open date ranges cleanly', () => {
    const report = analyzeSqlAdvisor({
      ddl: '',
      sql: 'CREATE PROCEDURE dbo.sp_Test AS SELECT id FROM orders WHERE YEAR(created_at) = 2026;',
      dialect: 'tsql',
    });

    expect(report.suggestedRewriteScript).toContain("created_at >= '2026-01-01' AND created_at < '2027-01-01'");
    expect(report.suggestedRewriteScript).toContain('SET NOCOUNT ON;');
  });

  it('renders SqlAdvisorTool UI, filters findings, switches tabs, and applies rewrite', () => {
    TestBed.configureTestingModule({
      imports: [SqlAdvisorTool],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(SqlAdvisorTool);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.report().schemaTablesCount).toBe(2);

    comp.severityFilter.set('critical');
    fixture.detectChanges();
    expect(comp.filteredFindings().every(f => f.severity === 'critical')).toBe(true);

    comp.loadPreset('dml-hazard-audit');
    fixture.detectChanges();
    expect(comp.report().findings.some(f => f.title.includes('without WHERE'))).toBe(true);

    comp.loadPreset('pg-ledger-analytics');
    comp.activeTab.set('indexes');
    fixture.detectChanges();
    expect(comp.report().indexMigrationScript).toContain('CREATE INDEX');
  });
});
