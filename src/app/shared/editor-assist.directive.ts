import { AfterViewInit, Directive, ElementRef, HostListener, inject, input, OnChanges, OnDestroy, Renderer2 } from '@angular/core';
import { AppPreferencesService } from './app-preferences';
import { getSafeStorage, pasteFromClipboard } from './clipboard';
import { normalizeToolPath } from './favorites';
import type { SmartHoverInfo } from './smart-hover.util';

type SmartHoverModule = typeof import('./smart-hover.util');
let smartHoverModuleCache: SmartHoverModule | null = null;
let smartHoverModulePromise: Promise<void> | null = null;
import { isDraftMemoryEnabled, notifyDraftSaved, ToolHandoffService } from './tool-handoff';
import { computeEditorMetrics, formatBytes } from './text-metrics.util';

const WORKSPACE_DRAFT_PREFIX = 'dev-tools-edraft:';
const MAX_EDITORS_PER_TOOL = 3;
const MAX_DRAFT_LENGTH = 150_000;
const RESIZABLE_PANE_SELECTOR =
  'pre:not(.token-preview):not(.faint-preview):not(.signature-pre):not(.conn-pre):not(.summary-pre):not(.css-pre):not(.cs-pre), ' +
  'textarea:not(.token-input):not(.secret-input), .empty-state, .empty-preview-wrap, app-json-tree, .match-list, .paths-list';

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
  private readonly prefs = inject(AppPreferencesService, { optional: true });
  private hoverTarget: HTMLElement | null = null;
  private restoreTimer: ReturnType<typeof setTimeout> | null = null;
  private inputEnhanceTimer: ReturnType<typeof setTimeout> | null = null;
  private inputSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private clickMetricsTimer: ReturnType<typeof setTimeout> | null = null;
  private enhanceRafId: number | null = null;
  private hoverRafId: number | null = null;
  private lastHoverEvent: { x: number; y: number; target: HTMLElement } | null = null;
  private hoverTooltipEl: HTMLElement | null = null;
  private charWidthCache = new Map<string, number>();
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
      this.observer = new MutationObserver(() => this.scheduleEnhance());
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
    if (this.inputEnhanceTimer) clearTimeout(this.inputEnhanceTimer);
    if (this.inputSaveTimer) clearTimeout(this.inputSaveTimer);
    if (this.clickMetricsTimer) clearTimeout(this.clickMetricsTimer);
    if (this.enhanceRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.enhanceRafId);
      this.enhanceRafId = null;
    }
    if (this.hoverRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.hoverRafId);
      this.hoverRafId = null;
    }
    this.hoverTooltipEl?.remove();
    this.hoverTooltipEl = null;
  }

  private scheduleEnhance(): void {
    if (typeof requestAnimationFrame !== 'function') {
      this.enhanceEditors();
      return;
    }
    if (this.enhanceRafId !== null) return;
    this.enhanceRafId = requestAnimationFrame(() => {
      this.enhanceRafId = null;
      this.enhanceEditors();
    });
  }

  @HostListener('mousemove', ['$event'])
  onSmartHoverMove(event: MouseEvent): void {
    if (typeof window === 'undefined' || !(event.target instanceof HTMLElement)) {
      this.hideSmartTooltip();
      return;
    }
    this.lastHoverEvent = { x: event.clientX, y: event.clientY, target: event.target };
    if (typeof requestAnimationFrame !== 'function') {
      this.processSmartHover();
      return;
    }
    if (this.hoverRafId !== null) return;
    this.hoverRafId = requestAnimationFrame(() => {
      this.hoverRafId = null;
      this.processSmartHover();
    });
  }

  @HostListener('mouseleave')
  onSmartHoverLeave(): void {
    this.hideSmartTooltip();
  }

  @HostListener('scroll')
  @HostListener('keydown')
  onSmartHoverDismiss(): void {
    this.hideSmartTooltip();
  }

  private enhanceEditors(): void {
    this.disableSpellcheckAndGrammarly();
    this.syncAutoChromeAndMetrics();
    this.ensureAccessibleRegions();
  }

  private ensureAccessibleRegions(): void {
    const root = this.el.nativeElement;
    // Label unlabeled editor textareas/inputs inside panel cards from panel title or placeholder
    const inputs = root.querySelectorAll(
      '.dt-editor-panel textarea, .dt-editor-panel input:not([type="file"]):not([type="hidden"]), .io-card textarea, .json-card textarea, .text-card textarea'
    );
    for (const node of Array.from(inputs)) {
      if (!(node instanceof HTMLElement)) continue;
      const hasLabel = Boolean(
        node.getAttribute('aria-label') ||
          node.getAttribute('aria-labelledby') ||
          node.closest('label') ||
          (node.id && root.querySelector(`label[for="${node.id}"]`))
      );
      if (hasLabel) continue;
      const card = node.closest('.dt-editor-panel, .io-card, .json-card, .text-card');
      const titleText = card?.querySelector('.dt-panel-title, .card-title, .json-title')?.textContent?.trim();
      const ph = node.getAttribute('placeholder')?.trim();
      const label = titleText || ph || 'Code editor input';
      this.renderer.setAttribute(node, 'aria-label', label);
    }

    // Make scrollable read-only <pre>, table cards, and list output containers keyboard-focusable (WCAG scrollable-region-focusable)
    const scrollables = root.querySelectorAll(
      'pre:not([contenteditable="true"]):not([aria-hidden="true"]):not(.token-preview):not(.faint-preview), .dt-panel-body > .match-list, .io-card > .diff-view, .json-card > .paths-list, div.card[style*="overflow"]'
    );
    for (const el of Array.from(scrollables)) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.closest('.monaco-editor')) continue;
      if (!el.hasAttribute('tabindex')) {
        this.renderer.setAttribute(el, 'tabindex', '0');
      }
      if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) {
        const card = el.closest('.dt-editor-panel, .io-card, .json-card, .text-card, .out-card');
        const titleText = card?.querySelector('.dt-panel-title, .card-title, .json-title')?.textContent?.trim();
        this.renderer.setAttribute(el, 'role', 'region');
        this.renderer.setAttribute(el, 'aria-label', titleText ? `${titleText} output` : 'Scrollable output');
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
      if (card.classList.contains('dt-editor-panel') || card.closest('app-editor-panel')) continue;
      const pane = card.querySelector(RESIZABLE_PANE_SELECTOR);
      if (!(pane instanceof HTMLElement)) continue;

      const editableInput = card.querySelector(
        'pre[contenteditable="true"], textarea:not([readonly]):not(.token-input):not(.secret-input)'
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
      if (!card.querySelector('.editor-resize-bar') && !card.closest('app-jwt-decoder')) {
        const bar = this.renderer.createElement('div') as HTMLElement;
        this.renderer.addClass(bar, 'editor-resize-bar');
        this.renderer.setAttribute(bar, 'role', 'separator');
        this.renderer.setAttribute(bar, 'tabindex', '0');
        this.renderer.setAttribute(bar, 'aria-orientation', 'horizontal');
        this.renderer.setAttribute(bar, 'aria-label', 'Resize editor panel');
        this.renderer.setAttribute(bar, 'aria-valuemin', '140');
        this.renderer.setAttribute(bar, 'aria-valuemax', '640');
        this.renderer.setAttribute(bar, 'aria-valuenow', '260');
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
            bar.setAttribute('aria-valuenow', String(nextH));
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
      this.renderer.addClass(btn, 'copy-btn');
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
    if (this.inputEnhanceTimer) clearTimeout(this.inputEnhanceTimer);
    this.inputEnhanceTimer = setTimeout(() => this.syncAutoChromeAndMetrics(), 15);
    const target = event.target as HTMLElement | null;
    if (!target || !this.isTrackableEditor(target)) return;
    if (!isDraftMemoryEnabled()) return;
    const path = normalizeToolPath(this.toolPath());
    if (!path) return;
    if (this.inputSaveTimer) clearTimeout(this.inputSaveTimer);
    this.inputSaveTimer = setTimeout(() => this.saveEditors(path), 80);
  }

  @HostListener('click', ['$event'])
  onAnyClick(event: Event): void {
    const btn = (event.target as HTMLElement | null)?.closest('button');
    if (!btn) return;
    const label = (btn.textContent ?? '').trim().toLowerCase();
    if (this.clickMetricsTimer) clearTimeout(this.clickMetricsTimer);
    if (label.includes('example') || label.includes('sample')) {
      this.clickMetricsTimer = setTimeout(() => {
        const nodes = this.el.nativeElement.querySelectorAll('pre, textarea');
        for (const n of Array.from(nodes)) {
          if (n instanceof HTMLElement) {
            n.scrollTop = 0;
            n.scrollLeft = 0;
          }
        }
        this.syncAutoChromeAndMetrics();
      }, 30);
    } else if (
      label.includes('format') ||
      label.includes('minify') ||
      label.includes('convert') ||
      label.includes('generate') ||
      label.includes('compare') ||
      label.includes('run')
    ) {
      this.clickMetricsTimer = setTimeout(() => {
        const outs = this.el.nativeElement.querySelectorAll(
          'pre:not(.syntax-input-overlay), textarea[readonly]'
        );
        for (const n of Array.from(outs)) {
          if (n instanceof HTMLElement) {
            n.scrollTop = 0;
            n.scrollLeft = 0;
          }
        }
        this.syncAutoChromeAndMetrics();
      }, 30);
    } else {
      this.clickMetricsTimer = setTimeout(() => this.syncAutoChromeAndMetrics(), 30);
    }
    if (label === 'clear' || label === 'reset' || label.endsWith(' clear')) {
      const path = normalizeToolPath(this.toolPath());
      if (path) {
        try {
          getSafeStorage()?.removeItem(WORKSPACE_DRAFT_PREFIX + path);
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
      'textarea:not(.token-input):not(.secret-input):not([readonly]), pre[contenteditable="true"]'
    ) as HTMLElement | null;
  }

  private isTrackableEditor(el: HTMLElement): boolean {
    if (
      el instanceof HTMLTextAreaElement &&
      !el.classList.contains('token-input') &&
      !el.classList.contains('secret-input') &&
      !el.readOnly
    ) {
      return true;
    }
    return el instanceof HTMLPreElement && el.getAttribute('contenteditable') === 'true';
  }

  private getEditors(): HTMLElement[] {
    const nodes = this.el.nativeElement.querySelectorAll(
      'textarea:not(.token-input):not(.secret-input):not([readonly]), pre[contenteditable="true"]'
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
    const storage = getSafeStorage();
    if (!editors.length || !storage) return;
    const values = editors.map(e => this.readEditorValue(e));
    const total = values.reduce((acc, v) => acc + v.length, 0);
    try {
      const key = WORKSPACE_DRAFT_PREFIX + path;
      if (total === 0) {
        storage.removeItem(key);
        return;
      }
      if (total <= MAX_DRAFT_LENGTH) {
        storage.setItem(key, JSON.stringify(values));
        notifyDraftSaved();
      }
    } catch {
      // Ignore storage errors.
    }
  }

  private tryRestoreEditors(path: string): void {
    const storage = getSafeStorage();
    if (!storage || !isDraftMemoryEnabled() || this.handoff.hasPendingOrRecent(path)) return;
    let raw: string | null = null;
    try {
      raw = storage.getItem(WORKSPACE_DRAFT_PREFIX + path);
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

  private processSmartHover(): void {
    if (this.prefs && !this.prefs.smartTooltips()) {
      this.hideSmartTooltip();
      return;
    }
    const evt = this.lastHoverEvent;
    if (!evt) return;
    if (!smartHoverModuleCache) {
      if (!smartHoverModulePromise) {
        smartHoverModulePromise = import('./smart-hover.util')
          .then(mod => {
            smartHoverModuleCache = mod;
            if (this.lastHoverEvent) {
              this.processSmartHover();
            }
          })
          .catch(() => {
            smartHoverModulePromise = null;
          });
      }
      return;
    }
    const hoverMod = smartHoverModuleCache;
    const { x, y, target } = evt;

    // Skip interactive buttons/inputs except monospace code/data fields
    if (target.closest('button, a, mat-icon, .toolbar-card, .editor-statusbar, .smart-hover-pill')) {
      this.hideSmartTooltip();
      return;
    }

    let info: SmartHoverInfo | null = null;
    if (target instanceof HTMLTextAreaElement) {
      info = this.inspectTextareaHover(target, x, y, hoverMod);
    } else if (target instanceof HTMLInputElement) {
      info = this.inspectInputHover(target, x, hoverMod);
    } else if (
      target.closest(
        'pre, code, .diff-view, .params-table, .diff-table, .match-list, .claim-pill, .paths-list, .kv-grid, .kv-list, .kv-row, .kv-item, .res-row, .formats-list, .fmt-row, .metric-box, .metric-card, .runs-row, .san-chip, app-json-tree, [data-smart-hover]'
      )
    ) {
      info = this.inspectDomHover(target, x, y, hoverMod);
    }

    if (info) {
      this.showSmartTooltip(info, x, y);
    } else {
      this.hideSmartTooltip();
    }
  }

  private inspectInputHover(el: HTMLInputElement, clientX: number, hoverMod: SmartHoverModule): SmartHoverInfo | null {
    const t = (el.type || 'text').toLowerCase();
    if (['password', 'checkbox', 'radio', 'file', 'color', 'range', 'hidden', 'submit', 'button'].includes(t)) {
      return null;
    }
    const val = el.value;
    if (!val || !val.trim()) return null;

    const explicitLabel = el.id
      ? (el.ownerDocument?.querySelector(`label[for="${el.id}"]`)?.textContent?.trim() ?? '')
      : '';
    const labelText =
      el.closest('label')?.querySelector('span')?.textContent?.trim() ??
      explicitLabel ??
      el.getAttribute('aria-label') ??
      el.getAttribute('placeholder') ??
      '';
    const contextHint = el.classList.contains('cron-input') ? 'cron' : labelText;

    // Try exact character offset first for multi-token inputs (e.g. URL, query, key=val pairs)
    const style = window.getComputedStyle(el);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const rect = el.getBoundingClientRect();
    const relX = clientX - rect.left - padLeft + el.scrollLeft;
    const charWidth = this.measureCharWidth(style);
    if (charWidth && relX >= 0) {
      const col = Math.floor(relX / charWidth);
      const hit = hoverMod.extractTokenAndKeyAtOffset(val, Math.min(col, val.length));
      if (hit) {
        const res = hoverMod.inspectHoverToken(hit.token, hit.contextKey || contextHint);
        if (res) return res;
      }
    }

    return hoverMod.inspectHoverToken(val, contextHint);
  }

  private inspectTextareaHover(el: HTMLTextAreaElement, clientX: number, clientY: number, hoverMod: SmartHoverModule): SmartHoverInfo | null {
    if (!el.value) return null;
    const style = window.getComputedStyle(el);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const padTop = parseFloat(style.paddingTop) || 0;
    const lineHeight = parseFloat(style.lineHeight) || (parseFloat(style.fontSize) * 1.6) || 20;
    const charWidth = this.measureCharWidth(style);
    if (!charWidth) return null;

    const rect = el.getBoundingClientRect();
    const row = Math.floor((clientY - rect.top - padTop + el.scrollTop) / lineHeight);
    const col = Math.floor((clientX - rect.left - padLeft + el.scrollLeft) / charWidth);
    if (row < 0 || col < 0) return null;

    const lines = el.value.split('\n');
    const wrapped = style.whiteSpace !== 'pre' && style.whiteSpace !== 'nowrap' && el.wrap !== 'off';
    let targetLine = lines[row] ?? '';
    let targetCol = col;

    if (wrapped) {
      const maxCols = Math.max(12, Math.floor((el.clientWidth - padLeft - 8) / charWidth));
      let vRow = 0;
      let matched = false;
      for (const l of lines) {
        const chunks = Math.max(1, Math.ceil(Math.max(1, l.length) / maxCols));
        if (row < vRow + chunks) {
          targetLine = l;
          targetCol = (row - vRow) * maxCols + col;
          matched = true;
          break;
        }
        vRow += chunks;
      }
      if (!matched || targetCol > targetLine.length) return null;
    } else if (row >= lines.length) {
      return null;
    }

    const hit = hoverMod.extractTokenAndKeyAtOffset(targetLine, targetCol);
    if (hit) {
      const res = hoverMod.inspectHoverToken(hit.token, hit.contextKey);
      if (res) return res;
    }
    // Whole-line fallback for multi-token tokens like CRON without outer quotes
    return hoverMod.inspectHoverToken(targetLine, '');
  }

  private inspectDomHover(target: HTMLElement, clientX: number, clientY: number, hoverMod: SmartHoverModule): SmartHoverInfo | null {
    const explicitHost = target.closest('[data-smart-hover]') as HTMLElement | null;
    const explicitVal = explicitHost?.getAttribute('data-smart-hover');
    if (explicitVal) {
      const explicitHit = hoverMod.inspectHoverToken(explicitVal);
      if (explicitHit) return explicitHit;
    }

    // JSON Tree rows: pair .t-key with .t-val cleanly
    const treeRow = target.closest('.tree-row') as HTMLElement | null;
    if (treeRow) {
      const valEl = treeRow.querySelector('.t-val') as HTMLElement | null;
      if (valEl && (target === valEl || valEl.contains(target))) {
        const keyText = treeRow.querySelector('.t-key')?.textContent?.trim() ?? '';
        const valText = valEl.textContent?.trim() ?? '';
        if (valText) {
          const hit = hoverMod.inspectHoverToken(valText, keyText);
          if (hit) return hit;
        }
      }
    }

    const doc = window.document as Document & {
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
      caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    };

    let node: Node | null = null;
    let offset = 0;

    if (typeof doc.caretRangeFromPoint === 'function') {
      const r = doc.caretRangeFromPoint(clientX, clientY);
      if (r) {
        node = r.startContainer;
        offset = r.startOffset;
      }
    } else if (typeof doc.caretPositionFromPoint === 'function') {
      const pos = doc.caretPositionFromPoint(clientX, clientY);
      if (pos) {
        node = pos.offsetNode;
        offset = pos.offset;
      }
    }

    if (!node || node.nodeType !== Node.TEXT_NODE) {
      const fallback = target.children.length === 0 ? target.textContent : '';
      return fallback ? hoverMod.inspectHoverToken(fallback) : null;
    }

    const text = node.textContent ?? '';
    if (!text) return null;

    // Reject whitespace outside the hovered text glyph box
    try {
      const glyphRange = window.document.createRange();
      const s = Math.max(0, Math.min(offset, Math.max(0, text.length - 1)));
      const e = Math.min(text.length, s + 1);
      glyphRange.setStart(node, s);
      glyphRange.setEnd(node, e);
      const box = glyphRange.getBoundingClientRect();
      if (clientX < box.left - 10 || clientX > box.right + 10 || clientY < box.top - 8 || clientY > box.bottom + 8) {
        return null;
      }
    } catch {
      return null;
    }

    const block =
      target.closest('pre, .diff-line, .sbs-cell, .diff-row, .params-row, .claim-pill, .match-item, .kv-row, .kv-item, .res-row, .fmt-row, .metric-box, .runs-row, p, div') ??
      target;
    let prefix = '';
    let suffix = '';

    const walker = window.document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode: (n: Node) =>
        (n.parentElement?.closest('.line-number-gutter, .ln-gutter, button') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    walker.currentNode = node;

    let prev: Node | null;
    while ((prev = walker.previousNode()) !== null && prefix.length < 140) {
      const val = prev.textContent ?? '';
      const nl = val.lastIndexOf('\n');
      if (nl !== -1) {
        prefix = val.slice(nl + 1) + prefix;
        break;
      }
      prefix = val + prefix;
    }

    walker.currentNode = node;
    let next: Node | null;
    while ((next = walker.nextNode()) !== null && suffix.length < 100) {
      const val = next.textContent ?? '';
      const nl = val.indexOf('\n');
      if (nl !== -1) {
        suffix += val.slice(0, nl);
        break;
      }
      suffix += val;
    }

    const lineText = prefix + text + suffix;
    const lineOffset = prefix.length + offset;
    const kvRow = target.closest('.kv-row, .kv-item, .res-row, .fmt-row, .metric-box');
    const rowLabel = kvRow?.querySelector('.res-key, .fmt-lbl, .metric-label, span:first-child')?.textContent?.trim() ?? '';

    const hit = hoverMod.extractTokenAndKeyAtOffset(lineText, lineOffset);
    if (hit) {
      const res = hoverMod.inspectHoverToken(hit.token, hit.contextKey || rowLabel);
      if (res) return res;
    }
    return hoverMod.inspectHoverToken(lineText.trim(), rowLabel);
  }

  private measureCharWidth(style: CSSStyleDeclaration): number {
    const key = `${style.fontFamily}|${style.fontSize}`;
    const cached = this.charWidthCache.get(key);
    if (cached) return cached;
    const canvas = window.document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return 7.5;
    ctx.font = `${style.fontSize} ${style.fontFamily}`;
    const width = ctx.measureText('0000000000').width / 10;
    this.charWidthCache.set(key, width);
    return width;
  }

  private showSmartTooltip(info: SmartHoverInfo, clientX: number, clientY: number): void {
    if (!this.hoverTooltipEl) {
      const el = window.document.createElement('div');
      el.className = 'smart-hover-pill';
      el.setAttribute('aria-hidden', 'true');
      window.document.body.appendChild(el);
      this.hoverTooltipEl = el;
    }

    const el = this.hoverTooltipEl;
    el.textContent = '';

    const head = window.document.createElement('div');
    head.className = 'smart-hover-head';

    if (info.swatch) {
      const swatch = window.document.createElement('span');
      swatch.className = 'smart-hover-swatch';
      swatch.style.background = info.swatch;
      head.appendChild(swatch);
    }

    const badge = window.document.createElement('span');
    badge.className = 'smart-hover-badge';
    badge.textContent = info.badge;
    head.appendChild(badge);
    el.appendChild(head);

    const primary = window.document.createElement('div');
    primary.className = 'smart-hover-primary';
    primary.textContent = info.primary;
    el.appendChild(primary);

    if (info.secondary) {
      const sec = window.document.createElement('div');
      sec.className = 'smart-hover-secondary';
      sec.textContent = info.secondary;
      el.appendChild(sec);
    }

    el.style.display = 'flex';
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = el.getBoundingClientRect();
    const left = Math.min(Math.max(8, clientX + 14), Math.max(8, vw - rect.width - 12));
    const top = clientY - rect.height - 14 >= 8 ? clientY - rect.height - 14 : Math.min(vh - rect.height - 8, clientY + 18);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  private hideSmartTooltip(): void {
    this.lastHoverEvent = null;
    if (this.hoverTooltipEl) {
      this.hoverTooltipEl.style.display = 'none';
    }
  }
}
