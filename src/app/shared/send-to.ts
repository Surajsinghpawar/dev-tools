import { Component, ElementRef, HostListener, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { HandoffTarget, ToolHandoffService } from './tool-handoff';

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
        (click)="toggle($event)"
        title="Send current output into another tool">
        <mat-icon>shortcut</mat-icon>
        Send to
        <mat-icon class="caret">expand_more</mat-icon>
      </button>
      @if (open() && payload()) {
        <div class="send-menu" role="menu">
          @for (t of targets(); track t.path) {
            <button type="button" class="send-item" role="menuitem" (click)="send(t.path)">
              <mat-icon>{{ t.icon }}</mat-icon>
              <span>{{ t.label }}</span>
            </button>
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
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid var(--app-border);
      background: var(--app-surface-2, transparent);
      color: var(--app-text-muted);
      font-family: var(--app-font, inherit);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      text-transform: none;
      letter-spacing: 0;
      transition: all 0.15s;
    }
    .send-btn mat-icon { font-size: 14px; width: 14px; height: 14px; }
    .send-btn .caret { font-size: 15px; width: 15px; height: 15px; margin-left: -2px; }
    .send-btn:hover:not(:disabled) { border-color: var(--app-purple); color: var(--app-purple); }
    .send-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .send-menu {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      min-width: 195px;
      padding: 5px;
      border-radius: 10px;
      border: 1px solid var(--app-border-strong, var(--app-border));
      background: var(--app-topbar-bg, var(--app-surface));
      backdrop-filter: blur(22px) saturate(180%);
      -webkit-backdrop-filter: blur(22px) saturate(180%);
      box-shadow: 0 14px 30px rgba(0, 0, 0, 0.35);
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
      border-radius: 7px;
      background: transparent;
      color: var(--app-text);
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
    }
    .send-item mat-icon { font-size: 15px; width: 15px; height: 15px; color: var(--app-purple); }
    .send-item:hover { background: var(--app-surface-2); }
  `],
})
export class SendToMenuComponent {
  readonly payload = input<string>('');
  readonly targets = input<HandoffTarget[]>([]);
  readonly open = signal(false);

  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly handoff = inject(ToolHandoffService);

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
