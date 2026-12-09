import { AfterViewInit, Component, computed, DestroyRef, effect, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { EditorPanelComponent } from '../shared/editor-panel';
import { JsonTreeComponent } from '../shared/json-tree';
import { OutputCopyVariant } from '../shared/output-actions';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildShareUrl, HandoffTarget, readShareState, readToolDraft, saveToolDraft, clearToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  AcronymMode,
  CaseMode,
  computeEditorMetrics,
  convertJsonKeys,
  formatBytes,
  JsonParseErrorInfo,
  KeyCollision,
  KeyConverterOptions,
  parseIgnoreList,
  parseJsonWithLocation,
  repairRelaxedJson,
} from './json-converter.util';
import { runConversionAsync, WORKER_THRESHOLD_CHARS } from './json-converter-worker';

const SAMPLE_CONVERTER_JSON = `[
  {
    "user_id": 42,
    "first-name": "Ada",
    "LastName": "Lovelace",
    "api_url": "https://api.example.com/v1",
    "account_settings": {
      "email_verified": true,
      "MAX_RETRIES": 3,
      "user_uuid": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
    }
  }
]`;

@Component({
  selector: 'app-json-converter',
  imports: [MatCardModule, MatButtonModule, MatIconModule, SyntaxHighlightInputDirective, JsonTreeComponent, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './json-converter.html',
  styleUrl: './json-converter.scss'
})
export class JsonConverter implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly syntaxPipe = new SyntaxHighlightPipe();
  private conversionSeq = 0;

  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly shared = signal(false);
  readonly showOptions = signal(false);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'jsonpath', label: 'JSONPath Tester', icon: 'filter_alt' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
    { path: 'sql-insert', label: 'JSON → SQL / DDL', icon: 'table_chart' },
    { path: 'flatten', label: 'Flatten JSON', icon: 'unfold_more' },
    { path: 'yaml', label: 'YAML ↔ JSON', icon: 'swap_vert' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly isDragging = signal(false);
  readonly parseError = signal<JsonParseErrorInfo | null>(null);
  readonly pasteError = computed(() => {
    const err = this.parseError();
    if (!err) return '';
    return `Ln ${err.line}, Col ${err.column}: ${err.message}`;
  });
  readonly originalJson = signal('');
  readonly jsonContent = signal<unknown>(null);
  readonly hasParsed = signal(false);
  readonly caseMode = signal<CaseMode>('pascal');
  readonly deep = signal(true);
  readonly acronymMode = signal<AcronymMode>('preserve');
  readonly ignoreKeysInput = signal('');

  readonly indent = signal<2 | 4>(2);
  readonly copyMenuOriginalOpen = signal(false);
  readonly copyMenuConvertedOpen = signal(false);

  readonly renamedSummaryLabel = computed(() => {
    const c = this.renamedCount();
    const ign = this.ignoredCount();
    const base = `${c} ${c === 1 ? 'key' : 'keys'} renamed`;
    return ign ? `${base} · ${ign} ignored` : base;
  });

  readonly collisionWarningLabel = computed(() => {
    const col = this.collisions().length;
    if (!col) return '';
    return `${this.renamedCount()} renamed · ${col} ${col === 1 ? 'collision' : 'collisions'}`;
  });

  readonly shareStateObj = computed(() => ({
    caseMode: this.caseMode(),
    deep: this.deep(),
    acronymMode: this.acronymMode(),
    ignoreKeys: this.ignoreKeysInput(),
    json: this.originalJson(),
  }));

  readonly convertedCopyVariants: OutputCopyVariant[] = [
    { id: 'minified', label: 'Copy Minified JSON', icon: 'compress', action: () => void this.copyMinified('converted') },
    { id: 'original', label: 'Copy Original JSON', icon: 'content_copy', action: () => void this.copy('original') },
  ];

  readonly caseModes: { value: CaseMode; label: string }[] = [
    { value: 'pascal',      label: 'PascalCase' },
    { value: 'camel',       label: 'camelCase' },
    { value: 'snake',       label: 'snake_case' },
    { value: 'upper_snake', label: 'UPPER_SNAKE' },
    { value: 'kebab',       label: 'kebab-case' },
    { value: 'train',       label: 'Train-Case' },
    { value: 'dot',         label: 'dot.case' },
    { value: 'title',       label: 'Title Case' },
  ];

  readonly ignoreKeys = computed(() => parseIgnoreList(this.ignoreKeysInput()));

  readonly converterOptions = computed<KeyConverterOptions>(() => ({
    caseMode: this.caseMode(),
    deep: this.deep(),
    acronymMode: this.acronymMode(),
    ignoreKeys: this.ignoreKeys(),
  }));

  readonly convertedJson = signal('');
  readonly convertedValue = signal<unknown>(null);
  readonly renamedCount = signal(0);
  readonly totalKeys = signal(0);
  readonly ignoredCount = signal(0);
  readonly collisions = signal<KeyCollision[]>([]);
  readonly renamedKeyFlags = signal<boolean[]>([]);
  readonly usedWorker = signal(false);
  readonly workerBusy = signal(false);

  readonly outputTokens = computed(() => {
    const json = this.convertedJson();
    if (!json) return [];
    const tokens = this.syntaxPipe.transform(json, 'json');
    const flags = this.renamedKeyFlags();
    let keyIdx = 0;
    return tokens.map(part => ({
      ...part,
      renamed: part.type === 'key' ? Boolean(flags[keyIdx++]) : false,
    }));
  });

  readonly faintExampleTokens = computed(() => {
    const sample = parseJsonWithLocation(SAMPLE_CONVERTER_JSON);
    if (!sample.ok) return [];
    const preview = convertJsonKeys(sample.value, this.converterOptions()).outputJson;
    return this.syntaxPipe.transform(preview, 'json');
  });

  readonly inputStatsLabel = computed(() => {
    const m = computeEditorMetrics(this.originalJson());
    return `${m.lines} ${m.lines === 1 ? 'line' : 'lines'} · ${m.chars.toLocaleString()} chars · ${formatBytes(m.bytes)}`;
  });

  readonly outputStatsLabel = computed(() => {
    const text = this.convertedJson();
    const m = computeEditorMetrics(text);
    const parts = [`${m.lines} ${m.lines === 1 ? 'line' : 'lines'}`, `${m.chars.toLocaleString()} chars`, formatBytes(m.bytes)];
    if (this.usedWorker()) parts.push('Worker');
    return parts.join(' · ');
  });

  readonly copiedOriginal = signal(false);
  readonly copiedConverted = signal(false);
  readonly copiedOriginalMinified = signal(false);
  readonly copiedMinified = signal(false);

  @ViewChild('editablePre') editablePre?: ElementRef<HTMLElement>;

  constructor() {
    effect(() => {
      const parsed = this.jsonContent();
      const ready = this.hasParsed();
      const raw = this.originalJson();
      const options = this.converterOptions();

      if (!ready && parsed === null) {
        this.conversionSeq++;
        this.convertedJson.set('');
        this.convertedValue.set(null);
        this.renamedCount.set(0);
        this.totalKeys.set(0);
        this.ignoredCount.set(0);
        this.collisions.set([]);
        this.renamedKeyFlags.set([]);
        this.usedWorker.set(false);
        this.workerBusy.set(false);
        return;
      }

      if (raw.length < WORKER_THRESHOLD_CHARS || typeof Worker === 'undefined') {
        const res = convertJsonKeys(parsed, options);
        this.convertedJson.set(this.indent() === 4 ? JSON.stringify(res.converted, null, 4) : res.outputJson);
        this.convertedValue.set(res.converted);
        this.renamedCount.set(res.renamedCount);
        this.totalKeys.set(res.totalKeys);
        this.ignoredCount.set(res.ignoredCount);
        this.collisions.set(res.collisions);
        this.renamedKeyFlags.set(res.renamedKeyFlags);
        this.usedWorker.set(false);
        this.workerBusy.set(false);
        return;
      }

      const seq = ++this.conversionSeq;
      this.workerBusy.set(true);
      runConversionAsync(raw, parsed, options).then(res => {
        if (seq !== this.conversionSeq) return;
        this.convertedJson.set(this.indent() === 4 ? JSON.stringify(res.converted, null, 4) : res.outputJson);
        this.convertedValue.set(res.converted);
        this.renamedCount.set(res.renamedCount);
        this.totalKeys.set(res.totalKeys);
        this.ignoredCount.set(res.ignoredCount);
        this.collisions.set(res.collisions);
        this.renamedKeyFlags.set(res.renamedKeyFlags);
        this.usedWorker.set(res.usedWorker);
        this.workerBusy.set(false);
      });
    });

    this.toolActions.register(this.destroyRef, () => [
      { id: 'jc-camel', label: 'Key Converter: Convert to camelCase', icon: 'transform', category: 'Key Converter', run: () => this.caseMode.set('camel') },
      { id: 'jc-snake', label: 'Key Converter: Convert to snake_case', icon: 'transform', category: 'Key Converter', run: () => this.caseMode.set('snake') },
      { id: 'jc-pascal', label: 'Key Converter: Convert to PascalCase', icon: 'transform', category: 'Key Converter', run: () => this.caseMode.set('pascal') },
      { id: 'jc-tree', label: 'Key Converter: Toggle Tree / Code View', icon: 'account_tree', category: 'Key Converter', run: () => this.viewMode.update(v => (v === 'tree' ? 'code' : 'tree')) },
      { id: 'jc-swap', label: 'Key Converter: Move Output → Input', icon: 'swap_horiz', category: 'Key Converter', disabled: !this.convertedJson(), run: () => this.swapToInput() },
      { id: 'jc-example', label: 'Key Converter: Load Example', icon: 'auto_fix_high', category: 'Key Converter', run: () => this.loadExample() },
    ]);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.split-copy')) {
      this.copyMenuOriginalOpen.set(false);
      this.copyMenuConvertedOpen.set(false);
    }
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('converter');
    const sharedState = readShareState<{
      caseMode?: CaseMode;
      deep?: boolean;
      acronymMode?: AcronymMode;
      ignoreKeys?: string;
      json?: string;
    }>();
    if (sharedState?.caseMode && this.caseModes.some(m => m.value === sharedState.caseMode)) {
      this.caseMode.set(sharedState.caseMode);
    }
    if (typeof sharedState?.deep === 'boolean') this.deep.set(sharedState.deep);
    if (sharedState?.acronymMode) this.acronymMode.set(sharedState.acronymMode);
    if (typeof sharedState?.ignoreKeys === 'string') this.ignoreKeysInput.set(sharedState.ignoreKeys);

    const initial = incoming ?? sharedState?.json ?? readToolDraft('converter');
    if (initial && !this.originalJson()) {
      this.applyJsonString(initial);
    } else if (!this.originalJson() && shouldAutoLoadExample('converter')) {
      this.loadExample();
    }
  }

  onPanelPaste(text: string): void {
    this.applyJsonString(text);
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.applyJsonString(payload.content);
  }

  async share(): Promise<void> {
    if (!this.originalJson()) return;
    const url = buildShareUrl('converter', this.shareStateObj());
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 2000);
    }
  }

  loadExample(): void {
    this.applyJsonString(SAMPLE_CONVERTER_JSON);
    if (this.editablePre?.nativeElement) {
      this.editablePre.nativeElement.scrollTop = 0;
      this.editablePre.nativeElement.scrollLeft = 0;
    }
  }

  fixJson(): void {
    const raw = this.originalJson();
    if (!raw.trim()) return;
    this.applyJsonString(repairRelaxedJson(raw));
  }

  swapToInput(): void {
    const out = this.convertedJson();
    if (!out) return;
    this.applyJsonString(out);
  }

  clear(): void {
    this.originalJson.set('');
    this.jsonContent.set(null);
    this.hasParsed.set(false);
    this.parseError.set(null);
    clearToolDraft('converter');
    if (this.editablePre?.nativeElement) {
      this.editablePre.nativeElement.innerText = '';
    }
  }

  onIgnoreInput(event: Event): void {
    this.ignoreKeysInput.set((event.target as HTMLInputElement).value);
  }

  private applyJsonString(text: string): void {
    const parsed = parseJsonWithLocation(text);
    this.originalJson.set(text);
    if (this.editablePre?.nativeElement) {
      this.editablePre.nativeElement.innerText = text;
    }
    if (parsed.ok) {
      this.jsonContent.set(parsed.value);
      this.hasParsed.set(true);
      this.parseError.set(null);
      saveToolDraft('converter', text);
    } else {
      this.jsonContent.set(null);
      this.hasParsed.set(false);
      this.parseError.set(parsed);
    }
  }

  toggleCopyMenu(which: 'original' | 'converted', event: Event): void {
    event.stopPropagation();
    if (which === 'original') {
      this.copyMenuConvertedOpen.set(false);
      this.copyMenuOriginalOpen.update(v => !v);
    } else {
      this.copyMenuOriginalOpen.set(false);
      this.copyMenuConvertedOpen.update(v => !v);
    }
  }

  async copy(type: 'original' | 'converted'): Promise<void> {
    const text = type === 'original' ? this.originalJson() : this.convertedJson();
    if (!text) return;
    if (await copyToClipboard(text)) {
      const sig = type === 'original' ? this.copiedOriginal : this.copiedConverted;
      sig.set(true);
      setTimeout(() => sig.set(false), 2000);
    }
  }

  async copyMinified(type: 'original' | 'converted'): Promise<void> {
    this.copyMenuOriginalOpen.set(false);
    this.copyMenuConvertedOpen.set(false);
    let json: unknown;
    if (type === 'original') {
      if (!this.originalJson().trim()) return;
      const parsed = parseJsonWithLocation(this.originalJson());
      if (!parsed.ok) {
        this.parseError.set(parsed);
        return;
      }
      json = parsed.value;
    } else {
      if (!this.hasParsed() && this.jsonContent() === null) return;
      json = this.convertedValue();
    }
    if (await copyToClipboard(JSON.stringify(json))) {
      const sig = type === 'original' ? this.copiedOriginalMinified : this.copiedMinified;
      sig.set(true);
      setTimeout(() => sig.set(false), 2000);
    }
  }

  formatJson(): void {
    if ((!this.hasParsed() && this.jsonContent() === null) || !this.editablePre?.nativeElement) return;
    const formatted = JSON.stringify(this.jsonContent(), null, this.indent());
    this.originalJson.set(formatted);
    this.editablePre.nativeElement.innerText = formatted;
    saveToolDraft('converter', formatted);
  }

  onEditInput(event: Event): void {
    const el = event.target as HTMLElement;
    const value = el.innerText;
    if (!value.trim()) {
      this.originalJson.set('');
      this.jsonContent.set(null);
      this.hasParsed.set(false);
      this.parseError.set(null);
      clearToolDraft('converter');
      return;
    }
    this.originalJson.set(value);
    saveToolDraft('converter', value);
    const parsed = parseJsonWithLocation(value);
    if (parsed.ok) {
      this.jsonContent.set(parsed.value);
      this.hasParsed.set(true);
      this.parseError.set(null);
    } else {
      this.parseError.set(parsed);
      this.jsonContent.set(null);
      this.hasParsed.set(false);
    }
  }

  onDragOver(event: DragEvent): void { event.preventDefault(); this.isDragging.set(true); }
  onDragLeave(): void { this.isDragging.set(false); }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.readFile(file);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.readFile(input.files[0]);
    input.value = '';
  }

  private readFile(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      this.applyJsonString(content);
    };
    reader.readAsText(file);
  }

  download(): void {
    const text = this.convertedJson();
    if (!text) return;
    this.copyMenuConvertedOpen.set(false);
    const blob = new Blob([text], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'converted.json';
    link.click();
    URL.revokeObjectURL(link.href);
  }
}
