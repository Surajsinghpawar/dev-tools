import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { StackPreferencesService } from '../shared/stack-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { JsonTreeComponent } from '../shared/json-tree';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { buildSqlOutputCopyVariants, SqlDialect } from '../sql-tools/sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-tools/sql-dialect-selector';
import { SqlDialectService } from '../sql-tools/sql-dialect.service';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../syntax-highlight/syntax-highlight.pipe';
import { generateMockDataset, MockOutputFormat } from './mock-data.util';
import { createMockDataWorkerClient, MOCK_WORKER_COUNT_THRESHOLD } from './mock-data.worker';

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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, JsonTreeComponent, ToolShellComponent, EditorPanelComponent, SqlDialectSelectorComponent],
  templateUrl: './mock-data.html',
  styleUrl: './mock-data.scss',
})
export class MockDataTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly dialectService = inject(SqlDialectService);
  private readonly stackPrefs = inject(StackPreferencesService);
  readonly showAllFormats = signal(false);
  private readonly destroyRef = inject(DestroyRef);
  private readonly workerClient = createMockDataWorkerClient();
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly format = signal<MockOutputFormat>('json');
  readonly dialect = signal<SqlDialect>(this.dialectService.dialect());
  readonly sqlCopyVariants = buildSqlOutputCopyVariants(() => this.output());
  readonly count = signal(5);
  readonly seed = signal(1);
  readonly tableName = signal('orders');
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly sourceKind = signal('');
  readonly error = signal('');
  readonly busy = signal(false);
  readonly copied = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => this.workerClient.destroy());
  }

  readonly formats: { value: MockOutputFormat; label: string }[] = [
    { value: 'json', label: 'JSON Array' },
    { value: 'sql', label: 'SQL INSERT' },
    { value: 'csharp', label: 'C# List<T>' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'csv', label: 'CSV' },
  ];

  private isFormatAllowed(f: MockOutputFormat): boolean {
    if (f === 'csharp') return this.stackPrefs.isLanguageAllowed('csharp');
    if (f === 'typescript') return this.stackPrefs.isLanguageAllowed('typescript');
    return true;
  }

  readonly visibleFormats = computed(() => {
    if (this.showAllFormats()) return this.formats;
    const allowed = this.formats.filter(f => this.isFormatAllowed(f.value) || f.value === this.format());
    return allowed.length > 0 ? allowed : this.formats;
  });

  readonly canExpandFormats = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.formats.some(f => !this.isFormatAllowed(f.value))
  );

  readonly outputLang = computed<SyntaxLanguage>(() => {
    const f = this.format();
    if (f === 'sql') return 'sql';
    if (f === 'csharp') return 'csharp';
    if (f === 'typescript') return 'typescript';
    return 'json';
  });

  readonly outputFilename = computed(() => {
    const extMap: Record<MockOutputFormat, string> = {
      json: 'mock-data.json',
      sql: 'seed-data.sql',
      csharp: 'MockData.cs',
      typescript: 'mock-data.ts',
      csv: 'mock-data.csv',
    };
    return extMap[this.format()];
  });

  readonly sendTargets = computed<HandoffTarget[]>(() => {
    if (this.format() === 'json') {
      return [
        { path: 'converter', label: 'Key Converter', icon: 'transform' },
        { path: 'sql-insert', label: 'JSON → SQL / DDL', icon: 'table_chart' },
        { path: 'json-models', label: 'JSON → Models', icon: 'code' },
        { path: 'csv-xml', label: 'CSV / XML', icon: 'swap_horiz' },
        { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
      ];
    }
    if (this.format() === 'sql') {
      return [
        { path: 'sql-formatter', label: 'SQL Formatter', icon: 'format_align_left' },
        { path: 'sql-dialect', label: 'SQL Dialect Conv', icon: 'translate' },
        { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
      ];
    }
    return [
      { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
      { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
    ];
  });

  ngOnInit(): void {
    const incoming = this.handoff.consume('mock-data');
    const sharedState = readShareState<{ format?: MockOutputFormat; count?: number; tableName?: string; input?: string }>();
    if (sharedState?.format) this.format.set(sharedState.format);
    if (typeof sharedState?.count === 'number') this.count.set(Math.max(1, Math.min(200, sharedState.count)));
    if (typeof sharedState?.tableName === 'string') this.tableName.set(sharedState.tableName);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.rawInput()) {
      this.rawInput.set(initial);
      this.generate();
    } else if (!this.rawInput() && shouldAutoLoadExample('mock-data')) {
      this.loadPreset('json');
    }
  }

  onPanelPaste(text: string): void {
    this.rawInput.set(text);
    this.generate();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.rawInput.set(payload.content);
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

  setDialect(dialect: SqlDialect): void {
    this.dialect.set(dialect);
    this.dialectService.setDialect(dialect);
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
      typescript: 'mock-data.ts',
      csv: 'mock-data.csv',
    };
    downloadTextFile(extMap[this.format()], this.output());
  }

  private generate(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.busy.set(false);
      this.output.set('');
      this.error.set('');
      return;
    }

    if (this.count() >= MOCK_WORKER_COUNT_THRESHOLD && typeof Worker !== 'undefined') {
      this.busy.set(true);
      void this.workerClient
        .run(raw, this.count(), this.format(), this.tableName(), this.tableName(), this.seed(), this.dialect())
        .then(res => {
          if (res.cancelled) return;
          this.busy.set(false);
          if (res.ok) {
            this.output.set(res.output);
            this.sourceKind.set(res.sourceKind);
            this.error.set('');
          } else {
            this.error.set(res.error);
            this.output.set('');
          }
        });
      return;
    }

    try {
      const res = generateMockDataset(raw, this.count(), this.format(), this.tableName(), this.tableName(), this.seed(), this.dialect());
      this.output.set(res.output);
      this.sourceKind.set(res.sourceKind);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Unable to parse schema/template');
      this.output.set('');
    }
  }
}
