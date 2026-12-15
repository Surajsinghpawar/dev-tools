import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { parseMarkdownAst, renderMarkdownToSafeHtml, SAMPLE_MARKDOWN } from './markdown-preview.util';

@Component({
  selector: 'app-markdown-preview',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="markdown-preview" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="Markdown output view">
          <button type="button" role="radio" [attr.aria-checked]="view() === 'preview'" class="seg-btn" [class.active]="view() === 'preview'" (click)="view.set('preview')">Rendered Preview</button>
          <button type="button" role="radio" [attr.aria-checked]="view() === 'html'" class="seg-btn" [class.active]="view() === 'html'" (click)="view.set('html')">Sanitized HTML</button>
        </div>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="Markdown Source"
          mode="input"
          [text]="md()"
          [hasContent]="!!md()"
          [valid]="!!md().trim()"
          validLabel="Markdown"
          emptyHint="Write or paste Markdown"
          accept=".md,.markdown,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="md.set($event)"
          (fileLoad)="md.set($event.content)"
          (clearClick)="md.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" [value]="md()" (input)="md.set($any($event.target).value)" placeholder="Write Markdown here..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          [title]="view() === 'preview' ? 'Live Sanitized Preview' : 'Exported HTML'"
          mode="output"
          [text]="htmlOut()"
          [hasContent]="!!htmlOut()"
          [valid]="!!htmlOut()"
          validLabel="Rendered"
          emptyHint="Preview appears here"
          [showOutputActions]="!!htmlOut()"
          [outputPayload]="htmlOut()"
          downloadFilename="document.html"
          shareTool="markdown-preview"
          [shareState]="{ md: md(), view: view() }">
          @if (!htmlOut()) {
            <div class="dt-empty-state">
              <mat-icon>preview</mat-icon>
              <span>Write Markdown on the left to preview safely or copy HTML.</span>
            </div>
          } @else if (view() === 'html') {
            <pre>@for (part of htmlOut() | syntaxHighlight:'xml'; track $index) {<span [class]="'syntax-' + part.type">{{ part.text }}</span>}</pre>
          } @else {
            <div style="padding:14px 18px; display:flex; flex-direction:column; gap:10px; line-height:1.6; color:var(--dt-text); font-size:var(--dt-font-sm);">
              @for (b of blocks(); track $index) {
                @switch (b.kind) {
                  @case ('heading') {
                    <div [style.font-size.px]="b.level === 1 ? 22 : b.level === 2 ? 18 : 15" style="font-weight:700; margin-top:4px;">
                      @for (s of b.spans; track $index) { {{ s.text }} }
                    </div>
                  }
                  @case ('paragraph') {
                    <p style="margin:0;">
                      @for (s of b.spans; track $index) {
                        @switch (s.kind) {
                          @case ('bold') { <strong>{{ s.text }}</strong> }
                          @case ('italic') { <em>{{ s.text }}</em> }
                          @case ('code') { <code style="padding:1px 5px; border-radius:4px; background:var(--dt-surface-2); font-family:var(--dt-code-font);">{{ s.text }}</code> }
                          @case ('link') { <a class="md-preview-link" [href]="s.href" target="_blank" rel="noopener noreferrer" style="color:var(--dt-accent-text);">{{ s.text }}</a> }
                          @default { {{ s.text }} }
                        }
                      }
                    </p>
                  }
                  @case ('quote') {
                    <blockquote style="margin:0; padding:8px 12px; border-left:3px solid var(--dt-accent); background:var(--dt-surface-2); color:var(--dt-text-muted);">
                      @for (s of b.spans; track $index) { {{ s.text }} }
                    </blockquote>
                  }
                  @case ('hr') { <hr style="border:none; border-top:1px solid var(--dt-border); width:100%;" /> }
                  @case ('list') {
                    @if (b.ordered) {
                      <ol style="margin:0; padding-left:20px;">
                        @for (it of b.items; track $index) {
                          <li>@for (s of it; track $index) { @if (s.kind === 'bold') { <strong>{{ s.text }}</strong> } @else if (s.kind === 'link') { <a class="md-preview-link" [href]="s.href" target="_blank" rel="noopener noreferrer" style="color:var(--dt-accent-text);">{{ s.text }}</a> } @else { {{ s.text }} } }</li>
                        }
                      </ol>
                    } @else {
                      <ul style="margin:0; padding-left:20px;">
                        @for (it of b.items; track $index) {
                          <li>@for (s of it; track $index) { @if (s.kind === 'bold') { <strong>{{ s.text }}</strong> } @else if (s.kind === 'link') { <a class="md-preview-link" [href]="s.href" target="_blank" rel="noopener noreferrer" style="color:var(--dt-accent-text);">{{ s.text }}</a> } @else { {{ s.text }} } }</li>
                        }
                      </ul>
                    }
                  }
                  @case ('code') {
                    <pre style="margin:0; padding:10px 12px; border-radius:var(--dt-radius-sm); background:var(--dt-code-bg); color:var(--dt-code-fg); overflow:auto;"><code>{{ b.code }}</code></pre>
                  }
                  @case ('table') {
                    <table style="border-collapse:collapse; width:100%; font-size:var(--dt-font-xs);">
                      <thead>
                        <tr style="background:var(--dt-surface-2);">
                          @for (h of b.headers; track $index) { <th style="border:1px solid var(--dt-border); padding:6px 8px; text-align:left;">{{ h }}</th> }
                        </tr>
                      </thead>
                      <tbody>
                        @for (r of b.rows; track $index) {
                          <tr>@for (c of r; track $index) { <td style="border:1px solid var(--dt-border); padding:6px 8px;">{{ c }}</td> }</tr>
                        }
                      </tbody>
                    </table>
                  }
                }
              }
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
  styles: [`
    @media (max-width: 760px) {
      .md-preview-link { display: inline-flex; align-items: center; min-height: var(--dt-touch-min); }
    }
  `],
})
export class MarkdownPreviewTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly md = signal('');
  readonly view = signal<'preview' | 'html'>('preview');
  readonly blocks = computed(() => parseMarkdownAst(this.md()));
  readonly htmlOut = computed(() => renderMarkdownToSafeHtml(this.md()));

  ngOnInit(): void {
    const handed = this.handoff.consume('markdown-preview');
    if (handed !== null) {
      this.md.set(handed);
      return;
    }
    const shared = readShareState<{ md?: string; view?: 'preview' | 'html' }>();
    if (shared?.view === 'preview' || shared?.view === 'html') this.view.set(shared.view);
    if (typeof shared?.md === 'string') {
      this.md.set(shared.md);
      return;
    }
    if (shouldAutoLoadExample('markdown-preview')) this.loadSample();
  }

  loadSample(): void {
    this.md.set(SAMPLE_MARKDOWN);
  }
}
