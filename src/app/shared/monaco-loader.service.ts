import { Injectable } from '@angular/core';
import type * as Monaco from 'monaco-editor';
import { formatSql, lintSql } from '../sql-tools/sql-formatter.util';
import {
  computeSqlSuggestions,
  extractSqlAliases,
  mergeCompletionTables,
  type SqlCompletionTableInfo,
} from './sql-intellisense.util';

export { type SqlCompletionTableInfo } from './sql-intellisense.util';

export interface CodeEditorMarker {
  line: number;
  column?: number;
  endLine?: number;
  endColumn?: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

type SqlContextProvider = () => SqlCompletionTableInfo[];

type AmdRequireFn = ((deps: string[], onLoad: (mod: typeof Monaco) => void, onError?: (err: unknown) => void) => void) & {
  config?: (cfg: Record<string, unknown>) => void;
};

interface MonacoWindow {
  monaco?: typeof Monaco;
  require?: AmdRequireFn;
}

const SQL_LANGUAGES = ['sql', 'pgsql', 'mysql'] as const;

@Injectable({ providedIn: 'root' })
export class MonacoLoaderService {
  private loadPromise: Promise<typeof Monaco | null> | null = null;
  private sqlProvidersRegistered = false;
  private themeObserverStarted = false;
  private readonly sqlContextProviders = new Set<SqlContextProvider>();

  isBrowserCapable(): boolean {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    return !/jsdom/i.test(ua);
  }

  /** Lazily loads Monaco via prebuilt assets under `assets/monaco/vs` without bloating app chunks. */
  load(): Promise<typeof Monaco | null> {
    if (!this.isBrowserCapable()) {
      return Promise.resolve(null);
    }
    const win = window as unknown as MonacoWindow;
    if (win.monaco?.editor) {
      this.ensureConfigured(win.monaco);
      return Promise.resolve(win.monaco);
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = new Promise<typeof Monaco | null>(resolve => {
      const vsUrl = new URL('assets/monaco/vs', document.baseURI).toString().replace(/\/+$/, '');
      const loaderUrl = `${vsUrl}/loader.js`;

      const bootAmd = () => {
        const req = win.require;
        if (typeof req !== 'function' || typeof req.config !== 'function') {
          resolve(null);
          return;
        }
        req.config({ paths: { vs: vsUrl } });
        req(
          ['vs/editor/editor.main'],
          monacoMod => {
            const monacoApi = win.monaco ?? monacoMod;
            if (!monacoApi?.editor) {
              resolve(null);
              return;
            }
            this.ensureConfigured(monacoApi);
            resolve(monacoApi);
          },
          () => resolve(null)
        );
      };

      const existingScript = document.querySelector<HTMLScriptElement>('script[data-monaco-loader="true"]');
      if (existingScript) {
        if (typeof win.require === 'function') {
          bootAmd();
        } else {
          existingScript.addEventListener('load', bootAmd, { once: true });
          existingScript.addEventListener('error', () => resolve(null), { once: true });
        }
        return;
      }

      const script = document.createElement('script');
      script.src = loaderUrl;
      script.async = true;
      script.setAttribute('data-monaco-loader', 'true');
      script.onload = bootAmd;
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });

    return this.loadPromise;
  }

  /** Registers an active schema provider for SQL completion & hover suggestions; returns disposer. */
  registerSqlSchemaContext(provider: SqlContextProvider): () => void {
    this.sqlContextProviders.add(provider);
    return () => this.sqlContextProviders.delete(provider);
  }

  getActiveThemeName(): string {
    if (typeof document === 'undefined') return 'dev-tools-dark';
    return document.documentElement.classList.contains('dark-theme') ? 'dev-tools-dark' : 'dev-tools-light';
  }

  /** Computes SQL lint + formatting edits for in-browser SQL IntelliSense. */
  computeSqlLintMarkers(sql: string): CodeEditorMarker[] {
    return lintSql(sql).map(w => ({
      line: Math.max(1, w.line),
      message: `${w.rule}: ${w.message}`,
      severity: w.severity === 'warn' ? 'warning' : 'info',
    }));
  }

  /** Applies JSON Schema documents to Monaco's built-in JSON worker for validation & completion. */
  async configureJsonSchemas(
    schemas: Array<{ uri: string; fileMatch?: string[]; schema: Record<string, unknown> }>
  ): Promise<void> {
    const monacoApi = await this.load();
    const jsonLang = (monacoApi?.languages as unknown as {
      json?: {
        jsonDefaults?: {
          setDiagnosticsOptions: (opts: Record<string, unknown>) => void;
        };
      };
    })?.json;
    jsonLang?.jsonDefaults?.setDiagnosticsOptions({
      validate: true,
      allowComments: false,
      enableSchemaRequest: false,
      schemas,
    });
  }

  private ensureConfigured(monacoApi: typeof Monaco): void {
    this.defineThemes(monacoApi);
    this.observeTheme(monacoApi);
    this.registerSqlProviders(monacoApi);
  }

  private defineThemes(monacoApi: typeof Monaco): void {
    monacoApi.editor.defineTheme('dev-tools-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '8a99ad', fontStyle: 'italic' },
        { token: 'keyword', foreground: '93c5fd', fontStyle: 'bold' },
        { token: 'string', foreground: '86efac' },
        { token: 'number', foreground: 'fbbf24' },
      ],
      colors: {
        'editor.background': '#090c18',
        'editor.foreground': '#e2e8f0',
        'editorLineNumber.foreground': '#8596ad',
        'editorLineNumber.activeForeground': '#cbd5e1',
        'editor.lineHighlightBackground': '#11182780',
        'editorGutter.background': '#090c18',
        'editorWidget.background': '#0f172a',
        'editorWidget.border': '#334155',
      },
    });

    monacoApi.editor.defineTheme('dev-tools-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'number', foreground: '046842' },
        { token: 'number.json', foreground: '046842' },
        { token: 'string', foreground: 'b91c1c' },
        { token: 'string.sql', foreground: 'b91c1c' },
        { token: 'string.key.json', foreground: '0369a1' },
        { token: 'comment', foreground: '4b5563', fontStyle: 'italic' },
        { token: 'operator', foreground: '334155' },
        { token: 'operator.sql', foreground: '334155' },
        { token: 'delimiter', foreground: '334155' },
        { token: 'delimiter.sql', foreground: '334155' },
        { token: 'delimiter.parenthesis', foreground: '334155' },
        { token: 'predefined.sql', foreground: '1d4ed8' },
      ],
      colors: {
        'editor.background': '#f8fafc',
        'editor.foreground': '#0f172a',
        'editorGutter.background': '#f1f5f9',
        'editorLineNumber.foreground': '#475569',
        'editorLineNumber.activeForeground': '#0f172a',
      },
    });

    monacoApi.editor.setTheme(this.getActiveThemeName());
  }

  private observeTheme(monacoApi: typeof Monaco): void {
    if (this.themeObserverStarted || typeof MutationObserver === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.themeObserverStarted = true;
    const observer = new MutationObserver(() => {
      monacoApi.editor.setTheme(this.getActiveThemeName());
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  private registerSqlProviders(monacoApi: typeof Monaco): void {
    if (this.sqlProvidersRegistered) return;
    this.sqlProvidersRegistered = true;

    const snippets = [
      {
        label: 'CREATE TABLE (T-SQL / SSMS)',
        detail: 'Table with IDENTITY PK and schema qualification',
        insertText: 'CREATE TABLE [dbo].[${1:TableName}] (\n\t[${2:ID}] [int] IDENTITY(1,1) NOT NULL,\n\t[${3:Name}] [nvarchar](120) NOT NULL,\n\tCONSTRAINT [PK_${1:TableName}] PRIMARY KEY CLUSTERED ([${2:ID}] ASC)\n) ON [PRIMARY]\nGO',
      },
      {
        label: 'ALTER TABLE ADD CONSTRAINT FOREIGN KEY',
        detail: 'SSMS foreign key relation',
        insertText: 'ALTER TABLE [dbo].[${1:ChildTable}] WITH CHECK ADD CONSTRAINT [FK_${1:ChildTable}_${2:ParentTable}] FOREIGN KEY([${3:ParentId}])\nREFERENCES [dbo].[${2:ParentTable}] ([${4:Id}]) ON DELETE ${5|CASCADE,SET NULL,NO ACTION|}\nGO',
      },
      {
        label: 'CREATE NONCLUSTERED INDEX INCLUDE',
        detail: 'Covering index with INCLUDE columns',
        insertText: 'CREATE NONCLUSTERED INDEX [IX_${1:TableName}_${2:Column}] ON [dbo].[${1:TableName}] ([${2:Column}] ASC)\nINCLUDE ([${3:ExtraCol}]) ON [PRIMARY]\nGO',
      },
      {
        label: 'CREATE VIEW',
        detail: 'Database view template',
        insertText: 'CREATE OR ALTER VIEW [dbo].[${1:vw_Summary}]\nAS\nSELECT ${2:*}\nFROM [dbo].[${3:TableName}];\nGO',
      },
    ];

    for (const langId of SQL_LANGUAGES) {
      monacoApi.languages.registerCompletionItemProvider(langId, {
        triggerCharacters: ['.', '['],
        provideCompletionItems: (model, position) => {
          const word = model.getWordUntilPosition(position);
          const range = {
            startLineNumber: position.lineNumber,
            endLineNumber: position.lineNumber,
            startColumn: word.startColumn,
            endColumn: word.endColumn,
          };

          const allTables: SqlCompletionTableInfo[] = [];
          for (const ctxFn of this.sqlContextProviders) {
            allTables.push(...ctxFn());
          }
          const ctx = computeSqlSuggestions(model.getValue(), model.getOffsetAt(position), allTables);
          const kindMap: Record<string, Monaco.languages.CompletionItemKind> = {
            table: monacoApi.languages.CompletionItemKind.Class,
            column: monacoApi.languages.CompletionItemKind.Field,
            function: monacoApi.languages.CompletionItemKind.Function,
            keyword: monacoApi.languages.CompletionItemKind.Keyword,
            snippet: monacoApi.languages.CompletionItemKind.Snippet,
          };

          const suggestions: Monaco.languages.CompletionItem[] = ctx.suggestions.map(item => ({
            label: item.label,
            kind: kindMap[item.kind] ?? monacoApi.languages.CompletionItemKind.Text,
            insertText: item.insertText,
            ...(item.isSnippet
              ? { insertTextRules: monacoApi.languages.CompletionItemInsertTextRule.InsertAsSnippet }
              : {}),
            ...(item.detail ? { detail: item.detail } : {}),
            ...(item.sortOrder ? { sortText: item.sortOrder } : {}),
            range,
          }));

          if (ctx.clause === 'expression' && !ctx.qualifier) {
            for (const s of snippets) {
              suggestions.push({
                label: s.label,
                kind: monacoApi.languages.CompletionItemKind.Snippet,
                insertText: s.insertText,
                insertTextRules: monacoApi.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                detail: s.detail,
                sortText: `5_${s.label}`,
                range,
              });
            }
          }

          return { suggestions };
        },
      });

      monacoApi.languages.registerHoverProvider(langId, {
        provideHover: (model, position) => {
          const word = model.getWordAtPosition(position);
          if (!word) return null;
          const lower = word.word.toLowerCase();
          const sqlText = model.getValue();
          const { aliases } = extractSqlAliases(sqlText);
          const resolvedLower = (aliases[lower] ?? lower).toLowerCase();
          const providerTables: SqlCompletionTableInfo[] = [];
          for (const ctxFn of this.sqlContextProviders) {
            providerTables.push(...ctxFn());
          }
          const merged = mergeCompletionTables(sqlText, providerTables);
          const tbl = merged.find(t => t.name.toLowerCase() === resolvedLower);
          if (tbl) {
            const colsList = tbl.columns
              .map(c => `- \`${c.name}\` ${c.type}${c.primaryKey ? ' *(PK)*' : ''}`)
              .join('\n');
            return {
              contents: [
                { value: `**Table \`${tbl.schema ? `${tbl.schema}.` : ''}${tbl.name}\`**` },
                { value: colsList || '_No columns_' },
              ],
            };
          }
          return null;
        },
      });

      monacoApi.languages.registerDocumentFormattingEditProvider(langId, {
        provideDocumentFormattingEdits: model => {
          const formatted = formatSql(model.getValue(), { keywordCase: 'upper', indent: '2' });
          return [
            {
              range: model.getFullModelRange(),
              text: formatted,
            },
          ];
        },
      });
    }
  }
}
