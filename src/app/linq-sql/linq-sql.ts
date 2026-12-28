import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { StackPreferencesService } from '../shared/stack-preferences';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import {
  convertLinqSql,
  LinqSqlDialect,
  LinqSqlDirection,
  SAMPLE_LINQ,
  SAMPLE_SQL_FOR_LINQ,
} from './linq-sql.util';

@Component({
  selector: 'app-linq-sql',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tool-shell toolPath="linq-sql" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="swap()">
          <mat-icon>swap_horiz</mat-icon> Swap Direction
        </button>
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="Translation direction">
          <button type="button" role="radio" [attr.aria-checked]="direction() === 'linq-to-sql'" class="seg-btn" [class.active]="direction() === 'linq-to-sql'" (click)="setDirection('linq-to-sql')">LINQ → SQL</button>
          <button type="button" role="radio" [attr.aria-checked]="direction() === 'sql-to-linq'" class="seg-btn" [class.active]="direction() === 'sql-to-linq'" (click)="setDirection('sql-to-linq')">SQL → LINQ</button>
        </div>

        <div class="seg-group" role="radiogroup" aria-label="SQL dialect">
          @for (d of visibleDialects(); track d.id) {
            <button type="button" role="radio" [attr.aria-checked]="dialect() === d.id" class="seg-btn" [class.active]="dialect() === d.id" (click)="dialect.set(d.id)">{{ d.label }}</button>
          }
        </div>
        @if (canExpandDialects()) {
          <button type="button" class="dt-btn-ghost" (click)="showAllDialects.set(!showAllDialects())">
            {{ showAllDialects() ? 'Stack only' : '+ All (4)' }}
          </button>
        }
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          [title]="direction() === 'linq-to-sql' ? 'EF Core / LINQ Query (C#)' : 'SQL SELECT Query'"
          mode="input"
          [text]="input()"
          [hasContent]="!!input()"
          [valid]="true"
          [validLabel]="direction() === 'linq-to-sql' ? 'C# LINQ' : 'SQL'"
          [showPaste]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="updateInput($event)"
          (clearClick)="updateInput('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" [value]="input()" (input)="updateInput($any($event.target).value)" [placeholder]="direction() === 'linq-to-sql' ? 'db.Orders.Where(o => o.Total > 100).ToListAsync()' : 'SELECT Id, Total FROM Orders WHERE Total > 100;'" aria-label="LINQ or SQL input"></textarea>
        </app-editor-panel>

        <app-editor-panel
          [title]="direction() === 'linq-to-sql' ? 'Generated SQL + EF Performance Warnings' : 'Generated C# EF Core LINQ'"
          mode="output"
          [text]="res().output"
          [hasContent]="!!res().output"
          [valid]="res().warnings.length === 0"
          [validLabel]="res().warnings.length ? res().warnings.length + ' warning(s)' : 'Clean'"
          [showOutputActions]="!!res().output"
          [outputPayload]="res().output"
          [downloadFilename]="direction() === 'linq-to-sql' ? 'query.sql' : 'Query.cs'"
          shareTool="linq-sql"
          [shareState]="{ input: input(), direction: direction(), dialect: dialect() }">
          <pre class="code-output">@for (tok of res().output | syntaxHighlight:(direction() === 'linq-to-sql' ? 'sql' : 'csharp'); track $index) {<span [class]="'syntax-' + tok.type">{{ tok.text }}</span>}</pre>
          @if (res().warnings.length || res().notes.length) {
            <div class="linq-notes-box">
              @for (w of res().warnings; track w) {
                <div class="linq-warn">⚠ {{ w }}</div>
              }
              @for (n of res().notes; track n) {
                <div class="linq-note">ℹ {{ n }}</div>
              }
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
  styles: [`
    .linq-notes-box { border-top: 1px solid var(--dt-border); padding: 8px 12px; display: flex; flex-direction: column; gap: 5px; font-size: var(--dt-font-xs); }
    .linq-warn { color: var(--dt-warning); font-weight: 600; }
    .linq-note { color: var(--dt-text-muted); }
  `],
})
export class LinqSqlTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly stackPrefs = inject(StackPreferencesService);
  readonly allDialects: ReadonlyArray<{ id: LinqSqlDialect; label: string }> = [
    { id: 'tsql', label: 'SQL Server' },
    { id: 'postgres', label: 'PostgreSQL' },
    { id: 'mysql', label: 'MySQL' },
    { id: 'sqlite', label: 'SQLite' },
  ];
  readonly showAllDialects = signal(false);
  readonly direction = signal<LinqSqlDirection>('linq-to-sql');
  readonly dialect = signal<LinqSqlDialect>(this.stackPrefs.pickAllowedDialect('tsql', ['tsql', 'postgres', 'mysql', 'sqlite']));
  readonly visibleDialects = computed(() => {
    if (this.showAllDialects()) return this.allDialects;
    const allowed = this.allDialects.filter(d => this.stackPrefs.isDialectAllowed(d.id) || d.id === this.dialect());
    return allowed.length > 0 ? allowed : this.allDialects;
  });
  readonly canExpandDialects = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.allDialects.some(d => !this.stackPrefs.isDialectAllowed(d.id))
  );
  readonly input = signal('');
  readonly res = computed(() => convertLinqSql(this.input(), this.direction(), this.dialect()));

  ngOnInit(): void {
    const handed = this.handoff.consume('linq-sql');
    if (handed) {
      if (/^\s*SELECT\b/i.test(handed)) this.direction.set('sql-to-linq');
      this.updateInput(handed);
      return;
    }
    const shared = readShareState<{ input?: string; direction?: LinqSqlDirection; dialect?: LinqSqlDialect }>();
    if (shared?.direction) this.direction.set(shared.direction);
    if (shared?.dialect) this.dialect.set(shared.dialect);
    if (typeof shared?.input === 'string') {
      this.updateInput(shared.input);
      return;
    }
    const draft = readToolDraft('linq-sql');
    if (draft) {
      this.input.set(draft);
      return;
    }
    if (shouldAutoLoadExample('linq-sql')) this.loadSample();
  }

  setDirection(dir: LinqSqlDirection): void {
    this.direction.set(dir);
    if (!this.input().trim() || this.input() === SAMPLE_LINQ || this.input() === SAMPLE_SQL_FOR_LINQ) {
      this.loadSample();
    }
  }

  swap(): void {
    const out = this.res().output;
    if (!out) return;
    this.direction.set(this.direction() === 'linq-to-sql' ? 'sql-to-linq' : 'linq-to-sql');
    this.updateInput(out);
  }

  updateInput(val: string): void {
    this.input.set(val);
    saveToolDraft('linq-sql', val);
  }

  loadSample(): void {
    this.updateInput(this.direction() === 'linq-to-sql' ? SAMPLE_LINQ : SAMPLE_SQL_FOR_LINQ);
  }
}
