# Phase 5: Targeted Validation Rule Designer Enhancements - Context

**Gathered:** 2026-12-19
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver user-approved UX/workflow enhancements and safe P3 polish for **Validation Rules Designer** (`src/app/validation-rules/`), covering `VR-05`, `VR-06`, and `VR-07`. Preserve 100% client-side execution, existing import/export fidelity (`validation-rules-export.util.ts` and `validation-rules-import.util.ts` untouched), zero new npm dependencies, `stylelint` 0 errors/warnings on `src/app/validation-rules/*.scss`, and the `600 kB` initial bundle warning budget (currently **`597.30 kB`**, **`2.70 kB` headroom**!).

</domain>

<decisions>
## Implementation Decisions

### Quick Rule Builder & Typed Value Pickers
- **D-01:** Add clickable plain-English example chips inside the Quick Rule drawer, auto-focus the plain-English input when the drawer opens (via `afterNextRender(..., { injector })` or `setTimeout` cleaned by `DestroyRef`), and display a live parsed preview of the rule (`If ... then ...`) before the user clicks "Build from Text".
- **D-02:** Render enum/boolean-aware value pickers (instead of plain text `<input>`) for Quick Rule extra conditions (`quickExtraConditions`) and compound table rows, matching the selected field's type and `enumValues`.

### Inspector Inline Validation
- **D-03:** Add inline validation feedback next to regex `pattern` and `priority` inputs in the Inspector:
  - Immediately warn inline when a regex pattern is syntactically invalid or flagged unsafe (ReDoS) by reusing the existing safe-regex helper (do NOT modify export/import utils).
  - When the user clears or enters an out-of-range `priority` value (outside `0–9999`), show inline validation feedback and keep displayed input state synchronized with rule state rather than silently leaving a stale value behind a blank box.

### Table & Canvas Navigation
- **D-04:** Make `.vr-table thead th` sticky (`position: sticky; top: 0;`) inside `.vr-table-wrap` and display live rule counts on all 4 status filter tabs (`All`, `True`, `Muted`, `Audit`).
- **D-05:** Show an undo toast (`Disconnected wire — Ctrl+Z to undo`) when disconnecting a wire (SVG `<path class="vr-wire">` click or `.vr-edge-del`), and add a compact keyboard-shortcuts legend inside the existing help `<details>`.

### Safe P3 Polish & Hygiene
- **D-06:** Include targeted P3 polish from `04-RESEARCH.md`:
  - Add `.vr-live-pill.muted` styling and bind `[class.muted]="!row.enabled"` so muted rows are visually distinct from `FALSE` rows (`P3-06`).
  - Remove dead unused `.vr-wrap-seg` CSS rule from `_vr-panels.scss:62` (`P3-01`).
  - Add `white-space: nowrap;` on `.vr-test-failure-rule small` (`P3-08`).
  - Replace raw `12px`/`13px`/`18px` font sizes, `font-size: 13px !important` (`_vr-panels.scss:301`), and `border-radius: 50%` (`_vr-panels.scss:294`) with `--dt-*` tokens (`P3-03`).
  - Clear remaining `setTimeout` handles (`saveStatusTimer`, `copyNote`, `suppressNextPortClick`) on `DestroyRef.onDestroy` (`P3-05`).
  - Fix the `NG0956` (`track by identity`, collection size 3) warning triggered during `validation-rules.spec.ts` field-import rendering (`P3-05`).

### Claude's Discretion
- Exact example chip wording in Quick Rule Builder (3–4 concise examples covering common patterns like required, hidden, disabled, comparison).
- Exact safe-regex helper reuse (inspect `validation-rules.util.ts` / `validation-rule-engine.service.ts` first so no logic is duplicated).
- Exact visual layout of the live parsed preview pill and the keyboard-shortcuts legend inside `<details>` while keeping `initial` bundle strictly `< 600 kB` (remember `_vr-panels.scss` is loaded in global `styles.scss`, whereas `validation-rules.scss` is lazy!).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

- `.planning/REQUIREMENTS.md` — `VR-05`–`VR-07` definitions and out-of-scope fences
- `.planning/ROADMAP.md` — Phase 5 goal & success criteria
- `.planning/STATE.md` — Phase 4 verified metrics (`597.30 kB` / `600 kB` initial bundle, `17/17` + `62/62` tests, `stylelint` 0 errors)
- `.planning/phases/04-validation-rules-ui-a11y-token-audit-current/04-RESEARCH.md` — Exact line references for `P3-01`..`P3-09` and Candidate Phase 5 UX Enhancements
- `.planning/phases/04-validation-rules-ui-a11y-token-audit-current/04-02-SUMMARY.md` — Completed Phase 4 keyboard/ARIA/focus conventions to preserve
- `src/app/validation-rules/validation-rules.ts` — Core component logic, Quick Rule builder, `removeEdge`, timers, priority update
- `src/app/validation-rules/validation-rules.html` — Quick Rule drawer, table view, Inspector, help `<details>`, SVG wires
- `src/app/validation-rules/validation-rules.scss` — Lazy component stylesheet (`16.10 kB` / `40 kB` budget)
- `src/app/validation-rules/_vr-panels.scss` — Globally loaded secondary stylesheet (`15.48 kB` — **counts toward `600 kB` initial bundle!**)
- `src/app/validation-rules/validation-rules.spec.ts` & `validation-rules-matrix.spec.ts` — Existing test suites

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `parsePlainEnglishRule` (or existing Quick Rule parser helper inside `validation-rules.ts` / `validation-rules.util.ts`) — power the live parsed preview without duplicating parsing logic.
- `flashCopyNote(...)` — already used for transient status toasts; reuse for wire-disconnect undo toast.
- `afterNextRender(..., { injector })` + `DestroyRef` — established repo pattern for async focus after `@if` renders.
- `validation-rules.scss` has **~23.9 kB headroom** (lazy chunk!), whereas `_vr-panels.scss` is part of the `initial` bundle (`2.70 kB` headroom under `600 kB`). Place new Phase 5 styles in `validation-rules.scss` whenever possible!

### Established Constraints
- Zero new npm dependencies (`package.json` / `package-lock.json` untouched).
- `validation-rules-export.util.ts` and `validation-rules-import.util.ts` untouched.
- Preserve all Phase 4 deliverables (7 stylelint fixes, `Ctrl+F` guard, canvas-scoped `Delete`/`Backspace` with `Element` guard, `alertdialog` focus trap, focusable `.vr-node` + rect-anchored `Shift+F10`, `FieldSelectComponent` ARIA 1.2 combobox/listbox, `FormArray` labels, `colspan="8"`, `tablist`/`tabpanel`/`radiogroup` ARIA).

</code_context>

<specifics>
## Specific Ideas

- Quick Rule example chips should be real clickable `<button type="button">` elements that populate `quickEnglishText` and immediately update the live preview (without silently committing a rule until the user clicks Build).
- Keep the keyboard-shortcuts legend accurate against the actual Phase 4 guarded bindings (`f`, `Esc`, `Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Delete`/`Backspace` inside canvas, `Ctrl/Cmd+A` inside canvas, Arrow keys inside canvas, `Shift+F10`, `Enter`/`Space` on node).

</specifics>

<deferred>
## Deferred Ideas

- **Persisting `FieldSelectComponent` `sortMode` per session** — deferred for simplicity.
- **Keyboard node cycling (`[`/`]` or `Alt+Arrow`)** — deferred.
- **Cross-file CSS selector consolidation** across `validation-rules.scss` / `_vr-panels.scss` / `src/styles.scss` (`P3-02`) — deferred (consider in a dedicated cleanup pass).
- **Template helper memoization & `×` → `<mat-icon>` cleanup** (`P3-07`) — deferred.
- **Out-of-scope `validation-rules-export.util.ts` / `validation-rules-import.util.ts` refactors** — excluded.

</deferred>

---

*Phase: 5-Targeted Validation Rule Designer Enhancements*
*Context gathered: 2026-12-19*
