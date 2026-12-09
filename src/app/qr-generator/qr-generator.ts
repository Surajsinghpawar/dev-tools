import { Component, computed, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { ToolShellComponent } from '../shared/tool-shell';
import { generateQrSvg } from './qr-generator.util';

@Component({
  selector: 'app-qr-generator',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="qr-generator" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="payload.set('https://github.com/')">URL Preset</button>
        <button type="button" class="dt-btn-secondary" (click)="payload.set('WIFI:T:WPA;S:StudioNet;P:correct-horse-battery;;')">Wi-Fi Preset</button>
      </div>

      <ng-container toolOptions>
        <label class="field-label"><span>Dark</span><input type="color" [value]="darkColor()" (input)="darkColor.set($any($event.target).value)" /></label>
        <label class="field-label"><span>Light</span><input type="color" [value]="lightColor()" (input)="lightColor.set($any($event.target).value)" /></label>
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
            <div style="padding:20px; display:flex; flex-direction:column; align-items:center; gap:10px; background:var(--dt-surface-2);">
              <img [src]="q.dataUri" alt="Generated QR code" style="width:220px; height:220px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); background:#ffffff;" />
              <span style="font-size:var(--dt-font-xs); color:var(--dt-text-muted);">Version {{ q.version }} · {{ q.size }}×{{ q.size }} modules · ECC Level L</span>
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
})
export class QrGeneratorTool implements OnInit {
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
    if (shouldAutoLoadExample('qr-generator')) this.loadSample();
  }

  loadSample(): void {
    this.payload.set('https://angular.dev/overview');
  }
}
