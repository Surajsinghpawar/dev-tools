import { Component, computed, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../shared/editor-panel';
import { ToolShellComponent } from '../shared/tool-shell';
import { buildCssBoxShadow, buildCssGradient, pxToRem, remToPx } from './css-studio.util';

@Component({
  selector: 'app-css-studio',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="css-studio" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="resetSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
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
        <label class="field-label"><span>Start</span><input type="color" [value]="color1()" (input)="color1.set($any($event.target).value)" /></label>
        <label class="field-label"><span>End</span><input type="color" [value]="color2()" (input)="color2.set($any($event.target).value)" /></label>
        <label class="field-label"><span>Root px</span><input type="number" min="8" max="32" class="text-input" style="width:68px;" [value]="rootPx()" (input)="rootPx.set(+$any($event.target).value || 16)" /></label>
        <label class="field-label"><span>px</span><input type="number" class="text-input" style="width:74px;" [value]="pxVal()" (input)="onPxInput(+$any($event.target).value)" /></label>
        <label class="field-label"><span>rem</span><input type="number" step="0.0625" class="text-input" style="width:78px;" [value]="remVal()" (input)="onRemInput(+$any($event.target).value)" /></label>
      </ng-container>

      <div class="dt-workspace-grid">
        <div class="card" style="padding:18px; border:1px solid var(--dt-border); border-radius:var(--dt-radius-card); background:var(--dt-surface); display:flex; flex-direction:column; gap:14px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:8px;">
            <label class="field-label"><span>Shadow X</span><input type="number" class="text-input" [value]="shadowX()" (input)="shadowX.set(+$any($event.target).value || 0)" /></label>
            <label class="field-label"><span>Shadow Y</span><input type="number" class="text-input" [value]="shadowY()" (input)="shadowY.set(+$any($event.target).value || 0)" /></label>
            <label class="field-label"><span>Blur</span><input type="number" min="0" class="text-input" [value]="shadowBlur()" (input)="shadowBlur.set(+$any($event.target).value || 0)" /></label>
            <label class="field-label"><span>Spread</span><input type="number" class="text-input" [value]="shadowSpread()" (input)="shadowSpread.set(+$any($event.target).value || 0)" /></label>
          </div>

          <div style="padding:28px; border-radius:var(--dt-radius-md); background:var(--dt-surface-2); display:grid; place-items:center;">
            <div [style.background]="gradientCss()" [style.box-shadow]="shadowCss()" style="width:220px; height:120px; border-radius:14px; display:grid; place-items:center; color:#ffffff; font-weight:700; font-size:14px;">
              Preview ({{ pxVal() }}px = {{ remVal() }}rem)
            </div>
          </div>
        </div>

        <app-editor-panel
          title="Generated CSS Variables & px ↔ rem Table"
          mode="output"
          [text]="cssOutput()"
          [hasContent]="true"
          [valid]="true"
          validLabel="CSS Ready"
          [showOutputActions]="true"
          [outputPayload]="cssOutput()"
          downloadFilename="styles-studio.css"
          shareTool="css-studio">
          <pre class="code-output">{{ cssOutput() }}</pre>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class CssStudioTool {
  readonly gradType = signal<'linear' | 'radial'>('linear');
  readonly angle = signal(135);
  readonly color1 = signal('#6366f1');
  readonly color2 = signal('#06b6d4');
  readonly shadowX = signal(0);
  readonly shadowY = signal(12);
  readonly shadowBlur = signal(28);
  readonly shadowSpread = signal(-6);
  readonly rootPx = signal(16);
  readonly pxVal = signal(24);
  readonly remVal = signal(1.5);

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

  readonly cssOutput = computed(() => {
    const scale = [12, 14, 16, 18, 20, 24, 32].map(p => `  --space-${p}: ${pxToRem(p, this.rootPx())}rem; /* ${p}px */`);
    return [
      '.surface-accent {',
      `  background: ${this.gradientCss()};`,
      `  box-shadow: ${this.shadowCss()};`,
      `  font-size: ${this.remVal()}rem; /* ${this.pxVal()}px @ ${this.rootPx()}px root */`,
      '}',
      '',
      ':root {',
      ...scale,
      '}',
    ].join('\n');
  });

  onPxInput(px: number): void {
    this.pxVal.set(px);
    this.remVal.set(pxToRem(px, this.rootPx()));
  }

  onRemInput(rem: number): void {
    this.remVal.set(rem);
    this.pxVal.set(remToPx(rem, this.rootPx()));
  }

  resetSample(): void {
    this.gradType.set('linear');
    this.angle.set(135);
    this.color1.set('#6366f1');
    this.color2.set('#06b6d4');
    this.shadowX.set(0);
    this.shadowY.set(12);
    this.shadowBlur.set(28);
    this.shadowSpread.set(-6);
    this.onPxInput(18);
  }
}
