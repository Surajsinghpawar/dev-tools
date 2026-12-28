import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { SQL_DIALECTS, SqlDialect } from '../sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-dialect-selector';
import { SqlDialectService } from '../sql-dialect.service';
import { buildTypeComparisonSnippet, filterSqlTypeMatrix, SQL_TYPE_MATRIX, SqlTypeRow } from './sql-type-mapper.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sql-type-mapper',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent, SqlDialectSelectorComponent],
  template: `
    <app-tool-shell toolPath="sql-type-mapper" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="resetSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <app-sql-dialect-selector [dialect]="dialect()" (dialectChange)="setDialect($event)" />

        <label class="dt-toggle">
          <input type="checkbox" [checked]="nullable()" (change)="nullable.set(!nullable())" />
          <span class="dt-toggle-track"></span>
          <span class="dt-toggle-label">Nullable</span>
        </label>

        <input
          type="search"
          class="text-input"
          [value]="query()"
          (input)="query.set($any($event.target).value)"
          placeholder="Filter SQL, C#, TS type (e.g. UUID, UNIQUEIDENTIFIER, DateOnly)..."
          aria-label="Filter data types"
          style="min-width: 240px; max-width: 100%; flex: 1 1 240px;" />
      </ng-container>

      <div class="dt-workspace-grid">
        <div class="card" style="overflow:auto; border:1px solid var(--dt-border); border-radius:var(--dt-radius-card); background:var(--dt-surface);">
          <table style="width:100%; border-collapse:collapse; font-size:var(--dt-font-xs);">
            <thead>
              <tr style="background:var(--dt-surface-2); border-bottom:1px solid var(--dt-border); text-align:left;">
                <th style="padding:8px 10px;">Type</th>
                <th style="padding:8px 10px;">{{ dialectLabel() }}</th>
                <th style="padding:8px 10px;">C#</th>
                <th style="padding:8px 10px;">TypeScript</th>
              </tr>
            </thead>
            <tbody>
              @for (row of filteredRows(); track row.logicalName) {
                <tr
                  (click)="selected.set(row)"
                  [style.background]="selected().logicalName === row.logicalName ? 'var(--dt-accent-soft)' : 'transparent'"
                  style="border-bottom:1px solid var(--dt-border); cursor:pointer;">
                  <td style="padding:8px 10px; font-weight:600; color:var(--dt-text);">{{ row.logicalName }}</td>
                  <td style="padding:8px 10px; font-family:var(--dt-code-font); color:var(--dt-accent-text);">{{ row.dialects[dialect()] }}</td>
                  <td style="padding:8px 10px; font-family:var(--dt-code-font);">{{ nullable() ? row.csharpNullable : row.csharp }}</td>
                  <td style="padding:8px 10px; font-family:var(--dt-code-font);">{{ nullable() ? row.tsNullable : row.typescript }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-editor-panel
          [title]="selected().logicalName + ' · Snippet & Notes'"
          mode="output"
          [text]="snippet()"
          [hasContent]="!!snippet()"
          [valid]="true"
          validLabel="Mapped"
          [infoLabel]="selected().category"
          [showOutputActions]="true"
          [outputPayload]="snippet()"
          downloadFilename="type-mapping.txt"
          shareTool="sql-type-mapper"
          [shareState]="{ dialect: dialect(), nullable: nullable(), query: query() }">
          <pre class="code-output">{{ snippet() }}</pre>
          <div style="padding:10px 14px; border-top:1px solid var(--dt-border); font-size:var(--dt-font-xs); color:var(--dt-text-muted); background:var(--dt-surface-2);">
            <strong>Notes:</strong> {{ selected().notes }}
          </div>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class SqlTypeMapperTool implements OnInit {
  private readonly dialectService = inject(SqlDialectService);
  private readonly handoff = inject(ToolHandoffService);
  readonly dialect = signal<SqlDialect>(this.dialectService.dialect());
  readonly nullable = signal(false);
  readonly query = signal('');
  readonly selected = signal<SqlTypeRow>(SQL_TYPE_MATRIX[0]);

  readonly dialectLabel = computed(() => SQL_DIALECTS.find(d => d.id === this.dialect())?.label ?? this.dialect());
  readonly filteredRows = computed(() => filterSqlTypeMatrix(this.query()));
  readonly snippet = computed(() => buildTypeComparisonSnippet(this.selected(), this.dialect(), this.nullable()));

  ngOnInit(): void {
    const handed = this.handoff.consume('sql-type-mapper');
    if (handed !== null) {
      const firstLine = handed.trim().split(/\r?\n/)[0]?.slice(0, 60) ?? '';
      if (firstLine) {
        this.query.set(firstLine);
        const matches = filterSqlTypeMatrix(firstLine);
        if (matches[0]) this.selected.set(matches[0]);
      }
      return;
    }
    const shared = readShareState<{ dialect?: SqlDialect; nullable?: boolean; query?: string }>();
    if (shared?.dialect) this.dialect.set(shared.dialect);
    if (typeof shared?.nullable === 'boolean') this.nullable.set(shared.nullable);
    if (typeof shared?.query === 'string') {
      this.query.set(shared.query);
      const matches = filterSqlTypeMatrix(shared.query);
      if (matches[0]) this.selected.set(matches[0]);
    }
  }

  setDialect(d: SqlDialect): void {
    this.dialect.set(d);
    this.dialectService.setDialect(d);
  }

  resetSample(): void {
    this.query.set('');
    this.nullable.set(true);
    this.selected.set(SQL_TYPE_MATRIX.find(r => r.logicalName.includes('UUID')) ?? SQL_TYPE_MATRIX[0]);
  }
}
