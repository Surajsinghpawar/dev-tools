# Phase 7 — Visual Builder UI/UX Audit & Design Baseline

**Phase:** 07-visual-builder-audit-design-baseline · **Plan:** 07-01 · **Executed:** 2026-12-19
**Requirements:** VB-01 (audit + approval packet), VB-02 (baseline gate verification)
**Target:** `src/app/validation-rules/` (Visual Rule Builder). **Source edits in this phase: ZERO** (verified — `git diff --name-only -- src/` empty).
**Method:** static source inspection of `validation-rules.html` (2,354 lines), `validation-rules.ts` (3,530 lines), `validation-rules.scss` (333 lines), `_vr-panels.scss` (342 lines), `field-select.ts` (369 lines); gate metrics re-run live where the environment allowed.

**Severity scale:** P1 = usability blocker or a11y violation · P2 = friction/inconsistency worth shipping this milestone · P3 = polish / backlog candidate.

---

## Findings Register

### 1. Canvas node readability & spacing

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-01 | P2 | Fixed node width (`nodeWidth` px) with no responsive widening; long titles truncate to ellipsis with no wrap/expand affordance | `validation-rules.html:851` (`[style.width.px]="nodeWidth"`), `validation-rules.html:868` (title span), `validation-rules.scss` `.vr-node-title` (`overflow:hidden; text-overflow:ellipsis; white-space:nowrap`) | VB-03 | Token-based min-width + `clamp()` width, allow 2-line title clamp with `title` tooltip already present |
| F-07-02 | P2 | Node head padding is tight (7px 8px, gap 5px) and sub-row padding asymmetric (6px 8px 2px 9px) — inconsistent rhythm across node rows | `validation-rules.scss` `.vr-node-head` and `.vr-node-sub-row` blocks | VB-03 | Unify node internal spacing on a single `--dt-space-*` rhythm |
| F-07-03 | P2 | Inline editor controls inside condition nodes are 24px min-height with 2px 5px padding — below the 26px chip standard and cramped for pointer/touch | `validation-rules.scss` `.vr-node-inline-ctrl` (`min-height: 24px; padding: 2px 5px`) | VB-03, VB-10 | Raise to the shared `--dt-ctrl-h-sm` token; only 760px+ touch override currently rescues these |
| F-07-04 | P3 | State differentiation relies on 3px top borders (`state-true/false/error`) + badge — subtle at default zoom; no icon/shape redundancy for color-blind users | `validation-rules.scss` `.vr-node.state-*` rules; badge text at `validation-rules.html:872` | VB-03, VB-11 | Add small state icon inside badge (✓/✕/⚠) — token colors kept |

### 2. Toolbar organization

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-05 | P2 | Canvas palette is a flat wrap of ~13 controls (Quick Rule, Insert Pattern, 7 add-chips, Focus Chain, search, jump-select, tip) with no grouping/dividers — scan cost is high | `validation-rules.html:697-780` (`vr-canvas-palette`), styling `validation-rules.scss` `.vr-canvas-palette` (`flex-wrap: wrap; gap: 6px`) | VB-04 | Group into Add / Pattern / View clusters with `--dt-border` dividers and sticky-first-row |
| F-07-06 | P2 | No overflow strategy: at narrow widths the palette wraps to 3+ rows consuming vertical canvas space; table toolbar (1047) has the same flat-wrap issue | `validation-rules.html:697`, `validation-rules.html:1047` (`vr-table-toolbar`) | VB-04, VB-10 | Collapse secondary chips into a "⋯ More" popover below a breakpoint |
| F-07-07 | P3 | Add-chip color coding (cond/grp/eff/tgt hover tints) is hover-only feedback; static state looks identical, weakening the condition→group→effect→target mental model | `validation-rules.scss` `.vr-add-chip` variants (only `:hover/:focus-visible` differ) | VB-04 | Persistent 2px left-accent per chip class using existing kind colors |
| F-07-08 | P3 | Shell header action row (Undo/Redo/Auto Layout/SQL DB Query/Angular Service) has no separators between history vs codegen concerns | `validation-rules.html:1-45` (`shellHeaderActions`) | VB-04 | Add divider group between history actions and generator actions |

### 3. Connection routing & visual feedback

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-09 | P2 | Wire hover state is styled as *destructive* (turns error-red on plain hover) — misleading since hover alone does nothing; delete is a separate click | `validation-rules.scss` `.vr-wire:hover { stroke: var(--dt-error); stroke-width: 3.5px; }` | VB-05 | Hover → accent-neutral highlight; reserve error styling for error wires only |
| F-07-10 | P2 | Delete affordance is always-visible 24px `×` button at every wire midpoint — visual noise on dense graphs; no hover-reveal pattern | `validation-rules.html:829-840` (`vr-edge-del` per wire), `validation-rules.scss` `.vr-edge-del` (`opacity: 0.8` always) | VB-05 | Reveal on wire hover/selection; keep 24px touch target on touch devices |
| F-07-11 | P3 | Wire routing curvature comes from shared `buildDagWireGeometry` — no per-graph routing polish (parallel-wire overlap when many wires share a midpoint region) | `src/app/shared/dag-canvas.util.ts:80`, consumed at `validation-rules.ts:36` | VB-05 | Add midpoint offset for co-linear wires (geometry util change; evaluation logic untouched) |
| F-07-12 | P3 | `vr-wire` has no animated flow indication for active chains beyond static 3.5px accent — feedback for "which wire fired" is thin | `validation-rules.scss` `.vr-wire.chain-hit` (static) | VB-05, VB-07 | Subtle dash-offset animation honoring `prefers-reduced-motion` |

### 4. Schema Fields panel usability

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-13 | P2 | `FieldSelectComponent.sortMode` is a per-instance signal initialized to `'schema'` — **not persisted**; every dropdown instance resets on open, confirmed: no localStorage/persistence code in the file | `field-select.ts:206` (`readonly sortMode = signal<FieldSelectSortMode>('schema')`), 0 matches for `localStorage` in `field-select.ts` | VB-08 | Persist chosen mode to a session/localStorage key with a safe try/catch fallback |
| F-07-14 | P2 | Panel width is fixed via grid var `--vr-l: 236px` (212px below 1420px) — field lists with long labels get heavy truncation; no user resize | `validation-rules.scss` `.vr-workspace` (`--vr-l: 236px` + media queries) | VB-08, VB-10 | Allow drag-resize of the fields column (persisted like panel collapse) |
| F-07-15 | P3 | Panel header shows count only (`Schema Fields (N)`) — no type/required summary to aid scanning before use | `validation-rules.html:282` | VB-08 | Add compact type/required chips derived from `doc().fields` (presentation-only) |
| F-07-16 | P3 | Field sort buttons in the picker are 22px min-height — smallest interactive element in the tool, below 24px chip standard | `_vr-panels.scss` `.vr-fs-sort-btn` (`min-height: 22px`) | VB-08, VB-11 | Raise to 24px+ consistent with `.vr-fs-trigger` compact |

### 5. Inspector & Audit hierarchy

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-17 | P2 | Inspector is a single flat scroll: for effect nodes the 14-chip effect grid, priority controls, value inputs, message, and else-effect stack with equal visual weight — no section grouping | `validation-rules.html:1591` (`vr-inspector-box`), effect grid `validation-rules.html:~1700` (`vr-effect-grid`) | VB-09 | Group into "Type / Behavior / Value / Messaging" `<details>`-style sections with `dt-panel-title`-style headers |
| F-07-18 | P2 | Audit (diagnostics) list has no severity grouping or filter — errors and warnings interleave by discovery order; only the count badge distinguishes | `validation-rules.html:2294` (`vr-diag-list`), cards at 2295+ (`sev-error`/`sev-warning` mixed in one list) | VB-09 | Add Errors/Warnings segmented filter + severity-ordered rendering |
| F-07-19 | P3 | "All Rules in Plain English" list renders below the inspector body regardless of selection — long lists push primary content off-screen | `validation-rules.html:1994-2010` (`vr-rules-english-list` after inspector box) | VB-09 | Collapse to `<details>` when > N rules or move to its own tab |
| F-07-20 | P3 | Right panel width fixed `--vr-r: 316px` — dense effect inspector cramped at that width; same resize story as fields | `validation-rules.scss` `.vr-workspace` (`--vr-r: 316px`) | VB-09, VB-10 | Same drag-resize treatment as fields column |

### 6. Rule evaluation visualization

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-21 | P2 | Per-node evaluation state exists (`state-true/false`, badge TRUE/FALSE/CYCLE/MUTED/UNWIRED) but is only a 3px top border + tiny badge — the dominant signal for "what fired" is weak on a large canvas | `validation-rules.html:856-859` (state classes), `validation-rules.html:872-880` (badge), `validation-rules.scss` `.vr-state-badge` (1px 7px pill) | VB-07 | Enlarge badge, add state icon, tint node header background per state (tokens only) |
| F-07-22 | P2 | No wire-level animation or pulse when the evaluation graph changes — `chain-hit`/`active` classes exist but transitions are static; user can't see *what changed* after an edit | `validation-rules.scss` `.vr-wire.active/.chain-hit` (no transition), `.vr-node` (no state-transition) | VB-07, VB-05 | One-shot highlight transition on eval change, gated by `prefers-reduced-motion` |
| F-07-23 | P3 | Live Test panel ties evaluation to form simulation only — no compact "evaluation summary" strip (X rules active / Y conflicting) visible from the canvas without opening the right panel | `validation-rules.html:2013-2020` (summary lives in `rightTab() === 'test'`), canvas tip shows only condition counts (`validation-rules.html:775-781`) | VB-07 | Add a small eval-summary pill to the canvas toolbar row (presentation-only) |
| F-07-24 | P3 | "Focus Chain" dims non-chain nodes to 0.2 opacity — good feature, but no legend/explainer for first-time users and dimmed nodes stay focusable with no visual cue | `_vr-panels.scss` `.vr-node.dimmed, .vr-wire.dimmed { opacity: 0.2; }`, toggle at `validation-rules.html:766-773` | VB-07, VB-11 | Add tooltip explainer on the toggle; keep dimmed nodes discoverable via search hits |

### 7. Zoom, navigation & canvas interactions

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-25 | P1 | **Keyboard node cycling is absent** — confirmed: `onNodeKeyDown` handles only Enter/Space (select); no `[`/`]`/Alt+Arrow traversal exists anywhere (promoted from v1.10.0 backlog; documented in the shortcut legend only as nudge/arrows). Keyboard users cannot traverse blocks in order | `validation-rules.ts:937-944` (`onNodeKeyDown` — Enter/Space only), shortcut legend `validation-rules.html:160-172` (no cycling entry) | VB-06 | Implement `[`/`]` + Alt+Arrow cycling with focus management + legend entry |
| F-07-26 | P2 | Zoom controls are ±0.1 steps only with no Ctrl+scroll hint, no double-click-to-zoom, and the `%` readout is not clickable to reset — minor but frequent friction | `validation-rules.html:396-410` (zoom cluster), `validation-rules.scss` `.vr-zoom-pct` (static span) | VB-06 | Make `%` readout a reset-to-100% button; add ctrl+wheel zoom on viewport |
| F-07-27 | P3 | `fitToView()` runs on preset load and fullscreen toggle via `setTimeout` — works, but no fit-to-selection after multi-select, and no zoom bounds surfaced to the user | `validation-rules.ts:1004+` (`fitToView`), `validation-rules.ts` (`loadPreset` → `setTimeout(() => this.fitToView(), 0)`) | VB-06 | Add "Fit selection" action; clamp/announce zoom limits |
| F-07-28 | P3 | Canvas viewport uses `touch-action: none` with pointer pan — pinch-zoom on touch devices is not implemented (pan only), limiting mobile canvas usability | `validation-rules.scss` `.vr-canvas-viewport` (`touch-action: none`), `validation-rules.html:792-806` (pointerdown pan only) | VB-06, VB-10 | Two-finger pinch → zoom via pointer events (no new deps) |

### 8. Responsive behavior

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-29 | P2 | Workspace collapses to single column below 820px but all three panes then stack at natural height with `height: auto; max-height: none` — on phones the canvas becomes a very short strip (min-height 280px) while tables/panels dominate | `validation-rules.scss` `.vr-workspace` @820px, `.vr-fields-card, .vr-center-card, .vr-right-card` @820px, `.vr-canvas-viewport` (`min-height: 280px`) | VB-10 | Add mobile pane-switcher (Fields / Canvas / Inspector tabs) below 820px |
| F-07-30 | P2 | Top card rows (rule-set name, preset, 5 pill buttons, start steps) wrap chaotically on narrow widths — `vr-row` wraps with no priority ordering; start-steps arrows hidden at 820px but step pills still 3-across | `validation-rules.html:50-133`, `_vr-panels.scss` @820px start-steps rules | VB-10, VB-04 | Collapse top card into 2 priority rows; move import/export pills into an overflow menu on mobile |
| F-07-31 | P3 | Touch targets: 760px override raises most chips to `--dt-touch-min`, but canvas palette chips (`.vr-add-chip` 26px) and zoom mini-buttons (28px) only partially covered; verify per-element on a real phone | `_vr-panels.scss` @760px override list, `validation-rules.scss` `.vr-mini-btn` (28px), `.vr-add-chip` (`min-height: 26px`) | VB-10, VB-11 | Extend touch override to palette + zoom cluster; verify at 360px width |
| F-07-32 | P3 | Table view (`vr-table-wrap` overflow auto) has no horizontal-scroll hint (shadow/fade) — users on narrow screens may not realize columns continue | `_vr-panels.scss` `.vr-table-wrap` (`overflow: auto`), `validation-rules.scss` sticky `thead` | VB-10 | Add scroll-shadow affordance on the table wrapper |

### 9. Accessibility & keyboard navigation

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-33 | P1 | **Canvas `role="application"` swallows screen-reader browse mode** — the aria-label documents arrow/nudge keys but SR users lose virtual-buffer navigation inside the canvas; combined with F-07-25 (no cycling) keyboard/SR traversal of blocks is effectively blocked | `validation-rules.html:794` (`role="application"` on viewport), label text same block | VB-11, VB-06 | Keep `role="application"` only while a node has focus; otherwise `role="group"`; add cycling (F-07-25) |
| F-07-34 | P2 | Wire delete buttons (`.vr-edge-del`) and wire paths themselves are mouse-only: SVG `<path>` has click/contextmenu but no focus/tabindex; keyboard users can disconnect only via block context menu path — parity gap | `validation-rules.html:811-822` (path handlers), `validation-rules.html:829-840` (del button exists but wires unreachable when overlapping) | VB-11, VB-05 | Add keyboard wire-select + delete via block context menu entry "Disconnect incoming/outgoing" |
| F-07-35 | P2 | State badges (TRUE/FALSE/CYCLE/MUTED/UNWIRED) are color+text but badge text is uppercase 11px-ish with `--dt-text-muted` on `--dt-surface-2` for the default state — low-contrast combination to re-verify with axe at both themes | `validation-rules.scss` `.vr-state-badge` (`color: var(--dt-text-muted); background: var(--dt-surface-2)`) | VB-11 | Bump badge contrast token pair; run axe UI check in both themes |
| F-07-36 | P3 | Quick-rule drawer opens without moving focus into it (no autofocus on `#quickEnglishInput`), so keyboard users must Tab from the trigger through 20+ controls | `validation-rules.html:440-460` (drawer + input, no autofocus call in TS open path) | VB-11 | Focus the English input on open; return focus to trigger on close |
| F-07-37 | P3 | Shortcut legend is inside a collapsed `<details>` — discoverable but not announced; no `aria-keyshortcuts` attributes on the documented buttons | `validation-rules.html:158-172` (legend), buttons lack `aria-keyshortcuts` | VB-11 | Add `aria-keyshortcuts` to Undo/Redo/Full Screen; keep legend as-is |

### 10. Dark theme consistency

| ID | Severity | Finding | Evidence (file:line) | Feeds (VB-id) | Proposed fix (one line) |
|----|----------|---------|----------------------|---------------|-------------------------|
| F-07-38 | — | **No hardcoded colors found**: regex scans for `#hex` and `rgba(` across both `validation-rules/*.scss` files returned 0 matches; all 333+342 lines consume `--dt-*` tokens (verified live, see F-07-39) | `validation-rules.scss` + `_vr-panels.scss` (0 hex/rgba matches); token source `src/styles.scss` (`--dt-*` definitions) | VB-12 | None — keep stylelint guard |
| F-07-39 | P3 | Token coverage is complete but *semantic* reuse is uneven: `.vr-start-step:focus-visible` uses a raw `outline: 2px solid` while every other focus style uses `box-shadow: var(--dt-focus-ring)` — two focus-ring idioms coexist | `_vr-panels.scss` `.vr-start-step` (`outline: 2px solid var(--dt-accent)`) vs `validation-rules.scss` `:focus-visible { box-shadow: var(--dt-focus-ring); }` pattern | VB-12 | Normalize to `--dt-focus-ring` everywhere |
| F-07-40 | P3 | `--dt-diagram-uq-fg` token used for group-node left border is borrowed from the diagram tool's palette — intentional reuse, but worth documenting so future renames don't break the builder | `validation-rules.scss` `.vr-node.kind-group { border-left: 4px solid var(--dt-diagram-uq-fg); }` | VB-12 | Comment the token choice; keep (renaming is out of scope) |

---

## Already Addressed (v1.10.0)

Excluded from this re-audit (verified closed in Phase 4/5 artifacts, milestone archived 2026-12-19):

- **Focus traps / scoped shortcuts** — Esc cascade + scoped keydown handling (`validation-rules.ts` ~900-935; `05-VERIFICATION.md`)
- **Wire-disconnect undo toast** — shipped and verified (`05-UAT.md` scenario)
- **`DestroyRef` timer cleanup** — all timers cleared in `DestroyRef.onDestroy` (`field-select.ts:210-213` constructor + `clearFocusTimer`; `04/05-SECURITY.md` T-05-05 closed)
- **ReDoS guard on regex inputs** — `isSafeRegexPattern` 512-char + nested-quantifier rejection; `regexPatternError` never runs user regex (`validation-rules.util.ts`; `05-SECURITY.md` T-05-01 closed)
- **Priority input hardening** — integer + bounds validation, no mutation on invalid, blur-sync restore (`05-SECURITY.md` T-05-03 closed)
- **`NG0956` track-expression warnings** — resolved at `validation-rules.html:223,525`; fresh run today shows 0 warnings (see Baseline)
- **Initial bundle budget discipline** — 597.38 kB < 600 kB (re-verified fresh below)

---

## Baseline Gate Metrics

All four gate areas were re-run **live** during this execution (2026-12-19, UTC ~06:35–06:37). The Phase 6 headless-Chrome problem did **not** recur — the Angular 22 / Vitest runner completed both suites normally. Every row below carries an explicit provenance label.

| Gate | Command | Result | Provenance |
|------|---------|--------|------------|
| Unit suite 1 | `npx ng test --no-watch --include=src/app/validation-rules/validation-rules.spec.ts` | **EXIT 0 — 22/22 passed** (1 test file, 1.94s tests), 0 failures, 0 `NG0956` warnings | `[fresh 2026-12-19]` |
| Unit suite 2 | `npx ng test --no-watch --include=src/app/validation-rules/validation-rules-matrix.spec.ts` | **EXIT 0 — 62/62 passed** (0 failures) | `[fresh 2026-12-19]` |
| Stylelint | `npx stylelint "src/app/validation-rules/*.scss" --formatter=verbose` | **EXIT 0 — 2 sources checked, 0 problems** | `[fresh 2026-12-19]` |
| Production build | `npm run build` | **EXIT 0** — Initial total **597.38 kB raw / 140.53 kB transfer** (budget `< 600 kB` → **2.62 kB headroom**); lazy `validation-rules` 392.74 kB; lazy `validation-rules-export-util` 170.68 kB | `[fresh 2026-12-19]` |
| Dependency drift | `git diff --stat -- package.json package-lock.json` | **Empty** — zero dependency changes (also satisfies `T-07-SC` zero-installs) | `[fresh 2026-12-19]` |
| Source-edit invariant | `git diff --name-only -- src/` | **Empty** — no source file modified by this audit phase | `[fresh 2026-12-19]` |

Cross-reference: the fresh numbers match the last recorded Phase 4/5 measurements (`597.38 kB` initial, 22/22 + 62/62 tests, stylelint 0 problems — `[cited from 05-02-SUMMARY.md]`), confirming the tree has not regressed since the v1.10.0 close.

Known environment note (unchanged, out of scope): Node `--localstorage-file` / `localStorage` jsdom warning still prints during test runs — pre-existing, non-failing.

**Baseline verdict:** ✅ **GO** — the tree is clean (all gates green, zero drift, zero source edits); Phase 8 may start once the scope proposal below is approved.

---

## Reusable Component Inventory

| Asset | Path | What it provides | Target phases |
|-------|------|------------------|---------------|
| `FieldSelectComponent` (`app-field-select`) | `src/app/validation-rules/field-select.ts` | Searchable + sortable ARIA 1.2 combobox on CDK Overlay; `sortMode` signal (`'schema' \| 'asc' \| 'desc' \| 'type'`), keyboard nav (Arrow/Home/End/Enter/Esc), `compact` mode, overlay positioning inside transformed canvas nodes | Phase 8 (inline node edits), **Phase 9** (VB-08 `sortMode` persistence) |
| `EditorPanelComponent` (`app-editor-panel`) | `src/app/shared/editor-panel.ts` | Shared panel shell: `.dt-panel-header` / `.dt-panel-title` / `.dt-panel-body` convention, status bar, resizable separator, output actions | Phase 9 (VB-08/VB-09 panel hierarchy alignment) |
| `dag-canvas.util.ts` | `src/app/shared/dag-canvas.util.ts` (`buildDagWireGeometry` at line 80; imported at `validation-rules.ts:36`, also used by `node-pipeline`) | Shared DAG wire-geometry + auto-layout + stage-bounds + topological-sort primitives | Phase 8 (VB-05 wire routing polish, VB-06 layout) |
| `--dt-*` design-token system | `src/styles.scss` (token definitions) + stylelint guard (`npm run lint:styles`) | Complete color/space/radius/shadow/focus-ring token palette; both builder stylesheets are 100% token-based (0 hex/rgba matches — see F-07-38) | Phase 8 + Phase 9 (VB-12 token consistency for all new styling) |

**Correction (recorded):** No `epic-core-*` components exist in this codebase (verified 2026-12-19; 0 matches across all indexed files); the assets above are the reuse targets for milestone v1.11.0.

---

## Phase 8/9 Scope Proposal

### Phase 8 — Canvas, Toolbar & Interaction Improvements (VB-03..VB-07)

**From P1:**
- F-07-25 — keyboard node cycling (`[` / `]` / `Alt+Arrow`) → VB-06

**From P2:**
- F-07-01/02/03 — node readability: width clamp, spacing rhythm, inline-control heights → VB-03
- F-07-05/06 — palette & toolbar grouping + overflow strategy → VB-04
- F-07-09/10 — wire hover semantics + delete-affordance reveal → VB-05
- F-07-26 — zoom ergonomics (reset readout, ctrl+wheel) → VB-06
- F-07-21/22 — evaluation-state visibility + change transitions → VB-07

### Phase 9 — Panels, Responsiveness, A11y & Consolidation (VB-08..VB-14)

**From P1:**
- F-07-33 — canvas `role="application"` screen-reader browse-mode fix → VB-11

**From P2:**
- F-07-13/14 — Schema Fields: `sortMode` persistence + resizable column → VB-08
- F-07-17/18 — Inspector sectioning + Audit severity filtering → VB-09
- F-07-29/30 — mobile pane-switcher + top-card priority rows → VB-10
- F-07-34/35 — keyboard wire disconnect parity + badge contrast → VB-11

**Plus VB-12 (token consistency), VB-13 (tests for every Phase 8/9 change), VB-14 (zero-regression + budgets).**

### Deferred (backlog candidates — P3, not in milestone scope unless approved)

F-07-04 (state icons), F-07-07 (chip accents), F-07-08 (header dividers), F-07-11 (wire overlap offset), F-07-12 (flow animation), F-07-15/16 (panel summary chips, sort-btn height), F-07-19/20 (English-list collapse, right-column resize), F-07-23/24 (eval summary strip, focus-chain explainer), F-07-27 (fit-selection), F-07-28 (pinch-zoom), F-07-31/32 (touch-target audit, table scroll hint), F-07-36/37 (quick-drawer focus, aria-keyshortcuts), F-07-39/40 (focus-ring idiom, token comment).

*Note: F-07-16, F-07-31, F-07-36, F-07-37 are small a11y wins that could be pulled into Phase 9 at your discretion.*

---

**Approve this scope for Phase 8? Reply approve / modify (list changes) / reject.**

*Per the audit-then-approve decision (v1.10.0 workflow, VB-01), Phase 7 execution stops here — no `src/` edits occur until you approve.*
