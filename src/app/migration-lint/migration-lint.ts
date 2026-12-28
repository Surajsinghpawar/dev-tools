import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { StackPreferencesService } from '../shared/stack-preferences';
import { lintMigrationSql, MigrationDialect, SAMPLE_MIGRATION_SQL } from './migration-lint.util';

@Component({
  selector: 'app-migration-lint',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tool-shell toolPath="migration-lint" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="Target SQL engine">
          @for (d of visibleDialects(); track d.id) {
            <button type="button" role="radio" [attr.aria-checked]="dialect() === d.id" class="seg-btn" [class.active]="dialect() === d.id" (click)="dialect.set(d.id)">{{ d.label }}</button>
          }
        </div>
        @if (canExpandDialects()) {
          <button type="button" class="dt-btn-ghost" (click)="showAllDialects.set(!showAllDialects())">
            {{ showAllDialects() ? 'Stack only' : '+ All (' + dialects.length + ')' }}
          </button>
        }
        <span class="mig-score" [style.color]="report().grade === 'SAFE' ? 'var(--dt-success)' : report().grade === 'CAUTION' ? 'var(--dt-warning)' : 'var(--dt-error)'">
          Score {{ report().score }}/100 · {{ report().grade }}
        </span>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="SQL Migration Script (EF Core / Flyway / Liquibase / Raw SQL)"
          mode="input"
          [text]="sql()"
          [hasContent]="!!sql()"
          [valid]="report().counts.critical === 0"
          [validLabel]="report().findings.length === 0 ? 'Low risk' : report().findings.length + ' finding(s)'"
          [showPaste]="true"
          [showUpload]="true"
          uploadAccept=".sql,.txt"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="updateSql($event)"
          (fileLoad)="updateSql($event.content)"
          (clearClick)="updateSql('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" [value]="sql()" (input)="updateSql($any($event.target).value)" placeholder="Paste ALTER TABLE / CREATE INDEX / DROP migration SQL..." aria-label="SQL migration input"></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Risk Findings & Zero-Downtime Rewrites"
          mode="output"
          [text]="report().reportText"
          [hasContent]="!!sql()"
          [valid]="report().counts.critical === 0"
          [validLabel]="report().counts.critical + ' crit · ' + report().counts.high + ' high · ' + report().counts.medium + ' med'"
          [showOutputActions]="!!sql()"
          [outputPayload]="report().reportText"
          downloadFilename="migration-risk-report.txt"
          shareTool="migration-lint"
          [shareState]="{ sql: sql(), dialect: dialect() }">
          <div class="mig-findings">
            @for (f of report().findings; track f.id) {
              <div class="mig-card"
                   [style.border-left]="'4px solid ' + (f.severity === 'critical' ? 'var(--dt-error)' : f.severity === 'high' ? 'var(--dt-warning)' : 'var(--dt-accent)')">
                <div class="mig-card-head">
                  <strong class="mig-sev">{{ f.severity }}</strong>
                  <span>Line {{ f.line }}</span>
                  <strong>{{ f.title }}</strong>
                </div>
                <code class="mig-snippet">{{ f.snippet }}</code>
                <div>{{ f.detail }}</div>
                <div class="mig-rewrite">Safe: {{ f.safeRewrite }}</div>
              </div>
            } @empty {
              <div class="dt-empty-state">
                <mat-icon>verified</mat-icon>
                <span>No locking or destructive migration risks detected.</span>
              </div>
            }
          </div>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
  styles: [`
    .mig-score { margin-left: auto; font-weight: 700; font-size: var(--dt-font-xs); }
    .mig-findings { display: flex; flex-direction: column; gap: 8px; padding: 12px; }
    .mig-card { padding: 10px; border-radius: var(--dt-radius-md); border: 1px solid var(--dt-border); background: var(--dt-surface-2); display: flex; flex-direction: column; gap: 5px; font-size: var(--dt-font-xs); }
    .mig-card-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .mig-sev { text-transform: uppercase; }
    .mig-snippet { font-family: var(--dt-code-font); color: var(--dt-text-muted); }
    .mig-rewrite { padding: 6px 8px; border-radius: var(--dt-radius-sm); background: var(--dt-surface); border: 1px dashed var(--dt-success-border); color: var(--dt-success); font-family: var(--dt-code-font); white-space: pre-wrap; }
  `],
})
export class MigrationLintTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly stackPrefs = inject(StackPreferencesService);
  readonly showAllDialects = signal(false);
  readonly dialects: Array<{ id: MigrationDialect; label: string }> = [
    { id: 'postgres', label: 'PostgreSQL' },
    { id: 'tsql', label: 'SQL Server' },
    { id: 'mysql', label: 'MySQL' },
    { id: 'oracle', label: 'Oracle' },
    { id: 'sqlite', label: 'SQLite' },
  ];
  readonly dialect = signal<MigrationDialect>(this.stackPrefs.pickAllowedDialect('postgres', ['postgres', 'tsql', 'mysql', 'oracle', 'sqlite']));
  readonly visibleDialects = computed(() => {
    if (this.showAllDialects()) return this.dialects;
    const allowed = this.dialects.filter(d => this.stackPrefs.isDialectAllowed(d.id) || d.id === this.dialect());
    return allowed.length > 0 ? allowed : this.dialects;
  });
  readonly canExpandDialects = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.dialects.some(d => !this.stackPrefs.isDialectAllowed(d.id))
  );
  readonly sql = signal('');
  readonly report = computed(() => lintMigrationSql(this.sql(), this.dialect()));

  ngOnInit(): void {
    const handed = this.handoff.consume('migration-lint');
    if (handed) {
      this.updateSql(handed);
      return;
    }
    const shared = readShareState<{ sql?: string; dialect?: MigrationDialect }>();
    if (shared?.dialect) this.dialect.set(shared.dialect);
    if (typeof shared?.sql === 'string') {
      this.updateSql(shared.sql);
      return;
    }
    const draft = readToolDraft('migration-lint');
    if (draft) {
      this.sql.set(draft);
      return;
    }
    if (shouldAutoLoadExample('migration-lint')) this.loadSample();
  }

  updateSql(val: string): void {
    this.sql.set(val);
    saveToolDraft('migration-lint', val);
  }

  loadSample(): void {
    this.updateSql(SAMPLE_MIGRATION_SQL);
  }
}
