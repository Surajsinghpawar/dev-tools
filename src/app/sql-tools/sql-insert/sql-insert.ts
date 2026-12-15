import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { buildSqlOutputCopyVariants, SQL_DIALECTS, SqlDialect } from '../sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-dialect-selector';
import { SqlDialectService } from '../sql-dialect.service';
import { generateSqlFromStructuredInput, JsonToSqlMode } from '../sql-tools.util';
import type { CsvDelimiter } from '../../shared/csv.util';

const SAMPLE_JSON = JSON.stringify([
  { id: 1, name: "Alice O'Reilly", email: 'alice@example.com', active: true, score: 98.5, created_at: '2026-01-15T10:30:00Z' },
  { id: 2, name: 'Bob Smith', email: 'bob@example.com', active: false, score: null, created_at: '2026-02-01T14:00:00Z' },
], null, 2);

const SAMPLE_CSV = [
  'id,name,email,active,score,created_at',
  "1,\"Alice O'Reilly\",alice@example.com,true,98.5,2026-01-15T10:30:00Z",
  '2,Bob Smith,bob@example.com,false,,2026-02-01T14:00:00Z',
].join('\n');

const SAMPLE_SQL = `INSERT INTO users (id, name, email, active, score)
VALUES
  (1, 'Alice O''Reilly', 'alice@example.com', 1, 98.5),
  (2, 'Bob Smith', 'bob@example.com', 0, NULL);`;

@Component({
  selector: 'app-sql-insert',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightInputDirective, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent, SqlDialectSelectorComponent],
  standalone: true,
  templateUrl: './sql-insert.html',
  styleUrl: './sql-insert.scss'
})
export class SqlInsertTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly dialectService = inject(SqlDialectService);
  readonly sendTargets: HandoffTarget[] = [
    { path: 'schema-designer', label: 'DB Schema Designer', icon: 'account_tree' },
    { path: 'sql-formatter', label: 'SQL Formatter', icon: 'format_align_left' },
    { path: 'sql-ddl-model', label: 'DDL → Models', icon: 'code' },
    { path: 'sql-dialect', label: 'SQL Dialect Conv', icon: 'translate' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];
  readonly mode = signal<JsonToSqlMode>('both');
  readonly dialect = signal<SqlDialect>(this.dialectService.dialect());
  readonly sqlCopyVariants = buildSqlOutputCopyVariants(() => this.output());
  readonly tableName = signal('users');
  readonly whereKey = signal('id');
  readonly batchInsert = signal(true);
  readonly ifNotExists = signal(false);
  readonly snakeCaseColumns = signal(false);
  readonly inputFormat = signal<'auto' | 'json' | 'csv'>('auto');
  readonly csvDelimiter = signal<CsvDelimiter | 'auto'>('auto');
  readonly detectedFormat = signal<'json' | 'csv' | 'sql'>('json');
  readonly rowCount = signal(0);
  readonly columnCount = signal(0);
  readonly parseError = signal('');
  readonly output = signal('');
  readonly copied = signal(false);
  readonly dialectLabel = computed(() => SQL_DIALECTS.find(d => d.id === this.dialect())?.label ?? this.dialect());
  readonly modeLabel = computed(() => this.modes.find(m => m.value === this.mode())?.label ?? this.mode());
  readonly reviewNotes = computed(() => {
    const mode = this.mode();
    if (mode === 'to-json' || mode === 'to-csv') {
      return ['The SQL INSERT parser handles INSERT ... VALUES input; review imported values and column mapping before using the converted data.'];
    }
    const notes: string[] = ['Generated SQL is not executed and has no transaction wrapper. Review target rows and constraints before running it.'];
    if (mode === 'ddl' || mode === 'both') {
      notes.push('Column types and nullability are inferred from sample values; primary keys, foreign keys, and other constraints are not inferred.');
    }
    if (mode === 'update' || mode === 'upsert' || mode === 'delete') {
      notes.push(`Statements use "${this.whereKey().trim() || 'first column'}" as the match key. Confirm it exists and uniquely identifies the intended rows.`);
    }
    if (mode === 'upsert') notes.push('The match key should have a unique constraint in the target table.');
    if (this.detectedFormat() === 'csv') notes.push('Empty CSV cells are interpreted as NULL; numeric and boolean cells are inferred as typed values.');
    return notes;
  });

  readonly delimiters: { value: CsvDelimiter | 'auto'; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: ',',    label: 'Comma (,)' },
    { value: '\t',   label: 'Tab' },
    { value: ';',    label: 'Semicolon (;)' },
    { value: '|',    label: 'Pipe (|)' },
  ];

  readonly modes: { value: JsonToSqlMode; label: string }[] = [
    { value: 'both',    label: 'CREATE + INSERT' },
    { value: 'ddl',     label: 'CREATE TABLE' },
    { value: 'insert',  label: 'INSERT' },
    { value: 'update',  label: 'UPDATE' },
    { value: 'upsert',  label: 'UPSERT / MERGE' },
    { value: 'delete',  label: 'DELETE' },
    { value: 'to-json', label: 'SQL → JSON' },
    { value: 'to-csv',  label: 'SQL → CSV' },
  ];

  @ViewChild('jsonPre') jsonPre?: ElementRef<HTMLElement>;
  rawJson = '';

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-insert');
    const sharedState = readShareState<{
      json?: string;
      mode?: JsonToSqlMode;
      dialect?: SqlDialect;
      tableName?: string;
      whereKey?: string;
      batchInsert?: boolean;
      ifNotExists?: boolean;
      snakeCaseColumns?: boolean;
      inputFormat?: 'auto' | 'json' | 'csv';
      csvDelimiter?: CsvDelimiter | 'auto';
    }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (sharedState?.dialect) this.dialect.set(sharedState.dialect);
    if (sharedState?.tableName) this.tableName.set(sharedState.tableName);
    if (sharedState?.whereKey) this.whereKey.set(sharedState.whereKey);
    if (sharedState?.batchInsert !== undefined) this.batchInsert.set(sharedState.batchInsert);
    if (sharedState?.ifNotExists !== undefined) this.ifNotExists.set(sharedState.ifNotExists);
    if (sharedState?.snakeCaseColumns !== undefined) this.snakeCaseColumns.set(sharedState.snakeCaseColumns);
    if (sharedState?.inputFormat) this.inputFormat.set(sharedState.inputFormat);
    if (sharedState?.csvDelimiter) this.csvDelimiter.set(sharedState.csvDelimiter);
    const initial = incoming ?? sharedState?.json ?? '';
    if (initial && !this.rawJson) {
      this.rawJson = initial;
      if (this.jsonPre?.nativeElement) this.jsonPre.nativeElement.innerText = initial;
      this.generate();
    } else if (!this.rawJson && shouldAutoLoadExample('sql-insert') && this.jsonPre?.nativeElement) {
      this.loadExample(this.jsonPre.nativeElement);
    }
  }

  onInput(e: Event): void {
    setTimeout(() => {
      this.rawJson = (e.target as HTMLElement).innerText;
      this.generate();
    });
  }

  onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    insertPlainTextAtSelection(e.target as HTMLElement, text);
    setTimeout(() => {
      this.rawJson = (e.target as HTMLElement).innerText;
      this.generate();
    });
  }

  setMode(mode: JsonToSqlMode): void {
    this.mode.set(mode);
    this.generate();
  }

  setDialect(dialect: SqlDialect): void {
    this.dialect.set(dialect);
    this.dialectService.setDialect(dialect);
    this.generate();
  }

  onTableInput(e: Event): void {
    this.tableName.set((e.target as HTMLInputElement).value);
    this.generate();
  }

  onWhereInput(e: Event): void {
    this.whereKey.set((e.target as HTMLInputElement).value);
    this.generate();
  }

  toggleBatch(): void {
    this.batchInsert.set(!this.batchInsert());
    this.generate();
  }

  toggleIfNotExists(): void {
    this.ifNotExists.update(v => !v);
    this.generate();
  }

  toggleSnakeCase(): void {
    this.snakeCaseColumns.update(v => !v);
    this.generate();
  }

  setInputFormat(format: 'auto' | 'json' | 'csv'): void {
    this.inputFormat.set(format);
    this.generate();
  }

  setCsvDelimiter(delim: CsvDelimiter | 'auto'): void {
    this.csvDelimiter.set(delim);
    this.generate();
  }

  onPanelPaste(text: string): void {
    this.rawJson = text;
    if (this.jsonPre?.nativeElement) this.jsonPre.nativeElement.innerText = text;
    this.generate();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    const lower = payload.filename.toLowerCase();
    if (lower.endsWith('.tsv')) {
      this.inputFormat.set('csv');
      this.csvDelimiter.set('\t');
    } else if (lower.endsWith('.csv')) {
      this.inputFormat.set('csv');
    } else if (lower.endsWith('.json')) {
      this.inputFormat.set('json');
    }
    this.onPanelPaste(payload.content);
  }

  async paste(el: HTMLElement): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    el.innerText = text;
    this.rawJson = text;
    this.generate();
  }

  loadExample(el?: HTMLElement | null, preset: 'json' | 'csv' | 'sql' = 'json'): void {
    const sample = preset === 'csv' ? SAMPLE_CSV : preset === 'sql' ? SAMPLE_SQL : SAMPLE_JSON;
    if (el) el.innerText = sample;
    else if (this.jsonPre?.nativeElement) this.jsonPre.nativeElement.innerText = sample;
    this.rawJson = sample;
    if (preset === 'sql' && this.mode() !== 'to-json' && this.mode() !== 'to-csv') {
      this.mode.set('to-json');
    } else if (preset !== 'sql' && (this.mode() === 'to-json' || this.mode() === 'to-csv')) {
      this.mode.set('both');
    }
    if (preset === 'csv' && this.inputFormat() === 'json') this.inputFormat.set('auto');
    if (preset === 'json' && this.inputFormat() === 'csv') this.inputFormat.set('auto');
    this.generate();
  }

  clear(): void {
    this.rawJson = '';
    if (this.jsonPre?.nativeElement) this.jsonPre.nativeElement.innerText = '';
    this.output.set('');
    this.parseError.set('');
    this.rowCount.set(0);
    this.columnCount.set(0);
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (!this.output()) return;
    const ext = this.mode() === 'to-json' ? 'json' : this.mode() === 'to-csv' ? 'csv' : 'sql';
    const mime = ext === 'json' ? 'application/json' : ext === 'csv' ? 'text/csv' : 'application/sql';
    downloadTextFile(`${this.tableName() || 'table'}.${ext}`, this.output(), mime);
  }

  private generate(): void {
    if (!this.rawJson.trim()) {
      this.output.set('');
      this.parseError.set('');
      this.rowCount.set(0);
      this.columnCount.set(0);
      return;
    }
    try {
      const res = generateSqlFromStructuredInput(this.rawJson, {
        dialect: this.dialect(),
        tableName: this.tableName(),
        mode: this.mode(),
        batchInsert: this.batchInsert(),
        whereKey: this.whereKey(),
        ifNotExists: this.ifNotExists(),
        snakeCaseColumns: this.snakeCaseColumns(),
        inputFormat: this.inputFormat(),
        delimiter: this.csvDelimiter(),
      });
      this.output.set(res.sql);
      this.detectedFormat.set(res.detectedFormat);
      this.rowCount.set(res.rowCount);
      this.columnCount.set(res.colCount);
      this.parseError.set('');
    } catch (e: unknown) {
      this.parseError.set(e instanceof Error ? e.message : 'Invalid JSON or CSV input');
      this.output.set('');
      this.rowCount.set(0);
      this.columnCount.set(0);
    }
  }
}
