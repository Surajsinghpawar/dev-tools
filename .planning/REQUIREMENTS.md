# Requirements — Milestone v1.10.0 (Validation Rules Designer)

## Phase 4 — Audit, Design Tokens & A11y Baseline

| REQ-ID | Title | Description | Category | Status |
|--------|-------|-------------|----------|--------|
| VR-01 | End-to-end UI/UX & a11y audit | Audit `src/app/validation-rules/` (`validation-rules.{ts,html,scss}`, `_vr-panels.scss`, `field-select.ts`) covering keyboard navigation, focus management, ARIA semantics, responsive breakpoints, theme contrast, and rule-designer workflows; present prioritized findings before editing. | Audit | ✅ Complete (`04-RESEARCH.md`) |
| VR-02 | Baseline test verification | Run and record baseline results for `validation-rules.spec.ts` and `validation-rules-matrix.spec.ts` plus production build and style budget status for `validation-rules.scss`. | Testing | ✅ Complete (`04-01-SUMMARY.md`) |
| VR-03 | Fix `validation-rules.scss` stylelint errors | Resolve all 7 pre-existing `stylelint` errors in `src/app/validation-rules/validation-rules.scss` (minimum 12px font sizes using `var(--dt-font-xs)`+, replacing hardcoded hex/rgb/hsl colors with `--dt-*` tokens from `src/_tokens.scss`). | Design Tokens | ✅ Complete (`0` errors, `0` warnings) |
| VR-04 | Fix approved P1/P2 audit findings | Implement user-approved P1/P2 accessibility, keyboard, visual, and layout fixes identified during VR-01 with automated test coverage and zero regressions. | Fixes | ✅ Complete (`04-VERIFICATION.md` passed, `04-UAT.md` 4/4) |

## Phase 5 — Targeted Validation Rule Designer Enhancements

| REQ-ID | Title | Description | Category | Status |
|--------|-------|-------------|----------|--------|
| VR-05 | Prioritized workflow enhancements | Scope and implement user-approved UX/usability enhancements surfaced by the Phase 4 audit (e.g., rule builder clarity, `field-select` keyboard/filter polish, live test feedback, validation error guidance). | Enhancement | ✅ Complete (`05-01-SUMMARY.md`, `05-02-SUMMARY.md`) |
| VR-06 | Automated regression & edge-case tests | Add targeted unit/component tests covering every Phase 5 enhancement and any edge cases discovered during the audit. | Testing | ✅ Complete (`22/22` + `62/62`, `0 NG0956`) |
| VR-07 | Zero-regression compatibility & budgets | Preserve existing rule import/export fidelity (`validation-rules-import.util.ts`, `validation-rules-export.util.ts`), `validation-rules.scss` style budget compliance, zero new npm dependencies, and 100% client-side execution. | Compatibility | ✅ Complete (`597.38 kB` / `600 kB`, `0` new deps) |

## Phase 6 — Consolidation & Milestone Closeout

| REQ-ID | Title | Description | Category | Status |
|--------|-------|-------------|----------|--------|
| VR-08 | Code review & hygiene | Perform structured review of all `v1.10.0` changes (unsafe sinks, SSR guards, budgets, dead code, test health) and log deferred backlog items. | Quality | ⬜ Pending |
| VR-09 | Docs & archive readiness | Update `PROJECT.md`, `ROADMAP.md`, and `STATE.md` with validated outcomes, exact gate metrics, and archive readiness for `/gsd-complete-milestone`. | Documentation | ⬜ Pending |

## Out of Scope (`v1.10.0`)

- Adding a backend dependency or server-side rule execution — client-side operation remains mandatory.
- Full rewrite or splitting of the 126–198 KB import/export utility modules unless explicitly approved after Phase 4 audit.
- Fixing pre-existing `lint:styles` errors in unrelated files outside `src/app/validation-rules/` (`src/styles.scss`, `app.scss`, `color-contrast.scss`, `svg-optimizer.scss`).
- Adding new npm dependencies without explicit user approval.

## Traceability

| REQ-ID | Phase | Plan | Status |
|--------|-------|------|--------|
| VR-01 | Phase 4 | TBD | Pending |
| VR-02 | Phase 4 | TBD | Pending |
| VR-03 | Phase 4 | TBD | Pending |
| VR-04 | Phase 4 | TBD | Pending |
| VR-05 | Phase 5 | TBD | Pending |
| VR-06 | Phase 5 | TBD | Pending |
| VR-07 | Phase 5 | TBD | Pending |
| VR-08 | Phase 6 | TBD | Pending |
| VR-09 | Phase 6 | TBD | Pending |
