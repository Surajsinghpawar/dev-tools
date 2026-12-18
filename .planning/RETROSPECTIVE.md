# Retrospective

## Milestone: v1.9.5 — Timestamp Converter v1.9.5

**Shipped:** 2026-12-19
**Phases:** 3 | **Plans:** 5 | **Tasks:** 15

### What Was Built
- World clock UI audit with P1/P2 a11y fixes (`:is(:hover, :focus-within)` reveals, `afterNextRender` dialog focus trap, theme-aware native time inputs) and viewport-anchored `document.body` Send To dropdown with connected DOM measurement.
- Tool-guide `.feature-chip` overflow fix and full TS-01..TS-10 baseline test coverage (`tools-fixes.spec.ts` + `timestamp.spec.ts`).
- TS-11 custom IANA timezone deduplication (eliminating `NG0955`), TS-13 real `Intl.RelativeTimeFormat` i18n with SSR/invalid-locale fallbacks, non-throwing `parseScheduleTime()` (`-1` sentinel), and TS-15 zero-dependency `temporal-compat.ts` feature detection.
- TS-12 DST-aware timeline (`dst-timeline.util.ts`) fixing `Europe/London 2026-03-29 01:30` oscillation forward (`01:30Z`), conditional `.wc-badge-dst` pills across Cards/Compact/Timeline views, and TS-14 merged-interval overlap reporting elapsed `9h (DST day)` on 25h fall-back night shifts.
- `timestamp.scss` compacted from `40.19 kB` down to `38.38 kB` (`1.62 kB` headroom under `40.00 kB`, `0` style budget warnings, `0` stylelint errors).
- Phase 3 hygiene cleanup (`formatBusinessOverlapLabel` removed), `03-REVIEW.md`, consolidated `PROJECT.md`/`ROADMAP.md`/`STATE.md`, and `03-ARCHIVE-READINESS.md`.

### What Worked
- Independent `gsd-verifier` caught real runtime bugs that happy-path checks missed (synchronous `attachDialogFocusTrap` before `@if` render, pre-append `positionMenu` measurement, contradictory `flex-shrink: 0` on `.feature-chip`).
- Grounded `02-RESEARCH.md` caught the `Europe/London` skipped-hour oscillation and the `112.5%` night-shift fall-back overlap edge case before planning.
- Sequential Wave 1 → Wave 2 execution on shared files (`timestamp.ts`/`html`/`scss`) avoided merge conflicts and kept the style budget green.
- Pure Vitest (`tools-fixes.spec.ts`) paired with targeted Angular TestBed (`timestamp.spec.ts`, `ecosystem.spec.ts`) kept feedback loops fast.

### What Was Inefficient
- Phase 1's initial `PLAN.md` was named without the `01-01-` prefix, causing `roadmap.analyze` and `init.manager` to misreport `plan_count` vs `summary_count`.
- Phase 2 edits started in the working tree before Phase 1 verification closed, requiring extra care to isolate Phase 1 gap closure from Phase 2 changes and leaving Phase 1/2 verification digests stale after Phase 3 cleanup (`override_closeout`).

### Patterns Established
- Name all plans `NN-MM-PLAN.md` to match `NN-MM-SUMMARY.md` for accurate GSD tracking.
- Always schedule DOM focus traps via `afterNextRender(..., { injector })` when targets live inside `@if` blocks.
- Measure imperative body-anchored menus *after* `document.body.appendChild(el)` with temporary `visibility: 'hidden'`.
- Access `globalThis['Temporal']` via bracket notation when `noPropertyAccessFromIndexSignature: true`.
- Guard `parseScheduleTime()` with `-1` sentinel inside Angular `computed()` signals (never throw).

### Key Lessons
- Check `Europe/London` spring-forward oscillation explicitly when iterating wall-time-to-instant conversion.
- Run `stylelint` scoped to modified files when unrelated legacy files carry pre-existing errors.
- Keep `timestamp.scss` under `40.00 kB` by reusing existing `.wc-badge.wc-badge-sm` and `--dt-*` tokens.

### Cost Observations
- Model mix: adaptive (planner: `opus`, executor/verifier: `sonnet`, checker: `haiku`)
- Phases completed cleanly in 1 continuous consolidation & delivery cycle.

## Cross-Milestone Trends

| Milestone | Date | Phases | Plans | Tasks | Tests | Warnings | New Deps |
|-----------|------|--------|-------|-------|-------|----------|----------|
| v1.9.5 | 2026-12-19 | 3 | 5 | 15 | 43/43 pass | 0 build / 0 `NG0955` | 0 |
