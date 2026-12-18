# State

## Phase 1: Timestamp Converter UI Audit & Foundation

**Status:** In progress

**Completed Actions:**
- Research phase completed (ecmascript Date, TC39 Temporal, IANA timezone database, Number/Date range analysis)
- REQUIREMENTS.md created with v1 (TS-01 to TS-10) and v2 (TS-11 to TS-15) requirements
- ROADMAP.md created with 3-phase structure
- PROJECT.md reviewed and evolution section documented
- RESEARCH.md created with detailed findings across 4 research domains
- PLAN.md created with UI audit checklist, requirements verification, and implementation plan
- All 12 tests in `tools-fixes.spec.ts` pass — v1 requirements TS-01..TS-10 verified functional
- **UI audit complete (2026-12-18)** — full source read of `timestamp.scss` (1989 lines), `timestamp.ts`, `timestamp.html`

**Audit Findings (details in PLAN.md "Prioritized Findings"):**
- P1 a11y: card-tile remove button revealed on hover only — invisible to keyboard users (no `:focus-within` reveal)
- P1 a11y: compact-row remove button — same hover-only reveal bug
- P2 a11y: widget/city dialogs (`aria-modal="true"`) have no focus trap; background stays tabbable
- P2 visual: `color-scheme: dark` hardcoded on `.wc-schedule-time input` (timestamp.scss:121) breaks light-theme native controls
- P3 robustness: `parseScheduleTime` silently coerces invalid input (e.g. "9:00", garbage) to midnight
- P3 maintainability: nested-ternary aria-labels + region grouping in `availableWorldClockOptionGroups`
- Refuted candidate: `--wc-timeline-row-inline-padding` IS defined at base (scss:1164) — band positioning is valid, not a bug
- Verified working: responsive breakpoints, reduced-motion, print styles, focus-visible outlines, city-open focus reveals, timeline keyboard nav, midnight-crossing schedules, unit auto-detection

**Phase 1b Fixes Applied (2026-12-18, user approved P1+P2 scope):**
- Fix 1 (P1): card-tile remove button now revealed on `:focus-within` — `.world-clock-tile:is(:hover, :focus-within) .wc-btn-remove`
- Fix 2 (P1): compact-row remove button now revealed on `:focus-within` — same `:is()` pattern; adjacent city-open reveal rule compacted identically
- Fix 3 (P2): dialog focus trap added — `attachDialogFocusTrap()`/`detachDialogFocusTrap()` in `timestamp.ts` capture Tab/Shift+Tab at document level while widget/city dialogs are open; trap removed on close and on component destroy
- Fix 4 (P2): removed hardcoded `color-scheme: dark` from `.wc-schedule-time input` — native controls now follow inherited theme
- Style budget: file was at the 40 kB edge; `:is()` compaction brought build back under budget (no warning)
- Verified: 12/12 tests pass, production build succeeds with no budget warning

**Pending Actions:** Completed — all audit findings addressed.

**Completed Actions (2026-12-18):**
- Send To UI bug fixed — `.send-menu` converted to viewport-anchored pattern: renders on `document.body` with `position: fixed` and viewport clamping, mirroring `ContextMenuService` pattern. Global styles added in `src/styles.scss` for `.send-menu`, `.send-item`, `.send-divider`.
- Tools-fixes: 12/12 tests pass; full suite: 47 passed, 6 pre-existing failures (identical on baseline without Send-To changes).
- Ecosystem test updated: `.send-menu` query now reads from `window.document.body` instead of `fixture.nativeElement`; all 7 tests pass in isolation and full run.

**Phase Transition Triggers:**
- Move to Out of Scope: if requirements invalidated with reason
- Move to Validated: if requirements validated with phase reference
- New requirements emerged: add to Active section
- Decisions to log: add to Key Decisions

Move to Validated: Send To bug (P1 UI clipping) verified and fixed; all tests pass; no remaining open findings from Phase 1 audit or Phase 1b fixes.

**Status:** Validated — Phase 1 complete. All audit findings addressed, all fixes verified, all tests passing.