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
  signal,
  ViewChild,
} from '@angular/core';
import type * as Monaco from 'monaco-editor';
import { normalizeMonacoLang } from './code-editor';
import { MonacoLoaderService } from './monaco-loader.service';

@Component({
  selector: 'app-monaco-diff-editor',
  standalone: true,
  template: `
    <div class="monaco-diff-wrap" [style.height]="height()" [class.ready]="monacoReady()">
      <div #diffMount class="monaco-diff-mount"></div>
      @if (!monacoReady()) {
        <div class="monaco-diff-fallback">
          <p>Monaco IDE Diff loads automatically in the browser (using built-in JSON/text language workers &amp; collapse unchanged lines).</p>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .monaco-diff-wrap {
        position: relative;
        width: 100%;
        min-height: 260px;
        border: 1px solid var(--dt-border, var(--app-border));
        border-radius: var(--dt-radius-sm, 8px);
        overflow: hidden;
        background: var(--dt-code-bg, var(--app-code-bg));
      }
      :host-context(.dt-editor-panel) .monaco-diff-wrap {
        border: 0;
        border-radius: 0;
      }
      .monaco-diff-wrap.ready .monaco-diff-mount {
        width: 100%;
        height: 100%;
      }
      .monaco-diff-wrap:not(.ready) .monaco-diff-mount {
        display: none;
      }
      .monaco-diff-fallback {
        padding: 18px;
        color: var(--dt-text-muted, var(--app-text-muted));
        font-size: var(--dt-text-sm, 12.5px);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonacoDiffEditorComponent implements AfterViewInit {
  private readonly loader = inject(MonacoLoaderService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('diffMount') diffMount?: ElementRef<HTMLElement>;

  readonly original = model<string>('');
  readonly modified = model<string>('');
  readonly language = input<string>('json');
  readonly renderSideBySide = input<boolean>(true);
  readonly hideUnchanged = input<boolean>(false);
  readonly readOnly = input<boolean>(false);
  readonly height = input<string>('480px');

  readonly monacoReady = signal(false);

  private monacoApi: typeof Monaco | null = null;
  private diffEditor: Monaco.editor.IStandaloneDiffEditor | null = null;
  private origModel: Monaco.editor.ITextModel | null = null;
  private modModel: Monaco.editor.ITextModel | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private suppressOrig = false;
  private suppressMod = false;
  private destroyed = false;

  constructor() {
    effect(() => {
      const next = this.original();
      if (this.origModel && this.origModel.getValue() !== next) {
        this.suppressOrig = true;
        this.origModel.setValue(next);
        this.suppressOrig = false;
      }
    });

    effect(() => {
      const next = this.modified();
      if (this.modModel && this.modModel.getValue() !== next) {
        this.suppressMod = true;
        this.modModel.setValue(next);
        this.suppressMod = false;
      }
    });

    effect(() => {
      const lang = normalizeMonacoLang(this.language());
      if (this.monacoApi && this.origModel && this.modModel) {
        this.monacoApi.editor.setModelLanguage(this.origModel, lang);
        this.monacoApi.editor.setModelLanguage(this.modModel, lang);
      }
    });

    effect(() => {
      const sbs = this.renderSideBySide();
      const ro = this.readOnly();
      const hideSame = this.hideUnchanged();
      this.diffEditor?.updateOptions({
        renderSideBySide: sbs,
        readOnly: ro,
        originalEditable: !ro,
        hideUnchangedRegions: { enabled: hideSame },
      });
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.resizeObserver?.disconnect();
      this.diffEditor?.dispose();
      this.origModel?.dispose();
      this.modModel?.dispose();
    });
  }

  async ngAfterViewInit(): Promise<void> {
    const api = await this.loader.load();
    if (!api || this.destroyed || !this.diffMount?.nativeElement) return;

    this.monacoApi = api;
    const lang = normalizeMonacoLang(this.language());
    this.origModel = api.editor.createModel(this.original(), lang);
    this.modModel = api.editor.createModel(this.modified(), lang);
    this.monacoReady.set(true);

    this.diffEditor = api.editor.createDiffEditor(this.diffMount.nativeElement, {
      theme: this.loader.getActiveThemeName(),
      automaticLayout: true,
      renderSideBySide: this.renderSideBySide(),
      readOnly: this.readOnly(),
      originalEditable: !this.readOnly(),
      hideUnchangedRegions: { enabled: this.hideUnchanged() },
      fontSize: 12.5,
      scrollBeyondLastLine: false,
      enableSplitViewResizing: true,
    });

    this.diffEditor.setModel({
      original: this.origModel,
      modified: this.modModel,
    });

    this.origModel.onDidChangeContent(() => {
      if (!this.suppressOrig && this.origModel) {
        this.original.set(this.origModel.getValue());
      }
    });
    this.modModel.onDidChangeContent(() => {
      if (!this.suppressMod && this.modModel) {
        this.modified.set(this.modModel.getValue());
      }
    });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.diffEditor?.layout());
      this.resizeObserver.observe(this.diffMount.nativeElement);
    }
  }
}
