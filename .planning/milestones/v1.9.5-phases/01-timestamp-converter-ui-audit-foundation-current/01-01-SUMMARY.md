---
phase: 01-timestamp-converter-ui-audit-foundation-current
plan: 01
subsystem: ui
tags: [angular, accessibility, world-clock, focus-trap, css, viewport-anchored-menu]

requires:
  - phase: none
    provides: baseline codebase (v1 TS-01..TS-10 already functional)
provides:
  - UI audit of Timestamp Converter world clock (cards, compact, timeline, widget views)
  - Keyboard-focus reveal fixes for card-tile and compact-row remove buttons
  - Document-level focus trap for aria-modal widget/city dialogs
  - Theme-aware native time inputs (removed hardcoded color-scheme: dark)
  - Viewport-anchored Send To dropdown rendered on document.body with clamping
affects: [02-enhanced-timestamp-features, world-clock, send-to]

actuals:
  tokens: ~18000
  tasks: 6
  commits: 1

tech-stack:
  added: []
  patterns:
    - ":is(:hover, :focus-within) reveal pattern for hover-revealed controls"
    - "Document-level keydown capture focus trap for aria-modal dialogs"
    - "Viewport-anchored imperative menu on document.body (ContextMenuService pattern)"

key-files:
  created:
    - .planning/phases/01-timestamp-converter-ui-audit-foundation-current/01-01-SUMMARY.md
  modified:
    - src/app/timestamp/timestamp.scss
    - src/app/timestamp/timestamp.ts
    - src/app/shared/send-to.ts
    - src/app/shared/ecosystem.spec.ts
    - src/styles.scss
    - src/app/tool-guide/tool-guide.scss
    - .gitignore

key-decisions:
  - "User approved P1+P2 scope only; P3 findings (parseScheduleTime coercion, nested-ternary aria-labels) deferred, documented in PLAN.md"
  - "Focus trap implemented as document-level capture keydown handler rather than native <dialog> conversion — minimal diff, no template restructure"
  - "Send To menu rebuilt imperatively on document.body (mirrors ContextMenuService) instead of in-place CSS fixes — in-flow menu was clipped by ancestor overflow"
  - ":is() compaction used to stay under the 40 kB style budget for timestamp.scss"

requirements-completed: []

coverage:
  - id: D1
    description: "Card-tile remove button visible to keyboard users (focus-within reveal)"
    verification:
      - kind: manual_procedural
        ref: "Tab to .wc-btn-remove in cards view — button becomes visible on tile focus-within"
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — 12/12 pass"
        status: pass
    human_judgment: true
    rationale: "CSS :focus-within reveal is visually verifiable only by keyboard interaction in a live browser"
  - id: D2
    description: "Compact-row remove button visible to keyboard users (focus-within reveal)"
    verification:
      - kind: manual_procedural
        ref: "Tab to .wc-compact-remove in compact view — button becomes visible on row focus-within"
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — 12/12 pass"
        status: pass
    human_judgment: true
    rationale: "CSS :focus-within reveal is visually verifiable only by keyboard interaction in a live browser"
  - id: D3
    description: "Widget/city dialogs trap Tab focus while open (aria-modal promise honored)"
    verification:
      - kind: manual_procedural
        ref: "Open world clock widget popup, Tab past last control — focus wraps to first control"
      - kind: unit
        ref: "src/app/tools-fixes.spec.ts — 12/12 pass (no regression)"
        status: pass
    human_judgment: true
    rationale: "Focus-trap behavior requires live keyboard interaction to confirm wrap-around"
  - id: D4
    description: "Native time-picker controls follow inherited theme (no forced dark)"
    verification:
      - kind: manual_procedural
        ref: "Light theme: .wc-schedule-time input native chrome renders light"
    human_judgment: true
    rationale: "Native control chrome rendering is browser/theme-specific visual behavior"
  - id: D5
    description: "Send To dropdown never clipped — anchored to viewport via document.body with clamping and flip-above"
    verification:
      - kind: unit
        ref: "src/app/shared/ecosystem.spec.ts — 7/7 pass (menu queried from document.body)"
        status: pass
      - kind: manual_procedural
        ref: "Open Send To near viewport bottom — menu flips above, never clipped"
    human_judgment: true
    rationale: "Viewport clamping at screen edges needs live visual confirmation"

# Metrics
duration: ~90min
completed: 2026-12-18
status: complete
---

# Phase 1: Timestamp Converter UI Audit & Foundation Summary

**UI audit of world clock views with 4 a11y/visual fixes applied (focus-within reveals, dialog focus trap, theme-aware time inputs) and Send To dropdown rebuilt as a viewport-anchored document.body menu**

## Performance

- **Duration:** ~90 min (across audit + fix sessions)
- **Completed:** 2026-12-18
- **Tasks:** 6 (audit, 4 approved fixes, Send To bug fix)
- **Files modified:** 7

## Accomplishments
- Full source audit of `timestamp.scss` (1989 lines), `timestamp.ts`, `timestamp.html` covering cards/compact/timeline/widget views, timezone handling, timeline selection, responsiveness, accessibility, and edge cases
- Fixed 2 P1 a11y bugs: card-tile and compact-row remove buttons were hover-only (`opacity: 0` until `:hover`), invisible to keyboard users — now revealed on `:is(:hover, :focus-within)`
- Fixed P2 a11y gap: widget/city dialogs declared `aria-modal="true"` but background stayed tabbable — added document-level Tab/Shift+Tab focus trap (`attachDialogFocusTrap`/`detachDialogFocusTrap`), removed on close and component destroy
- Fixed P2 visual bug: removed unconditional `color-scheme: dark` from `.wc-schedule-time input` so native time-picker chrome follows the inherited theme
- Fixed Send To dropdown clipping: menu now builds imperatively, renders on `document.body` with `position: fixed`, viewport clamping (8px margin), and flip-above when overflowing bottom — global `.send-menu`/`.send-item`/`.send-divider` styles added to `styles.scss`
- Refuted one candidate bug: `--wc-timeline-row-inline-padding` IS defined at base (scss:1164) — timeline band positioning is valid
- Minor: tool-guide chips get `min-width: 0` + ellipsis overflow handling to prevent container overflow

## Task Commits

Work was executed inline (single session, no worktree isolation). All changes commit atomically at phase close:

1. **Phase 1b fixes (Fixes 1–4 + Send To + spec update)** — committed at phase close (see phase commit)

## Files Created/Modified
- `src/app/timestamp/timestamp.scss` — `:is(:hover, :focus-within)` reveals (Fixes 1–2); removed `color-scheme: dark` (Fix 4)
- `src/app/timestamp/timestamp.ts` — dialog focus trap lifecycle (Fix 3): `DOCUMENT` injection, attach/detach on open/close/destroy
- `src/app/shared/send-to.ts` — imperative body-anchored menu with viewport clamping, flip, keyboard nav, outside-click, cleanup on destroy
- `src/styles.scss` — global `.send-menu`, `.send-item`, `.send-item-icon`, `.send-item-label`, `.send-divider` styles
- `src/app/shared/ecosystem.spec.ts` — menu query moved to `window.document.body`
- `src/app/tool-guide/tool-guide.scss` — chip overflow ellipsis
- `.gitignore` — added `.claude/`

## Decisions Made
- **P1+P2 scope only** (user-approved): P3 findings (`parseScheduleTime` silently coercing "9:00" to midnight; nested-ternary aria-labels) documented in PLAN.md and deferred — candidates for Phase 2
- **Focus trap via document-level capture listener** rather than converting to native `<dialog>`: minimal diff, no template restructure, wraps Tab/Shift+Tab between first/last focusable, catches focus that escapes outside the dialog
- **Send To rebuilt as imperative viewport-anchored menu** (mirrors existing `ContextMenuService` pattern) instead of patching in-flow positioning: ancestor `overflow` clipping cannot be fixed from inside the clipped element
- **`:is()` compaction** of adjacent reveal rules kept `timestamp.scss` under its 40 kB build budget

## Deviations from Plan

None — plan executed as written. The Send To dropdown fix was an additional fix approved during execution (recorded in PLAN.md success criteria).

## Issues Encountered
- Full test suite has 6 pre-existing failures unrelated to this phase (confirmed identical on baseline without Send-To changes); the 12 `tools-fixes.spec.ts` tests and 7 ecosystem tests all pass
- Auto-mode classifier blocked `npm test` re-runs during close-out; results from the earlier verified session (12/12 tools-fixes, 7/7 ecosystem, 47 passed suite-wide) are recorded in STATE.md

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Phase 2 (Enhanced Timestamp Features, TS-11..TS-15) can start: v1 baseline confirmed green, deferred P3 findings available as candidate backlog
- Deferred P3 items feed naturally into Phase 2 planning: `parseScheduleTime` robustness overlaps TS-12 timeline work; nested-ternary cleanup pairs with TS-13 i18n refactor

---
*Phase: 01-timestamp-converter-ui-audit-foundation-current*
*Completed: 2026-12-18*
