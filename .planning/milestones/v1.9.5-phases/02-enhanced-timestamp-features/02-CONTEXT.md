# Phase 2: Enhanced Timestamp Features - Context

**Gathered:** 2026-12-19
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver all remaining Phase 2 enhanced Timestamp Converter features (**TS-12**, **TS-14**, **TS-15**) and finish/clean up the uncommitted in-progress **TS-11** and **TS-13** work already in the working tree. No backend dependency, no new npm packages, and `timestamp.scss` must return under its `40.00 kB` build warning budget.

</domain>

<decisions>
## Implementation Decisions

### Uncommitted TS-11 / TS-13 Cleanup & Robustness
- **D-01:** Deduplicate custom timezone entries in `availableWorldClockOptions` so appending a valid `customTimeZone` (default `'Europe/Berlin'`) never duplicates an existing predefined entry in `worldClockOptions` (eliminates Angular `NG0955` duplicate track key warning).
- **D-02:** Compact `src/app/timestamp/timestamp.scss` back under the `40.00 kB` Angular style budget (currently `40.19 kB`, +191 B from the uncommitted `.custom-tz-input-group .error-message` rule) so `npm run build` exits with zero style budget warnings, including any new DST/Temporal badge styling.
- **D-03:** Update `formatRelativeTime()` (TS-13) to actually call `Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(value, unit)` using a configurable/browser locale (defaulting safely when `Intl.RelativeTimeFormat` receives invalid locale or in non-browser contexts) instead of instantiating an unused formatter and manually building English strings.
- **D-04:** Make `parseScheduleTime()` non-throwing and safe inside Angular `computed()` signals (`workScheduleValid`, `scheduleStartMinutes`, `scheduleEndMinutes`), returning a safe invalid sentinel/handling `H:MM` or `HH:MM` cleanly without crashing the template on bad input.

### TS-12 — DST-Aware Timeline
- **D-05:** Keep the existing 3-iteration `getZonedWallTimeInstant` schedule calculation, fix `getTimelineEpochAtMinutes()` edge-case handling on local DST transition days, and add subtle, compact DST indicator badges on world-clock rows/cards affected by DST transitions (upcoming/active DST shift, ambiguous fall-back hour, or skipped spring-forward hour).
- **D-06:** Cover spring-forward and fall-back transitions (including `America/New_York` and `Europe/London`) with dedicated automated unit tests verifying segment positioning and DST indicator detection.

### TS-14 — Timeline Segment Working Hours Overlap
- **D-07:** Keep the shared global work schedule model (do NOT add per-city custom schedule overrides). Polish the existing `businessOverlapLabel` / overlap presentation where helpful and add unit tests covering standard workdays, midnight-crossing schedules, non-standard workweeks, and DST-length days (23-hour spring-forward / 25-hour fall-back).

### TS-15 — TC39 Temporal Compatibility Layer
- **D-08:** Implement a zero-dependency feature-detection wrapper (no new npm polyfill package) that uses native `globalThis.Temporal` when available and falls back cleanly to `Intl.DateTimeFormat` / `Date` when absent, exposing native-vs-fallback detection status behind a clean helper/flag for the Timestamp Converter.

### Claude's Discretion
- Exact CSS compaction strategy in `src/app/timestamp/timestamp.scss` (selector merging, `:is()` compaction, or reusing existing badge classes like `.wc-badge`) as long as the build stays strictly under `40.00 kB`.
- Exact DST badge wording/icon/placement so it stays unobtrusive in Cards, Compact, and Timeline views without adding visual clutter.
- Exact module/helper placement for the TS-15 Temporal wrapper (inline in `src/app/timestamp/timestamp.ts` or small sibling helper such as `src/app/timestamp/temporal-compat.ts`).
- Whether to pass locale into `formatRelativeTime(targetMs, nowMs, locale?)` with `navigator.language` fallback when unspecified.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Planning & Requirements
- `.planning/ROADMAP.md` — Phase 2 goal, deliverables, and success criteria
- `.planning/REQUIREMENTS.md` — TS-11 through TS-15 definitions (and TS-01..TS-10 baseline invariants)
- `.planning/STATE.md` — Current Phase 1 & Phase 2 status notes
- `.planning/research/research-synthesis.json` — Prior web-platform research (ECMAScript `Date`, TC39 `Temporal`, IANA zones, safe integer/date ranges)
- `.planning/phases/01-timestamp-converter-ui-audit-foundation-current/01-VERIFICATION.md` — Advisory findings carried forward from Phase 1 (`NG0955`, `timestamp.scss` budget, `parseScheduleTime`, unused `Intl.RelativeTimeFormat`)

### Implementation & Existing Tests
- `src/app/timestamp/timestamp.ts` — Core parsers, `formatRelativeTime`, `worldClockOptions`, `availableWorldClockOptions`, `isValidIANAZone`, `customZoneValid`, `parseScheduleTime`, `getScheduleSegmentsForZone`, `getTimelineEpochAtMinutes`, `formatBusinessOverlapLabel`
- `src/app/timestamp/timestamp.html` — Custom timezone input, live epoch display, world clock Cards/Compact/Timeline/Widget templates
- `src/app/timestamp/timestamp.scss` — Stylesheet currently at `40.19 kB` (+191 B over `40.00 kB` budget)
- `src/app/timestamp/timestamp.spec.ts` — Existing Angular TestBed suite (D3 + TS-07..TS-09)
- `src/app/tools-fixes.spec.ts` — Existing pure vitest suite (TS-01..TS-06)
- `memory/ts-11-implementation-plan.md` — Working notes for the uncommitted TS-11 changes

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `TimestampTool.getZonedWallTimeInstant()` — Existing iterative wall-time-to-instant resolver already handling DST transitions across `dayShift -2..+2`.
- `TimestampTool.timelineSegmentsCache` — Segment memoization cache cleared on work-schedule mutations.
- `TimestampTool.isValidIANAZone()` — Existing `Intl.DateTimeFormat` validator added in uncommitted TS-11 work.
- Pure exported helpers in `timestamp.ts` (`formatRelativeTime`, `parseTimestampInput`, `parseDateStringInput`, `parseFlexibleDateOrEpoch`, `computeDurationDiff`, `toSqlTimestampUtc`, `toDotNetTicks`) — testable via fast `npx vitest run`.

### Established Patterns
- Pure vitest tests live in `src/app/tools-fixes.spec.ts` (no Angular TestBed overhead).
- Angular component/TestBed tests live in `src/app/timestamp/timestamp.spec.ts` (run via `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts`).
- Browser-only APIs (`navigator`, `localStorage`, `DOCUMENT.defaultView`) must remain SSR-safe (`typeof window !== 'undefined'` / optional chaining).
- `angular.json` enforces a `40.00 kB` warning budget on component stylesheets (`src/app/timestamp/timestamp.scss`).

### Integration Points
- Uncommitted Phase 2 edits currently reside in `src/app/timestamp/timestamp.{ts,html,scss}`, `.planning/{REQUIREMENTS,ROADMAP,STATE}.md`, and `memory/ts-11-implementation-plan.md` — build on top of them rather than reverting.
- Phase 1 uncommitted gap-closure edits also live in the working tree (`timestamp.ts`, `timestamp.spec.ts`, `tool-guide.scss`, `send-to.ts`, `ecosystem.spec.ts`, `tools-fixes.spec.ts`, `01-*` artifacts).

</code_context>

<specifics>
## Specific Ideas

- No new npm dependencies (`package.json` and `package-lock.json` remain unchanged).
- Subtle DST badges should stay lightweight and consistent with existing world-clock metadata pills.

</specifics>

<deferred>
## Deferred Ideas

- **Full DST ambiguity picker** (letting users manually toggle 1st vs. 2nd occurrence during fall-back hours) — deferred to keep timeline UI simple.
- **Per-city custom working-hour schedules** — deferred in favor of polishing the shared global work schedule.
- **Bundled/lazy-loaded Temporal polyfill** (e.g., `temporal-polyfill` or `@js-temporal/polyfill`) — deferred to avoid adding dependency/bundle weight while native browser support matures.

</deferred>

---

*Phase: 2-Enhanced Timestamp Features*
*Context gathered: 2026-12-19*
