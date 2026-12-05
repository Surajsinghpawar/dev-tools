import { AfterViewInit, Directive, ElementRef, HostListener, inject, input, OnChanges, OnDestroy, Renderer2 } from '@angular/core';
import { normalizeToolPath } from './favorites';
import { isDraftMemoryEnabled, notifyDraftSaved, ToolHandoffService } from './tool-handoff';
import { computeEditorMetrics, formatBytes } from '../json-converter/json-converter.util';

const WORKSPACE_DRAFT_PREFIX = 'dev-tools-edraft:';
const MAX_EDITORS_PER_TOOL = 3;
const MAX_DRAFT_LENGTH = 150_000;

/**
 * Adds universal file drag-and-drop, automatic draft persistence, and disables spellcheck/Grammarly across tool editors.
 */
@Directive({
  selector: '[appEditorAssist]',
  standalone: true,
})
export class EditorAssistDirective implements OnChanges, AfterViewInit, OnDestroy {
  readonly toolPath = input<string>('', { alias: 'appEditorAssist' });

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);
  private readonly handoff = inject(ToolHandoffService);
  private hoverTarget: HTMLElement | null = null;
  private restoreTimer: ReturnType<typeof setTimeout> | null = null;
  private observer?: MutationObserver;

  ngAfterViewInit(): void {
    this.enhanceEditors();
    if (typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver(() => this.enhanceEditors());
      this.observer.observe(this.el.nativeElement, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (this.restoreTimer) clearTimeout(this.restoreTimer);
  }

  private enhanceEditors(): void {
    this.disableSpellcheckAndGrammarly();
    this.syncAutoChromeAndMetrics();
  }

  private syncAutoChromeAndMetrics(): void {
    if (typeof window === 'undefined') return;
    const cards = this.el.nativeElement.querySelectorAll('.io-card, .json-card, .text-card');
    for (const card of Array.from(cards)) {
      if (!(card instanceof HTMLElement)) continue;
      const editor = card.querySelector(
        'pre:not(.token-preview):not(.faint-preview):not(.signature-pre), textarea:not(.token-input)'
      );

      // Attach a single visible bottom resize handle if none exists
      if (editor instanceof HTMLElement && !card.querySelector('.editor-resize-bar')) {
        const bar = this.renderer.createElement('div') as HTMLElement;
        this.renderer.addClass(bar, 'editor-resize-bar');
        this.renderer.setAttribute(bar, 'role', 'separator');
        this.renderer.setAttribute(bar, 'aria-orientation', 'horizontal');
        this.renderer.setAttribute(bar, 'title', 'Drag to resize editor height');
        const grip = this.renderer.createElement('span') as HTMLElement;
        this.renderer.appendChild(bar, grip);

        bar.addEventListener('mousedown', (ev: MouseEvent) => {
          ev.preventDefault();
          const targetEditor = card.querySelector(
            'pre:not(.token-preview):not(.faint-preview):not(.signature-pre), textarea:not(.token-input)'
          );
          if (!(targetEditor instanceof HTMLElement)) return;
          const startY = ev.clientY;
          const startH = targetEditor.getBoundingClientRect().height || 260;
          const onMove = (mEv: MouseEvent) => {
            const nextH = Math.max(140, Math.min(640, Math.round(startH + (mEv.clientY - startY))));
            targetEditor.style.height = `${nextH}px`;
            targetEditor.style.flex = 'none';
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        });

        const existingStatus = card.querySelector('.editor-statusbar');
        if (existingStatus && existingStatus.parentElement === card) {
          card.insertBefore(bar, existingStatus);
        } else {
          card.appendChild(bar);
        }
      }

      // Attach auto statusbar if component doesn't already provide one
      let statusEl = card.querySelector('.editor-statusbar');
      if (!statusEl) {
        statusEl = this.renderer.createElement('div') as HTMLElement;
        this.renderer.addClass(statusEl, 'editor-statusbar');
        this.renderer.addClass(statusEl, 'auto-statusbar');
        const metricsSpan = this.renderer.createElement('span') as HTMLElement;
        this.renderer.addClass(metricsSpan, 'status-metrics');
        this.renderer.appendChild(statusEl, metricsSpan);
        card.appendChild(statusEl);
      }

      if (statusEl.classList.contains('auto-statusbar')) {
        const text = editor instanceof HTMLTextAreaElement
          ? editor.value
          : editor instanceof HTMLElement
            ? (editor.innerText || editor.textContent || '')
            : '';
        const m = computeEditorMetrics(text);
        const label = `${m.lines} ${m.lines === 1 ? 'line' : 'lines'} · ${m.chars.toLocaleString()} chars · ${formatBytes(m.bytes)}`;
        const metricsSpan = statusEl.querySelector('.status-metrics');
        if (metricsSpan && metricsSpan.textContent !== label) {
          metricsSpan.textContent = label;
        }
        const hint = card.querySelector('.json-hint');
        if (hint instanceof HTMLElement) {
          hint.style.display = text.length > 0 ? 'none' : '';
        }
      }
    }
  }

  private disableSpellcheckAndGrammarly(): void {
    const nodes = this.el.nativeElement.querySelectorAll(
      'pre[contenteditable="true"], textarea, input[type="text"], input[type="search"]'
    );
    for (const node of Array.from(nodes)) {
      if (!(node instanceof HTMLElement)) continue;
      if (node.getAttribute('data-gramm') === 'false' && node.getAttribute('spellcheck') === 'false') {
        continue;
      }
      this.renderer.setAttribute(node, 'spellcheck', 'false');
      this.renderer.setAttribute(node, 'autocorrect', 'off');
      this.renderer.setAttribute(node, 'autocapitalize', 'off');
      this.renderer.setAttribute(node, 'data-gramm', 'false');
      this.renderer.setAttribute(node, 'data-gramm_editor', 'false');
      this.renderer.setAttribute(node, 'data-enable-grammarly', 'false');
    }
  }

  ngOnChanges(): void {
    const path = normalizeToolPath(this.toolPath());
    if (!path || typeof window === 'undefined') return;
    if (this.restoreTimer) clearTimeout(this.restoreTimer);
    this.restoreTimer = setTimeout(() => this.tryRestoreEditors(path), 60);
  }

  @HostListener('input', ['$event'])
  onAnyInput(event: Event): void {
    setTimeout(() => this.syncAutoChromeAndMetrics(), 10);
    const target = event.target as HTMLElement | null;
    if (!target || !this.isTrackableEditor(target)) return;
    if (!isDraftMemoryEnabled()) return;
    const path = normalizeToolPath(this.toolPath());
    if (!path) return;
    setTimeout(() => this.saveEditors(path), 30);
  }

  @HostListener('click', ['$event'])
  onAnyClick(event: Event): void {
    const btn = (event.target as HTMLElement | null)?.closest('button');
    if (!btn) return;
    const label = (btn.textContent ?? '').trim().toLowerCase();
    if (label.includes('example')) {
      setTimeout(() => {
        const nodes = this.el.nativeElement.querySelectorAll('pre, textarea');
        for (const n of Array.from(nodes)) {
          if (n instanceof HTMLElement) {
            n.scrollTop = 0;
            n.scrollLeft = 0;
          }
        }
        this.syncAutoChromeAndMetrics();
      }, 30);
    } else {
      setTimeout(() => this.syncAutoChromeAndMetrics(), 30);
    }
    if (label === 'clear' || label === 'reset' || label.endsWith(' clear')) {
      const path = normalizeToolPath(this.toolPath());
      if (path && typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(WORKSPACE_DRAFT_PREFIX + path);
        } catch {
          // Ignore storage errors.
        }
      }
    }
  }

  @HostListener('dragover', ['$event'])
  onDragOver(event: DragEvent): void {
    const files = event.dataTransfer?.types?.includes('Files');
    if (!files) return;
    const editor = this.resolveDropEditor(event.target as HTMLElement | null);
    if (!editor) return;
    event.preventDefault();
    if (this.hoverTarget && this.hoverTarget !== editor) {
      this.renderer.removeClass(this.hoverTarget, 'drop-target-hover');
    }
    this.hoverTarget = editor;
    this.renderer.addClass(editor, 'drop-target-hover');
  }

  @HostListener('dragleave', ['$event'])
  onDragLeave(event: DragEvent): void {
    const editor = this.resolveDropEditor(event.target as HTMLElement | null);
    if (editor && editor === this.hoverTarget) {
      const related = event.relatedTarget as Node | null;
      if (!related || !editor.contains(related)) {
        this.renderer.removeClass(editor, 'drop-target-hover');
        this.hoverTarget = null;
      }
    }
  }

  @HostListener('drop', ['$event'])
  onDrop(event: DragEvent): void {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    const editor = this.resolveDropEditor(event.target as HTMLElement | null);
    if (!editor) return;
    event.preventDefault();
    event.stopPropagation();
    if (this.hoverTarget) {
      this.renderer.removeClass(this.hoverTarget, 'drop-target-hover');
      this.hoverTarget = null;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      this.writeEditorValue(editor, text);
    };
    reader.readAsText(file);
  }

  private resolveDropEditor(node: HTMLElement | null): HTMLElement | null {
    if (!node) return null;
    if (this.isTrackableEditor(node)) return node;
    const card = node.closest('.io-card, .json-card, .text-card');
    if (!card) return null;
    return card.querySelector<HTMLElement>(
      'textarea:not(.token-input), pre[contenteditable="true"]'
    );
  }

  private isTrackableEditor(el: HTMLElement): boolean {
    if (el instanceof HTMLTextAreaElement && !el.classList.contains('token-input')) {
      return true;
    }
    return el instanceof HTMLPreElement && el.getAttribute('contenteditable') === 'true';
  }

  private getEditors(): HTMLElement[] {
    const nodes = this.el.nativeElement.querySelectorAll(
      'textarea:not(.token-input), pre[contenteditable="true"], textarea.token-input'
    );
    return Array.from(nodes).filter((n): n is HTMLElement => n instanceof HTMLElement).slice(0, MAX_EDITORS_PER_TOOL);
  }

  private readEditorValue(el: HTMLElement): string {
    return el instanceof HTMLTextAreaElement ? el.value : el.innerText;
  }

  private writeEditorValue(el: HTMLElement, text: string): void {
    if (el instanceof HTMLTextAreaElement) {
      el.value = text;
    } else {
      el.innerText = text;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  private saveEditors(path: string): void {
    const editors = this.getEditors();
    if (!editors.length) return;
    const values = editors.map(e => this.readEditorValue(e));
    const total = values.reduce((acc, v) => acc + v.length, 0);
    try {
      const key = WORKSPACE_DRAFT_PREFIX + path;
      if (total === 0) {
        window.localStorage.removeItem(key);
        return;
      }
      if (total <= MAX_DRAFT_LENGTH) {
        window.localStorage.setItem(key, JSON.stringify(values));
        notifyDraftSaved();
      }
    } catch {
      // Ignore storage errors.
    }
  }

  private tryRestoreEditors(path: string): void {
    if (!isDraftMemoryEnabled() || this.handoff.hasPendingOrRecent(path)) return;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(WORKSPACE_DRAFT_PREFIX + path);
    } catch {
      return;
    }
    if (!raw) return;
    try {
      const values = JSON.parse(raw);
      if (!Array.isArray(values)) return;
      const editors = this.getEditors();
      if (!editors.length) return;
      // Only restore into empty editors so defaults / component-loaded drafts are preserved
      const allEmpty = editors.every(e => !this.readEditorValue(e).trim());
      if (!allEmpty) return;

      editors.forEach((editor, idx) => {
        const val = values[idx];
        if (typeof val === 'string' && val.length > 0) {
          this.writeEditorValue(editor, val);
        }
      });
    } catch {
      // Ignore corrupt draft entry.
    }
  }
}
