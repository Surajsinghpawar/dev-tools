import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { analyzePasswordStrength, generateCryptoPassword, generatePassphrase } from './password-tool.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-password-tool',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="password-tool" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-primary" (click)="regenerate()">
          <mat-icon>refresh</mat-icon> Regenerate
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="Password mode">
          <button type="button" role="radio" [attr.aria-checked]="kind() === 'password'" class="seg-btn" [class.active]="kind() === 'password'" (click)="setKind('password')">Random Password</button>
          <button type="button" role="radio" [attr.aria-checked]="kind() === 'passphrase'" class="seg-btn" [class.active]="kind() === 'passphrase'" (click)="setKind('passphrase')">Word Passphrase</button>
        </div>

        <label class="field-label">
          <span>{{ kind() === 'password' ? 'Length' : 'Words' }}</span>
          <input type="number" [min]="kind() === 'password' ? 4 : 3" [max]="kind() === 'password' ? 64 : 12" class="text-input" style="width:78px;" [value]="length()" (input)="length.set(+$any($event.target).value || (kind() === 'password' ? 16 : 5)); regenerate()" />
        </label>

        @if (kind() === 'password') {
          <label class="dt-toggle"><input type="checkbox" [checked]="symbols()" (change)="symbols.set(!symbols()); regenerate()" /><span class="dt-toggle-track"></span><span class="dt-toggle-label">Symbols</span></label>
        }
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="Generated Batch / Test Password Input"
          mode="input"
          [text]="batch()"
          [hasContent]="!!batch()"
          [valid]="true"
          validLabel="CSPRNG"
          [showPaste]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="batch.set($event)"
          (clearClick)="batch.set('')"
          (exampleClick)="regenerate()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="batch()" (input)="batch.set($any($event.target).value)" placeholder="Paste any password on first line to test strength or regenerate..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Entropy & Strength Report (First Line)"
          mode="output"
          [text]="reportText()"
          [hasContent]="!!reportText()"
          [valid]="strength().rating === 'Strong' || strength().rating === 'Very Strong'"
          [validLabel]="strength().rating + ' · ' + strength().entropyBits + ' bits'"
          [showOutputActions]="!!batch()"
          [outputPayload]="batch()"
          downloadFilename="passwords.txt"
          shareTool="password-tool">
          <div style="padding:14px; display:flex; flex-direction:column; gap:8px; font-size:var(--dt-font-sm);">
            <div>Rating: <strong>{{ strength().rating }}</strong> ({{ strength().entropyBits }} entropy bits, pool {{ strength().poolSize }})</div>
            @if (strength().feedback.length) {
              <ul style="margin:0; padding-left:18px; color:var(--dt-text-muted); font-size:var(--dt-font-xs);">
                @for (tip of strength().feedback; track tip) { <li>{{ tip }}</li> }
              </ul>
            } @else {
              <div style="color:var(--dt-success); font-size:var(--dt-font-xs); font-weight:600;">Meets high-entropy best practices.</div>
            }
            <pre class="code-output" style="border-top:1px solid var(--dt-border); padding-top:8px;">{{ batch() }}</pre>
          </div>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class PasswordTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly kind = signal<'password' | 'passphrase'>('password');
  readonly length = signal(20);
  readonly symbols = signal(true);
  readonly batch = signal('');

  readonly primaryLine = computed(() => (this.batch().split(/\r?\n/)[0] ?? ''));
  readonly strength = computed(() => analyzePasswordStrength(this.primaryLine()));
  readonly reportText = computed(() => {
    const s = this.strength();
    return `Password: ${this.primaryLine()}\nRating: ${s.rating}\nEntropy: ${s.entropyBits} bits\nLength: ${s.length}`;
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('password-tool');
    if (handed !== null && handed.trim()) {
      this.batch.set(handed);
      return;
    }
    const shared = readShareState<{ batch?: string; kind?: 'password' | 'passphrase'; length?: number }>();
    if (shared?.kind) this.kind.set(shared.kind);
    if (typeof shared?.length === 'number') this.length.set(shared.length);
    if (typeof shared?.batch === 'string' && shared.batch) {
      this.batch.set(shared.batch);
      return;
    }
    this.regenerate();
  }

  setKind(next: 'password' | 'passphrase'): void {
    if (this.kind() === next) return;
    this.kind.set(next);
    this.length.set(next === 'password' ? 20 : 5);
    this.regenerate();
  }

  regenerate(): void {
    const list = Array.from({ length: 5 }, () =>
      this.kind() === 'password'
        ? generateCryptoPassword({ length: Math.max(4, Math.min(64, this.length())), upper: true, lower: true, digits: true, symbols: this.symbols() })
        : generatePassphrase(Math.max(3, Math.min(12, Math.round(this.length()))), '-')
    );
    this.batch.set(list.join('\n'));
  }
}
