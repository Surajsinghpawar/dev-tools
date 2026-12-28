import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FieldSelectComponent } from './field-select';
import type { VisualRuleDiffItem } from './validation-rules-extras.util';
import type {
  RuleDiagnostic,
  RuleFieldDef,
  SavedValidationRuleVersion,
  RuleVersionDiffReport,
} from './validation-rules.util';

@Component({
  selector: 'app-vr-diagnostics-panel',
  standalone: true,
  imports: [FieldSelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="vr-version-diff-box">
      <div class="vr-row between">
        <strong>Version Diff vs Baseline</strong>
        <span class="vr-muted-note">
          {{ versionDiff().breakingCount }} breaking · {{ versionDiff().items.length }} total
        </span>
      </div>
      <div class="vr-row">
        <input class="vr-inline-input" [value]="newVersionName()" (input)="newVersionNameChange.emit($any($event.target).value)" placeholder="Name this version (optional)" aria-label="Saved version name" />
        <button type="button" class="pill-btn" (click)="saveVersion.emit()">Save version</button>
        <select class="vr-ctrl vr-inline-select" [value]="selectedVersionId()" (change)="compareVersion.emit($any($event.target).value)" aria-label="Compare with saved version">
          <option value="">Current baseline</option>
          @for (version of savedVersions(); track version.id) {
            <option [value]="version.id">{{ version.name }} · {{ version.createdAt }}</option>
          }
        </select>
        @if (selectedVersionId()) {
          <button type="button" class="pill-btn" (click)="deleteVersion.emit(selectedVersionId())" aria-label="Delete selected saved version">Delete version</button>
        }
      </div>
      <div class="vr-row">
        <button type="button" class="pill-btn" (click)="captureBaseline.emit()" title="Save current rules as the comparison baseline">
          Set Baseline
        </button>
        <button type="button" class="pill-btn" (click)="loadBaselineJson.emit()" title="Paste older v1 rule JSON to compare">
          Load v1 JSON
        </button>
        <button type="button" class="pill-btn" (click)="openContractDiff.emit()" title="Open baseline & current rule set side-by-side in Contract Diff">
          Contract Diff
        </button>
      </div>
      @if (visualRuleDiff().length > 0) {
        <div class="vr-visual-diff-list">
          @for (vdiff of visualRuleDiff(); track vdiff.id) {
            <div [class]="'vr-diff-item vr-vdiff-' + vdiff.status">
              <span class="vr-diag-badge">{{ vdiff.status.toUpperCase() }}</span>
              <div class="vr-diff-copy">
                <strong>{{ vdiff.title }}</strong>
                <span>{{ vdiff.detail }}</span>
              </div>
            </div>
          }
        </div>
      }
      @for (item of versionDiff().items; track item.id) {
        <div [class]="'vr-diff-item sev-' + item.severity">
          <span class="vr-diag-badge">{{ item.severity.toUpperCase() }}</span>
          <div class="vr-diff-copy">
            <strong>{{ item.title }}</strong>
            <span>{{ item.detail }}</span>
          </div>
        </div>
      } @empty {
        <div class="vr-muted-note">Matches baseline "{{ versionDiff().baseName }}" with 0 breaking changes.</div>
      }
    </div>

    @if (diagnosticsCount() > 0) {
      <div class="seg-group" role="group" aria-label="Filter diagnostics by severity">
        <button type="button" class="seg-btn" [class.active]="severityFilter() === 'all'" (click)="severityFilterChange.emit('all')">
          All ({{ severityCounts().all }})
        </button>
        <button type="button" class="seg-btn" [class.active]="severityFilter() === 'error'" (click)="severityFilterChange.emit('error')">
          Errors ({{ severityCounts().error }})
        </button>
        <button type="button" class="seg-btn" [class.active]="severityFilter() === 'warning'" (click)="severityFilterChange.emit('warning')">
          Warnings ({{ severityCounts().warning }})
        </button>
      </div>
    }

    <div class="vr-diag-list">
      @for (diag of filteredDiagnostics(); track diag.id) {
        <div [class]="'vr-diag-card sev-' + diag.severity">
          <div class="vr-diag-head">
            <span class="vr-diag-badge">{{ diag.severity.toUpperCase() }}</span>
            <strong>{{ diag.title }}</strong>
          </div>
          <p>{{ diag.detail }}</p>
          @if (diag.suggestedFix) {
            <p class="vr-diag-suggestion"><strong>Suggested fix:</strong> {{ diag.suggestedFix }}</p>
          } @else if (diag.kind === 'contradiction') {
            <p class="vr-diag-suggestion"><strong>Suggested fix:</strong> Make the conditions mutually exclusive, adjust rule priority, or mute one effect if it should not apply.</p>
          }
          <div class="vr-row">
            @if (diag.nodeIds.length > 0) {
              <button type="button" class="pill-btn" (click)="jumpToNode.emit(diag.nodeIds[0])">
                Jump to Block
              </button>
            }
            @if (diag.kind === 'unconnected' && diag.nodeIds.length > 0) {
              <button type="button" class="pill-btn" (click)="removeOrphan.emit(diag.nodeIds[0])">
                Remove Orphan
              </button>
            }
            @if (diag.kind === 'contradiction' && diag.nodeIds.length > 0) {
              <button type="button" class="pill-btn" (click)="muteConflict.emit(diag)">
                Mute Conflicting
              </button>
            }
            @if (diag.kind === 'uncovered-rule' && diag.nodeIds.length > 0) {
              <button type="button" class="pill-btn" (click)="jumpToNode.emit(diag.nodeIds[0])">Review Conditions</button>
              <button type="button" class="pill-btn" (click)="openLiveTest.emit(diag.nodeIds[0])">Open Live Test</button>
            }
            @if (diag.kind === 'unmapped-field' && diag.fieldIds.length > 0 && fields().length > 0) {
              <app-field-select
                [fields]="fields()"
                [value]="getRemapTarget()(diag)"
                [compact]="true"
                ariaLabel="Select replacement field"
                (valueChange)="setRemapTarget.emit({ diagId: diag.id, fieldId: $event })" />
              <button
                type="button"
                class="pill-btn"
                (click)="remapField.emit({ fromFieldId: diag.fieldIds[0], toFieldId: getRemapTarget()(diag) })">
                Remap Field
              </button>
            }
          </div>
        </div>
      } @empty {
        <div class="vr-muted-note">No conflicts, circular dependencies, or unwired blocks found.</div>
      }
    </div>
  `,
})
export class VrDiagnosticsPanelComponent {
  readonly versionDiff = input.required<RuleVersionDiffReport>();
  readonly visualRuleDiff = input<VisualRuleDiffItem[]>([]);
  readonly savedVersions = input<SavedValidationRuleVersion[]>([]);
  readonly newVersionName = input('');
  readonly selectedVersionId = input('');
  readonly diagnosticsCount = input(0);
  readonly severityFilter = input<'all' | 'error' | 'warning'>('all');
  readonly severityCounts = input<{ all: number; error: number; warning: number }>({ all: 0, error: 0, warning: 0 });
  readonly filteredDiagnostics = input<RuleDiagnostic[]>([]);
  readonly fields = input<RuleFieldDef[]>([]);
  readonly getRemapTarget = input.required<(diag: RuleDiagnostic) => string>();

  readonly newVersionNameChange = output<string>();
  readonly saveVersion = output<void>();
  readonly compareVersion = output<string>();
  readonly deleteVersion = output<string>();
  readonly captureBaseline = output<void>();
  readonly loadBaselineJson = output<void>();
  readonly openContractDiff = output<void>();
  readonly severityFilterChange = output<'all' | 'error' | 'warning'>();
  readonly jumpToNode = output<string>();
  readonly removeOrphan = output<string>();
  readonly muteConflict = output<RuleDiagnostic>();
  readonly openLiveTest = output<string>();
  readonly setRemapTarget = output<{ diagId: string; fieldId: string }>();
  readonly remapField = output<{ fromFieldId: string; toFieldId: string }>();
}
