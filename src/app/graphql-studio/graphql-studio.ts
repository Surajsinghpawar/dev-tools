import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../syntax-highlight/syntax-highlight.pipe';
import {
  generateGraphqlOutput,
  GraphqlOutputTarget,
  parseGraphqlSchema,
  SAMPLE_GRAPHQL_QUERY,
  SAMPLE_GRAPHQL_SDL,
  validateGraphqlQuery,
} from './graphql-studio.util';

@Component({
  selector: 'app-graphql-studio',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tool-shell toolPath="graphql-studio" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="formatSdl()">
          <mat-icon>format_align_left</mat-icon> Format SDL
        </button>
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="GraphQL output target">
          <button type="button" role="radio" [attr.aria-checked]="target() === 'typescript'" class="seg-btn" [class.active]="target() === 'typescript'" (click)="target.set('typescript')">TypeScript</button>
          <button type="button" role="radio" [attr.aria-checked]="target() === 'csharp'" class="seg-btn" [class.active]="target() === 'csharp'" (click)="target.set('csharp')">C# Records</button>
          <button type="button" role="radio" [attr.aria-checked]="target() === 'zod'" class="seg-btn" [class.active]="target() === 'zod'" (click)="target.set('zod')">Zod</button>
          <button type="button" role="radio" [attr.aria-checked]="target() === 'mock-json'" class="seg-btn" [class.active]="target() === 'mock-json'" (click)="target.set('mock-json')">Mock JSON</button>
          <button type="button" role="radio" [attr.aria-checked]="target() === 'formatted'" class="seg-btn" [class.active]="target() === 'formatted'" (click)="target.set('formatted')">Format SDL</button>
        </div>
        <span style="font-size:var(--dt-font-xs); color:var(--dt-text-muted); margin-left:auto;">
          {{ parsed().stats.types }} types · {{ parsed().stats.inputs }} inputs · {{ parsed().stats.enums }} enums · {{ parsed().stats.operations }} ops
        </span>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="GraphQL Schema (SDL) & Query"
          mode="input"
          [text]="sdl()"
          [hasContent]="!!sdl()"
          [valid]="allIssues().length === 0"
          [validLabel]="allIssues().length === 0 ? 'Valid SDL' : allIssues().length + ' issue(s)'"
          [showPaste]="true"
          [showUpload]="true"
          uploadAccept=".graphql,.gql,.txt"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="updateSdl($event)"
          (fileLoad)="updateSdl($event.content)"
          (clearClick)="updateSdl(''); query.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" style="min-height:220px; flex:1 1 auto; resize:vertical;" [value]="sdl()" (input)="updateSdl($any($event.target).value)" placeholder="Paste GraphQL SDL (type, input, enum, Query, Mutation)..." aria-label="GraphQL SDL input"></textarea>
          <div style="border-top:1px solid var(--dt-border); padding:10px 12px; background:var(--dt-surface-2); display:flex; flex-direction:column; gap:6px; flex-shrink:0;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <label for="gql-query-input" style="font-size:var(--dt-font-xs); font-weight:700; color:var(--dt-text-muted); text-transform:uppercase; letter-spacing:0.04em;">Query Validation (optional)</label>
              @if (queryIssues().length === 0 && query().trim()) {
                <span style="font-size:var(--dt-font-xs); font-weight:600; color:var(--dt-success);">Query valid</span>
              }
            </div>
            <textarea
              id="gql-query-input"
              spellcheck="false"
              style="width:100%; min-height:110px; margin:0; padding:10px 12px; box-sizing:border-box; background:var(--dt-code-bg); color:var(--dt-code-fg); font-family:var(--dt-code-font); font-size:var(--dt-font-sm); line-height:1.55; border:1px solid var(--dt-border); border-radius:var(--dt-radius-sm); outline:none; resize:vertical; display:block;"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
              placeholder="query GetOrder { order(id: 1) { id } }"
              aria-label="GraphQL query input"></textarea>
            @for (issue of allIssues(); track issue) {
              <div style="font-size:var(--dt-font-xs); color:var(--dt-error); font-weight:600;">{{ issue }}</div>
            }
          </div>
        </app-editor-panel>

        <app-editor-panel
          title="Generated Output"
          mode="output"
          [text]="output()"
          [hasContent]="!!output()"
          [valid]="!!output()"
          [validLabel]="target().toUpperCase()"
          [showOutputActions]="!!output()"
          [outputPayload]="output()"
          [downloadFilename]="downloadName()"
          shareTool="graphql-studio"
          [shareState]="{ sdl: sdl(), query: query(), target: target() }">
          <pre class="code-output">@for (tok of output() | syntaxHighlight:outputLang(); track $index) {<span [class]="'syntax-' + tok.type">{{ tok.text }}</span>}</pre>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class GraphqlStudioTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly sdl = signal('');
  readonly query = signal('');
  readonly target = signal<GraphqlOutputTarget>('typescript');

  readonly parsed = computed(() => parseGraphqlSchema(this.sdl()));
  readonly queryIssues = computed(() => validateGraphqlQuery(this.query(), this.parsed()));
  readonly allIssues = computed(() => [...this.parsed().errors, ...this.queryIssues()]);
  readonly output = computed(() => (this.sdl().trim() ? generateGraphqlOutput(this.sdl(), this.target()) : ''));

  readonly outputLang = computed<SyntaxLanguage>(() => {
    const t = this.target();
    if (t === 'csharp') return 'csharp';
    if (t === 'mock-json') return 'json';
    return 'typescript';
  });

  readonly downloadName = computed(() => {
    const t = this.target();
    if (t === 'csharp') return 'GraphqlModels.cs';
    if (t === 'zod') return 'graphql.zod.ts';
    if (t === 'mock-json') return 'graphql-mock.json';
    if (t === 'formatted') return 'schema.graphql';
    return 'graphql-models.ts';
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('graphql-studio');
    if (handed) {
      this.updateSdl(handed);
      return;
    }
    const shared = readShareState<{ sdl?: string; query?: string; target?: GraphqlOutputTarget }>();
    if (shared?.target) this.target.set(shared.target);
    if (typeof shared?.query === 'string') this.query.set(shared.query);
    if (typeof shared?.sdl === 'string') {
      this.updateSdl(shared.sdl);
      return;
    }
    const draft = readToolDraft('graphql-studio');
    if (draft) {
      this.sdl.set(draft);
      return;
    }
    if (shouldAutoLoadExample('graphql-studio')) this.loadSample();
  }

  updateSdl(value: string): void {
    this.sdl.set(value);
    saveToolDraft('graphql-studio', value);
  }

  formatSdl(): void {
    if (!this.sdl().trim()) return;
    this.updateSdl(generateGraphqlOutput(this.sdl(), 'formatted'));
  }

  loadSample(): void {
    this.updateSdl(SAMPLE_GRAPHQL_SDL);
    this.query.set(SAMPLE_GRAPHQL_QUERY);
  }
}
