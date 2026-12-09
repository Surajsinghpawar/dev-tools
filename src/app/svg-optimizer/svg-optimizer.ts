import { Component, computed, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { EditorPanelComponent } from '../shared/editor-panel';
import { OutputCopyVariant } from '../shared/output-actions';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { optimizeSvg, SAMPLE_SVG } from './svg-optimizer.util';

@Component({
  selector: 'app-svg-optimizer',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="svg-optimizer" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample SVG
        </button>
      </div>

      <ng-container toolOptions>
        <label class="dt-toggle"><input type="checkbox" [checked]="stripMetadata()" (change)="stripMetadata.set(!stripMetadata())" /><span class="dt-toggle-track"></span><span class="dt-toggle-label">Strip Metadata &amp; Title</span></label>
        <label class="dt-toggle"><input type="checkbox" [checked]="stripComments()" (change)="stripComments.set(!stripComments())" /><span class="dt-toggle-track"></span><span class="dt-toggle-label">Strip Comments</span></label>
        <label class="field-label">
          <span>Precision</span>
          <input type="number" min="0" max="5" class="text-input" style="width:64px;" [value]="precision()" (input)="precision.set(+$any($event.target).value || 0)" />
        </label>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="Raw SVG Input"
          mode="input"
          [text]="svgInput()"
          [hasContent]="!!svgInput()"
          [error]="res().error"
          [valid]="!!res().data && !res().error"
          validLabel="Valid SVG"
          accept=".svg,.xml,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="svgInput.set($event)"
          (fileLoad)="svgInput.set($event.content)"
          (clearClick)="svgInput.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="svgInput()" (input)="svgInput.set($any($event.target).value)" placeholder="Paste <svg> markup..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Optimized SVG Output"
          mode="output"
          [text]="optimized()"
          [hasContent]="!!optimized()"
          [valid]="!!optimized()"
          [validLabel]="res().data ? ('Saved ' + res().data!.savedPercent + '% (' + res().data!.beforeBytes + ' -> ' + res().data!.afterBytes + ' B)') : 'Optimized'"
          [showOutputActions]="!!optimized()"
          [outputPayload]="optimized()"
          [copyVariants]="copyVariants"
          downloadFilename="optimized.svg"
          shareTool="svg-optimizer"
          [shareState]="{ svgInput: svgInput() }">
          @if (res().data; as d) {
            <div style="padding:12px; border-bottom:1px solid var(--dt-border); background:var(--dt-surface-2); display:flex; align-items:center; gap:14px;">
              <img [src]="d.dataUri" alt="SVG live preview" style="width:64px; height:64px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); padding:4px; background:var(--dt-surface);" />
              <span style="font-size:var(--dt-font-xs); color:var(--dt-text-muted);">Before: <strong>{{ d.beforeBytes }} B</strong> · After: <strong>{{ d.afterBytes }} B</strong> · Saved: <strong>{{ d.savedPercent }}%</strong></span>
            </div>
            <pre>@for (part of optimized() | syntaxHighlight:'xml'; track $index) {<span [class]="'syntax-' + part.type">{{ part.text }}</span>}</pre>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>draw</mat-icon>
              <span>Paste raw SVG markup on the left to compact attributes, coordinates, and bytes.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class SvgOptimizerTool implements OnInit {
  readonly svgInput = signal('');
  readonly stripMetadata = signal(true);
  readonly stripComments = signal(true);
  readonly precision = signal(2);

  readonly res = computed(() => {
    const raw = this.svgInput().trim();
    if (!raw) return { data: null, error: '' };
    try {
      return {
        data: optimizeSvg(raw, {
          stripMetadata: this.stripMetadata(),
          stripComments: this.stripComments(),
          precision: this.precision(),
        }),
        error: '',
      };
    } catch (e: unknown) {
      return { data: null, error: e instanceof Error ? e.message : 'Invalid SVG input' };
    }
  });
  readonly optimized = computed(() => this.res().data?.optimized ?? '');
  readonly copyVariants: OutputCopyVariant[] = [
    { id: 'data-uri', label: 'Copy Data URI', icon: 'link', action: () => void copyToClipboard(this.res().data?.dataUri ?? '') },
  ];

  ngOnInit(): void {
    if (shouldAutoLoadExample('svg-optimizer')) this.loadSample();
  }

  loadSample(): void {
    this.svgInput.set(SAMPLE_SVG);
  }
}
