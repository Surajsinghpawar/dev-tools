import { Component, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { buildSqlOutputCopyVariants, SQL_DIALECT_MAP, SqlDialect } from '../sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-dialect-selector';
import { SqlDialectService } from '../sql-dialect.service';
import { buildSqlInClause, InOutputMode, InValueMode } from '../sql-tools.util';

@Component({
  selector: 'app-sql-in',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent, SqlDialectSelectorComponent],
  standalone: true,
  templateUrl: './sql-in.html',
  styleUrl: './sql-in.scss'
})
export class SqlInBuilder implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly dialectService = inject(SqlDialectService);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-formatter', label: 'SQL Formatter', icon: 'format_align_left' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  ngOnInit(): void {
    const incoming = this.handoff.consume('sql-in');
    const sharedState = readShareState<{
      input?: string;
      columnName?: string;
      outputMode?: InOutputMode;
      valueMode?: InValueMode;
      multiline?: boolean;
      deduplicate?: boolean;
      unicodePrefix?: boolean;
      valuesAlias?: string;
      chunkSize?: number;
      dialect?: SqlDialect;
    }>();
    if (sharedState?.dialect) this.dialect.set(sharedState.dialect);
    if (sharedState?.columnName !== undefined) this.columnName.set(sharedState.columnName);
    if (sharedState?.outputMode) this.outputMode.set(sharedState.outputMode);
    if (sharedState?.valueMode) this.valueMode.set(sharedState.valueMode);
    if (sharedState?.multiline !== undefined) this.multiline.set(sharedState.multiline);
    if (sharedState?.deduplicate !== undefined) this.deduplicate.set(sharedState.deduplicate);
    if (sharedState?.unicodePrefix !== undefined) this.unicodePrefix.set(sharedState.unicodePrefix);
    if (sharedState?.valuesAlias !== undefined) this.valuesAlias.set(sharedState.valuesAlias);
    if (sharedState?.chunkSize !== undefined) this.chunkSize.set(sharedState.chunkSize);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.input()) {
      this.input.set(initial);
      this.build();
    } else if (!this.input() && shouldAutoLoadExample('sql-in')) {
      this.loadExample();
    }
  }
  readonly input = signal('');
  readonly valueMode = signal<InValueMode>('auto');
  readonly outputMode = signal<InOutputMode>('in');
  readonly multiline = signal(false);
  readonly deduplicate = signal(true);
  readonly unicodePrefix = signal(false);
  readonly valuesAlias = signal('');
  readonly columnName = signal('');
  readonly chunkSize = signal(0);
  readonly dialect = signal<SqlDialect>(this.dialectService.dialect());
  readonly sqlCopyVariants = buildSqlOutputCopyVariants(() => this.output());

  readonly output = signal('');
  readonly stats = signal({ totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 });
  readonly dialectWarnings = signal<string[]>([]);
  readonly error = signal('');
  readonly copied = signal(false);

  onPanelPaste(text: string): void {
    this.input.set(text);
    this.build();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.input.set(payload.content);
    this.build();
  }

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.build();
  }

  onColumnInput(e: Event): void {
    this.columnName.set((e.target as HTMLInputElement).value);
    this.build();
  }

  setValueMode(mode: InValueMode): void {
    this.valueMode.set(mode);
    this.build();
  }

  setDialect(dialect: SqlDialect): void {
    this.dialect.set(dialect);
    this.dialectService.setDialect(dialect);
    const meta = SQL_DIALECT_MAP[dialect];
    if (meta.inListLiteralLimit && this.chunkSize() === 0 && this.stats().uniqueCount > meta.inListLiteralLimit) {
      // Keep user chunkSize intact unless explicitly chosen, just trigger warning evaluation.
    }
    this.build();
  }

  setOutputMode(mode: InOutputMode): void {
    this.outputMode.set(mode);
    this.build();
  }

  setChunkSize(e: Event): void {
    const val = Math.max(0, Number((e.target as HTMLInputElement).value) || 0);
    this.chunkSize.set(val);
    this.build();
  }

  toggleMultiline(): void {
    this.multiline.set(!this.multiline());
    this.build();
  }

  toggleDeduplicate(): void {
    this.deduplicate.set(!this.deduplicate());
    this.build();
  }

  toggleUnicode(): void {
    this.unicodePrefix.update(v => !v);
    this.build();
  }

  onValuesAliasInput(e: Event): void {
    this.valuesAlias.set((e.target as HTMLInputElement).value);
    this.build();
  }

  setChunkPreset(val: number): void {
    this.chunkSize.set(val);
    this.build();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.input.set(text);
    this.build();
  }

  loadExample(): void {
    this.columnName.set('user_id');
    this.input.set('usr_101\nusr_102\nusr_101\nusr_103, usr_104\n"usr_105"');
    this.build();
  }

  clear(): void {
    this.input.set('');
    this.columnName.set('');
    this.output.set('');
    this.error.set('');
    this.dialectWarnings.set([]);
    this.stats.set({ totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 });
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (this.output()) downloadTextFile('in-clause.sql', this.output(), 'application/sql');
  }

  private build(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      this.dialectWarnings.set([]);
      this.stats.set({ totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 });
      return;
    }
    try {
      const res = buildSqlInClause(raw, {
        valueMode: this.valueMode(),
        outputMode: this.outputMode(),
        multiline: this.multiline(),
        deduplicate: this.deduplicate(),
        unicodePrefix: this.unicodePrefix(),
        valuesAlias: this.valuesAlias(),
        columnName: this.columnName(),
        chunkSize: this.chunkSize(),
        dialect: this.dialect(),
      });
      this.output.set(res.sql);
      this.dialectWarnings.set(res.warnings ?? []);
      this.stats.set({
        totalParsed: res.totalParsed,
        uniqueCount: res.uniqueCount,
        duplicatesRemoved: res.duplicatesRemoved,
        chunkCount: res.chunkCount,
      });
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Build error');
      this.dialectWarnings.set([]);
      this.output.set('');
    }
  }
}
