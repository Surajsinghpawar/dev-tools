import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { SendToMenuComponent } from '../../shared/send-to';
import { buildShareUrl, HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { formatSql, lintSql, minifySql, SqlIndentStyle, SqlKeywordCase } from '../sql-formatter.util';
import { SqlDialect } from '../sql-tools.util';

type FormatterMode = 'beautify' | 'minify';

const SAMPLE_SQL_BY_DIALECT: Record<SqlDialect, string> = {
  tsql: `with active_orders as (select o.id, o.customer_id, o.total_amount, o.created_at from [dbo].[orders] o with (nolock) where o.status in ('paid','shipped') and o.created_at >= '2026-01-01') select top 50 c.id, c.full_name, count(ao.id) as order_count, sum(ao.total_amount) as total_spent, case when sum(ao.total_amount) >= 1000 then 'VIP' else 'Standard' end as tier from [dbo].[customers] c inner join active_orders ao on ao.customer_id = c.id left join [dbo].[customer_profiles] cp on cp.customer_id = c.id where c.country = 'US' and c.is_active = 1 group by c.id, c.full_name having count(ao.id) > 1 order by total_spent desc;`,
  postgres: `with active_orders as (select o.id, o.customer_id, o.total_amount, o.created_at from orders o where o.status in ('paid','shipped') and o.created_at >= '2026-01-01') select c.id, c.full_name, count(ao.id) as order_count, sum(ao.total_amount) as total_spent, case when sum(ao.total_amount) >= 1000 then 'VIP' else 'Standard' end as tier from customers c inner join active_orders ao on ao.customer_id = c.id left join customer_profiles cp on cp.customer_id = c.id where c.country = 'US' and c.is_active = true group by c.id, c.full_name having count(ao.id) > 1 order by total_spent desc limit 50;`,
  mysql: "select c.id, c.full_name, count(o.id) as order_count, sum(o.total_amount) as total_spent from `customers` c inner join `orders` o on o.customer_id = c.id where o.status in ('paid', 'shipped') and c.is_active = 1 group by c.id, c.full_name order by total_spent desc limit 50;",
  sqlite: `select c.id, c.full_name, count(o.id) as order_count, sum(o.total_amount) as total_spent from "customers" c left join "orders" o on o.customer_id = c.id where o.status in ('paid', 'shipped') and c.is_active = 1 group by c.id, c.full_name order by total_spent desc limit 50;`
};

@Component({
  selector: 'app-sql-formatter',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, SendToMenuComponent],
  standalone: true,
  templateUrl: './sql-formatter.html',
  styleUrl: './sql-formatter.scss'
})
export class SqlFormatterTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('sqlPre') sqlPre?: ElementRef<HTMLElement>;

  readonly dialect = signal<SqlDialect>('tsql');
  readonly mode = signal<FormatterMode>('beautify');
  readonly keywordCase = signal<SqlKeywordCase>('upper');
  readonly indent = signal<SqlIndentStyle>('2');
  readonly input = signal('');
  readonly output = signal('');
  readonly copied = signal(false);
  readonly shared = signal(false);
  readonly lintWarnings = computed(() => lintSql(this.input()));
  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-dialect', label: 'SQL Dialect Converter', icon: 'translate' },
    { path: 'sql-params', label: 'Param Binder', icon: 'tune' },
    { path: 'sql-sp-dapper', label: 'SP → C# Dapper', icon: 'integration_instructions' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-formatter');
    const sharedState = readShareState<{ sql?: string; dialect?: SqlDialect }>();
    if (sharedState?.dialect) this.dialect.set(sharedState.dialect);
    const initial = incoming ?? sharedState?.sql ?? '';
    if (initial && !this.input()) {
      this.input.set(initial);
      if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = initial;
      this.run();
    }
  }

  async share(): Promise<void> {
    if (!this.input().trim()) return;
    const url = buildShareUrl('sql-formatter', { sql: this.input(), dialect: this.dialect() });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  readonly dialects: { value: SqlDialect; label: string }[] = [
    { value: 'tsql',     label: 'SQL Server' },
    { value: 'postgres', label: 'PostgreSQL' },
    { value: 'mysql',    label: 'MySQL' },
    { value: 'sqlite',   label: 'SQLite' },
  ];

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

  setDialect(dialect: SqlDialect): void {
    this.dialect.set(dialect);
  }

  setMode(mode: FormatterMode): void {
    this.mode.set(mode);
    this.run();
  }

  setKeywordCase(kwCase: SqlKeywordCase): void {
    this.keywordCase.set(kwCase);
    this.run();
  }

  setIndent(indent: SqlIndentStyle): void {
    this.indent.set(indent);
    this.run();
  }

  loadExample(): void {
    const sample = SAMPLE_SQL_BY_DIALECT[this.dialect()];
    this.input.set(sample);
    if (this.sqlPre?.nativeElement) {
      this.sqlPre.nativeElement.innerText = sample;
    }
    this.run();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.input.set(text);
    if (this.sqlPre?.nativeElement) {
      this.sqlPre.nativeElement.innerText = text;
    }
    this.run();
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
    if (this.sqlPre?.nativeElement) {
      this.sqlPre.nativeElement.innerText = '';
    }
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (this.output()) downloadTextFile('formatted.sql', this.output(), 'application/sql');
  }

  statementCount(): number {
    const sql = this.output().trim();
    if (!sql) return 0;
    return sql.split(';').filter(s => s.trim().length > 0).length;
  }

  lineCount(): number {
    const sql = this.output();
    return sql ? sql.split('\n').length : 0;
  }

  private run(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      return;
    }
    if (this.mode() === 'minify') {
      this.output.set(minifySql(raw, this.keywordCase()));
    } else {
      this.output.set(
        formatSql(raw, {
          keywordCase: this.keywordCase(),
          indent: this.indent(),
          blankLinesBetweenStatements: true,
        })
      );
    }
  }
}
