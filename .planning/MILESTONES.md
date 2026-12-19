# Milestones

## v1.10.0 Validation Rules Designer (Shipped: 2026-12-19)

**Phases completed:** 3 phases, 5 plans, 12 tasks
**Closeout type:** `verified_closeout` *(all 3 phases verified: Phase 4 `04-VERIFICATION.md` 11/11 + UAT 4/4, Phase 5 `05-VERIFICATION.md` 12/12 + UAT 4/4, both security-verified with `threats_open: 0`; Phase 6 `06-REVIEW.md` zero blocking issues. Note: Phase 6 gate metrics are cited from Phase 4/5 artifacts, not re-executed; the user's manual live-browser verification PASSED 2026-12-19.)*

**Key accomplishments:**
- End-to-end UI/UX + a11y + design-token audit with all user-approved P1/P2 fixes: 7 `stylelint` errors + 10 hex fallbacks resolved, `:focus-visible` parity, 24px delete targets, scoped CDK overlay `z-index`, modifier-guarded shortcuts, `afterNextRender` alertdialog focus traps, ARIA 1.2 `FieldSelectComponent`, and tablist/tabpanel/radiogroup semantics (`04-RESEARCH.md`, `04-01-SUMMARY.md`, `04-02-SUMMARY.md`)
- Quick Rule builder upgrades: schema-aware example chips with drawer auto-focus and live parsed preview, enum/boolean typed pickers for extra conditions and compound rows, and inline regex/ReDoS + priority bounds validation that never executes user-typed regex (`05-01-SUMMARY.md`)
- Table/canvas polish: sticky headers with live filter counts, wire-disconnect undo toast, keyboard-shortcuts legend, muted pills, tokenized `_vr-panels.scss`, and `DestroyRef` timer cleanup (`05-02-SUMMARY.md`)
- Test health: 22/22 + 62/62 passing with **zero `NG0956` warnings** suite-wide; 11 new TestBed tests added across Phases 4–5
- Quality gates: build exit 0 with 0 warnings, initial bundle `597.38 kB` / `600 kB` budget, zero new npm dependencies, import/export utils untouched (`06-REVIEW.md`)
- Consolidation: structured review with 7-group deferred backlog, `PROJECT.md`/`ROADMAP.md`/`STATE.md` consolidation, and archive readiness index (`06-01-SUMMARY.md`, `06-ARCHIVE-READINESS.md`)

**Deferred Backlog:**
- Pre-existing `lint:styles` errors in 4 unrelated files
- `FieldSelectComponent` `sortMode` session persistence; keyboard node cycling; `P3-02`/`P3-07` polish; `send-to.ts` dead code
- Carried from v1.9.5: DST ambiguity picker, per-city schedules, optional Temporal polyfill

**Archives:**
- [v1.10.0-ROADMAP.md](milestones/v1.10.0-ROADMAP.md)
- [v1.10.0-REQUIREMENTS.md](milestones/v1.10.0-REQUIREMENTS.md)
- [v1.10.0-phases/](milestones/v1.10.0-phases/)

---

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
