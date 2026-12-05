import { AfterViewInit, Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { SendToMenuComponent } from '../../shared/send-to';
import { HandoffTarget, ToolHandoffService } from '../../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { SqlDialect } from '../sql-tools.util';
import { convertSqlDialect } from './sql-dialect.util';

const SAMPLE_TSQL = `CREATE TABLE [dbo].[Orders] (
  [OrderId] UNIQUEIDENTIFIER NOT NULL,
  [CustomerId] INT IDENTITY(1,1) NOT NULL,
  [Notes] NVARCHAR(MAX) NULL,
  [IsPaid] BIT NOT NULL,
  [CreatedAt] DATETIMEOFFSET NOT NULL
);

SELECT TOP 25 [Id], ISNULL([Notes], '') AS [Notes], GETDATE() AS [NowUtc]
FROM [dbo].[Orders] WITH (NOLOCK)
WHERE [IsPaid] = 1
ORDER BY [CreatedAt] DESC;`;

@Component({
  selector: 'app-sql-dialect',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, SendToMenuComponent],
  templateUrl: './sql-dialect.html',
  styleUrl: './sql-dialect.scss',
})
export class SqlDialectTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('sqlPre') sqlPre?: ElementRef<HTMLElement>;

  readonly fromDialect = signal<SqlDialect>('tsql');
  readonly toDialect = signal<SqlDialect>('postgres');
  readonly formatOutput = signal(true);
  readonly input = signal('');
  readonly output = signal('');
  readonly notes = signal<string[]>([]);
  readonly copied = signal(false);

  readonly dialects: { value: SqlDialect; label: string }[] = [
    { value: 'tsql', label: 'SQL Server' },
    { value: 'postgres', label: 'PostgreSQL' },
    { value: 'mysql', label: 'MySQL' },
    { value: 'sqlite', label: 'SQLite' },
  ];

  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-formatter', label: 'SQL Formatter', icon: 'format_align_left' },
    { path: 'sql-params', label: 'Param Binder', icon: 'tune' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-dialect');
    if (incoming && !this.input()) {
      this.input.set(incoming);
      if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = incoming;
      this.run();
    }
  }

  onInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.input.set(el.innerText);
      this.run();
    });
  }

  onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => {
      this.input.set((e.target as HTMLElement).innerText);
      this.run();
    });
  }

  setFrom(d: SqlDialect): void { this.fromDialect.set(d); this.run(); }
  setTo(d: SqlDialect): void { this.toDialect.set(d); this.run(); }
  toggleFormat(): void { this.formatOutput.update(v => !v); this.run(); }

  swap(): void {
    const out = this.output();
    const nextFrom = this.toDialect();
    const nextTo = this.fromDialect();
    this.fromDialect.set(nextFrom);
    this.toDialect.set(nextTo);
    if (out) {
      this.input.set(out);
      if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = out;
    }
    this.run();
  }

  loadExample(): void {
    this.fromDialect.set('tsql');
    this.toDialect.set('postgres');
    this.input.set(SAMPLE_TSQL);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = SAMPLE_TSQL;
    this.run();
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
    this.notes.set([]);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = '';
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    if (this.output()) downloadTextFile(`converted-${this.toDialect()}.sql`, this.output(), 'application/sql');
  }

  private run(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      this.notes.set([]);
      return;
    }
    const res = convertSqlDialect(raw, this.fromDialect(), this.toDialect(), this.formatOutput());
    this.output.set(res.sql);
    this.notes.set(res.notes);
  }
}
