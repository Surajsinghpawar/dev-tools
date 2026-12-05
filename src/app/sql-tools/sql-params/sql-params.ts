import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { ToolHandoffService } from '../../shared/tool-handoff';
import { formatSql } from '../sql-formatter.util';
import { bindSqlParameters, extractSqlParameters, SqlDialect } from '../sql-tools.util';

@Component({
  selector: 'app-sql-params',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './sql-params.html',
  styleUrl: './sql-params.scss'
})
export class SqlParamsTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('sqlPre') sqlPre?: ElementRef<HTMLElement>;
  @ViewChild('paramsPre') paramsPre?: ElementRef<HTMLElement>;

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-params');
    if (incoming && !this.sqlInput()) {
      this.sqlInput.set(incoming);
      if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = incoming;
      this.detectedParams.set(extractSqlParameters(incoming));
      this.run();
    }
  }

  readonly sqlInput = signal('');
  readonly paramsInput = signal('');
  readonly dialect = signal<SqlDialect>('tsql');
  readonly autoFormat = signal(true);
  readonly outputMode = signal<'sql' | 'dapper'>('sql');

  readonly paramsLang = computed<SyntaxLanguage>(() => {
    const trimmed = this.paramsInput().trim();
    return trimmed.startsWith('{') || trimmed.startsWith('[') ? 'json' : 'connstr';
  });

  readonly detectedParams = signal<string[]>([]);
  readonly output = signal('');
  readonly boundCount = signal(0);
  readonly missingParams = signal<string[]>([]);
  readonly error = signal('');
  readonly copied = signal(false);

  readonly dialects: { value: SqlDialect; label: string }[] = [
    { value: 'tsql',     label: 'SQL Server' },
    { value: 'postgres', label: 'PostgreSQL' },
    { value: 'mysql',    label: 'MySQL' },
    { value: 'sqlite',   label: 'SQLite' },
  ];

  onSqlInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.sqlInput.set(el.innerText);
      this.detectedParams.set(extractSqlParameters(this.sqlInput()));
      this.run();
    });
  }

  onSqlPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => {
      this.sqlInput.set((e.target as HTMLElement).innerText);
      this.detectedParams.set(extractSqlParameters(this.sqlInput()));
      this.run();
    });
  }

  onParamsInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.paramsInput.set(el.innerText);
      this.run();
    });
  }

  onParamsPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => {
      this.paramsInput.set((e.target as HTMLElement).innerText);
      this.run();
    });
  }

  setDialect(dialect: SqlDialect): void {
    this.dialect.set(dialect);
    this.run();
  }

  toggleFormat(): void {
    this.autoFormat.set(!this.autoFormat());
    this.run();
  }

  setOutputMode(mode: 'sql' | 'dapper'): void {
    this.outputMode.set(mode);
    this.run();
  }

  scaffoldParams(): void {
    const names = this.detectedParams();
    if (!names.length) return;
    let template = '';
    if (names.every(n => /^\d+$/.test(n) || /^\$\d+$/.test(n))) {
      template = JSON.stringify(names.map((_, i) => `val_${i + 1}`), null, 2);
    } else {
      const obj: Record<string, string> = {};
      for (const n of names) obj[n.replace(/^[@:$]/, '')] = '';
      template = JSON.stringify(obj, null, 2);
    }
    this.paramsInput.set(template);
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = template;
    this.run();
  }

  loadExample(): void {
    const sampleSql =
      `SELECT u.id, u.email, o.total\nFROM [dbo].[users] u\nJOIN [dbo].[orders] o ON o.user_id = u.id\nWHERE u.tenant_id = @tenantId\n  AND o.status = @status\n  AND o.total >= @minTotal\n  AND u.deleted = @deleted;`;
    const sampleParams = JSON.stringify(
      { tenantId: 'org_42', status: 'paid', minTotal: 99.5, deleted: false },
      null,
      2
    );
    this.sqlInput.set(sampleSql);
    this.paramsInput.set(sampleParams);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = sampleSql;
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = sampleParams;
    this.detectedParams.set(extractSqlParameters(sampleSql));
    this.run();
  }

  clear(): void {
    this.sqlInput.set('');
    this.paramsInput.set('');
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = '';
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = '';
    this.detectedParams.set([]);
    this.output.set('');
    this.boundCount.set(0);
    this.missingParams.set([]);
    this.error.set('');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (!this.output()) return;
    const isDapper = this.outputMode() === 'dapper';
    downloadTextFile(isDapper ? 'DapperQuery.cs' : 'bound-query.sql', this.output());
  }

  private run(): void {
    const sql = this.sqlInput();
    if (!sql.trim()) {
      this.output.set('');
      this.boundCount.set(0);
      this.missingParams.set([]);
      this.error.set('');
      return;
    }
    try {
      const res = bindSqlParameters(sql, this.paramsInput(), this.dialect());
      const finalSql = this.autoFormat()
        ? formatSql(res.boundSql, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true })
        : res.boundSql;
      if (this.outputMode() === 'dapper') {
        this.output.set(this.buildDapperSnippet(sql));
      } else {
        this.output.set(finalSql);
      }
      this.boundCount.set(res.boundCount);
      this.missingParams.set(res.missing);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Parameter parsing error');
      this.output.set('');
    }
  }

  private buildDapperSnippet(rawSql: string): string {
    const formattedSql = this.autoFormat()
      ? formatSql(rawSql, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true })
      : rawSql.trim();
    const escapedSql = formattedSql.replace(/"/g, '""');
    const entries = this.extractDapperParams();
    const paramLines = entries.map(([k, v]) => `    ${k} = ${v}`).join(',\n');
    const paramBlock = entries.length
      ? `var parameters = new\n{\n${paramLines}\n};\n\n`
      : '';
    const arg = entries.length ? ', parameters' : '';
    return `const string sql = @"\n${escapedSql}\n";\n\n${paramBlock}var rows = (await connection.QueryAsync<dynamic>(sql${arg})).ToList();`;
  }

  private extractDapperParams(): [string, string][] {
    const names = this.detectedParams().map(n => n.replace(/^[@:$]/, '')).filter(Boolean);
    let parsed: Record<string, unknown> = {};
    const raw = this.paramsInput().trim();
    if (raw.startsWith('{')) {
      try {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) parsed = obj as Record<string, unknown>;
      } catch {
        // Ignore partial JSON while typing; fall back to detected parameter names
      }
    } else if (raw) {
      for (const line of raw.split(/\r?\n/)) {
        const eq = line.indexOf('=');
        if (eq > 0) parsed[line.slice(0, eq).trim().replace(/^[@:$]/, '')] = line.slice(eq + 1).trim();
      }
    }
    const keys = names.length ? names : Object.keys(parsed);
    return keys.map(k => [k.replace(/[^A-Za-z0-9_]/g, '_'), this.toCSharpLiteral(parsed[k])]);
  }

  private toCSharpLiteral(val: unknown): string {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    return JSON.stringify(String(val));
  }
}
