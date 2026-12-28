import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { EditorPanelComponent } from '../shared/editor-panel';
import { HandoffTarget, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { downloadZipBundle } from '../shared/zip.util';
import {
  buildCssBoxShadow,
  buildCssGradient,
  buildCssStudioTokenBundle,
  pxToRem,
  remToPx,
  tintHexForDark,
} from './css-studio.util';

@Component({
  selector: 'app-css-studio',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  styleUrl: '../svg-optimizer/_svg-design-system.scss',
  styles: [`
    @media (max-width: 640px) {
      input[type='color'] { min-height: var(--dt-touch-min); min-width: var(--dt-touch-min); }
    }
  `],
  template: `
    <app-tool-shell toolPath="css-studio" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="resetSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
        <button type="button" class="dt-btn-secondary" (click)="sendTokensToSvgStudio()" title="Push CSS tokens straight into SVG Design System Studio">
          <mat-icon>draw</mat-icon> Send to SVG Library
        </button>
        <button type="button" class="dt-btn-primary" (click)="downloadTokensZip()" title="Download tokens.css and tokens.json as a ZIP kit">
          <mat-icon>folder_zip</mat-icon> Export Kit .zip
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="Gradient shape">
          <button type="button" role="radio" [attr.aria-checked]="gradType() === 'linear'" class="seg-btn" [class.active]="gradType() === 'linear'" (click)="gradType.set('linear')">Linear</button>
          <button type="button" role="radio" [attr.aria-checked]="gradType() === 'radial'" class="seg-btn" [class.active]="gradType() === 'radial'" (click)="gradType.set('radial')">Radial</button>
        </div>
        @if (gradType() === 'linear') {
          <label class="field-label"><span>Angle</span><input type="number" class="text-input" style="width:72px;" [value]="angle()" (input)="angle.set(+$any($event.target).value || 0)" /></label>
        }
        <label class="field-label"><span>Primary</span><input type="color" aria-label="Primary accent color" [value]="color1()" (input)="color1.set($any($event.target).value)" /></label>
        <label class="field-label"><span>Secondary</span><input type="color" aria-label="Secondary accent color" [value]="color2()" (input)="color2.set($any($event.target).value)" /></label>
        <label class="field-label"><span>Root px</span><input type="number" min="8" max="32" class="text-input" style="width:68px;" [value]="rootPx()" (input)="rootPx.set(+$any($event.target).value || 16)" /></label>
        <label class="field-label"><span>px</span><input type="number" class="text-input" style="width:74px;" [value]="pxVal()" (input)="onPxInput(+$any($event.target).value)" /></label>
        <label class="field-label"><span>rem</span><input type="number" step="0.0625" class="text-input" style="width:78px;" [value]="remVal()" (input)="onRemInput(+$any($event.target).value)" /></label>
      </ng-container>

      <div class="dt-workspace-grid">
        <div class="svg-ds-card">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(112px, 1fr)); gap:8px;">
            <label class="field-label"><span>Shadow X</span><input type="number" class="text-input" [value]="shadowX()" (input)="shadowX.set(+$any($event.target).value || 0)" /></label>
            <label class="field-label"><span>Shadow Y</span><input type="number" class="text-input" [value]="shadowY()" (input)="shadowY.set(+$any($event.target).value || 0)" /></label>
            <label class="field-label"><span>Blur</span><input type="number" min="0" class="text-input" [value]="shadowBlur()" (input)="shadowBlur.set(+$any($event.target).value || 0)" /></label>
            <label class="field-label"><span>Spread</span><input type="number" class="text-input" [value]="shadowSpread()" (input)="shadowSpread.set(+$any($event.target).value || 0)" /></label>
            <label class="field-label"><span>Light Bg</span><input type="color" aria-label="Light surface background" [value]="lightSurface()" (input)="lightSurface.set($any($event.target).value)" /></label>
            <label class="field-label"><span>Dark Bg</span><input type="color" aria-label="Dark surface background" [value]="darkSurface()" (input)="darkSurface.set($any($event.target).value)" /></label>
          </div>

          <div class="svg-ds-theme-split">
            <div class="svg-ds-surface light" [style.background]="lightSurface()" [style.color]="lightInk()">
              <strong style="font-size:var(--dt-font-xs)">Light Surface (:root)</strong>
              <div [style.background]="gradientCss()" [style.box-shadow]="shadowCss()" style="padding:14px 10px; border-radius:10px; color:#ffffff; font-weight:700; font-size:12px; text-align:center;">
                {{ pxVal() }}px = {{ remVal() }}rem
              </div>
              <div style="display:flex; align-items:center; gap:8px; font-size:var(--dt-font-xs);">
                <span style="width:14px;height:14px;border-radius:4px;display:inline-block" [style.background]="color1()"></span>
                <code>{{ color1() }}</code>
                <span style="width:14px;height:14px;border-radius:4px;display:inline-block" [style.background]="color2()"></span>
                <code>{{ color2() }}</code>
              </div>
            </div>

            <div class="svg-ds-surface dark" [style.background]="darkSurface()" [style.color]="darkInk()">
              <strong style="font-size:var(--dt-font-xs)">Dark Surface (.dark-theme)</strong>
              <div [style.background]="gradientCss()" [style.box-shadow]="shadowCss()" style="padding:14px 10px; border-radius:10px; color:#ffffff; font-weight:700; font-size:12px; text-align:center;">
                {{ pxVal() }}px = {{ remVal() }}rem
              </div>
              <div style="display:flex; align-items:center; gap:8px; font-size:var(--dt-font-xs);">
                <span style="width:14px;height:14px;border-radius:4px;display:inline-block" [style.background]="darkPrimary()"></span>
                <code>{{ darkPrimary() }}</code>
                <span style="width:14px;height:14px;border-radius:4px;display:inline-block" [style.background]="darkAccent()"></span>
                <code>{{ darkAccent() }}</code>
              </div>
            </div>
          </div>
        </div>

        <app-editor-panel
          title="Generated Theme Tokens, CSS & Scale"
          mode="output"
          [text]="activeOutput()"
          [hasContent]="true"
          [valid]="true"
          [validLabel]="outputTab() === 'css' ? 'tokens.css Ready' : 'tokens.json Ready'"
          [showOutputActions]="true"
          [outputPayload]="activeOutput()"
          [downloadFilename]="outputTab() === 'css' ? 'tokens.css' : 'tokens.json'"
          shareTool="css-studio"
          [targets]="sendTargets">
          <div panelMeta class="seg-group" role="tablist" aria-label="Token output format">
            <button type="button" role="tab" class="seg-btn" [attr.aria-selected]="outputTab() === 'css'" [class.active]="outputTab() === 'css'" (click)="outputTab.set('css')">tokens.css</button>
            <button type="button" role="tab" class="seg-btn" [attr.aria-selected]="outputTab() === 'json'" [class.active]="outputTab() === 'json'" (click)="outputTab.set('json')">tokens.json</button>
          </div>
          <pre class="code-output">{{ activeOutput() }}</pre>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class CssStudioTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);

  readonly outputTab = signal<'css' | 'json'>('css');
  readonly gradType = signal<'linear' | 'radial'>('linear');
  readonly angle = signal(135);
  readonly color1 = signal('#6366f1');
  readonly color2 = signal('#06b6d4');
  readonly lightSurface = signal('#ffffff');
  readonly lightInk = signal('#0f172a');
  readonly darkSurface = signal('#0f172a');
  readonly darkInk = signal('#e2e8f0');
  readonly shadowX = signal(0);
  readonly shadowY = signal(12);
  readonly shadowBlur = signal(28);
  readonly shadowSpread = signal(-6);
  readonly rootPx = signal(16);
  readonly pxVal = signal(24);
  readonly remVal = signal(1.5);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'svg-optimizer', label: 'SVG Token Library', icon: 'draw' },
    { path: 'color-contrast', label: 'Color Contrast', icon: 'contrast' },
    { path: 'converter', label: 'Key Converter', icon: 'swap_horiz' },
  ];

  readonly darkPrimary = computed(() => tintHexForDark(this.color1(), 0.28));
  readonly darkAccent = computed(() => tintHexForDark(this.color2(), 0.24));

  readonly gradientCss = computed(() => buildCssGradient({
    gradType: this.gradType(),
    angle: this.angle(),
    color1: this.color1(),
    color2: this.color2(),
  }));

  readonly shadowCss = computed(() => buildCssBoxShadow({
    shadowX: this.shadowX(),
    shadowY: this.shadowY(),
    shadowBlur: this.shadowBlur(),
    shadowSpread: this.shadowSpread(),
    shadowOpacity: 0.28,
  }));

  readonly tokenBundle = computed(() => buildCssStudioTokenBundle({
    gradType: this.gradType(),
    angle: this.angle(),
    color1: this.color1(),
    color2: this.color2(),
    lightSurface: this.lightSurface(),
    lightInk: this.lightInk(),
    darkSurface: this.darkSurface(),
    darkInk: this.darkInk(),
    shadowX: this.shadowX(),
    shadowY: this.shadowY(),
    shadowBlur: this.shadowBlur(),
    shadowSpread: this.shadowSpread(),
    shadowOpacity: 0.28,
    rootPx: this.rootPx(),
    pxVal: this.pxVal(),
    remVal: this.remVal(),
  }));

  readonly cssOutput = computed(() => this.tokenBundle().tokensCss);
  readonly activeOutput = computed(() =>
    this.outputTab() === 'css' ? this.tokenBundle().tokensCss : this.tokenBundle().tokensJson
  );

  ngOnInit(): void {
    const incoming = this.handoff.consume('css-studio');
    if (incoming) {
      const hexMatches = incoming.match(/#[0-9a-f]{6}\b/gi);
      if (hexMatches?.[0]) this.color1.set(hexMatches[0]);
      if (hexMatches?.[1]) this.color2.set(hexMatches[1]);
    }
  }

  onPxInput(px: number): void {
    this.pxVal.set(px);
    this.remVal.set(pxToRem(px, this.rootPx()));
  }

  onRemInput(rem: number): void {
    this.remVal.set(rem);
    this.pxVal.set(remToPx(rem, this.rootPx()));
  }

  sendTokensToSvgStudio(): void {
    this.handoff.send('svg-optimizer', this.tokenBundle().tokensCss);
  }

  async copyTokensCss(): Promise<void> {
    await copyToClipboard(this.tokenBundle().tokensCss);
  }

  downloadTokensZip(): void {
    downloadZipBundle('css-tokens-kit.zip', [
      { path: 'tokens.css', content: this.tokenBundle().tokensCss },
      { path: 'tokens.json', content: this.tokenBundle().tokensJson },
    ]);
  }

  resetSample(): void {
    this.gradType.set('linear');
    this.angle.set(135);
    this.color1.set('#6366f1');
    this.color2.set('#06b6d4');
    this.lightSurface.set('#ffffff');
    this.darkSurface.set('#0f172a');
    this.shadowX.set(0);
    this.shadowY.set(12);
    this.shadowBlur.set(28);
    this.shadowSpread.set(-6);
    this.onPxInput(18);
  }
}
