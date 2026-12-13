import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ContractDiffTool } from './contract-diff';
import {
  auditContractDiff,
  bumpSemVer,
  CONTRACT_PRESETS,
  detectContractFormat,
} from './contract-diff.util';

describe('Semantic Breaking-Change Contract Auditor', () => {
  it('audits OpenAPI 3 preset with breaking removals, required changes, and MAJOR SemVer bump', () => {
    const preset = CONTRACT_PRESETS[0];
    expect(detectContractFormat(preset.v1, preset.v2)).toBe('openapi');

    const report = auditContractDiff({
      v1: preset.v1,
      v2: preset.v2,
      baseVersion: '1.4.2',
      dialect: 'postgres',
    });

    expect(report.detectedFormat).toBe('openapi');
    expect(report.recommendedBump).toBe('MAJOR');
    expect(report.recommendedVersion).toBe('2.0.0');
    expect(report.counts.breaking).toBeGreaterThanOrEqual(4);
    expect(report.counts.safe).toBeGreaterThanOrEqual(2);
    expect(report.changes.some(c => c.severity === 'breaking' && c.path.includes('legacy-receipt'))).toBe(true);
    expect(report.changes.some(c => c.severity === 'breaking' && c.path.includes('idempotencyKey'))).toBe(true);
    expect(report.changes.some(c => c.severity === 'safe' && c.path.includes('timeline'))).toBe(true);
    expect(report.migrations.tsAdapter).toContain('migrate');
    expect(report.migrations.csharpDto).toContain('record ');
    expect(report.migrations.changelogMarkdown).toContain('# Contract Release 2.0.0 (MAJOR)');
  });

  it('supports YAML OpenAPI specs cleanly', () => {
    const v1Yaml = `
openapi: 3.0.3
info:
  title: Billing
  version: 1.0.0
paths:
  /invoices:
    get:
      responses:
        '200':
          description: ok
          content:
            application/json:
              schema:
                type: object
                properties:
                  id:
                    type: string
`;
    const v2Yaml = `
openapi: 3.0.3
info:
  title: Billing
  version: 1.1.0
paths:
  /invoices:
    get:
      responses:
        '200':
          description: ok
          content:
            application/json:
              schema:
                type: object
                properties:
                  id:
                    type: string
                  cursor:
                    type: string
`;
    const report = auditContractDiff({ v1: v1Yaml, v2: v2Yaml, baseVersion: '1.0.0' });
    expect(report.detectedFormat).toBe('openapi');
    expect(report.recommendedBump).toBe('MINOR');
    expect(report.recommendedVersion).toBe('1.1.0');
    expect(report.counts.breaking).toBe(0);
    expect(report.counts.safe).toBeGreaterThanOrEqual(1);
  });

  it('audits SQL DDL evolutions and produces ALTER TABLE SQL migration', () => {
    const sqlPreset = CONTRACT_PRESETS[1];
    expect(detectContractFormat(sqlPreset.v1, sqlPreset.v2)).toBe('sql-ddl');

    const report = auditContractDiff({
      v1: sqlPreset.v1,
      v2: sqlPreset.v2,
      baseVersion: '2.1.0',
      dialect: 'postgres',
    });

    expect(report.detectedFormat).toBe('sql-ddl');
    expect(report.recommendedBump).toBe('MAJOR');
    expect(report.recommendedVersion).toBe('3.0.0');
    expect(report.changes.some(c => c.severity === 'breaking' && c.path === 'orders.legacy_ref')).toBe(true);
    expect(report.changes.some(c => c.severity === 'breaking' && c.title.includes('Nullability tightened'))).toBe(true);
    expect(report.changes.some(c => c.severity === 'breaking' && c.title.includes('narrowed'))).toBe(true);
    expect(report.changes.some(c => c.severity === 'safe' && c.path === 'order_audit_events')).toBe(true);
    expect(report.migrations.sqlAlter).toContain('ALTER TABLE');
    expect(report.migrations.sqlAlter).toContain('CREATE TABLE');
  });

  it('audits JSON Schema constraints and computes MINOR when only safe/warn changes exist', () => {
    const v1 = JSON.stringify({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string' },
        note: { type: 'string', maxLength: 100 },
      },
    });
    const v2 = JSON.stringify({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string' },
        note: { type: 'string', maxLength: 200 },
        tags: { type: 'array', items: { type: 'string' } },
      },
    });

    const report = auditContractDiff({ v1, v2, baseVersion: '1.2.3' });
    expect(report.detectedFormat).toBe('json-schema');
    expect(report.counts.breaking).toBe(0);
    expect(report.recommendedBump).toBe('MINOR');
    expect(report.recommendedVersion).toBe('1.3.0');
    expect(bumpSemVer('v1.2.3', 'NONE')).toBe('1.2.3');
  });

  it('infers schemas from raw JSON payloads and flags breaking type shifts', () => {
    const v1 = '{"orderId": "ord-1", "amount": 42}';
    const v2 = '{"orderId": 1001, "amount": 42, "currency": "USD"}';
    const report = auditContractDiff({ v1, v2, baseVersion: '1.0.0' });

    expect(report.detectedFormat).toBe('json-sample');
    expect(report.recommendedBump).toBe('MAJOR');
    expect(report.changes.some(c => c.severity === 'breaking' && c.path.includes('orderId'))).toBe(true);
  });

  it('renders ContractDiffTool UI, switches presets, filters findings, and toggles tabs', () => {
    TestBed.configureTestingModule({
      imports: [ContractDiffTool],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(ContractDiffTool);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.report().detectedFormat).toBe('openapi');
    expect(fixture.nativeElement.textContent).toContain('Next: v2.0.0 (MAJOR)');

    comp.loadPreset('sql-orders');
    fixture.detectChanges();
    expect(comp.report().detectedFormat).toBe('sql-ddl');
    expect(fixture.nativeElement.textContent).toContain('Next: v3.0.0 (MAJOR)');

    comp.severityFilter.set('breaking');
    fixture.detectChanges();
    expect(comp.filteredChanges().every(c => c.severity === 'breaking')).toBe(true);

    comp.searchQuery.set('legacy_ref');
    fixture.detectChanges();
    expect(comp.filteredChanges().length).toBe(1);

    comp.activeTab.set('migrations');
    fixture.detectChanges();
    expect(comp.activeMigrationCode()).toContain('ALTER TABLE');

    comp.toggleChecklistItem(0);
    expect(comp.checkedChecklist()[0]).toBe(true);
  });
});
