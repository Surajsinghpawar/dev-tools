import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { DataShieldTool } from './data-shield';
import {
  DATA_SHIELD_PRESETS,
  detectScrubFormat,
  generateRelationalSeed,
  scrubPayload,
} from './data-shield.util';

describe('PII Scrubber & FK Relational Seed Factory', () => {
  it('detects and deterministically pseudonymizes nested JSON PII and inline trace tokens', () => {
    const preset = DATA_SHIELD_PRESETS[0];
    expect(detectScrubFormat(preset.input)).toBe('json');

    const report = scrubPayload({
      input: preset.input,
      defaultStrategy: 'pseudonymize',
      salt: 'test-salt-1',
    });

    expect(report.detectedFormat).toBe('json');
    expect(report.totalHits).toBeGreaterThanOrEqual(8);
    expect(report.privacyScore).toBe(100);

    const parsed = JSON.parse(report.sanitizedOutput);
    expect(parsed.customer.email).not.toBe('elena.rostova@acmecorp.com');
    expect(parsed.customer.email).toBe(parsed.payment.billingEmail);
    expect(parsed.traceLog).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(parsed.traceLog).not.toContain('sk_live_998877665544');
  });

  it('pseudonymizes SQL INSERT dumps consistently across tables and supports per-field overrides', () => {
    const sqlPreset = DATA_SHIELD_PRESETS[1];
    const report = scrubPayload({
      input: sqlPreset.input,
      defaultStrategy: 'pseudonymize',
      salt: 'gdpr-99',
      fieldOverrides: { client_ip: 'keep' },
    });

    expect(report.detectedFormat).toBe('sql-insert');
    expect(report.unmaskedHits).toBeGreaterThanOrEqual(2);
    expect(report.privacyScore).toBeLessThan(100);
    expect(report.sanitizedOutput).not.toContain('m.vance@enterprise.io');

    // Verify cross-table email consistency between users and audit_events
    const emails = report.sanitizedOutput.match(/usr_[a-f0-9]+@masked\.invalid/g) ?? [];
    expect(emails.length).toBe(3);
    expect(emails[0]).toBe(emails[2]);
  });

  it('scrubs CSV payloads and plain text log lines across masking strategies', () => {
    const csvInput = `id,email,ssn\n1,bob@acme.io,123-45-6789`;
    const csvRep = scrubPayload({ input: csvInput, defaultStrategy: 'partial', salt: 's1' });
    expect(csvRep.detectedFormat).toBe('csv');
    expect(csvRep.sanitizedOutput).toContain('b***@a***.io');
    expect(csvRep.sanitizedOutput).toContain('***-**-6789');

    const txtRep = scrubPayload({
      input: 'User jane@corp.com logged in from 198.51.100.77 with api_key=sk_live_abcdefgh1234',
      defaultStrategy: 'redact',
    });
    expect(txtRep.detectedFormat).toBe('text');
    expect(txtRep.sanitizedOutput).toContain('[REDACTED_EMAIL]');
    expect(txtRep.sanitizedOutput).toContain('[REDACTED_IP]');
    expect(txtRep.sanitizedOutput).toContain('api_key=[REDACTED_APIKEY]');
  });

  it('synthesizes FK-ordered relational seeds with strict parent-child referential integrity', () => {
    const ddlPreset = DATA_SHIELD_PRESETS[2];
    const seedRes = generateRelationalSeed({
      ddl: ddlPreset.input,
      rowsPerTable: 4,
      seed: 77,
      nullRatePercent: 0,
      dialect: 'postgres',
      outputFormat: 'sql-insert',
    });

    expect(seedRes.tableOrder.map(t => t.name)).toEqual(['customers', 'orders', 'order_items']);
    expect(seedRes.totalRows).toBe(12);
    expect(seedRes.totalFkLinks).toBe(2);
    expect(seedRes.outputCode).toContain('INSERT INTO "customers"');

    const bundle = JSON.parse(seedRes.jsonPreview) as {
      customers: Array<{ id: number }>;
      orders: Array<{ id: number; customer_id: number }>;
      order_items: Array<{ order_id: number }>;
    };
    const customerIds = new Set(bundle.customers.map(c => c.id));
    const orderIds = new Set(bundle.orders.map(o => o.id));
    expect(bundle.orders.every(o => customerIds.has(o.customer_id))).toBe(true);
    expect(bundle.order_items.every(oi => orderIds.has(oi.order_id))).toBe(true);

    const efRes = generateRelationalSeed({
      ddl: ddlPreset.input,
      rowsPerTable: 2,
      seed: 77,
      outputFormat: 'ef-core',
    });
    expect(efRes.outputCode).toContain('modelBuilder.Entity<Customers>().HasData(');
  });

  it('renders DataShieldTool UI, switches between Scrub and Seed modes, and applies overrides', () => {
    TestBed.configureTestingModule({
      imports: [DataShieldTool],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(DataShieldTool);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.mode()).toBe('scrub');
    expect(comp.scrubReport().privacyScore).toBe(100);

    comp.setFieldStrategy('customer.email', 'keep');
    fixture.detectChanges();
    expect(comp.scrubReport().privacyScore).toBeLessThan(100);

    comp.switchMode('seed');
    fixture.detectChanges();
    expect(comp.mode()).toBe('seed');
    expect(comp.seedReport().tableOrder.map(t => t.name)).toEqual(['customers', 'orders', 'order_items']);
  });
});
