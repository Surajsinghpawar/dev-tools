import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { ToolActionsService } from '../shared/tool-actions.service';
import { readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { formatSql } from '../sql-tools/sql-formatter.util';
import {
  executeSqlBatch,
  MemoryTable,
  mountDataAsTable,
  serializeResultRowsToCsv,
  SQL_PLAYGROUND_SAMPLES,
  SqlBatchResult,
} from './sql-engine.util';

type ResultTab = 'table' | 'json' | 'csv' | 'plan';

@Component({
  selector: 'app-sql-playground',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, EditorPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sql-playground.html',
  styleUrl: './sql-playground.scss',
})
export class SqlPlaygroundTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly samples = SQL_PLAYGROUND_SAMPLES;
  readonly sqlInput = signal('');
  readonly mountedTables = signal<MemoryTable[]>([]);
  readonly batchResult = signal<SqlBatchResult>({ tables: [], results: [], lastResult: null });
  readonly resultTab = signal<ResultTab>('table');

  readonly mountDrawerOpen = signal(false);
  readonly mountTableName = signal('dataset');
  readonly mountRawData = signal('');
  readonly mountError = signal('');

  readonly activeResult = computed(() => this.batchResult().lastResult);

  readonly jsonOutput = computed(() => {
    const res = this.activeResult();
    return res ? JSON.stringify(res.rows, null, 2) : '[]';
  });

  readonly csvOutput = computed(() => {
    const res = this.activeResult();
    if (!res || !res.columns.length) return '';
    return serializeResultRowsToCsv(res.columns, res.rows);
  });

  ngOnInit(): void {
    this.toolActions.register(this.destroyRef, () => [
      {
        id: 'sp-run-sql',
        label: 'Run SQL Query',
        icon: 'play_arrow',
        shortcut: 'Ctrl+Enter',
        category: 'SQL Playground',
        disabled: !this.sqlInput().trim(),
        run: () => this.runQuery(),
      },
      {
        id: 'sp-format-sql',
        label: 'Format SQL Query',
        icon: 'format_align_left',
        category: 'SQL Playground',
        disabled: !this.sqlInput().trim(),
        run: () => this.formatQuery(),
      },
      {
        id: 'sp-toggle-mount',
        label: 'Mount JSON / CSV as SQL Table',
        icon: 'add_circle_outline',
        category: 'SQL Playground',
        run: () => this.mountDrawerOpen.update(v => !v),
      },
    ]);

    const handed = this.handoff.consume('sql-playground');
    const shared = readShareState<{ query?: string }>();
    const draft = readToolDraft('sql-playground');

    if (handed !== null) {
      const trimmed = handed.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const tbl = mountDataAsTable('imported_json', trimmed);
          this.mountedTables.set([tbl]);
          this.sqlInput.set(`SELECT * FROM ${tbl.name} LIMIT 50;`);
          this.runQuery();
          return;
        } catch {
          // Treat as SQL below
        }
      }
      this.sqlInput.set(handed);
      this.runQuery();
    } else if (shared?.query) {
      this.sqlInput.set(shared.query);
      this.runQuery();
    } else if (draft !== null) {
      this.sqlInput.set(draft);
      this.runQuery();
    } else if (shouldAutoLoadExample('sql-playground')) {
      this.loadSample('orders-join');
    }
  }

  onSqlChange(val: string): void {
    this.sqlInput.set(val);
    saveToolDraft('sql-playground', val);
  }

  onSqlKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      this.runQuery();
    }
  }

  loadSample(id?: string): void {
    const sample = SQL_PLAYGROUND_SAMPLES.find(s => s.id === id) ?? SQL_PLAYGROUND_SAMPLES[0];
    const tables = sample.tables.map(t => mountDataAsTable(t.name, t.rawData));
    this.mountedTables.set(tables);
    this.sqlInput.set(sample.query);
    saveToolDraft('sql-playground', sample.query);
    this.runQuery();
  }

  runQuery(): void {
    const res = executeSqlBatch(this.sqlInput(), this.mountedTables());
    this.batchResult.set(res);
  }

  formatQuery(): void {
    const raw = this.sqlInput().trim();
    if (!raw) return;
    const formatted = formatSql(raw, { keywordCase: 'upper', indent: '2' });
    this.sqlInput.set(formatted);
    saveToolDraft('sql-playground', formatted);
  }

  clearQuery(): void {
    this.sqlInput.set('');
    this.batchResult.set({ tables: this.mountedTables(), results: [], lastResult: null });
  }

  mountCustomTable(): void {
    try {
      const tbl = mountDataAsTable(this.mountTableName(), this.mountRawData());
      this.mountedTables.update(prev => [
        ...prev.filter(t => t.name.toLowerCase() !== tbl.name.toLowerCase()),
        tbl,
      ]);
      this.mountError.set('');
      this.mountDrawerOpen.set(false);
      if (!this.sqlInput().trim()) {
        this.sqlInput.set(`SELECT * FROM ${tbl.name} LIMIT 50;`);
      }
      this.runQuery();
    } catch (e) {
      this.mountError.set(e instanceof Error ? e.message : 'Failed to mount dataset');
    }
  }

  unmountTable(name: string): void {
    this.mountedTables.update(prev => prev.filter(t => t.name !== name));
    this.runQuery();
  }

  insertSelectForTable(name: string): void {
    const q = `SELECT * FROM ${name} LIMIT 50;`;
    this.sqlInput.set(q);
    this.runQuery();
  }

  formatCell(val: unknown): string {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  }

  async copyResults(kind: 'json' | 'csv'): Promise<void> {
    const text = kind === 'json' ? this.jsonOutput() : this.csvOutput();
    if (text) await copyToClipboard(text);
  }

  downloadResults(kind: 'json' | 'csv'): void {
    const text = kind === 'json' ? this.jsonOutput() : this.csvOutput();
    if (!text) return;
    downloadTextFile(`query-result.${kind}`, text, kind === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8');
  }

  sendJsonTo(path: string): void {
    this.handoff.send(path, this.jsonOutput());
  }
}
