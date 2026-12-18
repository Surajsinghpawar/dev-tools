---
phase: 02-enhanced-timestamp-features
plan: "01"
subsystem: timestamp-converter
tags: [angular, typescript, temporal, intl, dst, scss-budget, vitest]
dependency_graph:
  requires: []
  provides:
    - src/app/timestamp/temporal-compat.ts
    - canonicalized availableWorldClockOptions (NG0955 fix)
    - Intl.RelativeTimeFormat i18n formatting
    - non-throwing parseScheduleTime sentinel validation
    - timestamp.scss under 40.00 kB budget with ~2 kB headroom
  affects:
    - 02-02-PLAN.md (DST-aware timeline & badges build on temporal-compat.ts and SCSS headroom)
tech_stack:
  added: []
  patterns:
    - Zero-dependency globalThis.Temporal feature detection with bracket access for noPropertyAccessFromIndexSignature
    - Injectable scope parameter on temporal-compat helpers for dual native/fallback unit testing
    - Non-throwing sentinel (-1) validation inside Angular computed() signals
key-files:
  created:
    - src/app/timestamp/temporal-compat.ts
  modified:
    - src/app/timestamp/timestamp.ts
    - src/app/timestamp/timestamp.html
    - src/app/timestamp/timestamp.scss
    - src/app/tools-fixes.spec.ts
    - src/app/timestamp/timestamp.spec.ts
decisions:
  - D-01: Canonicalize customTimeZone via Intl.DateTimeFormat().resolvedOptions().timeZone and deduplicate case-insensitively against both worldClockZones and worldClockOptions.
  - D-02: Compact duplicate SCSS selector groups (toggles, pills, row hover/selected bands, overlap bars, compact-remove, media queries) and fix invalid color token fallbacks to reach 38.26 kB Sass-compressed (zero budget warnings, ~2 kB headroom for Plan 02-02).
  - D-03: Call Intl.RelativeTimeFormat(resolvedLocale, { numeric: 'auto' }).format(...) with signed counts, preserving 'just now' for abs < 5s, falling back to 'en' on RangeError/invalid BCP-47 tags, and guarding navigator for SSR.
  - D-04: Return -1 from parseScheduleTime() on invalid or out-of-range times instead of throwing, accept H:MM and HH:MM, and guard workScheduleValid/scheduleDurationMinutes against negative sentinels.
  - D-08: Zero-dependency globalThis.Temporal compatibility wrapper exposed in World Clock header using existing .wc-badge.wc-badge-sm classes.
requirements-completed: [TS-11, TS-13, TS-15]
status: complete
one_liner: "Added zero-dependency TC39 Temporal compatibility wrapper, eliminated NG0955 duplicate zone keys, wired Intl.RelativeTimeFormat i18n, made parseScheduleTime non-throwing, and compacted timestamp.scss to 38.26 kB with full Vitest and TestBed coverage."
---

# Phase 02 Plan 01: TS-11/TS-13 Cleanup & Temporal Compatibility Layer Summary

## One-Liner
Added zero-dependency TC39 `Temporal` compatibility wrapper, eliminated `NG0955` duplicate zone keys, wired `Intl.RelativeTimeFormat` i18n, made `parseScheduleTime` non-throwing, and compacted `timestamp.scss` to `38.26 kB` with full Vitest and TestBed coverage.

## Changes Executed

### Task 1 — Zero-Dependency TC39 Temporal Wrapper (`TS-15`, `D-08`)
- Created [`src/app/timestamp/temporal-compat.ts`](../../../src/app/timestamp/temporal-compat.ts) with zero external imports:
  - Structural interfaces: `TemporalInstantLike`, `TemporalZonedDateTimeLike`, `TemporalNamespaceLike`, `TemporalSupportInfo`.
  - Feature detection: `getNativeTemporal(scope = globalThis)` using bracket access `(scope as Record<string, unknown>)['Temporal']` for `noPropertyAccessFromIndexSignature: true`, validating `Now.instant`, `Now.timeZoneId`, and `Instant.fromEpochMilliseconds`.
  - Exported helpers: `isTemporalNative`, `temporalEngineLabel`, `detectTemporalSupport`, `nowEpochMs`, `getZoneOffsetMinutes`, `getZoneDayLengthHours` with `Intl.DateTimeFormat` / `Date` fallbacks and `try/catch` guards.
- Wired `readonly temporalSupport: TemporalSupportInfo = detectTemporalSupport();` into [`src/app/timestamp/timestamp.ts`](../../../src/app/timestamp/timestamp.ts).
- Rendered a subtle read-only badge using existing `.wc-badge.wc-badge-sm` inside `.world-clock-title` in [`src/app/timestamp/timestamp.html`](../../../src/app/timestamp/timestamp.html) with descriptive `title` and `aria-label` attributes.

### Task 2 — TS-11 / TS-13 Cleanup & SCSS Compaction (`D-01`..`D-04`)
- **D-01 (`availableWorldClockOptions` deduplication):** Added `canonicalizeIANAZone()` using `Intl.DateTimeFormat('en-US', { timeZone: trimmed }).resolvedOptions().timeZone` and checked case-insensitively against both `worldClockZones()` and `worldClockOptions`, eliminating `NG0955` duplicate track keys for default `'Europe/Berlin'` and case variants like `'europe/berlin'`.
- **D-03 (`formatRelativeTime` i18n):** Extended signature to `formatRelativeTime(targetMs: number, nowMs = Date.now(), locale?: string): string`, preserved `'just now'` for `abs < 5`, guarded `navigator` for SSR, wrapped `new Intl.RelativeTimeFormat(resolvedLocale, { numeric: 'auto' })` with `'en'` fallback on invalid BCP-47 tags, and called `relativeFormat.format(diffSec < 0 ? -count : count, name)`.
- **D-04 (non-throwing `parseScheduleTime`):** Updated `parseScheduleTime()` to accept `H:MM` and `HH:MM`, validate `0 <= hours <= 23` and `0 <= minutes <= 59`, and return `-1` instead of throwing. Guarded `workScheduleValid` and `scheduleDurationMinutes()` against negative sentinels.
- **D-02 (`timestamp.scss` compaction):** Merged duplicate declarations for `.wc-view-toggle`/`.wc-time-format-toggle`, `.wc-overlap-bar`/`.wc-overlap-bar-sm` (and removed unused `.wc-overlap-label-sm`), `.wc-compact-remove` redundancies already provided by `.wc-btn-remove`, Card/Compact/Timeline `.tz-abbr`/`.date`/`.relative`/`.offset`/`.day`, `.wc-timeline-row-hover`/`.wc-timeline-row-selected`, `@media (max-width: 820px)` `.wc-timeline-segment, .wc-timeline-overlay`, and removed the empty `@media (max-width: 1024px)` `.world-clock-timeline` block. Replaced two invalid token/hex fallbacks in `timestamp.scss` with design tokens (`--dt-warning` and `--dt-error`).
  - Sass-compressed size reduced from `40,509 B` (`40.51 kB`) to **`38,258 B` (`38.26 kB`)**, saving **`2,251 B`**.

### Task 3 — Automated Unit & Component Tests
- Expanded [`src/app/tools-fixes.spec.ts`](../../../src/app/tools-fixes.spec.ts) (preserving all existing `TS-01..TS-06` assertions):
  - **TS-13:** `'just now'` boundary (`0`, `-4000`, `+4000`), English past/future seconds/minutes/hours/`yesterday`/`tomorrow`, French (`'hier'`, `'demain'`, `'il y a 2 heures'`) & German (`'gestern'`), invalid locale fallback (`'invalid_locale!!!'`), and SSR `navigator = undefined` stub.
  - **TS-15:** real `globalThis.Temporal` detection, forced fallback (`scope = {}`), malformed global rejection, mocked valid `Temporal` native path, and offset/day-length parity across normal dates and 2026 DST transitions (`America/New_York` `2026-03-08` = 23h / `2026-11-01` = 25h; `Europe/London` `2026-03-29` = 23h / `2026-10-25` = 25h).
- Expanded [`src/app/timestamp/timestamp.spec.ts`](../../../src/app/timestamp/timestamp.spec.ts) (preserving all existing `D3` and `TS-07..TS-09` tests):
  - **TS-11 / D-01:** zero `NG0955` warnings via `console.error`/`console.warn` spies on fresh render, single `'Europe/Berlin'` entry for default and `'europe/berlin'`, single `'Pacific/Fiji'` entry for non-predefined custom zone (per advisory, avoiding predefined `'Asia/Dubai'`), and rejection of `'Not/A_Zone'` (`customZoneValid() === false`, `effectiveZone() === 'UTC'`).
  - **D-04:** `'9:00'` accepted as valid; `'25:99'`, `'bad'`, and `''` never throw in `workScheduleValid()`, `workScheduleSummary()`, or `worldClockCards()`, returning `workScheduleValid() === false`.
  - **TS-15 / D-08:** `temporalSupport.engine`, `label`, and DOM badge rendering.

## Verification Results

| Command | Result | Details |
|---------|--------|---------|
| `npx ng build --configuration development` | PASS (exit 0) | 23.439s, zero warnings/errors |
| `npx stylelint "src/app/timestamp/timestamp.scss"` | PASS (exit 0) | 0 errors, 0 warnings |
| `npm run lint:styles` | Pre-existing failures (exit 1) | 29 errors across 5 unrelated out-of-scope files (`src/styles.scss` 14, `src/app/app.scss` 1, `src/app/color-contrast/color-contrast.scss` 5, `src/app/svg-optimizer/svg-optimizer.scss` 2, `src/app/validation-rules/validation-rules.scss` 7); 0 errors in `timestamp.scss` |
| `sass.compile('src/app/timestamp/timestamp.scss', { style: 'compressed' })` | PASS | **`38,258 bytes (38.26 kB)`** (target `<= 39.2 kB`, budget `40.00 kB`) |
| `npm run build` | PASS (exit 0) | 18.991s, **zero** style budget warnings; `timestamp` chunk `123.65 kB` raw / `22.06 kB` transfer |
| `npx vitest run src/app/tools-fixes.spec.ts` | PASS (exit 0) | `1 passed (1)`, **`20 passed (20)`** in 51ms |
| `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts` | PASS (exit 0) | `1 passed (1)`, **`10 passed (10)`** in 1,498ms; **zero `NG0955` warnings** |
| `git diff --stat package.json package-lock.json` | PASS | Untouched (zero new dependencies) |

## Deviations from Plan
- **[Rule 1 - Bug / Token Compliance]** In `src/app/timestamp/timestamp.scss`, replaced two non-existent token + hard-coded hex fallback declarations (`color: var(--dt-warning-text, #f4c66a)` on `.wc-work-schedule-error` and `color: var(--dt-error-color, var(--dt-red, #b00000))` on `.custom-tz-input-group .error-message`) with existing `src/_tokens.scss` tokens (`var(--dt-warning)` and `var(--dt-error)`), bringing `timestamp.scss` to 0 stylelint errors and reducing compiled size by an additional 44 B (`38,302 B` → `38,258 B`).
- **Pre-existing out-of-scope lint issues:** Full `npm run lint:styles` exits 1 due to 29 pre-existing violations in 5 unrelated files (`src/styles.scss`, `src/app/app.scss`, `src/app/color-contrast/color-contrast.scss`, `src/app/svg-optimizer/svg-optimizer.scss`, `src/app/validation-rules/validation-rules.scss`). Those files were intentionally left untouched per scope boundary.
- **Advisory followed:** Used `'Pacific/Fiji'` (non-predefined) rather than `'Asia/Dubai'` (already in `worldClockOptions`) for the Task 3 custom-zone test.
- **Git discipline:** All edits left uncommitted (no `git add` / `git commit`) per orchestrator instruction.

## Phase 1 Deliverables Preserved
- `:focus-within` reveal selectors intact (6 matches in `src/app/timestamp/timestamp.scss`).
- `scheduleDialogFocusTrap` and `afterNextRender` lifecycle intact in `src/app/timestamp/timestamp.ts`.
- No `color-scheme: dark` in `src/app/timestamp/timestamp.scss`.
- `src/app/shared/send-to.ts` and `src/app/tool-guide/tool-guide.scss` untouched by this plan.
