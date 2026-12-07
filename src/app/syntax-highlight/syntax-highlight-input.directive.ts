import { AfterViewInit, Directive, ElementRef, OnDestroy, Renderer2, effect, input } from '@angular/core';
import { SyntaxHighlightPipe, SyntaxLanguage } from './syntax-highlight.pipe';

@Directive({
  selector: '[appSyntaxHighlightInput]'
})
export class SyntaxHighlightInputDirective implements AfterViewInit, OnDestroy {
  readonly appSyntaxHighlightInput = input<SyntaxLanguage | null>('json');

  private readonly editor: HTMLElement;
  private readonly highlighter = new SyntaxHighlightPipe();
  private overlay?: HTMLElement;
  private parent?: HTMLElement;
  private observer?: MutationObserver;
  private resizeObserver?: ResizeObserver;
  private unlisten: Array<() => void> = [];
  private initialized = false;
  private changedParentPosition = false;
  private lastSource?: string;
  private lastLanguage?: SyntaxLanguage | null;
  private rafId: number | null = null;

  constructor(
    elementRef: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2
  ) {
    this.editor = elementRef.nativeElement;
    effect(() => {
      this.appSyntaxHighlightInput();
      if (this.initialized) this.render();
    });
  }

  ngAfterViewInit(): void {
    this.parent = this.editor.parentElement ?? undefined;
    if (!this.parent) {
      throw new Error('Cannot highlight an editor without a parent element.');
    }

    if (typeof window !== 'undefined' && window.getComputedStyle(this.parent).position === 'static') {
      this.renderer.setStyle(this.parent, 'position', 'relative');
      this.changedParentPosition = true;
    }

    this.overlay = this.renderer.createElement('div') as HTMLElement;
    this.renderer.addClass(this.overlay, 'syntax-input-overlay');
    this.renderer.setAttribute(this.overlay, 'aria-hidden', 'true');
    this.renderer.insertBefore(this.parent, this.overlay, this.editor);

    this.unlisten.push(
      this.renderer.listen(this.editor, 'input', () => this.render()),
      this.renderer.listen(this.editor, 'scroll', () => this.syncScroll())
    );
    if (typeof window !== 'undefined') {
      this.unlisten.push(this.renderer.listen('window', 'resize', () => this.updateLayout()));
    }

    if (typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver(records => {
        const shouldRender = records.some(record => record.type !== 'attributes');
        this.scheduleSync(shouldRender);
      });
      this.observer.observe(this.editor, {
        attributes: true,
        attributeFilter: ['class', 'style'],
        childList: true,
        characterData: true,
        subtree: true
      });
    }

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateLayout());
      this.resizeObserver.observe(this.editor);
      this.resizeObserver.observe(this.parent);
    }

    this.initialized = true;
    this.render();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
    this.unlisten.forEach(unlisten => unlisten());
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.overlay?.parentElement) {
      this.renderer.removeChild(this.overlay.parentElement, this.overlay);
    }
    this.renderer.removeClass(this.editor, 'syntax-highlight-input');
    this.renderer.removeClass(this.editor, 'syntax-input-has-value');
    if (this.changedParentPosition && this.parent?.style.position === 'relative') {
      this.renderer.removeStyle(this.parent, 'position');
    }
  }

  private scheduleSync(shouldRender: boolean): void {
    if (typeof requestAnimationFrame !== 'function') {
      if (shouldRender) this.render();
      else this.updateLayout();
      return;
    }
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      if (shouldRender) this.render();
      else this.updateLayout();
    });
  }

  private render(): void {
    if (!this.overlay) return;

    const language = this.appSyntaxHighlightInput();
    const source = this.editor.innerText || this.editor.textContent || '';
    if (language === this.lastLanguage && source === this.lastSource) return;
    this.lastLanguage = language;
    this.lastSource = source;

    if (!language) {
      this.renderer.setStyle(this.overlay, 'display', 'none');
      this.renderer.removeClass(this.editor, 'syntax-highlight-input');
      this.renderer.removeClass(this.editor, 'syntax-input-has-value');
      return;
    }

    this.renderer.addClass(this.editor, 'syntax-highlight-input');
    const hasValue = source.length > 0;
    if (hasValue) {
      this.renderer.addClass(this.editor, 'syntax-input-has-value');
    } else {
      this.renderer.removeClass(this.editor, 'syntax-input-has-value');
    }

    this.renderer.setStyle(this.overlay, 'display', hasValue ? 'block' : 'none');
    while (this.overlay.firstChild) {
      this.renderer.removeChild(this.overlay, this.overlay.firstChild);
    }

    const prefix = language === 'json' ? 'json-' : 'syntax-';
    for (const token of this.highlighter.transform(source, language)) {
      const span = this.renderer.createElement('span') as HTMLElement;
      this.renderer.addClass(span, `${prefix}${token.type}`);
      this.renderer.setProperty(span, 'textContent', token.text);
      this.renderer.appendChild(this.overlay, span);
    }

    this.updateLayout();
  }

  private updateLayout(): void {
    if (!this.overlay || !this.parent || typeof window === 'undefined') return;

    const editorRect = this.editor.getBoundingClientRect();
    const parentRect = this.parent.getBoundingClientRect();
    const computed = window.getComputedStyle(this.editor);
    const borderLeft = parseFloat(computed.borderLeftWidth) || 0;
    const borderRight = parseFloat(computed.borderRightWidth) || 0;
    const verticalScrollbar = Math.max(
      0,
      this.editor.offsetWidth - this.editor.clientWidth - borderLeft - borderRight
    );

    this.renderer.setStyle(this.overlay, 'position', 'absolute');
    this.renderer.setStyle(this.overlay, 'z-index', '0');
    this.renderer.setStyle(this.overlay, 'pointer-events', 'none');
    this.renderer.setStyle(this.overlay, 'box-sizing', 'border-box');
    this.renderer.setStyle(this.overlay, 'top', `${editorRect.top - parentRect.top - this.parent.clientTop + this.parent.scrollTop}px`);
    this.renderer.setStyle(this.overlay, 'left', `${editorRect.left - parentRect.left - this.parent.clientLeft + this.parent.scrollLeft}px`);
    this.renderer.setStyle(this.overlay, 'width', `${editorRect.width}px`);
    this.renderer.setStyle(this.overlay, 'height', `${editorRect.height}px`);
    this.renderer.setStyle(this.overlay, 'overflow', 'hidden');
    const bgColor = computed.backgroundColor;
    const isTransparentBg = !bgColor || bgColor === 'transparent' || bgColor === 'rgba(0, 0, 0, 0)';
    this.renderer.setStyle(this.overlay, 'background', isTransparentBg ? 'var(--app-code-bg, #16161e)' : computed.background);
    const fgColor = computed.color;
    const isTransparentFg = !fgColor || fgColor === 'transparent' || fgColor === 'rgba(0, 0, 0, 0)';
    this.renderer.setStyle(this.overlay, 'color', isTransparentFg ? 'var(--app-code-fg, #c9d1d9)' : fgColor);
    this.renderer.setStyle(this.overlay, 'font', computed.font);
    this.renderer.setStyle(this.overlay, 'line-height', computed.lineHeight);
    this.renderer.setStyle(this.overlay, 'letter-spacing', computed.letterSpacing);
    this.renderer.setStyle(this.overlay, 'text-align', computed.textAlign);
    this.renderer.setStyle(this.overlay, 'text-indent', computed.textIndent);
    this.renderer.setStyle(this.overlay, 'text-transform', computed.textTransform);
    this.renderer.setStyle(this.overlay, 'white-space', computed.whiteSpace);
    this.renderer.setStyle(this.overlay, 'overflow-wrap', computed.overflowWrap);
    this.renderer.setStyle(this.overlay, 'word-break', computed.wordBreak);
    this.renderer.setStyle(this.overlay, 'tab-size', computed.tabSize);
    this.renderer.setStyle(this.overlay, 'padding-top', computed.paddingTop);
    this.renderer.setStyle(this.overlay, 'padding-right', `${(parseFloat(computed.paddingRight) || 0) + verticalScrollbar}px`);
    this.renderer.setStyle(this.overlay, 'padding-bottom', computed.paddingBottom);
    this.renderer.setStyle(this.overlay, 'padding-left', computed.paddingLeft);
    this.renderer.setStyle(this.overlay, 'border-width', computed.borderWidth);
    this.renderer.setStyle(this.overlay, 'border-style', 'solid');
    this.renderer.setStyle(this.overlay, 'border-color', 'transparent');
    this.renderer.setStyle(this.overlay, 'border-radius', computed.borderRadius);
    this.syncScroll();
  }

  private syncScroll(): void {
    if (!this.overlay) return;
    this.overlay.scrollTop = this.editor.scrollTop;
    this.overlay.scrollLeft = this.editor.scrollLeft;
  }
}
