import { AfterViewInit, Component, computed, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { OutputCopyVariant } from '../../shared/output-actions';
import { buildShareUrl, HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import {
  formatSql,
  formatSqlExportString,
  lintSql,
  minifySql,
  removeSqlNoLock,
  repairWrappedSql,
  SqlIndentStyle,
  SqlKeywordCase,
  SqlStringExportFormat,
} from '../sql-formatter.util';
import {
  SQL_DIALECT_MAP,
  SqlDialect,
} from '../sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-dialect-selector';
import { SqlDialectService } from '../sql-dialect.service';
import { computeEditorMetrics, formatBytes } from '../../json-converter/json-converter.util';

type FormatterMode = 'beautify' | 'minify';

const SAMPLE_SQL_BY_DIALECT: Record<SqlDialect, string> = {
  tsql: `with active_orders as (select o.id, o.customer_id, o.total_amount, o.created_at from [dbo].[orders] o with (nolock) where o.status in ('paid','shipped') and o.created_at >= '2026-01-01') select top 50 c.id, c.full_name, count(ao.id) as order_count, sum(ao.total_amount) as total_spent, case when sum(ao.total_amount) >= 1000 then 'VIP' else 'Standard' end as tier from [dbo].[customers] c inner join active_orders ao on ao.customer_id = c.id left join [dbo].[customer_profiles] cp on cp.customer_id = c.id where c.country = 'US' and c.is_active = 1 group by c.id, c.full_name having count(ao.id) > 1 order by total_spent desc;`,
  postgres: `with active_orders as (select o.id, o.customer_id, o.total_amount, o.created_at from orders o where o.status in ('paid','shipped') and o.created_at >= '2026-01-01') select c.id, c.full_name, count(ao.id) as order_count, sum(ao.total_amount) as total_spent, case when sum(ao.total_amount) >= 1000 then 'VIP' else 'Standard' end as tier from customers c inner join active_orders ao on ao.customer_id = c.id left join customer_profiles cp on cp.customer_id = c.id where c.country = 'US' and c.is_active = true group by c.id, c.full_name having count(ao.id) > 1 order by total_spent desc limit 50;`,
  mysql: "select c.id, c.full_name, count(o.id) as order_count, sum(o.total_amount) as total_spent from `customers` c inner join `orders` o on o.customer_id = c.id where o.status in ('paid', 'shipped') and c.is_active = 1 group by c.id, c.full_name order by total_spent desc limit 50;",
  mariadb: "select c.id, c.full_name, count(o.id) as order_count, sum(o.total_amount) as total_spent from `customers` c inner join `orders` o on o.customer_id = c.id where o.status in ('paid', 'shipped') and c.is_active = true group by c.id, c.full_name order by total_spent desc limit 50;",
  oracle: `DECLARE v_min NUMBER(10, 2) := 100; BEGIN SELECT c.id, NVL(c.full_name, 'Guest') AS full_name, COUNT(o.id) AS order_count, SUM(o.total_amount) AS total_spent FROM "customers" c INNER JOIN "orders" o ON o.customer_id = c.id WHERE o.status IN ('paid', 'shipped') AND o.total_amount >= v_min GROUP BY c.id, c.full_name ORDER BY total_spent DESC FETCH FIRST 50 ROWS ONLY; END;`,
  sqlite: `select c.id, c.full_name, count(o.id) as order_count, sum(o.total_amount) as total_spent from "customers" c left join "orders" o on o.customer_id = c.id where o.status in ('paid', 'shipped') and c.is_active = 1 group by c.id, c.full_name order by total_spent desc limit 50;`,
  snowflake: `select c.id, c.full_name, count(o.id) as order_count, sum(o.total_amount) as total_spent from "PUBLIC"."customers" c inner join "PUBLIC"."orders" o on o.customer_id = c.id where o.status in ('paid', 'shipped') qualify row_number() over (order by sum(o.total_amount) desc) <= 50;`,
  bigquery: "select c.id, c.full_name, count(o.id) as order_count, sum(o.total_amount) as total_spent from `analytics.customers` c inner join `analytics.orders` o on o.customer_id = c.id where o.status in ('paid', 'shipped') group by 1, 2 order by total_spent desc limit 50;",
};

@Component({
  selector: 'app-sql-formatter',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent, SqlDialectSelectorComponent],
  standalone: true,
  templateUrl: './sql-formatter.html',
  styleUrl: './sql-formatter.scss'
})
export class SqlFormatterTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly dialectService = inject(SqlDialectService);
  private readonly syntaxPipe = new SyntaxHighlightPipe();

  @ViewChild('sqlPre') sqlPre?: ElementRef<HTMLElement>;
  @ViewChild('outputPre') outputPre?: ElementRef<HTMLElement>;

  readonly dialect = signal<SqlDialect>(this.dialectService.dialect());
  readonly mode = signal<FormatterMode>('beautify');
  readonly keywordCase = signal<SqlKeywordCase>('upper');
  readonly functionCase = signal<SqlKeywordCase>('upper');
  readonly indent = signal<SqlIndentStyle>('2');
  readonly firstColNewLine = signal(false);
  readonly commaFirst = signal(false);
  readonly maxLineWidth = signal(80);
  readonly blankLinesBetweenStatements = signal(true);
  readonly showStyleOptions = signal(false);

  readonly input = signal('');
  readonly output = signal('');
  readonly copied = signal(false);
  readonly copyLabel = signal('Copy');
  readonly copyMenuOpen = signal(false);
  readonly lintMenuOpen = signal(false);
  readonly highlightedLine = signal<number | null>(null);
  readonly shared = signal(false);

  readonly lintWarnings = computed(() => lintSql(this.output() || this.input(), this.dialect()));
  readonly hasNolockWarning = computed(() => this.lintWarnings().some(w => w.rule === 'nolock' || w.rule === 'nolock-dialect'));
  readonly repairedWrapCount = computed(() =>
    this.input().trim() ? repairWrappedSql(this.input()).repairedCount : 0
  );
  readonly wrapWarningLabel = computed(() => {
    const c = this.repairedWrapCount();
    return c > 0 ? `Fix ${c} wrapped ${c === 1 ? 'token' : 'tokens'}` : '';
  });
  readonly lintBadgeLabel = computed(() => {
    const c = this.lintWarnings().length;
    return c > 0 ? `${c} lint ${c === 1 ? 'note' : 'notes'}` : '';
  });
  readonly outputMetricsLabel = computed(() =>
    `${this.statementCount()} ${this.statementCount() === 1 ? 'stmt' : 'stmts'} · ${this.lineCount()} ${this.lineCount() === 1 ? 'line' : 'lines'}`
  );
  readonly shareStateObj = computed(() => ({
    sql: this.input(),
    dialect: this.dialect(),
    mode: this.mode(),
    keywordCase: this.keywordCase(),
    functionCase: this.functionCase(),
    indent: this.indent(),
    firstColNewLine: this.firstColNewLine(),
    commaFirst: this.commaFirst(),
    maxLineWidth: this.maxLineWidth(),
    blankLinesBetweenStatements: this.blankLinesBetweenStatements(),
  }));
  readonly sqlCopyVariants: OutputCopyVariant[] = [
    { id: 'csharp-verbatim', label: 'C# @"..." string', icon: 'code', action: () => void this.copyAs('csharp-verbatim') },
    { id: 'csharp-raw', label: 'C# """ raw string', icon: 'data_object', action: () => void this.copyAs('csharp-raw') },
    { id: 'java-textblock', label: 'Java """ text block', icon: 'coffee', action: () => void this.copyAs('java-textblock') },
    { id: 'python-triple', label: 'Python """ string', icon: 'terminal', action: () => void this.copyAs('python-triple') },
    { id: 'js-template', label: 'JS template literal', icon: 'javascript', action: () => void this.copyAs('js-template') },
    { id: 'json-string', label: 'JSON-escaped string', icon: 'format_quote', action: () => void this.copyAs('json-string') },
  ];

  readonly inputStatsLabel = computed(() => {
    const m = computeEditorMetrics(this.input());
    return `${m.lines} ${m.lines === 1 ? 'line' : 'lines'} · ${m.chars.toLocaleString()} chars · ${formatBytes(m.bytes)}`;
  });

  readonly outputLines = computed(() => {
    const out = this.output();
    if (!out) return [];
    return out.split('\n').map((lineText, idx) => ({
      lineNo: idx + 1,
      tokens: this.syntaxPipe.transform(lineText, 'sql'),
    }));
  });

  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-dialect', label: 'SQL Dialect Converter', icon: 'translate' },
    { path: 'sql-params', label: 'Param Binder', icon: 'tune' },
    { path: 'sql-ddl-model', label: 'DDL → Models', icon: 'schema' },
    { path: 'sql-sp-dapper', label: 'SP → C# Dapper', icon: 'integration_instructions' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly dialectMeta = computed(() => SQL_DIALECT_MAP[this.dialect()]);

  readonly widths = [60, 80, 100, 120];

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.split-copy')) {
      this.copyMenuOpen.set(false);
    }
    if (!target?.closest('.lint-anchor') && !target?.closest('.status-badge.interactive')) {
      this.lintMenuOpen.set(false);
    }
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-formatter');
    const sharedState = readShareState<{
      sql?: string;
      dialect?: SqlDialect;
      mode?: FormatterMode;
      keywordCase?: SqlKeywordCase;
      functionCase?: SqlKeywordCase;
      indent?: SqlIndentStyle;
      firstColNewLine?: boolean;
      commaFirst?: boolean;
      maxLineWidth?: number;
      blankLinesBetweenStatements?: boolean;
    }>();
    if (sharedState?.dialect) this.dialect.set(sharedState.dialect);
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (sharedState?.keywordCase) this.keywordCase.set(sharedState.keywordCase);
    if (sharedState?.functionCase) this.functionCase.set(sharedState.functionCase);
    if (sharedState?.indent) this.indent.set(sharedState.indent);
    if (sharedState?.firstColNewLine !== undefined) this.firstColNewLine.set(sharedState.firstColNewLine);
    if (sharedState?.commaFirst !== undefined) this.commaFirst.set(sharedState.commaFirst);
    if (sharedState?.maxLineWidth !== undefined) this.maxLineWidth.set(sharedState.maxLineWidth);
    if (sharedState?.blankLinesBetweenStatements !== undefined) {
      this.blankLinesBetweenStatements.set(sharedState.blankLinesBetweenStatements);
    }
    const initial = incoming ?? sharedState?.sql ?? '';
    if (initial && !this.input()) {
      this.input.set(initial);
      if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = initial;
      this.run();
    } else if (!this.input() && shouldAutoLoadExample('sql-formatter')) {
      this.loadExample();
    }
  }

  applySqlText(text: string): void {
    this.input.set(text);
    if (this.sqlPre?.nativeElement) {
      this.sqlPre.nativeElement.innerText = text;
      this.sqlPre.nativeElement.scrollTop = 0;
    }
    this.run();
  }

  onSqlFileLoad(payload: { filename: string; content: string }): void {
    this.applySqlText(payload.content);
  }

  async share(): Promise<void> {
    if (!this.input().trim()) return;
    const url = buildShareUrl('sql-formatter', this.shareStateObj());
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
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
    insertPlainTextAtSelection(e.target as HTMLElement, text);
    setTimeout(() => {
      this.input.set((e.target as HTMLElement).innerText);
      this.run();
    });
  }

  setDialect(dialect: SqlDialect): void {
    this.dialect.set(dialect);
    this.dialectService.setDialect(dialect);
    this.run();
  }

  setMode(mode: FormatterMode): void {
    this.mode.set(mode);
    if (mode === 'minify') this.showStyleOptions.set(false);
    this.run();
  }

  setKeywordCase(kwCase: SqlKeywordCase): void {
    this.keywordCase.set(kwCase);
    this.run();
  }

  setFunctionCase(fnCase: SqlKeywordCase): void {
    this.functionCase.set(fnCase);
    this.run();
  }

  setIndent(indent: SqlIndentStyle): void {
    this.indent.set(indent);
    this.run();
  }

  toggleFirstColNewLine(): void {
    this.firstColNewLine.update(v => !v);
    this.run();
  }

  toggleCommaFirst(): void {
    this.commaFirst.update(v => !v);
    this.run();
  }

  toggleBlankLines(): void {
    this.blankLinesBetweenStatements.update(v => !v);
    this.run();
  }

  setMaxLineWidth(w: number): void {
    this.maxLineWidth.set(w);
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
    this.lintMenuOpen.set(false);
    if (this.sqlPre?.nativeElement) {
      this.sqlPre.nativeElement.innerText = '';
    }
  }

  toggleCopyMenu(event: Event): void {
    event.stopPropagation();
    this.lintMenuOpen.set(false);
    this.copyMenuOpen.update(v => !v);
  }

  toggleLintMenu(event: Event): void {
    event.stopPropagation();
    this.copyMenuOpen.set(false);
    this.lintMenuOpen.update(v => !v);
  }

  jumpToLintLine(lineNo: number): void {
    this.lintMenuOpen.set(false);
    this.highlightedLine.set(lineNo);
    const pre = this.outputPre?.nativeElement;
    if (pre) {
      const target = pre.querySelector<HTMLElement>(`[data-line="${lineNo}"]`);
      if (target) {
        const top = Math.max(0, target.offsetTop - pre.clientHeight / 3);
        pre.scrollTo({ top, behavior: 'smooth' });
      }
    }
    setTimeout(() => {
      if (this.highlightedLine() === lineNo) this.highlightedLine.set(null);
    }, 1800);
  }

  removeNolock(): void {
    const cleaned = removeSqlNoLock(this.input());
    this.input.set(cleaned);
    if (this.sqlPre?.nativeElement) {
      this.sqlPre.nativeElement.innerText = cleaned;
    }
    this.lintMenuOpen.set(false);
    this.run();
  }

  fixWrappedInput(): void {
    const { sql, repairedCount } = repairWrappedSql(this.input());
    if (!repairedCount) return;
    this.input.set(sql);
    if (this.sqlPre?.nativeElement) {
      this.sqlPre.nativeElement.innerText = sql;
    }
    this.run();
  }

  async copy(): Promise<void> {
    if (!this.output()) return;
    if (await copyToClipboard(this.output())) {
      this.copyLabel.set('Copied');
      this.copied.set(true);
      setTimeout(() => {
        this.copied.set(false);
        this.copyLabel.set('Copy');
      }, 2000);
    }
  }

  async copyAs(format: SqlStringExportFormat): Promise<void> {
    this.copyMenuOpen.set(false);
    if (!this.output()) return;
    const text = formatSqlExportString(this.output(), format);
    if (await copyToClipboard(text)) {
      this.copyLabel.set('Copied');
      this.copied.set(true);
      setTimeout(() => {
        this.copied.set(false);
        this.copyLabel.set('Copy');
      }, 2000);
    }
  }

  download(): void {
    this.copyMenuOpen.set(false);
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
          functionCase: this.functionCase(),
          indent: this.indent(),
          firstColumnOnNewLine: this.firstColNewLine(),
          commaFirst: this.commaFirst(),
          maxLineWidth: this.maxLineWidth(),
          blankLinesBetweenStatements: this.blankLinesBetweenStatements(),
        })
      );
    }
  }
}
