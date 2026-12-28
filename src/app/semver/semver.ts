import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { compareSemver, parseSemver, satisfiesSemverRange } from './semver.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-semver',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="semver" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <label class="field-label">
          <span>Version A</span>
          <input type="text" class="text-input" [value]="verA()" (input)="verA.set($any($event.target).value)" />
        </label>
        <label class="field-label">
          <span>Version B</span>
          <input type="text" class="text-input" [value]="verB()" (input)="verB.set($any($event.target).value)" />
        </label>
        <label class="field-label">
          <span>Range (npm / NuGet)</span>
          <input type="text" class="text-input" [value]="range()" (input)="range.set($any($event.target).value)" />
        </label>
      </ng-container>

      <div class="dt-workspace-grid">
        <app-editor-panel
          title="Multi-Version List (one per line)"
          mode="input"
          [text]="listInput()"
          [hasContent]="!!listInput()"
          [valid]="!res().error"
          validLabel="SemVer 2.0"
          (pasteText)="listInput.set($event)"
          (clearClick)="listInput.set('')"
          (exampleClick)="loadSample()">
          <textarea
            class="text-area"
            aria-label="Multi-Version List (one per line)"
            placeholder="1.0.0&#10;2.4.0-rc.2&#10;3.0.0"
            spellcheck="false"
            [value]="listInput()"
            (input)="listInput.set($any($event.target).value)"></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Comparison, Bumps & Sorted List"
          mode="output"
          [text]="combinedOutput()"
          [hasContent]="!!combinedOutput()"
          [error]="res().error"
          [valid]="!res().error"
          validLabel="SemVer 2.0"
          [showOutputActions]="!!combinedOutput()"
          [outputPayload]="combinedOutput()"
          downloadFilename="semver-report.txt"
          shareTool="semver"
          [shareState]="{ verA: verA(), verB: verB(), range: range(), listInput: listInput() }">
          <pre class="code-output">{{ combinedOutput() }}</pre>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class SemverTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly verA = signal('2.4.0-rc.2');
  readonly verB = signal('2.4.0');
  readonly range = signal('^2.2.0');
  readonly listInput = signal('1.0.0\n2.4.0\n2.4.0-rc.2\n2.4.0-alpha.1\n3.0.0');

  ngOnInit(): void {
    const handed = this.handoff.consume('semver');
    if (handed !== null) {
      const lines = handed.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      if (lines.length > 1) {
        this.listInput.set(lines.join('\n'));
        if (parseSemver(lines[0])) this.verA.set(lines[0]);
        if (parseSemver(lines[1])) this.verB.set(lines[1]);
      } else if (lines[0]) {
        const parts = lines[0].split(/\s+/);
        if (parts.length >= 2 && parseSemver(parts[0]) && parseSemver(parts[1])) {
          this.verA.set(parts[0]);
          this.verB.set(parts[1]);
        } else {
          this.verA.set(lines[0]);
        }
      }
      return;
    }
    const shared = readShareState<{ verA?: string; verB?: string; range?: string; listInput?: string }>();
    if (typeof shared?.verA === 'string') this.verA.set(shared.verA);
    if (typeof shared?.verB === 'string') this.verB.set(shared.verB);
    if (typeof shared?.range === 'string') this.range.set(shared.range);
    if (typeof shared?.listInput === 'string') this.listInput.set(shared.listInput);
  }

  readonly res = computed(() => {
    try {
      const cmp = compareSemver(this.verA(), this.verB());
      const rel = cmp === 0 ? '===' : cmp > 0 ? '>' : '<';
      const parsedA = parseSemver(this.verA())!;
      const inRangeA = satisfiesSemverRange(this.verA(), this.range());
      const inRangeB = satisfiesSemverRange(this.verB(), this.range());
      return {
        error: '',
        text: [
          `Comparison: ${this.verA()} ${rel} ${this.verB()}`,
          `Satisfies "${this.range()}": A = ${inRangeA}, B = ${inRangeB}`,
          '',
          `Next bumps from ${this.verA()}:`,
          `  Patch: ${parsedA.major}.${parsedA.minor}.${parsedA.patch + 1}`,
          `  Minor: ${parsedA.major}.${parsedA.minor + 1}.0`,
          `  Major: ${parsedA.major + 1}.0.0`,
        ].join('\n'),
      };
    } catch (e: unknown) {
      return { error: e instanceof Error ? e.message : 'Invalid SemVer 2.0 input', text: '' };
    }
  });
  readonly summary = computed(() => this.res().text);

  readonly sortedOutput = computed(() => {
    const valid = this.listInput().split(/\r?\n/).map(s => s.trim()).filter(s => parseSemver(s));
    return valid.sort((a, b) => compareSemver(b, a)).join('\n');
  });

  readonly combinedOutput = computed(() => {
    const s = this.summary();
    const sorted = this.sortedOutput();
    if (!s && !sorted) return '';
    return sorted ? `${s}\n\nSorted High → Low:\n${sorted}` : s;
  });

  loadSample(): void {
    this.verA.set('22.0.2');
    this.verB.set('22.3.0');
    this.range.set('^22.0.0');
    this.listInput.set('21.9.0\n22.0.0-next.1\n22.0.2\n22.3.0');
  }
}
