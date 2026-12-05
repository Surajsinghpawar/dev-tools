import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { jsonToQueryString, parseQueryToJson, QueryParamEntry } from './query-string.util';

type QueryMode = 'query-to-json' | 'json-to-query';

@Component({
  selector: 'app-query-string',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  standalone: true,
  templateUrl: './query-string.html',
  styleUrl: './query-string.scss'
})
export class QueryStringTool {
  readonly mode = signal<QueryMode>('query-to-json');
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
