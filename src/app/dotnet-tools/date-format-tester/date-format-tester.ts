import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import {
  DATE_TOKEN_REFERENCE,
  formatSampleDateByPattern,
  translateDotnetToAngularDateFormat,
} from './date-format-tester.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-date-format-tester',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="date-format-tester" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadPreset('yyyy-MM-dd HH:mm:ss')">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="group" aria-label="Format presets">
          <button type="button" class="seg-btn" (click)="loadPreset('yyyy-MM-dd HH:mm:ss')">ISO DateTime</button>
          <button type="button" class="seg-btn" (click)="loadPreset('ddd, dd MMM yyyy hh:mm tt')">Readable</button>
          <button type="button" class="seg-btn" (click)="loadPreset('yyyy-MM-ddTHH:mm:ss.fffK')">UTC Precision</button>
        </div>
        <label class="field-label">
          <span>.NET Format</span>
          <input type="text" class="text-input" [value]="dotnetPattern()" (input)="dotnetPattern.set($any($event.target).value)" />
        </label>
        <label class="field-label">
          <span>Sample Date</span>
          <input type="text" class="text-input" [value]="sampleIso()" (input)="sampleIso.set($any($event.target).value)" />
        </label>
      </ng-container>

      <div class="dt-workspace-grid">
        <app-editor-panel
          title=".NET & Angular DatePipe Preview"
          mode="output"
          [text]="codeSnippet()"
          [hasContent]="true"
          [valid]="!dateError()"
          validLabel="Formatted"
          [error]="dateError()"
          [showOutputActions]="true"
          [outputPayload]="codeSnippet()"
          downloadFilename="date-format.txt"
          shareTool="date-format-tester"
          [shareState]="{ dotnetPattern: dotnetPattern(), sampleIso: sampleIso() }">
          <pre class="code-output">{{ codeSnippet() }}</pre>
        </app-editor-panel>

        <div class="card" style="overflow:auto; border:1px solid var(--dt-border); border-radius:var(--dt-radius-card); background:var(--dt-surface);">
          <table style="width:100%; border-collapse:collapse; font-size:var(--dt-font-xs);">
            <thead>
              <tr style="background:var(--dt-surface-2); border-bottom:1px solid var(--dt-border); text-align:left;">
                <th style="padding:8px 10px;">Specifier Meaning</th>
                <th style="padding:8px 10px;">.NET C#</th>
                <th style="padding:8px 10px;">Angular DatePipe</th>
              </tr>
            </thead>
            <tbody>
              @for (row of refRows; track row.meaning) {
                <tr style="border-bottom:1px solid var(--dt-border);">
                  <td style="padding:8px 10px; color:var(--dt-text);">{{ row.meaning }}</td>
                  <td style="padding:8px 10px; font-family:var(--dt-code-font); color:var(--dt-accent-text);">{{ row.dotnet }}</td>
                  <td style="padding:8px 10px; font-family:var(--dt-code-font);">{{ row.angular }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </app-tool-shell>
  `,
})
export class DateFormatTesterTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly refRows = DATE_TOKEN_REFERENCE;
  readonly dotnetPattern = signal('ddd, dd MMM yyyy hh:mm:ss.fff tt zzz');
  readonly sampleIso = signal('2026-04-15T14:07:09.125Z');

  ngOnInit(): void {
    const handed = this.handoff.consume('date-format-tester');
    if (handed !== null) {
      const t = handed.trim();
      const parsed = new Date(t);
      if (!Number.isNaN(parsed.getTime()) && /\d{4}-\d{2}-\d{2}/.test(t)) {
        this.sampleIso.set(t);
      } else if (t) {
        this.dotnetPattern.set(t);
      }
      return;
    }
    const shared = readShareState<{ dotnetPattern?: string; sampleIso?: string }>();
    if (typeof shared?.dotnetPattern === 'string') this.dotnetPattern.set(shared.dotnetPattern);
    if (typeof shared?.sampleIso === 'string') this.sampleIso.set(shared.sampleIso);
  }

  readonly angularPattern = computed(() => translateDotnetToAngularDateFormat(this.dotnetPattern()));
  readonly parsed = computed(() => {
    const d = new Date(this.sampleIso());
    return Number.isNaN(d.getTime()) ? null : d;
  });
  readonly dateError = computed(() => (this.parsed() ? '' : 'Invalid sample date string (use ISO 8601)'));
  readonly codeSnippet = computed(() => {
    const d = this.parsed();
    if (!d) return '';
    const dn = formatSampleDateByPattern(d, this.dotnetPattern(), 'dotnet');
    const ng = formatSampleDateByPattern(d, this.angularPattern(), 'angular');
    return [
      `// .NET C# (.ToString)`,
      `date.ToString(${JSON.stringify(this.dotnetPattern())})  // -> "${dn}"`,
      '',
      `// Angular Template (DatePipe)`,
      `{{ value | date:${JSON.stringify(this.angularPattern())} }}  // -> "${ng}"`,
    ].join('\n');
  });

  loadPreset(pattern: string): void {
    this.dotnetPattern.set(pattern);
  }
}
