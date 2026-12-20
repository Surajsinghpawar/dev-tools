export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: '1.10.0',
    date: '2026-12-21',
    title: '4 New Tools (80 Total), Validation Rule Designer Upgrades & Bug Fixes',
    highlights: [
      'Added GraphQL Studio (/graphql-studio): parse & validate GraphQL SDL and Query/Mutation operations offline, format SDL, and export TypeScript interfaces, C# records, Zod schemas, or mock JSON.',
      'Added Database Migration Risk Checker (/migration-lint): score EF Core, Flyway, Liquibase, and raw SQL migrations across 5 dialects for lock & data-loss risks with zero-downtime 2-step rewrite hints.',
      'Added EF Core / LINQ ↔ SQL Helper (/linq-sql): bidirectional LINQ ↔ SQL translation across 4 dialects with performance warnings for missing AsNoTracking(), client-side filtering, Contains() limits, ToLower(), and Cartesian Include() calls.',
      'Added Git Command & .gitignore Builder (/git-studio): 12 parameterized Git recipes with safety notes, Conventional Commits 1.0.0 linter, and an 11-stack deduplicated .gitignore builder (also added to Everyday Essentials).',
      'Added all 4 new tools to Tools Hub Quick Workflows, smart payload auto-detection, dynamic 80-tool catalog counts, and fixed Query Validation textarea styling in GraphQL Studio.',
      'Includes Validation Rule Designer UX upgrades (lazy _vr-panels styles, rule packs, visual rule diff, boundary auto-scenarios, Zod/Yup/JSON Schema exports, saved local library) and audit fixes (ReDoS guard, SQL TOP/LIMIT masking, download signatures, RIGHT JOIN, umask).',
      'Removed stale NEW badges from 37 older tools so only the 4 new v1.10.0 tools display NEW; bumped PWA service worker cache to dev-tools-pwa-v13.',
    ],
  },
  {
    version: '1.9.5',
    date: '2026-12-17',
    title: 'World Clock, SQL Schema Picker & Startup Polish',
    highlights: [
      'Added configurable World Clock work schedules with standard and night-shift presets, selectable weekdays, saved settings, and schedule-aware working-hours and shared-overlap calculations, including overnight shifts.',
      'Expanded World Clock city choices and added compact/timeline views, per-city detail and widget popups, country flags, timezone badges, and reduced-motion-aware day/night accents.',
      'Refined the 24-hour timeline with labeled intervals, grid lines, work-hour and overlap overlays, a current-time marker, and stable hover previews.',
      'Replaced the SQL Playground’s always-visible schema chips with a collapsible, searchable table/column browser while preserving click-to-insert and Ctrl+Space IntelliSense.',
      'Deferred the active route host and shared editor helpers to reduce initial JavaScript bundle size and clear the configured bundle budget warning.',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-12-16',
    title: 'Validation Rule Designer, JSON Review & SQL Output Clarity',
    highlights: [
      'Improved Validation Rule Designer authoring, import/export, defaults, naming, and validation feedback.',
      'Added JSON Clean removal-path summaries, RFC 6902 patch output in Diff Viewer, and local JSON Schema $ref resolution with clearer draft diagnostics.',
      'Added SQL generation review summaries, dialect translation review cues, and generated-model inference caveats.',
      'Expanded first-visit tool guides and added sample actions for Timestamp and SVG Optimizer; refreshed Tools Hub and responsive visual details.',
      'Bumped the PWA service worker cache to dev-tools-pwa-v12.',
    ],
  },
  {
    version: '1.8.0',
    date: '2026-12-14',
    title: 'Design-to-Code SVG Token Studio, CSS Studio Kit & Validation Rule Engine v2',
    highlights: [
      'Added Token Library workspace mode in SVG Editor & Token Studio (/svg-optimizer) to bind SVG hex colors to Light/Dark CSS custom properties (--icon-primary, --icon-accent, etc.) with live side-by-side Light (:root) and Dark (.dark-theme) icon grids and 6-file ZIP export.',
      'Upgraded CSS Token & Gradient Studio (/css-studio) with Dark/Light surface tokens, tokens.css/tokens.json output, css-tokens-kit.zip download, and 1-click "Send to SVG Library" handoff.',
      'Upgraded Validation Rule Designer evaluator & Angular Service codegen (DynamicValidationRuleService, VrFormRulesDirective, VrFieldRuleDirective) with type-aware date/datetime/time/decimal/guid/object comparisons, validateModel(model, rules?), Reactive & standalone ngModel support, getControlErrors/getControlError, safe regex/loop guards, and automatic canvas reset on schema import.',
      'Bumped PWA service worker cache to dev-tools-pwa-v11.',
    ],
  },
  {
    version: '1.7.1',
    date: '2026-12-14',
    title: 'Everyday UX Polish, Scrollable Preferences, SQL VALUES Tuple Modes & Bundle Optimization',
    highlights: [
      'Added Everyday Essentials vs All 76 Tools view mode, hub Quick Start filters, non-hijacking global paste banner, first-visit complex-tool guides, Undo Clear + Try Sample actions, friendly JSON error hints, QR PNG download, Markdown table copy, and scrollable Workspace Preferences popover with 50/50 segmented toggles.',
      'Expanded Visual Validation Rule Designer field importer to parse TypeScript interfaces/classes/unions, C# classes/records/DataAnnotations, Java classes/records/Bean Validation, Go structs, Python Pydantic/dataclasses, GraphQL SDL, Prisma models, Zod schemas, OpenAPI/YAML, CSV, SQL DDL, and JSON/JSON Schema.',
      'Expanded SQL IN Clause Builder with Single Tuple VALUES (\'a\', \'b\'), Multi-Row CSV tuples, optional INSERT INTO table wrapper, right-click SQL output context menu, and Ctrl+K quick actions.',
      'Decoupled Sidecar protocol constants and lazy-loaded Smart Hover, WebMCP registration, and Changelog data to cut the initial production bundle by ~260 kB and eliminate component SCSS budget warnings.',
      'Extended Playwright UI audit to verify Workspace Preferences popover scrolling, bottom action reachability, and segmented toggle fit across desktop and 360px mobile viewports; bumped PWA cache to dev-tools-pwa-v10.',
    ],
  },
  {
    version: '1.7.0',
    date: '2026-12-14',
    title: 'Unified Cross-Tool Ecosystem, 20 WebMCP Tools, 34 Pipeline Nodes & Workbench Context Menus',
    highlights: [
      'Wired ToolHandoffService consumers, share URL hydration, and auto-resolved Send-To + Ecosystem menus across all accepting catalog tools, plus automatic Time-Travel handoff snapshots.',
      'Registered universal ToolShell Ctrl+K ecosystem actions across all 76 catalog routes and added one-click Sidecar "Apply to Host" (dev-tools:apply-payload) inside ?embed=1 mode.',
      'Expanded Visual Node Pipeline with 13 ecosystem nodes (X-Ray Peel, PII Scrub, JSON Schema Infer, SQL Dialect, SQL Advisor, Java Models, cURL Codegen, Config/Env, Markup, SVG Optimizer, Markdown HTML, URL & HTML codecs) and expanded WebMCP Bridge to 20 deterministic browser-local tools.',
      'Added rich right-click Context Menus across X-Ray Omni-Paste, Time-Travel History, Data Shield, Contract Diff Auditor, and SQL Index Advisor; bumped PWA cache to dev-tools-pwa-v9.',
    ],
  },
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

export { buildFeedbackIssueUrl, REPO_ISSUES_NEW_URL, REPO_URL } from './feedback.util';
