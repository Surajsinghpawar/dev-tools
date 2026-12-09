# Changelog

All notable changes to **Dev Tools** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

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
