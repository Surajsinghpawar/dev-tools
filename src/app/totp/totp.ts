import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { buildOtpAuthUri, generateTotpCode, TotpAlgorithm } from './totp.util';

@Component({
  selector: 'app-totp',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="totp" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> RFC 6238 Test Secret
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="HMAC hash">
          <button type="button" role="radio" [attr.aria-checked]="alg() === 'SHA-1'" class="seg-btn" [class.active]="alg() === 'SHA-1'" (click)="alg.set('SHA-1'); refresh()">SHA-1</button>
          <button type="button" role="radio" [attr.aria-checked]="alg() === 'SHA-256'" class="seg-btn" [class.active]="alg() === 'SHA-256'" (click)="alg.set('SHA-256'); refresh()">SHA-256</button>
          <button type="button" role="radio" [attr.aria-checked]="alg() === 'SHA-512'" class="seg-btn" [class.active]="alg() === 'SHA-512'" (click)="alg.set('SHA-512'); refresh()">SHA-512</button>
        </div>
        <label class="field-label">
          <span>Base32 Secret</span>
          <input type="text" class="text-input totp-secret-input" [value]="secret()" (input)="secret.set($any($event.target).value); refresh()" />
        </label>
        <label class="field-label">
          <span>Verify Code</span>
          <input type="text" class="text-input totp-verify-input" [value]="verifyCandidate()" (input)="verifyCandidate.set($any($event.target).value)" placeholder="123456" />
        </label>
      </ng-container>

      <div class="dt-workspace-grid">
        <app-editor-panel
          title="Live TOTP One-Time Code"
          mode="output"
          [text]="code()"
          [hasContent]="!!code()"
          [error]="error()"
          [valid]="!error() && !!code()"
          [validLabel]="isVerified() === null ? (remaining() + 's left') : (isVerified() ? 'Matches Current Code' : 'Mismatch')"
          [showOutputActions]="!!code()"
          [outputPayload]="code()"
          downloadFilename="totp-code.txt"
          shareTool="totp">
          <div class="totp-code-box">
            <div class="totp-code-val">
              {{ code() || '------' }}
            </div>
            <div class="totp-code-meta">
              Refreshes in <strong>{{ remaining() }}s</strong> · 6 digits · 30s period · {{ alg() }}
            </div>
          </div>
        </app-editor-panel>

        <app-editor-panel
          title="otpauth:// Provisioning URI"
          mode="output"
          [text]="otpUri()"
          [hasContent]="!!otpUri()"
          [valid]="!!otpUri()"
          validLabel="URI Ready"
          [showOutputActions]="!!otpUri()"
          [outputPayload]="otpUri()"
          downloadFilename="totp-uri.txt">
          <pre class="code-output">{{ otpUri() }}</pre>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
  styles: [`
    .totp-secret-input { min-width: 220px; max-width: 100%; }
    .totp-verify-input { width: 110px; }
    .totp-code-box { padding: 18px; display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
    .totp-code-val { font-family: var(--dt-code-font); font-size: 32px; font-weight: 800; letter-spacing: 6px; color: var(--dt-accent-text); }
    .totp-code-meta { font-size: var(--dt-font-xs); color: var(--dt-text-muted); }
  `],
})
export class TotpTool implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly handoff = inject(ToolHandoffService);
  readonly secret = signal('JBSWY3DPEHPK3PXP');
  readonly alg = signal<TotpAlgorithm>('SHA-1');
  readonly verifyCandidate = signal('');
  readonly code = signal('');
  readonly remaining = signal(30);
  readonly error = signal('');

  readonly otpUri = computed(() =>
    buildOtpAuthUri('ada@example.com', 'DevTools', this.secret(), this.alg(), 6, 30)
  );
  readonly isVerified = computed(() => {
    const v = this.verifyCandidate().trim();
    if (!v || !this.code()) return null;
    return v === this.code();
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('totp');
    if (handed !== null) {
      const trimmed = handed.trim();
      const secretMatch = /[?&]secret=([A-Z2-7=]+)/i.exec(trimmed);
      const nextSecret = secretMatch ? secretMatch[1] : trimmed.split(/\s+/)[0];
      if (nextSecret) this.secret.set(nextSecret);
    } else {
      const shared = readShareState<{ secret?: string; alg?: TotpAlgorithm }>();
      if (shared?.alg) this.alg.set(shared.alg);
      if (typeof shared?.secret === 'string' && shared.secret) this.secret.set(shared.secret);
    }
    void this.refresh();
    const id = setInterval(() => void this.refresh(), 1000);
    this.destroyRef.onDestroy(() => clearInterval(id));
  }

  loadSample(): void {
    this.secret.set('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    this.alg.set('SHA-1');
    void this.refresh();
  }

  async refresh(): Promise<void> {
    try {
      const res = await generateTotpCode(this.secret(), { algorithm: this.alg(), digits: 6, period: 30 });
      this.code.set(res.code);
      this.remaining.set(res.remainingSeconds);
      this.error.set('');
    } catch (e: unknown) {
      this.code.set('');
      this.error.set(e instanceof Error ? e.message : 'Invalid Base32 secret');
    }
  }
}
