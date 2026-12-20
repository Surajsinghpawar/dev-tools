import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  buildGitCommand,
  buildGitignore,
  DEFAULT_GIT_PARAMS,
  DEFAULT_GITIGNORE_STACKS,
  GIT_RECIPES,
  GITIGNORE_STACKS,
  GitRecipeId,
  GitRecipeParams,
  GitStudioTab,
  lintCommitMessage,
  SAMPLE_COMMIT_MSG,
} from './git-studio.util';

@Component({
  selector: 'app-git-studio',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tool-shell toolPath="git-studio" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        @if (tab() === 'commit-lint') {
          <button type="button" class="dt-btn-secondary" (click)="commitMsg.set(sampleCommit)">
            <mat-icon>auto_fix_high</mat-icon> Load Sample
          </button>
        } @else if (tab() === 'gitignore') {
          <button type="button" class="dt-btn-secondary" (click)="downloadGitignore()">
            <mat-icon>download</mat-icon> Download .gitignore
          </button>
        } @else {
          <button type="button" class="dt-btn-secondary" (click)="resetParams()">
            <mat-icon>restart_alt</mat-icon> Reset Inputs
          </button>
        }
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="tablist" aria-label="Git Studio mode">
          <button type="button" role="tab" [attr.aria-selected]="tab() === 'commands'" class="seg-btn" [class.active]="tab() === 'commands'" (click)="tab.set('commands')">Commands</button>
          <button type="button" role="tab" [attr.aria-selected]="tab() === 'commit-lint'" class="seg-btn" [class.active]="tab() === 'commit-lint'" (click)="tab.set('commit-lint')">Commit Lint</button>
          <button type="button" role="tab" [attr.aria-selected]="tab() === 'gitignore'" class="seg-btn" [class.active]="tab() === 'gitignore'" (click)="tab.set('gitignore')">.gitignore</button>
        </div>
      </ng-container>

      @if (tab() === 'commands') {
        <div class="io-row">
          <section class="editor-panel" style="display:flex; flex-direction:column; gap:12px; padding:14px; background:var(--dt-surface); border:1px solid var(--dt-border); border-radius:10px;">
            <div style="font-size:var(--dt-font-xs); font-weight:700; color:var(--dt-text-muted); text-transform:uppercase; letter-spacing:0.04em;">Recipe</div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              @for (r of recipes; track r.id) {
                <button
                  type="button"
                  class="seg-btn"
                  [class.active]="recipeId() === r.id"
                  style="border:1px solid var(--dt-border); border-radius:6px; padding:5px 10px;"
                  (click)="recipeId.set(r.id)">
                  {{ r.label }}
                </button>
              }
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; border-top:1px solid var(--dt-border); padding-top:12px;">
              <label style="display:flex; flex-direction:column; gap:4px; font-size:var(--dt-font-xs); color:var(--dt-text-muted);">
                Branch
                <input style="padding:6px 9px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); background:var(--dt-surface-2); color:var(--dt-text); font-family:var(--dt-code-font); font-size:var(--dt-font-xs);" type="text" [value]="params().branch" (input)="updateParam('branch', $any($event.target).value)" />
              </label>
              <label style="display:flex; flex-direction:column; gap:4px; font-size:var(--dt-font-xs); color:var(--dt-text-muted);">
                Base / Old Branch
                <input style="padding:6px 9px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); background:var(--dt-surface-2); color:var(--dt-text); font-family:var(--dt-code-font); font-size:var(--dt-font-xs);" type="text" [value]="params().baseBranch" (input)="updateParam('baseBranch', $any($event.target).value)" />
              </label>
              <label style="display:flex; flex-direction:column; gap:4px; font-size:var(--dt-font-xs); color:var(--dt-text-muted);">
                Commit Count (N)
                <input style="padding:6px 9px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); background:var(--dt-surface-2); color:var(--dt-text); font-family:var(--dt-code-font); font-size:var(--dt-font-xs);" type="number" min="1" max="100" [value]="params().commitCount" (input)="updateParam('commitCount', +$any($event.target).value)" />
              </label>
              <label style="display:flex; flex-direction:column; gap:4px; font-size:var(--dt-font-xs); color:var(--dt-text-muted);">
                Commit SHA
                <input style="padding:6px 9px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); background:var(--dt-surface-2); color:var(--dt-text); font-family:var(--dt-code-font); font-size:var(--dt-font-xs);" type="text" [value]="params().sha" (input)="updateParam('sha', $any($event.target).value)" />
              </label>
              <label style="display:flex; flex-direction:column; gap:4px; font-size:var(--dt-font-xs); color:var(--dt-text-muted);">
                Tag
                <input style="padding:6px 9px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); background:var(--dt-surface-2); color:var(--dt-text); font-family:var(--dt-code-font); font-size:var(--dt-font-xs);" type="text" [value]="params().tag" (input)="updateParam('tag', $any($event.target).value)" />
              </label>
              <label style="display:flex; flex-direction:column; gap:4px; font-size:var(--dt-font-xs); color:var(--dt-text-muted);">
                Stash Index
                <input style="padding:6px 9px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); background:var(--dt-surface-2); color:var(--dt-text); font-family:var(--dt-code-font); font-size:var(--dt-font-xs);" type="number" min="0" max="50" [value]="params().stashIndex" (input)="updateParam('stashIndex', +$any($event.target).value)" />
              </label>
              <label style="grid-column:1 / -1; display:flex; flex-direction:column; gap:4px; font-size:var(--dt-font-xs); color:var(--dt-text-muted);">
                Commit / Stash / Tag Message
                <input style="padding:6px 9px; border-radius:var(--dt-radius-sm); border:1px solid var(--dt-border); background:var(--dt-surface-2); color:var(--dt-text); font-family:var(--dt-code-font); font-size:var(--dt-font-xs);" type="text" [value]="params().message" (input)="updateParam('message', $any($event.target).value)" />
              </label>
            </div>
          </section>

          <app-editor-panel
            [title]="commandResult().recipe.label"
            mode="output"
            [text]="commandResult().command"
            [hasContent]="!!commandResult().command"
            [valid]="commandResult().safety === 'safe'"
            [validLabel]="commandResult().safety.toUpperCase()"
            [showOutputActions]="true"
            [outputPayload]="commandResult().command"
            downloadFilename="git-command.sh"
            shareTool="git-studio"
            [shareState]="{ tab: tab(), recipeId: recipeId(), params: params() }">
            <pre class="code-output">{{ commandResult().command }}</pre>
            <div style="border-top:1px solid var(--dt-border); padding:10px 12px; display:flex; flex-direction:column; gap:6px; font-size:var(--dt-font-xs);">
              <div style="color:var(--dt-text);">{{ commandResult().summary }}</div>
              <div
                [style.color]="commandResult().safety === 'destructive' ? 'var(--dt-error)' : commandResult().safety === 'caution' ? 'var(--dt-warning)' : 'var(--dt-success)'"
                style="font-weight:600;">
                {{ commandResult().safetyNote }}
              </div>
            </div>
          </app-editor-panel>
        </div>
      } @else if (tab() === 'commit-lint') {
        <div class="io-row">
          <app-editor-panel
            title="Commit Message (Conventional Commits)"
            mode="input"
            [text]="commitMsg()"
            [hasContent]="!!commitMsg()"
            [valid]="lintResult().valid"
            [validLabel]="lintResult().valid ? 'Valid (' + lintResult().score + '/100)' : 'Needs fixes'"
            [showPaste]="true"
            [showClear]="true"
            [showExample]="true"
            (pasteText)="updateCommitMsg($event)"
            (clearClick)="updateCommitMsg('')"
            (exampleClick)="updateCommitMsg(sampleCommit)">
            <textarea
              class="text-area"
              spellcheck="true"
              [value]="commitMsg()"
              (input)="updateCommitMsg($any($event.target).value)"
              placeholder="feat(scope): short imperative summary"
              aria-label="Commit message"></textarea>
          </app-editor-panel>

          <section style="display:flex; flex-direction:column; gap:10px; padding:14px; background:var(--dt-surface); border:1px solid var(--dt-border); border-radius:10px;">
            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
              <span style="padding:3px 9px; border-radius:999px; font-size:var(--dt-font-xs); font-weight:700;"
                [style.background]="lintResult().valid ? 'color-mix(in srgb, var(--dt-success) 16%, transparent)' : 'color-mix(in srgb, var(--dt-error) 16%, transparent)'"
                [style.color]="lintResult().valid ? 'var(--dt-success)' : 'var(--dt-error)'">
                {{ lintResult().valid ? 'PASS' : 'FAIL' }} · {{ lintResult().score }}/100
              </span>
              @if (lintResult().type) {
                <span style="padding:3px 8px; border-radius:6px; border:1px solid var(--dt-border); font-size:var(--dt-font-xs);">type: <strong>{{ lintResult().type }}</strong></span>
              }
              @if (lintResult().scope) {
                <span style="padding:3px 8px; border-radius:6px; border:1px solid var(--dt-border); font-size:var(--dt-font-xs);">scope: <strong>{{ lintResult().scope }}</strong></span>
              }
              @if (lintResult().breaking) {
                <span style="padding:3px 8px; border-radius:6px; font-size:var(--dt-font-xs); font-weight:700; color:var(--dt-error); border:1px solid var(--dt-error);">BREAKING</span>
              }
              <span style="font-size:var(--dt-font-xs); color:var(--dt-text-muted); margin-left:auto;">Header: {{ lintResult().headerLength }}/72</span>
            </div>

            @if (!lintResult().issues.length) {
              <div style="color:var(--dt-success); font-size:var(--dt-font-sm); font-weight:600; padding:8px 0;">
                Looks great — follows Conventional Commits 1.0.0 with no warnings.
              </div>
            } @else {
              <div style="display:flex; flex-direction:column; gap:6px;">
                @for (issue of lintResult().issues; track issue.rule) {
                  <div style="padding:8px 10px; border-radius:8px; border:1px solid var(--dt-border); font-size:var(--dt-font-xs); display:flex; gap:8px; align-items:flex-start;">
                    <span style="font-weight:700; text-transform:uppercase;"
                      [style.color]="issue.severity === 'error' ? 'var(--dt-error)' : issue.severity === 'warning' ? 'var(--dt-warning)' : 'var(--dt-accent)'">
                      {{ issue.severity }}
                    </span>
                    <span style="color:var(--dt-text);">{{ issue.message }}</span>
                  </div>
                }
              </div>
            }
          </section>
        </div>
      } @else {
        <div class="io-row">
          <section style="display:flex; flex-direction:column; gap:12px; padding:14px; background:var(--dt-surface); border:1px solid var(--dt-border); border-radius:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:var(--dt-font-xs); font-weight:700; color:var(--dt-text-muted); text-transform:uppercase; letter-spacing:0.04em;">Stacks ({{ selectedStacks().length }}/{{ stacks.length }})</span>
              <div style="display:flex; gap:6px;">
                <button type="button" class="dt-btn-secondary" (click)="selectAllStacks()">All</button>
                <button type="button" class="dt-btn-secondary" (click)="selectedStacks.set([])">Clear</button>
              </div>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              @for (s of stacks; track s.id) {
                <button
                  type="button"
                  class="seg-btn"
                  [class.active]="selectedStacks().includes(s.id)"
                  style="border:1px solid var(--dt-border); border-radius:8px; padding:7px 12px;"
                  (click)="toggleStack(s.id)">
                  {{ s.label }}
                </button>
              }
            </div>
          </section>

          <app-editor-panel
            title="Generated .gitignore"
            mode="output"
            [text]="gitignoreOutput()"
            [hasContent]="selectedStacks().length > 0"
            [valid]="selectedStacks().length > 0"
            [validLabel]="selectedStacks().length + ' stack(s)'"
            [showOutputActions]="selectedStacks().length > 0"
            [outputPayload]="gitignoreOutput()"
            downloadFilename=".gitignore"
            shareTool="git-studio"
            [shareState]="{ tab: tab(), stacks: selectedStacks() }">
            <pre class="code-output">{{ gitignoreOutput() }}</pre>
          </app-editor-panel>
        </div>
      }
    </app-tool-shell>
  `,
})
export class GitStudioTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly recipes = GIT_RECIPES;
  readonly stacks = GITIGNORE_STACKS;
  readonly sampleCommit = SAMPLE_COMMIT_MSG;

  readonly tab = signal<GitStudioTab>('commands');
  readonly recipeId = signal<GitRecipeId>('undo-soft');
  readonly params = signal<GitRecipeParams>({ ...DEFAULT_GIT_PARAMS });
  readonly commitMsg = signal(SAMPLE_COMMIT_MSG);
  readonly selectedStacks = signal<string[]>([...DEFAULT_GITIGNORE_STACKS]);

  readonly commandResult = computed(() => buildGitCommand(this.recipeId(), this.params()));
  readonly lintResult = computed(() => lintCommitMessage(this.commitMsg()));
  readonly gitignoreOutput = computed(() => buildGitignore(this.selectedStacks()));

  ngOnInit(): void {
    const handed = this.handoff.consume('git-studio');
    if (handed) {
      this.tab.set('commit-lint');
      this.updateCommitMsg(handed);
      return;
    }
    const shared = readShareState<{
      tab?: GitStudioTab;
      recipeId?: GitRecipeId;
      params?: Partial<GitRecipeParams>;
      stacks?: string[];
    }>();
    if (shared?.tab) this.tab.set(shared.tab);
    if (shared?.recipeId) this.recipeId.set(shared.recipeId);
    if (shared?.params) this.params.set({ ...DEFAULT_GIT_PARAMS, ...shared.params });
    if (Array.isArray(shared?.stacks)) this.selectedStacks.set(shared.stacks);

    const draft = readToolDraft('git-studio');
    if (draft) this.commitMsg.set(draft);
  }

  updateParam<K extends keyof GitRecipeParams>(key: K, value: GitRecipeParams[K]): void {
    this.params.update(prev => ({ ...prev, [key]: value }));
  }

  resetParams(): void {
    this.params.set({ ...DEFAULT_GIT_PARAMS });
  }

  updateCommitMsg(value: string): void {
    this.commitMsg.set(value);
    saveToolDraft('git-studio', value);
  }

  toggleStack(id: string): void {
    this.selectedStacks.update(list => (list.includes(id) ? list.filter(item => item !== id) : [...list, id]));
  }

  selectAllStacks(): void {
    this.selectedStacks.set(this.stacks.map(s => s.id));
  }

  downloadGitignore(): void {
    downloadTextFile('.gitignore', this.gitignoreOutput(), 'text/plain;charset=utf-8');
  }
}
