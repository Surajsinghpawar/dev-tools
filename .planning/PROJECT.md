# Dev Tools

## What This Is

Dev Tools is an Angular-based collection of developer utilities for working with JSON, text, SQL, APIs, security, configuration, and code generation. The tools run locally in the browser so developers can inspect and transform their data without sending it to a server. Milestones `v1.9.5` (Timestamp Converter) and `v1.10.0` (Validation Rules Designer) are shipped and archived. The Validation Rules Designer (`src/app/validation-rules/`) has been fully audited, fixed, and enhanced; the next milestone scope is not yet defined.

## Core Value

Developers can complete common data and code tasks quickly and reliably with tools that work locally in the browser.

## Requirements

### Validated

- ✓ The application provides a catalog of developer tools through a shared Angular shell and lazy-loaded routes — existing.
- ✓ The suite includes browser-based tools for JSON, text, SQL, APIs, security, configuration, and code generation — existing.
- ✓ Tool transformations and timestamp conversion run client-side, with no server calls required for normal use — existing.
- ✓ **TS-01..TS-06** (Phase 1): Numeric timestamp parsing (`s`/`ms`/`us`/`ns`, override, negative, out-of-range), ISO/date string parsing, `parseFlexibleDateOrEpoch`, `computeDurationDiff`, `toSqlTimestampUtc`, and `toDotNetTicks` — verified via `src/app/tools-fixes.spec.ts` (Vitest).
- ✓ **TS-07..TS-09** (Phase 1): World clock display cards, timezone selection (33 predefined options), and locale-aware local time formatting via `Intl.DateTimeFormat` — verified via `src/app/timestamp/timestamp.spec.ts` (Angular TestBed).
- ✓ **TS-10** (Phase 1): Live current Unix epoch display aligned to live `s`, `ms`, and `ISO 8601 (UTC)` readout with one-click copy (`REQUIREMENTS.md` narrowed to match live baseline display).
- ✓ **Phase 1 UI audit & a11y fixes** (Phase 1, UAT 5/5 passed, security verified):
  - **D1/D2**: Card-tile and compact-row `.wc-btn-remove` buttons revealed via `:is(:hover, :focus-within)` for keyboard users.
  - **D3**: Widget/city `aria-modal="true"` dialogs trap Tab/Shift+Tab focus via `afterNextRender(..., { injector })` (`scheduleDialogFocusTrap()`), detaching prior listeners on switch and cleaning up pending renders on close/destroy.
  - **D4**: Removed hardcoded `color-scheme: dark` from `.wc-schedule-time input` so native time-picker controls follow the inherited light/dark theme.
  - **D5**: Viewport-anchored Send To menu (`SendToMenuComponent.openMenu()`) appended hidden to `document.body` before measuring `offsetWidth`/`offsetHeight` and positioning (`position: fixed`), with global styles in `src/styles.scss` (`8d5003d`).
  - **Tool guide**: `.feature-chip` removes contradictory `flex-shrink: 0` and adds `min-width: 0; max-width: 100%; box-sizing: border-box;` so ellipsis truncation activates cleanly.
- ✓ **TS-11** (Phase 2): Custom arbitrary IANA timezone support with `canonicalizeIANAZone()` / `isValidIANAZone()` validation, `customZoneValid` signal, `'UTC'` fallback, and case-insensitive deduplication eliminating `NG0955` duplicate track keys.
- ✓ **TS-12** (Phase 2): DST-aware timeline & badges (`src/app/timestamp/dst-timeline.util.ts`) — hemisphere-accurate 23h/25h transition detection, oscillation-safe 3-iteration `resolveZonedWallTimeInstant`, `detectMinuteDstStatus`, `getTimelineEpochAtMinutes` clamping, and subtle `.wc-badge.wc-badge-sm.wc-badge-dst` pills in Cards, Compact, and Timeline views.
- ✓ **TS-13** (Phase 2): Internationalized relative time via `Intl.RelativeTimeFormat` with `'just now'` boundary (`abs < 5s`), `'en'` fallback on invalid BCP-47 tags, and SSR-safe `navigator` guard.
- ✓ **TS-14** (Phase 2): Shared global work-schedule overlap reporting — `mergeSegments` + `computeOverlapHours` + `computeBusinessOverlapSummary` merge intervals before summing and report actual elapsed hours on 25h fall-back night shifts (`Full workday overlap · 9h (DST day)`).
- ✓ **TS-15** (Phase 2): Zero-dependency TC39 Temporal feature-detection compatibility wrapper (`src/app/timestamp/temporal-compat.ts`) with `globalThis['Temporal']` bracket access, `Intl.DateTimeFormat`/`Date` fallbacks, and read-only World Clock header engine badge.
- ✓ **VR-01..VR-04** (Phase 4 — Validation Rules UI, A11y & Token Audit): End-to-end UI/UX and a11y audit (`04-RESEARCH.md`, all P1 + P2-01..P2-12 findings approved), baseline tests fixed (17/17 + 62/62), all 7 `stylelint` errors in `validation-rules.scss` plus 10 `src/styles.scss:2992-3012` hex fallbacks resolved (0 errors/0 warnings), and approved P1/P2 fixes implemented (keyboard guards, `alertdialog` focus traps, ARIA 1.2 `FieldSelectComponent`, 24px targets, scoped overlay z-index) — `04-VERIFICATION.md` 11/11 automated checks, `04-UAT.md` 4/4 passed, `04-SECURITY.md` verified (`threats_open: 0`).
- ✓ **VR-05..VR-07** (Phase 5 — Targeted Validation Rule Designer Enhancements): Approved enhancements D-01..D-06 (Quick Rule example chips + live parsed preview, enum/boolean typed pickers, inline regex/ReDoS + priority bounds validation, sticky table headers + live filter counts, wire-disconnect undo toast + shortcuts legend, muted pills + tokenization + `DestroyRef` timer cleanup) — `22/22` + `62/62` tests with zero `NG0956`, build exit 0 with 0 warnings (`597.38 kB` / `600 kB`), zero new npm dependencies — `05-VERIFICATION.md` 12/12, `05-UAT.md` 4/4 passed, `05-SECURITY.md` verified (`threats_open: 0`).

### Active

**Milestone `v1.11.0` — Visual Rule Builder UI/UX Improvements** (Phases 7–9, 14 requirements VB-01..VB-14). Improve the existing Visual Rule Builder (`src/app/validation-rules/`): canvas node readability/spacing, toolbar organization, connection routing/feedback, Schema Fields panel usability, Inspector/Audit hierarchy, rule evaluation visualization, zoom/navigation, responsiveness, accessibility/keyboard, and dark-theme consistency. Requirements **VB-01..VB-14** in `REQUIREMENTS.md`; roadmap in `ROADMAP.md`. Constraints: preserve all existing functionality, do not change rule evaluation logic, zero new dependencies, 100% client-side, bundle `< 600 kB`.

Milestone `v1.10.0` (Validation Rules Designer, Phases 4–6) shipped 2026-12-19 and is archived (`milestones/v1.10.0-ROADMAP.md`, `milestones/v1.10.0-REQUIREMENTS.md`). The deferred backlog below (also logged in `milestones/v1.10.0-ROADMAP.md` and `06-REVIEW.md`) remains the candidate pool; two items were **promoted into v1.11.0** (`FieldSelectComponent` sortMode persistence → VB-08; keyboard node cycling → VB-06).

Carried-forward backlog items (outside `v1.11.0` unless explicitly promoted):
- Pre-existing `npm run lint:styles` errors in 4 other unrelated files (`src/styles.scss` outside 2992–3012, `src/app/app.scss`, `src/app/color-contrast/color-contrast.scss`, `src/app/svg-optimizer/svg-optimizer.scss`)
- `P3-02` cross-file CSS selector consolidation; `P3-07` template memoization & `×` → `<mat-icon>` cleanup
- Full DST ambiguity picker for repeated fall-back wall-clock times
- Per-city custom working-hour schedules
- Optional bundled/lazy-loaded Temporal polyfill
- Minor dead code cleanup in `src/app/shared/send-to.ts`

### Out of Scope

- Replacing the existing utility suite or redesigning the application from scratch — the work should preserve its architecture and existing behavior.
- Adding a backend dependency for timestamp conversion or other local tools — client-side operation is a defining product constraint.
- Installing heavy Temporal polyfills inside this milestone — zero-dependency feature detection with `Intl.DateTimeFormat`/`Date` fallback satisfies current browser compatibility goals without inflating bundle size.

## Context

- This is a brownfield Angular application, not a new codebase. Its codebase map is in `.planning/codebase/`.
- The application uses standalone Angular components, lazy-loaded tool routes, shared shell/catalog infrastructure, and colocated feature utilities and tests.
- Phases 1–3 completed the full Timestamp Converter audit, P1/P2 accessibility and layout fixes, Send To viewport anchoring, v2 timezone/DST/i18n/overlap/Temporal enhancements, hygiene cleanup (`formatBusinessOverlapLabel()` removed), and consolidation verification.
- Verification state: `tools-fixes.spec.ts` `22/22`, `timestamp.spec.ts` `13/13` (zero `NG0955`), `ecosystem.spec.ts` `8/8`, `stylelint` on `timestamp.scss` `0` errors/warnings, `npm run build` exit `0` with zero style budget warnings (`timestamp.scss` `38,381 B` compressed), and zero new npm dependencies.

## Constraints

- **Framework:** Follow the existing Angular 22 standalone architecture and local coding conventions.
- **Privacy and runtime:** Keep normal tool behavior client-side and offline-capable; do not introduce backend dependencies.
- **Compatibility:** Preserve the existing utility suite, Timestamp Converter functionality, and current design language.
- **Dependency discipline:** Prefer zero-dependency browser APIs (`Intl`, `Date`, native `Temporal` feature detection) over new npm packages when practical.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Define the project around the whole Dev Tools suite, with Timestamp Converter as the immediate focus | The repository is a multi-tool application; the timestamp review was the next targeted effort | Validated — Phases 1–3 completed Timestamp Converter scope without disrupting unrelated tools |
| Review Timestamp Converter first and seek approval on proposed fixes before implementation | Validate current UI/features and distinguish confirmed bugs from suggestions before editing | Validated — Phase 1 audit presented prioritized findings; user approved P1+P2 scope before fixes |
| Phase 1 P1+P2 approved scope | Focus Phase 1 edits on confirmed keyboard/a11y, focus-trap, native theme control, and Send To clipping bugs | Validated — 01-VERIFICATION.md closed all gaps; 01-UAT.md passed 5/5; 01-SECURITY.md verified |
| `:is(:hover, :focus-within)` remove-button reveal + Sass compaction | Make remove buttons keyboard-discoverable in Cards and Compact views while staying under the `40.00 kB` Sass budget | Validated — D1/D2 passed UAT; `timestamp.scss` compacted to `38,381 B` (`1,619 B` headroom) |
| `afterNextRender` dialog focus trap with detach-on-switch/cleanup | Angular `@if` renders modal DOM asynchronously; attaching synchronously missed the dialog node and risked leaked listeners | Validated — D3 passes 4/4 TestBed tests and live UAT; `01-SECURITY.md` T-01-01 closed |
| Viewport-anchored `document.body` Send To menu with pre-measure hidden append | Ancestor overflow clipped `.send-menu`; appending hidden before measuring ensures connected `offsetWidth`/`offsetHeight` | Validated — D5 passed `ecosystem.spec.ts` (`8/8`) and live UAT; zero `innerHTML` sinks |
| Zero-dependency TC39 Temporal feature-detection wrapper (no npm polyfill) | Avoid adding bundle weight or supply-chain risk while gracefully supporting native `Temporal` where available | Validated — `temporal-compat.ts` (0 deps) passes Vitest/TestBed and `package*.json` diff is empty |
| Real `Intl.RelativeTimeFormat` with SSR/`'en'` fallback | Provide true localized relative times while preventing crashes in SSR or on invalid BCP-47 locale tags | Validated — TS-13 tested across English, French, German, invalid tag, and `navigator = undefined` |
| Non-throwing `parseScheduleTime` returning `-1` sentinel | Throwing inside Angular `computed()` signals breaks reactive evaluation on partial/invalid time strings | Validated — D-04 guarded across all 4 schedule computeds/helpers; verified by `timestamp.spec.ts` |
| Shared global work schedule model + merged 23h/25h elapsed DST overlap reporting | Avoid per-city schedule complexity while accurately reporting merged segments and 25h fall-back night shifts (`Full workday overlap · 9h (DST day)`) | Validated — TS-14 verified in Vitest and TestBed; per-city schedules deferred to backlog |
| Phase 3 hygiene: remove `formatBusinessOverlapLabel`, accept `formatScheduleTime` | Remove dead wrapper left after `worldClockCards` switched to `computeBusinessOverlapSummary`; avoid speculative dead code for regex-guarded inputs | Validated — 0 remaining callers; `formatScheduleTime` documented as T-03-01 accepted; all 6 gates pass |
| v1.10.0: audit-then-approve workflow before implementing Validation Rules fixes | Brownfield designer with existing users; confirm findings and scope before editing | Validated — Phase 4 presented prioritized findings; user approved all P1 + P2-01..P2-12 before implementation |
| v1.10.0: stylelint fixes with verified `--dt-*` token mapping (incl. `--dt-error*` for danger states) | Token compliance across light/dark themes without inventing new tokens | Validated — 7 errors + 10 hex fallbacks resolved; `04-UAT.md` Test 1 passed; `0` `--dt-danger` occurrences |
| v1.10.0: `afterNextRender(..., { injector })` focus traps for `@if`-rendered alertdialog | Modal DOM renders asynchronously; synchronous attach missed the node and risked leaked listeners | Validated — `P1-04` TestBed + `04-UAT.md` Test 3 passed; `DestroyRef` cleanup; `T-04-05` closed |
| v1.10.0: ARIA 1.2 combobox/listbox `FieldSelectComponent` with sibling `role="status"` empty state | Accessible field picker without stealing focus or nesting status inside listbox | Validated — `P1-06 & P2-10` test; `04-UAT.md` Test 4 passed; overlay scoped via `.vr-fs-overlay-pane` |
| v1.10.0: all new CSS strictly in lazy `validation-rules.scss` (protect the `600 kB` initial bundle) | `_vr-panels.scss` is globally loaded; growth would push the initial bundle over budget | Validated — initial `597.38 kB` < `600 kB`, 0 build warnings; `T-05-06` closed |
| v1.10.0: reuse `isSafeRegexPattern` with no regex execution for Inspector validation | User-typed regex must never be `.test()`/`.match()`-ed (ReDoS risk T-05-01) | Validated — syntax vs ReDoS errors distinguished without executing; `D-03` test; `T-05-01` closed |
| v1.10.0: wire-disconnect undo toast via `flashCopyNote` | Single-click SVG wire delete is destructive; users need feedback and recovery | Validated — all 3 disconnect paths route through `removeEdge`; `D-04 & D-05` test; `T-05-04` closed |
| v1.10.0: `DestroyRef` timer cleanup for all pending timers | Delayed `setTimeout` callbacks could fire after component destruction | Validated — 3 handles cleared + reset; `T-05-05` closed |

### v1.11.0 Shipped

Milestone `v1.11.0` — Visual Rule Builder UI/UX Improvements (Phases 7–9, VB-01..VB-14) **SHIPPED 2026-12-19**.
- **Phases 7–9 complete:** Full audit-then-approve workflow implemented
- **VB-08..VB-14 all validated:** 14/14 requirements completed
- **Tests:** 22/22 + 62/62 passed, 0 NG0956 warnings
- **Build:** exit 0, initial bundle 597.38 kB / 600 kB (2.62 kB headroom)
- **Zero new npm dependencies** throughout all phases
- **Security:** threats_open: 0 (verified across all phases)
- **Planning artifacts:** Created and committed in `.planning/phases/09-visual-builder-panels-responsiveness-accessibility-consolidation/`
- **Git tag:** `v1.11.0`

Milestone `v1.10.0` (Validation Rules Designer, Phases 4–6) shipped 2026-12-19 and is archived (`milestones/v1.10.0-ROADMAP.md`, `milestones/v1.10.0-REQUIREMENTS.md`). The deferred backlog below (also logged in `milestones/v1.10.0-ROADMAP.md` and `06-REVIEW.md`) remains the candidate pool; two items were **promoted into v1.11.0** (`FieldSelectComponent` sortMode persistence → VB-08; keyboard node cycling → VB-06).

Carried-forward backlog items (outside `v1.11.0` unless explicitly promoted):
- Pre-existing `npm run lint:styles` errors in 4 other unrelated files (`src/styles.scss` outside 2992–3012, `src/app/app.scss`, `src/app/color-contrast/color-contrast.scss`, `src/app/svg-optimizer/svg-optimizer.scss`)
- `P3-02` cross-file CSS selector consolidation; `P3-07` template memoization & `×` → `<mat-icon>` cleanup
- Full DST ambiguity picker for repeated fall-back wall-clock times
- Per-city custom working-hour schedules
- Optional bundled/lazy-loaded Temporal polyfill
- Minor dead code cleanup in `src/app/shared/send-to.ts`

### Out of Scope

- Replacing the existing utility suite or redesigning the application from scratch — the work should preserve its architecture and existing behavior.
- Adding a backend dependency for timestamp conversion or other local tools — client-side operation is a defining product constraint.
- Installing heavy Temporal polyfills inside this milestone — zero-dependency feature detection with `Intl.DateTimeFormat`/`Date` fallback satisfies current browser compatibility goals without inflating bundle size.

## Context

- This is a brownfield Angular application, not a new codebase. Its codebase map is in `.planning/codebase/`.
- The application uses standalone Angular components, lazy-loaded tool routes, shared shell/catalog infrastructure, and colocated feature utilities and tests.
- Phases 1–3 completed the full Timestamp Converter audit, P1/P2 accessibility and layout fixes, Send To viewport anchoring, v2 timezone/DST/i18n/overlap/Temporal enhancements, hygiene cleanup (`formatBusinessOverlapLabel()` removed), and consolidation verification.
- Verification state: `tools-fixes.spec.ts` `22/22`, `timestamp.spec.ts` `13/13` (zero `NG0955`), `ecosystem.spec.ts` `8/8`, `stylelint` on `timestamp.scss` `0` errors/warnings, `npm run build` exit `0` with zero style budget warnings (`timestamp.scss` `38,381 B` compressed), and zero new npm dependencies.

## Constraints

- **Framework:** Follow the existing Angular 22 standalone architecture and local coding conventions.
- **Privacy and runtime:** Keep normal tool behavior client-side and offline-capable; do not introduce backend dependencies.
- **Compatibility:** Preserve the existing utility suite, Timestamp Converter functionality, and current design language.
- **Dependency discipline:** Prefer zero-dependency browser APIs (`Intl`, `Date`, native `Temporal` feature detection) over new npm packages when practical.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Define the project around the whole Dev Tools suite, with Timestamp Converter as the immediate focus | The repository is a multi-tool application; the timestamp review was the next targeted effort | Validated — Phases 1–3 completed Timestamp Converter scope without disrupting unrelated tools |
| Review Timestamp Converter first and seek approval on proposed fixes before implementation | Validate current UI/features and distinguish confirmed bugs from suggestions before editing | Validated — Phase 1 audit presented prioritized findings; user approved P1+P2 scope before fixes |
| Phase 1 P1+P2 approved scope | Focus Phase 1 edits on confirmed keyboard/a11y, focus-trap, native theme control, and Send To clipping bugs | Validated — 01-VERIFICATION.md closed all gaps; 01-UAT.md passed 5/5; 01-SECURITY.md verified |
| `:is(:hover, :focus-within)` remove-button reveal + Sass compaction | Make remove buttons keyboard-discoverable in Cards and Compact views while staying under the `40.00 kB` Sass budget | Validated — D1/D2 passed UAT; `timestamp.scss` compacted to `38,381 B` (`1,619 B` headroom) |
| `afterNextRender` dialog focus trap with detach-on-switch/cleanup | Angular `@if` renders modal DOM asynchronously; attaching synchronously missed the dialog node and risked leaked listeners | Validated — D3 passes 4/4 TestBed tests and live UAT; `01-SECURITY.md` T-01-01 closed |
| Viewport-anchored `document.body` Send To menu with pre-measure hidden append | Ancestor overflow clipped `.send-menu`; appending hidden before measuring ensures connected `offsetWidth`/`offsetHeight` | Validated — D5 passed `ecosystem.spec.ts` (`8/8`) and live UAT; zero `innerHTML` sinks |
| Zero-dependency TC39 Temporal feature-detection wrapper (no npm polyfill) | Avoid adding bundle weight or supply-chain risk while gracefully supporting native `Temporal` where available | Validated — `temporal-compat.ts` (0 deps) passes Vitest/TestBed and `package*.json` diff is empty |
| Real `Intl.RelativeTimeFormat` with SSR/`'en'` fallback | Provide true localized relative times while preventing crashes in SSR or on invalid BCP-47 locale tags | Validated — TS-13 tested across English, French, German, invalid tag, and `navigator = undefined` |
| Non-throwing `parseScheduleTime` returning `-1` sentinel | Throwing inside Angular `computed()` signals breaks reactive evaluation on partial/invalid time strings | Validated — D-04 guarded across all 4 schedule computeds/helpers; verified by `timestamp.spec.ts` |
| Shared global work schedule model + merged 23h/25h elapsed DST overlap reporting | Avoid per-city schedule complexity while accurately reporting merged segments and 25h fall-back night shifts (`Full workday overlap · 9h (DST day)`) | Validated — TS-14 verified in Vitest and TestBed; per-city schedules deferred to backlog |
| Phase 3 hygiene: remove `formatBusinessOverlapLabel`, accept `formatScheduleTime` | Remove dead wrapper left after `worldClockCards` switched to `computeBusinessOverlapSummary`; avoid speculative dead code for regex-guarded inputs | Validated — 0 remaining callers; `formatScheduleTime` documented as T-03-01 accepted; all 6 gates pass |
| v1.10.0: audit-then-approve workflow before implementing Validation Rules fixes | Brownfield designer with existing users; confirm findings and scope before editing | Validated — Phase 4 presented prioritized findings; user approved all P1 + P2-01..P2-12 before implementation |
| v1.10.0: stylelint fixes with verified `--dt-*` token mapping (incl. `--dt-error*` for danger states) | Token compliance across light/dark themes without inventing new tokens | Validated — 7 errors + 10 hex fallbacks resolved; `04-UAT.md` Test 1 passed; `0` `--dt-danger` occurrences |
| v1.10.0: `afterNextRender(..., { injector })` focus traps for `@if`-rendered alertdialog | Modal DOM renders asynchronously; synchronous attach missed the node and risked leaked listeners | Validated — `P1-04` TestBed + `04-UAT.md` Test 3 passed; `DestroyRef` cleanup; `T-04-05` closed |
| v1.10.0: ARIA 1.2 combobox/listbox `FieldSelectComponent` with sibling `role="status"` empty state | Accessible field picker without stealing focus or nesting status inside listbox | Validated — `P1-06 & P2-10` test; `04-UAT.md` Test 4 passed; overlay scoped via `.vr-fs-overlay-pane` |
| v1.10.0: all new CSS strictly in lazy `validation-rules.scss` (protect the `600 kB` initial bundle) | `_vr-panels.scss` is globally loaded; growth would push the initial bundle over budget | Validated — initial `597.38 kB` < `600 kB`, 0 build warnings; `T-05-06` closed |
| v1.10.0: reuse `isSafeRegexPattern` with no regex execution for Inspector validation | User-typed regex must never be `.test()`/`.match()`-ed (ReDoS risk T-05-01) | Validated — syntax vs ReDoS errors distinguished without executing; `D-03` test; `T-05-01` closed |
| v1.10.0: wire-disconnect undo toast via `flashCopyNote` | Single-click SVG wire delete is destructive; users need feedback and recovery | Validated — all 3 disconnect paths route through `removeEdge`; `D-04 & D-05` test; `T-05-04` closed |
| v1.10.0: `DestroyRef` timer cleanup for all pending timers | Delayed `setTimeout` callbacks could fire after component destruction | Validated — 3 handles cleared + reset; `T-05-05` closed |

**Shipped:** v1.11.0 Visual Rule Builder UI/UX Improvements (2026-12-19) — Phases 7–9, 14 requirements VB-01..VB-14; 14/14 requirements validated; tests 22/22 + 62/62 with 0 NG0956; build exit 0 with initial bundle 597.38 kB / 600 kB; zero new npm dependencies; both phases security-verified (threats_open: 0). Git tag v1.11.0. Planning artifacts in `.planning/phases/09-visual-builder-panels-responsiveness-accessibility-consolidation/`.

**Next Milestone Goals:** v1.12.0 — [Pending definition]. Next: `/gsd-new-milestone`.

---
*Last updated: 2026-12-19 — Milestone v1.11.0 completed and shipped via `/gsd-complete-milestone`*