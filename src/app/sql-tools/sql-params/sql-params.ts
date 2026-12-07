import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { OutputActionsComponent } from '../../shared/output-actions';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { formatSql } from '../sql-formatter.util';
import { bindSqlParameters, extractSqlParameters, parseSqlParamInput, serializeSqlLiteral, SqlDialect } from '../sql-tools.util';

type ParamOutputMode = 'sql' | 'dapper' | 'csharp-cmd' | 'jdbc' | 'spring-jdbc';

const SAMPLE_SQL_TSQL =
  `SELECT u.id, u.email, o.total\nFROM [dbo].[users] u\nJOIN [dbo].[orders] o ON o.user_id = u.id\nWHERE u.tenant_id = @tenantId\n  AND o.status = @status\n  AND o.total >= @minTotal\n  AND u.deleted = @deleted;`;
const SAMPLE_PARAMS_TSQL = JSON.stringify(
  { tenantId: 'org_42', status: 'paid', minTotal: 99.5, deleted: false },
  null,
  2
);
const SAMPLE_SQL_PG =
  `SELECT id, email, status, total_amount\nFROM orders\nWHERE customer_id = $1\n  AND status = $2\n  AND total_amount >= $3;`;
const SAMPLE_PARAMS_PG = JSON.stringify([42, 'paid', 99.5], null, 2);

@Component({
  selector: 'app-sql-params',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, OutputActionsComponent],
  standalone: true,
  templateUrl: './sql-params.html',
  styleUrl: './sql-params.scss'
})
export class SqlParamsTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('sqlPre') sqlPre?: ElementRef<HTMLElement>;
  @ViewChild('paramsPre') paramsPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-formatter', label: 'SQL Formatter', icon: 'format_align_left' },
    { path: 'sql-dialect', label: 'SQL Dialect Conv', icon: 'translate' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-params');
    const sharedState = readShareState<{
      sql?: string;
      params?: string;
      dialect?: SqlDialect;
      autoFormat?: boolean;
      outputMode?: ParamOutputMode;
    }>();
    if (sharedState?.dialect) this.dialect.set(sharedState.dialect);
    if (sharedState?.autoFormat !== undefined) this.autoFormat.set(sharedState.autoFormat);
    if (sharedState?.outputMode) this.outputMode.set(sharedState.outputMode);
    if (sharedState?.params) {
      this.paramsInput.set(sharedState.params);
      if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = sharedState.params;
    }
    const initialSql = incoming ?? sharedState?.sql ?? '';
    if (initialSql && !this.sqlInput()) {
      this.sqlInput.set(initialSql);
      if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = initialSql;
      this.detectedParams.set(extractSqlParameters(initialSql));
      this.run();
    } else if (!this.sqlInput() && shouldAutoLoadExample('sql-params')) {
      this.loadExample();
    }
  }

  readonly sqlInput = signal('');
  readonly paramsInput = signal('');
  readonly dialect = signal<SqlDialect>('tsql');
  readonly autoFormat = signal(true);
  readonly outputMode = signal<ParamOutputMode>('sql');

  readonly outputSyntax = computed<SyntaxLanguage>(() => {
    const m = this.outputMode();
    if (m === 'dapper' || m === 'csharp-cmd') return 'csharp';
    if (m === 'jdbc' || m === 'spring-jdbc') return 'java';
    return 'sql';
  });

  readonly downloadFilename = computed(() => {
    const map: Record<ParamOutputMode, string> = {
      sql: 'bound-query.sql',
      dapper: 'DapperParams.cs',
      'csharp-cmd': 'SqlCommandParams.cs',
      jdbc: 'PreparedStatementQuery.java',
      'spring-jdbc': 'NamedJdbcQuery.java',
    };
    return map[this.outputMode()];
  });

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
    insertPlainTextAtSelection(e.target as HTMLElement, text);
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
    insertPlainTextAtSelection(e.target as HTMLElement, text);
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

  setOutputMode(mode: ParamOutputMode): void {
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

  loadExample(preset: 'tsql' | 'pg' = 'tsql'): void {
    const sampleSql = preset === 'pg' ? SAMPLE_SQL_PG : SAMPLE_SQL_TSQL;
    const sampleParams = preset === 'pg' ? SAMPLE_PARAMS_PG : SAMPLE_PARAMS_TSQL;
    this.dialect.set(preset === 'pg' ? 'postgres' : 'tsql');
    this.sqlInput.set(sampleSql);
    this.paramsInput.set(sampleParams);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = sampleSql;
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = sampleParams;
    this.detectedParams.set(extractSqlParameters(sampleSql));
    this.run();
  }

  async pasteSql(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.sqlInput.set(text);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = text;
    this.detectedParams.set(extractSqlParameters(text));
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
      const mode = this.outputMode();
      if (mode === 'dapper') {
        this.output.set(this.buildDapperSnippet(sql));
      } else if (mode === 'csharp-cmd') {
        this.output.set(this.buildCSharpCommandSnippet(sql));
      } else if (mode === 'jdbc') {
        this.output.set(this.buildJdbcSnippet(sql));
      } else if (mode === 'spring-jdbc') {
        this.output.set(this.buildSpringJdbcSnippet(sql));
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

  private buildCSharpCommandSnippet(rawSql: string): string {
    const formattedSql = this.autoFormat()
      ? formatSql(rawSql, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true })
      : rawSql.trim();
    const escapedSql = formattedSql.replace(/"/g, '""');
    const entries = this.extractDapperParams();
    const adds = entries.map(([k, v]) => `cmd.Parameters.AddWithValue("@${k}", ${v === 'null' ? 'DBNull.Value' : v});`).join('\n');
    const block = adds ? `${adds}\n` : '';
    return `const string sql = @"\n${escapedSql}\n";\n\nawait using var cmd = new SqlCommand(sql, connection);\n${block}await using var reader = await cmd.ExecuteReaderAsync();`;
  }

  private buildJdbcSnippet(rawSql: string): string {
    const formattedSql = this.autoFormat()
      ? formatSql(rawSql, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true })
      : rawSql.trim();
    const { jdbcSql, values } = this.prepareJdbcStatement(formattedSql);
    const escapedSql = jdbcSql.replace(/\\/g, '\\\\').replace(/"""/g, '\\"""');
    const setters = values
      .map((val, idx) => `    ps.${this.jdbcSetter(idx + 1, val)};`)
      .join('\n');
    return `String sql = """\n${escapedSql}\n""";\n\ntry (PreparedStatement ps = connection.prepareStatement(sql)) {\n${setters ? setters + '\n' : ''}    try (ResultSet rs = ps.executeQuery()) {\n        // process rows\n    }\n}`;
  }

  private buildSpringJdbcSnippet(rawSql: string): string {
    const formattedSql = this.autoFormat()
      ? formatSql(rawSql, { keywordCase: 'upper', indent: '2', blankLinesBetweenStatements: true })
      : rawSql.trim();
    const springSql = this.normalizeNamedPlaceholders(formattedSql, ':');
    const escapedSql = springSql.replace(/\\/g, '\\\\').replace(/"""/g, '\\"""');
    const entries = this.extractTypedParams();
    const adds = entries.map(([k, v]) => `    .addValue(${JSON.stringify(k)}, ${this.toJavaLiteral(v)})`).join('\n');
    const paramDecl = entries.length
      ? `var params = new MapSqlParameterSource()\n${adds};\nvar rows = namedJdbc.queryForList(sql, params);`
      : `var rows = namedJdbc.queryForList(sql, Map.of());`;
    return `String sql = """\n${escapedSql}\n""";\n\n${paramDecl}`;
  }

  private prepareJdbcStatement(sql: string): { jdbcSql: string; values: unknown[] } {
    const { named, positional } = parseSqlParamInput(this.paramsInput() || '{}');
    const values: unknown[] = [];
    let posIdx = 0;
    const jdbcSql = this.replaceParamsOutsideStrings(sql, (token) => {
      if (token === '?') {
        const key = String(posIdx + 1);
        const val = posIdx < positional.length ? positional[posIdx] : Object.hasOwn(named, key) ? named[key] : null;
        posIdx++;
        values.push(val);
        return '?';
      }
      const bare = token.slice(1);
      if (token.startsWith('$') && /^\d+$/.test(bare)) {
        const idx = Number(bare) - 1;
        values.push(idx >= 0 && idx < positional.length ? positional[idx] : named[bare] ?? null);
      } else {
        values.push(Object.hasOwn(named, token) ? named[token] : Object.hasOwn(named, bare) ? named[bare] : null);
      }
      return '?';
    });
    return { jdbcSql, values };
  }

  private normalizeNamedPlaceholders(sql: string, prefix: ':' | '@'): string {
    return this.replaceParamsOutsideStrings(sql, (token) => {
      if (token === '?') return '?';
      return `${prefix}${token.slice(1)}`;
    });
  }

  private replaceParamsOutsideStrings(sql: string, onParam: (token: string) => string): string {
    let out = '';
    for (let i = 0; i < sql.length; i++) {
      const ch = sql[i];
      if (ch === '-' && sql[i + 1] === '-') {
        const end = sql.indexOf('\n', i);
        const stop = end === -1 ? sql.length : end;
        out += sql.slice(i, stop);
        i = stop - 1;
        continue;
      }
      if (ch === '/' && sql[i + 1] === '*') {
        const end = sql.indexOf('*/', i + 2);
        const stop = end === -1 ? sql.length : end + 2;
        out += sql.slice(i, stop);
        i = stop - 1;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        const q = ch;
        let j = i + 1;
        while (j < sql.length) {
          if (sql[j] === q && sql[j + 1] === q) { j += 2; continue; }
          if (sql[j] === q) { j++; break; }
          j++;
        }
        out += sql.slice(i, j);
        i = j - 1;
        continue;
      }
      if (ch === '?' && sql[i + 1] !== '?') {
        out += onParam('?');
        continue;
      }
      if ((ch === '@' || ch === '$' || (ch === ':' && sql[i + 1] !== ':')) && /[A-Za-z0-9_]/.test(sql[i + 1] ?? '')) {
        let j = i + 1;
        while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j++;
        out += onParam(sql.slice(i, j));
        i = j - 1;
        continue;
      }
      out += ch;
    }
    return out;
  }

  private extractTypedParams(): [string, unknown][] {
    const names = this.detectedParams().map(n => n.replace(/^[@:$]/, '')).filter(Boolean);
    const { named } = parseSqlParamInput(this.paramsInput() || '{}');
    const keys = names.length ? names : Object.keys(named).filter(k => !/^[@:$]/.test(k));
    return keys.map(k => [k.replace(/[^A-Za-z0-9_]/g, '_'), named[k]]);
  }

  private jdbcSetter(pos: number, val: unknown): string {
    if (val === null || val === undefined) return `setObject(${pos}, null)`;
    if (typeof val === 'boolean') return `setBoolean(${pos}, ${val})`;
    if (typeof val === 'number') {
      return Number.isInteger(val) ? `setLong(${pos}, ${val}L)` : `setDouble(${pos}, ${val})`;
    }
    return `setString(${pos}, ${JSON.stringify(String(val))})`;
  }

  private toJavaLiteral(val: unknown): string {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'boolean') return String(val);
    if (typeof val === 'number') return Number.isInteger(val) ? `${val}L` : String(val);
    return JSON.stringify(String(val));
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
