import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, pasteFromClipboard } from '../../shared/clipboard';
import { ContextMenuService } from '../../shared/context-menu.service';
import { downloadTextFile } from '../../shared/download';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { ToolActionsService } from '../../shared/tool-actions.service';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { buildSqlOutputCopyVariants, SQL_DIALECT_MAP, SqlDialect } from '../sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-dialect-selector';
import { SqlDialectService } from '../sql-dialect.service';
import { buildSqlInClause, InOutputMode, InValueMode, InValuesLayout } from '../sql-tools.util';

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
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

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
      valuesLayout?: InValuesLayout;
      valueMode?: InValueMode;
      multiline?: boolean;
      deduplicate?: boolean;
      unicodePrefix?: boolean;
      valuesAlias?: string;
      insertTable?: string;
      chunkSize?: number;
      dialect?: SqlDialect;
    }>();
    if (sharedState?.dialect) this.dialect.set(sharedState.dialect);
    if (sharedState?.columnName !== undefined) this.columnName.set(sharedState.columnName);
    if (sharedState?.outputMode) this.outputMode.set(sharedState.outputMode);
    if (sharedState?.valuesLayout) this.valuesLayout.set(sharedState.valuesLayout);
    if (sharedState?.valueMode) this.valueMode.set(sharedState.valueMode);
    if (sharedState?.multiline !== undefined) this.multiline.set(sharedState.multiline);
    if (sharedState?.deduplicate !== undefined) this.deduplicate.set(sharedState.deduplicate);
    if (sharedState?.unicodePrefix !== undefined) this.unicodePrefix.set(sharedState.unicodePrefix);
    if (sharedState?.valuesAlias !== undefined) this.valuesAlias.set(sharedState.valuesAlias);
    if (sharedState?.insertTable !== undefined) this.insertTable.set(sharedState.insertTable);
    if (sharedState?.chunkSize !== undefined) this.chunkSize.set(sharedState.chunkSize);

    this.toolActions.register(this.destroyRef, () => [
      { id: 'in-mode', label: 'Switch to IN (...)', icon: 'playlist_add_check', category: 'SQL Mode', run: () => this.setOutputMode('in') },
      { id: 'not-in-mode', label: 'Switch to NOT IN (...)', icon: 'block', category: 'SQL Mode', run: () => this.setOutputMode('not-in') },
      {
        id: 'values-single',
        label: "Generate VALUES Single Row ('a', 'b')",
        icon: 'table_rows',
        category: 'SQL Mode',
        run: () => { this.outputMode.set('values'); this.valuesLayout.set('tuple'); this.build(); },
      },
      {
        id: 'values-rows',
        label: "Generate VALUES 1 per Row ('a'), ('b')",
        icon: 'view_agenda',
        category: 'SQL Mode',
        run: () => { this.outputMode.set('values'); this.valuesLayout.set('rows'); this.build(); },
      },
      {
        id: 'values-multi-row',
        label: 'Generate VALUES Multi-Row CSV',
        icon: 'grid_on',
        category: 'SQL Mode',
        run: () => { this.outputMode.set('values'); this.valuesLayout.set('multi-row'); this.build(); },
      },
      { id: 'toggle-multiline', label: 'Toggle Multi-line SQL', icon: 'wrap_text', category: 'Format', run: () => this.toggleMultiline() },
      {
        id: 'toggle-text-quote',
        label: this.valueMode() === 'string' ? 'Switch Type to Auto' : "Quote All Values as Text ('...')",
        icon: 'format_quote',
        category: 'Format',
        run: () => this.setValueMode(this.valueMode() === 'string' ? 'auto' : 'string'),
      },
      { id: 'copy-bare', label: 'Copy Bare Quoted List (without IN/VALUES)', icon: 'content_copy', category: 'Output', disabled: !this.output(), run: () => { void this.copyBareList(); } },
      { id: 'copy-sql', label: 'Copy SQL Output', icon: 'content_copy', category: 'Output', disabled: !this.output(), run: () => { void this.copy(); } },
      { id: 'load-sample', label: 'Load Sample IDs', icon: 'auto_fix_high', category: 'Input', run: () => this.loadExample() },
    ]);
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
  readonly valuesLayout = signal<InValuesLayout>('rows');
  readonly multiline = signal(false);
  readonly deduplicate = signal(true);
  readonly unicodePrefix = signal(false);
  readonly valuesAlias = signal('');
  readonly insertTable = signal('');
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

  setValuesLayout(layout: InValuesLayout): void {
    this.valuesLayout.set(layout);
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

  onInsertTableInput(e: Event): void {
    this.insertTable.set((e.target as HTMLInputElement).value);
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

  async copyBareList(): Promise<void> {
    const raw = this.input();
    if (!raw.trim()) return;
    try {
      const bareRes = buildSqlInClause(raw, {
        valueMode: this.valueMode(),
        outputMode: 'in',
        multiline: this.multiline(),
        deduplicate: this.deduplicate(),
        unicodePrefix: this.unicodePrefix(),
      });
      const inner = bareRes.sql.replace(/^IN\s*\(\s*/i, '').replace(/\s*\)$/, '');
      await copyToClipboard(inner);
    } catch {
      // Ignore invalid number error in bare copy shortcut
    }
  }

  onOutputContextMenu(ev: MouseEvent): void {
    if (!this.output()) return;
    this.ctxMenu.open(ev, {
      title: 'SQL Output Actions',
      items: [
        { label: 'Copy SQL Output', icon: 'content_copy', action: () => { void this.copy(); } },
        { label: 'Copy Bare List (without IN/VALUES)', icon: 'format_list_bulleted', action: () => { void this.copyBareList(); } },
        { kind: 'separator' },
        { label: 'IN (...)', icon: 'playlist_add_check', checked: this.outputMode() === 'in', action: () => this.setOutputMode('in') },
        { label: 'NOT IN (...)', icon: 'block', checked: this.outputMode() === 'not-in', action: () => this.setOutputMode('not-in') },
        {
          label: "VALUES Single Row ('a', 'b')",
          icon: 'table_rows',
          checked: this.outputMode() === 'values' && this.valuesLayout() === 'tuple',
          action: () => { this.outputMode.set('values'); this.valuesLayout.set('tuple'); this.build(); },
        },
        {
          label: "VALUES 1 per Row ('a'), ('b')",
          icon: 'view_agenda',
          checked: this.outputMode() === 'values' && this.valuesLayout() === 'rows',
          action: () => { this.outputMode.set('values'); this.valuesLayout.set('rows'); this.build(); },
        },
        {
          label: 'VALUES Multi-Row CSV',
          icon: 'grid_on',
          checked: this.outputMode() === 'values' && this.valuesLayout() === 'multi-row',
          action: () => { this.outputMode.set('values'); this.valuesLayout.set('multi-row'); this.build(); },
        },
        { kind: 'separator' },
        { label: 'Multi-line SQL', icon: 'wrap_text', checked: this.multiline(), action: () => this.toggleMultiline() },
        {
          label: "Quote All as Text ('...')",
          icon: 'format_quote',
          checked: this.valueMode() === 'string',
          action: () => this.setValueMode(this.valueMode() === 'string' ? 'auto' : 'string'),
        },
      ],
    });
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
        valuesLayout: this.valuesLayout(),
        multiline: this.multiline(),
        deduplicate: this.deduplicate(),
        unicodePrefix: this.unicodePrefix(),
        valuesAlias: this.valuesAlias(),
        insertTable: this.insertTable(),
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
