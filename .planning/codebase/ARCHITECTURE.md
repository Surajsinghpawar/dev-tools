---
last_mapped_commit: 4351be32433290b40cc7dfb06c8343b9ecd0159d
last_mapped_at: 2026-12-17
---
<!-- refreshed: 2026-12-17 -->
# Architecture

**Analysis Date:** 2026-12-17

## System Overview

```text
Browser / Node SSR
        |
`src/main.ts` / `src/main.server.ts`
        v
`src/app/app.ts` (application shell)
        |
`src/app/app.routes.ts` -- lazy standalone tool routes
        v
`src/app/<tool>/` components + templates + SCSS + utilities/workers
        |
`src/app/shared/` services, editors, persistence, catalogs, protocols
```

The project is a standalone Angular developer-tools SPA with optional Angular SSR/Express hosting. Each tool is an independently lazy-loaded route and performs transformations locally in the browser.

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Bootstrap | Starts browser or SSR Angular application | `src/main.ts`, `src/main.server.ts` |
| Application shell | Navigation, palette, preferences, global events, tool chrome | `src/app/app.ts`, `src/app/app.html` |
| Router | Maps public tool paths to lazy standalone components | `src/app/app.routes.ts` |
| Route host | Wraps active route with editor assistance and line-number behavior | `src/app/route-content/route-content.ts` |
| Tool feature | UI and transformation-specific behavior | `src/app/<tool>/` |
| Shared services | Cross-tool state, clipboard, drafts, favorites, editors, sidecar protocol | `src/app/shared/` |
| SSR server | Static assets, Angular rendering, optional Express endpoints | `src/server.ts` |

## Pattern Overview

**Overall:** Standalone Angular feature modules organized as lazy-loaded route slices, with a shared application shell and utility/service layer.

**Key Characteristics:**
- Standalone components are loaded with `loadComponent` rather than NgModules.
- Tool implementations commonly colocate `<name>.ts`, `.html`, `.scss`, `.util.ts`, specs, and workers.
- `TOOL_CATALOG` is the central metadata registry used by navigation, search, favorites, and tool handoffs (`src/app/shared/tool-catalog.ts`).
- CPU-heavy or large transformations can run in Web Workers, for example `src/app/json-converter/json-converter-worker.ts` and `src/app/diff-viewer/diff-view.worker.ts`.

## Layers

**Bootstrap and hosting:**
- Purpose: initialize browser/SSR runtime and serve the compiled application.
- Location: `src/main.ts`, `src/main.server.ts`, `src/server.ts`.
- Depends on: Angular platform, `@angular/ssr`, Express for Node hosting.

**Application shell:**
- Purpose: provide global layout, navigation, keyboard commands, preferences, update handling, and route-content wrapper.
- Location: `src/app/app.ts`, `src/app/app.html`, `src/app/route-content/route-content.ts`.
- Depends on: router, catalog, shared services.

**Feature tools:**
- Purpose: implement individual converters, inspectors, generators, and editors.
- Location: `src/app/<tool>/`, grouped further under `sql-tools/`, `java-tools/`, and `dotnet-tools/`.
- Depends on: local utility modules and selected shared editor/download/clipboard helpers.

**Shared infrastructure:**
- Purpose: reusable state, editor integration, persistence, communication, and transformation helpers.
- Location: `src/app/shared/`.
- Used by: shell and multiple feature tools.

## Data Flow

### Primary Request Path

1. Browser bootstraps `App` through `src/main.ts`.
2. `appConfig` installs hash-based routing and share-state initialization (`src/app/app.config.ts`).
3. `App` derives the current path and displays navigation from `TOOL_CATALOG` (`src/app/app.ts`, `src/app/shared/tool-catalog.ts`).
4. Router lazy-loads a standalone feature from `src/app/app.routes.ts`.
5. Feature parses input with its local utility, updates signals/forms, and renders output; shared clipboard/download services handle export.

### SSR Flow

1. `src/server.ts` serves `public`/compiled browser assets.
2. Requests not matching static assets are passed to `AngularNodeAppEngine`.
3. `src/main.server.ts` bootstraps `App` with merged server config (`src/app/app.config.server.ts`).
4. `src/app/app.routes.server.ts` selects client rendering for wildcard routes.

**State Management:** Angular signals and service-owned signals are used for shell state, preferences, favorites, drafts, and active-tool behavior. Browser persistence is handled through shared preference/favorites helpers and web storage; routing uses hash location.

## Key Abstractions

**Tool catalog:** `ToolCatalogEntry`, `TOOL_CATALOG`, and category groups in `src/app/shared/tool-catalog.ts` define discoverability metadata and route identities.

**Tool shell/editor integration:** `src/app/shared/tool-shell.ts`, `src/app/shared/code-editor.ts`, `src/app/shared/editor-panel.ts`, and `src/app/route-content/route-content.ts` standardize editor-related behavior.

**Cross-tool handoff:** `src/app/shared/tool-handoff.ts` and `src/app/shared/send-to.ts` move payloads between tools and support share links/drafts.

**Sidecar protocol:** `src/app/shared/sidecar-protocol.ts` and `src/app/shared/sidecar-bridge.service.ts` define validated postMessage communication for embedded hosts.

## Entry Points

**Browser:** `src/main.ts` — bootstraps the root component and registers the production service worker.

**SSR:** `src/main.server.ts` — bootstraps the server application configuration.

**Node host:** `src/server.ts` — Express static serving plus Angular SSR request handling.

**Application root:** `src/app/app.ts` — shell and global interaction coordinator.

## Architectural Constraints

- **Threading:** Browser UI runs on the Angular main thread; selected transformations use Web Workers (`src/app/*/*.worker.ts`).
- **Global state:** Root shell and singleton services hold shared mutable state, notably `src/app/app.ts` and services in `src/app/shared/`.
- **Routing:** Hash location is enabled in `src/app/app.config.ts`; preserve route aliases in `src/app/app.routes.ts` when renaming tools.
- **Feature isolation:** New tools should be lazy standalone components and keep transformation logic in a colocated utility where practical.

## Anti-Patterns

### Bypassing the catalog

**What happens:** A tool route or navigation item is added without `src/app/shared/tool-catalog.ts` metadata.
**Why it's wrong:** Search, grouping, favorites, recent tools, and handoff suggestions depend on catalog entries.
**Do this instead:** Add a catalog entry and route together in `src/app/shared/tool-catalog.ts` and `src/app/app.routes.ts`.

### Putting reusable transformation logic in templates

**What happens:** Parsing or generation logic is embedded in feature templates/components.
**Why it's wrong:** It reduces testability and makes the many tool variants harder to maintain.
**Do this instead:** Extract deterministic logic to `<tool>.util.ts` and test it with the colocated spec.

## Error Handling

**Strategy:** Tool-level validation reports user-facing errors in component state; bootstrap and SSR failures flow to console/Express error handling.

**Patterns:**
- Guard browser-only APIs with `typeof window !== 'undefined'` or platform checks (`src/main.ts`, `src/app/app.ts`).
- Catch parsing and conversion failures at the feature boundary and preserve editable input.
- Validate cross-window messages with `isValidSidecarMessage` before acting (`src/app/shared/sidecar-protocol.ts`).

## Cross-Cutting Concerns

**Logging:** `console.error`, `console.warn`, and `console.log` are used at runtime boundaries such as bootstrap, Teams initialization, and SSR server startup.

**Validation:** Local utility parsers and feature-specific validation; schema validation uses AJV in `src/app/json-schema/`.

**Authentication:** No application authentication layer detected; security-oriented tools operate locally on user-provided data.

---

*Architecture analysis: 2026-12-17*
