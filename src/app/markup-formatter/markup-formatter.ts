import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import {
  formatMarkupOrCss,
  MARKUP_SAMPLES,
  MarkupFormatLang,
  MarkupFormatMode,
} from './markup-formatter.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-markup-formatter',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="markup-formatter" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
        <button type="button" class="dt-btn-secondary" [disabled]="!output()" (click)="raw.set(output())" title="Use formatted output as next input">
          <mat-icon>swap_horiz</mat-icon>
          <span>Output → Input</span>
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="Language">
          <button type="button" role="radio" [attr.aria-checked]="lang() === 'xml'" class="seg-btn" [class.active]="lang() === 'xml'" (click)="setLang('xml')">XML</button>
          <button type="button" role="radio" [attr.aria-checked]="lang() === 'html'" class="seg-btn" [class.active]="lang() === 'html'" (click)="setLang('html')">HTML</button>
          <button type="button" role="radio" [attr.aria-checked]="lang() === 'css'" class="seg-btn" [class.active]="lang() === 'css'" (click)="setLang('css')">CSS</button>
        </div>

        <div class="seg-group" role="radiogroup" aria-label="Format mode">
          <button type="button" role="radio" [attr.aria-checked]="mode() === 'beautify'" class="seg-btn" [class.active]="mode() === 'beautify'" (click)="mode.set('beautify')">Beautify</button>
          <button type="button" role="radio" [attr.aria-checked]="mode() === 'minify'" class="seg-btn" [class.active]="mode() === 'minify'" (click)="mode.set('minify')">Minify</button>
        </div>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          [title]="lang().toUpperCase() + ' Input'"
          mode="input"
          [text]="raw()"
          [hasContent]="!!raw()"
          [valid]="!!raw().trim()"
          validLabel="Loaded"
          emptyHint="Paste XML, HTML, or CSS"
          accept=".xml,.html,.htm,.css,.svg,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="raw.set($event)"
          (fileLoad)="raw.set($event.content)"
          (clearClick)="raw.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="raw()" (input)="raw.set($any($event.target).value)" placeholder="Paste XML, HTML, or CSS..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          [title]="(mode() === 'beautify' ? 'Formatted ' : 'Minified ') + lang().toUpperCase()"
          mode="output"
          [text]="output()"
          [hasContent]="!!output()"
          [valid]="!!output()"
          [validLabel]="mode() === 'beautify' ? 'Formatted' : 'Minified'"
          emptyHint="Output appears here"
          [showOutputActions]="!!output()"
          [outputPayload]="output()"
          [downloadFilename]="'formatted.' + lang()"
          shareTool="markup-formatter"
          [shareState]="{ raw: raw(), lang: lang(), mode: mode() }">
          @if (output()) {
            @if (lang() === 'css') {
              <pre class="code-output">{{ output() }}</pre>
            } @else {
              <pre>@for (part of output() | syntaxHighlight:'xml'; track $index) {<span [class]="'syntax-' + part.type">{{ part.text }}</span>}</pre>
            }
          } @else {
            <div class="dt-empty-state">
              <mat-icon>html</mat-icon>
              <span>Paste XML, HTML, or CSS on the left to beautify or minify cleanly offline.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class MarkupFormatterTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly lang = signal<MarkupFormatLang>('xml');
  readonly mode = signal<MarkupFormatMode>('beautify');
  readonly raw = signal('');
  readonly output = computed(() => formatMarkupOrCss(this.raw(), this.lang(), this.mode()));

  ngOnInit(): void {
    const handed = this.handoff.consume('markup-formatter');
    if (handed !== null) {
      const t = handed.trim();
      if (/^<!doctype\s+html|<html\b|<body\b|<div\b/i.test(t)) this.lang.set('html');
      else if (t && !t.startsWith('<') && /\{[^}]*\}/.test(t)) this.lang.set('css');
      else this.lang.set('xml');
      this.raw.set(handed);
      return;
    }
    const shared = readShareState<{ raw?: string; lang?: MarkupFormatLang; mode?: MarkupFormatMode }>();
    if (shared?.lang) this.lang.set(shared.lang);
    if (shared?.mode) this.mode.set(shared.mode);
    if (typeof shared?.raw === 'string') {
      this.raw.set(shared.raw);
      return;
    }
    if (shouldAutoLoadExample('markup-formatter')) this.loadSample();
  }

  setLang(l: MarkupFormatLang): void {
    this.lang.set(l);
  }

  loadSample(): void {
    this.raw.set(MARKUP_SAMPLES[this.lang()]);
  }
}
