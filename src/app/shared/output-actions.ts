import { Component, computed, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from './clipboard';
import { downloadTextFile } from './download';
import { SendToMenuComponent } from './send-to';
import { buildShareUrl, HandoffTarget } from './tool-handoff';

@Component({
  selector: 'app-output-actions',
  standalone: true,
  imports: [MatIconModule, SendToMenuComponent],
  template: `
    <div class="btn-group">
      @if (showCopy()) {
        <button type="button" class="copy-btn" [disabled]="!hasPayload()" (click)="copy()" [title]="copyTitle()">
          <mat-icon>{{ copied() ? 'check' : 'content_copy' }}</mat-icon>
          {{ copied() ? 'Copied' : copyLabel() }}
        </button>
      }
      @if (downloadFilename()) {
        <button type="button" class="copy-btn" [disabled]="!hasPayload()" (click)="download()" [title]="'Download ' + downloadFilename()">
          <mat-icon>download</mat-icon>
          Download
        </button>
      }
      @if (shareTool()) {
        <button type="button" class="copy-btn" [disabled]="!hasSharePayload()" (click)="share()" title="Copy shareable link with current input & options">
          <mat-icon>{{ shared() ? 'check' : 'share' }}</mat-icon>
          {{ shared() ? 'Link Copied' : 'Share' }}
        </button>
      }
      @if (targets().length > 0) {
        <app-send-to [payload]="payload()" [targets]="targets()" />
      }
    </div>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; margin-left: auto; }
    .btn-group { display: inline-flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 5px; }
    .copy-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid var(--app-border);
      background: transparent;
      font-family: var(--app-font, inherit);
      font-size: 12px;
      font-weight: 600;
      color: var(--app-text-muted);
      cursor: pointer;
      white-space: nowrap;
      text-transform: none;
      letter-spacing: 0;
    }
    .copy-btn mat-icon { font-size: 14px; width: 14px; height: 14px; }
    .copy-btn:hover:not(:disabled) { color: var(--app-purple); border-color: var(--app-purple); background: var(--app-purple-light); }
    .copy-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  `],
})
export class OutputActionsComponent {
  readonly payload = input<string>('');
  readonly downloadFilename = input<string>('');
  readonly targets = input<HandoffTarget[]>([]);
  readonly shareTool = input<string>('');
  readonly shareState = input<unknown>(null);
  readonly copyLabel = input<string>('Copy');
  readonly copyTitle = input<string>('Copy output to clipboard');
  readonly showCopy = input<boolean>(true);

  readonly copied = signal(false);
  readonly shared = signal(false);

  readonly hasPayload = computed(() => Boolean(this.payload()));
  readonly hasSharePayload = computed(() => {
    const state = this.shareState();
    if (state !== null && state !== undefined) {
      if (typeof state === 'string') return state.trim().length > 0;
      if (typeof state === 'object') {
        return Object.values(state as Record<string, unknown>).some(v => typeof v === 'string' ? v.trim().length > 0 : Boolean(v));
      }
      return true;
    }
    return this.hasPayload();
  });

  async copy(): Promise<void> {
    if (!this.payload()) return;
    if (await copyToClipboard(this.payload())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    const file = this.downloadFilename();
    if (!file || !this.payload()) return;
    downloadTextFile(file, this.payload());
  }

  async share(): Promise<void> {
    const tool = this.shareTool();
    if (!tool || !this.hasSharePayload()) return;
    const url = buildShareUrl(tool, this.shareState() ?? this.payload());
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 2000);
    }
  }
}
