---
phase: 05-targeted-validation-rule-designer-enhancements
plan: "02"
subsystem: ui
tags: [angular, validation-rules, table-navigation, shortcuts, tokens, timers, testing]
requirements-completed: [VR-06, VR-07]
status: complete
one_liner: "Sticky table headers with live filter counts, wire-disconnect undo toast, keyboard-shortcuts legend, muted table pills, tokenized _vr-panels.scss, DestroyRef timer cleanup, zero NG0956 warnings, and D-01..D-06 TestBed coverage verified under the 600 kB initial bundle budget."
key-files:
  created: []
  modified:
    - src/app/validation-rules/validation-rules.ts
    - src/app/validation-rules/validation-rules.html
    - src/app/validation-rules/validation-rules.scss
    - src/app/validation-rules/_vr-panels.scss
    - src/app/validation-rules/validation-rules.spec.ts
decisions:
  - "All new Phase 5 CSS placed strictly in lazy src/app/validation-rules/validation-rules.scss; _vr-panels.scss only removed dead .vr-wrap-seg and tokenized existing font-size/border-radius/!important declarations."
  - "Paired sticky .vr-table thead th with .vr-table-wrap { padding-top: 0; } in lazy validation-rules.scss to prevent 12px scroll-through bleed above the pinned header."
  - "Reset saveStatusTimer, copyNoteTimer, and suppressPortClickTimer handles to undefined inside both timer callbacks and DestroyRef.onDestroy."
  - "Added id=\"quickEnglishInput\" on the Quick Rule plain-English input and switched quickSourceField().enumValues @for loop to track $index (alongside preview.details) to eliminate the real NG0956 warning."
  - "Left all edits uncommitted (no git add / git commit) for clean user review."
completed: "2026-12-19"
commits: 0
---

# Phase 05 Plan 02: Table/Canvas Navigation, P3 Polish, Hygiene & Full Verification Summary

**Sticky table headers with live filter counts, wire-disconnect undo toast, keyboard-shortcuts legend, muted table pills, tokenized `_vr-panels.scss`, `DestroyRef` timer cleanup, zero `NG0956` warnings, and `D-01`..`D-06` TestBed coverage verified under the `600 kB` initial bundle budget.**

## Accomplishments

### Task 1: Sticky Table Header, Live Filter Tab Counts, Wire-Disconnect Undo Toast & Shortcuts Legend (D-04, D-05)
- Added sticky header rules inside lazy `src/app/validation-rules/validation-rules.scss`: `.vr-table-wrap { padding-top: 0; }` paired with `.vr-table thead th { position: sticky; top: 0; z-index: 1; box-shadow: inset 0 -1px 0 var(--dt-border); }` so scrolled rows do not bleed above the pinned header.
- Added `readonly tableFilterCounts = computed(...)` in `validation-rules.ts` computing `{ all, active, muted, warnings }` with exact `filteredTableRows` predicates (`active`: `r.enabled && r.active`, `muted`: `!r.enabled`, `warnings`: `r.warningCount > 0`).
- Updated all 4 Table status filter tabs in `validation-rules.html` to render `All ({{ tableFilterCounts().all }})`, `True ({{ tableFilterCounts().active }})`, `Muted ({{ tableFilterCounts().muted }})`, and `Audit ({{ tableFilterCounts().warnings }})`.
- Updated `removeEdge(edgeId, event?)` in `validation-rules.ts` to bail out if `edgeId` is absent, commit the filtered edges, and invoke `this.flashCopyNote('Disconnected wire — Ctrl+Z to undo')`, covering wire clicks, `.vr-edge-del`, and context-menu disconnects uniformly.
- Extended `<details class="vr-term-help">` in `validation-rules.html` with `<div class="vr-shortcut-legend" aria-label="Keyboard shortcuts">` listing all 9 accurate guarded Phase 4 bindings (`f`, `Esc`, `Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Delete` / `Backspace`, `Ctrl/Cmd+A`, `Arrow keys`, `Shift+F10`, `Enter` / `Space`), styled with `--dt-*` tokens in lazy `validation-rules.scss`.

### Task 2: Safe P3 Polish, Tokenization, Timer Cleanup & NG0956 Fix (D-06)
- Added `.vr-live-pill.muted { border-style: dashed; background: var(--dt-surface); }` in `validation-rules.scss` and updated `validation-rules.html` to `[class.on]="row.enabled && row.active" [class.muted]="!row.enabled"`.
- Removed dead `.vr-wrap-seg` rule from `src/app/validation-rules/_vr-panels.scss`.
- Added `white-space: nowrap;` to `.vr-test-failure-rule small` in `validation-rules.scss`.
- Replaced raw `18px` font size on `.vr-confirm-dialog h2` with `var(--dt-font-xl)` in `validation-rules.scss`.
- Tokenized `_vr-panels.scss`: replaced all four `font-size: 12px` with `var(--dt-font-xs)`, replaced `border-radius: 50%` on `.vr-step-number` with `var(--dt-radius-pill)`, replaced all three `font-size: 13px` with `var(--dt-font-md)`, and dropped `!important` on `.vr-quick-english-input` by scoping `.vr-shell .vr-quick-english-input` inside `app-validation-rules { ... }`.
- Added `copyNoteTimer` and `suppressPortClickTimer` handles plus `scheduleResetSuppressPortClick()` in `validation-rules.ts`; cleared `saveStatusTimer`, `copyNoteTimer`, and `suppressPortClickTimer` and reset each handle to `undefined` inside `DestroyRef.onDestroy` (and inside each callback).
- Updated `preview.details` loop in `validation-rules.html` (`line 223`) from `track detail` to `track $index`.

### Task 3: Targeted TestBed Tests (D-01..D-06) & Full Verification Gates (VR-06, VR-07)
- Appended 5 focused TestBed tests to `src/app/validation-rules/validation-rules.spec.ts`:
  - `D-01`: auto-focuses `#quickEnglishInput`, verifies example chip click updates `quickEnglishText` and valid `.vr-quick-preview` without auto-committing, and verifies unparseable text triggers `.vr-quick-preview.invalid`.
  - `D-02`: verifies enum (`personal`, `business`, `enterprise`) and boolean (`true`, `false`) `<select aria-label="Extra condition value">` pickers in Quick Rule extra conditions; verifies expanded compound table row (`e_req_vat`) switching `c1` from `in` to `equals` renders `<select aria-label="Compound condition value">` while `c2` (`in`) remains `<input type="text">`.
  - `D-03`: verifies `matchesRegex` syntax (`[unclosed`) and ReDoS (`(a+)+$`) errors trigger `aria-invalid="true"` + `.vr-inline-err[role="alert"]` and clear for `^[A-Z]+$`; verifies `priority` rejects `""`, `"-1"`, `"10000"`, and `"12.5"` (decimal), leaves persisted priority unchanged, restores `input.value` on `blur`, and accepts `"250"`.
  - `D-04 & D-05`: verifies all 4 table filter tabs match `tableFilterCounts()` and update live when muting a rule; verifies wire disconnect sets `copyNote()` to `'Disconnected wire — Ctrl+Z to undo'` and `undo()` restores edges; verifies `.vr-shortcut-legend` lists `Ctrl/Cmd+Z`, `Delete`, `Shift+F10`, and `f`.
  - `D-06`: verifies muted table row `.vr-live-pill` has class `muted` and not `on`; verifies calling `previewImport()` twice with different schemas emits zero `NG0956` warnings.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Added missing DOM `id="quickEnglishInput"` on Quick Rule plain-English input**
- **Found during:** Task 3 (`D-01` TestBed assertion)
- **Issue:** `validation-rules.html` had Angular template reference `#quickEnglishInput` without an HTML `id="quickEnglishInput"` attribute, so `hostEl.querySelector('#quickEnglishInput')` returned `null`.
- **Fix:** Added `id="quickEnglishInput"` to the `<input #quickEnglishInput>` element in `src/app/validation-rules/validation-rules.html` (line 444).
- **Files modified:** `src/app/validation-rules/validation-rules.html`

**2. [Rule 1 - Bug] Fixed actual `NG0956` source on `quickSourceField()!.enumValues!`**
- **Found during:** Task 3 (test output inspection)
- **Issue:** After changing `preview.details` to `track $index`, `validation-rules.spec.ts` still emitted one `NG0956` warning (`collection of size 3`) during `imports fields across TypeScript, ...`. Stack trace pinpointed `validation-rules.html:525` (`@for (c of quickSourceField()!.enumValues!; track c)`).
- **Fix:** Changed line 525 from `track c` to `track $index` in `src/app/validation-rules/validation-rules.html`, eliminating all `NG0956` warnings from the entire suite.
- **Files modified:** `src/app/validation-rules/validation-rules.html`

Note: All edits are intentionally left uncommitted (`git add` / `git commit` not run) per execution instructions.

## Verification Results
- `npx stylelint "src/app/validation-rules/*.scss" --formatter=verbose`: **2 sources checked, 0 problems found (0 errors, 0 warnings)**
- `npx ng test --no-watch --include=src/app/validation-rules/validation-rules.spec.ts`: **22/22 passed, ZERO `NG0956` warnings**
- `npx ng test --no-watch --include=src/app/validation-rules/validation-rules-matrix.spec.ts`: **62/62 passed**
- `npm run build`: **EXIT 0, 0 warnings**
  - Initial total: **597.38 kB** (estimated transfer: **140.53 kB**) — **2.62 kB headroom** strictly `< 600 kB` (`main-CKH52BW5.js`: 487.42 kB, `styles-UHXE3LF5.css`: 109.96 kB)
  - Lazy `validation-rules` chunk (`chunk-C7HuMkjS.js`): **392.74 kB** (estimated transfer: **78.65 kB**)
  - Lazy `validation-rules-export-util` chunk (`chunk-Bf5CGdUS.js`): **170.68 kB** (estimated transfer: **29.50 kB**)
- `_vr-panels.scss` token hygiene counts: `.vr-wrap-seg: 0`, `border-radius: 50%: 0`, `!important: 0`, `font-size: 12px: 0`, `font-size: 13px: 0`
- Untouched files check (`validation-rules-export.util.ts`, `validation-rules-import.util.ts`, `package.json`, `package-lock.json`): empty `git diff --stat`

## Threat Flag Check
No new security-relevant surface introduced outside the plan's `<threat_model>`. All timers are cleared via `DestroyRef.onDestroy`, `removeEdge` keeps undo support with explicit toast feedback, and all new styles reside in lazy `validation-rules.scss`.

## Self-Check: PASSED
- `src/app/validation-rules/validation-rules.ts` updated and verified
- `src/app/validation-rules/validation-rules.html` updated and verified
- `src/app/validation-rules/validation-rules.scss` updated and verified
- `src/app/validation-rules/_vr-panels.scss` updated and verified (0 dead/raw/!important hits)
- `src/app/validation-rules/validation-rules.spec.ts` updated and verified (22/22, zero `NG0956`)
- `validation-rules-matrix.spec.ts` verified (62/62)
- `npm run build` verified (EXIT 0, 0 warnings, Initial total 597.38 kB < 600 kB)
- `.planning/phases/05-targeted-validation-rule-designer-enhancements/05-02-SUMMARY.md` created
