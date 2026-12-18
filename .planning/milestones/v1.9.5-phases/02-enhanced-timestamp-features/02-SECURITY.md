---
phase: "02"
slug: "enhanced-timestamp-features"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
block_on: high
created: "2026-12-18"
---

# Phase 02 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| User input → `TimestampTool` signals | Untrusted custom IANA timezone strings, malformed work-schedule times, and arbitrary BCP-47 locale tags enter client-side formatters and Angular templates | Raw text strings (IANA zone IDs, `HH:MM` schedule inputs, locale tags) |
| Host runtime → `temporal-compat.ts` | `globalThis['Temporal']` may be absent, partial, or non-conforming across browsers and SSR Node runtimes | Runtime global API surface |
| DST/overlap calculators → `timestamp.html` | Computed labels, badges, and tooltips flow into Angular template interpolation and attribute bindings | Formatted strings, numeric percentages/hours |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-02-01 | Denial of Service | `parseScheduleTime` inside `computed()` (`src/app/timestamp/timestamp.ts`) | medium | mitigate | Strict `/^(\d{1,2}):(\d{2})$/` regex with `0..23`/`0..59` bounds returning `-1` instead of throwing; `workScheduleValid`, `scheduleDurationMinutes`, `getScheduleSegmentsForZone`, and `isWithinWorkSchedule` guard negative sentinels. Verified by `timestamp.spec.ts` (13/13 pass). | closed |
| T-02-02 | Denial of Service | `formatRelativeTime` locale resolution (`src/app/timestamp/timestamp.ts`) | low | mitigate | Wraps `new Intl.RelativeTimeFormat(resolvedLocale, { numeric: 'auto' })` in `try/catch` falling back to `'en'` on invalid BCP-47 tags; guards `typeof navigator !== 'undefined'` for SSR. Verified by `tools-fixes.spec.ts` (22/22 pass). | closed |
| T-02-03 | Tampering / Spoofing | `getNativeTemporal` (`src/app/timestamp/temporal-compat.ts`) | low | mitigate | Validates `scope` is non-null object, reads `['Temporal']` via bracket notation, verifies required method signatures (`Now.instant`, `Now.timeZoneId`, `Instant.fromEpochMilliseconds`), and wraps native calls in `try/catch` with `Intl`/`Date` fallback. Verified by `tools-fixes.spec.ts` (22/22 pass). | closed |
| T-02-04 | Injection (XSS) | `timestamp.html` custom timezone & engine badge rendering | low | mitigate | Auto-escaped Angular template interpolation (`{{ ... }}`) and `[title]` bindings only; zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(`, `new Function`, or `bypassSecurityTrust*` matches across all Phase 2 files. | closed |
| T-02-05 | Denial of Service | `getTimelineEpochAtMinutes` & `resolveZonedWallTimeInstant` (`src/app/timestamp/dst-timeline.util.ts`, `src/app/timestamp/timestamp.ts`) | medium | mitigate | Guards non-finite `minutes` (default `0`), clamps/rounds to `0..1439`, keeps bounded 3-iteration loop in `resolveZonedWallTimeInstant`, and breaks period-2 oscillation deterministically (`Math.max(instant, next)`). Verified by `tools-fixes.spec.ts` and `timestamp.spec.ts`. | closed |
| T-02-06 | Integrity / Correctness | `detectZoneDstInfo` & `computeBusinessOverlapSummary` (`src/app/timestamp/dst-timeline.util.ts`) | low | mitigate | Reuses safe `temporal-compat.ts` fallbacks for `Intl` zone lookups, merges overlapping/adjacent intervals before summing hours, and clamps `overlapPct` to `0..100`. Verified by `tools-fixes.spec.ts` and `timestamp.spec.ts`. | closed |
| T-02-07 | Injection (XSS) | DST badge & tooltip bindings (`src/app/timestamp/timestamp.html`) | low | mitigate | Uses only Angular auto-escaped interpolation and `[title]`/`[attr.aria-label]` bindings on static/formatted strings; zero unsafe HTML/DOM sinks. | closed |
| T-02-SC | Tampering | npm/pip/cargo installs | high | mitigate | Zero new packages installed — `git diff --stat package.json package-lock.json` is empty (per D-08). | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

No accepted risks — all 8 Phase 02 threats have verified `mitigate` controls.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-18 | 8 | 8 | 0 | `/gsd-secure-phase 02` (ASVS L1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-18
