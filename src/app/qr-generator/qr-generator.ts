import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { generateQrSvg } from './qr-generator.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-qr-generator',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="qr-generator" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="payload.set('https://github.com/')">URL Preset</button>
        <button type="button" class="dt-btn-secondary" (click)="payload.set('WIFI:T:WPA;S:StudioNet;P:correct-horse-battery;;')">Wi-Fi Preset</button>
        <button type="button" class="dt-btn-secondary" [disabled]="!res().data" (click)="downloadPng()" title="Download crisp 512×512 PNG image offline">
          <mat-icon>image</mat-icon>
          <span>Download PNG</span>
        </button>
      </div>

      <ng-container toolOptions>
        <label class="field-label"><span>QR color</span><input type="color" aria-label="QR code foreground color" [value]="darkColor()" (input)="darkColor.set($any($event.target).value)" /></label>
        <label class="field-label"><span>Background</span><input type="color" aria-label="QR code background color" [value]="lightColor()" (input)="lightColor.set($any($event.target).value)" /></label>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="QR Content (URL, Text, Wi-Fi, TOTP URI)"
          mode="input"
          [text]="payload()"
          [hasContent]="!!payload()"
          [error]="res().error"
          [valid]="!!res().data && !res().error"
          [validLabel]="res().data ? ('QR v' + res().data!.version + ' (' + res().data!.size + '×' + res().data!.size + ')') : 'Ready'"
          [showPaste]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="payload.set($event)"
          (clearClick)="payload.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="payload()" (input)="payload.set($any($event.target).value)" placeholder="Enter URL, text, or otpauth:// URI (up to 134 bytes)..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Offline Vector QR Code (SVG)"
          mode="output"
          [text]="res().data?.svg ?? ''"
          [hasContent]="!!res().data"
          [valid]="!!res().data"
          validLabel="100% Client-Side"
          [showOutputActions]="!!res().data"
          [outputPayload]="res().data?.svg ?? ''"
          downloadFilename="qrcode.svg"
          shareTool="qr-generator"
          [shareState]="{ payload: payload(), darkColor: darkColor(), lightColor: lightColor() }">
          @if (res().data; as q) {
            <div class="qr-preview-box">
              <img [src]="q.dataUri" alt="Generated QR code" class="qr-preview-img" />
              <span class="qr-preview-meta">Version {{ q.version }} · {{ q.size }}×{{ q.size }} modules · ECC Level L</span>
            </div>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>qr_code_2</mat-icon>
              <span>Enter text or a URL on the left to render a clean offline vector QR code.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
  styles: [`
    .qr-preview-box { padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; background: var(--dt-surface-2); }
    .qr-preview-img { width: 220px; height: 220px; border-radius: var(--dt-radius-sm); border: 1px solid var(--dt-border); background: var(--dt-primary-fg); }
    .qr-preview-meta { font-size: var(--dt-font-xs); color: var(--dt-text-muted); }
  `],
})
export class QrGeneratorTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly payload = signal('');
  readonly darkColor = signal('#0f172a');
  readonly lightColor = signal('#ffffff');

  readonly res = computed(() => {
    const raw = this.payload().trim();
    if (!raw) return { data: null, error: '' };
    try {
      return {
        data: generateQrSvg(raw, { darkColor: this.darkColor(), lightColor: this.lightColor() }),
        error: '',
      };
    } catch (e: unknown) {
      return { data: null, error: e instanceof Error ? e.message : 'Unable to encode QR payload' };
    }
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('qr-generator');
    if (handed !== null) {
      this.payload.set(handed);
      return;
    }
    const shared = readShareState<{ payload?: string; darkColor?: string; lightColor?: string }>();
    if (typeof shared?.darkColor === 'string') this.darkColor.set(shared.darkColor);
    if (typeof shared?.lightColor === 'string') this.lightColor.set(shared.lightColor);
    if (typeof shared?.payload === 'string') {
      this.payload.set(shared.payload);
      return;
    }
    if (shouldAutoLoadExample('qr-generator')) this.loadSample();
  }

  loadSample(): void {
    this.payload.set('https://angular.dev/overview');
  }

  downloadPng(): void {
    const qr = this.res().data;
    if (!qr || typeof document === 'undefined') return;
    const sizePx = 512;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = sizePx;
      canvas.height = sizePx;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = this.lightColor();
      ctx.fillRect(0, 0, sizePx, sizePx);
      ctx.drawImage(img, 0, 0, sizePx, sizePx);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'qrcode.png';
      a.click();
    };
    img.src = qr.dataUri;
  }
}
