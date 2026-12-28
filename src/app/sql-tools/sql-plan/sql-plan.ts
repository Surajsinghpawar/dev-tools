import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { parseSqlExecutionPlanXml, SAMPLE_SQLPLAN_XML, SqlPlanSummary } from './sql-plan.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sql-plan',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="sql-plan" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample .sqlplan
        </button>
      </div>

      <ng-container toolOptions>
        @if (summary(); as s) {
          <span class="opt-label">Subtree Cost: <strong>{{ s.statementCost }}</strong></span>
          <span class="opt-label">Operators: <strong>{{ s.operators.length }}</strong></span>
          <span class="opt-label">Warnings: <strong>{{ s.warnings.length }}</strong></span>
          <span class="opt-label">Missing Indexes: <strong>{{ s.missingIndexes.length }}</strong></span>
        }
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="SQL Server .sqlplan XML"
          mode="input"
          [text]="rawXml()"
          [hasContent]="!!rawXml()"
          [error]="error()"
          [valid]="!!summary()"
          validLabel="Parsed Plan"
          emptyHint="Paste .sqlplan XML or upload a .sqlplan file"
          accept=".sqlplan,.xml,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="applyXml($event)"
          (fileLoad)="applyXml($event.content)"
          (clearClick)="clear()"
          (exampleClick)="loadSample()">
          <textarea
            class="text-area"
            spellcheck="false" autocomplete="off"
            [value]="rawXml()"
            placeholder="Paste ShowPlanXML (.sqlplan) here..."
            (input)="applyXml($any($event.target).value)"></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Execution Plan Breakdown & Missing Indexes"
          mode="output"
          [text]="reportText()"
          [hasContent]="!!reportText()"
          [valid]="!!summary()"
          validLabel="Analyzed"
          emptyHint="Plan summary appears here"
          [showOutputActions]="!!reportText()"
          [outputPayload]="reportText()"
          downloadFilename="execution-plan-summary.sql"
          shareTool="sql-plan"
          [shareState]="{ rawXml: rawXml() }">
          @if (summary(); as s) {
            <div style="padding:12px 14px; display:flex; flex-direction:column; gap:12px;">
              @for (op of s.operators; track op.nodeId) {
                <div [style.margin-left.px]="op.depth * 14" style="padding:8px 10px; border:1px solid var(--dt-border); border-radius:var(--dt-radius-sm); background:var(--dt-surface-2); font-size:var(--dt-font-xs);">
                  <div style="display:flex; justify-content:space-between; gap:8px; font-weight:700;">
                    <span>#{{ op.nodeId }} {{ op.physicalOp }}</span>
                    <span>Est. rows: {{ op.estimatedRows }} · Subtree cost: {{ op.subtreeCost }}</span>
                  </div>
                  @if (op.objectName) {
                    <div style="color:var(--dt-text-muted); font-family:var(--dt-code-font); margin-top:2px;">{{ op.objectName }}</div>
                  }
                  @if (op.warning) {
                    <div style="color:var(--dt-warning); font-weight:600; margin-top:4px;">{{ op.warning }}</div>
                  }
                </div>
              }
              @if (s.missingIndexes.length) {
                <div>
                  <div style="font-size:var(--dt-font-xs); font-weight:700; margin-bottom:6px;">Suggested Missing Indexes</div>
                  @for (ix of s.missingIndexes; track ix.createSql) {
                    <pre class="code-output" style="padding:10px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); margin:4px 0;">-- Est. Impact: {{ ix.impact }}%
{{ ix.createSql }}</pre>
                  }
                </div>
              }
            </div>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>insights</mat-icon>
              <span>Paste or upload a SQL Server .sqlplan XML file on the left to inspect costly operators and missing indexes.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class SqlPlanTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly rawXml = signal('');
  readonly summary = signal<SqlPlanSummary | null>(null);
  readonly error = signal('');

  readonly reportText = computed(() => {
    const s = this.summary();
    if (!s) return '';
    const lines = [
      `-- Statement: ${s.statementText}`,
      `-- Total Subtree Cost: ${s.statementCost}`,
      '',
      '-- Operators:',
      ...s.operators.map(o => `${'  '.repeat(o.depth)}- [${o.nodeId}] ${o.physicalOp} (${o.objectName || o.logicalOp}) | Rows: ${o.estimatedRows} | Cost: ${o.subtreeCost}${o.warning ? ' | WARN: ' + o.warning : ''}`),
    ];
    if (s.missingIndexes.length) {
      lines.push('', '-- Missing Index Suggestions:');
      for (const m of s.missingIndexes) lines.push(`-- Impact ${m.impact}%`, m.createSql);
    }
    return lines.join('\n');
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('sql-plan');
    if (handed !== null) {
      this.applyXml(handed);
      return;
    }
    const shared = readShareState<{ rawXml?: string }>();
    if (typeof shared?.rawXml === 'string') {
      this.applyXml(shared.rawXml);
      return;
    }
    if (shouldAutoLoadExample('sql-plan')) this.loadSample();
  }

  applyXml(xml: string): void {
    this.rawXml.set(xml);
    if (!xml.trim()) {
      this.summary.set(null);
      this.error.set('');
      return;
    }
    try {
      this.summary.set(parseSqlExecutionPlanXml(xml));
      this.error.set('');
    } catch (e: unknown) {
      this.summary.set(null);
      this.error.set(e instanceof Error ? e.message : 'Unable to parse .sqlplan XML');
    }
  }

  loadSample(): void {
    this.applyXml(SAMPLE_SQLPLAN_XML);
  }

  clear(): void {
    this.applyXml('');
  }
}
