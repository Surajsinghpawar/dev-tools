---
phase: 01-timestamp-converter-ui-audit-foundation-current
verified: 2026-12-18T19:19:00Z
status: passed
score: 7/10 must-haves verified
covered_files:
  - .gitignore
  - .planning/REQUIREMENTS.md
  - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/01-01-SUMMARY.md
  - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/01-02-PLAN.md
  - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/01-02-SUMMARY.md
  - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/PLAN.md
  - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/RESEARCH.md
  - src/app/shared/ecosystem.spec.ts
  - src/app/shared/send-to.ts
  - src/app/timestamp/timestamp.html
  - src/app/timestamp/timestamp.scss
  - src/app/timestamp/timestamp.spec.ts
  - src/app/timestamp/timestamp.ts
  - src/app/tool-guide/tool-guide.scss
  - src/app/tools-fixes.spec.ts
  - src/styles.scss
covered_digest: "v4:sha256:ebc96f80dd8e947a51edc95b9ff30b31d27e68bfcdfb296bc36feea6ff28d769"
behavior_unverified: 3
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 3/10
  gaps_closed:
    - "Widget and city aria-modal dialogs trap Tab/Shift+Tab focus after @if render, detach prior listener before re-attach on dialog switch, and clean up pending renders and listeners on close/destroy (Fix 3 / D3)"
    - "Tool-guide .feature-chip removes contradictory flex-shrink: 0 and sets min-width: 0, max-width: 100%, box-sizing: border-box so ellipsis truncation activates cleanly"
    - "v1 requirements TS-01..TS-09 covered by automated tests (tools-fixes.spec.ts 18/18, timestamp.spec.ts 7/7), TS-10 narrowed in REQUIREMENTS.md to match live baseline display (s, ms, ISO 8601 UTC), and PLAN.md/RESEARCH.md updated to 33 world clock options"
    - "SendToMenuComponent.openMenu() appends .send-menu hidden to document.body before calling positionMenu(btnRect) and resets visibility, verified by ecosystem.spec.ts (8/8)"
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "NG0955 duplicate track key 'Europe/Berlin' emitted to stderr during timestamp.spec.ts"
    category: other
    reason: "Pre-existing uncommitted Phase 2 code sets customTimeZone = signal('Europe/Berlin') and appends it in availableWorldClockOptions() without deduplicating against predefined worldClockOptions. Out of Phase 1 scope — address during Phase 2 cleanup."
    evidence_status: "observed in ng test stderr; originates from uncommitted Phase 2 hunk"
  - finding: "src/app/timestamp/timestamp.scss exceeds 40.00 kB warning budget by 191 bytes (40.19 kB)"
    category: other
    reason: "Pre-existing uncommitted Phase 2 .custom-tz-input-group .error-message CSS block (lines 2188–2194); untouched by 01-02 gap-closure plan. Address during Phase 2 cleanup."
    evidence_status: "observed in npm run build output"
  - finding: "parseScheduleTime() throws inside computed() signals (workScheduleValid) and unused Intl.RelativeTimeFormat instance"
    category: other
    reason: "Carried forward from prior report; pre-existing uncommitted Phase 2 hunks in src/app/timestamp/timestamp.ts, untouched by 01-02."
    evidence_status: "pre-existing uncommitted Phase 2 code"
behavior_unverified_items:
  - truth: "D1: Card-tile remove button becomes visible to keyboard users on focus-within"
    test: "Navigate to World Clock Cards view and press Tab until focus enters .wc-btn-remove inside a .world-clock-tile."
    expected: "The remove button transitions from opacity: 0 to opacity: 1 and displays a visible focus ring."
    why_human: "CSS :is(:hover, :focus-within) visual reveal requires live browser keyboard interaction."
  - truth: "D2: Compact-row remove button becomes visible to keyboard users on focus-within"
    test: "Switch World Clock to Compact view and press Tab until focus enters .wc-btn-remove.wc-compact-remove inside a .wc-compact-row."
    expected: "The compact remove button transitions from opacity: 0 to opacity: 1 and displays a visible focus ring."
    why_human: "CSS :is(:hover, :focus-within) visual reveal requires live browser keyboard interaction."
  - truth: "D4: Native time-picker controls follow inherited light/dark theme (no forced dark)"
    test: "Open the work schedule editor in light theme and inspect .wc-schedule-time input native clock picker/chrome."
    expected: "Native time-picker chrome renders light in light theme and dark in dark theme."
    why_human: "Native browser control chrome rendering is browser/theme-specific visual behavior."
human_verification:
  - test: "D1: Navigate to World Clock Cards view and press Tab until focus enters .wc-btn-remove inside a .world-clock-tile."
    expected: "The remove button transitions from opacity: 0 to opacity: 1 and displays a visible focus ring."
    why_human: "CSS :is(:hover, :focus-within) visual reveal requires live browser keyboard interaction."
  - test: "D2: Switch World Clock to Compact view and press Tab until focus enters .wc-btn-remove.wc-compact-remove inside a .wc-compact-row."
    expected: "The compact remove button transitions from opacity: 0 to opacity: 1 and displays a visible focus ring."
    why_human: "CSS :is(:hover, :focus-within) visual reveal requires live browser keyboard interaction."
  - test: "D3 (live UX confirmation): Open the World Clock widget popup and a city popup in a real browser; press Tab past the last control and Shift+Tab from the first control; close via Escape/close button."
    expected: "Focus wraps smoothly within the dialog and never escapes to background controls; closing restores normal page tabbing."
    why_human: "Automated TestBed specs verify capture listener lifecycle and focus wrapping (4/4 pass), but real browser tab order/UX merits quick visual confirmation."
  - test: "D4: Open the work schedule editor in light theme and inspect .wc-schedule-time input native clock picker/chrome."
    expected: "Native time-picker chrome renders light in light theme and dark in dark theme."
    why_human: "Native browser control chrome rendering is browser/theme-specific visual behavior."
  - test: "D5 (live visual confirmation): Open Send To near bottom and right edges of the viewport (including menus wider than 220px or taller than 260px)."
    expected: "Menu flips above trigger, stays within 8px viewport margin, renders without flicker, and is never clipped by ancestor overflow."
    why_human: "Connected DOM measurement order is verified by ecosystem.spec.ts (8/8 pass), but final edge clamping/flip-above visuals require live browser inspection."
---

# Phase 01: Timestamp Converter UI Audit & Foundation Verification Report

**Phase Goal:** Audit existing Timestamp Converter UI and features, verify current behavior, and establish baseline for improvements.
**Verified:** 2026-12-18T19:19:00Z
**Status:** `human_needed`
**Re-verification:** Yes — after gap-closure plan `01-02-PLAN.md` (`01-02-SUMMARY.md`)

> **Working Tree Scope Note (Uncommitted Phase 2 Changes Preserved):**
> Gap-closure edits from `01-02-PLAN.md` were intentionally left uncommitted so they do not entangle with pre-existing uncommitted Phase 2 edits in `src/app/timestamp/timestamp.html` (21 lines), `src/app/timestamp/timestamp.scss` (8 lines), `src/app/timestamp/timestamp.ts` (Phase 2 hunks), `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `.planning/STATE.md`, and `memory/ts-11-implementation-plan.md`.
> No `git add` or `git commit` was performed during re-verification.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | D1: Card-tile `.wc-btn-remove` revealed on `:is(:hover, :focus-within)` | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Regression check passed: `src/app/timestamp/timestamp.scss:818` defines `.world-clock-tile:is(:hover, :focus-within) .wc-btn-remove { opacity: 1; }`; needs live keyboard check |
| 2 | D2: Compact-row `.wc-btn-remove.wc-compact-remove` revealed on `:is(:hover, :focus-within)` | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Regression check passed: `src/app/timestamp/timestamp.scss:1148` defines `.wc-compact-row:is(:hover, :focus-within) .wc-btn-remove.wc-compact-remove { opacity: 1; }` (and `:1153` for `.wc-city-open`); needs live keyboard check |
| 3 | D3: Widget/city `aria-modal="true"` dialogs trap Tab/Shift+Tab focus after `@if` render, detach on switch, and clean up on close/destroy | ✓ VERIFIED | **Closed:** `src/app/timestamp/timestamp.ts:944-1032` schedules `attachDialogFocusTrap()` via `scheduleDialogFocusTrap()` using `afterNextRender(..., { injector: this.injector })`, guards with defensive `detachDialogFocusTrap()`, destroys `pendingDialogTrapRef` on close/destroy (`:852, :1024-1027`), and filters `focusables()` via `disabled`/`hidden`/`aria-hidden`/`getComputedStyle` (`:986-1000`). **4/4 D3 TestBed tests pass** in `src/app/timestamp/timestamp.spec.ts` (`human_judgment: true` live UX check retained below) |
| 4 | D4: Unconditional `color-scheme: dark` removed from `.wc-schedule-time input` | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Regression check passed: 0 matches for `color-scheme` in `src/app/timestamp/timestamp.scss`; native chrome needs live light-theme visual check |
| 5 | D5: `.send-menu` renders imperatively on `document.body` (`position: fixed`), measures connected `offsetWidth`/`offsetHeight` before positioning, and restores visibility | ✓ VERIFIED | **Warning closed:** `src/app/shared/send-to.ts:163-170` sets `el.style.visibility = 'hidden'`, calls `doc.body.appendChild(el)` **before** `getBoundingClientRect()` and `positionMenu(btnRect)`, then clears `el.style.visibility = ''`. Verified by `ecosystem.spec.ts:97-164` (`left: 200px`, `top: 74px` from connected `300×320`, not `220×260` fallback). Live edge visual check retained below |
| 6 | `ecosystem.spec.ts` queries `.send-menu` from `window.document.body`, validates connected measurement order, and passes | ✓ VERIFIED | `npx ng test --no-watch --include=src/app/shared/ecosystem.spec.ts`: **8/8 passed** (exit `0`, 877ms tests) |
| 7 | `tool-guide.scss` `.feature-chip` shrinks and truncates with ellipsis without contradictory `flex-shrink: 0` | ✓ VERIFIED | **Closed:** `src/app/tool-guide/tool-guide.scss:174-188` removes `flex-shrink: 0` and declares `min-width: 0; max-width: 100%; box-sizing: border-box; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;` |
| 8 | v1 TS-01 through TS-06 pure utilities verified via `tools-fixes.spec.ts` | ✓ VERIFIED | **Closed:** `npx vitest run src/app/tools-fixes.spec.ts`: **18/18 passed** (exit `0`, 39ms tests) — covers TS-01 (`s`/`ms`/`us`/`ns`/override/negative/empty/non-numeric/out-of-range), TS-02 (UTC/offset/blank/unrecognized), TS-03 (`parseFlexibleDateOrEpoch`), TS-04 (`computeDurationDiff` forward/reverse/same/mixed), TS-05 (`toSqlTimestampUtc`), TS-06 (`toDotNetTicks`) |
| 9 | v1 TS-07..TS-09 component helpers verified, TS-10 narrowed to live baseline display, and docs report exact `33` world clock options | ✓ VERIFIED | **Closed:** `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts`: **7/7 passed** (exit `0`, 939ms tests). `REQUIREMENTS.md:16` narrows TS-10 to `Unix Seconds`, `Unix Milliseconds`, and `ISO 8601 (UTC)` matching `timestamp.html:54-82`. `PLAN.md` (4 matches) and `RESEARCH.md` (2 matches) report `33` options with `0` remaining `60+` claims; `worldClockOptions` verified at **33** entries |
| 10 | Production build succeeds | ✓ VERIFIED | `npm run build` exited `0` (25.588s). Only warning: pre-existing uncommitted Phase 2 `src/app/timestamp/timestamp.scss` at `40.19 kB` (+191 B over `40.00 kB` budget) |

**Score:** 7/10 truths verified (3 present, behavior-unverified; 0 failed)

### Advisory (New Scope / Pre-existing Uncommitted Phase 2)

| # | Finding | Category | Why Advisory |
|---|---------|----------|--------------|
| 1 | `NG0955` duplicate track key `"Europe/Berlin"` (index 2 and 4) in `timestamp.spec.ts` stderr | other | Pre-existing uncommitted Phase 2 hunk (`customTimeZone = signal('Europe/Berlin')` appended by `availableWorldClockOptions()` without deduplicating against predefined `worldClockOptions`); untouched by `01-02` |
| 2 | `src/app/timestamp/timestamp.scss` `40.19 kB` (+191 B over `40.00 kB` warning budget) | other | Pre-existing uncommitted Phase 2 `.custom-tz-input-group .error-message` block (lines 2188–2194); untouched by `01-02` |
| 3 | `parseScheduleTime()` throws inside `computed()` signals and unused `Intl.RelativeTimeFormat` instance | other | Pre-existing uncommitted Phase 2 hunks in `src/app/timestamp/timestamp.ts`; untouched by `01-02` |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/app/timestamp/timestamp.ts` | `DOCUMENT`, `Injector`, `AfterRenderRef`, `scheduleDialogFocusTrap()`, detach-before-attach, pending-render cleanup, `getComputedStyle` visibility filter | ✓ VERIFIED | Lines `1-2`, `210-211`, `218-219`, `850-853`, `944-1032`. Zero remaining sync `attachDialogFocusTrap()` callers outside `scheduleDialogFocusTrap()` |
| `src/app/timestamp/timestamp.spec.ts` | TestBed coverage for D3 focus trap (4 tests) and TS-07..TS-09 (3 tests) | ✓ VERIFIED | 205 lines; **7/7 passed** via `ng test` |
| `src/app/tool-guide/tool-guide.scss` | `.feature-chip` allows shrinking & ellipsis truncation | ✓ VERIFIED | Lines `174-188`: `flex-shrink: 0` removed; `min-width: 0; max-width: 100%; box-sizing: border-box;` present |
| `src/app/shared/send-to.ts` | `openMenu()` appends hidden to `document.body` before measuring/positioning, then resets `visibility` | ✓ VERIFIED | Lines `163-170` |
| `src/app/shared/ecosystem.spec.ts` | Connected measurement-order test + existing 7 tests | ✓ VERIFIED | Lines `97-164`; **8/8 passed** via `ng test` |
| `src/app/tools-fixes.spec.ts` | Pure vitest unit tests for TS-01..TS-06 | ✓ VERIFIED | Lines `9-17`, `112-203`; **18/18 passed** via `vitest` |
| `.planning/REQUIREMENTS.md` | TS-10 narrowed to live `s`, `ms`, `ISO 8601 (UTC)` display; Phase 2 rows preserved | ✓ VERIFIED | Line `16` updated; TS-11 & TS-13 completed statuses preserved |
| `.planning/phases/.../PLAN.md` & `RESEARCH.md` | Accurate `33` world clock options count (no stale `60+`) | ✓ VERIFIED | 0 matches for `60+`; `PLAN.md` has 4 `33` refs, `RESEARCH.md` has 2 `33` refs |
| `src/app/timestamp/timestamp.scss` | D1/D2 `:is(:hover, :focus-within)`, D4 `color-scheme` removed | ✓ VERIFIED (regression check) | Lines `818`, `1148`, `1153` intact; `color-scheme` 0 matches; Phase 2 diff unchanged (8 lines) |
| `src/app/timestamp/timestamp.html` | Baseline Current Unix Epoch panel (`s`, `ms`, `ISO 8601 UTC`) | ✓ VERIFIED (regression check) | Lines `54-82` match narrowed TS-10; Phase 2 diff unchanged (21 lines) |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `openWorldClockWidgetPopup()` / `openWorldClockCityPopup()` | `.wc-widget-dialog` / `.wc-city-dialog` | `scheduleDialogFocusTrap()` → `afterNextRender(..., { injector })` → `attachDialogFocusTrap()` | ✓ WIRED | Verified by `timestamp.spec.ts` lines 34-154 (Tab/Shift+Tab wrap, escaped focus, dialog switch detach, close/destroy cleanup) |
| `destroyRef.onDestroy` | `detachDialogFocusTrap()` | `timestamp.ts:850-853` | ✓ WIRED | Cancels `pendingDialogTrapRef` and removes capture `keydown` listener |
| `SendToMenuComponent.openMenu()` | `positionMenu(btnRect)` | `doc.body.appendChild(el)` before `offsetWidth`/`offsetHeight` read | ✓ WIRED | `send-to.ts:164-170`, verified by `ecosystem.spec.ts:97-164` |
| `tools-fixes.spec.ts` | `timestamp.ts` pure helpers | Direct imports of `detectTimestampUnit`, `parseTimestampInput`, `parseDateStringInput`, `parseFlexibleDateOrEpoch`, `computeDurationDiff`, `toSqlTimestampUtc`, `toDotNetTicks` | ✓ WIRED | 18/18 passed |
| `timestamp.spec.ts` | `TimestampTool` component | TestBed creation + dialog events + `worldClockCards`/`worldClockOptions`/`formatInSelectedZone` | ✓ WIRED | 7/7 passed |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `timestamp.ts` | `worldClockCards` | `Intl.DateTimeFormat` + `nowMs()` + `worldClockZones()` | Yes | ✓ FLOWING |
| `timestamp.ts` | `tsResult` / `dateResult` | `parseTimestampInput()` / `parseDateStringInput()` | Yes | ✓ FLOWING |
| `send-to.ts` | `menuW` / `menuH` in `positionMenu()` | Connected `offsetWidth` / `offsetHeight` after `doc.body.appendChild(el)` | Yes (`220×260` fallback only for zero-layout envs) | ✓ FLOWING |
| `send-to.ts` | `.send-menu` buttons | `TOOL_CATALOG` via `resolveCompatibleTargets()` + `ECOSYSTEM_TARGET_PATHS` | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Pure utility tests (`tools-fixes.spec.ts`) | `npx vitest run src/app/tools-fixes.spec.ts` | **18 passed (18)** (1.90s total, 39ms tests) | ✓ PASS |
| Ecosystem & Send To tests (`ecosystem.spec.ts`) | `npx ng test --no-watch --include=src/app/shared/ecosystem.spec.ts` | **8 passed (8)** (5.45s total, 877ms tests) | ✓ PASS |
| Timestamp component & D3 tests (`timestamp.spec.ts`) | `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts` | **7 passed (7)** (4.57s total, 939ms tests; stderr emits pre-existing Phase 2 `NG0955` warning) | ✓ PASS |
| Production build & budgets | `npm run build` | Exit `0` (25.588s); only pre-existing Phase 2 `timestamp.scss` `40.19 kB` (+191 B) warning | ✓ PASS w/ pre-existing warning |
| `.feature-chip` CSS check | `node` regex inspection of `src/app/tool-guide/tool-guide.scss` | No `flex-shrink: 0`; has `min-width: 0`, `max-width: 100%`, `box-sizing: border-box` | ✓ PASS |
| Zone count check | `node` count on `worldClockOptions` & `PLAN.md`/`RESEARCH.md` | `worldClockOptions` = **33**; `60+` matches = **0** | ✓ PASS |
| Debt-marker scan | `Select-String` for `TBD\|FIXME\|XXX` across modified files | 0 matches | ✓ PASS |
| `color-scheme` & `:focus-within` regression | `Select-String` on `src/app/timestamp/timestamp.scss` | 0 `color-scheme`; lines `818`, `1148`, `1153` intact | ✓ PASS |
| Verification fingerprint | `node .claude/gsd-core/bin/gsd-tools.cjs query verification.fingerprint ...` | `v4:sha256:ebc96f80dd8e947a51edc95b9ff30b31d27e68bfcdfb296bc36feea6ff28d769` | ✓ PASS |

### Probe Execution

No phase-declared `probe-*.sh` scripts exist for Phase 01.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| TS-01 | `01-02-PLAN.md` | Parse numeric timestamps (`s`/`ms`/`us`/`ns`, override, negative, empty/non-numeric/out-of-range) | ✓ SATISFIED | `src/app/tools-fixes.spec.ts` (18/18) |
| TS-02 | `01-02-PLAN.md` | Parse ISO date strings (UTC, offset, blank/unrecognized errors) | ✓ SATISFIED | `src/app/tools-fixes.spec.ts` (18/18) |
| TS-03 | `01-02-PLAN.md` | `parseFlexibleDateOrEpoch` | ✓ SATISFIED | `src/app/tools-fixes.spec.ts` (18/18) |
| TS-04 | `01-02-PLAN.md` | `computeDurationDiff` | ✓ SATISFIED | `src/app/tools-fixes.spec.ts` (18/18) |
| TS-05 | `01-02-PLAN.md` | `toSqlTimestampUtc` | ✓ SATISFIED | `src/app/tools-fixes.spec.ts` (18/18) |
| TS-06 | `01-02-PLAN.md` | `toDotNetTicks` | ✓ SATISFIED | `src/app/tools-fixes.spec.ts` (18/18) |
| TS-07 | `01-02-PLAN.md` | World clock display cards | ✓ SATISFIED | `src/app/timestamp/timestamp.spec.ts` (7/7) |
| TS-08 | `01-02-PLAN.md` | Timezone selection (33 predefined options) | ✓ SATISFIED | `src/app/timestamp/timestamp.spec.ts` (7/7) |
| TS-09 | `01-02-PLAN.md` | Local time formatting via `Intl.DateTimeFormat` | ✓ SATISFIED | `src/app/timestamp/timestamp.spec.ts` (7/7) |
| TS-10 | `01-02-PLAN.md` | Live current Unix epoch display (`s`, `ms`, `ISO 8601 UTC`) with one-click copy | ✓ SATISFIED | `REQUIREMENTS.md:16` aligned with `timestamp.html:54-82` |
| TS-11..TS-15 | Phase 2 | Enhanced features | Deferred (Phase 2) | Uncommitted partial TS-11/TS-13 edits preserved |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/app/shared/send-to.ts` | 121–125, 343–346, 354–358 | Redundant `@HostListener('document:click')`, dead `ecosystemTargetsSeparator()` & unused `allTargets` | ℹ️ Info | Carried forward; minor cleanup opportunity |
| `src/app/timestamp/timestamp.ts` *(uncommitted Phase 2)* | 247, 357–364 | `customTimeZone = 'Europe/Berlin'` not deduplicated in `availableWorldClockOptions()` → `NG0955` | ℹ️ Info | Out of Phase 1 scope — address in Phase 2 |
| `src/app/timestamp/timestamp.ts` *(uncommitted Phase 2)* | 34, 606–612 | Unused `Intl.RelativeTimeFormat` & throwing `parseScheduleTime()` inside `computed()` | ⚠️ Warning | Out of Phase 1 scope — address in Phase 2 |
| `src/app/timestamp/timestamp.scss` *(uncommitted Phase 2)* | 2188–2194 | `40.19 kB` (+191 B over `40.00 kB` budget) | ⚠️ Warning | Out of Phase 1 scope — address in Phase 2 |

Zero unresolved `TBD` / `FIXME` / `XXX` debt markers found in Phase 1 modified files.

### Human Verification Required

All automated checks pass and all prior gaps are closed. Five live browser checks remain (`status: human_needed`):

1. **D1 (Cards remove button focus reveal):** Tab to `.wc-btn-remove` inside `.world-clock-tile` — confirm opacity transitions `0 → 1` with visible focus ring.
2. **D2 (Compact remove button focus reveal):** Switch to Compact view and Tab to `.wc-btn-remove.wc-compact-remove` — confirm opacity transitions `0 → 1` with visible focus ring.
3. **D3 (Live dialog focus trap UX):** Open World Clock widget and city popups, Tab past last control & Shift+Tab from first control, close — confirm focus wraps and closes cleanly.
4. **D4 (Native time-picker theme chrome):** Open work schedule editor in light theme and inspect `.wc-schedule-time input` — confirm light chrome in light theme and dark chrome in dark theme.
5. **D5 (Send To viewport-edge clamping & flip-above):** Open Send To near bottom/right edges (including menus wider than 220px or taller than 260px) — confirm flip-above, 8px viewport margin, no flicker, and no clipping.

### Gaps Summary

No blocking gaps remain. Every blocker, warning, and documentation inaccuracy identified in the initial `01-VERIFICATION.md` has been resolved and verified by automated checks (`tools-fixes.spec.ts` **18/18**, `ecosystem.spec.ts` **8/8**, `timestamp.spec.ts` **7/7**, `npm run build` exit `0`). Phase 01 status transitions from `gaps_found` → **`human_needed`** pending the 5 manual browser visual/keyboard checks listed above.

---

_Verified: 2026-12-18T19:19:00Z_
_Verifier: the agent (gsd-verifier)_
