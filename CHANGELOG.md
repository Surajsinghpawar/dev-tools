# Changelog

All notable changes to **Dev Tools** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.10.0] - 2026-12-21

### Added
- **GraphQL Studio (`/graphql-studio`)**: Offline SDL parser & brace/field diagnostics (`type`, `input`, `interface`, `enum`), root `Query`/`Mutation` field validation, 2-space SDL formatting, and TypeScript, C# record, Zod, and mock JSON generation.
- **Database Migration Risk Checker (`/migration-lint`)**: Audits EF Core, Flyway, Liquibase, and raw SQL migrations across 5 dialects (`postgres`, `tsql`, `mysql`, `oracle`, `sqlite`) with comment/string masking, a 0–100 safety score/grade, and zero-downtime 2-step rewrite hints.
- **EF Core / LINQ ↔ SQL Helper (`/linq-sql`)**: Bidirectional `LINQ → SQL` / `SQL → LINQ` translation across 4 dialects with performance warnings for missing `AsNoTracking()`, client-side `.ToList().Where()`, `.Contains(ids)`, non-SARGable `.ToLower()`/`.ToUpper()`, and multiple `.Include()` without `.AsSplitQuery()`.
- **Git Command & `.gitignore` Builder (`/git-studio`)**: 12 parameterized Git recipes with safety guidance, Conventional Commits 1.0.0 linter (0–100 score), and an 11-stack deduplicated `.gitignore` generator (also surfaced in `Everyday Essentials`).
- **Menu, Quick Workflows & Auto-Detection**: Added all 4 tools to Tools Hub `FEATURED_WORKFLOWS`, added payload auto-detection rules for GraphQL SDL/queries, SQL migrations, and EF Core/LINQ, and replaced the remaining hardcoded `76` tooltip count in Tools Hub with dynamic `tools.length` (`80` total).
- **Validation Rule Designer (`validation-rules`)**: Lazy `_vr-panels` styles, mobile pane switcher, resizable panels, Rule Packs, Field Impact strip, Quick Rule recents, Visual Rule Diff, Auto-Generate boundary scenarios, Zod/Yup/JSON Schema exports, rule tags & Mute Tag, and Saved Local Library.

### Fixed
- **GraphQL Studio CSS**: Fixed `Query Validation (optional)` textarea styling inside `<app-editor-panel>` (previously lost `.dt-panel-body > textarea.text-area` direct-child styles).
- **2026-12-20 Audit Fixes**: Added shared `isSafeRegexPattern()` ReDoS guard (`jsonpath`, `node-pipeline`), masked SQL comments/strings in `convertTopLimit()`, fixed swapped `downloadTextFile()` arguments (`contract-diff`, `data-shield`, `sidecar`, `sql-advisor`), `svg-optimizer` recursive deselect, `chmod` octal `umask`, `sql-playground` `RIGHT JOIN`, `http-reference` literal `\n`, `password-tool` passphrase word count, and `tools-hub` `workflowTier` default.

### Changed
- **New Badges**: Removed stale `isNew` badges from the 37 older tools so only the 4 new `v1.10.0` tools (`graphql-studio`, `migration-lint`, `linq-sql`, `git-studio`) display the `NEW` badge.
- **Service Worker**: Bumped PWA cache version to `dev-tools-pwa-v13`.

## [1.9.5] - 2026-12-17

### Added
- **Timestamp Converter World Clock**: Added configurable work schedules with standard and night-shift presets, selectable workdays, saved preferences, and schedule-aware working-hours and overlap calculations.
- **World Clock views and popouts**: Added more city choices, compact and timeline views, per-city details and widget popups, and subtle day/night clock accents that respect reduced-motion preferences.
- **SQL Playground schema picker**: Replaced the always-visible table/column chip strip with a collapsible, searchable schema browser, reducing editor clutter for large schemas while retaining click-to-insert and Ctrl+Space IntelliSense.

### Fixed
- **World Clock timeline**: Improved timezone-aware work-hour and overlap calculations for custom schedules, including overnight shifts; stabilized hover time previews across timeline rows.
- **Initial app bundle**: Deferred the active route host and app-wide editor helpers to reduce startup bundle size and remove the configured initial-bundle budget warning.

## [1.9.0] - 2026-12-16

### Added
- **Validation Rule Designer**: Expanded rule authoring and import/export workflows, improved defaults and names, and added clearer editing panels and validation feedback.
- **JSON workflow improvements**: Added removal-path summaries to JSON Clean, RFC 6902 patch output to Diff Viewer, and local JSON Schema `$ref` resolution with clearer draft and validation diagnostics.
- **SQL output review**: Added input, dialect, inferred type/nullability, row/column, key, and transaction summaries to SQL generation; added translation review cues and generated-model caveats.
- **Guided tool workflows**: Open first-visit guides across the tool catalog, add recovery hints, and provide sample actions for Timestamp and SVG Optimizer.
- **Tool discovery and usability**: Refined Tools Hub presentation and responsive styling, and improved selected visual/accessibility details across converters, SQL utilities, and editor surfaces.

### Changed
- **Service Worker**: Bumped the PWA cache version to `dev-tools-pwa-v12`.

### Fixed
- **Validation Rule Designer**: Improved rule import/export handling, naming/default utilities, and authoring experience.

## [1.8.0] - 2026-12-14

### Added
- **Design-to-Code SVG & Token Studio (`svg-optimizer` & `css-studio`)**:
  - Added **Token Library** workspace mode in `svg-optimizer` mapping SVG palette colors to editable `--icon-*` CSS variables (`tokens.css` `:root` + `.dark-theme`), live side-by-side Light vs Dark preview surfaces (`16px` / `24px` / `36px`), inline CSS/JSON token import, and 1-click `.zip` export bundling `tokens.css`, `icons.react.tsx`, `icons.angular.ts` (`DsIconComponent`), `tokens.json`, `icons-sprite.svg`, and `preview.html`.
  - Upgraded **CSS Studio** (`css-studio`) with Light/Dark surface & ink pickers, side-by-side `:root` vs `.dark-theme` preview cards, `tokens.css` / `tokens.json` tabs, `css-tokens-kit.zip` download, and 1-click **Send to SVG Library** (`ToolHandoffService`) integration.
- **Validation Rule Evaluator, `validateModel`, and Angular Reactive + Template-Driven Directives (`validation-rules`)**:
  - Added `format` and `description` to `RuleFieldDef`, expanded `RuleFieldType` with `datetime`, `time`, `decimal`, `guid`, and `object`, added locale number parsing (`1,234.56`, `1.234,56`, `12,5`), normalized `date` comparisons to UTC `year-month-day` (ignoring time and timezone across `Date` objects, `yyyy-MM-dd`, and ISO strings), compared `datetime` timestamps and `time` values, supported `compareMode: "field"` and `"constant"`, rejected incompatible field operators with diagnostics, and preserved existing rules JSON compatibility.
  - Defined per-type emptiness (`0` and `false` count as values), `array` `-1` sentinel handling, boolean `required` semantics (`format: 'checkbox'` for `requiredTrue`), type-aware `min`/`max` enforcement (numeric value, string/guid length, array length, date/datetime/time bounds), direct condition → effect evaluation, empty `AND` → `false`, `MAX_EVAL_PASSES = 6` loop guard, and safe regex checking (`isSafeRegexPattern`).
  - Added `validateModel(model, rules?)` returning `{ isValid, errors, byField, fieldStates, assignedValues, arrayRowStates? }`, skipping hidden/disabled fields, supporting nested objects, array rows (`items[*].*`), default messages, `{label}`/`{value}`/`{otherLabel}` placeholders, and strict TypeScript `interface`/`class` models (`<T extends object>`).
  - Updated `ValidationRuleEngineService` and generated `DynamicValidationRuleService` (`DEFAULT_VALIDATION_RULE_SET`, `VrFormRulesDirective` `[vrRules]`, `VrFieldRuleDirective` `[ngModel][vrField]`) to support Reactive `FormGroup`/`FormArray` (`getRawValue()`, `DestroyRef` `takeUntilDestroyed`), template-driven `NgForm` and standalone `ngModel` (without `<form>`/`ngForm`), `synced` signal, `getControlErrors`/`getControlError`, `buildDependencyMap`, multi-`customError` collection, and SSR-safe deferred `Renderer2`/`queueMicrotask` updates.
  - Added `src/app/validation-rules/validation-rules-matrix.spec.ts` (`61` tests across operator × data types, dates, graphs, `validateModel`, Reactive, and `ngModel` directives).

### Fixed
- **Schema Import Canvas Reset (`validation-rules`)**: Updated `applyFieldsJsonImport()` to clear stale rule nodes, edges, scenarios, and old `testValues` when importing an incompatible schema/dataset while keeping compatible rules intact, and added a clean empty-canvas hint card.

### Changed
- **Shared ZIP Archive Utility**: Extracted `buildZipArchive` and `computeCrc32` into `src/app/shared/zip.util.ts` (`downloadZipBundle`) shared cleanly across `fullstack-slice`, `css-studio`, and `svg-optimizer`.
- **Service Worker**: Bumped PWA cache version to `dev-tools-pwa-v11`.

## [1.7.1] - 2026-12-14

### Added
- **Universal Model & Schema Import in Validation Rule Designer (`validation-rules`)**: Expanded **Import Fields** (`importFieldsFromDdlOrJson`) to auto-detect and flatten TypeScript (`interface`/`type`/`class`/`enum`/literal unions & nested/array `items[*]` expansion), C# (`class`/`record`/`struct`, DataAnnotations, nullable `?`), Java (`class`/`record`, Bean Validation annotations), Go structs, Python Pydantic/dataclasses, GraphQL SDL, Prisma models, Zod schemas, OpenAPI JSON/YAML, YAML, CSV/TSV, SQL DDL, JSON Schema, sample JSON, and plain `field: type` lists.
- **SQL IN Builder Single-Row & Multi-Row `VALUES` Workflows (`sql-in`)**: Added `Single ('a', 'b')` (`valuesLayout: 'tuple'`) alongside `Rows ('a'), ('b')` (`'rows'`) and `Multi-Row` (`'multi-row'`) CSV/tab tuple parsing, optional `Table (INSERT INTO ...)` wrapper, right-click `ContextMenuService` menu, and `Ctrl+K` `ToolActionsService` actions.
- **General-User UX Upgrades**: Added `Everyday Essentials` vs `All 76 Tools` view mode, `Quick Start` / `Most Used` hub tiers, non-hijacking clipboard paste banner, auto-expanded guides on first visit to complex workbenches, `Undo Clear` + `Try sample` in `EditorPanelComponent`, friendly `formatJsonError` hints, QR PNG export, Markdown table export in `csv-xml`, and Playwright audit coverage for `.prefs-popover` scrolling (`scripts/ui-audit.mjs`).

### Fixed
- **Workspace Preferences Popover Overflow & Segmented Controls (`styles.scss`)**: Added viewport-relative `max-height` + `overflow-y: auto` + `> * { flex-shrink: 0; }` on `.prefs-popover` so bottom actions (`Smart tooltips`, `Clear all saved drafts`, `Export Settings`, `Import Settings`) remain accessible on shorter viewports, and switched `.prefs-seg` to even column sizing (`grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr)`).

### Changed
- **Initial Bundle & Component Style Optimization**: Extracted `sidecar-protocol.ts` and `feedback.util.ts`, lazy-loaded `WebMcpService`, `smart-hover.util.ts`, and `changelog.data.ts`, compacted `svg-optimizer.scss`, and extracted `validation-rules/_vr-panels.scss` to bring the production initial bundle under the `600 kB` budget and clear component SCSS budget warnings.
- **Service Worker**: Bumped PWA cache version to `dev-tools-pwa-v10`.

## [1.7.0] - 2026-12-14

### Added
- **Unified Cross-Tool Ecosystem (`ToolHandoffService`, `OutputActions`, `ToolShell`, `SidecarBridgeService`)**:
  - Wired `ToolHandoffService.consume()` and `#fragment` share hydration across all remaining accepting tools (`markup-formatter`, `xpath-tester`, `text-counter`, `markdown-preview`, `k8s-compose-validator`, `sql-type-mapper`, `sql-plan`, `sql-sp-crud`, `dto-validator`, `dotnet-endpoints`, `date-format-tester`, `ng-service-gen`, `totp`, `password-tool`, `color-contrast`, `number-byte-converter`, `semver`, `qr-generator`, `svg-optimizer`, `validation-rules`), plus `<app-send-to>` in `fullstack-slice`.
  - Auto-resolved compatible Send-To catalog targets + universal **Ecosystem** submenu inside `SendToMenuComponent` / `OutputActionsComponent`, and added one-click **Apply to Host** (`dev-tools:apply-payload`) when running in `?embed=1` Sidecar mode.
  - Registered universal `Ctrl+K` Ecosystem actions (`Toggle Guide`, `Time-Travel History`, `Sidecar Studio`, `Copy Direct Link`) via `ToolShellComponent` + `ToolActionsService.registerBase()`.
  - Recorded automatic `'handoff'` snapshots in `TimeTravel` whenever payloads flow between tools, with `{ toolFilter }` and `{ tool }` metadata routing.
- **Expanded Visual Node Pipeline & WebMCP Bridge**:
  - Added 13 new ecosystem nodes to `node-pipeline` (`xray-peel`, `pii-scrub`, `json-schema-infer`, `config-convert`, `sql-dialect`, `sql-advisor`, `json-to-java`, `curl-codegen`, `markup-format`, `svg-optimize`, `markdown-html`, `url-codec`, `html-entities`) plus the `pii-safe-export` preset and output Send-To menu.
  - Doubled `WebMcpService` from 10 to **20 deterministic browser-local tools** (`devtools_json_clean_repair`, `devtools_jsonpath_query`, `devtools_schema_validate_infer`, `devtools_contract_diff`, `devtools_data_shield_scrub`, `devtools_sql_advisor_audit`, `devtools_svg_optimize`, `devtools_jwt_inspect`, `devtools_encode_decode`, `devtools_run_node_pipeline`).
- **Workbench Right-Click Context Menus**: Added `ContextMenuService` menus across **X-Ray Omni-Paste** (layer & artifact cards), **Time-Travel History** (snapshot rows), **Data Shield** (PII field rules & seed table cards), **Contract Diff Auditor** (finding cards), and **SQL Index Advisor** (finding & recommended index cards).

### Changed
- **Service Worker**: Bumped PWA cache version to `dev-tools-pwa-v9`.

## [1.6.0] - 2026-12-14

### Added
- **SVG Optimizer Studio & AST Engine (`svg-optimizer`)**: Upgraded regex minifier into a full XML/SVG AST optimization pipeline stripping unused `<defs>`, hidden nodes, empty `<g>` wrappers, vendor metadata/namespaces (`inkscape:`, `sodipodi:`, `xmlns:xlink`), default attributes, and compacting `<path d="...">` coordinates & hex/named colors.
- **Visual SVG Vector Editor (`svg-editor` & Editor Mode)**: Interactive artboard canvas with Select/Move, Rectangle, Circle, Ellipse, Line, Polygon, Star, Freehand Pen, and Text tools; corner resize handles, Snap Grid (`Off`/`1px`/`2px`/`4px`/`8px`), live coordinate HUD, horizontal/vertical center alignment, Layers z-order & visibility controls, quick fill color swatches, `<path d="...">` editor, and `Ctrl+Z`/`Ctrl+Y` Undo/Redo.
- **Inspector, Codegen & Sprite Builder**: Side-by-Side & Split Slider visual diffing, Checker/Dark/Light canvas backgrounds, live Color Palette Swapper, raster PNG export (`16px`–`512px`), byte-savings progress meter, UTF-8 vs Base64 URI comparison, **React TSX / Angular / Vue 3 / CSS (`background` & `mask`)** codegen, XSS security sanitizer (`<script>`, `on*`, `<foreignObject>`, `javascript:`), and multi-file `<symbol>` Sprite Sheet Builder.
- **Context Menus**: Added rich viewport-anchored right-click context menus across the SVG Editor artboard (insert shapes at cursor, undo/redo, grid), shape/layer rows (center, bring to front/back, quick fill swatches, hide, duplicate, delete), Optimizer Studio previews (preset switcher, copy framework snippets, download PNG/SVG), and Batch Sprite rows.

### Changed
- **Service Worker**: Bumped PWA cache version to `dev-tools-pwa-v8`.

## [1.5.0] - 2026-12-13

### Added
- **Visual Validation Rule Designer (`validation-rules`)**: Complete interactive Condition → Group (`AND`/`OR`/`NOT`) → Effect → Target visual rule graph with Quick Rule & compound plain-English builder, inline editable Rule Table (filtering, mute/priority, inline arguments & messages), right-click context menus, cycle/contradiction diagnostics, interactive Live Test (`FormArray` row editor, Lock/Hide simulation, saved scenarios), SQL DDL/MERGE/Stored Procedure codegen & round-trip import (`sqlserver`, `postgresql`, `mysql`), self-contained Angular `ValidationRuleEngineService` (`.ts`), C# (`IValidatableObject` + `FluentValidation`), zero-dependency TypeScript server validator, `.spec.ts` generator, SQL `CREATE TABLE` DDL field import, and baseline Version Diffing.
- **New Architect, DB & Integration Tools**:
  - **Contract Diff Auditor (`contract-diff`)**: Compare `v1` vs `v2` OpenAPI, JSON Schema, SQL DDL, or JSON payloads for breaking changes, SemVer bump recommendations, changelogs, and SQL/TS/C# migrations.
  - **PII Scrubber & Seed Factory (`data-shield`)**: Deterministically mask and pseudonymize PII across JSON, SQL INSERT, CSV, and logs, or synthesize FK-ordered SQL, EF Core `HasData`, and TypeScript relational seed data from DDL.
  - **SQL Index Advisor & Proc Linter (`sql-advisor`)**: Cross-check `CREATE TABLE` DDL with queries/stored procedures for missing composite indexes, non-SARGable predicates, and SQL injection risks.
  - **Embeddable Swiss-Army Sidecar (`sidecar`)**: Live `?embed=1` chromeless sidecar simulator and scaffold generator for VS Code Webviews, Chrome DevTools MV3, Microsoft Teams, and portal widgets.
  - **Full-Stack Slice Generator (`fullstack-slice`)**: Generate SQL CRUD, EF Core, FluentValidation, ASP.NET Minimal API, Angular form/service, and `.http` tests as a `.zip` bundle.
  - **Visual Node Pipeline (`node-pipeline`)**, **In-Browser SQL Playground (`sql-playground`)**, **HAR & Mock API Studio (`mock-api`)**, **X-Ray Omni-Paste (`xray`)**, **Zero-Server P2P War Room (`war-room`)**, **WebMCP Agent Bridge (`webmcp`)**, and **Time-Travel History (`time-travel`)**.

### Changed
- **Monaco Dark & Light Contrast Polish**: Refined custom Monaco editor theme palettes for WCAG AA contrast across dark and light modes, plus `?embed=1` host theme synchronization and cross-tool Contract Diff handoff.
- **Service Worker**: Bumped PWA cache version to `dev-tools-pwa-v7`.

## [1.4.1] - 2026-12-10

### Added
- **PWA Update Prompt (`dev-tools-pwa-v6`)**: Service Worker `SKIP_WAITING` handshake and non-intrusive `"New version available"` banner with `Reload` and `Dismiss` actions in the app shell.
- **Automated UI & Style Regression Suite**: Added `.stylelintrc.json` (`npm run lint:styles`), Playwright + `axe-core` multi-viewport/theme audit (`npm run ui:check` / `npm run ui:check:smoke`), and `UI-CHECKLIST.md`.

### Changed
- **Diff Viewer Result Controls**: Moved `Inline | Split | Key Table | IDE Diff` mode switching and `Compare Rules` / `Text Rules` drawer into the `Difference Result` panel header.
- **Responsive Toolbars & Global Inline-Tool Spacing**: Regrouped UUID Generator options cleanly across rows, removed redundant non-wrapping `.opt-group` overrides across SQL/JSON tool styles, and moved `.field-label`, `.opt-group`, `.io-row`, and code surface styling into global `src/styles.scss` so inline-template tools share uniform spacing and 2-column desktop grids.
- **Single-Source Design Tokens & Performance**: Extracted remaining syntax, diagram canvas, highlight, backdrop, and selection colors into `src/_tokens.scss`, added `font-display: swap` + `preconnect` hints for Material Symbols, and added a 60,000-char guard in `SyntaxHighlightPipe`.

### Fixed
- **Accessibility & WCAG AA Contrast (0 Axe Violations across 64 Routes)**: Added numeric `aria-valuenow` defaults on resize separators, auto-labeled unlabeled editor `<textarea>`/`<input>` controls and made scrollable `<pre>`/`.card` output regions keyboard-focusable in `EditorAssistDirective`, fixed `role="group"` filter chips and star/arrow contrast on `tools-hub`, fixed `.match-index` contrast in light theme on `regex`, and added explicit labels on `chmod`, `semver`, `hash`, `uuid`, and `schema-designer` controls.
- **Mobile Clipping & Touch Targets**: Fixed `.brand-home` negative left margin clipping, `.dt-panel-title` wrapping on narrow cards, `.mode-switch` / `.sd-field-grid-2` wrapping at `360px`, and expanded `>= 40px` mobile touch targets with safe-area insets.

## [1.4.0] - 2026-12-10

### Added
- **Unified SQL Multi-Database Engine**: Shared `SQL_DIALECTS` registry, `SqlDialectService` (`tsql` default persisted preference), and `<app-sql-dialect-selector>` across SQL tools supporting SQL Server, PostgreSQL, MySQL, MariaDB, Oracle, SQLite, Snowflake, and BigQuery.
- **SQL Copy Variants & Advisor**: Copy SQL outputs as C# `@"..."` verbatim strings, C# `"""..."""` raw literals, or JS template literals; SQL Query Advisor lints non-SARGable `WHERE` expressions and implicit conversion clues (`lintSql`).
- **22 New Client-Side Tools**:
  - **SQL & Databases**: SQL Data Type Mapper (`sql-type-mapper`), SQL Dialect Cheat Sheet (`sql-cheatsheet`), SQL Execution Plan Viewer (`sql-plan` for `.sqlplan` XML), Stored Procedure CRUD Generator (`sql-sp-crud`).
  - **Angular / .NET**: DTO → FluentValidation / DataAnnotations (`dto-validator`), .NET Minimal API & Controller Scaffolder (`dotnet-endpoints`), .NET ↔ Angular Date Format Tester (`date-format-tester`), C# Controller → Angular `HttpClient` Service (`ng-service-gen`).
  - **JSON & Text**: XML / HTML / CSS Formatter & Minifier (`markup-formatter`), XPath 1.0 Query Tester (`xpath-tester`), Word, Char & Byte Counter (`text-counter`), XSS-Safe Markdown Preview & HTML Export (`markdown-preview`).
  - **Security, DevOps & Utilities**: TOTP Authenticator / 2FA (`totp`), Password & Entropy Analyzer (`password-tool`), Unix `chmod` Permission Calculator (`chmod`), Number Base & Byte Size Converter (`number-byte-converter`), HTTP Status & Header Reference (`http-reference`), SemVer 2.0 Comparer & Range Tester (`semver`), Docker Compose & Kubernetes YAML Validator (`k8s-compose-validator`), Offline SVG QR Code Generator (`qr-generator`), CSS Gradient / Box-Shadow & `px ↔ rem` Studio (`css-studio`), SVG Optimizer (`svg-optimizer`).
- **Navigation & URL State**: Added related-tool footer links inside `ToolShellComponent`, compressed `?z=` fragment hydration on startup (`hydrateShareStateFromLocation`) with a 4000-character URL size guard, and legacy group preference migration (`dev-tools-sections-v2`).

### Changed
- **Reorganized Sidebar & Design System**: Grouped tools into 6 workflows (`JSON & Data`, `Text`, `Security & Encoding`, `Utilities`, `SQL & Databases`, `Angular / .NET`), standardized `--dt-*` design tokens across dark and light themes with verified WCAG AA (`>= 4.5:1`) contrast and `>= 12px` minimum font sizes.
- **Extended Existing Tools**:
  - `sql-insert`: Added `SQL → JSON` and `SQL → CSV` parsing for `INSERT INTO` and Oracle `INSERT ALL`.
  - `sql-ddl-model`: Added `EF Core DbContext` Entity + Fluent API scaffold mode (`efcore-dbcontext`).
  - `log-unescape`: Added C# verbatim (`@"..."`), C# raw (`"""..."""`), SQL literal (`'...'`), and Regex escaping/unescaping.
  - `jwt`: Added `RS256` PKCS#8 PEM signing and offline Web Crypto 2048-bit RSA test keypair generation.
  - `ng-form`: Added `[Phone]`, `[CreditCard]`, `[Compare]` attributes and an Angular Material `<table mat-table>` generator tab.
  - `json-clean`: Added explicit JSON5/JSONC repair toggle and JSON5 sample preset.
  - `encode`: Added live image preview with pixel dimensions for decoded/encoded Base64 Data URIs.
- **Accessibility & Mobile Responsiveness**: Keyboard arrow resize on editor height splitters, `aria-label` coverage across all icon-only buttons, and single-column responsive stacking at narrow viewports (`<= 560px`).
- **Service Worker**: Bumped cache version to `dev-tools-pwa-v5`.

## [1.3.1] - 2026-12-09

### Added
- Integrated Monaco Editor & Diff Editor support for advanced schema and comparison workflows.
- Added Mock Data Web Worker client for off-main-thread dataset generation.
- Added SQL tokenizer and AST DDL parser enhancements.
- Added trackpad pan, scroll wheel zoom, pinch-zoom, context menus, and auto-save support in DB Schema / ERD Designer.

## [1.3.0] - 2026-12-07

### Added
- Interactive Database Schema & ER Diagram Designer with composite FKs, M:N wizard, snapshots, schema diff `ALTER` scripts, Mermaid/DBML/Prisma/EF Core/SVG/PNG exports, and SQL validation.
- Visual JSON Schema Designer (Draft 2020-12 / Draft-07) with `$defs`/`$ref` extraction, Ajv validation, and JSON Schema ↔ SQL conversion.
- Fuzzy `Ctrl+K` command palette with current-tool actions, `?` shortcut cheat sheet, pipeline recipes, and workspace settings export/import.

## [1.2.6] - 2026-11-28

### Added
- Renamed project to **Dev Tools** with `/dev-tools/` GitHub Pages configuration.
- Added Smart Hover tooltips across hexadecimal, Unix epoch, JWT, UUID, CIDR, and CRON tokens.
- Added shared Send-To handoffs, compressed fragment share URLs, and offline PWA Service Worker caching.
