import { Injectable } from '@angular/core';

export type ContextMenuItem =
  | { kind: 'separator' }
  | {
      kind?: 'item';
      label: string;
      icon?: string;
      swatchColor?: string;
      shortcut?: string;
      danger?: boolean;
      checked?: boolean;
      disabled?: boolean;
      disabledReason?: string;
      children?: ContextMenuItem[];
      action?: () => void;
    };

export interface ContextMenuOpenOptions {
  title?: string;
  items: ContextMenuItem[];
}

/**
 * Renders viewport-anchored custom context menus (with one-level submenus, shortcut hints,
 * and disabled tooltips) directly on document.body so ancestor transforms or backdrop-filters
 * never offset position:fixed coordinates.
 */
@Injectable({ providedIn: 'root' })
export class ContextMenuService {
  private menuEl: HTMLElement | null = null;
  private activeIndex = -1;
  private itemButtons: HTMLButtonElement[] = [];

  private subMenuEl: HTMLElement | null = null;
  private subParentBtn: HTMLButtonElement | null = null;
  private subButtons: HTMLButtonElement[] = [];
  private subActiveIndex = -1;

  private listenersAttached = false;

  private readonly onDocPointerDown = (ev: Event) => {
    const target = ev.target as Node | null;
    if (target && (this.menuEl?.contains(target) || this.subMenuEl?.contains(target))) {
      return;
    }
    this.close();
  };

  private readonly onDocKeyDown = (ev: KeyboardEvent) => {
    if (!this.menuEl) return;

    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      if (this.subMenuEl) {
        const parent = this.subParentBtn;
        this.closeSubMenu();
        parent?.focus();
      } else {
        this.close();
      }
      return;
    }

    const inSub = Boolean(
      this.subMenuEl &&
        (this.subActiveIndex >= 0 ||
          (typeof document !== 'undefined' && document.activeElement && this.subMenuEl.contains(document.activeElement)))
    );

    if (inSub) {
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        const parent = this.subParentBtn;
        this.closeSubMenu();
        parent?.focus();
        return;
      }
      if (ev.key === 'ArrowDown' && this.subButtons.length > 0) {
        ev.preventDefault();
        this.subActiveIndex = this.focusRelative(this.subButtons, this.subActiveIndex, 1);
        return;
      }
      if (ev.key === 'ArrowUp' && this.subButtons.length > 0) {
        ev.preventDefault();
        this.subActiveIndex = this.focusRelative(this.subButtons, this.subActiveIndex, -1);
        return;
      }
      if (ev.key === 'Enter' && this.subActiveIndex >= 0 && this.subButtons[this.subActiveIndex]) {
        ev.preventDefault();
        this.subButtons[this.subActiveIndex].click();
        return;
      }
      return;
    }

    if (ev.key === 'ArrowDown' && this.itemButtons.length > 0) {
      ev.preventDefault();
      this.activeIndex = this.focusRelative(this.itemButtons, this.activeIndex, 1);
    } else if (ev.key === 'ArrowUp' && this.itemButtons.length > 0) {
      ev.preventDefault();
      this.activeIndex = this.focusRelative(this.itemButtons, this.activeIndex, -1);
    } else if (ev.key === 'ArrowRight' && this.activeIndex >= 0) {
      const btn = this.itemButtons[this.activeIndex] as (HTMLButtonElement & { __openSub?: (focusFirst: boolean) => void }) | undefined;
      if (btn?.__openSub) {
        ev.preventDefault();
        btn.__openSub(true);
      }
    } else if (ev.key === 'Enter' && this.activeIndex >= 0 && this.itemButtons[this.activeIndex]) {
      ev.preventDefault();
      const btn = this.itemButtons[this.activeIndex] as HTMLButtonElement & { __openSub?: (focusFirst: boolean) => void };
      if (btn.__openSub) {
        btn.__openSub(true);
      } else {
        btn.click();
      }
    }
  };

  private readonly onWindowChange = (ev?: Event) => {
    const target = ev?.target;
    if (
      target instanceof Node &&
      (this.menuEl?.contains(target) || this.subMenuEl?.contains(target))
    ) {
      return;
    }
    this.close();
  };

  open(event: MouseEvent, options: ContextMenuOpenOptions): void {
    event.preventDefault();
    event.stopPropagation();
    this.openAt(event.clientX, event.clientY, options);
  }

  openAt(clientX: number, clientY: number, options: ContextMenuOpenOptions): void {
    if (typeof window === 'undefined' || !window.document?.body) return;
    this.close();

    const doc = window.document;
    const { el, buttons } = this.buildMenuElement(doc, options.items, options.title, false);

    el.style.left = `${clientX}px`;
    el.style.top = `${clientY}px`;
    doc.body.appendChild(el);
    this.menuEl = el;
    this.itemButtons = buttons;
    this.activeIndex = -1;

    const menuW = el.offsetWidth || 244;
    const menuH = el.offsetHeight || 240;
    const clampedX = Math.max(8, Math.min(clientX, window.innerWidth - menuW - 8));
    const clampedY = Math.max(8, Math.min(clientY, window.innerHeight - menuH - 8));
    el.style.left = `${clampedX}px`;
    el.style.top = `${clampedY}px`;

    this.attachGlobalListeners();
  }

  close(): void {
    this.closeSubMenu();
    if (this.menuEl) {
      this.menuEl.remove();
      this.menuEl = null;
    }
    this.itemButtons = [];
    this.activeIndex = -1;
    this.detachGlobalListeners();
  }

  get isOpen(): boolean {
    return this.menuEl !== null;
  }

  get hasOpenSubmenu(): boolean {
    return this.subMenuEl !== null;
  }

  private buildMenuElement(
    doc: Document,
    items: ContextMenuItem[],
    title: string | undefined,
    isSubmenu: boolean
  ): { el: HTMLElement; buttons: HTMLButtonElement[] } {
    const menu = doc.createElement('div');
    menu.className = isSubmenu ? 'app-ctx-menu app-ctx-submenu' : 'app-ctx-menu';
    menu.setAttribute('role', 'menu');
    menu.tabIndex = -1;
    menu.addEventListener('contextmenu', e => e.preventDefault());
    menu.addEventListener('click', e => e.stopPropagation());

    if (title) {
      const head = doc.createElement('div');
      head.className = 'app-ctx-head';
      head.textContent = title;
      head.title = title;
      menu.appendChild(head);
    }

    const enabledButtons: HTMLButtonElement[] = [];

    for (const entry of items) {
      if (entry.kind === 'separator') {
        const sep = doc.createElement('div');
        sep.className = 'app-ctx-sep';
        sep.setAttribute('role', 'separator');
        menu.appendChild(sep);
        continue;
      }

      const btn = doc.createElement('button') as HTMLButtonElement & { __openSub?: (focusFirst: boolean) => void };
      btn.type = 'button';
      btn.className = 'app-ctx-item';
      if (entry.danger) btn.classList.add('danger');
      if (entry.disabled) {
        btn.classList.add('is-disabled');
        btn.setAttribute('aria-disabled', 'true');
        if (entry.disabledReason) {
          btn.title = entry.disabledReason;
        }
      }
      btn.setAttribute('role', 'menuitem');

      if (entry.swatchColor) {
        const sw = doc.createElement('span');
        sw.className = 'app-ctx-swatch';
        sw.style.background = entry.swatchColor;
        sw.setAttribute('aria-hidden', 'true');
        btn.appendChild(sw);
      } else if (entry.icon) {
        const ico = doc.createElement('span');
        ico.className = 'app-ctx-ico material-symbols-outlined';
        ico.setAttribute('aria-hidden', 'true');
        ico.textContent = entry.icon;
        btn.appendChild(ico);
      }

      const labelSpan = doc.createElement('span');
      labelSpan.className = 'app-ctx-label';
      labelSpan.textContent = entry.label;
      btn.appendChild(labelSpan);

      if (entry.checked) {
        const chk = doc.createElement('span');
        chk.className = 'app-ctx-check material-symbols-outlined';
        chk.setAttribute('aria-hidden', 'true');
        chk.textContent = 'check';
        btn.appendChild(chk);
      }

      if (entry.shortcut) {
        const kbd = doc.createElement('kbd');
        kbd.className = 'app-ctx-kbd';
        kbd.textContent = entry.shortcut;
        btn.appendChild(kbd);
      }

      const hasSub = !isSubmenu && Array.isArray(entry.children) && entry.children.length > 0;
      if (hasSub && entry.children) {
        btn.setAttribute('aria-haspopup', 'menu');
        btn.setAttribute('aria-expanded', 'false');
        const chev = doc.createElement('span');
        chev.className = 'app-ctx-chevron material-symbols-outlined';
        chev.setAttribute('aria-hidden', 'true');
        chev.textContent = 'chevron_right';
        btn.appendChild(chev);

        const subItems = entry.children;
        const openSub = (focusFirst: boolean) => {
          if (entry.disabled) return;
          this.openSubMenu(btn, subItems, focusFirst);
        };
        btn.__openSub = openSub;

        btn.addEventListener('click', ev => {
          ev.stopPropagation();
          if (entry.disabled) return;
          if (this.subParentBtn === btn && this.subMenuEl) {
            this.closeSubMenu();
          } else {
            openSub(false);
          }
        });
      } else {
        btn.addEventListener('click', () => {
          if (entry.disabled) return;
          this.close();
          entry.action?.();
        });
      }

      if (!entry.disabled) {
        const idx = enabledButtons.length;
        btn.addEventListener('mouseenter', () => {
          if (isSubmenu) {
            this.subActiveIndex = idx;
          } else {
            this.activeIndex = idx;
            if (hasSub && entry.children) {
              this.openSubMenu(btn, entry.children, false);
            } else {
              this.closeSubMenu();
            }
          }
        });
        enabledButtons.push(btn);
      } else if (!isSubmenu) {
        btn.addEventListener('mouseenter', () => this.closeSubMenu());
      }

      menu.appendChild(btn);
    }

    return { el: menu, buttons: enabledButtons };
  }

  private openSubMenu(parentBtn: HTMLButtonElement, items: ContextMenuItem[], focusFirst: boolean): void {
    if (typeof window === 'undefined' || !window.document?.body) return;
    if (this.subParentBtn === parentBtn && this.subMenuEl) {
      if (focusFirst && this.subButtons.length > 0) {
        this.subActiveIndex = 0;
        this.subButtons[0].focus();
      }
      return;
    }

    this.closeSubMenu();

    const doc = window.document;
    const { el, buttons } = this.buildMenuElement(doc, items, undefined, true);
    const parentRect = parentBtn.getBoundingClientRect();

    el.style.left = `${parentRect.right + 4}px`;
    el.style.top = `${parentRect.top}px`;
    doc.body.appendChild(el);

    const subW = el.offsetWidth || 210;
    const subH = el.offsetHeight || 180;
    const fitsRight = parentRect.right + 4 + subW <= window.innerWidth - 8;
    const left = fitsRight
      ? parentRect.right + 4
      : Math.max(8, parentRect.left - subW - 4);
    const top = Math.max(8, Math.min(parentRect.top - 5, window.innerHeight - subH - 8));

    el.style.left = `${left}px`;
    el.style.top = `${top}px`;

    parentBtn.setAttribute('aria-expanded', 'true');
    parentBtn.classList.add('sub-open');
    this.subMenuEl = el;
    this.subParentBtn = parentBtn;
    this.subButtons = buttons;
    this.subActiveIndex = -1;

    if (focusFirst && buttons.length > 0) {
      this.subActiveIndex = 0;
      buttons[0].focus();
    }
  }

  private closeSubMenu(): void {
    if (this.subParentBtn) {
      this.subParentBtn.setAttribute('aria-expanded', 'false');
      this.subParentBtn.classList.remove('sub-open');
      this.subParentBtn = null;
    }
    if (this.subMenuEl) {
      this.subMenuEl.remove();
      this.subMenuEl = null;
    }
    this.subButtons = [];
    this.subActiveIndex = -1;
  }

  private focusRelative(buttons: HTMLButtonElement[], current: number, delta: number): number {
    const len = buttons.length;
    if (!len) return -1;
    const next = current < 0 ? (delta > 0 ? 0 : len - 1) : (current + delta + len) % len;
    buttons[next].focus();
    return next;
  }

  private attachGlobalListeners(): void {
    if (this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = true;
    window.document.addEventListener('pointerdown', this.onDocPointerDown, true);
    window.document.addEventListener('keydown', this.onDocKeyDown, true);
    window.addEventListener('resize', this.onWindowChange);
    window.addEventListener('scroll', this.onWindowChange, true);
  }

  private detachGlobalListeners(): void {
    if (!this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = false;
    window.document.removeEventListener('pointerdown', this.onDocPointerDown, true);
    window.document.removeEventListener('keydown', this.onDocKeyDown, true);
    window.removeEventListener('resize', this.onWindowChange);
    window.removeEventListener('scroll', this.onWindowChange, true);
  }
}
