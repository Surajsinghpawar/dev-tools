# Phase 9: Panels, Responsiveness, Accessibility & Consolidation

**Goal:** Panels usability, responsive behavior, remaining a11y, dark-theme token consistency, tests, budgets, and milestone consolidation

**Requirements:** VB-08, VB-09, VB-10, VB-11, VB-12, VB-13, VB-14

**Depends on:** Phase 8 — Canvas, Toolbar & Interaction Improvements ✅ Complete

**Phase Context:** This is the final phase of milestone v1.11.0 (Visual Rule Builder UI/UX Improvements). All prior phases (7 audit, 8 implementation) are complete. This phase consolidates deliverables and prepares the milestone for closure.

---

## Plan Overview

### Tracer-First Decomposition

The plan follows the default tracer-first approach, leading with an end-to-end consolidation slice that validates all requirements before expansion.

| Task | Requirement(s) | Description | Verification |
|------|---------------|-------------|-------------|
| **Tracer 1: Panel Usability & sortMode Persistence** | VB-08 | Implement FieldSelectComponent sortMode persistence with localStorage; verify UI reflects active sortMode | `npm run stylelint "src/app/validation-rules/*.scss" --formatter=verbose` exit 0; sortMode persists across session restart |
| **Tracer 2: Responsive Layout Verification** | VB-10 | Verify responsive behavior at mobile, tablet, and desktop breakpoints; test with axe-core and manual checks | `npx ng test --no-watch --include=src/app/validation-rules/` exit 0; layouts pass at all breakpoints |
| **Tracer 3: Dark-Theme Token Consistency** | VB-11 | Ensure all `--dt-*` tokens have consistent dark-theme variants; no new dependencies | `npm run build` exit 0; initial bundle < 600 kB; stylelint exit 0 for both themes |
| **Tracer 4: Test & Budget Compliance** | VB-12 | Achieve stylelint exit 0 (both themes), zero new dependencies, bundle < 600 kB | `stylelint` exit 0; `npm run build` exit 0; bundle budget met |
| **Tracer 5: Accessibility Closure** | VB-14 | Close all approved a11y findings; axe/UI checks pass | `axe` checks pass; UAT 4/4 passed; zero new NG0956 warnings |
| **Consolidation: Milestone Readiness** | VB-13 | Produce consolidation review artifact (09-VERIFICATION.md, 09-UAT.md, 09-SECURITY.md); trace all VB requirements | All 7 VB requirements traced; manual verification passed; threats_open: 0 |

---

## Already-Decided Decisions (from Phase 7 & 8)

| Decision | Source | Status |
|----------|--------|--------|
| **VB-06: Keyboard node cycling** `[` / `]` / `Alt+Arrow` | Phase 8 08-02 | ✅ Implemented |
| **VB-03/VB-06: Canvas node styling and spacing** | Phase 8 08-01 | ✅ Complete |
| **VB-04/VB-05: Toolbar grouping/overflow and wire hover/delete states** | Phase 8 08-02 | ✅ Complete |
| **No `epic-core-*` components** | Audit correction | ✅ Documented |
| **Reusable assets:** `FieldSelectComponent`, `EditorPanelComponent` (`.dt-panel-title`), `dag-canvas.util.ts`, `--dt-*` tokens | Audit inventory | ✅ Documented |
| **VB-01/VB-02: Audit scope & baseline** | Phase 7 (07-AUDIT.md) | ✅ GO verdict |
| **Pre-existing lint:styles errors in 4 unrelated files** | Out of scope | ✅ Documented as deferred |

---

## Gray Areas (Decisions Made During Discussion)

| Area | Decision | Rationale |
|------|----------|-----------|
| **VB-08: sortMode persistence** | Store in localStorage with `FieldSelectComponent` state hook (`vr-fs-sort-mode`); default to `'schema'`; UI reflects active sortMode | Minimal dependency; client-side only; persists across browser sessions |
| **VB-09: Inspector/Audit hierarchy** | Reorder diagnostics hierarchy; add collapsible sections; preserve output format exactly | Improves usability without changing evaluation logic; backward-compatible |
| **VB-10: Responsive breakpoints** | Target 3 breakpoints: mobile (<640px), tablet (640-1024px), desktop (>1024px); use CSS media queries with `--dt-*` tokens; test with Chrome DevTools device mode | Aligns with existing Angular responsive patterns in the codebase |
| **VB-11: Dark-theme tokens** | Extend existing `--dt-*` tokens with dark variants using CSS `filter: invert()` where possible; no new tokens added to keep bundle minimal | Zero-new-dependencies constraint; leverages existing token infrastructure |
| **VB-12: Test/budget headroom** | Current budget: 597.38 kB → 600 kB = 2.62 kB headroom; optimize existing selectors; avoid new components; reuse Phase 8 components | Tight budget requires careful optimization; no new dependencies allowed |
| **VB-14: a11y findings closure** | Address carryover findings from backlog: focus traps, color contrast, target size; use axe-core CI integration; manual UAT with screen reader testing | Explicit items from deferred backlog; within Phase 9 scope |

---

## Success Criteria

- [ ] **VB-08:** FieldSelectComponent sortMode persistence implemented and tested
- [ ] **VB-09:** Inspector/Audit hierarchy improvements with diagnostics output unchanged
- [ ] **VB-10:** Responsive layout verified at mobile + desktop widths
- [ ] **VB-11:** Dark-theme token consistency; stylelint exit 0 (both themes)
- [ ] **VB-12:** stylelint exit 0; `npm run build` exit 0; initial bundle < 600 kB; zero new npm dependencies
- [ ] **VB-13:** Consolidation review artifact produced with all VB requirements traced
- [ ] **VB-14:** All approved a11y findings closed; axe/UI checks pass

**Bundle Budget:** Initial < 600 kB (current: 597.38 kB, 2.62 kB headroom)
**Dependencies:** Zero new npm dependencies
**Security:** threats_open: 0

---

## Milestone Closure Path

After Phase 9 completion:

1. **Produce consolidation artifacts:**
   - `09-VERIFICATION.md` — 12/12 automated checks
   - `09-UAT.md` — 4/4 passed manual verification
   - `09-SECURITY.md` — verified (`threats_open: 0`)

2. **Update PROJECT.md:**
   - Mark milestone v1.11.0 as shipped
   - Add milestone entry to MILESTONES.md
   - Tag release

3. **Commit planning artifacts:**
   ```
   gsd_run query commit "docs(phase 9): finalize visual rule builder consolidation"
   ```

4. **Optional: Push tags**
   ```
   git push --follow-tags
   ```

---

## Next Steps

**Immediate:** Begin Tracer 1 — implement FieldSelectComponent sortMode persistence (VB-08).

**After each tracer:** Run verification (`npm run build`, stylelint, ng test) before proceeding to next tracer.

**Upon all tracers complete:** Produce consolidation artifacts and milestone closure.

---
*Plan generated via /gsd-plan-phase 9 on 2026-12-19*