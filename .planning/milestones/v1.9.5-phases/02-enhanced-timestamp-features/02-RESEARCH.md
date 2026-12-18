# Phase 02: Enhanced Timestamp Features - Research

**Researched:** 2026-12-18
**Domain:** Angular 22 standalone component (`TimestampTool`), `Intl` / DST math, SCSS style budget, TC39 `Temporal` feature detection (zero new npm packages)
**Confidence:** HIGH (all claims grounded directly in repository source files and local Node `v26.14.0` verification)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Deduplicate custom timezone entries in `availableWorldClockOptions` so appending a valid `customTimeZone` (default `'Europe/Berlin'`) never duplicates an existing predefined entry in `worldClockOptions` (eliminates Angular `NG0955` duplicate track key warning).
- **D-02:** Compact `src/app/timestamp/timestamp.scss` back under the `40.00 kB` Angular style budget (currently `40.19 kB`, +191 B from the uncommitted `.custom-tz-input-group .error-message` rule) so `npm run build` exits with zero style budget warnings, including any new DST/Temporal badge styling.
- **D-03:** Update `formatRelativeTime()` (TS-13) to actually call `Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(value, unit)` using a configurable/browser locale (defaulting safely when `Intl.RelativeTimeFormat` receives invalid locale or in non-browser contexts) instead of instantiating an unused formatter and manually building English strings.
- **D-04:** Make `parseScheduleTime()` non-throwing and safe inside Angular `computed()` signals (`workScheduleValid`, `scheduleStartMinutes`, `scheduleEndMinutes`), returning a safe invalid sentinel/handling `H:MM` or `HH:MM` cleanly without crashing the template on bad input.
- **D-05:** Keep the existing 3-iteration `getZonedWallTimeInstant` schedule calculation, fix `getTimelineEpochAtMinutes()` edge-case handling on local DST transition days, and add subtle, compact DST indicator badges on world-clock rows/cards affected by DST transitions (upcoming/active DST shift, ambiguous fall-back hour, or skipped spring-forward hour).
- **D-06:** Cover spring-forward and fall-back transitions (including `America/New_York` and `Europe/London`) with dedicated automated unit tests verifying segment positioning and DST indicator detection.
- **D-07:** Keep the shared global work schedule model (do NOT add per-city custom schedule overrides). Polish the existing `businessOverlapLabel` / overlap presentation where helpful and add unit tests covering standard workdays, midnight-crossing schedules, non-standard workweeks, and DST-length days (23-hour spring-forward / 25-hour fall-back).
- **D-08:** Implement a zero-dependency feature-detection wrapper (no new npm polyfill package) that uses native `globalThis.Temporal` when available and falls back cleanly to `Intl.DateTimeFormat` / `Date` when absent, exposing native-vs-fallback detection status behind a clean helper/flag for the Timestamp Converter.

### Claude's Discretion
- Exact CSS compaction strategy in `src/app/timestamp/timestamp.scss` (selector merging, `:is()` compaction, or reusing existing badge classes like `.wc-badge`) as long as the build stays strictly under `40.00 kB`.
- Exact DST badge wording/icon/placement so it stays unobtrusive in Cards, Compact, and Timeline views without adding visual clutter.
- Exact module/helper placement for the TS-15 Temporal wrapper (inline in `src/app/timestamp/timestamp.ts` or small sibling helper such as `src/app/timestamp/temporal-compat.ts`).
- Whether to pass locale into `formatRelativeTime(targetMs, nowMs, locale?)` with `navigator.language` fallback when unspecified.

### Deferred Ideas (OUT OF SCOPE)
- **Full DST ambiguity picker** (letting users manually toggle 1st vs. 2nd occurrence during fall-back hours) — deferred to keep timeline UI simple.
- **Per-city custom working-hour schedules** — deferred in favor of polishing the shared global work schedule.
- **Bundled/lazy-loaded Temporal polyfill** (e.g., `temporal-polyfill` or `@js-temporal/polyfill`) — deferred to avoid adding dependency/bundle weight while native browser support matures.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| TS-11 | Custom timezone support (arbitrary IANA IDs) | D-01 deduplication in `availableWorldClockOptions` + D-02 SCSS budget cleanup for `.custom-tz-input-group .error-message` |
| TS-12 | DST-aware timeline | D-05/D-06 analysis of `getZonedWallTimeInstant`, `getTimelineEpochAtMinutes`, 2026 NY/London transition epochs, DST state helper, and badge placement |
| TS-13 | Relative time with i18n | D-03 `Intl.RelativeTimeFormat` sign/locale/SSR fallback + keeping `abs < 5` `'just now'` guard |
| TS-14 | Timeline segment working hours | D-07 analysis of `workSegments`, `overlapSegments`, `businessOverlap`, and 23h/25h DST-day duration discrepancy |
| TS-15 | Browser compatibility layer (TC39 Temporal) | D-08 zero-dependency `globalThis.Temporal` feature-detection wrapper + TS `~6.0.2` / `noPropertyAccessFromIndexSignature` compatibility |
</phase_requirements>

## Summary

Phase 02 closes the three remaining advisory items from Phase 01's uncommitted TS-11/TS-13 edits (`NG0955` duplicate `'Europe/Berlin'` track key, `timestamp.scss` at `40.19 kB` vs `40.00 kB` budget, unused `Intl.RelativeTimeFormat` and throwing `parseScheduleTime()`) and completes **TS-12**, **TS-14**, and **TS-15** with zero new npm packages. Every change stays inside `src/app/timestamp/` plus unit tests (`src/app/tools-fixes.spec.ts` and `src/app/timestamp/timestamp.spec.ts`).

Key technical discoveries from direct code inspection and Node `v26.14.0` probes:
1. **`timestamp.scss` has ~1,500–2,000+ B of safe, zero-visual-change duplication** (`wc-timeline-row-hover`/`-selected`, triplicated card/compact/timeline pill rules, duplicate `.wc-overlap-bar`/`.wc-overlap-bar-sm`, unused `.wc-overlap-label-sm`, and duplicate toggle rules). Reclaiming ~600–1,000 B brings the compiled stylesheet comfortably under `40.00 kB` with room for a subtle DST badge reusing `.wc-badge.wc-badge-sm`.
2. **DST solver subtlety:** `getZonedWallTimeInstant()` handles `America/New_York` 2026 transitions predictably, **but** on `Europe/London` spring-forward (`2026-03-29` skipped `01:30`), its 3-iteration loop oscillates between `00:30 GMT` and `01:30 UTC` and stops on `00:30 GMT` (-1h) — and on fall-back `01:30`, NY resolves to 1st occurrence (`01:30 EDT`) while London resolves to 2nd occurrence (`01:30 GMT`). Tests should assert the actual verified behavior rather than assuming uniform resolution.
3. **23h/25h DST-day overlap discrepancy:** `businessOverlap` divides real elapsed `overlapHours` (computed via `getLocalAxisHour`, which maps wall-clock `0..24` when local itself shifts) by nominal `scheduleDurationMinutes() / 60`. On a 25h fall-back night shift (9h elapsed vs 8h nominal), `overlapHours / scheduleDuration` exceeds `100%` (clamped to `100%`) while `formatBusinessOverlapLabel` prints nominal `8h`.
4. **Native `globalThis.Temporal` already exists in Node `v26.14.0`** (the local runtime), meaning TS-15 tests can verify *both* the native path (directly) and the fallback path (via stubbing/injecting `undefined`), while TypeScript `~6.0.2` has no `Temporal` lib types and enables `noPropertyAccessFromIndexSignature: true`.

**Primary recommendation:** Extract pure helpers for DST state detection (`detectZoneDstInfo`) and Temporal feature detection (`temporal-compat.ts` or exported helper in `timestamp.ts`) so both are testable in fast pure `vitest` (`src/app/tools-fixes.spec.ts`), keep existing `TimestampTool` public surface and TestBed specs green, and reclaim ≥600 B in `timestamp.scss` before adding lightweight DST/Temporal pill styles.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Custom IANA dedupe & validation (D-01) | Browser / Client (`TimestampTool` signals) | — | Pure client-side `Intl.DateTimeFormat` check; no backend |
| Stylesheet budget compaction (D-02) | Browser / Client (`timestamp.scss`) | Build (`@angular/build:application`) | Checked by `angular.json` `anyComponentStyle` budget |
| `formatRelativeTime` i18n (D-03) | Browser / Client (pure exported helper) | SSR (safe locale fallback) | Must not crash when `navigator` is absent or locale invalid |
| `parseScheduleTime` safety (D-04) | Browser / Client (`TimestampTool` computed) | — | Called inside reactive `computed()` signals; must never throw |
| DST-aware timeline & badges (D-05/D-06) | Browser / Client (pure helper + `TimestampTool` view) | — | Uses `Intl.DateTimeFormat` + existing `getZonedWallTimeInstant` |
| Working-hours overlap (D-07) | Browser / Client (pure math / `TimestampTool`) | — | Shared global schedule; no per-city overrides |
| `Temporal` compatibility wrapper (D-08) | Browser / Client (`globalThis.Temporal` → `Intl`/`Date`) | SSR (Node runtime may or may not expose `Temporal`) | Zero-dependency feature detection; safe across runtimes |

## Standard Stack

No external packages are installed or added (`package.json` and `package-lock.json` remain unchanged per D-08).

| Tool / Platform API | Version / Source | Purpose |
|---------------------|------------------|---------|
| Angular (`@angular/core`, `@angular/common`, `@angular/ssr`) | `^22.0.0` / `^22.0.2` `[VERIFIED: package.json:20-29]` | Standalone component, signals, `afterNextRender`, SSR |
| TypeScript | `~6.0.2` `[VERIFIED: package.json:52]` | Compilation (`target: "ES2022"`, `module: "preserve"`, `noPropertyAccessFromIndexSignature: true`) |
| Vitest | `^4.0.8` `[VERIFIED: package.json:53]` | Fast pure unit tests (`src/app/tools-fixes.spec.ts`) |
| `@angular/build:unit-test` | `^22.0.2` `[VERIFIED: angular.json:83]` | Component TestBed tests (`src/app/timestamp/timestamp.spec.ts`) |
| Stylelint | `^18.2.0` `[VERIFIED: package.json:50]` | SCSS lint (`npm run lint:styles`) |
| `Intl.RelativeTimeFormat` / `Intl.DateTimeFormat` | Web standard / Node `v26.14.0` | Locale-aware relative time and IANA timezone/offset calculation |
| `globalThis.Temporal` | Present (`typeof === 'object'`) in Node `v26.14.0` | Optional native fast path for TS-15 with `Intl`/`Date` fallback |

## Detailed Findings by Decision (D-01 – D-08)

### 1. D-01 — `NG0955` Duplicate Track Key Deduplication

**Exact source (`src/app/timestamp/timestamp.ts:247, 266, 284, 357-377`):**
- `[VERIFIED: src/app/timestamp/timestamp.ts:247]`: `readonly customTimeZone = signal('Europe/Berlin');`
- `[VERIFIED: src/app/timestamp/timestamp.ts:266]`: `{ zone: 'Europe/Berlin', city: 'Berlin', flag: '🇩🇪' },` (inside 33-entry `worldClockOptions`, lines `249-283`)
- `[VERIFIED: src/app/timestamp/timestamp.ts:284]`: `readonly worldClockZones = signal<string[]>(['local', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo']);`
- `[VERIFIED: src/app/timestamp/timestamp.ts:357-364]`:
  ```ts
  readonly availableWorldClockOptions = computed(() => {
    const predefined = this.worldClockOptions.filter(option => !this.worldClockZones().includes(option.zone));
    const custom = this.customTimeZone().trim();
    if (custom && this.isValidIANAZone(custom) && !this.worldClockZones().includes(custom)) {
      return [...predefined, { zone: custom, city: custom, flag: '' }];
    }
    return predefined;
  });
  ```
- `[VERIFIED: src/app/timestamp/timestamp.ts:365-377]`: `availableWorldClockOptionGroups` groups by prefix (`America/` → `'Americas'`, `Europe/` → `'Europe'`, `Africa/` → `'Africa'`, `Asia/` → `'Asia & Middle East'`, `Australia/` or `Pacific/` → `'Asia Pacific'`, else `'Other'`).
- `[VERIFIED: src/app/timestamp/timestamp.html:120-126]`:
  ```html
  @for (group of availableWorldClockOptionGroups(); track group.label) {
    <optgroup [label]="group.label">
      @for (option of group.options; track option.zone) {
        <option [value]="option.zone">{{ option.flag }} {{ option.city }}</option>
      }
    </optgroup>
  }
  ```

**Root cause:** `'Europe/Berlin'` is NOT in default `worldClockZones()`, so `predefined` already includes `{ zone: 'Europe/Berlin', city: 'Berlin', flag: '🇩🇪' }`, and `availableWorldClockOptions()` unconditionally appends `{ zone: 'Europe/Berlin', city: 'Europe/Berlin', flag: '' }` because it checks `!this.worldClockZones().includes(custom)` without checking whether `custom` already exists in `this.worldClockOptions`.

**Recommended fix:** Guard with `!this.worldClockOptions.some(option => option.zone.toLowerCase() === custom.toLowerCase())` (or canonicalize via `new Intl.DateTimeFormat('en-US', { timeZone: custom }).resolvedOptions().timeZone` before comparing against both `worldClockZones()` and `worldClockOptions` so case variants like `'europe/berlin'` also never duplicate).

---

### 2. D-02 — `timestamp.scss` Budget Compaction

**Current budget & sizes:**
- `[VERIFIED: angular.json:54-58]`:
  ```json
  {
    "type": "anyComponentStyle",
    "maximumWarning": "40kB",
    "maximumError": "44kB"
  }
  ```
- Raw source file: `49,378 B` (`49.38 kB`, 2,194 lines).
- `sass.compile('src/app/timestamp/timestamp.scss', { style: 'compressed' })`: `40,509 B` (`40.51 kB`).
- Angular `npm run build` output (`[VERIFIED: 01-VERIFICATION.md:106]`): **`40.19 kB`** (+191 B over `40.00 kB`). Angular's esbuild CSS pass trims ~320 B beyond raw Sass compression.
- Uncommitted block `[VERIFIED: src/app/timestamp/timestamp.scss:2189-2194]` (`.custom-tz-input-group .error-message`): `215 B` Sass-compressed.

**Measured safe compaction targets (zero visual change, Sass-compressed bytes measured directly):**

| Target | Lines in `timestamp.scss` | Current Size (compressed) | Safe Action | Est. Savings |
|--------|--------------------------|--------------------------|-------------|-------------|
| `.wc-timeline-row-hover` & `.wc-timeline-row-selected` | `1612-1658` | `1,278 B` | Merge shared positioning & `.wc-timeline-column-band` rules; override only `z-index`, `background`, `box-shadow` | **~450–500 B** |
| Card / Compact / Timeline `.tz-abbr` | `780-789`, `1046-1055`, `1465-1474` | `617 B` (`206+205+206`) | Merge into shared selector list (keep 1px padding difference if any) | **~300–350 B** |
| Card / Compact / Timeline `.day` | `951-959`, `1085-1093`, `1498-1507` | `584 B` (`188+187+209`) | Merge into shared selector list (`display: inline-block` harmless on flex item) | **~300 B** |
| Card / Compact / Timeline `.offset` | `928-936`, `1070-1078`, `1518-1525` | `577 B` (`198+197+182`) | Merge into shared selector list | **~280 B** |
| `.wc-view-toggle` & `.wc-time-format-toggle` | `199-276` | `1,360 B` | Merge identical container rules & button `:hover`/`.active` states | **~250–350 B** |
| Card / Compact / Timeline `.date` & `.relative` | `923-926`/`1065-1068`/`1493-1496` & `938-941`/`1080-1083`/`1527-1530` | `191 B` + `203 B` | Merge into `.world-clock-date, .wc-compact-date, .wc-timeline-date` and `.world-clock-relative, .wc-compact-relative, .wc-timeline-relative` | **~180–220 B** |
| `.wc-overlap-bar` & `.wc-overlap-bar-sm` | `371-385` | `225 B` | Merge identical declarations into `.wc-overlap-bar, .wc-overlap-bar-sm` | **~100 B** |
| Unused `.wc-overlap-label-sm` | `387-390` | `62 B` | Delete (0 occurrences in `src/**/*.html` or `*.ts`) | **62 B** |
| `@media (max-width: 820px)` `.wc-timeline-segment` + `.wc-timeline-overlay` | `1771-1777` | `110 B` | Merge into one selector list | **~35 B** |
| `.wc-compact-remove` redundancy | `397-419` | `416 B` | Only used with `.wc-btn-remove` (`timestamp.html:291`); drop duplicated `border-radius`, `background`, `color`, `cursor`, `opacity: 0`, `&:hover` | **~150–200 B** |
| Note on `.world-clock-timeline` empty block | `1736-1738` | `0 B` | Delete for cleanliness (does NOT save compiled bytes) | `0 B` |
| Note on `.wc-widget-clock` `@for $i from 1 through 12` | `500-502` | `441 B` | Keep unless dialog grid (`timestamp.html:458`) also gets `[style.animation-delay.ms]` | Optional |

**Total easily reclaimable:** **~1,500–2,000+ B** (well above the 400–600 B goal).
**DST badge reuse:** Reuse existing `.wc-badge.wc-badge-sm` (`timestamp.scss:282-351`) and existing `--dt-warning-*` / `--dt-accent-*` tokens; a single `.wc-badge-dst` modifier costs < 100 B. Target final compiled budget: **≤ 39.2 kB** (`npm run build` zero warnings).

---

### 3. D-03 — `formatRelativeTime()` i18n (TS-13)

**Exact current implementation (`src/app/timestamp/timestamp.ts:30-50`):**
```ts
export function formatRelativeTime(targetMs: number, nowMs = Date.now()): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 5) return 'just now';
  const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const units = [
    { value: 365 * 24 * 60 * 60, name: 'year' },
    { value: 30 * 24 * 60 * 60, name: 'month' },
    { value: 24 * 60 * 60, name: 'day' },
    { value: 60 * 60, name: 'hour' },
    { value: 60, name: 'minute' },
    { value: 1, name: 'second' },
  ];
  for (const { value, name } of units) {
    if (abs >= value) {
      const count = Math.floor(abs / value);
      return `${count} ${name}${count === 1 ? '' : 's'} ${diffSec < 0 ? 'ago' : 'from now'}`;
    }
  }
  return `${abs} second${abs === 1 ? '' : 's'} ${diffSec < 0 ? 'ago' : 'from now'}`;
}
```

**Note:** `src/app/shared/smart-hover.util.ts:107` has its own separate `formatRelativeTime` function — out of scope for Phase 02.

**Key edge cases & contracts (verified in Node `v26.14.0`):**
1. **Keep `if (abs < 5) return 'just now';`** — required by existing unit tests in `src/app/tools-fixes.spec.ts:106` (`expect(ts.relative).toBe('just now')`) and `:156`. Also note `Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(-0, 'second')` returns `'now'`, not `'just now'`.
2. **Sign convention:** Negative `value` = past, positive `value` = future. Pass `diffSec < 0 ? -count : count`:
   - `format(-2, 'hour')` → `'2 hours ago'` (en) / `'il y a 2 heures'` (fr)
   - `format(2, 'hour')` → `'in 2 hours'` (en)
   - `format(-1, 'day')` → `'yesterday'` (en) / `'gestern'` (de)
   - `format(1, 'day')` → `'tomorrow'` (en) / `'demain'` (fr)
   - `format(-30, 'second')` → `'30 seconds ago'` (en)
   - `format(30, 'second')` → `'in 30 seconds'` (en)
3. **Invalid locale throws `RangeError`:** `new Intl.RelativeTimeFormat('invalid_locale!!!', { numeric: 'auto' })` throws `RangeError: Invalid language tag: invalid_locale!!!`. Wrap construction in `try/catch` falling back to `'en'`.
4. **SSR / non-browser fallback:** Resolve optional parameter as:
   ```ts
   const resolvedLocale = locale?.trim() || (typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en');
   ```
5. **TypeScript typing:** Type unit entries as `{ value: number; name: Intl.RelativeTimeFormatUnit }[]` (valid literals: `'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'`).
6. **Backward-compatible signature:** `formatRelativeTime(targetMs: number, nowMs = Date.now(), locale?: string): string`. Callers at `timestamp.ts:75` (`parseTimestampInput`) and `timestamp.ts:94` (`parseDateStringInput`) continue working unchanged (or optionally accept `locale?: string` — verify no breakage to `tools-fixes.spec.ts:102-164`).
7. **Warning:** With `numeric: 'auto'`, `±1 day` formats as `'yesterday'`/`'tomorrow'` rather than `'1 day ago'`/`'in 1 day'`. Keep tests aligned with `numeric: 'auto'`.

---

### 4. D-04 — Non-Throwing `parseScheduleTime()`

**Every caller in `src/` (verified across entire `src/` directory):**
- `[VERIFIED: src/app/timestamp/timestamp.ts:608-614]` (definition):
  ```ts
  private parseScheduleTime(value: string): number {
    const match = value.match(/^(\d{2}):(\d{2})$/);
    if (!match) {
      throw new Error(`Invalid schedule time format: "${value}". Expected format "HH:MM"`);
    }
    return Number(match[1]) * 60 + Number(match[2]); // minutes
  }
  ```
- `[VERIFIED: src/app/timestamp/timestamp.ts:592]`: `private scheduleStartMinutes(): number { return this.parseScheduleTime(this.workdayStart()); }`
- `[VERIFIED: src/app/timestamp/timestamp.ts:593]`: `private scheduleEndMinutes(): number { return this.parseScheduleTime(this.workdayEnd()); }`
- `[VERIFIED: src/app/timestamp/timestamp.ts:595]`: `const duration = (this.scheduleEndMinutes() - this.scheduleStartMinutes() + 1440) % 1440;` (inside `scheduleDurationMinutes()`, called at `:403` and `:586`)
- `[VERIFIED: src/app/timestamp/timestamp.ts:311]`: `readonly workScheduleValid = computed(() => this.scheduleStartMinutes() !== this.scheduleEndMinutes() && this.workdays().length > 0);` (referenced in `timestamp.html:170`, `timestamp.ts:626`, `timestamp.ts:642`)
- `[VERIFIED: src/app/timestamp/timestamp.ts:630-631]`: `getScheduleSegmentsForZone`
- `[VERIFIED: src/app/timestamp/timestamp.ts:646-647]`: `isWithinWorkSchedule`

**Subtle validation bugs in current code:**
- Throws inside `computed()` (`workScheduleValid`), crashing template rendering if any caller/storage/input produces malformed text.
- Does not reject out-of-range times like `'25:99'` (only checks `\d{2}:\d{2}`).
- Rejects single-digit hour `'9:00'` (`H:MM`).

**Recommended fix:**
- Return `number` sentinel `-1` (invalid) instead of throwing:
  ```ts
  private parseScheduleTime(value: string): number {
    const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
    if (!match) return -1;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return -1;
    return hours * 60 + minutes;
  }
  ```
- Update `workScheduleValid` (`timestamp.ts:311`):
  ```ts
  readonly workScheduleValid = computed(() => {
    const start = this.scheduleStartMinutes();
    const end = this.scheduleEndMinutes();
    return start >= 0 && end >= 0 && start !== end && this.workdays().length > 0;
  });
  ```
- Update `scheduleDurationMinutes()` (`timestamp.ts:594-597`) to guard `if (start < 0 || end < 0) return 0;` before `(end - start + 1440) % 1440`.
- Also `formatScheduleTime` (`timestamp.ts:615-621`) won't crash on invalid input because it splits on `:`, though guarding `parseScheduleTime` upstream avoids NaN in computed consumers.

---

### 5. D-05 & D-06 — DST-Aware Timeline (TS-12)

**Exact current implementation locations:**
- `getDateTimePartsAt` (`src/app/timestamp/timestamp.ts:543-559`): caches `Intl.DateTimeFormat('en-CA', { ..., year/month/day/hour/minute/second, hourCycle: 'h23' })`, normalizes `hour % 24`.
- `getDatePartsAt` (`src/app/timestamp/timestamp.ts:561-564`): returns `{ year, month, day }` from `getDateTimePartsAt`.
- `getZonedWallTimeInstant` (`src/app/timestamp/timestamp.ts:566-574`):
  ```ts
  private getZonedWallTimeInstant(year: number, month: number, day: number, hour: number, zone: string, minute = 0): number {
    const wallTimeAsUtc = Date.UTC(year, month - 1, day, hour, minute);
    let instant = wallTimeAsUtc;
    // Re-evaluate after applying the offset in case the date is near a DST change.
    for (let attempt = 0; attempt < 3; attempt++) {
      instant = wallTimeAsUtc - this.getZoneOffsetMinutesEast(instant, zone) * 60_000;
    }
    return instant;
  }
  ```
- `getLocalAxisHour` (`src/app/timestamp/timestamp.ts:576-581`): computes local civil `dayDelta * 24 + hour + minute / 60 + second / 3600`.
- `getScheduleSegmentsForZone` (`src/app/timestamp/timestamp.ts:623-640`): loops `dayShift = -2..2` using `Date.UTC` civil arithmetic (immune to local DST date rollover), computes `startInstant`/`endInstant` via `getZonedWallTimeInstant`, clamps to `[0, 24]` on `getLocalAxisHour`.
- `getTimelineEpochAtMinutes` (`src/app/timestamp/timestamp.ts:711-714`):
  ```ts
  private getTimelineEpochAtMinutes(minutes: number): number {
    const today = new Date(this.nowMs());
    return new Date(today.getFullYear(), today.getMonth(), today.getDate(), Math.floor(minutes / 60), minutes % 60).getTime();
  }
  ```
- `worldClockCards` (`src/app/timestamp/timestamp.ts:383-436`): builds card view model for all 4 views + city popup.

**Existing pill/badge markup in `src/app/timestamp/timestamp.html`:**
- **Cards view** (`lines 217-234`): `<div class="world-clock-badges">` with `.world-clock-day.wc-badge-sm`, `.wc-badge.wc-badge-working.wc-badge-sm` / `.wc-badge-off`, `.wc-badge.wc-badge-overlap.wc-badge-sm`.
- **Compact view** (`lines 268-284`): `<div class="wc-compact-badges">` with working/off and overlap `.wc-badge.wc-badge-sm`.
- **Timeline view** (`lines 409-419`): `<div class="wc-timeline-status">` with working/off `.wc-badge.wc-badge-sm`; city header `.wc-timeline-city-wrap` (`lines 368-378`) already carries `.wc-badge.wc-badge-local.wc-badge-sm`.
- **City popup** (`lines 506-518`): `<div class="wc-city-dialog-status">` with working/off and overlap `.wc-badge.wc-badge-sm`.

**Verified 2026 DST transition timestamps (verified via Node `v26.14.0` `Intl.DateTimeFormat`):**

| Zone | Transition | Exact UTC Instant | Epoch Ms | Offset Shift | Day Length |
|------|-----------|-------------------|----------|--------------|------------|
| `America/New_York` | Spring forward | `2026-03-08T07:00:00.000Z` | `1772953200000` | `GMT-5 → GMT-4` | **23 h** (`05:00Z` → `04:00Z`) |
| `America/New_York` | Fall back | `2026-11-01T06:00:00.000Z` | `1793512800000` | `GMT-4 → GMT-5` | **25 h** (`04:00Z` → `05:00Z`) |
| `Europe/London` | Spring forward | `2026-03-29T01:00:00.000Z` | `1774746000000` | `GMT+0 → GMT+1` | **23 h** |
| `Europe/London` | Fall back | `2026-10-25T01:00:00.000Z` | `1792890000000` | `GMT+1 → GMT+0` | **25 h** |

**Verified `getZonedWallTimeInstant()` edge behavior (critical for D-06 tests!):**
- `America/New_York` spring-forward skipped `2026-03-08 02:30` → `2026-03-08T07:30:00.000Z` (`03:30 EDT`, +1h forward).
- `America/New_York` fall-back ambiguous `2026-11-01 01:30` → `2026-11-01T05:30:00.000Z` (`01:30 EDT`, 1st occurrence).
- `Europe/London` spring-forward skipped `2026-03-29 01:30` → `2026-03-29T00:30:00.000Z` (**`00:30 GMT`, -1h backward** — the 3-iteration loop oscillates with period 2 on `+` offset spring-forward gaps and lands on the odd iteration!).
- `Europe/London` fall-back ambiguous `2026-10-25 01:30` → `2026-10-25T01:30:00.000Z` (`01:30 GMT`, 2nd occurrence).
- *Per D-05, keep the existing 3-iteration `getZonedWallTimeInstant`; document this oscillation as a known quirk and verify segment positioning around actual work hours (`09:00–17:00`, `22:00–06:00`) which are unaffected by `01:00–03:00` gaps.*

**Recommended `getTimelineEpochAtMinutes(minutes)` fix:**
1. Clamp/guard non-finite or out-of-range `minutes` (`Math.max(0, Math.min(1439, Math.round(minutes)))`).
2. Compare requested wall-clock `{ hour, minute }` against the resulting `new Date(...)`'s actual `{ getHours(), getMinutes() }` (or `getDateTimePartsAt` for `'local'`): on a local spring-forward skipped hour, `new Date(y, m, d, 2, 30)` silently shifts to `03:30`; detect skipped/ambiguous hour cleanly by comparing `offset(candidate - 3600_000)` vs `offset(candidate + 3600_000)` and `getHours()/getMinutes()`.

**Cleanest pure DST indicator helper (testable in `tools-fixes.spec.ts`):**
```ts
export type DstStatusKind = 'none' | 'dst-active' | 'spring-forward' | 'fall-back';
export interface ZoneDstInfo {
  isDstActive: boolean;
  transitionToday: 'spring-forward' | 'fall-back' | null;
  dayLengthHours: number; // 23, 24, or 25
  ambiguousOrSkippedMinute?: 'skipped' | 'ambiguous' | null;
}
```
How to compute purely via `Intl.DateTimeFormat` offset checks (no extra deps):
1. Get civil date `{ year, month, day }` in `zone` at `epochMs`.
2. Compute `startOfDayMs = getZonedWallTimeInstant(y, m, d, 0, zone, 0)` and `endOfDayMs = getZonedWallTimeInstant(y, m, d + 1, 0, zone, 0)` (note: `00:00` is safe in NY/London; for zones with midnight DST transitions like `America/Sao_Paulo`/`America/Havana`, step by UTC hours or check `offset(startOfDayMs)` vs `offset(startOfDayMs + 24h)`).
3. Compare `startOffset = getOffset(startOfDayMs, zone)` vs `nextOffset = getOffset(startOfDayMs + 86_400_000, zone)` (plus sample `midOffset = getOffset(startOfDayMs + 12 * 3_600_000, zone)`):
   - `delta = endOffset - startOffset`: `delta > 0` → `'spring-forward'` (23h day), `delta < 0` → `'fall-back'` (25h day), else `null`.
4. Detect `isDstActive`: compare `offset(epochMs, zone)` against `Math.min(getOffset(Jan 1, zone), getOffset(Jul 1, zone))` — true when current offset is strictly greater than the year's minimum (works in both Northern and Southern hemispheres, e.g. `Australia/Sydney`!).
5. Optional instant-level ambiguity/skipped check for a selected timeline minute: compare `getOffset(inst - 3_600_000, zone)` vs `getOffset(inst + 3_600_000, zone)` and wall-clock round-trip mismatch (`actualHour !== reqHour || actualMin !== reqMin` → `'skipped'`; `roundTripOffsetDiff && (same wall time exists at inst - delta || inst + delta)` → `'ambiguous'`).
6. Badge UI: Show a compact `.wc-badge.wc-badge-sm.wc-badge-dst` **only** when `transitionToday !== null` (e.g. `DST +1h` / `DST -1h` with warning tint) or `isDstActive` tooltip/subtle `DST` chip (avoiding visual noise on every row every day — prioritizing transition-day badges keeps Cards, Compact, and Timeline clean, per D-05!).

---

### 6. D-07 — Working-Hours Overlap & DST-Length Days (TS-14)

**Exact current implementation locations:**
- `worldClockCards` (`src/app/timestamp/timestamp.ts:400-409, 427-431`):
  ```ts
  const timelineSegments = this.getTimelineSegments(now, zone);
  const overlapSegments = isLocal ? timelineSegments.workSegments : timelineSegments.overlapSegments;
  const overlapHours = overlapSegments.reduce((total, segment) => total + segment.end - segment.start, 0);
  const scheduleDuration = this.scheduleDurationMinutes() / 60;
  const businessOverlap = scheduleDuration === 0 ? 0 : Math.min(100, Math.round((overlapHours / scheduleDuration) * 100));
  const businessOverlapShortLabel = overlapHours === 0
    ? 'No overlap'
    : `${Number(overlapHours.toFixed(1))}h overlap`;
  const businessOverlapLabel = this.formatBusinessOverlapLabel(isLocal, overlapHours, businessOverlap);
  ```
- `getTimelineSegments` (`src/app/timestamp/timestamp.ts:516-541`): pairwise intersection of `workSegments` and `localSegments`; cache key (`:521`) includes `localOffset` and `targetOffset` so mid-day DST flips invalidate the cache.
- `formatBusinessOverlapLabel` (`src/app/timestamp/timestamp.ts:583-590`):
  - `isLocal` → `'Your local workday'`
  - `overlapHours === 0` → `'No shared work hours'`
  - `overlapPct >= 100` → `` `Full workday overlap · ${this.formatHours(workdayHours)}` ``
  - otherwise → `` `${hours}h shared workday overlap (${overlapPct}%)` ``
  *(Minor note: comment at `timestamp.ts:146` is stale — says `"5h overlap"`/`"56% workday overlap"`, and `businessOverlapShortLabel` uses `toFixed(1)` while `formatBusinessOverlapLabel` uses `toFixed(2)`.)*

**Verified subtle bugs on 23h/25h DST days and midnight-crossing schedules:**
1. **Wall-clock axis vs elapsed duration:** `getLocalAxisHour()` (`timestamp.ts:576-581`) measures wall-clock hours on the **local** day (`0..24`).
   - When **local** is `America/New_York` on a 23h spring-forward day (`2026-03-08`) with night shift `22:00–06:00`, axis segments `[0, 6]` + `[22, 24]` sum to **8.0h** even though actual elapsed work is **7.0h**.
   - On a 25h fall-back day (`2026-11-01`), axis segments sum to **8.0h** even though actual elapsed work is **9.0h**.
2. **Remote zone DST vs nominal `scheduleDuration`:** When **local** is `UTC` and target is `America/New_York` with night shift `22:00–06:00`:
   - `2026-03-08` (spring forward): NY shift is `03:00Z → 10:00Z` = **7.0h** real overlap (nominal `scheduleDuration` = `8h` → `88%`).
   - `2026-11-01` (fall back): NY shift is `02:00Z → 11:00Z` = **9.0h** real overlap vs nominal `scheduleDuration` = `8h` → raw ratio `112.5%`, clamped to `100%`, and `formatBusinessOverlapLabel` prints `"Full workday overlap · 8h"` (stale nominal `workdayHours` instead of `overlapHours` when `overlapHours > workdayHours`!).
3. **Midnight-crossing schedules:** `getScheduleSegmentsForZone` (`timestamp.ts:632`) uses `endMinute <= startMinute ? 86_400_000 : 0` with `Date.UTC` civil date math, and `isWithinWorkSchedule` (`timestamp.ts:648-651`) checks `priorDay` when `minuteOfDay < end`. Both work cleanly for standard and non-standard workweeks (e.g., Sun–Thu, Sat–Sun, 7-day).
4. **No segment merging:** `getTimelineSegments` (`timestamp.ts:528-536`) pushes raw intersections without merging adjacent/overlapping intervals. For extreme schedules (`>= 23h`) across a 25h fall-back day, merging overlapping intervals before summing `overlapHours` prevents double-counting.
5. **Local card `overlapSegments`:** At `timestamp.ts:431`, local card returns `overlapSegments: isLocal ? [] : overlapSegments` (by design so no hatched overlay draws on the local row), while `businessOverlap` uses `workSegments`.

**Recommended minimal polish (strictly within D-07):**
- Keep the shared global work schedule model.
- Extract or expose a pure overlap computation helper (e.g. `mergeSegments` + `computeOverlapSummary`) so `tools-fixes.spec.ts` can directly test standard workdays, midnight-crossing schedules, non-standard workweeks, and 23h/25h DST days without TestBed overhead.
- In `formatBusinessOverlapLabel`, when `overlapHours > workdayHours` (25h fall-back night shift), display actual elapsed/computed hours cleanly (or clarify `(9h on DST day)` / actual `this.formatHours(overlapHours)`) instead of mislabeling 9h as `8h`.

---

### 7. D-08 — Zero-Dependency TC39 `Temporal` Compatibility Wrapper (TS-15)

**Repository TypeScript configuration (`tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json`):**
- `[VERIFIED: tsconfig.json:6-15]`: `"noImplicitOverride": true`, `"noPropertyAccessFromIndexSignature": true`, `"noImplicitReturns": true`, `"noFallthroughCasesInSwitch": true`, `"skipLibCheck": true`, `"isolatedModules": true`, `"target": "ES2022"`, `"module": "preserve"`.
- No `"lib"` array is declared in any `tsconfig*.json` → TypeScript `~6.0.2` uses default ES2022 + DOM libs, which do **not** declare `globalThis.Temporal`.
- `tsconfig.app.json:7-9`: `"types": ["node"]`.
- `tsconfig.spec.json:7-9`: `"types": ["vitest/globals"]`.

**Live Node `v26.14.0` probe of native `globalThis.Temporal`:**
- `typeof globalThis.Temporal` is **`'object'`** (native support is already live in Node v26.14.0!).
- Verified methods & properties:
  - `Temporal.Now.instant().epochMilliseconds` → `number`
  - `Temporal.Now.timeZoneId()` → string (e.g. `'Asia/Calcutta'`)
  - `Temporal.Instant.fromEpochMilliseconds(1700000000000).toString()` → `'2023-11-14T22:13:20Z'`
  - `Temporal.Instant.fromEpochMilliseconds(1700000000000).toZonedDateTimeISO('America/New_York')`:
    - `.toString()` → `'2023-11-14T17:13:20-05:00[America/New_York]'`
    - `.offset` → `'-05:00'`
    - `.offsetNanoseconds` → `-18000000000000`
    - `.hoursInDay` → `23` on `2026-03-08`, `25` on `2026-11-01` (useful bonus property when native `Temporal` is active!)
    - `.year`, `.month`, `.day`, `.hour`, `.toPlainDate().toString()`

**Minimal zero-dependency wrapper design (recommended sibling file `src/app/timestamp/temporal-compat.ts`):**
```ts
export interface TemporalInstantLike {
  readonly epochMilliseconds: number;
  toString(): string;
  toZonedDateTimeISO(timeZone: string): TemporalZonedDateTimeLike;
}

export interface TemporalZonedDateTimeLike {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly offset: string;
  readonly offsetNanoseconds: number;
  readonly hoursInDay: number;
  toString(): string;
}

export interface TemporalNamespaceLike {
  readonly Now: {
    instant(): TemporalInstantLike;
    timeZoneId(): string;
  };
  readonly Instant: {
    fromEpochMilliseconds(epochMilliseconds: number): TemporalInstantLike;
  };
}
```
Access helper (TS `~6.0.2` & `noPropertyAccessFromIndexSignature`-safe, SSR-safe):
```ts
export function getNativeTemporal(scope: unknown = globalThis): TemporalNamespaceLike | null {
  if (!scope || typeof scope !== 'object') return null;
  const candidate = (scope as Record<string, unknown>)['Temporal'] as Partial<TemporalNamespaceLike> | undefined;
  if (
    !candidate ||
    typeof candidate.Now?.instant !== 'function' ||
    typeof candidate.Now?.timeZoneId !== 'function' ||
    typeof candidate.Instant?.fromEpochMilliseconds !== 'function'
  ) {
    return null;
  }
  return candidate as TemporalNamespaceLike;
}
```
Expose clean runtime status + helpers:
- `isTemporalNative(scope?)`: boolean (`getNativeTemporal(scope) !== null`)
- `temporalEngineLabel(scope?)`: `'Temporal'` | `'Intl/Date'` (or `readonly engine: 'native-temporal' | 'intl-fallback'`)
- `nowEpochMs(scope?)`: uses `temporal.Now.instant().epochMilliseconds`, falls back to `Date.now()`
- `getZoneDayLengthHours(epochMs, zone, scope?)`: uses `zdt.hoursInDay` when native `Temporal` is available, falls back cleanly to `Intl.DateTimeFormat` midnight-to-midnight diff (returning `23`/`24`/`25`).
- `getZoneOffsetMinutes(epochMs, zone, scope?)`: uses `zdt.offsetNanoseconds / 60_000_000_000` when native, falls back to `Intl.DateTimeFormat` `shortOffset` parser.
- Accepting optional `scope: unknown = globalThis` makes **both** native and fallback paths trivially unit-testable in `vitest` (pass `{}` to test fallback even in Node `v26.14.0` where `globalThis.Temporal` exists!).

**UI exposure (optional lightweight badge):** A tiny read-only indicator/tooltip in the World Clock / options bar (`Engine: Temporal` vs `Engine: Intl/Date`) using `.wc-badge.wc-badge-sm` only adds a few bytes if kept minimal, or expose via `readonly temporalSupport = detectTemporalSupport()` signal/property with `title` attribute.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Localized relative time strings | Manual `'ago'` / `'from now'` templates | `Intl.RelativeTimeFormat(locale, { numeric: 'auto' })` | Proper pluralization, word order, and grammar across locales |
| IANA timezone validation / DST offsets | Hardcoded offset tables or regexes | `Intl.DateTimeFormat` (+ `globalThis.Temporal` when present) | Political DST rules change yearly; runtime maintains tzdata |
| Temporal polyfill | Custom `Temporal` polyfill or npm package | Feature-detection wrapper (`getNativeTemporal` + `Intl`/`Date` fallback) | Locked by D-08 (zero new dependencies) |
| Custom DST badge CSS framework | New standalone badge stylesheet | Reuse existing `.wc-badge.wc-badge-sm` + `--dt-warning-*` / `--dt-accent-*` tokens | Keeps `timestamp.scss` strictly under `40.00 kB` budget |

## Common Pitfalls

### Pitfall 1: Breaking `just now` assertions in `tools-fixes.spec.ts`
`src/app/tools-fixes.spec.ts:106` and `:156` assert `expect(...relative).toBe('just now')`. `Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(-0, 'second')` outputs `'now'`. Keep `if (abs < 5) return 'just now';` before calling `Intl.RelativeTimeFormat`.

### Pitfall 2: Invalid BCP-47 locale crashes `Intl.RelativeTimeFormat`
Verified in Node `v26.14.0`: invalid tags throw `RangeError`. Always guard `new Intl.RelativeTimeFormat(...)` with `try/catch` falling back to `'en'`.

### Pitfall 3: `Europe/London` spring-forward oscillation in `getZonedWallTimeInstant`
`getZonedWallTimeInstant(2026, 3, 29, 1, 'Europe/London', 30)` oscillates between `00:30 GMT` and `01:30 UTC` and stops on `00:30 GMT` (-1h backward), whereas `America/New_York` resolves its skipped `02:30` forward to `03:30 EDT` (+1h). On fall-back `01:30`, NY yields 1st occurrence (`EDT`) and London yields 2nd (`GMT`). Assert exact verified behavior in D-06 tests.

### Pitfall 4: Testing `Temporal` fallback path in Node `v26.14.0`
Because Node `v26.14.0` ships native `globalThis.Temporal`, a naive test assuming `Temporal` is absent will only exercise the native branch. Pass an injectable `scope` (`{}` for fallback, fake object for mocked native, `globalThis` for real native).

### Pitfall 5: TypeScript `noPropertyAccessFromIndexSignature: true`
`globalThis.Temporal` fails typecheck under `tsconfig.json:7` (`noPropertyAccessFromIndexSignature: true`) without bracket access `(scope as Record<string, unknown>)['Temporal']` or a typed cast.

### Pitfall 6: `timestamp.scss` budget measured on compiled/minified output
Raw SCSS is `49.38 kB`, `sass --style=compressed` is `40.51 kB`, and Angular's `npm run build` reports `40.19 kB`. Always confirm final compliance with `npm run build` (zero warnings) AND `npm run lint:styles`.

### Pitfall 7: Preserving Phase 1 uncommitted changes
Working tree contains uncommitted Phase 1 gap-closure edits (`timestamp.ts`, `timestamp.spec.ts`, `tools-fixes.spec.ts`, `send-to.ts`, `ecosystem.spec.ts`, `tool-guide.scss`) plus uncommitted Phase 2 TS-11/TS-13 edits. Build on top of current HEAD + working tree — do not revert unrelated edits.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Browsers without `Temporal` return `undefined` for `globalThis.Temporal` | D-08 | None — `getNativeTemporal` checks required methods before returning |
| A2 | Stylelint rules allow selector list merging for `.wc-timeline-row-hover, .wc-timeline-row-selected` and pill classes | D-02 | Low — caught immediately by `npm run lint:styles` |

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Vitest, Angular CLI, `Intl` / `Temporal` probes | ✓ | `v26.14.0` | — |
| Vitest | Pure unit tests | ✓ | `^4.0.8` | — |
| Angular CLI / TestBed | Component tests & prod build | ✓ | `^22.0.2` | — |
| Stylelint | SCSS linting | ✓ | `^18.2.0` | — |
| Native `globalThis.Temporal` | TS-15 native path test | ✓ | Present in Node `v26.14.0` | Fallback path tested via `scope = {}` |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Pure unit tests | Vitest `^4.0.8` (`src/app/tools-fixes.spec.ts`) |
| Component tests | Angular TestBed via `@angular/build:unit-test` (`src/app/timestamp/timestamp.spec.ts`) |
| Quick pure run | `npx vitest run src/app/tools-fixes.spec.ts` |
| Component run | `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts` |
| Style lint | `npm run lint:styles` |
| Production build + budget | `npm run build` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TS-11 (D-01) | Custom `'Europe/Berlin'` not duplicated in `availableWorldClockOptions` / zero `NG0955` stderr; custom valid zone appears once; invalid zone rejected | component | `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts` | ✅ extend |
| D-02 | `timestamp.scss` compiled size `< 40.00 kB`, zero build warnings, stylelint clean | build / lint | `npm run lint:styles && npm run build` | ✅ existing |
| TS-13 (D-03) | `formatRelativeTime` calls `Intl.RelativeTimeFormat`, preserves `'just now'` for `abs < 5`, handles past/future sign, non-English locale (`fr`/`de`), invalid locale fallback, missing `navigator` | unit | `npx vitest run src/app/tools-fixes.spec.ts` | ✅ extend |
| D-04 | `parseScheduleTime` accepts `H:MM`/`HH:MM`, rejects `25:99`/`'bad'`/`''` without throwing inside `computed()` (`workScheduleValid() === false`) | component / unit | `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts` | ✅ extend |
| TS-12 (D-05/D-06) | 2026 NY (`2026-03-08`, `2026-11-01`) & London (`2026-03-29`, `2026-10-25`) spring-forward/fall-back segment positioning, day length (23h/25h), DST badge state, `getTimelineEpochAtMinutes` clamping/DST behavior | unit + component | `npx vitest run src/app/tools-fixes.spec.ts` + `ng test` | ✅ extend |
| TS-14 (D-07) | Standard workdays, midnight-crossing night shifts (`22:00–06:00`), non-standard workweeks (Sun–Thu / 7-day), 23h/25h DST-day overlap percentages & labels | unit | `npx vitest run src/app/tools-fixes.spec.ts` | ✅ extend |
| TS-15 (D-08) | Native `Temporal` path detection + offset/day-length parity vs forced fallback (`scope = {}`) using `Intl.DateTimeFormat`/`Date`, malformed `Temporal` global safe rejection | unit | `npx vitest run src/app/tools-fixes.spec.ts` | ✅ extend |

### Sampling Rate
- **Per task commit:** `npx vitest run src/app/tools-fixes.spec.ts` (for helper tasks) / `npx ng test --no-watch --include=src/app/timestamp/timestamp.spec.ts` (for component tasks)
- **Phase gate:** All 4 checks green (`vitest`, `ng test`, `npm run lint:styles`, `npm run build` with zero style budget warnings and zero `NG0955` warnings)

### Wave 0 Gaps
None — existing Vitest, Angular TestBed, and Stylelint infrastructure cover all requirements.

## Security Domain

Client-side only (`security_enforcement: true`, ASVS Level 1 in `.planning/config.json`). No auth, sessions, crypto, network calls, or storage schema changes.

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication / V3 Session / V4 Access Control / V6 Crypto | no | Pure client-side utility |
| V5 Input Validation | yes | `isValidIANAZone` via `Intl.DateTimeFormat`; `parseScheduleTime` strict regex + `0..23`/`0..59` bounds returning `-1`; `formatRelativeTime` `try/catch` locale fallback; `getNativeTemporal` runtime method validation; Angular template interpolation auto-escapes user strings (no `innerHTML`/`bypassSecurityTrust*`) |

## Sources

### Primary (HIGH confidence)
- `src/app/timestamp/timestamp.ts` (lines `1-1223`, read in full this session)
- `src/app/timestamp/timestamp.html` (lines `1-772`, read in full this session)
- `src/app/timestamp/timestamp.scss` (lines `1-2194`, read in full this session; compiled byte checks via `sass.compile` / `sass.compileString`)
- `src/app/timestamp/timestamp.spec.ts` (lines `1-205`, read in full this session)
- `src/app/tools-fixes.spec.ts` (lines `1-235`, read in full this session)
- `angular.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.ts`, `package.json` (read in full this session)
- `.planning/phases/02-enhanced-timestamp-features/02-CONTEXT.md`, `.planning/ROADMAP.md`, `.planning/REQUIREMENTS.md`, `.planning/phases/01-timestamp-converter-ui-audit-foundation-current/01-VERIFICATION.md` (read in full this session)
- Live Node `v26.14.0` verification of 2026 DST transitions, `Intl.RelativeTimeFormat`, `getZonedWallTimeInstant` oscillation, and `globalThis.Temporal` API shape.

## Metadata

**Confidence breakdown:**
- Standard stack & TS config: HIGH — read directly from `package.json` & `tsconfig*.json`
- SCSS compaction estimates: HIGH — measured per block with installed `sass` compiler
- DST/overlap edge cases: HIGH — reproduced directly in Node `v26.14.0`
- `Temporal` wrapper shape: HIGH — probed directly against native `globalThis.Temporal` in Node `v26.14.0`

**Research date:** 2026-12-18
**Valid until:** 2027-01-17 (30 days; verify browser `Temporal` rollout only if re-evaluating polyfill deferral)
