# Roadmap: Dev Tools

## Milestones

- ✅ **v1.9.5 Timestamp Converter** — Phases 1–3 (shipped 2026-12-19) — [Archive](milestones/v1.9.5-ROADMAP.md)
- ✅ **v1.10.0 Validation Rules Designer** — Phases 4–6 (shipped 2026-12-19) — [Archive](milestones/v1.10.0-ROADMAP.md)

## Phases

<details>
<summary>✅ v1.9.5 Timestamp Converter (Phases 1–3) — SHIPPED 2026-12-19</summary>

- [x] Phase 1: Timestamp Converter UI Audit & Foundation (2/2 plans: `PLAN.md`, `01-02-PLAN.md`) — completed 2026-12-18 (UAT 5/5, Security verified)
- [x] Phase 2: Enhanced Timestamp Features (2/2 plans: `02-01-PLAN.md`, `02-02-PLAN.md`) — completed 2026-12-18 (UAT 3/3, Security verified)
- [x] Phase 3: Project Consolidation (1/1 plan: `03-01-PLAN.md`) — completed 2026-12-18 (Verification passed)

</details>

<details>
<summary>✅ v1.10.0 Validation Rules Designer (Phases 4–6) — SHIPPED 2026-12-19</summary>

- [x] Phase 4: Validation Rules UI, A11y & Token Audit (2/2 plans: `04-01-PLAN.md`, `04-02-PLAN.md`) — completed 2026-12-19 (Verification 11/11, UAT 4/4, Security verified)
- [x] Phase 5: Targeted Validation Rule Designer Enhancements (2/2 plans: `05-01-PLAN.md`, `05-02-PLAN.md`) — completed 2026-12-19 (Verification 12/12, UAT 4/4, Security verified)
- [x] Phase 6: Validation Rules Consolidation (1/1 plan: `06-01-PLAN.md`) — completed 2026-12-19 (`06-REVIEW.md` zero blocking issues, manual verification PASSED)

</details>

## Backlog

No committed backlog items yet. Candidate pool (v1.10.0 deferred backlog, full detail in `milestones/v1.10.0-ROADMAP.md` and `06-REVIEW.md`):

- Pre-existing `npm run lint:styles` errors in 4 unrelated files (`src/styles.scss`, `app.scss`, `color-contrast.scss`, `svg-optimizer.scss`)
- `FieldSelectComponent` `sortMode` session persistence; keyboard node cycling (`[` / `]` / `Alt+Arrow`)
- `P3-02` cross-file CSS selector consolidation; `P3-07` template memoization & `×` → `<mat-icon>` cleanup
- Dead code in `src/app/shared/send-to.ts`
- Carried from v1.9.5: full DST ambiguity picker, per-city working-hour schedules, optional Temporal polyfill
