import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { JsonTreeComponent } from '../shared/json-tree';
import { SendToMenuComponent } from '../shared/send-to';
import { HandoffTarget, ToolHandoffService } from '../shared/tool-handoff';
import { jsonToQueryString, parseQueryToJson, QueryParamEntry } from './query-string.util';

type QueryMode = 'query-to-json' | 'json-to-query';

@Component({
  selector: 'app-query-string',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, JsonTreeComponent, SendToMenuComponent],
  standalone: true,
  templateUrl: './query-string.html',
  styleUrl: './query-string.scss'
})
export class QueryStringTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly mode = signal<QueryMode>('query-to-json');
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly sendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'jsonpath', label: 'JSONPath Tester', icon: 'filter_alt' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
  ];

  ngOnInit(): void {
    const incoming = this.handoff.consume('query-string');
    if (incoming && !this.input()) {
      const trimmed = incoming.trimStart();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        this.mode.set('json-to-query');
      }
      this.input.set(incoming);
      this.convert();
    }
  }
  readonly input = signal('');
  readonly baseUrl = signal('');
  readonly output = signal('');
  readonly entries = signal<QueryParamEntry[]>([]);
  readonly detectedBaseUrl = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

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
    this.mode.set(this.mode() === 'query-to-json' ? 'json-to-query' : 'query-to-json');
    this.input.set(out);
    this.convert();
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
    this.entries.set([]);
    this.detectedBaseUrl.set('');
    this.error.set('');
  }

  download(): void {
    const ext = this.mode() === 'query-to-json' ? 'json' : 'txt';
    downloadTextFile(`query-result.${ext}`, this.output());
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private convert(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      this.entries.set([]);
      this.detectedBaseUrl.set('');
      this.error.set('');
      return;
    }
    try {
      if (this.mode() === 'query-to-json') {
        const parsed = parseQueryToJson(raw);
        this.output.set(parsed.json);
        this.entries.set(parsed.entries);
        this.detectedBaseUrl.set(parsed.baseUrl);
      } else {
        const query = jsonToQueryString(raw, this.baseUrl());
        this.output.set(query);
        this.entries.set(parseQueryToJson(query).entries);
        this.detectedBaseUrl.set(this.baseUrl().trim());
      }
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Conversion error');
      this.output.set('');
      this.entries.set([]);
      this.detectedBaseUrl.set('');
    }
  }
}
