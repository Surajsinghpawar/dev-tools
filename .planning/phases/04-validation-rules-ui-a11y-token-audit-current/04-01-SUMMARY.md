---
phase: 04-validation-rules-ui-a11y-token-audit-current
plan: "01"
subsystem: ui
tags: [scss, stylelint, design-tokens, a11y, focus-visible, cdk-overlay, vitest]
requires: []
provides:
  - "Token-compliant validation-rules styles (0 stylelint errors, valid --dt-focus-ring, --dt-error* dark-mode contrast fix)"
  - "Visible :focus-visible rings and opacity parity across interactive controls and field-select"
  - "24x24px WCAG 2.5.8 desktop delete targets (.vr-edge-del, .vr-node-del) with -12px midpoint offsets"
  - "Safely scoped CDK overlay stacking (default z-index: 1000 globally, z-index: 1050 strictly on .cdk-overlay-pane.vr-fs-overlay-pane)"
  - "Async-safe lazy codegen assertions in validation-rules.spec.ts (11/11 passing)"
affects:
  - 04-02-PLAN.md
tech-stack:
  added: []
  patterns:
    - "Design-token CSS custom properties (--dt-*) across light and dark themes"
    - "Scoped CDK overlay pane class (.cdk-overlay-pane.vr-fs-overlay-pane) without global z-index inflation"
    - "Bounded async polling helper (waitForCodegen) awaiting lazy ES module codegen signals"
key-files:
  created: []
  modified:
    - src/app/validation-rules/validation-rules.scss
    - src/app/validation-rules/_vr-panels.scss
    - src/styles.scss
    - src/app/validation-rules/validation-rules.html
    - src/app/validation-rules/validation-rules.spec.ts
decisions:
  - "Preserved minimal .cdk-overlay-container / .cdk-overlay-pane positioning rules at CDK default z-index: 1000 (with :empty { display: none; }) and scoped z-index: 1050 to .cdk-overlay-pane.vr-fs-overlay-pane instead of loading @angular/cdk/overlay-prebuilt.css (protects the tight 600 kB initial bundle budget)."
  - "Stripped redundant hex fallbacks strictly within src/styles.scss lines 2992-3012 with zero edits anywhere else in src/styles.scss."
  - "Preserved danger styling (border-color: var(--dt-error-border); color: var(--dt-error); background: var(--dt-error-bg)) on .vr-table-btn.danger:hover and :focus-visible so danger actions keep clear visual distinction in both light and dark themes."
  - "Left all working-tree changes uncommitted per execution instructions."
requirements-completed: [VR-02, VR-03]
status: complete
one_liner: "Resolved all 7 validation-rules stylelint errors, 10 src/styles.scss helper hex fallbacks, invalid --dt-focus-ring box-shadow, :focus-visible parity, 24px delete hit targets, scoped CDK overlay z-index, and both failing lazy-codegen spec assertions."
metrics:
  completed: "2026-12-18"
  tasks_completed: 3
  tasks_total: 3
  files_modified: 5
  commits: 0
actuals:
  tasks: 3
  commits: 0
---

# Phase 04 Plan 01: Validation Rules Token, A11y Styles & Baseline Tests Summary

Resolved all 7 `validation-rules.scss` stylelint errors, 10 `src/styles.scss:2992-3012` helper hex fallbacks, the invalid double `box-shadow` on `.vr-node.selected`, missing `:focus-visible` rings, undersized desktop delete hit targets, globally elevated CDK overlay `z-index`, and both failing lazy-codegen unit test assertions.

## Tasks Completed

### Task 1: Fix all 7 stylelint errors, invalid focus-ring box-shadow, and 10 `src/styles.scss` helper hex fallbacks (P2-01, P2-02, P2-12)
- **`src/app/validation-rules/validation-rules.scss`**:
  - `.vr-save-status` (`:48`), `.vr-rule-card-status` (`:58`), `.vr-rule-card-message` (`:62`): replaced `font-size: 11px` with `font-size: var(--dt-font-xs)`.
  - `.vr-confirm-backdrop` (`:56`): replaced `rgb(0 0 0 / 54%)` with `var(--dt-backdrop)`.
  - `.vr-confirm-dialog` (`:57`): replaced `0 18px 50px rgb(0 0 0 / 28%)` with `var(--dt-shadow-popover)`.
  - `.vr-table-btn.danger` (`:166`) & `:hover` (`:167`): replaced non-existent `--dt-danger*` tokens and light-mode hex fallbacks (`#b42318`, `#fff1f0`) with verified `--dt-error-border`, `--dt-error`, and `--dt-error-bg`.
  - `.vr-node.selected` (`:202`): replaced invalid `box-shadow: 0 0 0 2px var(--dt-focus-ring);` with `box-shadow: var(--dt-focus-ring);`.
- **`src/styles.scss`** (strictly lines `2992-3012`):
  - Stripped all 10 redundant hex fallbacks inside `var(...)` calls (`#64748b`, `#475569`, `#e2e8f0`, `#2563eb`) on lines 2992, 2994, 2995, 2996, 3001, 3002, 3003, 3005, 3008, and 3012. Verified via `git diff -U0 src/styles.scss`.

### Task 2: Add `:focus-visible` rings, raise desktop delete targets to 24px, and scope CDK overlay stacking (P2-06, P2-07, P2-11)
- **`src/app/validation-rules/validation-rules.scss`**:
  - Added `:focus-visible` paired with `:hover` and `box-shadow: var(--dt-focus-ring)` on `.vr-test-failure-rule`, `.vr-mini-btn`, `.vr-add-chip`, `.vr-table-btn`, `.vr-port`, `.vr-choice-chip`, `.vr-edge-del`, `.vr-node-del`, `.vr-node-prio-chip`, and `.vr-node` (kept `.vr-wire` `:hover` unchanged).
  - Kept `.vr-table-btn.danger` error colors explicit on `:hover, :focus-visible`.
  - Set `.vr-edge-del` `opacity: 1` on both `:hover` and `:focus-visible`.
  - Increased `.vr-edge-del, .vr-node-del` desktop target size from `20px × 20px` to `min-width: 24px; min-height: 24px; width: 24px; height: 24px;`.
- **`src/app/validation-rules/_vr-panels.scss`**:
  - Added `:focus-visible` with `outline: none; box-shadow: var(--dt-focus-ring);` on `.vr-node-inline-pill`, `.vr-chip-btn`, `.vr-fs-trigger` (keeping `border-color: var(--dt-accent)`), `.vr-fs-sort-btn`, `.vr-fs-opt`, and `.vr-effect-chip`.
  - Lowered `.cdk-overlay-container` and `.cdk-overlay-pane` from `z-index: 1050` to CDK default `z-index: 1000`, added `.cdk-overlay-container:empty { display: none; }`, and added `.cdk-overlay-pane.vr-fs-overlay-pane { z-index: 1050; }`.
  - Mobile `max-width: 760px` touch target overrides left untouched.
- **`src/app/validation-rules/validation-rules.html`** (strictly lines `745-746`):
  - Updated `.vr-edge-del` midpoint bindings from `wire.midX - 10` / `wire.midY - 10` to `wire.midX - 12` / `wire.midY - 12`.

### Task 3: Fix the 2 failing lazy-codegen assertions in `validation-rules.spec.ts` (P1-01, VR-02)
- Added `ComponentFixture` import and local `waitForCodegen(fixture, comp)` helper (bounded 5s poll awaiting `!comp.codegenPending()` via `fixture.whenStable()` + short 10ms yield) inside `describe('Visual Validation Rule Designer', ...)`.
- Updated the SQL/Angular view assertions and Server/C#/Spec view assertions to `await waitForCodegen(fixture, comp);`.
- Kept `validation-rules-export.util.ts` strictly lazy-loaded (`validation-rules.ts:37` is `import type` only; all runtime imports at lines 551, 2265, 2355, 2372 use dynamic `import(...)`).

## Verification Results

| Gate | Command | Result |
|------|---------|--------|
| Stylelint | `npx stylelint "src/app/validation-rules/*.scss" --formatter=verbose` | **EXIT 0** — 2 sources checked, **0 errors, 0 warnings** |
| Helper block hex check | Node check on `src/styles.scss` lines 2992–3012 | **EXIT 0** — `0` hex fallbacks left |
| `src/styles.scss` diff scope | `git diff -U0 src/styles.scss` | **Only lines 2992–3012 modified** (10 replacements, 0 edits elsewhere) |
| Unit tests (main) | `npx ng test --no-watch --include=src/app/validation-rules/validation-rules.spec.ts` | **EXIT 0 — 11 passed / 11 total** |
| Unit tests (matrix) | `npx ng test --no-watch --include=src/app/validation-rules/validation-rules-matrix.spec.ts` | **EXIT 0 — 62 passed / 62 total** |
| Production build | `npm run build` | **EXIT 0 — 0 warnings**; Initial total **`596.71 kB`** raw / `140.53 kB` transfer (`main`: `487.42 kB`, `styles`: `109.29 kB`, **`3.29 kB` below `600 kB` budget**); lazy `validation-rules`: `367.85 kB` raw / `74.24 kB` transfer; lazy `validation-rules-export-util`: `170.68 kB` raw / `29.53 kB` transfer |
| Guardrails | `git status --short` | Only the 5 planned files modified (`_vr-panels.scss`, `validation-rules.html`, `validation-rules.scss`, `validation-rules.spec.ts`, `src/styles.scss`). `validation-rules-export.util.ts`, `validation-rules-import.util.ts`, `package.json`, and `package-lock.json` untouched. No git commits made. |

## Deviations from Plan

- **Minor enhancement (Rule 2 - correctness):** On `.vr-table-btn.danger:hover, .vr-table-btn.danger:focus-visible`, explicitly included `border-color: var(--dt-error-border); color: var(--dt-error);` alongside `background: var(--dt-error-bg);` so the higher-specificity `.vr-table-btn:hover` / `:focus-visible` rule cannot override danger border/text colors with accent blue.
- **No git commits:** Per caller instructions, all edits were left uncommitted for user review rather than creating per-task commits.

## Pre-existing Warnings Observed (Out of Scope)

- `validation-rules.spec.ts` still emits the pre-existing `NG0956` tracking warning (size 3) during `imports fields across TypeScript, C#, Java, Go, Python, GraphQL, Prisma, Zod, YAML, OpenAPI, CSV, and plain lists` and Node `ExperimentalWarning: localStorage is not available` (tracked as P3-05 in `04-RESEARCH.md`).

## Known Stubs

None.

## Self-Check: PASSED

- All 5 modified files verified on disk and scoped cleanly via `git status --short` and `git diff -U0`.
- Legacy pattern scan in `validation-rules.scss`: `0` matches.
- `20px` target / `-10` midpoint offset scan: `false` / `false`.
- `stylelint`: 0 errors, 0 warnings.
- `validation-rules.spec.ts`: 11/11 passed.
- `validation-rules-matrix.spec.ts`: 62/62 passed.
- `npm run build`: exited 0, 0 warnings, initial bundle `596.71 kB` / `600 kB`.
- Note: `04-01-PLAN.md` requires Plan `04-02` to wire `cdkConnectedOverlayPanelClass="vr-fs-overlay-pane"` in `field-select.ts` so `app-field-select` receives the scoped `z-index: 1050` pane rule.
