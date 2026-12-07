import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, pasteFromClipboard } from '../shared/clipboard';
import { JsonTreeComponent } from '../shared/json-tree';
import { OutputActionsComponent } from '../shared/output-actions';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { jsonToQueryString, parseQueryToJson, QueryParamEntry } from './query-string.util';

type QueryMode = 'query-to-json' | 'json-to-query';

@Component({
  selector: 'app-query-string',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, JsonTreeComponent, OutputActionsComponent],
  standalone: true,
  templateUrl: './query-string.html',
  styleUrl: './query-string.scss'
})
export class QueryStringTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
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
      this.convert();
    } else if (!this.input() && shouldAutoLoadExample('query-string')) {
      this.loadExample();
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

  private convert(): void {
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
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Conversion error');
      this.output.set('');
      this.entries.set([]);
      this.detectedBaseUrl.set('');
      this.detectedHash.set('');
    }
  }
}
