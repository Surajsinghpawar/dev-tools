import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { formatSql } from '../sql-formatter.util';
import {
  bindSqlParameters,
  ExtractedSqlParamInfo,
  inspectSqlParameters,
  parseSqlParamInput,
  resolveParamLookup,
  SqlDialect,
  transformSqlParameters
} from '../sql-tools.util';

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
const SAMPLE_SQL_EXEC =
  `EXEC dbo.sp_test\n  @userId = @userId,\n  @status = @status,\n  @includeInactive = @includeInactive;`;
const SAMPLE_PARAMS_EXEC = JSON.stringify({ userId: 1042, status: 'active', includeInactive: false }, null, 2);

@Component({
  selector: 'app-sql-params',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent],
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
      this.syncDetectedParams(initialSql);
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

  readonly detectedParamInfos = signal<ExtractedSqlParamInfo[]>([]);
  readonly detectedParams = computed(() => this.detectedParamInfos().map(p => p.key));
  readonly inlineDefaultsMap = computed(() => {
    const map = new Map<string, ExtractedSqlParamInfo>();
    for (const info of this.detectedParamInfos()) {
      if (info.hasInlineValue) map.set(info.key, info);
    }
    return map;
  });
  readonly output = signal('');
  readonly boundCount = signal(0);
  readonly missingParams = signal<string[]>([]);
  readonly error = signal('');
  readonly copied = signal(false);

  private paramsEdited = false;

  private syncDetectedParams(sql: string): void {
    this.detectedParamInfos.set(inspectSqlParameters(sql, true));
  }

  readonly dialects: { value: SqlDialect; label: string }[] = [
    { value: 'tsql',     label: 'SQL Server' },
    { value: 'postgres', label: 'PostgreSQL' },
    { value: 'mysql',    label: 'MySQL' },
    { value: 'sqlite',   label: 'SQLite' },
  ];

  onPanelSqlPaste(text: string): void {
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = text;
    this.applySqlChange(text);
  }

  onPanelSqlFile(payload: { filename: string; content: string }): void {
    this.onPanelSqlPaste(payload.content);
  }

  clearSqlOnly(): void {
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = '';
    this.applySqlChange('');
  }

  onPanelParamsPaste(text: string): void {
    this.paramsEdited = true;
    this.paramsInput.set(text);
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = text;
    this.run();
  }

  clearParamsOnly(): void {
    this.paramsEdited = false;
    this.paramsInput.set('');
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = '';
    this.run();
  }

  onSqlInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => this.applySqlChange(el.innerText));
  }

  onSqlPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    insertPlainTextAtSelection(e.target as HTMLElement, text);
    setTimeout(() => this.applySqlChange((e.target as HTMLElement).innerText));
  }

  onParamsInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.paramsEdited = true;
      this.paramsInput.set(el.innerText);
      this.run();
    });
  }

  onParamsPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    insertPlainTextAtSelection(e.target as HTMLElement, text);
    setTimeout(() => {
      this.paramsEdited = true;
      this.paramsInput.set((e.target as HTMLElement).innerText);
      this.run();
    });
  }

  paramFieldValue(param: string): string {
    try {
      const parsed = parseSqlParamInput(this.paramsInput());
      if (/^\d+$/.test(param) || /^\$\d+$/.test(param)) {
        const idx = Number(param.replace('$', '')) - 1;
        if (idx >= 0 && idx < parsed.positional.length) {
          return this.formatInlineValue(parsed.positional[idx]);
        }
        const looked = resolveParamLookup(parsed, param);
        return looked.found ? this.formatInlineValue(looked.value) : '';
      }
      const looked = resolveParamLookup(parsed, param);
      if (looked.found) return this.formatInlineValue(looked.value);
      const inline = this.inlineDefaultsMap().get(param);
      return inline ? this.formatInlineValue(inline.defaultValue) : '';
    } catch {
      const inline = this.inlineDefaultsMap().get(param);
      return inline ? this.formatInlineValue(inline.defaultValue) : '';
    }
  }

  onParamFieldInput(param: string, e: Event): void {
    const rawVal = (e.target as HTMLInputElement).value;
    this.paramsEdited = true;
    const names = this.detectedParams();
    const isPositionalOnly = names.every(n => /^\d+$/.test(n) || /^\$\d+$/.test(n));

    if (isPositionalOnly) {
      let arr: unknown[] = [];
      try {
        const parsed = parseSqlParamInput(this.paramsInput());
        arr = [...parsed.positional];
      } catch {
        arr = [];
      }
      const idx = Math.max(0, Number(param.replace('$', '')) - 1);
      while (arr.length <= idx) arr.push('');
      arr[idx] = rawVal === '' ? null : this.parseInlineValue(rawVal);
      const next = JSON.stringify(arr, null, 2);
      this.paramsInput.set(next);
      if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = next;
      this.run();
      return;
    }

    const obj: Record<string, unknown> = {};
    try {
      const parsed = parseSqlParamInput(this.paramsInput());
      for (const p of names) {
        if (/^\d+$/.test(p)) continue;
        const bare = p.replace(/^[@:$]/, '');
        const looked = resolveParamLookup(parsed, p);
        if (looked.found) obj[bare] = looked.value;
      }
    } catch {
      // Ignore partial raw JSON when switching back to inline field edit
    }
    const bareParam = param.replace(/^[@:$]/, '');
    const inlineInfo = this.inlineDefaultsMap().get(param);
    if (rawVal === '') {
      delete obj[bareParam];
    } else {
      obj[bareParam] = this.parseInlineValue(rawVal);
    }

    if (inlineInfo && rawVal !== '' && obj[bareParam] === inlineInfo.defaultValue && !Object.keys(obj).some(k => k !== bareParam)) {
      // Even when overriding back to same scalar explicitly, keep edited JSON intact
    }

    const next = Object.keys(obj).length ? JSON.stringify(obj, null, 2) : '';
    this.paramsInput.set(next);
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = next;
    this.run();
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
    this.paramsEdited = true;
    let parsed: ReturnType<typeof parseSqlParamInput> | null = null;
    try {
      parsed = parseSqlParamInput(this.paramsInput());
    } catch {
      parsed = null;
    }
    let template = '';
    if (names.every(n => /^\d+$/.test(n) || /^\$\d+$/.test(n))) {
      const values = names.map((n, i) => {
        const idx = Number(n.replace('$', '')) - 1;
        return parsed && idx >= 0 && idx < parsed.positional.length ? parsed.positional[idx] : `val_${i + 1}`;
      });
      template = JSON.stringify(values, null, 2);
    } else {
      const obj: Record<string, unknown> = {};
      for (const n of names) {
        const bare = n.replace(/^[@:$]/, '');
        const looked = parsed ? resolveParamLookup(parsed, n) : { found: false, value: undefined };
        const inline = this.inlineDefaultsMap().get(n);
        obj[bare] = looked.found ? looked.value : inline ? inline.defaultValue : '';
      }
      template = JSON.stringify(obj, null, 2);
    }
    this.paramsInput.set(template);
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = template;
    this.run();
  }

  loadExample(preset: 'tsql' | 'pg' | 'exec' = 'tsql'): void {
    this.paramsEdited = false;
    const sampleSql = preset === 'pg' ? SAMPLE_SQL_PG : preset === 'exec' ? SAMPLE_SQL_EXEC : SAMPLE_SQL_TSQL;
    const sampleParams = preset === 'pg' ? SAMPLE_PARAMS_PG : preset === 'exec' ? SAMPLE_PARAMS_EXEC : SAMPLE_PARAMS_TSQL;
    this.dialect.set(preset === 'pg' ? 'postgres' : 'tsql');
    this.sqlInput.set(sampleSql);
    this.paramsInput.set(sampleParams);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = sampleSql;
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = sampleParams;
    this.syncDetectedParams(sampleSql);
    this.run();
  }

  async pasteSql(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = text;
    this.applySqlChange(text);
  }

  clear(): void {
    this.paramsEdited = false;
    this.sqlInput.set('');
    this.paramsInput.set('');
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = '';
    if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = '';
    this.detectedParamInfos.set([]);
    this.output.set('');
    this.boundCount.set(0);
    this.missingParams.set([]);
    this.error.set('');
  }

  private applySqlChange(nextSql: string): void {
    this.sqlInput.set(nextSql);
    this.syncDetectedParams(nextSql);
    const detected = this.detectedParams();
    const hasInlineDefaults = this.inlineDefaultsMap().size > 0;

    const trimmedParams = this.paramsInput().trim();
    const isUntouchedPreset =
      !this.paramsEdited &&
      (trimmedParams === SAMPLE_PARAMS_TSQL.trim() ||
        trimmedParams === SAMPLE_PARAMS_PG.trim() ||
        trimmedParams === SAMPLE_PARAMS_EXEC.trim());
    if (isUntouchedPreset && detected.length) {
      const parsed = parseSqlParamInput(trimmedParams);
      const hasAnyMatch = detected.some((p) => {
        if (/^\d+$/.test(p)) return Number(p) - 1 < parsed.positional.length && parsed.isPurePositional;
        return resolveParamLookup(parsed, p).found;
      });
      if (!hasAnyMatch || hasInlineDefaults) {
        this.paramsInput.set('');
        if (this.paramsPre?.nativeElement) this.paramsPre.nativeElement.innerText = '';
      }
    }
    this.run();
  }

  private formatInlineValue(val: unknown): string {
    if (val === undefined) return '';
    if (val === null) return 'null';
    if (val === '') return '""';
    return String(val);
  }

  private parseInlineValue(raw: string): unknown {
    const trimmed = raw.trim();
    if (trimmed === 'null' || trimmed === 'NULL') return null;
    if (trimmed === 'true' || trimmed === 'TRUE') return true;
    if (trimmed === 'false' || trimmed === 'FALSE') return false;
    if (trimmed === '""' || trimmed === "''") return '';
    if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(trimmed)) return Number(trimmed);
    if ((trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) ||
        (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2)) {
      return trimmed.slice(1, -1);
    }
    return raw;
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
      const res = bindSqlParameters(sql, this.paramsInput(), this.dialect(), {
        includeAssignedExecValues: true,
      });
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
    return transformSqlParameters(sql, (token) => onParam(token));
  }

  private extractTypedParams(): [string, unknown][] {
    const rawNames = this.detectedParams();
    const names = rawNames.map(n => n.replace(/^[@:$]/, '')).filter(Boolean);
    const parsed = parseSqlParamInput(this.paramsInput() || '{}');
    const inlineMap = this.inlineDefaultsMap();
    if (names.length) {
      return rawNames.map((rawName, idx) => {
        const k = rawName.replace(/^[@:$]/, '');
        const looked = resolveParamLookup(parsed, rawName);
        if (looked.found) return [k.replace(/[^A-Za-z0-9_]/g, '_'), looked.value];
        const inline = inlineMap.get(rawName);
        if (inline) return [k.replace(/[^A-Za-z0-9_]/g, '_'), inline.defaultValue];
        const fallback = parsed.isPurePositional && idx < parsed.positional.length ? parsed.positional[idx] : undefined;
        return [k.replace(/[^A-Za-z0-9_]/g, '_'), fallback];
      });
    }
    const keys = Object.keys(parsed.named).filter(k => !/^[@:$]/.test(k));
    return keys.map((k, idx) => {
      const looked = resolveParamLookup(parsed, k);
      const fallback = parsed.isPurePositional && idx < parsed.positional.length ? parsed.positional[idx] : undefined;
      return [k.replace(/[^A-Za-z0-9_]/g, '_'), looked.found ? looked.value : fallback];
    });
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
    return this.extractTypedParams().map(([k, val]) => [k, this.toCSharpLiteral(val)]);
  }

  private toCSharpLiteral(val: unknown): string {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    return JSON.stringify(String(val));
  }
}
