import { Component, computed, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { SendToMenuComponent } from '../shared/send-to';
import { HandoffTarget } from '../shared/tool-handoff';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../syntax-highlight/syntax-highlight.pipe';
import { generateMockDataset, MockOutputFormat } from './mock-data.util';

const PRESETS: Record<'json' | 'csharp' | 'ddl', string> = {
  json: JSON.stringify({
    orderId: 1001,
    customerName: 'Ada Lovelace',
    email: 'ada@example.com',
    totalAmount: 149.99,
    status: 'paid',
    isPriority: true,
    createdAt: '2026-01-15T10:00:00Z',
  }, null, 2),
  csharp: `public class OrderDto
{
    public Guid OrderId { get; set; }
    public string CustomerName { get; set; }
    public string Email { get; set; }
    public decimal TotalAmount { get; set; }
    public bool IsPaid { get; set; }
    public DateTime CreatedAt { get; set; }
}`,
  ddl: `CREATE TABLE dbo.Users (
  Id INT NOT NULL PRIMARY KEY,
  UserUuid UNIQUEIDENTIFIER NOT NULL,
  FullName NVARCHAR(100) NOT NULL,
  Email NVARCHAR(150) NOT NULL,
  Balance DECIMAL(18, 2) NOT NULL,
  IsActive BIT NOT NULL,
  CreatedAt DATETIMEOFFSET NOT NULL
);`,
};

@Component({
  selector: 'app-mock-data',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SendToMenuComponent],
  templateUrl: './mock-data.html',
  styleUrl: './mock-data.scss',
})
export class MockDataTool {
  readonly format = signal<MockOutputFormat>('json');
  readonly count = signal(5);
  readonly seed = signal(1);
  readonly tableName = signal('orders');
  readonly rawInput = signal(PRESETS.json);
  readonly output = signal('');
  readonly sourceKind = signal('JSON Template');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly formats: { value: MockOutputFormat; label: string }[] = [
    { value: 'json', label: 'JSON Array' },
    { value: 'sql', label: 'SQL INSERT' },
    { value: 'csharp', label: 'C# List<T>' },
    { value: 'csv', label: 'CSV' },
  ];

  readonly outputLang = computed<SyntaxLanguage>(() => {
    const f = this.format();
    if (f === 'sql') return 'sql';
    if (f === 'csharp') return 'csharp';
    return 'json';
  });

  readonly sendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'sql-insert', label: 'JSON → SQL / DDL', icon: 'table_chart' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'csv-xml', label: 'CSV / XML', icon: 'swap_horiz' },
  ];

  constructor() {
    this.generate();
  }

  onInput(e: Event): void {
    this.rawInput.set((e.target as HTMLTextAreaElement).value);
    this.generate();
  }

  setFormat(fmt: MockOutputFormat): void {
    this.format.set(fmt);
    this.generate();
  }

  setCount(n: number): void {
    this.count.set(Math.max(1, Math.min(200, n)));
    this.generate();
  }

  onCountInput(e: Event): void {
    this.setCount(Number((e.target as HTMLInputElement).value) || 5);
  }

  onTableInput(e: Event): void {
    this.tableName.set((e.target as HTMLInputElement).value);
    this.generate();
  }

  regenerate(): void {
    this.seed.update(s => s + 1);
    this.generate();
  }

  loadPreset(kind: 'json' | 'csharp' | 'ddl'): void {
    this.rawInput.set(PRESETS[kind]);
    this.generate();
  }

  clear(): void {
    this.rawInput.set('');
    this.output.set('');
    this.sourceKind.set('');
    this.error.set('');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    if (!this.output()) return;
    const extMap: Record<MockOutputFormat, string> = {
      json: 'mock-data.json',
      sql: 'seed-data.sql',
      csharp: 'MockData.cs',
      csv: 'mock-data.csv',
    };
    downloadTextFile(extMap[this.format()], this.output());
  }

  private generate(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      const res = generateMockDataset(raw, this.count(), this.format(), this.tableName(), this.tableName(), this.seed());
      this.output.set(res.output);
      this.sourceKind.set(res.sourceKind);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Unable to parse schema/template');
      this.output.set('');
    }
  }
}
