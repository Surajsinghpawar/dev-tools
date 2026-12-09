import { AfterViewInit, Component, DestroyRef, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../shared/clipboard';
import { ContextMenuService } from '../shared/context-menu.service';
import { EditorPanelComponent } from '../shared/editor-panel';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { downloadTextFile } from '../shared/download';
import { JsonTreeComponent } from '../shared/json-tree';
import { formatJsonError, parseJsonWithLocation, tryFixRelaxedJson } from '../shared/text-metrics.util';
import { clearToolDraft, HandoffTarget, readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, JsonTreeComponent, ToolShellComponent, EditorPanelComponent],
  templateUrl: './jsonpath.html',
  styleUrl: './jsonpath.scss',
})
export class JsonPathTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  constructor() {
    this.destroyRef.onDestroy(() => this.ctxMenu.close());
    this.toolActions.register(this.destroyRef, () => [
      { id: 'jp-copy-paths', label: 'JSONPath: Copy All Matched Paths', icon: 'select_all', category: 'JSONPath Tester', disabled: this.paths().length === 0, run: () => void copyToClipboard(this.paths().join('\n')) },
      { id: 'jp-unwrap', label: 'JSONPath: Toggle Unwrap Single Match', icon: 'unfold_less', category: 'JSONPath Tester', run: () => this.toggleUnwrap() },
      { id: 'jp-example', label: 'JSONPath: Load Example', icon: 'auto_fix_high', category: 'JSONPath Tester', run: () => this.loadExample() },
    ]);
  }

  readonly expression = signal('$.store.books[?(@.inStock == true)].title');
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly paths = signal<string[]>([]);
  readonly error = signal('');
  readonly canFixJson = signal(false);
  readonly viewMode = signal<'code' | 'tree' | 'paths'>('code');
  readonly unwrapSingle = signal(false);
  readonly copied = signal(false);
  readonly copiedPath = signal('');
  readonly presets = PRESETS;

  readonly activePayload = computed(() =>
    this.viewMode() === 'paths' ? this.paths().join('\n') : this.output()
  );
  readonly activeDownloadFilename = computed(() =>
    this.viewMode() === 'paths' ? 'jsonpath-paths.txt' : 'jsonpath-matches.json'
  );

  readonly sendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'sql-insert', label: 'JSON → SQL / DDL', icon: 'table_chart' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('jsonpath');
    const handoffMeta = this.handoff.consumeMeta<{ expression?: string }>('jsonpath');
    const sharedState = readShareState<{ expr?: string; json?: string; unwrapSingle?: boolean }>();
    if (handoffMeta?.expression) this.expression.set(handoffMeta.expression);
    else if (sharedState?.expr) this.expression.set(sharedState.expr);
    if (typeof sharedState?.unwrapSingle === 'boolean') this.unwrapSingle.set(sharedState.unwrapSingle);
    const initial = incoming ?? sharedState?.json ?? readToolDraft('jsonpath');
    if (initial && !this.rawInput()) {
      this.rawInput.set(initial);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.run();
    } else if (!this.rawInput() && shouldAutoLoadExample('jsonpath')) {
      this.loadExample();
    }
  }

  toggleUnwrap(): void {
    this.unwrapSingle.update(v => !v);
    this.run();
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
    const el = event.target as HTMLElement;
    insertPlainTextAtSelection(el, text);
    setTimeout(() => {
      const val = el.innerText;
      this.rawInput.set(val);
      saveToolDraft('jsonpath', val);
      this.run();
    });
  }

  fixInputJson(): void {
    const fixed = tryFixRelaxedJson(this.rawInput());
    if (fixed === null) return;
    this.rawInput.set(fixed);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = fixed;
    saveToolDraft('jsonpath', fixed);
    this.run();
  }

  onPanelPaste(text: string): void {
    this.rawInput.set(text);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    saveToolDraft('jsonpath', text);
    this.run();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  formatInputJson(): void {
    const parsed = parseJsonWithLocation(this.rawInput());
    if (!parsed.ok) return;
    const formatted = JSON.stringify(parsed.value, null, 2);
    this.onPanelPaste(formatted);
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
    this.canFixJson.set(false);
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

  openPathContextMenu(event: MouseEvent, path: string): void {
    const cleanDotPath = path.replace(/^\$\.?/, '');
    this.ctxMenu.open(event, {
      title: path,
      items: [
        {
          label: 'Use as Query Expression',
          icon: 'play_arrow',
          action: () => this.applyPreset(path),
        },
        {
          label: 'Copy JSONPath',
          icon: 'route',
          action: () => void this.copySinglePath(path),
        },
        ...(cleanDotPath
          ? [
              {
                label: 'Copy Relative Path',
                icon: 'content_copy',
                action: () => void copyToClipboard(cleanDotPath),
              },
            ]
          : []),
        buildSendToSubmenu(this.handoff, this.sendTargets, () => this.output()),
        { kind: 'separator' },
        {
          label: 'Copy All Matched Paths',
          icon: 'select_all',
          disabled: this.paths().length === 0,
          disabledReason: 'Run a JSONPath expression that matches at least one node',
          action: () => void copyToClipboard(this.paths().join('\n')),
        },
      ],
    });
  }

  private run(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.paths.set([]);
      this.error.set('');
      this.canFixJson.set(false);
      return;
    }
    const parsed = parseJsonWithLocation(raw);
    if (!parsed.ok) {
      this.error.set(formatJsonError(parsed));
      this.canFixJson.set(tryFixRelaxedJson(raw) !== null);
      this.output.set('');
      this.paths.set([]);
      return;
    }
    this.canFixJson.set(false);
    try {
      const res = evaluateJsonPath(parsed.value, this.expression());
      this.paths.set(res.paths);
      const outVal = this.unwrapSingle() && res.values.length === 1 ? res.values[0] : res.values;
      this.output.set(JSON.stringify(outVal, null, 2));
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Invalid JSONPath expression');
      this.output.set('');
      this.paths.set([]);
    }
  }
}
