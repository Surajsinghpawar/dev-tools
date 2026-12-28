# Dev Tools Architecture & Contribution Guide

Everything in Dev Tools runs **100% client-side in the browser** using Angular 22 standalone components, signals, `OnPush` change detection, and Web Workers for large payloads. User inputs never leave the browser.

> **Tool Lookup:** See [TOOLS.md](./TOOLS.md) for the complete living index of all 80 tools (features, files, entry points, storage keys, and known bugs). Update `TOOLS.md` whenever you modify a tool.

## Repository Structure

```text
src/
├── main.ts                          # App bootstrap & production Service Worker (public/sw.js)
├── styles.scss                      # Global glass theme variables, shared SD/ctx-menu/modal CSS, reduced-motion
├── _shared.scss                     # SCSS mixins & palette variables for tool components
└── app/
    ├── app.ts / app.html / app.scss # App shell: sidebar, Ctrl+K palette, Preferences, ? cheat sheet, Changelog
    ├── app.routes.ts                # Lazy-loaded routes for every tool
    ├── app-version.ts               # Semantic version + build date shown in UI & changelog
    ├── shared/                      # Shared services, components, and utilities
    │   ├── tool-catalog.ts          # Authoritative tool registry, aliases, accepts/produces metadata & Hub payload detector
    │   ├── context-menu.service.ts  # Body-mounted viewport-clamped context menus with 1-level submenus & keyboard nav
    │   ├── tool-context-menu.ts     # Shared Send-To submenu builder & Sidebar/Hub navigation context menus
    │   ├── tool-handoff.ts          # Cross-tool payload + metadata handoff, local drafts, and #fragment share URLs
    │   ├── tool-actions.service.ts  # Per-tool Ctrl+K action registry, guide expansion trigger, & shortcut sheet state
    │   ├── app-preferences.ts       # Start page, default indent/EOL, pinned/hidden tools, recent history, settings export/import
    │   ├── pipeline.util.ts         # Client-side multi-step Transform Pipeline runner & saved custom recipes
    │   ├── changelog.data.ts        # Release history & pre-filled GitHub feedback issue builder
    │   ├── output-actions.ts        # Standardized Copy / Download / Share / Send-To toolbar row
    │   ├── send-to.ts               # Dropdown Send-To widget
    │   ├── json-tree.ts/.util.ts    # ARIA tree viewer with RFC 6901 pointer, TS inference, edit/sort & windowing
    │   └── json-tree.worker.ts      # Web Worker offload for JSON >= 40 KB
    ├── tool-guide/                  # Lazy-loaded per-tool guides & quick tips
    └── <feature-tool>/
        ├── <tool>.ts / .html / .scss
        ├── <tool>.util.ts           # Pure deterministic transformation/parsing functions (unit tested)
        └── <tool>.spec.ts
```

## How to Add a New Tool (#42+)

Adding a new client-side tool takes 5 small steps:

1. **Create a pure `*.util.ts`** inside `src/app/<my-tool>/<my-tool>.util.ts` with pure, framework-free functions and clear error messages (prefer line/column offsets where parsing).
2. **Create the standalone Angular component** `<my-tool>.ts`, `<my-tool>.html`, `<my-tool>.scss`:
   - Set `standalone: true` and `changeDetection: ChangeDetectionStrategy.OnPush`.
   - Use `<app-output-actions>` for standardized Copy / Download / Share / Send-To buttons.
   - Read incoming payloads via `ToolHandoffService.consume('<my-tool>')` and restore `#fragment` state via `readShareState()` / `readShareStateAsync()`.
   - Register key actions with `ToolActionsService.register(this.destroyRef, ...)` so `Ctrl+K` exposes them automatically.
   - Attach `ContextMenuService` on structured rows/nodes/cards (never override native menus on `<input>`, `<textarea>`, or `contenteditable`).
   - Save drafts using `saveToolDraft` / `readToolDraft` (respecting `isDraftMemoryEnabled()`).
3. **Register in [src/app/shared/tool-catalog.ts](src/app/shared/tool-catalog.ts)**:
   - Add an entry with `path`, `icon`, `label`, `group`, `category`, `keywords`, `aliases`, `accepts`, `produces`, `whenToUse`, and `summary`.
   - Updating `accepts` / `produces` automatically wires capability resolution (`resolveCompatibleTargets`) and fuzzy `Ctrl+K` search.
4. **Register the lazy route** in [src/app/app.routes.ts](src/app/app.routes.ts) using `loadComponent: () => import(...)`.
5. **Add guide metadata & unit tests**:
   - Add an entry in [src/app/tool-guide/tool-guides.data.ts](src/app/tool-guide/tool-guides.data.ts).
   - Add Vitest unit tests covering all exported functions in `<my-tool>.util.ts` and component interactions.

## Conventions

- **Styling & Overlays**: Component styles must stay under the `angular.json` budget (`40kB` warning / `44kB` error), and the initial bundle under `600kB` warning / `1MB` error. Global overlays (`app-ctx-menu`, modals) mount in `src/styles.scss` or directly on `document.body` so ancestor transforms/backdrop filters on routed views never shift `position: fixed` placement.
- **Tech Stack & Option Filtering**: `StackPreferencesService` (`shared/stack-preferences.ts`, key `dev-tools-stack-profile`) stores user-selected stacks, SQL dialects, code languages, frameworks, and soft/strict option mode. Tool navigation uses slim `shared/tool-catalog-nav.ts` (each entry tagged with `stacks: StackId[]`), the Stack Picker modal loads lazily via `@defer`, and `Ctrl+K` always searches all 80 tools with in-stack ranking.
- **Privacy & Offline PWA**: Never send user payloads to external endpoints. Share state belongs strictly in URL `#fragment` parameters (`#/<tool>?s=...` or `#/<tool>?z=...`). Bump `CACHE_NAME` in [public/sw.js](public/sw.js) when changing cached app shell assets.
- **Verification**: Run `npx tsc -p tsconfig.app.json --noEmit`, `npx ng test --watch=false`, and `npx ng build --configuration production --base-href /dev-tools/`.
