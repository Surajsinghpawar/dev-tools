# Roadmap: Dev Tools

## Milestones

- ✅ **v1.9.5 Timestamp Converter** — Phases 1–3 (shipped 2026-12-19) — [Archive](milestones/v1.9.5-ROADMAP.md)
- 🚧 **v1.10.0 Validation Rules Designer** — Phases 4–6 (in progress)

## Phases

<details>
<summary>✅ v1.9.5 Timestamp Converter (Phases 1–3) — SHIPPED 2026-12-19</summary>

- [x] Phase 1: Timestamp Converter UI Audit & Foundation (2/2 plans: `PLAN.md`, `01-02-PLAN.md`) — completed 2026-12-18 (UAT 5/5, Security verified)
- [x] Phase 2: Enhanced Timestamp Features (2/2 plans: `02-01-PLAN.md`, `02-02-PLAN.md`) — completed 2026-12-18 (UAT 3/3, Security verified)
- [x] Phase 3: Project Consolidation (1/1 plan: `03-01-PLAN.md`) — completed 2026-12-18 (Verification passed)

</details>

---

### Phase 4: Validation Rules UI, A11y & Token Audit (Current)

**Goal:** Audit `src/app/validation-rules/` end to end, establish baseline test/build metrics, fix the 7 pre-existing `stylelint` errors in `validation-rules.scss`, and implement user-approved P1/P2 audit findings.

**Requirements Mapping:**
- VR-01: End-to-end UI/UX & a11y audit
- VR-02: Baseline test verification (`validation-rules.spec.ts`, `validation-rules-matrix.spec.ts`)
- VR-03: Fix 7 `stylelint` errors in `validation-rules.scss`
- VR-04: Fix approved P1/P2 audit findings

**Key Deliverables:**
- Prioritized UI/UX, keyboard, ARIA, responsive, and design-token audit report
- Baseline test, stylelint, and build metrics
- Approved P1/P2 + 7 `stylelint` fixes verified with zero regressions

**Success Criteria:**
- [ ] Baseline `validation-rules.spec.ts` and `validation-rules-matrix.spec.ts` results recorded
- [ ] UI/UX, a11y, and token audit completed and reviewed
- [ ] All 7 `stylelint` errors in `validation-rules.scss` resolved (`0` errors, `0` warnings)
- [ ] Approved P1/P2 findings implemented, verified, and tested

---

### Phase 5: Targeted Validation Rule Designer Enhancements

**Goal:** Implement user-approved targeted UX/usability enhancements surfaced by the Phase 4 audit while preserving existing import/export fidelity and client-side operation.

**Requirements Mapping:**
- VR-05: Prioritized workflow enhancements
- VR-06: Automated regression & edge-case tests
- VR-07: Zero-regression compatibility & budgets

**Success Criteria:**
- [ ] Approved Phase 5 enhancements implemented cleanly
- [ ] Targeted unit/component tests passing with zero regressions in existing specs
- [ ] Build exits `0` with zero new style budget warnings and zero new npm dependencies

---

### Phase 6: Validation Rules Consolidation

**Goal:** Run structured code review across all `v1.10.0` changes, consolidate docs, verify all gates, and prepare for milestone closeout.

**Requirements Mapping:**
- VR-08: Code review & hygiene
- VR-09: Docs & archive readiness

**Success Criteria:**
- [ ] Code review report created with zero blocking issues and deferred backlog logged
- [ ] `PROJECT.md`, `ROADMAP.md`, and `STATE.md` updated with validated `v1.10.0` outcomes
- [ ] Milestone ready for `/gsd-complete-milestone`
