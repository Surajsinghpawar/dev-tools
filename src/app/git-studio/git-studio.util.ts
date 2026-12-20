export type GitStudioTab = 'commands' | 'commit-lint' | 'gitignore';

export type GitRecipeId =
  | 'undo-soft'
  | 'undo-mixed'
  | 'undo-hard'
  | 'squash-n'
  | 'rebase-i'
  | 'cherry-pick'
  | 'bisect'
  | 'reflog-recover'
  | 'stash-ops'
  | 'clean-untracked'
  | 'branch-rename'
  | 'tag-push';

export interface GitRecipeParams {
  branch: string;
  baseBranch: string;
  commitCount: number;
  sha: string;
  tag: string;
  message: string;
  stashIndex: number;
}

export interface GitRecipeDef {
  id: GitRecipeId;
  label: string;
  category: 'Undo & Recover' | 'History' | 'Branches & Tags' | 'Workspace';
  safety: 'safe' | 'caution' | 'destructive';
}

export interface GitCommandResult {
  recipe: GitRecipeDef;
  command: string;
  summary: string;
  safety: 'safe' | 'caution' | 'destructive';
  safetyNote: string;
}

export interface CommitLintIssue {
  severity: 'error' | 'warning' | 'info';
  rule: string;
  message: string;
}

export interface CommitLintResult {
  valid: boolean;
  score: number;
  type: string | null;
  scope: string | null;
  breaking: boolean;
  subject: string;
  headerLength: number;
  issues: CommitLintIssue[];
}

export interface GitignoreStack {
  id: string;
  label: string;
  patterns: string[];
}

export const DEFAULT_GIT_PARAMS: GitRecipeParams = {
  branch: 'feat/graphql-studio',
  baseBranch: 'main',
  commitCount: 3,
  sha: 'a1b2c3d',
  tag: 'v1.4.0',
  message: 'feat(api): add GraphQL schema validation',
  stashIndex: 0,
};

export const SAMPLE_COMMIT_MSG = `feat(api)!: add cursor pagination for orders

Return nextCursor and hasMore fields on GET /orders.
Clients using page numbers must migrate to cursor params.

BREAKING CHANGE: removed offset and page query parameters.`;

export const DEFAULT_GITIGNORE_STACKS = ['node', 'angular', 'vscode', 'env', 'macos', 'windows'];

export const GIT_RECIPES: GitRecipeDef[] = [
  { id: 'undo-soft', label: 'Undo Last Commit (Keep Staged)', category: 'Undo & Recover', safety: 'safe' },
  { id: 'undo-mixed', label: 'Undo Last Commit (Keep Unstaged)', category: 'Undo & Recover', safety: 'safe' },
  { id: 'undo-hard', label: 'Discard Last Commit & Changes', category: 'Undo & Recover', safety: 'destructive' },
  { id: 'reflog-recover', label: 'Recover Lost Commit / Branch (Reflog)', category: 'Undo & Recover', safety: 'safe' },
  { id: 'squash-n', label: 'Squash Last N Commits', category: 'History', safety: 'caution' },
  { id: 'rebase-i', label: 'Interactive Rebase Last N', category: 'History', safety: 'caution' },
  { id: 'cherry-pick', label: 'Cherry-Pick Commit SHA', category: 'History', safety: 'safe' },
  { id: 'bisect', label: 'Bisect Regression', category: 'History', safety: 'safe' },
  { id: 'branch-rename', label: 'Rename Local & Remote Branch', category: 'Branches & Tags', safety: 'caution' },
  { id: 'tag-push', label: 'Create Annotated Tag & Push', category: 'Branches & Tags', safety: 'safe' },
  { id: 'stash-ops', label: 'Stash Save / Apply / Drop', category: 'Workspace', safety: 'caution' },
  { id: 'clean-untracked', label: 'Clean Untracked Files (Dry Run First)', category: 'Workspace', safety: 'destructive' },
];

const CONVENTIONAL_TYPES = [
  'feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert',
] as const;

const PAST_TENSE_HINTS = new Set([
  'added', 'fixed', 'updated', 'removed', 'changed', 'created', 'deleted', 'moved', 'renamed', 'refactored',
]);

function shQuote(value: string): string {
  const cleaned = value.trim().replace(/"/g, '\\"');
  return `"${cleaned || 'update'}"`;
}

function safeToken(value: string, fallback: string): string {
  const cleaned = value.trim().replace(/\s+/g, '-');
  return cleaned || fallback;
}

function clampCount(n: number, min = 1, max = 100): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

/** Builds a parameterized, copy-ready Git command recipe with safety guidance. */
export function buildGitCommand(recipeId: GitRecipeId, raw: Partial<GitRecipeParams> = {}): GitCommandResult {
  const recipe = GIT_RECIPES.find(r => r.id === recipeId) ?? GIT_RECIPES[0];
  const p: GitRecipeParams = { ...DEFAULT_GIT_PARAMS, ...raw };
  const n = clampCount(p.commitCount);
  const sha = safeToken(p.sha, 'a1b2c3d');
  const branch = safeToken(p.branch, 'feature/my-branch');
  const base = safeToken(p.baseBranch, 'main');
  const tag = safeToken(p.tag, 'v1.0.0');
  const msg = shQuote(p.message);
  const stashIdx = clampCount(p.stashIndex, 0, 50);

  switch (recipe.id) {
    case 'undo-soft':
      return {
        recipe,
        command: 'git reset --soft HEAD~1',
        summary: 'Moves HEAD back 1 commit while keeping all changes staged for a revised commit.',
        safety: 'safe',
        safetyNote: 'Safe for unpushed commits. Avoid rewriting commits already shared on main.',
      };
    case 'undo-mixed':
      return {
        recipe,
        command: 'git reset --mixed HEAD~1',
        summary: 'Moves HEAD back 1 commit and keeps your edits in the working tree (unstaged).',
        safety: 'safe',
        safetyNote: 'No files are deleted; you can re-stage selectively with git add -p.',
      };
    case 'undo-hard':
      return {
        recipe,
        command: `git branch backup-before-reset\ngit reset --hard HEAD~1`,
        summary: 'Discards the latest commit and resets both staging area and working directory.',
        safety: 'destructive',
        safetyNote: 'DESTRUCTIVE: Uncommitted edits are permanently lost. The backup branch lets you recover the commit.',
      };
    case 'squash-n':
      return {
        recipe,
        command: `git reset --soft HEAD~${n}\ngit commit -m ${msg}`,
        summary: `Collapses the last ${n} commits into a single commit with a fresh message.`,
        safety: 'caution',
        safetyNote: 'Rewrites commit history. If already pushed to a feature branch, use git push --force-with-lease.',
      };
    case 'rebase-i':
      return {
        recipe,
        command: `git rebase -i HEAD~${n}`,
        summary: `Opens interactive rebase for the last ${n} commits (pick, reword, squash, fixup, drop).`,
        safety: 'caution',
        safetyNote: 'Rewrites commit SHAs. Run git rebase --abort anytime if you want to cancel.',
      };
    case 'cherry-pick':
      return {
        recipe,
        command: `git cherry-pick -x ${sha}`,
        summary: `Applies commit ${sha} onto the current branch and appends "(cherry picked from commit ...)" in the message.`,
        safety: 'safe',
        safetyNote: 'If conflicts occur, resolve them and run git cherry-pick --continue (or --abort).',
      };
    case 'bisect':
      return {
        recipe,
        command: `git bisect start\ngit bisect bad HEAD\ngit bisect good ${sha}\n# After each test: git bisect good | git bisect bad\n# Finish when found:\ngit bisect reset`,
        summary: `Binary-searches commits between ${sha} (good) and HEAD (bad) to pinpoint the regression.`,
        safety: 'safe',
        safetyNote: 'Always finish with git bisect reset to return to your original branch.',
      };
    case 'reflog-recover':
      return {
        recipe,
        command: `git reflog -n 20\ngit checkout -b recovered-${branch.replace(/\//g, '-')} ${sha}`,
        summary: `Lists recent HEAD movements and restores commit ${sha} onto a new safe branch.`,
        safety: 'safe',
        safetyNote: 'Reflog keeps unreachable commits locally for ~30-90 days by default.',
      };
    case 'stash-ops':
      return {
        recipe,
        command: `# Save named stash (including untracked files)\ngit stash push -u -m ${msg}\n\n# List & apply (keeps stash)\ngit stash list\ngit stash apply stash@{${stashIdx}}\n\n# Drop when no longer needed\ngit stash drop stash@{${stashIdx}}`,
        summary: 'Saves work-in-progress safely with untracked files, applies without deleting, then drops explicitly.',
        safety: 'caution',
        safetyNote: 'Prefer apply + drop over pop if you want to inspect merge conflicts before deleting the stash.',
      };
    case 'clean-untracked':
      return {
        recipe,
        command: `# 1) Preview what will be removed (safe dry-run)\ngit clean -nd\n\n# 2) Delete untracked files & directories\ngit clean -fd`,
        summary: 'Previews untracked files first, then removes them from the working directory.',
        safety: 'destructive',
        safetyNote: 'DESTRUCTIVE: Removed untracked files bypass git history and cannot be recovered via reflog.',
      };
    case 'branch-rename':
      return {
        recipe,
        command: `git branch -m ${base} ${branch}\ngit push -u origin ${branch}\ngit push origin --delete ${base}`,
        summary: `Renames local branch "${base}" to "${branch}", publishes the new name, and removes the old remote branch.`,
        safety: 'caution',
        safetyNote: 'Notify teammates so they update tracking branches with git fetch --prune.',
      };
    case 'tag-push':
      return {
        recipe,
        command: `git tag -a ${tag} -m ${msg}\ngit push origin ${tag}`,
        summary: `Creates annotated release tag ${tag} and pushes it to origin.`,
        safety: 'safe',
        safetyNote: 'Annotated tags (-a) store author, date, and release message unlike lightweight tags.',
      };
  }
}

/** Validates a Git commit message against Conventional Commits 1.0.0 rules. */
export function lintCommitMessage(rawMessage: string): CommitLintResult {
  const normalized = rawMessage.replace(/\r\n/g, '\n').trimEnd();
  if (!normalized.trim()) {
    return {
      valid: false,
      score: 0,
      type: null,
      scope: null,
      breaking: false,
      subject: '',
      headerLength: 0,
      issues: [{ severity: 'error', rule: 'empty', message: 'Commit message is empty.' }],
    };
  }

  const lines = normalized.split('\n');
  const header = lines[0] ?? '';
  const issues: CommitLintIssue[] = [];
  let type: string | null = null;
  let scope: string | null = null;
  let breaking = /^BREAKING[- ]CHANGE:/m.test(normalized);
  let subject = header;

  const match = /^([a-z]+)(?:\(([^)]*)\))?(!)?:\s*(.*)$/.exec(header);
  if (!match) {
    issues.push({
      severity: 'error',
      rule: 'header-format',
      message: `Header must match "type(scope)!: subject" (types: ${CONVENTIONAL_TYPES.join(', ')}).`,
    });
  } else {
    type = match[1];
    scope = match[2] ?? null;
    if (match[3] === '!') breaking = true;
    subject = match[4].trim();

    if (!(CONVENTIONAL_TYPES as readonly string[]).includes(type)) {
      issues.push({
        severity: 'error',
        rule: 'type-enum',
        message: `Unknown type "${type}". Allowed: ${CONVENTIONAL_TYPES.join(', ')}.`,
      });
    }
    if (scope !== null && !/^[a-z0-9._/-]+$/i.test(scope)) {
      issues.push({
        severity: 'warning',
        rule: 'scope-format',
        message: `Scope "${scope}" contains unusual characters; prefer lowercase kebab-case.`,
      });
    }
    if (!subject) {
      issues.push({
        severity: 'error',
        rule: 'subject-empty',
        message: 'Subject description after ":" cannot be empty.',
      });
    } else {
      if (/^[A-Z]/.test(subject) && !/^[A-Z]{2,}\b/.test(subject)) {
        issues.push({
          severity: 'info',
          rule: 'subject-case',
          message: 'Prefer starting the subject with a lowercase letter (unless it is an acronym).',
        });
      }
      if (subject.endsWith('.')) {
        issues.push({
          severity: 'warning',
          rule: 'subject-period',
          message: 'Avoid ending the commit subject with a trailing period.',
        });
      }
      const firstWord = subject.split(/\s+/)[0]?.toLowerCase() ?? '';
      if (PAST_TENSE_HINTS.has(firstWord)) {
        issues.push({
          severity: 'info',
          rule: 'imperative-mood',
          message: `Use imperative mood ("add" instead of "${firstWord}").`,
        });
      }
    }
  }

  if (header.length > 72) {
    issues.push({
      severity: 'error',
      rule: 'header-max-length',
      message: `Header is ${header.length} chars (max recommended: 72).`,
    });
  } else if (header.length > 50) {
    issues.push({
      severity: 'info',
      rule: 'header-length-hint',
      message: `Header is ${header.length} chars (git log displays best at <= 50 chars).`,
    });
  }

  if (lines.length > 1 && lines[1].trim() !== '') {
    issues.push({
      severity: 'warning',
      rule: 'body-leading-blank',
      message: 'Insert a blank line between the header and the commit body.',
    });
  }

  const errorCount = issues.filter(i => i.severity === 'error').length;
  const warnCount = issues.filter(i => i.severity === 'warning').length;
  const infoCount = issues.filter(i => i.severity === 'info').length;
  const score = Math.max(0, Math.min(100, 100 - errorCount * 35 - warnCount * 10 - infoCount * 3));

  return {
    valid: errorCount === 0,
    score,
    type,
    scope,
    breaking,
    subject,
    headerLength: header.length,
    issues,
  };
}

export const GITIGNORE_STACKS: GitignoreStack[] = [
  {
    id: 'node',
    label: 'Node.js',
    patterns: [
      'node_modules/',
      'npm-debug.log*',
      'yarn-debug.log*',
      'yarn-error.log*',
      'pnpm-debug.log*',
      '.npm/',
      'coverage/',
    ],
  },
  {
    id: 'angular',
    label: 'Angular',
    patterns: [
      'dist/',
      'tmp/',
      'out-tsc/',
      '.angular/cache/',
      'bazel-out/',
      '*.tsbuildinfo',
    ],
  },
  {
    id: 'dotnet',
    label: '.NET / C#',
    patterns: [
      'bin/',
      'obj/',
      '*.user',
      '*.suo',
      '*.userosscache',
      '*.sln.docstates',
      '.vs/',
      'TestResults/',
      '*.nupkg',
    ],
  },
  {
    id: 'java',
    label: 'Java / Maven / Gradle',
    patterns: [
      'target/',
      'build/',
      '.gradle/',
      '*.class',
      '*.jar',
      '*.war',
      'hs_err_pid*',
    ],
  },
  {
    id: 'python',
    label: 'Python',
    patterns: [
      '__pycache__/',
      '*.py[cod]',
      '.venv/',
      'venv/',
      '.pytest_cache/',
      '.mypy_cache/',
      '*.egg-info/',
    ],
  },
  {
    id: 'vscode',
    label: 'VS Code',
    patterns: [
      '.vscode/*',
      '!.vscode/settings.json',
      '!.vscode/tasks.json',
      '!.vscode/launch.json',
      '!.vscode/extensions.json',
      '*.code-workspace',
    ],
  },
  {
    id: 'jetbrains',
    label: 'JetBrains / Rider',
    patterns: [
      '.idea/',
      '*.iml',
      '*.iws',
      'cmake-build-*/',
    ],
  },
  {
    id: 'macos',
    label: 'macOS',
    patterns: [
      '.DS_Store',
      '.AppleDouble',
      '.LSOverride',
      '._*',
    ],
  },
  {
    id: 'windows',
    label: 'Windows',
    patterns: [
      'Thumbs.db',
      'ehthumbs.db',
      'Desktop.ini',
      '$RECYCLE.BIN/',
    ],
  },
  {
    id: 'docker',
    label: 'Docker',
    patterns: [
      'docker-compose.override.yml',
      '.docker/',
      '*.pid',
    ],
  },
  {
    id: 'env',
    label: 'Secrets / .env',
    patterns: [
      '.env',
      '.env.*',
      '!.env.example',
      '*.pem',
      '*.key',
      'appsettings.Local.json',
    ],
  },
];

/** Generates a clean, deduplicated .gitignore file for the selected technology stacks. */
export function buildGitignore(selectedIds: string[]): string {
  const chosen = GITIGNORE_STACKS.filter(s => selectedIds.includes(s.id));
  if (!chosen.length) {
    return '# Select one or more stacks above to generate a .gitignore file.';
  }
  const seen = new Set<string>();
  const sections: string[] = ['# Generated by Dev Tools — Git Command & .gitignore Builder'];
  for (const stack of chosen) {
    const lines = stack.patterns.filter(p => {
      if (seen.has(p)) return false;
      seen.add(p);
      return true;
    });
    if (lines.length) {
      sections.push(`\n# ${stack.label}\n${lines.join('\n')}`);
    }
  }
  return sections.join('\n') + '\n';
}
