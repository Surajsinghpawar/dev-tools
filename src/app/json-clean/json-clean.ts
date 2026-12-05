import { AfterViewInit, Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { JsonTreeComponent } from '../shared/json-tree';
import { SendToMenuComponent } from '../shared/send-to';
import { clearToolDraft, HandoffTarget, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';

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

function sortKeysDeep(value: any): any {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value).sort()) {
      out[k] = sortKeysDeep(value[k]);
    }
    return out;
  }
  return value;
}

@Component({
  selector: 'app-json-clean',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, JsonTreeComponent, SendToMenuComponent],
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
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly copied = signal(false);
  readonly removeNulls = signal(true);
  readonly removeEmptyStrings = signal(true);
  readonly removeEmptyArrays = signal(true);
  readonly removeEmptyObjects = signal(true);
  readonly sortKeys = signal(false);
  readonly minify = signal(false);

  private jsonContent: any = null;
  private hasParsed = false;

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('clean') ?? readToolDraft('clean');
    if (incoming && !this.rawInput()) {
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = incoming;
      this.process(incoming);
    }
  }

  onInput(event: Event): void {
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  toggleOption(opt: 'removeNulls' | 'removeEmptyStrings' | 'removeEmptyArrays' | 'removeEmptyObjects' | 'sortKeys' | 'minify'): void {
    this[opt].set(!this[opt]());
    if (this.hasParsed) this.generate();
  }

  loadExample(): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = SAMPLE_CLEAN_JSON;
    this.process(SAMPLE_CLEAN_JSON);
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
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
      return;
    }
    try {
      this.jsonContent = JSON.parse(raw);
      this.hasParsed = true;
      this.parseError.set('');
      this.generate();
    } catch {
      this.parseError.set('Invalid JSON — please check your input.');
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
    }
  }

  private generate(): void {
    let cleaned = this.clean(this.jsonContent);
    if (this.sortKeys()) cleaned = sortKeysDeep(cleaned);
    this.output.set(this.minify() ? JSON.stringify(cleaned) : JSON.stringify(cleaned, null, 2));
  }

  private clean(value: any): any {
    if (Array.isArray(value)) {
      return value.map(v => this.clean(v)).filter(v => !this.shouldRemove(v));
    }
    if (value && typeof value === 'object') {
      const result: any = {};
      for (const [k, v] of Object.entries(value)) {
        const cleaned = this.clean(v);
        if (!this.shouldRemove(cleaned)) result[k] = cleaned;
      }
      return result;
    }
    return value;
  }

  private shouldRemove(v: any): boolean {
    if (v === null && this.removeNulls()) return true;
    if (v === '' && this.removeEmptyStrings()) return true;
    if (Array.isArray(v) && v.length === 0 && this.removeEmptyArrays()) return true;
    if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0 && this.removeEmptyObjects()) return true;
    return false;
  }
}
