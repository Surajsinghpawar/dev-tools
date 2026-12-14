import { Component, computed, ElementRef, HostListener, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { copyToClipboard } from './clipboard';
import { downloadTextFile } from './download';
import { normalizeToolPath } from './favorites';
import { SendToMenuComponent } from './send-to';
import { SidecarBridgeService } from './sidecar-bridge.service';
import { buildCompressedShareUrl, HandoffTarget } from './tool-handoff';

export interface OutputCopyVariant {
  id: string;
  label: string;
  icon?: string;
  getValue?: () => string;
  action?: () => void;
}

@Component({
  selector: 'app-output-actions',
  standalone: true,
  imports: [MatIconModule, SendToMenuComponent],
  template: `
    <div class="btn-group">
      @if (showCopy()) {
        @if (copyVariants().length > 0) {
          <div class="split-copy">
            <button
              type="button"
              class="copy-btn split-main"
              [disabled]="!hasPayload()"
              (click)="copy()"
              [title]="copyTitle()"
              [attr.aria-label]="copyTitle()">
              <mat-icon>{{ copied() ? 'check' : 'content_copy' }}</mat-icon>
              <span>{{ copied() ? copiedVariantLabel() : copyLabel() }}</span>
            </button>
            <button
              type="button"
              class="copy-btn split-caret"
              [disabled]="!hasPayload()"
              aria-label="More copy and export options"
              [attr.aria-expanded]="menuOpen()"
              (click)="toggleMenu($event)">
              <mat-icon>expand_more</mat-icon>
            </button>
            @if (menuOpen() && hasPayload()) {
              <div class="copy-dropdown" role="menu">
                @for (v of copyVariants(); track v.id) {
                  <button type="button" class="copy-drop-item" role="menuitem" (click)="runVariant(v)">
                    <mat-icon>{{ v.icon || 'content_copy' }}</mat-icon>
                    <span>{{ v.label }}</span>
                  </button>
                }
              </div>
            }
          </div>
        } @else {
          <button
            type="button"
            class="copy-btn"
            [disabled]="!hasPayload()"
            (click)="copy()"
            [title]="copyTitle()"
            [attr.aria-label]="copyTitle()">
            <mat-icon>{{ copied() ? 'check' : 'content_copy' }}</mat-icon>
            <span>{{ copied() ? 'Copied' : copyLabel() }}</span>
          </button>
        }
      }
      @if (showDownload() && downloadFilename()) {
        <button
          type="button"
          class="copy-btn"
          [disabled]="!hasPayload()"
          (click)="download()"
          [title]="'Download ' + downloadFilename()"
          [attr.aria-label]="'Download ' + downloadFilename()">
          <mat-icon>download</mat-icon>
          <span>Download</span>
        </button>
      }
      @if (showShare() && shareTool()) {
        <button
          type="button"
          class="copy-btn"
          [disabled]="!hasSharePayload()"
          (click)="share()"
          [title]="shareStatus() === 'too-large' ? 'Input exceeds the 4000-character compressed URL limit — download or copy instead' : 'Copy compressed shareable link with current input & options'"
          aria-label="Copy compressed shareable link">
          <mat-icon>{{ shareStatus() === 'copied' ? 'check' : (shareStatus() === 'too-large' ? 'warning_amber' : 'share') }}</mat-icon>
          <span>{{ shareStatus() === 'copied' ? 'Link Copied' : (shareStatus() === 'too-large' ? 'Too long for URL' : 'Share') }}</span>
        </button>
      }
      @if (showSendTo() && (targets().length > 0 || resolvedSourceTool())) {
        <app-send-to [payload]="payload()" [targets]="targets()" [sourceTool]="resolvedSourceTool()" />
      }
      @if (sidecar.embedMode()) {
        <button
          type="button"
          class="copy-btn sidecar-apply-btn"
          [disabled]="!hasPayload()"
          (click)="applyToHost()"
          title="Send output back to embedding host (VS Code, Chrome DevTools, Teams, or Portal)">
          <mat-icon>{{ appliedToHost() ? 'check' : 'reply' }}</mat-icon>
          <span>{{ appliedToHost() ? 'Applied' : 'Apply to Host' }}</span>
        </button>
      }
    </div>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; }
    .btn-group { display: inline-flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 5px; }
  `],
})
export class OutputActionsComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly router = inject(Router, { optional: true });
  readonly sidecar = inject(SidecarBridgeService);

  readonly payload = input<string>('');
  readonly downloadFilename = input<string>('');
  readonly targets = input<HandoffTarget[]>([]);
  readonly sourceTool = input<string>('');
  readonly shareTool = input<string>('');
  readonly shareState = input<unknown>(null);
  readonly copyLabel = input<string>('Copy');
  readonly copyTitle = input<string>('Copy output to clipboard');
  readonly showCopy = input<boolean>(true);
  readonly showDownload = input<boolean>(true);
  readonly showShare = input<boolean>(true);
  readonly showSendTo = input<boolean>(true);
  readonly copyVariants = input<OutputCopyVariant[]>([]);

  readonly copied = signal(false);
  readonly appliedToHost = signal(false);
  readonly copiedVariantLabel = signal('Copied');
  readonly shareStatus = signal<'idle' | 'copied' | 'too-large'>('idle');
  readonly shared = computed(() => this.shareStatus() === 'copied');
  readonly menuOpen = signal(false);

  readonly resolvedSourceTool = computed(() => {
    const explicit = this.sourceTool().trim() || this.shareTool().trim();
    if (explicit) return normalizeToolPath(explicit);
    const urlPath = (this.router?.url ?? '').split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
    return urlPath ? normalizeToolPath(urlPath) : '';
  });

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

  @HostListener('document:click', ['$event'])
  onDocClick(event: Event): void {
    if (!this.menuOpen()) return;
    if (!this.el.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen.set(false);
  }

  toggleMenu(event: Event): void {
    event.stopPropagation();
    this.menuOpen.update(v => !v);
  }

  async copy(): Promise<void> {
    this.menuOpen.set(false);
    if (!this.payload()) return;
    if (await copyToClipboard(this.payload())) {
      this.copiedVariantLabel.set('Copied');
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  async runVariant(variant: OutputCopyVariant): Promise<void> {
    this.menuOpen.set(false);
    if (variant.action) {
      variant.action();
      return;
    }
    const val = variant.getValue?.();
    if (!val) return;
    if (await copyToClipboard(val)) {
      this.copiedVariantLabel.set('Copied');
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
    const { url, tooLarge } = await buildCompressedShareUrl(tool, this.shareState() ?? this.payload(), 4000);
    if (tooLarge) {
      this.shareStatus.set('too-large');
      setTimeout(() => this.shareStatus.set('idle'), 3000);
      return;
    }
    if (await copyToClipboard(url)) {
      this.shareStatus.set('copied');
      setTimeout(() => this.shareStatus.set('idle'), 2000);
    }
  }

  applyToHost(): void {
    const text = this.payload();
    if (!text) return;
    if (this.sidecar.applyToHost(text, 'replace-selection')) {
      this.appliedToHost.set(true);
      setTimeout(() => this.appliedToHost.set(false), 1800);
    }
  }
}
