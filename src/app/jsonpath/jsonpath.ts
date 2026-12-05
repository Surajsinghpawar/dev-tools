import { AfterViewInit, Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { JsonTreeComponent } from '../shared/json-tree';
import { SendToMenuComponent } from '../shared/send-to';
import { clearToolDraft, HandoffTarget, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { evaluateJsonPath } from './jsonpath.util';

const SAMPLE_JSON = JSON.stringify({
  store: {
    name: 'DevBooks',
    books: [
      { id: 1, category: 'architecture', title: 'Clean Architecture', author: 'Robert C. Martin', price: 34.5, inStock: true },
      { id: 2, category: 'dotnet', title: 'CLR via C#', author: 'Jeffrey Richter', price: 49.99, inStock: true },
      { id: 3, category: 'frontend', title: 'Modern Angular Patterns', author: 'Ada Lovelace', price: 29.0, inStock: false },
      { id: 4, category: 'sql', title: 'T-SQL Querying', author: 'Itzik Ben-Gan', price: 54.0, inStock: true },
    ],
  },
}, null, 2);

const PRESETS = [
  { label: 'All Titles', expr: '$.store.books[*].title' },
  { label: 'In Stock Only', expr: '$.store.books[?(@.inStock == true)].title' },
  { label: 'Price < 40', expr: '$.store.books[?(@.price < 40)]' },
  { label: 'All Authors (..)', expr: '$..author' },
  { label: 'Last Book', expr: '$.store.books[-1]' },
];

@Component({
  selector: 'app-jsonpath',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, JsonTreeComponent, SendToMenuComponent],
  templateUrl: './jsonpath.html',
  styleUrl: './jsonpath.scss',
})
export class JsonPathTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly expression = signal('$.store.books[?(@.inStock == true)].title');
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly paths = signal<string[]>([]);
  readonly error = signal('');
  readonly viewMode = signal<'code' | 'tree' | 'paths'>('code');
  readonly copied = signal(false);
  readonly copiedPath = signal('');
  readonly presets = PRESETS;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'sql-insert', label: 'JSON → SQL / DDL', icon: 'table_chart' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('jsonpath') ?? readToolDraft('jsonpath');
    if (incoming && !this.rawInput()) {
      this.rawInput.set(incoming);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = incoming;
      this.run();
    }
  }

  onInput(event: Event): void {
    const el = event.target as HTMLElement;
    setTimeout(() => {
      this.rawInput.set(el.innerText);
      saveToolDraft('jsonpath', el.innerText);
      this.run();
    });
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => {
      const val = (event.target as HTMLElement).innerText;
      this.rawInput.set(val);
      saveToolDraft('jsonpath', val);
      this.run();
    });
  }

  onExpr(event: Event): void {
    this.expression.set((event.target as HTMLInputElement).value);
    this.run();
  }

  applyPreset(expr: string): void {
    this.expression.set(expr);
    if (!this.rawInput()) this.loadExample();
    else this.run();
  }

  loadExample(): void {
    this.rawInput.set(SAMPLE_JSON);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = SAMPLE_JSON;
    saveToolDraft('jsonpath', SAMPLE_JSON);
    this.run();
  }

  clear(): void {
    this.rawInput.set('');
    this.output.set('');
    this.paths.set([]);
    this.error.set('');
    clearToolDraft('jsonpath');
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = '';
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    if (this.output()) downloadTextFile('jsonpath-matches.json', this.output(), 'application/json;charset=utf-8');
  }

  async copySinglePath(path: string): Promise<void> {
    if (await copyToClipboard(path)) {
      this.copiedPath.set(path);
      setTimeout(() => this.copiedPath.set(''), 1400);
    }
  }

  private run(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.paths.set([]);
      this.error.set('');
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.error.set('Invalid JSON input');
      this.output.set('');
      this.paths.set([]);
      return;
    }
    try {
      const res = evaluateJsonPath(parsed, this.expression());
      this.paths.set(res.paths);
      this.output.set(JSON.stringify(res.values, null, 2));
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Invalid JSONPath expression');
      this.output.set('');
      this.paths.set([]);
    }
  }
}
