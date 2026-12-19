# Requirements: Milestone v1.11.0 — Visual Rule Builder UI/UX Improvements

**Created:** 2026-12-19 via `/gsd-new-milestone` (manual execution — `gsd-tools` unavailable)
**Target component:** `src/app/validation-rules/` (Validation Rule Designer — the visual rule builder with node canvas, Schema Fields, Inspector, and Audit panels)
**Previous milestone:** v1.10.0 — Validation Rules Designer (shipped 2026-12-19, tag `v1.10.0`, archived in `milestones/`)

> **ID prefix decision:** `VR-` is retired after v1.10.0. This milestone uses the prefix **`VB-`** (Visual Builder).

## Audit Findings (codebase audit performed 2026-12-19, before requirements were frozen)

Scope items 1–10 from the milestone brief map to existing code as follows:

| # | Scope item | Current state (audited) |
|---|-----------|-------------------------|
| 1 | Canvas node readability/spacing | `.vr-node` blocks in `.vr-canvas-viewport`; v1.10.0 added focus rings + 24px delete targets; spacing/typography not yet polished |
| 2 | Toolbar organization | Canvas toolbar buttons exist near `validation-rules.html:615-623, 705, 958-965`; no grouping/overflow strategy |
| 3 | Connection routing & feedback | SVG `<path class="vr-wire">` + `.vr-edge-del` (`validation-rules.html:784-822`); wire-disconnect undo toast shipped in v1.10.0; routing/curvature/hover states not polished |
| 4 | Schema Fields panel | Panel at `validation-rules.html:282`; `FieldSelectComponent` (ARIA 1.2 combobox, v1.10.0); `sortMode` persistence deferred |
| 5 | Inspector & Audit hierarchy | Inspector (inline validation, v1.10.0); Audit findings exported/rendered from `diagnostics` (`validation-rules.ts:2405-2414`) |
| 6 | Rule evaluation visualization | Live Form Simulation + auto-effect wiring exist; chain highlighting exists; per-node evaluation feedback not surfaced |
| 7 | Zoom/navigation/interactions | Canvas viewport with pan/zoom; fullscreen `f` guard shipped; keyboard node cycling `[`/`]` deferred from v1.10.0 |
| 8 | Responsive behavior | Mobile drawer + touch targets exist globally (`CHANGELOG` mobile fixes); tool-specific canvas responsiveness unverified |
| 9 | Accessibility & keyboard | v1.10.0 delivered focus traps, scoped shortcuts, rect-anchored context menu; keyboard node cycling still open |
| 10 | Dark theme consistency | `--dt-*` design tokens enforced by stylelint since v1.10.0; `_vr-panels.scss` + `validation-rules.scss` are the token sources |

**Correction to the milestone brief:** no `epic-core-*` components exist anywhere in this workspace (0 matches across all files). The reusable components available are: `FieldSelectComponent` (`field-select.ts`), the shared `EditorPanelComponent` (`src/app/shared/editor-panel.ts`, `.dt-panel-title` convention), `dag-canvas.util.ts` (shared DAG wire/layout primitives — used by `node-pipeline`), and the global `--dt-*` design tokens. This milestone reuses **those**.

## Active Requirements

### Phase 7 — Visual Builder Audit & Design Baseline

| REQ-ID | Title | Description | Category | Acceptance |
|--------|-------|-------------|----------|------------|
| VB-01 | Visual Builder UI/UX audit | Audit `src/app/validation-rules/` canvas, toolbar, wire routing, Schema Fields, Inspector/Audit panels, zoom/navigation, responsiveness, and dark-theme consistency; prioritize findings (P1/P2/P3) and present for approval before editing (audit-then-approve, established v1.10.0 decision). | Audit | Prioritized findings document presented; user approves scope |
| VB-02 | Baseline gate verification | Record baseline results: both spec suites, stylelint on `validation-rules/*.scss`, production build with `< 600 kB` initial budget, `git diff --stat` on dependency manifests empty. | Testing | Baseline metrics recorded in audit artifacts |

### Phase 8 — Canvas, Toolbar & Interaction Improvements

| REQ-ID | Title | Description | Category | Acceptance |
|--------|-------|-------------|----------|------------|
| VB-03 | Node readability & spacing | Improve `.vr-node` typography, spacing, and visual hierarchy on the canvas per approved audit; token-based only. | Enhancement | Approved scope implemented; dark + light themes verified |
| VB-04 | Toolbar organization | Simplify/group the canvas & table toolbars (grouping, overflow, contextual labels) per approved audit. | Enhancement | Approved scope implemented; all actions still reachable by keyboard |
| VB-05 | Connection routing & feedback | Improve wire routing/curvature, hover/selected states, and delete affordance clarity for `.vr-wire` paths. | Enhancement | Approved scope implemented; undo toast preserved |
| VB-06 | Zoom, navigation & canvas interactions | Improve pan/zoom ergonomics, fit-to-view, and add keyboard node cycling (`[` / `]` / `Alt+Arrow` — promoted from v1.10.0 backlog). | Enhancement | Cycling + zoom improvements tested; no shortcut hijacks |
| VB-07 | Rule evaluation visualization | Surface per-node/per-rule evaluation feedback in the simulation/chain-highlighting views without altering evaluation logic. | Enhancement | Approved scope implemented; evaluation output byte-identical |

### Phase 9 — Panels, Responsiveness, Accessibility & Consolidation

| REQ-ID | Title | Description | Category | Acceptance |
|--------|-------|-------------|----------|------------|
| VB-08 | Schema Fields panel usability | Improve panel usability per approved audit; include `FieldSelectComponent` `sortMode` persistence (promoted from backlog). | Enhancement | Approved scope implemented; ARIA 1.2 semantics preserved |
| VB-09 | Inspector & Audit hierarchy | Improve Inspector/Audit panel information hierarchy and scannability per approved audit. | Enhancement | Approved scope implemented; diagnostics output unchanged |
| VB-10 | Responsive behavior | Ensure canvas, panels, and toolbar degrade correctly at narrow widths and touch input. | Enhancement | Layout verified at mobile + desktop widths |
| VB-11 | Accessibility & keyboard navigation | Close remaining a11y gaps from VB-01 audit (focus order, labels, contrast) on top of the v1.10.0 baseline. | Accessibility | Audit findings closed; axe/UI checks pass |
| VB-12 | Dark theme & token consistency | Ensure all new styling uses `--dt-*` tokens with zero stylelint errors/warnings in both themes. | Design Tokens | stylelint exit 0; no hardcoded colors |
| VB-13 | Automated regression & edge-case tests | Add/update unit + component tests covering every Phase 8/9 change. | Testing | Suites green; no `NG0956` |
| VB-14 | Zero-regression compatibility & budgets | Preserve all existing functionality, import/export fidelity, and evaluation semantics; keep 100% client-side, zero new npm dependencies, initial bundle `< 600 kB`; do not touch `validation-rules-engine.service.ts` evaluation logic. | Compatibility | Budgets met; engine service diff empty or logic-preserving only |

## Traceability (planned)

| REQ-ID | Phase | Status |
|--------|-------|--------|
| VB-01..VB-02 | Phase 7 | ⬜ Planned |
| VB-03..VB-07 | Phase 8 | ⬜ Planned |
| VB-08..VB-14 | Phase 9 | ⬜ Planned |

## Constraints (carried from milestone brief + project constants)

- Preserve all existing functionality; do not change rule evaluation logic.
- Reuse existing shared components (`FieldSelectComponent`, `EditorPanelComponent`, `dag-canvas.util.ts`, `--dt-*` tokens) — **not** `epic-core-*` (does not exist in this codebase).
- Follow the current Angular 22 standalone architecture; 100% client-side; zero unnecessary dependencies.
- Maintain backward compatibility (import/export round-trips must stay byte-stable).
- Add or update relevant tests for every change.