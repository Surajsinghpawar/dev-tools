---
phase: 01-timestamp-converter-ui-audit-foundation-current
plan: 02
subsystem: ui
tags: [angular, accessibility, focus-trap, vitest, testbed, css, send-to, gap-closure]
one_liner: "Fixed post-render dialog focus trap timing (D3), .feature-chip ellipsis CSS, and SendToMenuComponent pre-append measurement order; added TS-01..TS-09 + D3 automated test coverage; narrowed TS-10 and corrected world clock option counts to 33"

requires:
  - phase: 01-timestamp-converter-ui-audit-foundation-current
    provides: "01-01-SUMMARY.md baseline fixes and 01-VERIFICATION.md gap findings"
provides:
  - "Post-render aria-modal focus trap scheduling (scheduleDialogFocusTrap) with detach-before-attach, pending AfterRenderRef cancellation, and computed-style visibility filtering"
  - "Non-contradictory .feature-chip shrinking and max-width/box-sizing rules enabling ellipsis truncation"
  - "SendToMenuComponent.openMenu() appending .send-menu hidden to document.body before measuring offsetWidth/offsetHeight"
  - "Pure vitest coverage for TS-01..TS-06 in src/app/tools-fixes.spec.ts (18/18 passing)"
  - "Angular TestBed coverage for D3 focus trap and TS-07..TS-09 in src/app/timestamp/timestamp.spec.ts (7/7 passing)"
  - "Narrowed TS-10 baseline requirement in .planning/REQUIREMENTS.md and corrected 33-option zone counts in PLAN.md and RESEARCH.md"
affects: [01-timestamp-converter-ui-audit-foundation-current, world-clock, send-to, tool-guide]

actuals:
  tokens: ~24000
  tasks: 3
  commits: 0

tech-stack:
  added: []
  patterns:
    - "afterNextRender(..., { injector }) for DOM-dependent modal focus trap attachment after @if insertion"
    - "Append hidden -> measure offsetWidth/offsetHeight -> position -> reveal pattern for imperative document.body menus"
    - "Vitest pure utility tests (tools-fixes.spec.ts) paired with Angular TestBed component specs (timestamp.spec.ts, ecosystem.spec.ts)"

key-files:
  created:
    - src/app/timestamp/timestamp.spec.ts
    - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/01-02-SUMMARY.md
  modified:
    - src/app/timestamp/timestamp.ts
    - src/app/tool-guide/tool-guide.scss
    - src/app/shared/send-to.ts
    - src/app/shared/ecosystem.spec.ts
    - src/app/tools-fixes.spec.ts
    - .planning/REQUIREMENTS.md
    - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/PLAN.md
    - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/RESEARCH.md

key-decisions:
  - "Commits intentionally omitted (left uncommitted) to avoid entangling Phase 1 gap-closure edits with pre-existing uncommitted Phase 2 hunks in timestamp.{html,scss,ts}, REQUIREMENTS.md, ROADMAP.md, STATE.md, and memory/ts-11-implementation-plan.md"
  - "TS-10 narrowed to live Unix Seconds, Unix Milliseconds, and ISO 8601 (UTC) display instead of modifying timestamp.html or expanding timestamp.scss past its 40 kB budget"
  - "focusables() replaces layout-only offsetParent !== null with disabled/hidden/aria-hidden and getComputedStyle display/visibility checks for parity between real browsers and jsdom"

requirements-completed:
  - TS-01
  - TS-02
  - TS-03
  - TS-04
  - TS-05
  - TS-06
  - TS-07
  - TS-08
  - TS-09
  - TS-10

coverage:
  - id: TS-01
    description: "Parse numeric timestamps (s/ms/us/ns auto-detection, explicit unit override, negative, empty/non-numeric and out-of-range errors)"
    verification:
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — TS-01 test (18/18 pass)"
        status: pass
  - id: TS-02
    description: "Parse ISO date strings (UTC, explicit offset, blank/unrecognized format errors)"
    verification:
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — TS-02 test (18/18 pass)"
        status: pass
  - id: TS-03
    description: "Flexible date/epoch parsing (parseFlexibleDateOrEpoch)"
    verification:
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — TS-03 test (18/18 pass)"
        status: pass
  - id: TS-04
    description: "Compute duration difference (forward, reverse, same instant, mixed epoch/ISO)"
    verification:
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — TS-04 test (18/18 pass)"
        status: pass
  - id: TS-05
    description: "Convert epoch ms to SQL UTC timestamp (with .000 ms)"
    verification:
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — TS-05 test (18/18 pass)"
        status: pass
  - id: TS-06
    description: "Convert epoch ms to .NET ticks (bigint-based)"
    verification:
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — TS-06 test (18/18 pass)"
        status: pass
  - id: TS-07
    description: "World clock display cards (time, UTC offset, isDaytime, isWorkingHours, isLocal)"
    verification:
      - kind: unit
        ref: "src/app/timestamp/timestamp.spec.ts — TS-07 test (7/7 pass)"
        status: pass
  - id: TS-08
    description: "Timezone selection (33 predefined options, add/remove, local protected)"
    verification:
      - kind: unit
        ref: "src/app/timestamp/timestamp.spec.ts — TS-08 test (7/7 pass)"
        status: pass
  - id: TS-09
    description: "Local and selected UTC time formatting via Intl.DateTimeFormat"
    verification:
      - kind: unit
        ref: "src/app/timestamp/timestamp.spec.ts — TS-09 test (7/7 pass)"
        status: pass
  - id: TS-10
    description: "Live current Unix epoch display (s, ms, ISO 8601 UTC) with one-click copy; input auto-detect referenced under TS-01"
    verification:
      - kind: doc
        ref: ".planning/REQUIREMENTS.md line 16 aligned with baseline timestamp.html"
        status: pass
  - id: D3
    description: "Widget/city aria-modal dialogs trap Tab/Shift+Tab focus after @if render, detach before re-attach on switch, and clean up on close/destroy"
    verification:
      - kind: unit
        ref: "src/app/timestamp/timestamp.spec.ts — 4 D3 tests (7/7 pass)"
        status: pass
      - kind: manual_procedural
        ref: "Interactive browser check for widget/city modal Tab wrap-around still recommended"
    human_judgment: true
    rationale: "Automated TestBed confirms capture listener lifecycle and focus wrapping; live browser check confirms final UX"
  - id: D5
    description: "SendToMenuComponent appends .send-menu to document.body before measuring offsetWidth/offsetHeight"
    verification:
      - kind: unit
        ref: "src/app/shared/ecosystem.spec.ts — measurement-order test (8/8 pass)"
        status: pass
      - kind: manual_procedural
        ref: "Interactive viewport-edge clamping/flip-above check still recommended"
    human_judgment: true
    rationale: "Connected DOM measurement order verified automatically; edge clamping visuals require live browser inspection"
  - id: TOOL-GUIDE-CHIP
    description: ".feature-chip shrinks and truncates with ellipsis without contradictory flex-shrink: 0"
    verification:
      - kind: automated
        ref: "node check on src/app/tool-guide/tool-guide.scss — tool-guide chip OK"
        status: pass

duration: ~5min
completed: 2026-12-18
status: complete
---

# Phase 01 Plan 02: Gap-Closure Summary

**Closed all 3 blockers, 1 warning, and 1 documentation inaccuracy from `01-VERIFICATION.md` while keeping uncommitted Phase 2 edits in `timestamp.html`, `timestamp.scss`, `timestamp.ts`, `.planning/{REQUIREMENTS,ROADMAP,STATE}.md`, and `memory/ts-11-implementation-plan.md` completely intact.**

## Git / Commit Handling

Per orchestrator instructions, **no `git add` or `git commit` commands were run**. All Phase 1 gap-closure edits remain uncommitted in the working tree alongside the pre-existing uncommitted Phase 2 edits so the two scopes are never entangled in a mixed commit. The user/orchestrator can stage and commit each scope separately.

## Tasks Executed

### Task 1: Fix dialog focus trap timing, detach-before-attach, and visibility filtering (`src/app/timestamp/timestamp.ts`)
- Added `AfterRenderRef` and `Injector` imports from `@angular/core`.
- Added `private readonly injector = inject(Injector);` and `private pendingDialogTrapRef: AfterRenderRef | null = null;`.
- Added `private scheduleDialogFocusTrap(): void`, which calls `this.detachDialogFocusTrap()` and schedules `attachDialogFocusTrap()` via `afterNextRender(..., { injector: this.injector })`, bailing out early if neither `worldClockWidgetPopupOpen()` nor `worldClockCityPopup()` is truthy.
- Updated `openWorldClockWidgetPopup()` and `openWorldClockCityPopup(zone: string)` to call `this.scheduleDialogFocusTrap()`.
- Added defensive `this.detachDialogFocusTrap()` at the start of `attachDialogFocusTrap()`.
- Replaced `el.offsetParent !== null` in `focusables()` with `!el.hasAttribute('disabled')`, `!el.hidden`, `el.getAttribute('aria-hidden') !== 'true'`, and `getComputedStyle(el)` checks for `display !== 'none'` and `visibility !== 'hidden'`.
- Updated `detachDialogFocusTrap()` to destroy and clear `this.pendingDialogTrapRef` before removing `this.dialogKeydownHandler`.
- **Verification:** `npx ng build --configuration development` exited `0` (`Application bundle generation complete. [20.459 seconds]`).

### Task 2: Fix `.feature-chip` shrink CSS and `SendToMenuComponent` pre-append measurement order
- `src/app/tool-guide/tool-guide.scss`: Removed contradictory `flex-shrink: 0` (and its comment) from `.feature-chip`; kept `min-width: 0` and added `max-width: 100%; box-sizing: border-box;`.
- `src/app/shared/send-to.ts`: In `openMenu()`, set `el.style.visibility = 'hidden'`, called `doc.body.appendChild(el)` **before** reading `getBoundingClientRect()` and calling `this.positionMenu(btnRect)`, then cleared `el.style.visibility = ''`.
- `src/app/shared/ecosystem.spec.ts`: Added a focused test mocking connected `offsetWidth`/`offsetHeight` to `300`/`320` (`0` when `!this.isConnected`), viewport `800×600`, and host rect `{ left: 400, right: 500, top: 400, bottom: 430 }`, asserting `style.visibility === ''`, `style.left === '200px'`, and `style.top === '74px'` (proving connected measurement rather than `220×260` fallback `280px`/`134px`).
- **Verification:**
  - `node` CSS check: `tool-guide chip OK` (exit `0`).
  - `npx ng test --no-watch --include=src/app/shared/ecosystem.spec.ts`: **8/8 passed** (exit `0`, 15.77s).

### Task 3: Add TS-01..TS-09 + D3 tests, narrow TS-10, and correct zone count docs
- `src/app/tools-fixes.spec.ts`: Imported `detectTimestampUnit`, `parseFlexibleDateOrEpoch`, `computeDurationDiff`, `toSqlTimestampUtc`, and `toDotNetTicks` and added 6 focused pure vitest tests covering TS-01 through TS-06.
- `src/app/timestamp/timestamp.spec.ts`: Created new Angular TestBed spec with 7 tests covering D3 (Tab/Shift+Tab wrap-around & escaped focus, detach-before-attach on dialog switch, close listener removal, destroy cleanup) and TS-07, TS-08, TS-09.
- `.planning/REQUIREMENTS.md`: Narrowed TS-10 (line 16) to match the baseline live display (seconds, milliseconds, ISO 8601 UTC with one-click copy; input unit auto-detection referenced under TS-01). All uncommitted Phase 2 rows preserved.
- `.planning/phases/01-timestamp-converter-ui-audit-foundation-current/PLAN.md` and `RESEARCH.md`: Replaced stale `60+` zone counts with `33` predefined world clock options (`local`, `UTC`, and 31 IANA city zones across 6 option groups: 5 geographic regions plus Other).
- **Verification:**
  - `npx vitest run src/app/tools-fixes.spec.ts`: **18/18 passed** (exit `0`, 1.75s).
  - `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts`: **7/7 passed** (exit `0`, 4.35s).
  - `node` docs count check on `PLAN.md` and `RESEARCH.md`: `docs count OK` (exit `0`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] IEEE-754 float64 precision in TS-01 boundary assertion**
- **Found during:** Task 3 (`npx vitest run src/app/tools-fixes.spec.ts`)
- **Issue:** `1e17 - 1` rounds to `1e17` in IEEE-754 double precision (`1e17 > Number.MAX_SAFE_INTEGER`), so `detectTimestampUnit(1e17 - 1)` returned `'ns'` instead of `'us'`.
- **Fix:** Changed the upper `'us'` boundary test input from `1e17 - 1` to `9.99e16` (strictly below `1e17` in float64).
- **Files modified:** `src/app/tools-fixes.spec.ts`
- **Commit:** Uncommitted (per working-tree safety rules)

## Deferred / Out-of-Scope Observations

- **`NG0955` duplicate track key warning in `timestamp.spec.ts` stderr:** Angular emitted `NG0955: ... key "Europe/Berlin" at index "2" and "4"` when rendering the world clock select dropdown. This originates from the pre-existing uncommitted Phase 2 `availableWorldClockOptions` custom timezone entry in `src/app/timestamp/timestamp.ts` (outside this gap-closure plan's scope) and was left untouched.

## Working-Tree Safety Verification

`git diff --stat` confirmed pre-existing uncommitted Phase 2 files were untouched by this plan:
- `src/app/timestamp/timestamp.html`: **21 lines** changed (unchanged from baseline)
- `src/app/timestamp/timestamp.scss`: **8 lines** changed (unchanged from baseline)
- `.planning/ROADMAP.md`: **8 lines** changed (unchanged from baseline)
- `.planning/STATE.md`: **24 lines** changed (unchanged from baseline)
- `memory/ts-11-implementation-plan.md`: **14 lines** changed (unchanged from baseline)

Additional edits from this plan:
- `src/app/timestamp/timestamp.ts`: 65 → **99 lines** changed (+34 lines from Task 1)
- `.planning/REQUIREMENTS.md`: 14 → **16 lines** changed (+2 lines from Task 3 TS-10 row)
- `src/app/tool-guide/tool-guide.scss`: **3 lines** changed
- `src/app/shared/send-to.ts`: **6 lines** changed
- `src/app/shared/ecosystem.spec.ts`: **69 lines** added
- `src/app/tools-fixes.spec.ts`: **103 lines** changed
- `PLAN.md`: **4 lines** changed; `RESEARCH.md`: **4 lines** changed
- New untracked file: `src/app/timestamp/timestamp.spec.ts`

## Self-Check: PASSED

- All modified/created files exist on disk.
- `npx ng build --configuration development`: exit `0`.
- `node` `.feature-chip` check: `tool-guide chip OK`.
- `npx ng test --no-watch --include=src/app/shared/ecosystem.spec.ts`: 8/8 passed.
- `npx vitest run src/app/tools-fixes.spec.ts`: 18/18 passed.
- `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts`: 7/7 passed.
- `node` docs count check: `docs count OK`.
- `timestamp.html` (21 lines) and `timestamp.scss` (8 lines) match baseline diff exactly.
- No `git add` or `git commit` executed.
