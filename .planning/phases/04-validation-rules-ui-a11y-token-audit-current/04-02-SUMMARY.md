---
phase: 04-validation-rules-ui-a11y-token-audit-current
plan: "02"
subsystem: ui
tags: [angular, accessibility, aria, focus-trap, keyboard, combobox, cdk-overlay, validation-rules]
requires:
  - phase: 04-01
    provides: Token/stylelint fixes, :focus-visible rings, 24px delete targets, scoped .vr-fs-overlay-pane z-index, and green 11/11 validation-rules.spec.ts baseline
provides:
  - Modifier-guarded fullscreen shortcut (f) and canvas-scoped Delete/Backspace/Ctrl+A/Arrow handlers (with Element instanceof guard)
  - afterNextRender alertdialog focus trap, Escape dismissal (including from form controls), trigger restoration, and DestroyRef cleanup
  - Focusable canvas .vr-node blocks with Enter/Space selection and rect-anchored Shift+F10 context menu
  - ARIA 1.2 combobox/listbox FieldSelectComponent with sibling role="status" empty state, Clear search, Home/End, SSR-safe scrollIntoView, aria-pressed sort buttons, popover tokens, and focus return
  - Live Test FormArray id/for and aria-label bindings, table colspan="8", tablist/tabpanel/radiogroup semantics with active-tab-only aria-controls, contextual delete/wire labels, and Escape precedence
  - 6 new TestBed tests covering P1-02..P1-07, P2-03, and P2-10
affects: [05-targeted-validation-rule-designer-enhancements, validation-rules]
tech-stack:
  added: []
  patterns:
    - "afterNextRender(..., { injector }) + DOCUMENT + DestroyRef focus trap for @if alertdialog"
    - "ARIA 1.2 combobox/listbox with role=status empty state rendered as sibling outside role=listbox"
    - "Active-tab-only aria-controls for single dynamically mounted @if role=tabpanel"
key-files:
  created:
    - .planning/phases/04-validation-rules-ui-a11y-token-audit-current/04-02-SUMMARY.md
  modified:
    - src/app/validation-rules/validation-rules.ts
    - src/app/validation-rules/validation-rules.html
    - src/app/validation-rules/field-select.ts
    - src/app/validation-rules/_vr-panels.scss
    - src/app/validation-rules/validation-rules.spec.ts
requirements-completed: [VR-01, VR-04]
status: complete
completed: 2026-12-19
---

# Phase 04 Plan 02: Keyboard, Focus Traps, ARIA & Component Tests Summary

**Completed inline after Wave 1 subagent handoff hit HTTP 429 quota: fixed 1 runtime `target?.closest` guard bug and 2 test-selector issues, verified all 17/17 + 62/62 tests, `stylelint` 0 problems, and `npm run build` exit 0 (`597.30 kB` / `600 kB`).**

## Changes Delivered
- **`src/app/validation-rules/validation-rules.ts`:**
  - `P1-02`: Guarded bare `f` fullscreen toggle with `!ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.repeat`.
  - `P1-03`: Scoped `Delete`/`Backspace` (and `Ctrl+A`/arrow nudges) via `const isInCanvas = target instanceof Element && Boolean(target.closest('.vr-canvas-viewport'))` — fixing an inline-caught `TypeError: target?.closest is not a function` when `keydown` events are dispatched directly on `window`.
  - `P1-04`: Added `openPendingDelete()`, `closePendingDelete()`, `attachPendingDeleteTrap()`, and `detachPendingDeleteTrap()` using `afterNextRender(..., { injector: this.injector })`, `DOCUMENT`, and `DestroyRef.onDestroy(...)` cleanup; `Escape` handles `pendingDelete()` before form-control early return.
  - `P1-05`: Added `onNodeKeyDown(node, ev)` (`Enter`/`Space` selection when `ev.target === ev.currentTarget`) and replaced hardcoded `{ clientX: 420, clientY: 280 }` `Shift+F10` menu anchor with the focused/selected `.vr-node` bounding rect (falling back to canvas viewport center).
  - `P2-08`: Extended `RenderedRuleWire` with `fromLabel` and `toLabel` populated from `nodeSummaryTitle()`.
  - `P2-09`: Added `handleEscapeKey()` with strict precedence (`ctxMenu.isOpen` getter → `pendingDelete` → `wiringFromNodeId` → `historyOpen` → `examplesOpen` → `ioDrawer` → `quickRuleOpen` → `isFullscreen`).
  - `P2-05`: Added `moveTabFocus()` helper wired to `onCenterTabKeydown`, `onRightTabKeydown`, and `onTableFilterKeydown`.
- **`src/app/validation-rules/validation-rules.html`:**
  - `P1-04`: Wired backdrop and "Keep rule" buttons to `closePendingDelete()`.
  - `P1-05`: Added `tabindex="0"`, `role="group"`, contextual `[attr.aria-label]`, `[attr.data-node-id]`, and `(keydown)="onNodeKeyDown(node, $event)"` on `.vr-node`.
  - `P1-07`: Added unique `id`/`for` labels on non-boolean Live Test `FormArray` controls and `[attr.aria-label]="col.field.label + ' row ' + (rowIdx + 1)"` on checkboxes.
  - `P2-03`: Updated table empty state from `colspan="7"` to `colspan="8"`.
  - `P2-04` / `P2-05`: Added `role="tab"`/`aria-selected`/roving `tabindex` on table status filter, `role="radio"`/`aria-checked` on all 7 `radiogroup` bars, active-tab-only `[attr.aria-controls]` and `role="tabpanel"`/`aria-labelledby` on center and inspector tablists.
  - `P2-08`: Added contextual `aria-label`s on wire delete, node delete, and history restore buttons.
  - `P2-09`: Added `id` / `aria-controls` / `aria-expanded` on History, Examples, and Quick Rule disclosures.
- **`src/app/validation-rules/field-select.ts` & `_vr-panels.scss`:**
  - `P1-06` / `P2-10`: Added `cdkConnectedOverlayPanelClass="vr-fs-overlay-pane"`, `aria-haspopup="listbox"`, removed `role="listbox"` from `.vr-fs-menu` (`role="dialog"`), added `role="combobox"` + `aria-autocomplete="list"` + `aria-controls` + `aria-activedescendant` on `.vr-fs-search`, moved `role="listbox"` onto `.vr-fs-list` with unique option IDs, rendered `.vr-fs-empty[role="status"]` + `Clear search` button as a sibling **outside** `.vr-fs-list`, added `aria-pressed` on sort buttons, `Home`/`End` + SSR-safe `scrollIntoView({ block: 'nearest' })` via `inject(DOCUMENT)`, `DestroyRef`-cleaned focus timer, non-stealing outside-click focus handling, and popover tokens (`--dt-popover-bg`, `--dt-shadow-popover`).
- **`src/app/validation-rules/validation-rules.spec.ts`:**
  - Added 6 targeted TestBed tests covering `P1-02`, `P1-03`, `P1-04`, `P1-05`, `P1-06`/`P2-10`, and `P2-03`/`P1-07`.

## Inline Fixes Applied During Verification
1. **`src/app/validation-rules/validation-rules.ts:755,769,775,778`:** Replaced `target?.closest(...)` with `const isInCanvas = target instanceof Element && Boolean(target.closest('.vr-canvas-viewport'));` after `window`-targeted `keydown` events threw `TypeError: target?.closest is not a function`.
2. **`src/app/validation-rules/validation-rules.spec.ts:1089`:** Updated context menu selector from `.dt-ctx-menu` to the actual `ContextMenuService` class `.app-ctx-menu`.
3. **`src/app/validation-rules/validation-rules.spec.ts:1210`:** Replaced `CSS.escape(id)` (undefined in jsdom) with `Array.from(rowCard.querySelectorAll('label')).some(l => l.getAttribute('for') === id)`.

## Verification Results (Post-Fix)
- `npx stylelint "src/app/validation-rules/*.scss" --formatter=verbose`: **EXIT 0 — 2 sources checked, 0 errors, 0 warnings**
- `npx ng test --no-watch --include=src/app/validation-rules/validation-rules.spec.ts`: **EXIT 0 — 17 passed / 17 total** (`2,581ms` tests, `7.91s` total; 0 unhandled errors; pre-existing `NG0956` and Node `localStorage` warnings noted)
- `npx ng test --no-watch --include=src/app/validation-rules/validation-rules-matrix.spec.ts`: **EXIT 0 — 62 passed / 62 total** (`140ms` tests, `5.18s` total)
- `npm run build`: **EXIT 0 — 0 warnings** (`28.416s`; Initial total **`597.30 kB`** raw / `140.42 kB` transfer, `2.70 kB` under `600 kB` warning budget; lazy `validation-rules` chunk `378.50 kB` raw / `76.23 kB` transfer; lazy `validation-rules-export-util` chunk `170.68 kB` raw / `29.52 kB` transfer)
- Sass compressed sizes: `validation-rules.scss` = **`16,099 B` (`16.10 kB`)**; `_vr-panels.scss` = **`15,478 B` (`15.48 kB`)**
- Static & security checks: **14/14 passed** (`0` unsafe DOM/JS sinks, `clientX: 420` absent, `colspan="7"` absent, `--dt-danger` absent)
- Out-of-scope files: `validation-rules-export.util.ts`, `validation-rules-import.util.ts`, `package.json`, `package-lock.json` **untouched**; zero commits made.

---
*Phase: 04-validation-rules-ui-a11y-token-audit-current*
*Completed: 2026-12-19*
