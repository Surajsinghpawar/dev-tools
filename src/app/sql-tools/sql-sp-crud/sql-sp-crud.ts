import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { buildSqlOutputCopyVariants, SqlDialect } from '../sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-dialect-selector';
import { SqlDialectService } from '../sql-dialect.service';
import { generateStoredProcedureCrud, SAMPLE_CRUD_DDL } from './sql-sp-crud.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sql-sp-crud',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent, SqlDialectSelectorComponent],
  template: `
    <app-tool-shell toolPath="sql-sp-crud" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <app-sql-dialect-selector
          [dialect]="dialect()"
          [dialects]="['tsql', 'postgres', 'mysql', 'mariadb', 'oracle']"
          (dialectChange)="setDialect($event)" />
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="CREATE TABLE DDL Input"
          mode="input"
          [text]="ddl()"
          [hasContent]="!!ddl()"
          [error]="error()"
          [valid]="!!output() && !error()"
          validLabel="Parsed DDL"
          emptyHint="Paste CREATE TABLE DDL"
          accept=".sql,.ddl,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="apply($event)"
          (fileLoad)="apply($event.content)"
          (clearClick)="apply('')"
          (exampleClick)="loadSample()">
          <textarea
            class="text-area"
            spellcheck="false" autocomplete="off"
            [value]="ddl()"
            placeholder="Paste CREATE TABLE dbo.Products (...) here..."
            (input)="apply($any($event.target).value)"></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Generated CRUD Stored Procedures"
          mode="output"
          [text]="output()"
          [hasContent]="!!output()"
          [valid]="!!output()"
          validLabel="Generated"
          emptyHint="CRUD procedures appear here"
          [showOutputActions]="!!output()"
          [outputPayload]="output()"
          [copyVariants]="copyVariants"
          downloadFilename="crud-procedures.sql"
          shareTool="sql-sp-crud"
          [shareState]="{ ddl: ddl(), dialect: dialect() }">
          @if (output()) {
            <pre>@for (part of output() | syntaxHighlight:'sql'; track $index) {<span [class]="'syntax-' + part.type">{{ part.text }}</span>}</pre>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>terminal</mat-icon>
              <span>Paste a CREATE TABLE definition on the left to generate Select, Insert, Update, and Delete procedures.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class SqlSpCrudTool implements OnInit {
  private readonly dialectService = inject(SqlDialectService);
  private readonly handoff = inject(ToolHandoffService);
  readonly ddl = signal('');
  readonly dialect = signal<SqlDialect>(this.dialectService.dialect());
  readonly result = computed(() => {
    const raw = this.ddl().trim();
    if (!raw) return { output: '', error: '' };
    try {
      return { output: generateStoredProcedureCrud(raw, this.dialect()), error: '' };
    } catch (e: unknown) {
      return { output: '', error: e instanceof Error ? e.message : 'Invalid CREATE TABLE DDL' };
    }
  });
  readonly output = computed(() => this.result().output);
  readonly error = computed(() => this.result().error);
  readonly copyVariants = buildSqlOutputCopyVariants(() => this.output());

  ngOnInit(): void {
    const handed = this.handoff.consume('sql-sp-crud');
    if (handed !== null) {
      this.apply(handed);
      return;
    }
    const shared = readShareState<{ ddl?: string; dialect?: SqlDialect }>();
    if (shared?.dialect) this.dialect.set(shared.dialect);
    if (typeof shared?.ddl === 'string') {
      this.apply(shared.ddl);
      return;
    }
    if (shouldAutoLoadExample('sql-sp-crud')) this.loadSample();
  }

  setDialect(d: SqlDialect): void {
    this.dialect.set(d);
    this.dialectService.setDialect(d);
  }

  apply(val: string): void {
    this.ddl.set(val);
  }

  loadSample(): void {
    this.apply(SAMPLE_CRUD_DDL);
  }
}
