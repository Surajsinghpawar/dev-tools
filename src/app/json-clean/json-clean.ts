import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { JsonTreeComponent } from '../shared/json-tree';
import { OutputCopyVariant } from '../shared/output-actions';
import { formatJsonError, parseJsonWithLocation, sortKeysDeep, tryFixRelaxedJson } from '../shared/text-metrics.util';
import { buildShareUrl, clearToolDraft, HandoffTarget, readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';

const SAMPLE_CLEAN_JSON = `{
  "zName": "Ada",
  "middleName": "",
  "deletedAt": null,
  "tags": [],
  "meta": {
    "notes": null,
    "extra": {}
  },
  "aActive": true
}`;

const SAMPLE_JSON5 = `{
  // JSON5 / JSONC sample with comments, single quotes & trailing commas
  appName: 'DevTools',
  ports: [4200, 8080,],
  emptyNote: '',
  deprecatedAt: null,
}`;

interface CleanupEntry {
  path: string;
  reason: string;
}

@Component({
  selector: 'app-json-clean',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, JsonTreeComponent, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './json-clean.html',
  styleUrl: './json-clean.scss'
})
export class JsonClean implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly sendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'jsonpath', label: 'JSONPath Tester', icon: 'filter_alt' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
    { path: 'sql-insert', label: 'JSON → SQL / DDL', icon: 'table_chart' },
    { path: 'yaml', label: 'YAML ↔ JSON', icon: 'swap_vert' },
  ];
  readonly parseError = signal('');
  readonly canFixJson = signal(false);
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly removedEntries = signal<CleanupEntry[]>([]);
  readonly copied = signal(false);
  readonly shared = signal(false);
  readonly removeNulls = signal(true);
  readonly removeEmptyStrings = signal(true);
  readonly removeEmptyArrays = signal(true);
  readonly removeEmptyObjects = signal(true);
  readonly sortKeys = signal(false);
  readonly minify = signal(false);
  readonly indent = signal<2 | 4>(2);
  readonly autoRepairJson5 = signal(false);
  readonly shareStateObj = computed(() => ({
    json: this.rawInput(),
    removeNulls: this.removeNulls(),
    removeEmptyStrings: this.removeEmptyStrings(),
    removeEmptyArrays: this.removeEmptyArrays(),
    removeEmptyObjects: this.removeEmptyObjects(),
    sortKeys: this.sortKeys(),
    minify: this.minify(),
    indent: this.indent(),
  }));
  readonly cleanCopyVariants: OutputCopyVariant[] = [
    { id: 'minified', label: 'Copy Minified JSON', icon: 'compress', action: () => void this.copyMinifiedOutput() },
  ];

  private jsonContent: any = null;
  private hasParsed = false;

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('clean');
    const sharedState = readShareState<{
      json?: string;
      removeNulls?: boolean;
      removeEmptyStrings?: boolean;
      removeEmptyArrays?: boolean;
      removeEmptyObjects?: boolean;
      sortKeys?: boolean;
      minify?: boolean;
      indent?: 2 | 4;
    }>();
    if (typeof sharedState?.removeNulls === 'boolean') this.removeNulls.set(sharedState.removeNulls);
    if (typeof sharedState?.removeEmptyStrings === 'boolean') this.removeEmptyStrings.set(sharedState.removeEmptyStrings);
    if (typeof sharedState?.removeEmptyArrays === 'boolean') this.removeEmptyArrays.set(sharedState.removeEmptyArrays);
    if (typeof sharedState?.removeEmptyObjects === 'boolean') this.removeEmptyObjects.set(sharedState.removeEmptyObjects);
    if (typeof sharedState?.sortKeys === 'boolean') this.sortKeys.set(sharedState.sortKeys);
    if (typeof sharedState?.minify === 'boolean') this.minify.set(sharedState.minify);
    if (sharedState?.indent === 4 || sharedState?.indent === 2) this.indent.set(sharedState.indent);
    const initial = incoming ?? sharedState?.json ?? readToolDraft('clean');
    if (initial && !this.rawInput()) {
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.process(initial);
    } else if (!this.rawInput() && shouldAutoLoadExample('clean')) {
      this.loadExample();
    }
  }

  async share(): Promise<void> {
    if (!this.rawInput().trim()) return;
    const url = buildShareUrl('clean', {
      json: this.rawInput(),
      removeNulls: this.removeNulls(),
      removeEmptyStrings: this.removeEmptyStrings(),
      removeEmptyArrays: this.removeEmptyArrays(),
      removeEmptyObjects: this.removeEmptyObjects(),
      sortKeys: this.sortKeys(),
      minify: this.minify(),
      indent: this.indent(),
    });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  onPanelPaste(text: string): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.process(text);
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = payload.content;
    this.process(payload.content);
  }

  formatInputJson(): void {
    if (!this.hasParsed || !this.inputPre?.nativeElement) return;
    const formatted = JSON.stringify(this.jsonContent, null, this.indent());
    this.inputPre.nativeElement.innerText = formatted;
    this.process(formatted);
  }

  async copyMinifiedOutput(): Promise<void> {
    if (!this.hasParsed) return;
    let cleaned = this.clean(this.jsonContent);
    if (this.sortKeys()) cleaned = sortKeysDeep(cleaned);
    await copyToClipboard(JSON.stringify(cleaned));
  }

  setIndent(size: 2 | 4): void {
    this.indent.set(size);
    if (this.hasParsed) this.generate();
  }

  onTreeEdited(nextJson: string): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = nextJson;
    saveToolDraft('clean', nextJson);
    this.process(nextJson);
  }

  swapToInput(): void {
    const out = this.output();
    if (!out) return;
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = out;
    this.process(out);
  }

  onInput(event: Event): void {
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const el = event.target as HTMLElement;
    insertPlainTextAtSelection(el, text);
    setTimeout(() => this.process(el.innerText));
  }

  fixInputJson(): void {
    const fixed = tryFixRelaxedJson(this.rawInput());
    if (fixed === null) return;
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = fixed;
    this.process(fixed);
  }

  toggleOption(opt: 'removeNulls' | 'removeEmptyStrings' | 'removeEmptyArrays' | 'removeEmptyObjects' | 'sortKeys' | 'minify'): void {
    this[opt].set(!this[opt]());
    if (this.hasParsed) this.generate();
  }

  loadExample(): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = SAMPLE_CLEAN_JSON;
    this.process(SAMPLE_CLEAN_JSON);
  }

  loadJson5Sample(): void {
    this.autoRepairJson5.set(true);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = SAMPLE_JSON5;
    this.process(SAMPLE_JSON5);
  }

  toggleAutoRepairJson5(): void {
    this.autoRepairJson5.update(v => !v);
    this.process(this.rawInput());
  }

  clear(): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = '';
    clearToolDraft('clean');
    this.process('');
  }

  download(): void {
    downloadTextFile('cleaned.json', this.output(), 'application/json;charset=utf-8');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private process(raw: string): void {
    this.rawInput.set(raw);
    saveToolDraft('clean', raw);
    if (!raw.trim()) {
      this.parseError.set('');
      this.canFixJson.set(false);
      this.output.set('');
      this.removedEntries.set([]);
      this.jsonContent = null;
      this.hasParsed = false;
      return;
    }
    const parsed = parseJsonWithLocation(raw);
    if (parsed.ok) {
      this.jsonContent = parsed.value;
      this.hasParsed = true;
      this.parseError.set('');
      this.canFixJson.set(false);
      this.generate();
    } else {
      const fixedJson5 = tryFixRelaxedJson(raw);
      if (this.autoRepairJson5() && fixedJson5 !== null) {
        try {
          this.jsonContent = JSON.parse(fixedJson5);
          this.hasParsed = true;
          this.parseError.set('');
          this.canFixJson.set(false);
          this.generate();
          return;
        } catch {
          // fall through to normal error reporting
        }
      }
      this.parseError.set(formatJsonError(parsed));
      this.canFixJson.set(fixedJson5 !== null);
      this.output.set('');
      this.removedEntries.set([]);
      this.jsonContent = null;
      this.hasParsed = false;
    }
  }

  private generate(): void {
    const removed: CleanupEntry[] = [];
    let cleaned = this.clean(this.jsonContent, '$', removed);
    if (this.sortKeys()) cleaned = sortKeysDeep(cleaned);
    this.output.set(this.minify() ? JSON.stringify(cleaned) : JSON.stringify(cleaned, null, this.indent()));
    this.removedEntries.set(removed);
  }

  private clean(value: any, path = '$', removed?: CleanupEntry[]): any {
    if (Array.isArray(value)) {
      const result: any[] = [];
      value.forEach((entry, index) => {
        const cleaned = this.clean(entry, `${path}[${index}]`, removed);
        if (this.shouldRemove(cleaned)) {
          removed?.push({ path: `${path}[${index}]`, reason: this.removalReason(cleaned) });
        } else {
          result.push(cleaned);
        }
      });
      return result;
    }
    if (value && typeof value === 'object') {
      const result: any = {};
      for (const [k, v] of Object.entries(value)) {
        const cleaned = this.clean(v, `${path}[${JSON.stringify(k)}]`, removed);
        if (this.shouldRemove(cleaned)) {
          removed?.push({ path: `${path}[${JSON.stringify(k)}]`, reason: this.removalReason(cleaned) });
        } else {
          result[k] = cleaned;
        }
      }
      return result;
    }
    return value;
  }

  private removalReason(value: any): string {
    if (value === null) return 'null';
    if (value === '') return 'empty string';
    if (Array.isArray(value)) return 'empty array';
    if (value && typeof value === 'object') return 'empty object';
    return 'empty value';
  }

  private shouldRemove(v: any): boolean {
    if (v === null && this.removeNulls()) return true;
    if (v === '' && this.removeEmptyStrings()) return true;
    if (Array.isArray(v) && v.length === 0 && this.removeEmptyArrays()) return true;
    if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0 && this.removeEmptyObjects()) return true;
    return false;
  }
}
