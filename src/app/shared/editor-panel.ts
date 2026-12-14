import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { pasteFromClipboard } from './clipboard';
import { OutputActionsComponent, OutputCopyVariant } from './output-actions';
import { computeEditorMetrics, formatBytes } from './text-metrics.util';
import { HandoffTarget } from './tool-handoff';

@Component({
  selector: 'app-editor-panel',
  standalone: true,
  imports: [MatCardModule, MatIconModule, OutputActionsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-card
      class="dt-editor-panel"
      [class.dragging]="isDragging()"
      (dragover)="onDragOver($event)"
      (dragleave)="onDragLeave($event)"
      (drop)="onDrop($event)">
      <div class="dt-panel-header">
        <span class="dt-panel-title">{{ title() }}</span>
        <ng-content select="[panelMeta]" />

        <div class="btn-group">
          <ng-content select="[panelActions]" />

          @if (mode() === 'input') {
            <input #filePicker type="file" [accept]="accept()" hidden (change)="onFileSelected($event)" />
            @if (showFix()) {
              <button type="button" class="copy-btn fix-btn" (click)="fixClick.emit()" [title]="fixTitle()">
                <mat-icon>build_circle</mat-icon>
                <span>{{ fixLabel() }}</span>
              </button>
            }
            @if (showFormat()) {
              <button
                type="button"
                class="copy-btn"
                [disabled]="!hasContentValue() || !canFormat()"
                (click)="onFormat()"
                title="Pretty-print input">
                <mat-icon>format_align_left</mat-icon>
                <span>Format</span>
              </button>
            }
            @if (showPaste()) {
              <button type="button" class="copy-btn" (click)="onPasteClick()" title="Paste from clipboard">
                <mat-icon>content_paste</mat-icon>
                <span>Paste</span>
              </button>
            }
            @if (showUpload()) {
              <button type="button" class="copy-btn" (click)="filePicker.click()" title="Load content from a local file">
                <mat-icon>upload_file</mat-icon>
                <span>Upload</span>
              </button>
            }
            @if (showExample()) {
              <button type="button" class="copy-btn" (click)="onExampleClick()" [title]="exampleTitle()">
                <mat-icon>auto_fix_high</mat-icon>
                <span>{{ exampleLabel() }}</span>
              </button>
            }
            @if (showClear()) {
              @if (!hasContentValue() && lastClearedText()) {
                <button type="button" class="copy-btn undo-clear-btn" (click)="onUndoClear()" title="Restore cleared text">
                  <mat-icon>undo</mat-icon>
                  <span>Undo Clear</span>
                </button>
              } @else {
                <button type="button" class="copy-btn" [disabled]="!hasContentValue()" (click)="onClearClick()" title="Clear input">
                  <mat-icon>clear</mat-icon>
                  <span>Clear</span>
                </button>
              }
            }
          } @else if (mode() === 'output' && showOutputActions()) {
            <app-output-actions
              [payload]="resolvedOutputPayload()"
              [copyLabel]="copyLabel()"
              [copyVariants]="copyVariants()"
              [downloadFilename]="downloadFilename()"
              [targets]="targets()"
              [shareTool]="shareTool()"
              [shareState]="shareState()"
              [showCopy]="showCopy()"
              [showDownload]="showDownload()"
              [showShare]="showShare()" />
          }
        </div>
      </div>

      <div
        #panelBody
        class="dt-panel-body"
        [style.height.px]="height() !== null ? height() : null">
        <ng-content />
      </div>

      @if (resizable()) {
        <div
          class="editor-resize-bar"
          role="separator"
          tabindex="0"
          aria-orientation="horizontal"
          aria-label="Resize editor panel"
          [attr.aria-valuemin]="minHeight()"
          [attr.aria-valuemax]="maxHeight()"
          [attr.aria-valuenow]="panelHeightValue() ?? height() ?? 260"
          title="Drag or use Up/Down arrows to resize panel"
          (mousedown)="startResize($event)"
          (keydown)="onResizeKeydown($event)">
          <span></span>
        </div>
      }

      @if (showStatusBar()) {
        <div class="editor-statusbar">
          <span class="status-metrics">{{ metricsLabel() }}</span>
          <ng-content select="[panelStatusExtra]" />
          @if (busy()) {
            <span class="status-badge info">
              <mat-icon>sync</mat-icon>
              <span>{{ busyLabel() }}</span>
            </span>
          } @else if (error()) {
            <span class="status-badge error" role="status">
              <mat-icon>error_outline</mat-icon>
              <span>{{ error() }}</span>
            </span>
          } @else if (warningLabel()) {
            @if (warningClickable()) {
              <button
                type="button"
                class="status-badge warn interactive"
                [title]="warningTitle()"
                (click)="$event.stopPropagation(); warningClick.emit($event)">
                <mat-icon>warning_amber</mat-icon>
                <span>{{ warningLabel() }}</span>
              </button>
            } @else {
              <span class="status-badge warn" [title]="warningTitle()">
                <mat-icon>warning_amber</mat-icon>
                <span>{{ warningLabel() }}</span>
              </span>
            }
          } @else if (valid() === true && hasContentValue()) {
            <span class="status-badge valid">
              <mat-icon>check_circle_outline</mat-icon>
              <span>{{ validLabel() }}</span>
            </span>
          } @else if (infoLabel()) {
            <span class="status-badge info">{{ infoLabel() }}</span>
          } @else if (!hasContentValue() && emptyHint()) {
            <span class="status-tip">
              {{ emptyHint() }}
              @if (mode() === 'input' && showExample() && !lastClearedText()) {
                <button type="button" class="dt-inline-try" (click)="onExampleClick()" title="Load an example to try immediately">
                  Try sample
                </button>
              }
            </span>
          }
        </div>
      }
    </mat-card>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }
    .dt-editor-panel {
      flex: 1 1 auto;
      min-width: 0;
      overflow: visible !important;
    }
    .dt-panel-title {
      min-width: 0;
      white-space: normal;
      overflow-wrap: break-word;
      flex: 1 1 auto;
    }
    .dt-panel-body {
      position: relative;
      display: flex;
      flex-direction: column;
      min-height: 120px;
      flex: 1 1 auto;
      overflow: hidden;
    }
    .dt-inline-try {
      margin-left: 8px;
      padding: 2px 10px;
      min-height: 24px;
      border-radius: 999px;
      border: 1px solid var(--dt-accent-border);
      background: var(--dt-accent-soft);
      color: var(--dt-accent-text);
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    @media (max-width: 760px) {
      .dt-inline-try { min-height: var(--dt-touch-min, 40px); padding: 0 12px; }
    }
    .undo-clear-btn {
      border-color: var(--dt-accent-border);
      background: var(--dt-accent-soft);
      color: var(--dt-accent-text);
    }
  `],
})
export class EditorPanelComponent {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  @ViewChild('panelBody') panelBody?: ElementRef<HTMLElement>;

  readonly title = input<string>('');
  readonly mode = input<'input' | 'output' | 'custom'>('input');
  readonly text = input<string>('');
  readonly hasContent = input<boolean | null>(null);
  readonly error = input<string>('');
  readonly valid = input<boolean | null>(null);
  readonly validLabel = input<string>('Valid');
  readonly warningLabel = input<string>('');
  readonly warningTitle = input<string>('');
  readonly warningClickable = input<boolean>(false);
  readonly infoLabel = input<string>('');
  readonly busy = input<boolean>(false);
  readonly busyLabel = input<string>('Processing in Web Worker…');
  readonly emptyHint = input<string>('Paste or drop a file to edit');
  readonly metricsOverride = input<string>('');
  readonly showStatusBar = input<boolean>(true);
  readonly resizable = input<boolean>(true);
  readonly accept = input<string>('.json,.txt,.log,.sql,.xml,.yaml,.yml,.csv,.md,.pem,.crt,.cer,.properties,.env,.cs,.ts,.java,.html');

  // Input action flags
  readonly showPaste = input<boolean>(true);
  readonly showUpload = input<boolean>(true);
  readonly showClear = input<boolean>(true);
  readonly showExample = input<boolean>(true);
  readonly exampleLabel = input<string>('Load Sample');
  readonly exampleTitle = input<string>('Load sample input');
  readonly showFormat = input<boolean>(false);
  readonly canFormat = input<boolean>(true);
  readonly showFix = input<boolean>(false);
  readonly fixLabel = input<string>('Fix JSON');
  readonly fixTitle = input<string>('Auto-repair comments, single quotes, and trailing commas');

  // Output action inputs
  readonly showOutputActions = input<boolean>(true);
  readonly outputPayload = input<string | null>(null);
  readonly copyLabel = input<string>('Copy');
  readonly copyVariants = input<OutputCopyVariant[]>([]);
  readonly downloadFilename = input<string>('');
  readonly shareTool = input<string>('');
  readonly shareState = input<unknown>(null);
  readonly targets = input<HandoffTarget[]>([]);
  readonly showCopy = input<boolean>(true);
  readonly showDownload = input<boolean>(true);
  readonly showShare = input<boolean>(true);

  // Height model for controlled or synced resizing
  readonly height = model<number | null>(null);
  readonly minHeight = input<number>(140);
  readonly maxHeight = input<number>(680);

  // Events
  readonly pasteText = output<string>();
  readonly fileLoad = output<{ filename: string; content: string }>();
  readonly clearClick = output<void>();
  readonly exampleClick = output<void>();
  readonly formatClick = output<void>();
  readonly fixClick = output<void>();
  readonly warningClick = output<Event>();

  readonly isDragging = signal(false);
  readonly panelHeightValue = signal<number | null>(null);
  readonly lastClearedText = signal('');
  private prevText = '';
  private clearUndoTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const next = this.text();
      const prev = this.prevText;
      this.prevText = next;
      if (this.mode() === 'output') {
        if (next && next !== prev) this.resetScroll();
      } else if (!prev && next) {
        this.resetScroll();
      }
    });
  }

  readonly hasContentValue = computed(() => {
    const override = this.hasContent();
    return override !== null ? override : this.text().length > 0;
  });

  readonly resolvedOutputPayload = computed(() => {
    const p = this.outputPayload();
    return p !== null ? p : this.text();
  });

  readonly metricsLabel = computed(() => {
    const custom = this.metricsOverride();
    if (custom) return custom;
    const m = computeEditorMetrics(this.text());
    return `${m.lines} ${m.lines === 1 ? 'line' : 'lines'} · ${m.chars.toLocaleString()} chars · ${formatBytes(m.bytes)}`;
  });

  onDragOver(event: DragEvent): void {
    if (this.mode() !== 'input' || !event.dataTransfer?.types?.includes('Files')) return;
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    if (this.mode() !== 'input') return;
    const current = event.currentTarget as HTMLElement;
    const related = event.relatedTarget as Node | null;
    if (related && current.contains(related)) return;
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    if (this.mode() !== 'input') return;
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    this.readFile(file);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.readFile(file);
    input.value = '';
  }

  private readFile(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      this.fileLoad.emit({ filename: file.name, content });
      this.resetScroll();
    };
    reader.readAsText(file);
  }

  async onPasteClick(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.pasteText.emit(text);
    this.resetScroll();
  }

  onExampleClick(): void {
    this.exampleClick.emit();
    this.resetScroll();
  }

  onFormat(): void {
    this.formatClick.emit();
    this.resetScroll();
  }

  onClearClick(): void {
    const prev = this.text();
    if (prev.trim()) {
      this.lastClearedText.set(prev);
      if (this.clearUndoTimer) clearTimeout(this.clearUndoTimer);
      this.clearUndoTimer = setTimeout(() => this.lastClearedText.set(''), 8000);
    }
    this.clearClick.emit();
  }

  onUndoClear(): void {
    const prev = this.lastClearedText();
    if (!prev) return;
    if (this.clearUndoTimer) {
      clearTimeout(this.clearUndoTimer);
      this.clearUndoTimer = null;
    }
    this.lastClearedText.set('');
    this.pasteText.emit(prev);
    this.resetScroll();
  }

  resetScroll(): void {
    if (typeof window === 'undefined') return;
    setTimeout(() => {
      const body = this.panelBody?.nativeElement;
      if (!body) return;
      const scrollers = body.querySelectorAll('pre, textarea');
      for (const el of Array.from(scrollers)) {
        if (el instanceof HTMLElement) {
          el.scrollTop = 0;
          el.scrollLeft = 0;
        }
      }
    }, 20);
  }

  startResize(event: MouseEvent): void {
    if (typeof window === 'undefined') return;
    event.preventDefault();
    const body = this.panelBody?.nativeElement;
    if (!body) return;

    const startY = event.clientY;
    const startH = body.getBoundingClientRect().height || 260;

    const onMove = (mEv: MouseEvent) => {
      const nextH = Math.max(this.minHeight(), Math.min(this.maxHeight(), Math.round(startH + (mEv.clientY - startY))));
      this.applyPanelHeight(body, nextH);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  onResizeKeydown(event: KeyboardEvent): void {
    if (typeof window === 'undefined') return;
    const body = this.panelBody?.nativeElement;
    if (!body) return;
    const step = event.shiftKey ? 40 : 12;
    let delta = 0;
    if (event.key === 'ArrowUp') delta = -step;
    else if (event.key === 'ArrowDown') delta = step;
    else if (event.key === 'Home') {
      event.preventDefault();
      this.applyPanelHeight(body, this.minHeight());
      return;
    } else if (event.key === 'End') {
      event.preventDefault();
      this.applyPanelHeight(body, this.maxHeight());
      return;
    } else {
      return;
    }
    event.preventDefault();
    const currentH = this.height() ?? (Math.round(body.getBoundingClientRect().height) || 260);
    const nextH = Math.max(this.minHeight(), Math.min(this.maxHeight(), currentH + delta));
    this.applyPanelHeight(body, nextH);
  }

  private applyPanelHeight(body: HTMLElement, nextH: number): void {
    this.panelHeightValue.set(nextH);
    if (this.height() !== null) {
      this.height.set(nextH);
      return;
    }
    // Sync sibling editor panels in a multi-column grid when uncontrolled
    const grid = this.hostEl.nativeElement.parentElement;
    const siblings = grid
      ? (Array.from(grid.children) as Element[])
          .map(child => child.querySelector('.dt-panel-body') as HTMLElement | null)
          .filter((b): b is HTMLElement => Boolean(b))
      : [body];
    for (const pane of siblings) {
      pane.style.height = `${nextH}px`;
      pane.style.minHeight = `${nextH}px`;
      pane.style.maxHeight = `${nextH}px`;
    }
  }
}
