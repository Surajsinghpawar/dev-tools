import { Component, computed, ElementRef, HostListener, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { normalizeToolPath } from './favorites';
import { resolveCompatibleTargets, TOOL_CATALOG } from './tool-catalog';
import { HandoffTarget, ToolHandoffService } from './tool-handoff';

const ECOSYSTEM_TARGET_PATHS = ['xray', 'node-pipeline', 'diff', 'data-shield', 'war-room'] as const;

@Component({
  selector: 'app-send-to',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="send-wrap">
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
      @if (open() && payload()) {
        <div class="send-menu" role="menu">
          @for (t of primaryTargets(); track t.path) {
            <button type="button" class="send-item" role="menuitem" (click)="send(t.path)">
              <mat-icon>{{ t.icon }}</mat-icon>
              <span>{{ t.label }}</span>
            </button>
          }
          @if (ecosystemTargets().length > 0) {
            @if (primaryTargets().length > 0) {
              <div class="send-divider" role="separator"><span>Ecosystem</span></div>
            }
            @for (t of ecosystemTargets(); track t.path) {
              <button type="button" class="send-item" role="menuitem" (click)="send(t.path)">
                <mat-icon>{{ t.icon }}</mat-icon>
                <span>{{ t.label }}</span>
              </button>
            }
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { position: relative; display: inline-flex; }
    .send-wrap { position: relative; display: inline-flex; }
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
    .send-menu {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      min-width: 195px;
      max-width: calc(100vw - 24px);
      max-height: 260px;
      overflow-y: auto;
      padding: 5px;
      border-radius: var(--dt-radius-md, 10px);
      border: 1px solid var(--dt-border-strong, var(--dt-border));
      background: var(--dt-popover-bg, var(--dt-surface));
      box-shadow: var(--dt-shadow-lg, 0 12px 28px rgba(0, 0, 0, 0.28));
      z-index: 40;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .send-item {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      padding: 7px 10px;
      border: none;
      border-radius: var(--dt-radius-sm, 7px);
      background: transparent;
      color: var(--dt-text);
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
    }
    .send-item mat-icon { font-size: 15px; width: 15px; height: 15px; color: var(--dt-accent-text); }
    .send-item:hover,
    .send-item:focus-visible { outline: none; background: var(--dt-surface-2); }
    .send-divider {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 4px 6px 2px;
      padding-top: 4px;
      border-top: 1px solid var(--dt-border);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.4px;
      text-transform: uppercase;
      color: var(--dt-text-muted);
    }
  `],
})
export class SendToMenuComponent {
  readonly payload = input<string>('');
  readonly targets = input<HandoffTarget[]>([]);
  readonly sourceTool = input<string>('');
  readonly includeEcosystem = input<boolean>(true);
  readonly open = signal(false);

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly handoff = inject(ToolHandoffService);
  private readonly router = inject(Router, { optional: true });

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

  toggle(event: Event): void {
    event.stopPropagation();
    this.open.update(v => !v);
  }

  send(path: string): void {
    this.open.set(false);
    this.handoff.send(path, this.payload());
  }

  @HostListener('document:click', ['$event'])
  onDocClick(event: Event): void {
    if (!this.open()) return;
    if (!this.el.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}
