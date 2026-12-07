import { AfterViewInit, Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { JsonTreeComponent } from '../shared/json-tree';
import { OutputActionsComponent } from '../shared/output-actions';
import { formatJsonError, parseJsonWithLocation, tryFixRelaxedJson } from '../shared/text-metrics.util';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';

const SAMPLE_NESTED = `{
  "app": {
    "name": "DevTools",
    "server": { "host": "localhost", "port": 4200 }
  },
  "tags": ["angular", "glass"]
}`;

const SAMPLE_FLAT = `{
  "app.name": "DevTools",
  "app.server.host": "localhost",
  "app.server.port": 4200,
  "tags": ["angular", "glass"]
}`;

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function flattenJson(obj: unknown, sep: string, prefix = '', flattenArrays = false): unknown {
  if (obj === null || typeof obj !== 'object') {
    return prefix ? { [prefix]: obj } : obj;
  }
  if (Array.isArray(obj)) {
    if (!flattenArrays) {
      return prefix ? { [prefix]: obj } : obj;
    }
    if (obj.length === 0) return prefix ? { [prefix]: [] } : [];
    const arrResult: Record<string, unknown> = {};
    obj.forEach((item, idx) => {
      const nextPrefix = prefix ? `${prefix}${sep}${idx}` : String(idx);
      if (item !== null && typeof item === 'object' && (!Array.isArray(item) || flattenArrays)) {
        Object.assign(arrResult, flattenJson(item, sep, nextPrefix, flattenArrays));
      } else {
        Object.defineProperty(arrResult, nextPrefix, { value: item, enumerable: true, configurable: true, writable: true });
      }
    });
    return arrResult;
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}${sep}${key}` : key;
    if (value && typeof value === 'object' && (!Array.isArray(value) || flattenArrays)) {
      Object.assign(result, flattenJson(value, sep, newKey, flattenArrays));
    } else {
      Object.defineProperty(result, newKey, {
        value,
        enumerable: true,
        configurable: true,
        writable: true,
      });
    }
  }
  return result;
}

export function unflattenJson(obj: unknown, sep: string): unknown {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    return obj;
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const parts = sep ? key.split(sep) : [key];
    if (parts.some(p => UNSAFE_KEYS.has(p))) continue;
    let current = result;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (
        !Object.hasOwn(current, part) ||
        current[part] === null ||
        typeof current[part] !== 'object' ||
        Array.isArray(current[part])
      ) {
        current[part] = {};
      }
      current = current[part] as Record<string, unknown>;
    }
    current[parts[parts.length - 1]] = value;
  }
  return result;
}

@Component({
  selector: 'app-json-flatten',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, JsonTreeComponent, OutputActionsComponent],
  standalone: true,
  templateUrl: './json-flatten.html',
  styleUrl: './json-flatten.scss'
})
export class JsonFlatten implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly sendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'yaml', label: 'YAML ↔ JSON', icon: 'swap_vert' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('flatten');
    const sharedState = readShareState<{ mode?: 'flatten' | 'unflatten'; sep?: string; flattenArrays?: boolean; json?: string }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (typeof sharedState?.sep === 'string') this.separator.set(sharedState.sep || '.');
    if (typeof sharedState?.flattenArrays === 'boolean') this.flattenArrays.set(sharedState.flattenArrays);
    const initial = incoming ?? sharedState?.json ?? '';
    if (initial && !this.rawInput()) {
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.process(initial);
    } else if (!this.rawInput() && shouldAutoLoadExample('flatten')) {
      this.loadExample();
    }
  }
  readonly mode = signal<'flatten' | 'unflatten'>('flatten');
  readonly separator = signal('.');
  readonly flattenArrays = signal(false);
  readonly rawInput = signal('');
  readonly parseError = signal('');
  readonly canFixJson = signal(false);
  readonly output = signal('');
  readonly copied = signal(false);

  private jsonContent: unknown = null;
  private hasParsed = false;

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

  onSepInput(event: Event): void {
    this.separator.set((event.target as HTMLInputElement).value || '.');
    if (this.hasParsed) this.generate();
  }

  toggleFlattenArrays(): void {
    this.flattenArrays.update(v => !v);
    if (this.hasParsed) this.generate();
  }

  setMode(m: 'flatten' | 'unflatten'): void {
    this.mode.set(m);
    if (this.hasParsed) this.generate();
  }

  loadExample(): void {
    const sample = this.mode() === 'flatten' ? SAMPLE_NESTED : SAMPLE_FLAT;
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = sample;
    this.process(sample);
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    this.mode.set(this.mode() === 'flatten' ? 'unflatten' : 'flatten');
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = out;
    this.process(out);
  }

  clear(): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = '';
    this.process('');
  }

  download(): void {
    downloadTextFile(`${this.mode()}ed.json`, this.output(), 'application/json;charset=utf-8');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private process(raw: string): void {
    this.rawInput.set(raw);
    if (!raw.trim()) {
      this.parseError.set('');
      this.canFixJson.set(false);
      this.output.set('');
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
      this.parseError.set(formatJsonError(parsed));
      this.canFixJson.set(tryFixRelaxedJson(raw) !== null);
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
    }
  }

  private generate(): void {
    try {
      const result = this.mode() === 'flatten'
        ? flattenJson(this.jsonContent, this.separator(), '', this.flattenArrays())
        : unflattenJson(this.jsonContent, this.separator());
      this.output.set(JSON.stringify(result, null, 2));
      this.parseError.set('');
    } catch (e: any) {
      this.parseError.set(e.message ?? 'Conversion error');
      this.output.set('');
    }
  }
}
