import { AfterViewInit, Component, computed, DestroyRef, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { JsonTreeComponent } from '../shared/json-tree';
import { formatJsonError, parseJsonWithLocation, tryFixRelaxedJson } from '../shared/text-metrics.util';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { flattenJson, unflattenJson } from './json-flatten.util';
import { createFlattenWorkerClient, FLATTEN_WORKER_CHAR_THRESHOLD } from './json-flatten.worker';

export { flattenJson, unflattenJson };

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

@Component({
  selector: 'app-json-flatten',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, JsonTreeComponent, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './json-flatten.html',
  styleUrl: './json-flatten.scss'
})
export class JsonFlatten implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly workerClient = createFlattenWorkerClient();
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly busy = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => this.workerClient.destroy());
  }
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

  readonly copy = async (): Promise<void> => {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  };

  readonly shareStateObj = computed(() => ({
    mode: this.mode(),
    sep: this.separator(),
    flattenArrays: this.flattenArrays(),
    json: this.rawInput(),
  }));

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
    const formatted = JSON.stringify(this.jsonContent, null, 2);
    this.inputPre.nativeElement.innerText = formatted;
    this.process(formatted);
  }

  private process(raw: string): void {
    this.rawInput.set(raw);
    if (!raw.trim()) {
      this.busy.set(false);
      this.parseError.set('');
      this.canFixJson.set(false);
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
      return;
    }

    if (raw.length >= FLATTEN_WORKER_CHAR_THRESHOLD && typeof Worker !== 'undefined') {
      this.busy.set(true);
      void this.workerClient
        .run(this.mode(), raw, this.separator(), this.flattenArrays())
        .then(res => {
          if (res.cancelled) return;
          this.busy.set(false);
          if (res.ok) {
            this.hasParsed = true;
            this.parseError.set('');
            this.canFixJson.set(false);
            this.output.set(res.output);
          } else {
            this.parseError.set(res.error);
            this.canFixJson.set(res.canFixJson);
            this.output.set('');
            this.hasParsed = false;
          }
        });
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
    const raw = this.rawInput();
    if (raw.length >= FLATTEN_WORKER_CHAR_THRESHOLD && typeof Worker !== 'undefined') {
      this.process(raw);
      return;
    }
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
