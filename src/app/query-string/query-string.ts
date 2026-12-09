import { Component, computed, DestroyRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DesignerHistory } from '../schema-designer/history.util';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, pasteFromClipboard } from '../shared/clipboard';
import { ContextMenuService } from '../shared/context-menu.service';
import { JsonTreeComponent } from '../shared/json-tree';
import { OutputCopyVariant } from '../shared/output-actions';
import { ToolShellComponent } from '../shared/tool-shell';
import { EditorPanelComponent } from '../shared/editor-panel';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { HandoffTarget, readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import {
  buildQueryCurlSnippet,
  buildQueryFetchSnippet,
  jsonToQueryString,
  parseQueryToJson,
  queryEntriesToGroupedJson,
  QueryParamEntry,
  rebuildQueryUrlFromEntries,
} from './query-string.util';

type QueryMode = 'query-to-json' | 'json-to-query';

@Component({
  selector: 'app-query-string',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, JsonTreeComponent, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './query-string.html',
  styleUrl: './query-string.scss'
})
export class QueryStringTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly history = new DesignerHistory<{ mode: QueryMode; input: string; baseUrl: string }>(40);
  readonly historyTick = signal(0);
  readonly canUndo = computed(() => {
    this.historyTick();
    return this.history.canUndo;
  });
  readonly canRedo = computed(() => {
    this.historyTick();
    return this.history.canRedo;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.ctxMenu.close());
    this.toolActions.register(this.destroyRef, () => [
      { id: 'qs-curl', label: 'Query String: Copy as curl Snippet', icon: 'terminal', category: 'Query String', disabled: this.entries().length === 0, run: () => void copyToClipboard(buildQueryCurlSnippet(this.detectedBaseUrl() || this.baseUrl(), this.entries(), this.spaceAsPlus())) },
      { id: 'qs-fetch', label: 'Query String: Copy as fetch Snippet', icon: 'javascript', category: 'Query String', disabled: this.entries().length === 0, run: () => void copyToClipboard(buildQueryFetchSnippet(this.detectedBaseUrl() || this.baseUrl(), this.entries(), this.spaceAsPlus())) },
      { id: 'qs-swap', label: 'Query String: Swap Mode & Payload', icon: 'swap_horiz', category: 'Query String', disabled: !this.output(), run: () => this.swap() },
      { id: 'qs-undo', label: 'Query String: Undo', icon: 'undo', shortcut: 'Ctrl+Z', category: 'Query String', disabled: !this.canUndo(), run: () => this.undo() },
      { id: 'qs-redo', label: 'Query String: Redo', icon: 'redo', shortcut: 'Ctrl+Y', category: 'Query String', disabled: !this.canRedo(), run: () => this.redo() },
    ]);
  }
  readonly mode = signal<QueryMode>('query-to-json');
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly sortKeys = signal(false);
  readonly skipEmpty = signal(false);
  readonly spaceAsPlus = signal(true);

  readonly jsonSendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'jsonpath', label: 'JSONPath Tester', icon: 'filter_alt' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
    { path: 'api-client', label: 'cURL / OpenAPI Gen', icon: 'api' },
  ];

  readonly querySendTargets: HandoffTarget[] = [
    { path: 'encode', label: 'Base64 / URL / Hex', icon: 'lock' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  ngOnInit(): void {
    const incoming = this.handoff.consume('query-string');
    const sharedState = readShareState<{
      mode?: QueryMode;
      input?: string;
      baseUrl?: string;
      sortKeys?: boolean;
      skipEmpty?: boolean;
      spaceAsPlus?: boolean;
    }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (typeof sharedState?.baseUrl === 'string') this.baseUrl.set(sharedState.baseUrl);
    if (typeof sharedState?.sortKeys === 'boolean') this.sortKeys.set(sharedState.sortKeys);
    if (typeof sharedState?.skipEmpty === 'boolean') this.skipEmpty.set(sharedState.skipEmpty);
    if (typeof sharedState?.spaceAsPlus === 'boolean') this.spaceAsPlus.set(sharedState.spaceAsPlus);

    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.input()) {
      const trimmed = initial.trimStart();
      if (incoming && (trimmed.startsWith('{') || trimmed.startsWith('['))) {
        this.mode.set('json-to-query');
      }
      this.input.set(initial);
      this.convert(false);
    } else if (!this.input()) {
      let restored = false;
      const draftRaw = readToolDraft('query-string');
      if (draftRaw) {
        try {
          const parsed = JSON.parse(draftRaw) as {
            mode?: QueryMode;
            input?: string;
            baseUrl?: string;
            sortKeys?: boolean;
            skipEmpty?: boolean;
            spaceAsPlus?: boolean;
          };
          if (parsed && typeof parsed.input === 'string' && parsed.input.trim()) {
            if (parsed.mode) this.mode.set(parsed.mode);
            if (typeof parsed.baseUrl === 'string') this.baseUrl.set(parsed.baseUrl);
            if (typeof parsed.sortKeys === 'boolean') this.sortKeys.set(parsed.sortKeys);
            if (typeof parsed.skipEmpty === 'boolean') this.skipEmpty.set(parsed.skipEmpty);
            if (typeof parsed.spaceAsPlus === 'boolean') this.spaceAsPlus.set(parsed.spaceAsPlus);
            this.input.set(parsed.input);
            this.convert(false);
            restored = true;
          }
        } catch {
          // Ignore malformed draft.
        }
      }
      if (!restored && shouldAutoLoadExample('query-string')) {
        this.loadExample();
      }
    }
  }

  @HostListener('window:keydown', ['$event'])
  onQueryKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.redo();
    }
  }

  private pushHistorySnapshot(): void {
    this.history.push({ mode: this.mode(), input: this.input(), baseUrl: this.baseUrl() });
    this.historyTick.update(v => v + 1);
  }

  undo(): void {
    const prev = this.history.undo({ mode: this.mode(), input: this.input(), baseUrl: this.baseUrl() });
    if (prev) {
      this.mode.set(prev.mode);
      this.baseUrl.set(prev.baseUrl);
      this.input.set(prev.input);
      this.convert();
      this.historyTick.update(v => v + 1);
    }
  }

  redo(): void {
    const next = this.history.redo({ mode: this.mode(), input: this.input(), baseUrl: this.baseUrl() });
    if (next) {
      this.mode.set(next.mode);
      this.baseUrl.set(next.baseUrl);
      this.input.set(next.input);
      this.convert();
      this.historyTick.update(v => v + 1);
    }
  }
  readonly input = signal('');
  readonly baseUrl = signal('');
  readonly output = signal('');
  readonly entries = signal<QueryParamEntry[]>([]);
  readonly detectedBaseUrl = signal('');
  readonly detectedHash = signal('');
  readonly error = signal('');

  readonly inputLabel = computed(() => this.mode() === 'query-to-json' ? 'URL or Query String' : 'JSON Input');
  readonly outputLabel = computed(() => this.mode() === 'query-to-json' ? 'JSON Output' : 'Query String / URL');

  readonly queryCopyVariants = computed<OutputCopyVariant[]>(() => {
    if (this.entries().length === 0) return [];
    const activeBase = this.detectedBaseUrl() || this.baseUrl();
    return [
      {
        id: 'fetch',
        label: 'Copy as fetch() Snippet',
        icon: 'javascript',
        action: () => void copyToClipboard(buildQueryFetchSnippet(activeBase, this.entries(), this.spaceAsPlus())),
      },
      {
        id: 'curl',
        label: 'Copy as curl Snippet',
        icon: 'terminal',
        action: () => void copyToClipboard(buildQueryCurlSnippet(activeBase, this.entries(), this.spaceAsPlus())),
      },
    ];
  });

  readonly shareStateObj = computed(() => ({
    mode: this.mode(),
    input: this.input(),
    baseUrl: this.baseUrl(),
    sortKeys: this.sortKeys(),
    skipEmpty: this.skipEmpty(),
    spaceAsPlus: this.spaceAsPlus(),
  }));

  onPanelPaste(text: string): void {
    this.input.set(text);
    this.convert();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  onInput(event: Event): void {
    this.input.set((event.target as HTMLTextAreaElement).value);
    this.convert();
  }

  onBaseUrlInput(event: Event): void {
    this.baseUrl.set((event.target as HTMLInputElement).value);
    if (this.mode() === 'json-to-query') this.convert();
  }

  setMode(mode: QueryMode): void {
    this.mode.set(mode);
    this.convert();
  }

  loadExample(): void {
    if (this.mode() === 'query-to-json') {
      this.input.set('https://api.example.com/search?q=angular+signals&tag=frontend&tag=ts&page=2&sort=desc');
    } else {
      this.baseUrl.set('https://api.example.com/search');
      this.input.set(JSON.stringify({
        q: 'angular signals',
        tag: ['frontend', 'ts'],
        page: 2,
        sort: 'desc',
      }, null, 2));
    }
    this.convert();
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    if (this.mode() === 'query-to-json' && this.detectedBaseUrl()) {
      this.baseUrl.set(this.detectedBaseUrl());
    }
    this.mode.set(this.mode() === 'query-to-json' ? 'json-to-query' : 'query-to-json');
    this.input.set(out);
    this.convert();
  }

  toggleSortKeys(): void {
    this.sortKeys.update(v => !v);
    this.convert();
  }

  toggleSkipEmpty(): void {
    this.skipEmpty.update(v => !v);
    this.convert();
  }

  toggleSpaceAsPlus(): void {
    this.spaceAsPlus.update(v => !v);
    this.convert();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.input.set(text);
    this.convert();
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
    this.entries.set([]);
    this.detectedBaseUrl.set('');
    this.detectedHash.set('');
    this.error.set('');
  }

  openEntryContextMenu(event: MouseEvent, entry: QueryParamEntry, index: number): void {
    const encodedPair = `${encodeURIComponent(entry.key)}=${encodeURIComponent(entry.value)}`;
    const activeBase = this.detectedBaseUrl() || this.baseUrl();
    const activeTargets = this.mode() === 'query-to-json' ? this.jsonSendTargets : this.querySendTargets;

    this.ctxMenu.open(event, {
      title: entry.key,
      items: [
        {
          label: 'Copy Key',
          icon: 'key',
          action: () => void copyToClipboard(entry.key),
        },
        {
          label: 'Copy Value',
          icon: 'content_copy',
          action: () => void copyToClipboard(entry.value),
        },
        {
          label: 'Copy key=value (Encoded)',
          icon: 'link',
          action: () => void copyToClipboard(encodedPair),
        },
        {
          label: 'Copy Raw Pair',
          icon: 'text_fields',
          action: () => void copyToClipboard(`${entry.key}=${entry.value}`),
        },
        { kind: 'separator' },
        {
          label: 'Copy as fetch() Snippet',
          icon: 'javascript',
          action: () => void copyToClipboard(buildQueryFetchSnippet(activeBase, this.entries(), this.spaceAsPlus())),
        },
        {
          label: 'Copy as curl Snippet',
          icon: 'terminal',
          action: () => void copyToClipboard(buildQueryCurlSnippet(activeBase, this.entries(), this.spaceAsPlus())),
        },
        buildSendToSubmenu(this.handoff, activeTargets, () => this.output()),
        { kind: 'separator' },
        {
          label: 'Duplicate Param',
          icon: 'content_copy',
          action: () => this.duplicateParamAt(index),
        },
        {
          label: 'Delete Param',
          icon: 'delete_outline',
          shortcut: 'Del',
          danger: true,
          action: () => this.deleteParamAt(index),
        },
      ],
    });
  }

  duplicateParamAt(index: number): void {
    const list = this.entries();
    if (index < 0 || index >= list.length) return;
    this.pushHistorySnapshot();
    const next = [...list];
    next.splice(index + 1, 0, { ...list[index] });
    this.applyModifiedEntries(next);
  }

  deleteParamAt(index: number): void {
    const list = this.entries();
    if (index < 0 || index >= list.length) return;
    this.pushHistorySnapshot();
    const next = list.filter((_, i) => i !== index);
    this.applyModifiedEntries(next);
  }

  private applyModifiedEntries(nextEntries: QueryParamEntry[]): void {
    if (this.mode() === 'query-to-json') {
      this.input.set(
        rebuildQueryUrlFromEntries(this.detectedBaseUrl(), this.detectedHash(), nextEntries, this.spaceAsPlus())
      );
    } else {
      this.input.set(queryEntriesToGroupedJson(nextEntries, this.sortKeys()));
    }
    this.convert();
  }

  private convert(save = true): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      this.entries.set([]);
      this.detectedBaseUrl.set('');
      this.detectedHash.set('');
      this.error.set('');
      return;
    }
    try {
      if (this.mode() === 'query-to-json') {
        const parsed = parseQueryToJson(raw, { sortKeys: this.sortKeys() });
        this.output.set(parsed.json);
        this.entries.set(parsed.entries);
        this.detectedBaseUrl.set(parsed.baseUrl);
        this.detectedHash.set(parsed.hash);
      } else {
        const query = jsonToQueryString(raw, this.baseUrl(), {
          sortKeys: this.sortKeys(),
          skipEmpty: this.skipEmpty(),
          spaceAsPlus: this.spaceAsPlus(),
        });
        this.output.set(query);
        this.entries.set(parseQueryToJson(query, { sortKeys: this.sortKeys() }).entries);
        this.detectedBaseUrl.set(this.baseUrl().trim());
        this.detectedHash.set('');
      }
      this.error.set('');
      if (save) {
        saveToolDraft('query-string', JSON.stringify({
          mode: this.mode(),
          input: this.input(),
          baseUrl: this.baseUrl(),
          sortKeys: this.sortKeys(),
          skipEmpty: this.skipEmpty(),
          spaceAsPlus: this.spaceAsPlus(),
        }));
      }
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Conversion error');
      this.output.set('');
      this.entries.set([]);
      this.detectedBaseUrl.set('');
      this.detectedHash.set('');
    }
  }
}
