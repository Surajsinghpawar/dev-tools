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
