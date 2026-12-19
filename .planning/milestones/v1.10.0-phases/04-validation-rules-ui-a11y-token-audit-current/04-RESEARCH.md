# Phase 4: Validation Rules UI, A11y & Token Audit - Research

**Researched:** 2026-12-18
**Domain:** Angular 22 standalone component UI/UX, WCAG 2.2 AA accessibility, keyboard navigation, responsive layout, design-token compliance, and baseline test verification for `src/app/validation-rules/`
**Confidence:** HIGH (all source files read directly and all baseline checks executed in this session)

> **Scope note:** Strictly read-only audit against `src/app/validation-rules/`, `src/_tokens.scss`, `angular.json`, and the `/* Validation rule designer helper panels */` block in `src/styles.scss`. No source edits and no git commits were performed. Existing import/export utilities (`validation-rules-export.util.ts` 197,987 B, `validation-rules-import.util.ts` 56,713 B) are out of scope for refactoring per `REQUIREMENTS.md`.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| VR-01 | End-to-end UI/UX & a11y audit of `src/app/validation-rules/` (`validation-rules.{ts,html,scss}`, `_vr-panels.scss`, `field-select.ts`) | Full prioritized P1/P2/P3 audit matrix covering keyboard navigation, focus traps, ARIA semantics, `field-select.ts`, theme contrast, responsive breakpoints, DOM sinks, SSR guards, and dead/duplicate CSS. |
| VR-02 | Baseline test verification (`validation-rules.spec.ts`, `validation-rules-matrix.spec.ts`) plus build & style budget | Exact baseline numbers recorded below — **surfaces 2 pre-existing failing tests in `validation-rules.spec.ts`** caused by lazy `import('./validation-rules-export.util')` racing synchronous assertions. |
| VR-03 | Resolve all 7 pre-existing `stylelint` errors in `validation-rules.scss` | Exact line/col, rule, verbatim value, and verified `--dt-*` token mapping from `src/_tokens.scss` (light + dark theme inheritance verified). |
| VR-04 | Fix approved P1/P2 audit findings with automated test coverage and zero regressions | Actionable P1/P2 fix scope presented for user approval prior to planning Phase 4 execution (matching `v1.9.5` review-gate pattern). |
</phase_requirements>

## Summary

The Validation Rules Designer (`src/app/validation-rules/`) is a feature-rich, 100% client-side Angular workbench (`validation-rules.html`: 2,179 lines; `validation-rules.ts`: 3,122 lines; `field-select.ts`: 272 lines; `validation-rules.scss`: 244 lines; `_vr-panels.scss`: 318 lines). Production build succeeds cleanly with zero warnings (`initial` bundle `596.13 kB` / `600 kB` budget — only `3.87 kB` headroom!), and `validation-rules.scss` compressed CSS is `14.88 kB` (`37.2%` of the `40 kB` component style warning budget). No unsafe DOM sinks (`innerHTML`, `bypassSecurityTrust*`, `eval`, `new Function`) exist in the module, and `window` / `requestAnimationFrame` usages are SSR-guarded.

However, the audit uncovered **several concrete P1 functional/accessibility blockers** and **P2 token/CSS/theme/ARIA bugs** beyond the 7 `stylelint` errors:
1. **Baseline test regression (2/11 failing):** `validation-rules.spec.ts` fails at lines 244 and 358 because `codegenEffect` loads `validation-rules-export.util` via dynamic `import(...)` while the test asserts synchronously after `fixture.detectChanges()`. `validation-rules-matrix.spec.ts` passes **62/62**.
2. **Keyboard & focus blockers:** Global `f` shortcut hijacks `Ctrl+F` / `Cmd+F` browser Find; `Delete` / `Backspace` deletes canvas nodes even when focus is outside the canvas viewport; the `role="alertdialog" aria-modal="true"` delete confirmation dialog has no focus trap, initial focus, or focus restoration; canvas blocks (`div.vr-node`) have no keyboard selection/focusability; `field-select.ts` violates ARIA `listbox` hierarchy (wrapping `<input>` and sort buttons inside `role="listbox"`) and does not restore focus on pick/outside-click.
3. **Silent CSS/theme bugs:** `validation-rules.scss:166-167` references **non-existent `--dt-danger*` tokens** (falling back to hardcoded light-mode `#b42318` / `#fff1f0` in dark theme); `validation-rules.scss:202` writes invalid CSS `box-shadow: 0 0 0 2px var(--dt-focus-ring);` (double offset/blur, silently dropped by browsers); `validation-rules.html:1282` uses `colspan="7"` on an 8-column table; `FormArray` inputs in Live Test lack accessible labels.
4. **7 `stylelint` errors in `validation-rules.scss`** (3 × `< 12px` font size, 2 × `rgb()`, 2 × hex colors) — `_vr-panels.scss` has **0** `stylelint` errors. Additionally, an **out-of-scope** block in `src/styles.scss:2992-3012` (`/* Validation rule designer helper panels */`) carries **10 `color-no-hex` errors** for user awareness.

**Primary recommendation:** Gate Phase 4 planning on user approval of the P1/P2 scope below, starting with fixing the 7 `stylelint` errors + 2 invalid CSS/token bugs + the 2 failing baseline tests + P1 keyboard/dialog/ARIA fixes before considering Phase 5 UX enhancements.

## Baseline Metrics (VR-02)

All baseline commands were executed read-only on `2026-12-18` against a clean working tree (`git status --short` empty).

### Test Suite Results

| Command | Result | Duration | Notes |
|---------|--------|----------|-------|
| `npx ng test --no-watch --include=src/app/validation-rules/validation-rules.spec.ts` | **EXIT 1 — 9 passed, 2 failed (11 total)** | Build 8.504s · Tests 7.91s | Fails synchronously on lazy codegen signals; emits `NG0956` and Node `localStorage` warnings (details below). |
| `npx ng test --no-watch --include=src/app/validation-rules/validation-rules-matrix.spec.ts` | **EXIT 0 — 62 passed, 0 failed (62 total)** | Build 3.333s · Tests 4.12s | Clean pass across all 5 describe groups (operator×type matrix, date/datetime/time, graph semantics/ReDoS guard, `validateModel`, Angular reactive/ngModel/codegen). |

#### Exact `validation-rules.spec.ts` Baseline Failures (verbatim)

1. **`src/app/validation-rules/validation-rules.spec.ts:244:39`** — `renders improved ValidationRulesTool UI with collapsible panels, SQL DB view, Angular service view, undo/redo, and live test`:
   ```text
   AssertionError: expected '' to contain 'CREATE TABLE dbo.vr_rule_sets'
   - Expected
   + Received
   - CREATE TABLE dbo.vr_rule_sets
   ```
   Root cause `[VERIFIED: src/app/validation-rules/validation-rules.ts:534-566]`: `codegenEffect` invokes `void import('./validation-rules-export.util').then(...)` asynchronously, so `comp.generatedSqlScript()` is still `''` immediately after `fixture.detectChanges()`.

2. **`src/app/validation-rules/validation-rules.spec.ts:358:46`** — `supports 1-click Quick Rule builder, plain-English parsing, inline table edits, rule cloning, auto-effect wiring & test scenarios`:
   ```text
   AssertionError: expected '' to contain 'validate'
   - Expected
   + Received
   - validate
   ```
   Root cause: Same async `codegenEffect` race — `comp.generatedServerOrSpecCode()` is `''` immediately after `fixture.detectChanges()`.

#### Exact Test Stderr Warnings

- `NG0956: The configured tracking expression (track by identity) caused re-creation of the entire collection of size 3.` during test `imports fields across TypeScript, C#, Java, Go, Python, GraphQL, Prisma, Zod, YAML, OpenAPI, CSV, and plain lists` (`validation-rules.spec.ts:617`). Likely triggered by a `track` expression in a child panel or `preview.details` (`validation-rules.html:209`).
- `(node:15884) ExperimentalWarning: localStorage is not available because --localstorage-file was not provided.` (Vitest/Node runtime warning).

### Stylelint Baseline

| Command | Result |
|---------|--------|
| `npx stylelint "src/app/validation-rules/*.scss" --formatter=verbose` | **EXIT 1 — 7 errors, 0 warnings** (2 files checked) |
| — `src/app/validation-rules/validation-rules.scss` | **7 errors, 0 warnings** (`declaration-property-value-disallowed-list`: 3, `function-disallowed-list`: 2, `color-no-hex`: 2) |
| — `src/app/validation-rules/_vr-panels.scss` | **0 errors, 0 warnings** |
| *Out-of-scope check:* `npx stylelint "src/styles.scss"` (lines 2991–3013) | **10 `color-no-hex` errors** inside `/* Validation rule designer helper panels */` (fallback hexes in `var(..., #...)` — out of scope per `REQUIREMENTS.md:31` unless user approves touching `src/styles.scss`) |

### Style Budget & Sass Compressed Size

From `[VERIFIED: angular.json:48-59]`:
- `anyComponentStyle`: `maximumWarning: "40kB"`, `maximumError: "44kB"`
- `initial`: `maximumWarning: "600kB"`, `maximumError: "1MB"`

Measured with Dart Sass (`style: 'compressed'`):

| Stylesheet | Source Size | Compressed Size | Where Bundled | Budget Status |
|------------|-------------|-----------------|---------------|---------------|
| `src/app/validation-rules/validation-rules.scss` | 15,638 B (244 lines) | **14,885 B (`14.88 kB` / `14.54 KiB`)** | Component stylesheet (`styleUrl: './validation-rules.scss'`, `validation-rules.ts:105`, `ViewEncapsulation.None`) | **37.2% of `40 kB` warning budget (`25.12 kB` headroom)** |
| `src/app/validation-rules/_vr-panels.scss` | 15,016 B (318 lines) | **14,217 B (`14.22 kB`)** | Global `styles.scss:3` (`@use './app/validation-rules/vr-panels';`) | Part of global `styles-Q3BKS4AY.css` (`108.71 kB` raw) |
| *Combined hypothetical* | 30,654 B | 29,102 B (`29.10 kB`) | — | Would still fit under `40 kB` warning budget |

### Production Build Baseline (`npm run build`)

- **Result:** **EXIT 0** (18.691s) — **zero warnings** on `validation-rules` or any component style budget.
- **Initial total:** `596.13 kB` raw / `140.46 kB` estimated transfer (`main-UQD2FMOD.js` `487.42 kB` + `styles-Q3BKS4AY.css` `108.71 kB`). **Only `3.87 kB` below the `600 kB` warning budget!** (Avoid adding heavy static imports to `main` or `styles.scss`!)
- **Lazy chunks relevant to this module:**
  - `validation-rules` (`chunk-DQ0cGI-j.js`): `366.57 kB` raw / `74.14 kB` transfer
  - `validation-rules-export-util` (`chunk-CE-RYrkS.js`): `170.68 kB` raw / `29.55 kB` transfer

## All 7 `stylelint` Errors & Verified Token Mapping (VR-03)

Rule configuration `[VERIFIED: .stylelintrc.json:8-29]`:
- `color-no-hex`: forbids hex colors
- `function-disallowed-list`: forbids `["rgb", "rgba", "hsl", "hsla"]`
- `declaration-property-value-disallowed-list`: forbids `font(-size)` matching `/^(?:[0-9]|1[01])(?:\.\d+)?px\b/` (min 12px)

| # | Location (`line:col`) | Rule | Verbatim Current Declaration | Exact `--dt-*` Replacement | Light Theme (`src/_tokens.scss`) | Dark Theme (`html.dark-theme`) |
|---|-----------------------|------|------------------------------|----------------------------|----------------------------------|--------------------------------|
| 1 | `validation-rules.scss:48:59` | `declaration-property-value-disallowed-list` | `.vr-save-status { color: var(--dt-text-muted); font-size: 11px; white-space: nowrap; }` | `font-size: var(--dt-font-xs);` | `--dt-font-xs: 12px;` (`:9`) | Inherited from `:root, html` (`12px`) |
| 2 | `validation-rules.scss:56:129` | `function-disallowed-list` | `.vr-confirm-backdrop { ... background: rgb(0 0 0 / 54%); }` | `background: var(--dt-backdrop);` | `--dt-backdrop: rgba(2, 4, 12, 0.56);` (`:178`) | Inherited from `:root, html` (`rgba(2, 4, 12, 0.56)`) |
| 3 | `validation-rules.scss:57:212` | `function-disallowed-list` | `.vr-confirm-dialog { ... box-shadow: 0 18px 50px rgb(0 0 0 / 28%); ... }` | `box-shadow: var(--dt-shadow-popover);` | `--dt-shadow-popover: 0 14px 32px -8px rgba(15, 23, 42, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08);` (`:106`) | `--dt-shadow-popover: 0 18px 40px -8px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08);` (`:299`) |
| 4 | `validation-rules.scss:58:146` | `declaration-property-value-disallowed-list` | `.vr-rule-card-status { ... font-size: 11px; ... }` | `font-size: var(--dt-font-xs);` | `--dt-font-xs: 12px;` (`:9`) | Inherited (`12px`) |
| 5 | `validation-rules.scss:62:65` | `declaration-property-value-disallowed-list` | `.vr-rule-card-message { color: var(--dt-text-muted); font-size: 11px; }` | `font-size: var(--dt-font-xs);` | `--dt-font-xs: 12px;` (`:9`) | Inherited (`12px`) |
| 6 | `validation-rules.scss:166:105` | `color-no-hex` | `.vr-table-btn.danger { border-color: var(--dt-danger-border, var(--dt-border)); color: var(--dt-danger, #b42318); }` | `border-color: var(--dt-error-border); color: var(--dt-error);` | `--dt-error-border: rgba(185, 28, 28, 0.36);` (`:75`), `--dt-error: #b91c1c;` (`:73`) | `--dt-error-border: rgba(255, 168, 173, 0.38);` (`:273`), `--dt-error: #ffa8ad;` (`:271`) |
| 7 | `validation-rules.scss:167:62` | `color-no-hex` | `.vr-table-btn.danger:hover { background: var(--dt-danger-bg, #fff1f0); }` | `background: var(--dt-error-bg);` | `--dt-error-bg: #feeceb;` (`:74`) | `--dt-error-bg: rgba(239, 68, 68, 0.17);` (`:272`) |

> **Important dark-theme bug in #6 & #7:** `--dt-danger`, `--dt-danger-border`, and `--dt-danger-bg` **do not exist anywhere in `src/_tokens.scss`**. Currently `.vr-table-btn.danger` renders dark red (`#b42318`) on dark navy (`--dt-surface-2: #1b2238`) with a near-white `#fff1f0` hover flash in dark mode. Switching to `--dt-error*` fixes both `stylelint` AND dark-mode WCAG contrast!

### `_vr-panels.scss` Token & Size Check

- **Stylelint violations:** **0 errors, 0 warnings.**
- **Font sizes `< 12px`:** **None found.**
- **Raw pixel font sizes (token hygiene, P3):** `_vr-panels.scss:292` (`12px`), `:294` (`12px`), `:298` (`13px`), `:301` (`13px !important`), `:302` (`12px`), `:304` (`13px`), `:308` (`12px`) — can map to `var(--dt-font-xs)` (`12px`) and `var(--dt-font-md)` (`13px`). Also `validation-rules.scss:57` uses `font-size: 18px` → `var(--dt-font-xl)`.
- **Global stylesheet warning (out of scope for VR-03):** `src/styles.scss:2992-3012` defines 12 `.vr-*` helper selectors with **10 `color-no-hex` errors** from hex fallbacks (`#64748b`, `#475569`, `#e2e8f0`, `#2563eb`). All four tokens (`--dt-text-muted`, `--dt-border`, `--dt-accent`) already exist in both light and dark themes in `src/_tokens.scss`. Do not touch `src/styles.scss` without explicit user approval (`REQUIREMENTS.md:31`).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|--------------|----------------|-----------|
| Rule evaluation, diagnostics, version diff, undo/redo history | Browser / Client (`validation-rules.ts`, `validation-rules.util.ts`) | — | 100% client-side execution mandatory (`REQUIREMENTS.md:29`); localStorage draft persistence via `tool-handoff.ts`. |
| Searchable/sortable field picker overlay | Browser / Client (`field-select.ts`, CDK Overlay) | Global overlay styling (`_vr-panels.scss`) | Prevents clipping inside CSS-transformed canvas nodes & scrollable table containers. |
| SQL / Angular / C# / Spec codegen & import parsing | Browser / Client (lazy ES modules) | — | Dynamically imported (`validation-rules-export.util.ts`, `validation-rules-import.util.ts`) to keep initial bundle under `600 kB`. |
| Confirmation dialogs, tabs, keyboard shortcuts, ARIA | Browser / Client (`validation-rules.html`, `validation-rules.ts`) | — | Direct DOM/focus lifecycle ownership in the standalone component. |
| Theme tokens (light & dark) | Shared Design System (`src/_tokens.scss`) | `validation-rules.scss`, `_vr-panels.scss` | Single source of truth verified by `stylelint`. |

## Prioritized Audit Findings (VR-01)

### P1 — Accessibility, Keyboard & Functional Blockers

| ID | Category | File & Lines | Finding | Impact | Recommended Fix |
|----|----------|--------------|---------|--------|-----------------|
| **P1-01** | Baseline Tests | `validation-rules.spec.ts:244, 358`; `validation-rules.ts:534-566` | Two tests fail synchronously (`''` expected to contain `'CREATE TABLE dbo.vr_rule_sets'` and `'validate'`) because `codegenEffect` uses async `import('./validation-rules-export.util')`. | Baseline CI/test suite is **RED** (9/11 passing). | Await dynamic import resolution (`await fixture.whenStable()` or wait until `!comp.codegenPending()`) in those two tests. |
| **P1-02** | Keyboard Hijack | `validation-rules.ts:737-739` | `else if (ev.key.toLowerCase() === 'f')` toggles fullscreen **without checking `!ev.ctrlKey && !ev.metaKey && !ev.altKey`**. | Pressing **Ctrl+F / Cmd+F** hijacks browser Find and throws the designer into fullscreen! | Guard with `!ev.ctrlKey && !ev.metaKey && !ev.altKey` (also consider scoping `f` or checking `ev.repeat`). |
| **P1-03** | Destructive Key Leak | `validation-rules.ts:752-757` | `Delete` / `Backspace` deletes `selectedNodeIds()` whenever `centerView() === 'canvas'`, **even when focus is outside `.vr-canvas-viewport`** (e.g., on a toolbar button or top-card control). Compare line 758 (`Ctrl+A`) and line 761 (`Arrow*`), which properly guard `target?.closest('.vr-canvas-viewport')`. | Accidental node deletion when pressing Backspace/Delete while navigating buttons or after clicking a control. | Add `&& target?.closest('.vr-canvas-viewport')` guard (and ideally ignore when `pendingDelete()` is open). |
| **P1-04** | Dialog Focus Mgmt | `validation-rules.html:248-257`; `validation-rules.ts:740-745, 1055-1094` | `role="alertdialog" aria-modal="true"` delete confirmation dialog does **not** move focus into the dialog on open, has **no Tab focus trap** (Tab escapes behind backdrop to page controls), and does **not** restore focus to the trigger button on cancel/confirm/Escape. Also `Escape` is skipped if focus lands on an input (`:728`). | WCAG 2.4.3 / WAI-ARIA Dialog APG violation for keyboard & screen-reader users. | Use Angular CDK `A11yModule` (`cdkTrapFocus` + `cdkTrapFocusAutoCapture` — already installed alongside `@angular/cdk/overlay`) or capture/restore `document.activeElement` on open/close. |
| **P1-05** | Canvas Keyboard Access | `validation-rules.html:708-710, 761-777`; `validation-rules.ts:758-777` | Viewport declares `role="application"` and promises arrow-key moving, but individual `.vr-node` blocks have **no `tabindex`, `role`, `aria-label`, or `keydown` handler**. Keyboard users cannot Tab to, select, or cycle between blocks. `Shift+F10` (`:774`) hardcodes `clientX: 420, clientY: 280` instead of the selected node's rect. | Canvas rule authoring is effectively mouse-only for selecting blocks. | Make `.vr-node` focusable (`tabindex="0"`, `role="group"`, `[attr.aria-label]`, Enter/Space to select), add `Tab`/arrow cycling note, and compute `Shift+F10` menu coords from the node element's `getBoundingClientRect()`. |
| **P1-06** | `field-select` ARIA & Focus | `field-select.ts:43, 66-84, 121-131, 218, 224-226, 248-271` | (a) `role="listbox"` wraps the search `<input>` and sort `<button>` group — **invalid ARIA 1.2 hierarchy** (`listbox` may only contain `option`/`group`). (b) Trigger lacks `aria-haspopup="listbox"` and `aria-controls`. (c) Search `<input>` lacks `role="combobox"`, `aria-autocomplete="list"`, `aria-activedescendant`, and options lack unique `id`s. (d) `pickField()` and `onOutsideClick()` do **not** restore focus to `triggerBtn` (only `Escape` does). (e) No `Home`/`End` handling and highlighted option is not scrolled into view (`scrollIntoView({ block: 'nearest' })`). | Screen readers misannounce the picker; picking a field via Enter/click drops focus to `<body>`; long field lists scroll off-screen while arrowing. | Move `role="listbox"` onto `.vr-fs-list`, put `role="dialog"` or wrapper div on `.vr-fs-menu`, wire `aria-controls` / `aria-haspopup` / `aria-activedescendant` + unique option IDs, add `Home`/`End` + `scrollIntoView`, and restore focus to `triggerBtn` on `pickField()` (and guard `setTimeout` with `DestroyRef`). |
| **P1-07** | Unlabeled FormArray Inputs | `validation-rules.html:2025-2061` | Inside Live Test `FormArray` rows, the `<input>` and `<select>` controls have no `id`/`for` link to the `<span>` label and no `aria-label` (even top-level Live Test controls at `:1931` properly use `[attr.for]` + `[id]`). | Screen readers announce bare "checkbox" / "combobox" / "edit text" with no field or row name. | Add unique `[id]="'vr-arr-' + arrGrp.arrayKey + '-' + rowIdx + '-' + col.field.id"` with `<label [attr.for]="...">` (or `[attr.aria-label]="col.field.label + ' row ' + (rowIdx + 1)"`). |

### P2 — Design Tokens, Invalid CSS, Theme Contrast & ARIA Gaps

| ID | Category | File & Lines | Finding | Impact | Recommended Fix |
|----|----------|--------------|---------|--------|-----------------|
| **P2-01** | Stylelint (7 errors) | `validation-rules.scss:48, 56, 57, 58, 62, 166, 167` | All 7 pre-existing `stylelint` errors (3 × `font-size: 11px`, `rgb(0 0 0 / 54%)`, `rgb(0 0 0 / 28%)`, 2 × hex fallback colors on **non-existent `--dt-danger*` tokens**). | Fails `stylelint`; dark-mode `.vr-table-btn.danger` renders unreadable `#b42318` on dark navy and flashes `#fff1f0` on hover. | Apply exact `--dt-*` table in VR-03 section (`--dt-font-xs`, `--dt-backdrop`, `--dt-shadow-popover`, `--dt-error-border`, `--dt-error`, `--dt-error-bg`). |
| **P2-02** | Invalid CSS | `validation-rules.scss:202` | `.vr-node.selected { box-shadow: 0 0 0 2px var(--dt-focus-ring); }` expands to `box-shadow: 0 0 0 2px 0 0 0 2px rgba(...)` because `--dt-focus-ring` already includes `0 0 0 2px` (`src/_tokens.scss:98, 296`). | **Invalid declaration — silently dropped by browsers**; selected canvas node loses its focus ring! | Replace with `box-shadow: var(--dt-focus-ring);`. |
| **P2-03** | Broken Table HTML | `validation-rules.html:996-1007, 1282` | Table has **8 `<th>` columns** (Select, On, Condition, Effect, Target, Prio, Live State, Actions), but empty state row uses `<td colspan="7">`. | Empty state stops 1 column short, leaving a ragged gap on the right. | Change to `colspan="8"`. |
| **P2-04** | Invalid `tablist` / `radiogroup` ARIA | `validation-rules.html:524, 973, 1294, 1300, 1380, 1387, 1487, 1583` | `vr-table` status filter (`:973`) has `role="tablist"` with buttons missing `role="tab"` and `[attr.aria-selected]`. Seven `role="radiogroup"` button bars (`:524`, `:1294`, `:1300`, `:1380`, `:1387`, `:1487`, `:1583`) lack `role="radio"` and `[attr.aria-checked]` (only `vr-effect-grid` at `:1633` implements them properly). | Screen readers do not announce active filter/dialect/scope/combinator selection. | Add `role="tab"` + `[attr.aria-selected]` on `:973-978`, and `role="radio"` + `[attr.aria-checked]` on all 7 `radiogroup` button sets. |
| **P2-05** | Missing Tab Panel Wiring | `validation-rules.html:308-359, 1422-1450` | Center and Inspector `role="tablist"` groups lack `aria-controls` on tabs, `role="tabpanel"` + `aria-labelledby` on panels, roving `tabindex`, and `ArrowLeft`/`ArrowRight` switching. | Incomplete WAI-ARIA Tabs pattern. | Wire `id` / `aria-controls` / `role="tabpanel"` and arrow-key tab navigation. |
| **P2-06** | Missing `:focus-visible` & Edge Del Opacity | `validation-rules.scss:64, 157-167, 188, 191-192, 237`; `_vr-panels.scss:78, 80, 133, 200, 219, 240, 275` | `.vr-edge-del` (`:192`) changes `opacity: 0.8` → `1` on `:hover` without `:focus-visible`. `.vr-fs-trigger` (`_vr-panels.scss:133`) strips `outline: none` with only border-color change (no `box-shadow: var(--dt-focus-ring)`). Most other interactive buttons lack explicit `:focus-visible` rings matching `:hover`. (Note: no `opacity: 0` / `display: none` hover-only reveals exist in `src/app/validation-rules/*.scss`.) | Low keyboard focus visibility, especially on dark surfaces and the floating wire-delete button. | Add `:focus-visible` paired with `:hover` and `box-shadow: var(--dt-focus-ring)` on `.vr-fs-trigger`, `.vr-edge-del`, `.vr-node-del`, `.vr-add-chip`, `.vr-table-btn`, `.vr-effect-chip`, `.vr-fs-sort-btn`. |
| **P2-07** | Target Size (WCAG 2.5.8) | `validation-rules.scss:191-192` | Desktop `.vr-edge-del` and `.vr-node-del` are `20px × 20px` (below the 24×24px WCAG 2.2 AA minimum target size; mobile override at `_vr-panels.scss:282-284` correctly sets `40px` below `760px`). | Difficult to click/tap accurately on desktop & tablet (`761px–1024px`). | Increase desktop `.vr-edge-del` / `.vr-node-del` to `min-width: 24px; min-height: 24px;` (adjust `.vr-edge-del` offset from `-10` to `-12` in `validation-rules.html:745-746`). |
| **P2-08** | Generic Icon Button Labels | `validation-rules.html:749, 794, 150, 1896` | Every wire delete button says `"Disconnect rule wire"` and every node delete button says `"Delete rule block"` — identical across all blocks/wires. | Screen-reader users browsing button lists cannot tell which block or wire they're deleting. | Use contextual `[attr.aria-label]`, e.g. `'Delete ' + nodeSummaryTitle(node)` and `'Disconnect wire from ' + wire.fromLabel + ' to ' + wire.toLabel`. |
| **P2-09** | `Escape` Incomplete & Popover Controls | `validation-rules.ts:740-751`; `validation-rules.html:96, 124, 188, 618` | `Escape` does not close `historyOpen()`, `examplesOpen()`, `ioDrawer()`, or `quickRuleOpen()`. Toggles at `:96` (`History`) and `:124` (`Browse examples`) have `aria-expanded` but no `aria-controls`. `quickRuleOpen` toggle (`:618, :961`) lacks `aria-expanded`. | Inconsistent keyboard dismissal and missing ARIA relationship on disclosures. | Close open transient drawers/panels on `Escape` (respecting precedence: `ctxMenu` → `pendingDelete` → `wiringFromNodeId` → `historyOpen`/`examplesOpen`/`ioDrawer` → `isFullscreen`), and add `aria-controls` / `aria-expanded`. |
| **P2-10** | `field-select` Empty State & Sort State | `field-select.ts:86-117, 146`; `_vr-panels.scss:157-163` | Sort buttons (`Order`, `A–Z`, `Z–A`, `Type`) lack `[attr.aria-pressed]`. Empty state `"No fields match ..."` lacks `role="status"` and a clear-search button. Menu uses `--dt-surface` / `--dt-shadow-card` instead of `--dt-popover-bg` / `--dt-shadow-popover`. | Missing toggle-button state and live announcement; slightly weaker elevation in dark mode. | Add `[attr.aria-pressed]`, `role="status"` + clear button, and switch `.vr-fs-menu` to `--dt-popover-bg` / `--dt-shadow-popover`. |
| **P2-11** | Global CDK Overlay Override | `_vr-panels.scss:83-102` | Raw `.cdk-overlay-container`, `.cdk-global-overlay-wrapper`, and `.cdk-overlay-pane` (`z-index: 1050`) are defined inside `_vr-panels.scss`, which is `@use`d globally in `src/styles.scss:3`. | Can override Angular Material's own overlay z-index/positioning rules across unrelated tools (risk if Material dialogs/menus expect default CDK overlay CSS). | Verify stacking vs `MatMenu`/`MatDialog` or scope pane rules via `cdkConnectedOverlayPanelClass="vr-fs-overlay-pane"` instead of styling global `.cdk-overlay-pane`. |
| **P2-12** | Out-of-Scope `src/styles.scss` Hex Fallbacks | `src/styles.scss:2992-3012` | 12 `.vr-*` helper selectors at the tail of `src/styles.scss` contain **10 `color-no-hex` errors** (`#64748b`, `#475569`, `#e2e8f0`, `#2563eb`). | Keeps `npm run lint:styles` noisy even after fixing `validation-rules.scss` (requires explicit approval to edit `src/styles.scss`). | Flag for optional follow-up: strip redundant hex fallbacks since `--dt-text-muted`, `--dt-border`, `--dt-accent` are defined in both themes. |

### P3 — Minor Polish, Responsive Edge Cases & Maintainability

| ID | Category | File & Lines | Finding | Notes / Recommendation |
|----|----------|--------------|---------|------------------------|
| **P3-01** | Dead / Unused CSS | `_vr-panels.scss:62` | `.vr-wrap-seg` is never referenced in `validation-rules.html`, `validation-rules.ts`, or `field-select.ts`. | Safe to remove during cleanup. |
| **P3-02** | Duplicate / Split Styles | `validation-rules.scss` vs `_vr-panels.scss` vs `src/styles.scss:2991-3013` | 12 selectors appear across both `validation-rules.scss` and `_vr-panels.scss` (`.vr-table`, `.vr-english-item`, `.vr-test-card`, `.vr-chip`, `.vr-diag-card`, `.vr-diag-badge`, `.vr-diff-copy`, `.vr-inline-field`, `.vr-mini-btn`, `.vr-ctrl`, `.vr-q-word`, `.vr-canvas-tip`), and 12 more sit at the end of `src/styles.scss`. `_vr-panels.scss` also re-opens `app-validation-rules { ... }` at `:290-318` overriding its own `:54-55` rules. | Consolidate when convenient (remember `initial` bundle only has `3.87 kB` headroom, so moving styles *out* of global `styles.scss` actually helps initial budget!). |
| **P3-03** | Raw Pixel Font Sizes & `!important` | `_vr-panels.scss:292, 294, 298, 301, 302, 304, 308`; `validation-rules.scss:57` | Hardcoded `12px`/`13px`/`18px` and `font-size: 13px !important` (`_vr-panels.scss:301`) bypass tokens (still passes stylelint since `>= 12px`). `_vr-panels.scss:294` uses `border-radius: 50%` instead of `var(--dt-radius-pill)`. | Replace with `var(--dt-font-xs)`, `var(--dt-font-md)`, `var(--dt-font-xl)`, `var(--dt-radius-pill)`. |
| **P3-04** | Responsive `761–820px` & Table Overflow | `validation-rules.scss:44-46, 98-99`; `_vr-panels.scss:3, 279-287` | At `761px–820px`, `.vr-workspace` collapses to 1 column (`820px`), but touch targets (`40px`) and `min-width: 0` overrides only kick in at `max-width: 760px`. In Table View, the 8-column `.vr-table` scrolls horizontally inside `.vr-table-wrap` (no page overflow — good), but lacks sticky `thead` / sticky Actions column. | Align mobile override or add sticky table header (`position: sticky; top: 0;`). |
| **P3-05** | `NG0956` Track Warning & Timer Cleanup | `validation-rules.ts:1238, 2971, 3042, 3088-3089`; `validation-rules.spec.ts:617` | Four `setTimeout` calls lack `clearTimeout` on `DestroyRef.onDestroy` (`saveStatusTimer` is cleared on reschedule, not destroy; `copyNote` and `suppressNextPortClick` aren't cleared). `imports fields...` test emits `NG0956` (size 3). | Track timers or use `DestroyRef.onDestroy` cleanup; audit `track` expression triggering `NG0956`. |
| **P3-06** | `.vr-live-pill` Muted State | `validation-rules.html:1244`; `validation-rules.scss:218-220` | Table `Live State` shows `MUTED`, `TRUE`, or `FALSE`, but `.vr-live-pill` has no `.muted` modifier (only `.on` and `.err`), so muted rows look identical to false rows. | Add `[class.muted]="!row.enabled"` and a dashed muted style matching `.vr-state-badge.muted`. |
| **P3-07** | Template Helper Calls & File Size | `validation-rules.ts` (3,122 lines), `validation-rules.html` (2,179 lines) | Template invokes helper methods (`getFieldById`, `getOperatorsForFieldId`, `fieldRuleExplanations`, `priorityPosition`, `getScenarioCoverage`, `getUpstreamConditionNodesForEffect`, etc.) directly inside `@for` loops. `OnPush` mitigates cost, though memoization or computed view-models would reduce work on large rule sets. Also `validation-rules.html:1896` relies on `×` character instead of `<mat-icon>` (accessible via `aria-label`, minor visual inconsistency). | Keep concise for Phase 4; do **not** refactor export/import utils. |
| **P3-08** | `vr-test-failure-rule` Wrapping | `validation-rules.scss:64` | `<small>Open rule</small>` has no `white-space: nowrap`, so narrow inspector panes can wrap it onto 2 lines. | Add `white-space: nowrap;`. |
| **P3-09** | `vr-table-wrap` SVG Wire Click | `validation-rules.html:724-735` | Single-clicking an SVG `<path class="vr-wire">` immediately deletes the connection (no Undo toast mentioning which wire, though Undo works via `Ctrl+Z`). | Add a brief toast (`flashCopyNote('Disconnected wire — Ctrl+Z to undo')`). |

### Security & SSR Check (VR-01)

- **Unsafe DOM sinks:** **None found** across all `.ts` and `.html` files in `src/app/validation-rules/` (`innerHTML`, `outerHTML`, `document.write`, `bypassSecurityTrust*`, `eval(`, `new Function`, `insertAdjacentHTML` → 0 hits).
- **SSR-unsafe globals:** **Properly guarded.**
  - `validation-rules.ts:705-716`: `if (typeof window !== 'undefined')` wraps `pointermove`/`pointerup` listeners and cleanup.
  - `validation-rules.ts:720, 1490`: `if (typeof requestAnimationFrame !== 'undefined')` guards both `rAF` calls.
  - `validation-rules.ts:725`: `@HostListener('window:keydown', ...)` is managed safely by Angular.
  - No direct `document.*`, `localStorage.*`, `sessionStorage.*`, or `navigator.*` calls in `src/app/validation-rules/*.ts` (draft persistence goes through shared `readToolDraft` / `saveToolDraft`).
- **Component stylesheet/logic note:** Zero new npm dependencies required for any recommended fix (`@angular/cdk/a11y` ships with `@angular/cdk`, already imported in `field-select.ts:1`).

## Candidate Phase 5 UX / Workflow Enhancements

Concrete, targeted improvements drawn directly from the current templates & code (for Phase 5 scoping after Phase 4 completes):

1. **Quick Rule Builder (`validation-rules.html:405-609`):**
   - Plain-English parser currently clears `quickEnglishText` on success (`:1775`) with no inline example chips or syntax hints (users only see 1 placeholder). Add clickable example chips + live parsed preview before clicking "Build from Text".
   - `quickRuleOpen` does not auto-focus the plain-English input when opened (`toggleQuickRuleBar` only calls `scrollIntoView`).
   - Add enum/boolean-aware value pickers for **extra conditions** (`:564-571` currently renders a plain text `<input>` even for enum/boolean fields!) and compound table rows (`:1144-1150`).
2. **`FieldSelectComponent` (`field-select.ts`):**
   - Add clear-search (`×`) button, match count hint, `Home`/`End` navigation, `scrollIntoView({ block: 'nearest' })` while arrowing, and optional type badges/grouping when schemas exceed ~20 fields.
   - Persist preferred `sortMode` per session (currently resets on every instance/mount).
3. **Live Test Feedback & Coverage (`validation-rules.html:1850-2075`):**
   - Add inline validation feedback for `min`/`max`/`pattern`/`customError` directly next to priority/constraint inputs in the Inspector (`:1707-1713`), e.g., warn immediately when a regex pattern is invalid or flagged unsafe (ReDoS).
   - Provide a 1-click "Generate failing/passing sample" or "Clear scenario filter" helper when `scenarioCoverage().uncoveredRules.length > 0`.
4. **Canvas & Table Navigation:**
   - Add a compact undo toast when clicking an SVG wire to disconnect it (`removeEdge`, `:1135`).
   - Add sticky header row in Table View (`_vr-panels.scss:4-11`) and show rule count badge per filter tab (`All`, `True`, `Muted`, `Audit`).
   - Support keyboard node cycling (`[` / `]` or `Alt+Arrow`) and expose a visible keyboard-shortcuts legend inside the `?`/help `<details>` (`validation-rules.html:143-146`).
5. **Priority Input Clarity (`validation-rules.ts:1812-1818`):**
   - When the user clears the priority `<input type="number">`, `if (!trimmed) return;` silently leaves the old value in state while the input looks blank. Reset/sync displayed value or show inline validation error (`0–9999`).

## Assumptions Log

*No unverified `[ASSUMED]` claims — all findings, metrics, token definitions, and line citations were verified directly against repository files and CLI output in this session.*

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| — | All claims verified in this session | — | — |

## Environment Availability

| Dependency | Required By | Available | Version / Note | Fallback |
|------------|-------------|-----------|----------------|----------|
| Node.js / npm / Angular CLI (`ng`) | Baseline tests & build | ✓ | Verified via `ng test`, `npm run build` | — |
| Vitest | `ng test` runner | ✓ | `v4.1.12` (reported in test output) | — |
| Stylelint | SCSS token lint | ✓ | Verified via `npx stylelint` | — |
| Dart Sass (`sass`) | Compressed CSS measurement | ✓ | Verified via `node -e "require('sass').compile(...)"` | — |
| `@angular/cdk` (`a11y` / `overlay`) | Focus trap & field-select overlay | ✓ | Used in `field-select.ts:1` (`@angular/cdk/overlay`) | Manual focus-trap / `activeElement` restore |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Angular `@angular/build:unit-test` with Vitest `v4.1.12` |
| Config file | `angular.json:82-84` |
| Quick run command | `npx ng test --no-watch --include=src/app/validation-rules/validation-rules.spec.ts` |
| Matrix suite command | `npx ng test --no-watch --include=src/app/validation-rules/validation-rules-matrix.spec.ts` |
| Stylelint command | `npx stylelint "src/app/validation-rules/*.scss"` |
| Build gate command | `npm run build` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| VR-01 | Audit report completed & approved | manual review gate | Review `04-RESEARCH.md` | ✅ |
| VR-02 | Baseline tests pass after fixing async codegen assertions | unit/component | `npx ng test --no-watch --include=src/app/validation-rules/validation-rules.spec.ts` | ✅ (2 failing today) |
| VR-03 | Zero stylelint errors in `src/app/validation-rules/*.scss` | lint | `npx stylelint "src/app/validation-rules/*.scss"` | ✅ (7 errors today) |
| VR-04 | `Ctrl+F` not hijacked, `Delete` scoped to canvas, dialog focus trap/Escape, `field-select` ARIA/focus restore, `FormArray` labels, `colspan="8"`, tab/radio ARIA | unit/component | `validation-rules.spec.ts` (new assertions to add during Phase 4 execution) | ❌ New tests needed in Wave 1 |

### Wave 0 Gaps
- Fix 2 pre-existing synchronous assertions on lazy codegen signals in `src/app/validation-rules/validation-rules.spec.ts:244, 358` before evaluating regression diffs.
- Add unit tests covering: (1) `Ctrl+F` does not toggle fullscreen, (2) `Delete` outside canvas viewport does not delete nodes, (3) `pendingDelete` dialog Escape/focus-return, (4) `field-select` `role="listbox"` hierarchy + `aria-activedescendant` + focus restoration on pick, (5) `FormArray` input labels & empty-state `colspan="8"`.

## Security Domain

`security_enforcement` is enabled by default. Client-side tool with no backend, auth, or database execution.

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Client-side only; no auth |
| V3 Session Management | no | No sessions |
| V4 Access Control | no | No multi-user access control |
| V5 Input Validation | yes | Safe regex / ReDoS guard verified by `validation-rules-matrix.spec.ts:318`; JSON/DDL import validation in `validation-rules-import.util.ts` |
| V6 Cryptography | no | No cryptographic operations |

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| XSS via imported rule/field names | Tampering | Angular template interpolation only — **0 unsafe DOM sinks** verified |
| ReDoS via user-supplied regex effect | DoS | Safe-regex guard already tested in `validation-rules-matrix.spec.ts:318` |

## Sources

### Primary (HIGH confidence — read/run this session)
- `src/app/validation-rules/validation-rules.scss` (lines 1–244)
- `src/app/validation-rules/_vr-panels.scss` (lines 1–318)
- `src/app/validation-rules/field-select.ts` (lines 1–272)
- `src/app/validation-rules/validation-rules.html` (lines 1–2179)
- `src/app/validation-rules/validation-rules.ts` (lines 1–3122)
- `src/app/validation-rules/validation-rules.spec.ts` (lines 210–450, 830–930 + describe/it index + full run)
- `src/app/validation-rules/validation-rules-matrix.spec.ts` (describe/it index + full run)
- `src/_tokens.scss` (lines 1–319)
- `src/styles.scss` (lines 1–10, 580–800, 2960–3013)
- `.stylelintrc.json` (lines 1–30)
- `angular.json` (lines 1–91)
- `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`
- Tool outputs: `npx ng test` (both specs), `npx stylelint`, `npm run build`, Dart Sass compressed size script, DOM-sink/SSR grep, unused-class & duplicate-selector scripts.

## Metadata

**Confidence breakdown:**
- Baseline metrics & tests: HIGH — executed directly this session
- Token mapping & 7 stylelint errors: HIGH — verified verbatim against `src/_tokens.scss` (both themes) and `stylelint --formatter=verbose`
- UI/UX, a11y & keyboard findings: HIGH — audited full source files line-by-line
- Runtime visual contrast / live screen-reader check: MEDIUM — static token/DOM audit only; live browser UAT recommended post-fix

**Research date:** 2026-12-18
**Valid until:** 2027-01-17 (30 days for stable codebase; re-run baselines after Phase 4 edits)
