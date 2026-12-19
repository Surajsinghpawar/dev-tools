# Roadmap: Dev Tools

## Milestones

- ✅ **v1.9.5 Timestamp Converter** — Phases 1–3 (shipped 2026-12-19) — [Archive](milestones/v1.9.5-ROADMAP.md)
- ✅ **v1.10.0 Validation Rules Designer** — Phases 4–6 (shipped 2026-12-19) — [Archive](milestones/v1.10.0-ROADMAP.md)

## Milestone: v1.11.0 Visual Rule Builder UI/UX Improvements

**Goal:** Improve the existing Visual Rule Builder (`src/app/validation-rules/`) usability, readability, visual consistency, and overall UX — canvas, toolbar, wires, panels, evaluation visualization, zoom/navigation, responsiveness, accessibility, and dark theme — with zero regressions and zero new dependencies.

### Phase 7: Visual Builder Audit & Design Baseline

**Goal:** Audit-then-approve baseline so implementation scope is validated before any edits (established v1.9.5/v1.10.0 workflow decision).
**Requirements:** VB-01, VB-02
**Success criteria:**
- [x] Prioritized audit findings (P1/P2/P3) covering all 10 scope areas presented and approved
- [x] Baseline metrics recorded (tests, stylelint, build budget, dependency drift)
- [x] Reusable-component inventory documented (incl. correction: no `epic-core-*`; use `FieldSelectComponent`, `EditorPanelComponent`, `dag-canvas.util.ts`, `--dt-*` tokens)

**Wave 1** *(single wave — audit phase, no code edits)*

- [x] 07-01: Prioritized UI/UX audit (10 scope areas) + baseline gate metrics with provenance + reusable-component inventory + Phase 8/9 scope proposal → `07-AUDIT.md` (VB-01, VB-02)

### Phase 8: Canvas, Toolbar & Interaction Improvements

**Goal:** Implement approved canvas/toolbar/wire/zoom/evaluation-visualization enhancements.
**Requirements:** VB-03, VB-04, VB-05, VB-06, VB-07
**Depends on:** Phase 7 (approved scope)
**Success criteria:**
- [x] Approved P1/P2 canvas node readability + spacing implemented
- [x] Toolbar grouping/organization implemented; all actions keyboard-reachable
- [x] Wire routing + hover/selected feedback improved; undo toast preserved
- [x] Zoom/fit-to-view ergonomics + keyboard node cycling (`[`/`]`/`Alt+Arrow`) shipped and tested
- [x] Evaluation visualization surfaced without altering evaluation output
- [x] Suites green (no `NG0956`); evaluation-logic diff reviewable

**Plans:**
- [x] 08-01: Canvas node styling, spacing, and keyboard node cycling (VB-03, VB-06) — uncommitted working tree
- [x] 08-02: Toolbar grouping/dividers and wire hover/focus/delete states (VB-04, VB-05) — uncommitted working tree

### Phase 9: Panels, Responsiveness, Accessibility & Consolidation

**Goal:** Panels usability, responsive behavior, remaining a11y, dark-theme token consistency, tests, budgets, and milestone consolidation.
**Requirements:** VB-08, VB-09, VB-10, VB-11, VB-12, VB-13, VB-14
**Depends on:** Phase 8
**Success criteria:**
- [x] Schema Fields panel + `sortMode` persistence shipped (VB-08)
- [x] Audit severity filter & error-first ordering shipped; diagnostics output unchanged (VB-09; Inspector `<details>` sectioning deferred)
- [x] Responsive touch targets extended (VB-10; manual viewport check pending in `09-UAT.md`)
- [x] Key a11y fixes shipped: canvas `role="group"`, badge contrast, focus-ring normalization (VB-11)
- [x] stylelint exit 0; 0 hardcoded colors; initial bundle `597.45 kB < 600 kB`; zero new dependencies (VB-12)
- [x] Consolidation artifacts produced (`09-VERIFICATION.md`, `09-UAT.md`, `09-SECURITY.md`) (VB-13)
- [ ] Manual live-browser UAT passed (VB-14 — checklist in `09-UAT.md`)

**Plans:**
- [x] `09-PLAN.md`: Automated scope implemented & verified (84/84 tests, stylelint 0, build 597.45 kB); pending manual UAT & git commit

## Shipped Milestones (collapsed)

<details>
<summary>✅ v1.9.5 Timestamp Converter (Phases 1–3) — SHIPPED 2026-12-19</summary>

- [x] Phase 1: Timestamp Converter UI Audit & Foundation — completed 2026-12-18 (UAT 5/5, Security verified)
- [x] Phase 2: Enhanced Timestamp Features — completed 2026-12-18 (UAT 3/3, Security verified)
- [x] Phase 3: Project Consolidation — completed 2026-12-18 (Verification passed)

</details>

<details>
<summary>✅ v1.10.0 Validation Rules Designer (Phases 4–6) — SHIPPED 2026-12-19</summary>

- [x] Phase 4: Validation Rules UI, A11y & Token Audit — completed 2026-12-19 (Verification 11/11, UAT 4/4)
- [x] Phase 5: Targeted Validation Rule Designer Enhancements — completed 2026-12-19 (Verification 12/12, UAT 4/4)
- [x] Phase 6: Validation Rules Consolidation — completed 2026-12-19 (zero blocking issues, manual verification PASSED)

</details>

## Backlog (carried forward; not committed to v1.11.0 unless promoted)

- Pre-existing `npm run lint:styles` errors in 4 unrelated files (`src/styles.scss`, `app.scss`, `color-contrast.scss`, `svg-optimizer.scss`)
- `P3-02` cross-file CSS selector consolidation; `P3-07` template memoization & `×` → `<mat-icon>` cleanup
- Dead code in `src/app/shared/send-to.ts`
- Timestamp-suite items (DST ambiguity picker, per-city schedules, optional Temporal polyfill)

**Promoted into v1.11.0:** `FieldSelectComponent` `sortMode` persistence → VB-08; keyboard node cycling → VB-06.

