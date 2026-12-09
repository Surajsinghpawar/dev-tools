import { AfterViewInit, Directive, ElementRef, effect, EffectRef, OnDestroy, Renderer2 } from '@angular/core';
import { LineNumberSettings } from './line-number-settings';

interface EditorRecord {
  editor: HTMLElement;
  parent: HTMLElement;
  gutter: HTMLElement;
  tool: string;
  enabled: boolean;
  originalPaddingLeft: string;
  originalWhiteSpace: string;
  originalOverflowX: string;
  originalOverflowWrap: string;
  originalWordBreak: string;
  originalWrap: string | null;
  unlisten: Array<() => void>;
}

@Directive({
  selector: '[appLineNumberManager]',
  standalone: true
})
export class LineNumberManagerDirective implements AfterViewInit, OnDestroy {
  private readonly root: HTMLElement;
  private readonly records = new Map<HTMLElement, EditorRecord>();
  private observer?: MutationObserver;
  private resizeObserver?: ResizeObserver;
  private unlistenResize?: () => void;
  private rafId: number | null = null;
  private readonly stopWatchingSettings: EffectRef;

  constructor(
    private readonly elementRef: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2,
    private readonly settings: LineNumberSettings
  ) {
    this.root = this.elementRef.nativeElement;
    this.stopWatchingSettings = effect(() => {
      const activeTool = this.settings.activeTool();
      this.settings.isEnabled(activeTool);
      this.refresh();
    });
  }

  ngAfterViewInit(): void {
    if (typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver(() => this.scheduleRefresh());
      this.observer.observe(this.root, { childList: true, subtree: true, characterData: true });
    }
    if (typeof window !== 'undefined') {
      this.unlistenResize = this.renderer.listen('window', 'resize', () => {
        for (const record of this.records.values()) {
          if (record.enabled) this.updatePosition(record);
        }
      });
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        for (const record of this.records.values()) {
          if (record.enabled) this.updatePosition(record);
        }
      });
      this.resizeObserver.observe(this.root);
    }
    this.refresh();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
    this.unlistenResize?.();
    this.stopWatchingSettings.destroy();
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const record of this.records.values()) {
      this.dispose(record);
    }
    this.records.clear();
  }

  private scheduleRefresh(): void {
    if (typeof requestAnimationFrame !== 'function') {
      this.refresh();
      return;
    }
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.refresh();
    });
  }

  private refresh(): void {
    if (!this.root) return;

    for (const [editor, record] of this.records) {
      if (!this.root.contains(editor)) {
        this.dispose(record);
        this.records.delete(editor);
      }
    }

    const activeTool = this.settings.activeTool();
    const enabled = activeTool !== '' && this.settings.isEnabled(activeTool);

    for (const record of this.records.values()) {
      if (record.tool === activeTool) {
        this.setEnabled(record, enabled);
      }
    }

    if (!enabled) return;

    const editors = this.root.querySelectorAll<HTMLElement>(
      'textarea.text-area:not(.token-input):not(.secret-input), textarea.code-textarea, pre:not(.token-preview):not(.faint-preview):not(.css-pre):not(.signature-pre):not(.syntax-input-overlay)'
    );
    for (const editor of editors) {
      if (this.records.has(editor)) {
        const record = this.records.get(editor)!;
        this.updateLines(record);
        this.updatePosition(record);
      } else {
        const record = this.createRecord(editor, activeTool);
        this.records.set(editor, record);
        this.resizeObserver?.observe(editor);
        this.setEnabled(record, true);
      }
    }
  }

  private createRecord(editor: HTMLElement, tool: string): EditorRecord {
    const parent = editor.parentElement;
    if (!parent) {
      throw new Error('Cannot add line numbers to an editor without a parent element.');
    }

    const gutter = this.renderer.createElement('div') as HTMLElement;
    this.renderer.addClass(gutter, 'line-number-gutter');
    this.renderer.setAttribute(gutter, 'aria-hidden', 'true');

    const record: EditorRecord = {
      editor,
      parent,
      gutter,
      tool,
      enabled: false,
      originalPaddingLeft: editor.style.paddingLeft,
      originalWhiteSpace: editor.style.whiteSpace,
      originalOverflowX: editor.style.overflowX,
      originalOverflowWrap: editor.style.overflowWrap,
      originalWordBreak: editor.style.wordBreak,
      originalWrap: editor instanceof HTMLTextAreaElement ? editor.getAttribute('wrap') : null,
      unlisten: []
    };

    record.unlisten.push(
      this.renderer.listen(editor, 'input', () => this.updateLines(record)),
      this.renderer.listen(editor, 'scroll', () => this.syncScroll(record))
    );
    return record;
  }

  private setEnabled(record: EditorRecord, enabled: boolean): void {
    if (record.enabled === enabled) return;
    record.enabled = enabled;

    if (enabled) {
      const computed = window.getComputedStyle(record.editor);
      this.renderer.addClass(record.parent, 'line-number-host');
      this.renderer.addClass(record.editor, 'line-numbered');
      this.renderer.insertBefore(record.parent, record.gutter, record.editor);
      this.renderer.setStyle(record.editor, 'padding-left', `${parseFloat(computed.paddingLeft) + 48}px`);
      this.renderer.setStyle(record.editor, 'white-space', 'pre');
      this.renderer.setStyle(record.editor, 'overflow-x', 'auto');
      this.renderer.setStyle(record.editor, 'overflow-wrap', 'normal');
      this.renderer.setStyle(record.editor, 'word-break', 'normal');
      if (record.editor instanceof HTMLTextAreaElement) {
        record.editor.wrap = 'off';
      }
      this.updateLines(record);
      this.updatePosition(record);
    } else {
      this.renderer.removeChild(record.parent, record.gutter);
      this.renderer.removeClass(record.editor, 'line-numbered');
      this.renderer.setStyle(record.editor, 'padding-left', record.originalPaddingLeft || null);
      this.renderer.setStyle(record.editor, 'white-space', record.originalWhiteSpace || null);
      this.renderer.setStyle(record.editor, 'overflow-x', record.originalOverflowX || null);
      this.renderer.setStyle(record.editor, 'overflow-wrap', record.originalOverflowWrap || null);
      this.renderer.setStyle(record.editor, 'word-break', record.originalWordBreak || null);
      if (record.editor instanceof HTMLTextAreaElement) {
        if (record.originalWrap === null) {
          record.editor.removeAttribute('wrap');
        } else {
          record.editor.setAttribute('wrap', record.originalWrap);
        }
      }
      if (![...this.records.values()].some(other => other !== record && other.parent === record.parent && other.enabled)) {
        this.renderer.removeClass(record.parent, 'line-number-host');
      }
    }
  }

  private updateLines(record: EditorRecord): void {
    if (!record.enabled) return;
    const text = record.editor instanceof HTMLTextAreaElement ? record.editor.value : record.editor.innerText;
    const count = Math.max(1, text.split('\n').length);
    const lineNumbers = Array.from({ length: count }, (_, index) => String(index + 1)).join('\n');
    if (record.gutter.textContent !== lineNumbers) {
      this.renderer.setProperty(record.gutter, 'textContent', lineNumbers);
    }

    const computed = window.getComputedStyle(record.editor);
    this.renderer.setStyle(record.gutter, 'font-family', computed.fontFamily);
    this.renderer.setStyle(record.gutter, 'font-size', computed.fontSize);
    this.renderer.setStyle(record.gutter, 'font-weight', computed.fontWeight);
    this.renderer.setStyle(record.gutter, 'line-height', computed.lineHeight);
    this.renderer.setStyle(record.gutter, 'padding-top', computed.paddingTop);
    this.renderer.setStyle(record.gutter, 'padding-bottom', computed.paddingBottom);
    this.syncScroll(record);
  }

  private updatePosition(record: EditorRecord): void {
    const editorRect = record.editor.getBoundingClientRect();
    const parentRect = record.parent.getBoundingClientRect();
    this.renderer.setStyle(record.gutter, 'top', `${editorRect.top - parentRect.top - record.parent.clientTop + record.parent.scrollTop}px`);
    this.renderer.setStyle(record.gutter, 'left', `${editorRect.left - parentRect.left - record.parent.clientLeft + record.parent.scrollLeft}px`);
    this.renderer.setStyle(record.gutter, 'height', `${record.editor.clientHeight}px`);
  }

  private syncScroll(record: EditorRecord): void {
    record.gutter.scrollTop = record.editor.scrollTop;
  }

  private dispose(record: EditorRecord): void {
    this.resizeObserver?.unobserve(record.editor);
    if (record.enabled && record.parent.contains(record.gutter)) {
      this.setEnabled(record, false);
    }
    for (const unlisten of record.unlisten) unlisten();
    if (![...this.records.values()].some(other => other !== record && other.parent === record.parent && other.enabled)) {
      this.renderer.removeClass(record.parent, 'line-number-host');
    }
  }
}
