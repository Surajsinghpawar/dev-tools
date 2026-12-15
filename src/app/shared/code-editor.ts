import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import type * as Monaco from 'monaco-editor';
import { CodeEditorMarker, MonacoLoaderService } from './monaco-loader.service';

@Component({
  selector: 'app-code-editor',
  standalone: true,
  template: `
    <div class="monaco-host-wrap" [style.height]="height()" [class.readonly]="readOnly()" [class.ready]="monacoReady()">
      <div #monacoMount class="monaco-mount" [attr.aria-label]="ariaLabel()"></div>
      @if (!monacoReady()) {
        @if (readOnly()) {
          <pre class="sd-code-out monaco-fallback-pre">{{ value() }}</pre>
        } @else {
          <textarea
            #fallbackTa
            class="monaco-fallback-ta"
            spellcheck="false"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            data-gramm="false"
            data-gramm_editor="false"
            data-enable-grammarly="false"
            [value]="value()"
            [placeholder]="placeholder()"
            [attr.aria-label]="ariaLabel()"
            (input)="onFallbackInput($event)"
            (keydown)="onFallbackKeydown($event)"></textarea>
        }
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .monaco-host-wrap {
        position: relative;
        width: 100%;
        min-height: 120px;
        border: 1px solid var(--dt-border);
        border-radius: var(--dt-radius-sm, 8px);
        overflow: hidden;
        background: var(--dt-code-bg);
      }
      :host-context(.dt-editor-panel) .monaco-host-wrap {
        border: 0;
        border-radius: 0;
      }
      .monaco-host-wrap.ready .monaco-mount {
        width: 100%;
        height: 100%;
      }
      .monaco-host-wrap:not(.ready) .monaco-mount {
        display: none;
      }
      .monaco-fallback-ta,
      .monaco-fallback-pre {
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 10px 12px;
        border: 0;
        outline: none;
        box-sizing: border-box;
        background: var(--dt-code-bg);
        color: var(--dt-code-fg);
        font-family: var(--dt-code-font);
        font-size: var(--dt-font-sm);
        line-height: 1.55;
        resize: none;
        overflow: auto;
        white-space: pre-wrap;
        overflow-wrap: break-word;
        word-break: normal;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodeEditorComponent implements AfterViewInit {
  private readonly loader = inject(MonacoLoaderService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('monacoMount') monacoMount?: ElementRef<HTMLElement>;
  @ViewChild('fallbackTa') fallbackTa?: ElementRef<HTMLTextAreaElement>;

  readonly value = model<string>('');
  readonly language = input<string>('sql');
  readonly readOnly = input<boolean>(false);
  readonly placeholder = input<string>('');
  readonly height = input<string>('240px');
  readonly minimap = input<boolean>(false);
  readonly wordWrap = input<'on' | 'off'>('on');
  readonly lineNumbers = input<'on' | 'off'>('on');
  readonly markers = input<CodeEditorMarker[]>([]);
  readonly ariaLabel = input<string>('Code editor');
  readonly submitShortcut = output<void>();

  readonly monacoReady = signal(false);

  private monacoApi: typeof Monaco | null = null;
  private editorInstance: Monaco.editor.IStandaloneCodeEditor | null = null;
  private editorModel: Monaco.editor.ITextModel | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private suppressEmit = false;
  private destroyed = false;

  constructor() {
    effect(() => {
      const nextVal = this.value();
      const ed = this.editorInstance;
      const model = this.editorModel;
      if (ed && model && model.getValue() !== nextVal) {
        this.suppressEmit = true;
        model.setValue(nextVal);
        this.suppressEmit = false;
      }
    });

    effect(() => {
      const lang = this.language();
      if (this.monacoApi && this.editorModel) {
        this.monacoApi.editor.setModelLanguage(this.editorModel, normalizeMonacoLang(lang));
      }
    });

    effect(() => {
      const ro = this.readOnly();
      const wrap = this.wordWrap();
      const ln = this.lineNumbers();
      const mm = this.minimap();
      this.editorInstance?.updateOptions({
        readOnly: ro,
        wordWrap: wrap,
        lineNumbers: ln,
        minimap: { enabled: mm },
      });
    });

    effect(() => {
      const list = this.markers();
      const api = this.monacoApi;
      const model = this.editorModel;
      if (!api || !model) return;
      api.editor.setModelMarkers(
        model,
        'dev-tools-diagnostics',
        list.map(m => ({
          startLineNumber: Math.max(1, m.line),
          startColumn: Math.max(1, m.column ?? 1),
          endLineNumber: Math.max(1, m.endLine ?? m.line),
          endColumn: Math.max(1, m.endColumn ?? model.getLineMaxColumn(Math.min(model.getLineCount(), Math.max(1, m.line)))),
          message: m.message,
          severity:
            m.severity === 'error'
              ? api.MarkerSeverity.Error
              : m.severity === 'warning'
                ? api.MarkerSeverity.Warning
                : api.MarkerSeverity.Info,
        }))
      );
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.resizeObserver?.disconnect();
      this.editorInstance?.dispose();
      this.editorModel?.dispose();
    });
  }

  async ngAfterViewInit(): Promise<void> {
    const api = await this.loader.load();
    if (!api || this.destroyed || !this.monacoMount?.nativeElement) {
      return;
    }

    this.monacoApi = api;
    const lang = normalizeMonacoLang(this.language());
    this.editorModel = api.editor.createModel(this.value(), lang);
    this.monacoReady.set(true);

    this.editorInstance = api.editor.create(this.monacoMount.nativeElement, {
      model: this.editorModel,
      theme: this.loader.getActiveThemeName(),
      readOnly: this.readOnly(),
      automaticLayout: true,
      minimap: { enabled: this.minimap() },
      wordWrap: this.wordWrap(),
      lineNumbers: this.lineNumbers(),
      fontSize: 12.5,
      tabSize: 2,
      scrollBeyondLastLine: false,
      folding: true,
      quickSuggestions: !this.readOnly(),
      suggestOnTriggerCharacters: !this.readOnly(),
      renderValidationDecorations: 'on',
      padding: { top: 8, bottom: 8 },
    });

    this.editorInstance.onDidChangeModelContent(() => {
      if (this.suppressEmit || !this.editorModel) return;
      this.value.set(this.editorModel.getValue());
    });

    this.editorInstance.addCommand(api.KeyMod.CtrlCmd | api.KeyCode.Enter, () => {
      this.submitShortcut.emit();
    });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.editorInstance?.layout();
      });
      this.resizeObserver.observe(this.monacoMount.nativeElement);
    }
  }

  onFallbackInput(event: Event): void {
    this.value.set((event.target as HTMLTextAreaElement).value);
  }

  onFallbackKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      this.submitShortcut.emit();
    }
  }

  insertText(snippet: string): void {
    if (!snippet) return;
    if (this.editorInstance && this.monacoApi) {
      const sel = this.editorInstance.getSelection();
      if (sel) {
        this.editorInstance.executeEdits('insert-snippet', [{ range: sel, text: snippet, forceMoveMarkers: true }]);
        this.editorInstance.focus();
        return;
      }
    }
    const ta = this.fallbackTa?.nativeElement;
    if (ta) {
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? start;
      const next = ta.value.slice(0, start) + snippet + ta.value.slice(end);
      this.value.set(next);
      setTimeout(() => {
        ta.focus();
        const pos = start + snippet.length;
        ta.setSelectionRange(pos, pos);
      }, 0);
      return;
    }
    this.value.set((this.value() ? this.value() + ' ' : '') + snippet);
  }
}

export function normalizeMonacoLang(raw: string): string {
  switch ((raw || 'plaintext').toLowerCase()) {
    case 'tsql':
    case 'sqlite':
    case 'sql':
      return 'sql';
    case 'postgres':
    case 'postgresql':
    case 'pgsql':
      return 'pgsql';
    case 'mysql':
      return 'mysql';
    case 'efcore':
    case 'csharp':
    case 'cs':
      return 'csharp';
    case 'prisma':
    case 'typescript':
    case 'ts':
      return 'typescript';
    case 'mermaid':
    case 'dbml':
      return 'markdown';
    default:
      return raw.toLowerCase();
  }
}
