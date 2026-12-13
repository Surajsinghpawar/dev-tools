export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: '1.6.0',
    date: '2026-12-14',
    title: 'Visual SVG Editor, AST SVG Optimizer Studio, Context Menus & Sprite Builder',
    highlights: [
      'Upgraded SVG Optimizer (/svg-optimizer) into a full AST engine stripping unused <defs>, hidden nodes, vendor bloat, redundant groups, and compacting <path d="..."> syntax with XSS script/event sanitization and byte-savings progress bar.',
      'Added interactive Visual SVG Vector Editor (/svg-editor) with shape/freehand/text drawing, drag & corner resize handles, Snap Grid, center alignment helpers, Layers z-order panel, quick color swatches, live coordinate HUD, and Undo/Redo.',
      'Added Side-by-Side / Split Slider diffing, live Color Palette Swapper, PNG export (16px-512px), React TSX / Angular / Vue 3 / CSS codegen, and multi-icon <symbol> Sprite Sheet Builder.',
      'Added right-click Context Menus across the SVG Editor canvas, shape/layer rows, Optimizer previews, and Batch Sprite rows; bumped PWA cache to dev-tools-pwa-v8.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-13',
    title: 'Validation Rule Designer, Contract Diff, PII Seed Factory, SQL Advisor & Embeddable Sidecar',
    highlights: [
      'Launched Visual Validation Rule Designer with compound plain-English Quick Rules, nested AND/OR/NOT canvas & chain highlighting, inline Table editor, SQL DDL/MERGE/Stored Proc sync, zero-dependency Angular & TypeScript validators, C# IValidatableObject/FluentValidation, FormArray row rules, Live Test scenarios, .spec.ts codegen, and baseline Version Diff.',
      'Added Contract Diff Auditor (/contract-diff), PII Scrubber & FK Seed Factory (/data-shield), SQL Index Advisor & Proc Linter (/sql-advisor), and Embeddable Swiss-Army Sidecar (/sidecar) with ?embed=1 chromeless mode.',
      'Added Full-Stack Slice Generator (.zip), Visual Node Pipeline, In-Browser SQL Playground, HAR & Mock API Studio, X-Ray Omni-Paste, Zero-Server P2P War Room, WebMCP Agent Bridge, and Time-Travel History.',
      'Updated PWA cache (dev-tools-pwa-v7), Monaco light/dark contrast tokens, and Contract Diff cross-tool v1/v2 handoff.',
    ],
  },
  {
    version: '1.4.1',
    date: '2026-12-10',
    title: 'UI Consistency, Accessibility (0 Axe Violations), PWA Update Prompt & Regression Guards',
    highlights: [
      'Moved Diff Viewer view modes (Inline, Split, Key Table, IDE Diff) and Compare Rules drawer directly into the Difference Result panel header.',
      'Fixed toolbar option wrapping across UUID Generator, SQL tools, Regex Tester, and Schema Designers so all controls stay visible at 360px, 768px, 1280px, and 1920px without clipping.',
      'Unified global .field-label/.opt-group/.io-row spacing across inline-template tools and consolidated remaining hard-coded colors into src/_tokens.scss.',
      'Resolved all WCAG AA contrast and ARIA accessibility issues across all 64 routes (auto-labeled editor inputs, focusable output regions, resize separator values, and Tools Hub contrast).',
      'Added PWA update-available notification banner (dev-tools-pwa-v6), font display=swap optimization, 60k-char syntax highlight guard, Stylelint rules, UI-CHECKLIST.md, and npm run ui:check.',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-10',
    title: 'Unified SQL Multi-DB Engine, Design System Tokens & 22 New Tools',
    highlights: [
      'Introduced shared SQL Dialect Registry supporting SQL Server, PostgreSQL, MySQL, MariaDB, Oracle, SQLite, Snowflake, and BigQuery with persisted dialect choice, copy-as C#/JS literals, and dialect-aware lint rules.',
      'Reorganized sidebar into 6 clear groups with related-tool footers, WCAG AA contrast across light/dark tokens, 100% icon button aria-labels, compressed ?z= share URL hydration, and 360px mobile stacking.',
      'Extended existing tools with SQL → JSON/CSV parsing, SQL Query Advisor non-SARGable lints, EF Core DbContext scaffolding, C# verbatim/raw/SQL/regex escaping, RS256 keypair JWT signing, Material Table generation, and Base64 image preview.',
      'Added 22 new offline tools across SQL/Database, .NET/Angular, Markup/Text, Security/DevOps, and Frontend (Type Mapper, Cheat Sheet, .sqlplan Viewer, SP CRUD, FluentValidation, Minimal API, Date Format Tester, Angular Service Gen, XML/HTML/CSS Formatter, XPath, Word Counter, Markdown Preview, Base/Byte Converter, HTTP Ref, TOTP, Password/Entropy, SemVer, Docker/K8s Validator, chmod, QR Generator, CSS Studio, SVG Optimizer).',
    ],
  },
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

export const REPO_URL = 'https://github.com/Surajsinghpawar/dev-tools';
export const REPO_ISSUES_NEW_URL = `${REPO_URL}/issues/new`;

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
