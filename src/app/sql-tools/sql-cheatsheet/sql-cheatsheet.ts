import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { ToolShellComponent } from '../../shared/tool-shell';
import { SQL_DIALECT_MAP, SqlDialect } from '../sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-dialect-selector';
import { SqlDialectService } from '../sql-dialect.service';
import { buildSqlCheatsheetCards } from './sql-cheatsheet.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sql-cheatsheet',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent, SqlDialectSelectorComponent],
  template: `
    <app-tool-shell toolPath="sql-cheatsheet" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="resetSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <app-sql-dialect-selector [dialect]="dialect()" (dialectChange)="setDialect($event)" />
      </ng-container>

      <div class="dt-workspace-grid">
        @for (card of cards(); track card.id) {
          <app-editor-panel
            [title]="card.title"
            mode="output"
            [text]="card.snippet"
            [hasContent]="true"
            [valid]="true"
            [validLabel]="dialectLabel()"
            [infoLabel]="card.summary"
            [showStatusBar]="true"
            [resizable]="false"
            [showOutputActions]="true"
            [outputPayload]="card.snippet"
            [downloadFilename]="card.id + '-' + dialect() + '.sql'">
            <pre class="code-output">{{ card.snippet }}</pre>
          </app-editor-panel>
        }
      </div>
    </app-tool-shell>
  `,
})
export class SqlCheatsheetTool {
  private readonly dialectService = inject(SqlDialectService);
  readonly dialect = signal<SqlDialect>(this.dialectService.dialect());
  readonly dialectLabel = computed(() => SQL_DIALECT_MAP[this.dialect()]?.label ?? this.dialect());
  readonly cards = computed(() => buildSqlCheatsheetCards(this.dialect()));

  setDialect(d: SqlDialect): void {
    this.dialect.set(d);
    this.dialectService.setDialect(d);
  }

  resetSample(): void {
    this.setDialect('tsql');
  }
}
