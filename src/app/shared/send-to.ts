import { ChangeDetectionStrategy, Component, computed, ElementRef, HostListener, inject, input, signal, effect, OnDestroy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { normalizeToolPath } from './favorites';
import { resolveCompatibleTargets, TOOL_CATALOG } from './tool-catalog';
import { HandoffTarget, ToolHandoffService } from './tool-handoff';

const ECOSYSTEM_TARGET_PATHS = ['xray', 'node-pipeline', 'diff', 'data-shield', 'war-room'] as const;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-send-to',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <button
      type="button"
      class="send-btn"
      [disabled]="!payload()"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      (click)="toggle($event)"
      title="Send current output into another tool">
      <mat-icon>shortcut</mat-icon>
      Send to
      <mat-icon class="caret">expand_more</mat-icon>
    </button>
  `,
  styles: [`
    :host { display: inline-flex; }
    .send-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-height: var(--dt-ctrl-h-sm, 28px);
      padding: 0 10px;
      border-radius: var(--dt-radius-pill, 999px);
      border: 1px solid var(--dt-border);
      background: var(--dt-surface-2, transparent);
      color: var(--dt-text-muted);
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      text-transform: none;
      letter-spacing: 0;
      transition: border-color 0.15s, color 0.15s, background-color 0.15s;
    }
    @media (max-width: 760px) {
      .send-btn {
        min-height: var(--dt-touch-min, 40px);
      }
    }
    .send-btn mat-icon { font-size: 14px; width: 14px; height: 14px; }
    .send-btn .caret { font-size: 15px; width: 15px; height: 15px; margin-left: -2px; }
    .send-btn:hover:not(:disabled) { border-color: var(--dt-accent); color: var(--dt-accent-text); background: var(--dt-accent-soft); }
    .send-btn:focus-visible { outline: none; box-shadow: var(--dt-focus-ring); border-color: var(--dt-accent); }
    .send-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  `],
})
export class SendToMenuComponent implements OnDestroy {
  readonly payload = input<string>('');
  readonly targets = input<HandoffTarget[]>([]);
  readonly sourceTool = input<string>('');
  readonly includeEcosystem = input<boolean>(true);
  readonly open = signal(false);

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly handoff = inject(ToolHandoffService);
  private readonly router = inject(Router, { optional: true });

  private menuEl: HTMLElement | null = null;
  private itemButtons: HTMLButtonElement[] = [];
  private activeIndex = -1;
  private listenersAttached = false;
  private readonly onDocPointerDown = (ev: Event) => this.onOutsideClick(ev);
  private readonly onDocKeyDown = (ev: KeyboardEvent) => this.onKeyDown(ev);
  private readonly onWindowChange = () => this.repositionOrClose();

  readonly activeSourcePath = computed(() => {
    const explicit = this.sourceTool().trim();
    if (explicit) return normalizeToolPath(explicit);
    const urlPath = (this.router?.url ?? '').split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
    return urlPath ? normalizeToolPath(urlPath) : '';
  });

  readonly primaryTargets = computed<HandoffTarget[]>(() => {
    const explicit = this.targets();
    if (explicit.length > 0) return explicit;
    const active = this.activeSourcePath();
    if (!active) return [];
    const entry = TOOL_CATALOG.find(t => t.path === active);
    if (!entry?.produces?.length) return [];
    const seen = new Set<string>([active, ...ECOSYSTEM_TARGET_PATHS]);
    const out: HandoffTarget[] = [];
    for (const fmt of entry.produces) {
      for (const cand of resolveCompatibleTargets(fmt, active)) {
        if (seen.has(cand.path)) continue;
        seen.add(cand.path);
        out.push({ path: cand.path, label: cand.label, icon: cand.icon });
        if (out.length >= 7) return out;
      }
    }
    return out;
  });

  readonly ecosystemTargets = computed<HandoffTarget[]>(() => {
    if (!this.includeEcosystem()) return [];
    const active = this.activeSourcePath();
    const used = new Set(this.primaryTargets().map(t => t.path));
    if (active) used.add(active);
    const out: HandoffTarget[] = [];
    for (const p of ECOSYSTEM_TARGET_PATHS) {
      if (used.has(p)) continue;
      const entry = TOOL_CATALOG.find(t => t.path === p);
      if (entry) out.push({ path: entry.path, label: entry.label, icon: entry.icon });
    }
    return out;
  });

  readonly allTargets = computed(() => {
    const primary = this.primaryTargets();
    const ecosystem = this.ecosystemTargets();
    return [...primary, ...ecosystemTargetsSeparator(primary, ecosystem), ...ecosystem];
  });

  constructor() {
    // Cleanup on destroy
    effect(() => {
      if (!this.open()) {
        this.closeMenu();
      }
    });
  }

  ngOnDestroy(): void {
    this.closeMenu();
  }

  toggle(event: Event): void {
    event.stopPropagation();
    this.open.update(v => !v);
    if (this.open()) {
      this.openMenu();
    }
  }

  send(path: string): void {
    this.open.set(false);
    this.handoff.send(path, this.payload());
  }

  private openMenu(): void {
    if (typeof window === 'undefined' || !window.document?.body) return;
    this.closeMenu();

    const doc = window.document;
    const { el, buttons } = this.buildMenuElement(doc);
    this.menuEl = el;
    this.itemButtons = buttons;
    this.activeIndex = -1;

    // Append hidden before measuring so offsetWidth/offsetHeight reflect rendered dimensions
    el.style.visibility = 'hidden';
    doc.body.appendChild(el);

    // Position relative to button
    const btnRect = this.el.nativeElement.getBoundingClientRect();
    this.positionMenu(btnRect);
    el.style.visibility = '';

    this.attachGlobalListeners();

    // Focus first item for keyboard nav
    if (buttons.length > 0) {
      this.activeIndex = 0;
      buttons[0].focus();
    }
  }

  private closeMenu(): void {
    if (this.menuEl) {
      this.menuEl.remove();
      this.menuEl = null;
    }
    this.itemButtons = [];
    this.activeIndex = -1;
    this.detachGlobalListeners();
  }

  private positionMenu(btnRect: DOMRect): void {
    if (!this.menuEl) return;
    const menuW = this.menuEl.offsetWidth || 220;
    const menuH = this.menuEl.offsetHeight || 260;
    const gap = 6;

    // Default: below button, right-aligned
    let left = btnRect.right - menuW;
    let top = btnRect.bottom + gap;

    // Clamp to viewport
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;

    if (left < margin) left = margin;
    if (left + menuW > vw - margin) left = vw - menuW - margin;
    if (top + menuH > vh - margin) {
      // Flip above button
      top = btnRect.top - menuH - gap;
      if (top < margin) top = margin;
    }
    if (top < margin) top = margin;

    this.menuEl.style.left = `${left}px`;
    this.menuEl.style.top = `${top}px`;
  }

  private repositionOrClose(): void {
    if (!this.open() || !this.menuEl) return;
    const btnRect = this.el.nativeElement.getBoundingClientRect();
    this.positionMenu(btnRect);
  }

  private buildMenuElement(doc: Document): { el: HTMLElement; buttons: HTMLButtonElement[] } {
    const menu = doc.createElement('div');
    menu.className = 'send-menu';
    menu.setAttribute('role', 'menu');
    menu.tabIndex = -1;
    menu.addEventListener('contextmenu', e => e.preventDefault());
    menu.addEventListener('click', e => e.stopPropagation());

    const primary = this.primaryTargets();
    const ecosystem = this.ecosystemTargets();
    const enabledButtons: HTMLButtonElement[] = [];

    // Primary targets
    for (const t of primary) {
      const btn = this.createItemButton(doc, t, () => this.send(t.path));
      menu.appendChild(btn);
      enabledButtons.push(btn);
    }

    // Ecosystem divider + targets
    if (ecosystem.length > 0) {
      if (primary.length > 0) {
        const div = doc.createElement('div');
        div.className = 'send-divider';
        div.setAttribute('role', 'separator');
        const span = doc.createElement('span');
        span.textContent = 'Ecosystem';
        div.appendChild(span);
        menu.appendChild(div);
      }
      for (const t of ecosystem) {
        const btn = this.createItemButton(doc, t, () => this.send(t.path));
        menu.appendChild(btn);
        enabledButtons.push(btn);
      }
    }

    return { el: menu, buttons: enabledButtons };
  }

  private createItemButton(doc: Document, t: HandoffTarget, action: () => void): HTMLButtonElement {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'send-item';
    btn.setAttribute('role', 'menuitem');
    btn.tabIndex = -1;

    const ico = doc.createElement('span');
    ico.className = 'send-item-icon material-symbols-outlined';
    ico.setAttribute('aria-hidden', 'true');
    ico.textContent = t.icon;
    btn.appendChild(ico);

    const label = doc.createElement('span');
    label.className = 'send-item-label';
    label.textContent = t.label;
    btn.appendChild(label);

    btn.addEventListener('click', () => {
      action();
    });

    return btn;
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

  private onOutsideClick(event: Event): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && (this.el.nativeElement.contains(target) || this.menuEl?.contains(target))) {
      return;
    }
    this.open.set(false);
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (!this.menuEl) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.open.set(false);
      return;
    }

    if (event.key === 'ArrowDown' && this.itemButtons.length > 0) {
      event.preventDefault();
      this.activeIndex = this.focusRelative(this.itemButtons, this.activeIndex, 1);
    } else if (event.key === 'ArrowUp' && this.itemButtons.length > 0) {
      event.preventDefault();
      this.activeIndex = this.focusRelative(this.itemButtons, this.activeIndex, -1);
    } else if (event.key === 'Enter' && this.activeIndex >= 0 && this.itemButtons[this.activeIndex]) {
      event.preventDefault();
      this.itemButtons[this.activeIndex].click();
    }
  }

  private focusRelative(buttons: HTMLButtonElement[], current: number, delta: number): number {
    const len = buttons.length;
    if (!len) return -1;
    const next = current < 0 ? (delta > 0 ? 0 : len - 1) : (current + delta + len) % len;
    buttons[next].focus();
    return next;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(event: Event): void {
    this.onOutsideClick(event);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}

function ecosystemTargetsSeparator(primary: HandoffTarget[], ecosystem: HandoffTarget[]): HandoffTarget[] {
  // This is just a marker for the template - the actual divider is rendered in buildMenuElement
  // We don't use this in the imperative version
  return [];
}