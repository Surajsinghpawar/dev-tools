# Milestones

## v1.9.5 Timestamp Converter v1.9.5 (Shipped: 2026-12-19)

**Phases completed:** 3 phases, 5 plans, 15 tasks
**Closeout type:** `override_closeout` *(user-approved: Phase 1 `PLAN.md` / `01-01-SUMMARY.md` naming mismatch and Phase 1–2 `VERIFICATION.md` digests invalidated solely by subsequent Phase 2/3 edits to `src/app/timestamp/timestamp.ts`; all 43/43 tests, `stylelint`, and `npm run build` passed post-cleanup in Phase 3 with `0 NG0955` and `0` style budget warnings)*
**Known verification overrides:** 2 carried-forward stale-digest overrides (Phase 01, Phase 02); 0 open bugs, 0 open threats in Phases 01–02.

**Key accomplishments:**
- UI audit of world clock views with 4 a11y/visual fixes applied (focus-within reveals, `afterNextRender` dialog focus trap, theme-aware time inputs) and Send To dropdown rebuilt as a viewport-anchored `document.body` menu (with connected DOM measurement order)
- Closed all Phase 01 verification gaps (`01-02-PLAN.md`): fixed `scheduleDialogFocusTrap()` timing, `.feature-chip` overflow CSS, Send To measurement order, and TS-01..TS-10 baseline coverage (`tools-fixes.spec.ts` + `timestamp.spec.ts`), aligning zone counts to `33`
- Implemented **TS-11**, **TS-13**, and **TS-15** (`02-01-PLAN.md`): canonicalized custom IANA timezone deduplication (eliminating `NG0955`), real `Intl.RelativeTimeFormat` i18n with SSR/invalid-locale fallbacks, non-throwing `parseScheduleTime()` (`-1` sentinel), zero-dependency `temporal-compat.ts` feature detection, and compacted `timestamp.scss` from `40.19 kB` down to `38.38 kB`
- Implemented **TS-12** and **TS-14** (`02-02-PLAN.md`): `dst-timeline.util.ts` with 23h/25h detection, oscillation-safe 3-iteration `resolveZonedWallTimeInstant` (`Europe/London 2026-03-29 01:30` → `01:30Z`), conditional `.wc-badge-dst` pills across Cards/Compact/Timeline views, merged interval overlap math reporting elapsed `9h (DST day)` on 25h fall-back night shifts, and 2026 NY/London tests
- Consolidated project (`03-01-PLAN.md`): removed dead `formatBusinessOverlapLabel()`, authored `03-REVIEW.md` (`0` unsafe sinks, `0` new npm deps, 5 deferred backlog items), verified all 6 gates green, consolidated `PROJECT.md`/`ROADMAP.md`/`STATE.md`, and archived v1.9.5

**Deferred Backlog:**
- 29 pre-existing `npm run lint:styles` errors in 5 unrelated files
- Full DST ambiguity picker (1st vs. 2nd fall-back occurrence)
- Custom per-city working-hour schedules
- Bundled/lazy-loaded Temporal polyfill package
- Minor dead code in `src/app/shared/send-to.ts`

**Archives:**
- [v1.9.5-ROADMAP.md](milestones/v1.9.5-ROADMAP.md)
- [v1.9.5-REQUIREMENTS.md](milestones/v1.9.5-REQUIREMENTS.md)
- [v1.9.5-phases/](milestones/v1.9.5-phases/)

---
