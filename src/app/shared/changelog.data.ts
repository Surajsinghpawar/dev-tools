export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: '1.3.0',
    date: '2026-12-07',
    title: 'Visual Schema Designers, Rich Context Menus, Pipelines & Offline Polish',
    highlights: [
      'Added interactive DB Schema & ER Diagram Designer with composite FKs, M:N wizard, snapshots, schema diff ALTER scripts, Mermaid, DBML, Prisma, EF Core, SVG/PNG exports, and SQL correctness validation (Error 1785, cycles, SET NULL, 1:1 UNIQUE).',
      'Added Draft 2020-12 / Draft-07 Visual JSON Schema Designer with $defs/$ref extraction, Ajv-verified validation, JSON Pointer copy, and bidirectional SQL ↔ JSON Schema conversion.',
      'Introduced shared viewport-anchored context menus (submenus, shortcut badges, disabled reasons) across ERD Designer, JSON Schema Designer, JSON Tree, Diff Viewer, Query String, UUID Generator, Sidebar, and Tools Hub.',
      'Added fuzzy Ctrl+K command palette with current-tool actions, Hub payload auto-detection, pipeline recipe chaining, ? shortcut cheat sheet, and workspace settings export/import.',
    ],
  },
  {
    version: '1.2.6',
    date: '2026-11-28',
    title: 'Developer Workflow Enhancements',
    highlights: [
      'Added Smart Hover tooltips across hexadecimal/Epoch/JWT/UUID/CIDR/CRON literals.',
      'Introduced shared Send-To handoffs and compressed #fragment share URLs across JSON, SQL, and DevOps utilities.',
      'Enabled PWA Service Worker caching for offline browser execution.',
    ],
  },
];

export const REPO_ISSUES_NEW_URL = 'https://github.com/Surajsinghpawar/dev-tools/issues/new';

/** Builds a pre-filled GitHub issue URL with app version and active tool route (never includes user data). */
export function buildFeedbackIssueUrl(version: string, activeRoute: string, kind: 'bug' | 'feature' = 'bug'): string {
  const title = kind === 'bug'
    ? `[Bug] Tool: /${activeRoute || 'tools'} (v${version})`
    : `[Feature Request] Dev Tools v${version}`;
  const body = [
    `**App Version:** v${version}`,
    `**Route:** /${activeRoute || 'tools'}`,
    '',
    '### Description',
    'Describe what happened or what you would like added:',
    '',
    '*(No personal or input data was attached automatically.)*',
  ].join('\n');
  const params = new URLSearchParams({ title, body });
  return `${REPO_ISSUES_NEW_URL}?${params.toString()}`;
}
