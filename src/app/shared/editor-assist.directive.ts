import { AfterViewInit, Directive, ElementRef, HostListener, inject, input, OnChanges, OnDestroy, Renderer2 } from '@angular/core';
import { pasteFromClipboard } from './clipboard';
import { normalizeToolPath } from './favorites';
import { isDraftMemoryEnabled, notifyDraftSaved, ToolHandoffService } from './tool-handoff';
import { computeEditorMetrics, formatBytes } from '../json-converter/json-converter.util';

const WORKSPACE_DRAFT_PREFIX = 'dev-tools-edraft:';
const MAX_EDITORS_PER_TOOL = 3;
const MAX_DRAFT_LENGTH = 150_000;
const RESIZABLE_PANE_SELECTOR =
  'pre:not(.token-preview):not(.faint-preview):not(.signature-pre):not(.conn-pre):not(.summary-pre):not(.css-pre):not(.cs-pre), ' +
  'textarea:not(.token-input), .empty-state, .empty-preview-wrap, app-json-tree, .match-list, .paths-list';

function tryFormatStructuredText(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Adds universal file drag-and-drop, draft persistence, resize synchronization,
 * status bars, input header actions, and spellcheck/Grammarly suppression across tool editors.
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

  ngOnChanges(): void {
    const path = normalizeToolPath(this.toolPath());
    if (!path || typeof window === 'undefined') return;
    if (this.restoreTimer) clearTimeout(this.restoreTimer);
    this.restoreTimer = setTimeout(() => {
      this.tryRestoreEditors(path);
      this.enhanceEditors();
    }, 60);
  }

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

  private isMultiColumnGrid(row: HTMLElement | null): boolean {
    if (!row || typeof window === 'undefined') return false;
    const style = window.getComputedStyle(row);
    if (!style.display.includes('grid')) return false;
    const tracks = style.gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
    return tracks.length >= 2;
  }

  private applyHeightToCards(cards: HTMLElement[], heightPx: number): void {
    const h = `${heightPx}px`;
    for (const card of cards) {
      const panes = card.querySelectorAll(RESIZABLE_PANE_SELECTOR);
      for (const pane of Array.from(panes)) {
        if (!(pane instanceof HTMLElement)) continue;
        pane.style.height = h;
        pane.style.minHeight = h;
        pane.style.maxHeight = h;
      }
    }
  }

  private syncAutoChromeAndMetrics(): void {
    if (typeof window === 'undefined') return;
    const cards = this.el.nativeElement.querySelectorAll('.io-card, .json-card, .text-card');
    for (const card of Array.from(cards)) {
      if (!(card instanceof HTMLElement)) continue;
      const pane = card.querySelector(RESIZABLE_PANE_SELECTOR);
      if (!(pane instanceof HTMLElement)) continue;

      const editableInput = card.querySelector(
        'pre[contenteditable="true"], textarea:not([readonly]):not(.token-input)'
      );

      // 1. Add uniform [Format] [Paste] [Upload] [Clear] in input headers that lack a native .btn-group
      const header = card.querySelector('.card-title, .json-title');
      if (editableInput instanceof HTMLElement && header instanceof HTMLElement) {
        const hasNativeGroup = Boolean(header.querySelector('.btn-group:not(.auto-input-actions)'));
        const isCustomToolbarTool = Boolean(card.closest('app-json-converter, app-sql-formatter, app-diff-viewer'));
        const autoGroup = header.querySelector('.auto-input-actions');
        if (hasNativeGroup || isCustomToolbarTool) {
          if (autoGroup) autoGroup.remove();
        } else if (!autoGroup) {
          this.attachAutoInputHeaderButtons(header, card);
        }
      }

      // 2. Apply previously resized height cleanly when panes swap (e.g. empty-state -> pre)
      const parentRow = card.parentElement;
      const isRowMulti = this.isMultiColumnGrid(parentRow);
      const savedHeight = isRowMulti
        ? parentRow?.dataset['resizedHeight']
        : card.dataset['resizedHeight'];
      if (savedHeight) {
        const px = Number(savedHeight);
        if (Number.isFinite(px) && px >= 120) {
          this.applyHeightToCards([card], px);
        }
      }

      // 3. Ensure every editor card has a synchronized visible bottom resize bar
      if (!card.querySelector('.editor-resize-bar')) {
        const bar = this.renderer.createElement('div') as HTMLElement;
        this.renderer.addClass(bar, 'editor-resize-bar');
        this.renderer.setAttribute(bar, 'role', 'separator');
        this.renderer.setAttribute(bar, 'aria-orientation', 'horizontal');
        this.renderer.setAttribute(bar, 'title', 'Drag up or down to resize');
        const grip = this.renderer.createElement('span') as HTMLElement;
        this.renderer.appendChild(bar, grip);

        bar.addEventListener('mousedown', (ev: MouseEvent) => {
          ev.preventDefault();
          const rowEl = card.parentElement;
          const siblingCards = rowEl && this.isMultiColumnGrid(rowEl)
            ? Array.from(rowEl.children).filter((c): c is HTMLElement =>
                c instanceof HTMLElement && c.matches('.io-card, .json-card, .text-card')
              )
            : [card];

          const activePane = card.querySelector(RESIZABLE_PANE_SELECTOR);
          if (!(activePane instanceof HTMLElement)) return;
          const startY = ev.clientY;
          const startH = activePane.getBoundingClientRect().height || 260;

          const onMove = (mEv: MouseEvent) => {
            const nextH = Math.max(140, Math.min(640, Math.round(startH + (mEv.clientY - startY))));
            if (siblingCards.length > 1 && rowEl) {
              rowEl.dataset['resizedHeight'] = String(nextH);
            } else {
              card.dataset['resizedHeight'] = String(nextH);
            }
            this.applyHeightToCards(siblingCards, nextH);
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        });

        const existingError = card.querySelector('.error-bar, .paste-error');
        const existingStatus = card.querySelector('.editor-statusbar');
        const anchor = existingError ?? existingStatus;
        if (anchor && anchor.parentElement === card) {
          card.insertBefore(bar, anchor);
        } else {
          card.appendChild(bar);
        }
      }

      // 4. Attach & update live metrics statusbar when component doesn't manage its own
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

      const contentText = pane instanceof HTMLTextAreaElement
        ? pane.value
        : pane instanceof HTMLPreElement
          ? (pane.innerText || pane.textContent || '')
          : '';

      if (statusEl.classList.contains('auto-statusbar')) {
        const m = computeEditorMetrics(contentText);
        const label = `${m.lines} ${m.lines === 1 ? 'line' : 'lines'} · ${m.chars.toLocaleString()} chars · ${formatBytes(m.bytes)}`;
        const metricsSpan = statusEl.querySelector('.status-metrics');
        if (metricsSpan && metricsSpan.textContent !== label) {
          metricsSpan.textContent = label;
        }
      }

      // Sync auto-header button disabled states & hide header hint once content exists
      const inputText = editableInput instanceof HTMLTextAreaElement
        ? editableInput.value
        : editableInput instanceof HTMLElement
          ? (editableInput.innerText || editableInput.textContent || '')
          : '';
      this.updateAutoHeaderButtonsState(card, inputText);
      const hint = card.querySelector('.json-hint');
      if (hint instanceof HTMLElement) {
        hint.style.display = inputText.length > 0 ? 'none' : '';
      }
    }
  }

  private attachAutoInputHeaderButtons(header: HTMLElement, card: HTMLElement): void {
    const group = this.renderer.createElement('div') as HTMLElement;
    this.renderer.addClass(group, 'btn-group');
    this.renderer.addClass(group, 'auto-input-actions');

    const fileInput = this.renderer.createElement('input') as HTMLInputElement;
    fileInput.type = 'file';
    fileInput.accept = '.json,.txt,.log,.sql,.xml,.yaml,.yml,.csv,.md';
    fileInput.hidden = true;
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const editor = this.resolveCardInput(card);
        if (!editor) return;
        const text = typeof reader.result === 'string' ? reader.result : '';
        this.writeEditorValue(editor, text);
        editor.scrollTop = 0;
        editor.scrollLeft = 0;
      };
      reader.readAsText(file);
      fileInput.value = '';
    });

    const mkBtn = (role: string, icon: string, label: string, title: string): HTMLButtonElement => {
      const btn = this.renderer.createElement('button') as HTMLButtonElement;
      btn.type = 'button';
      this.renderer.addClass(btn, 'auto-header-btn');
      this.renderer.setAttribute(btn, 'data-auto-role', role);
      this.renderer.setAttribute(btn, 'title', title);
      const ico = this.renderer.createElement('span') as HTMLElement;
      this.renderer.addClass(ico, 'auto-ico');
      this.renderer.setAttribute(ico, 'aria-hidden', 'true');
      ico.textContent = icon;
      const txt = this.renderer.createText(` ${label}`);
      this.renderer.appendChild(btn, ico);
      this.renderer.appendChild(btn, txt);
      return btn;
    };

    const formatBtn = mkBtn('format', 'format_align_left', 'Format', 'Pretty-print JSON input');
    formatBtn.style.display = 'none';
    formatBtn.addEventListener('click', () => {
      const editor = this.resolveCardInput(card);
      if (!editor) return;
      const formatted = tryFormatStructuredText(this.readEditorValue(editor));
      if (formatted !== null) {
        this.writeEditorValue(editor, formatted);
        editor.scrollTop = 0;
        editor.scrollLeft = 0;
      }
    });

    const pasteBtn = mkBtn('paste', 'content_paste', 'Paste', 'Paste from clipboard');
    pasteBtn.addEventListener('click', async () => {
      const text = await pasteFromClipboard();
      if (text === null) return;
      const editor = this.resolveCardInput(card);
      if (!editor) return;
      this.writeEditorValue(editor, text);
      editor.scrollTop = 0;
      editor.scrollLeft = 0;
    });

    const uploadBtn = mkBtn('upload', 'upload_file', 'Upload', 'Load text or JSON from file');
    uploadBtn.addEventListener('click', () => fileInput.click());

    const clearBtn = mkBtn('clear', 'clear', 'Clear', 'Clear input');
    clearBtn.addEventListener('click', () => {
      const editor = this.resolveCardInput(card);
      if (editor) this.writeEditorValue(editor, '');
    });

    this.renderer.appendChild(group, fileInput);
    this.renderer.appendChild(group, formatBtn);
    this.renderer.appendChild(group, pasteBtn);
    this.renderer.appendChild(group, uploadBtn);
    this.renderer.appendChild(group, clearBtn);
    this.renderer.appendChild(header, group);
  }

  private updateAutoHeaderButtonsState(card: HTMLElement, text: string): void {
    const group = card.querySelector('.auto-input-actions');
    if (!(group instanceof HTMLElement)) return;
    const formatBtn = group.querySelector<HTMLButtonElement>('[data-auto-role="format"]');
    const clearBtn = group.querySelector<HTMLButtonElement>('[data-auto-role="clear"]');
    if (clearBtn) {
      clearBtn.disabled = !text;
    }
    if (formatBtn) {
      const trimmed = text.trim();
      const looksJson = trimmed.startsWith('{') || trimmed.startsWith('[');
      formatBtn.style.display = looksJson ? 'inline-flex' : 'none';
      formatBtn.disabled = looksJson ? tryFormatStructuredText(text) === null : true;
    }
  }

  private resolveCardInput(card: HTMLElement): HTMLElement | null {
    const found = card.querySelector('pre[contenteditable="true"], textarea:not([readonly]):not(.token-input)');
    return found instanceof HTMLElement ? found : null;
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
      editor.scrollTop = 0;
      editor.scrollLeft = 0;
    };
    reader.readAsText(file);
  }

  private resolveDropEditor(node: HTMLElement | null): HTMLElement | null {
    if (!node) return null;
    if (this.isTrackableEditor(node)) return node;
    const card = node.closest('.io-card, .json-card, .text-card');
    if (!card) return null;
    return card.querySelector(
      'textarea:not(.token-input):not([readonly]), pre[contenteditable="true"]'
    ) as HTMLElement | null;
  }

  private isTrackableEditor(el: HTMLElement): boolean {
    if (el instanceof HTMLTextAreaElement && !el.classList.contains('token-input') && !el.readOnly) {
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
    setTimeout(() => this.syncAutoChromeAndMetrics(), 15);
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
