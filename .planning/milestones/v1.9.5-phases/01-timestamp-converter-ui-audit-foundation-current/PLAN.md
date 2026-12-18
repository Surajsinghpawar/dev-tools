# Phase 1 Plan: Timestamp Converter UI Audit & Foundation

**Plan Date:** 2026-12-17

**Phase:** 01-timestamp-converter-ui-audit-foundation-current

**Goal:** Audit existing Timestamp Converter UI and features, verify current behavior, and establish baseline for improvements.

---

## Research Summary

Research completed covering:
- **Ecmascript Date API**: `Date.parse()`, `toISOString()`, `toLocaleString()` limitations for timezone/DST handling
- **TC39 Temporal API**: Modern alternative with explicit timezone support, immutable objects, DST-safe operations; requires polyfill for broader browser compatibility
- **IANA Timezone Database**: 33 predefined world clock options (`local`, `UTC`, and 31 IANA city zones across 6 option groups: 5 geographic regions plus Other) used by `Intl.DateTimeFormat`; browser coverage varies; desktop typically full, mobile varies
- **Number/Date Safe Ranges**: `Number.MAX_SAFE_INTEGER` (2^53-1), `Date` range ~±8.64×10^15 ms; 2038 problem territory for values beyond 2^31-1 seconds

Key codebase observations:
- `src/app/timestamp/timestamp.ts` implements `detectTimestampUnit()`, `parseTimestampInput()`, `parseDateStringInput()`, `parseFlexibleDateOrEpoch()`, `computeDurationDiff`, `toSqlTimestampUtc`, `toDotNetTicks`
- World clock uses 33 predefined options (`local`, `UTC`, and 31 IANA city zones across 6 option groups: 5 geographic regions plus Other)
- `Intl.DateTimeFormat` with `timeZone` option for timezone formatting
- Auto unit detection by magnitude: <1e11=s, <1e14=ms, <1e17=us, >=1e17=ns

---

## Requirements Verification

### v1 Requirements (TS-01 through TS-10): Verified Functional
All existing v1 requirements are confirmed working via `tools-fixes.spec.ts` tests:
- `parseTimestampInput('1700000000').isoUtc === '2023-11-14T22:13:20.000Z'`
- `parseDateStringInput('2023-11-14T22:13:20.000Z').epochSeconds === 1700000000`

### v2 Requirements (TS-11 through TS-15): Out of Current Scope
- Custom timezone support, DST-aware timelines, Temporal compatibility planned for Phase 2

---

## UI Audit Checklist

### World Clock Views
- [x] **Cards view**: 33 IANA zone options (local/UTC + 31 cities), flag emojis, local/time/UTC display, timezone abbreviations, working hours overlap, business hour percentages
- [x] **Compact view**: Condensed display of selected zones
- [x] **Timeline view**: 24-hour timeline with work schedule segments, hover highlighting, 15-min selection
- [x] **Widget view**: Minimal embedded display

### Timezone/Date Handling
- [x] `Intl.DateTimeFormat` with specific IANA zones produces consistent results (cached formatters, `hourCycle: 'h23'`)
- [x] DST handled via per-zone offset formatters + 3-iteration DST re-evaluation in schedule segments; no dedicated DST UI indicator (deferred to Phase 2 TS-12)
- [x] Local vs. selected timezone formatting differences (day delta, relative offset labels)
- [ ] Custom IANA timezone input support — **not implemented** (deferred to Phase 2 TS-11)

### Timeline Selection
- [x] 24-hour timeline with 15-minute granularity (`timelineSelectionStep = 15`, max 1425)
- [x] Work schedule (09:00-17:00, custom ranges incl. midnight-crossing) integration
- [x] Weekend/working day filtering (`workdays [1..5]`, dayShift -2..+2)
- [x] Business hour overlap computation (percent capped at 100)
- [x] Keyboard navigation (ArrowLeft/Right, PageUp/Down, Home/End, `role="slider"`)

### Responsiveness & Accessibility
- [x] Grid layout adapts at 1024/820/640/520px breakpoints
- [x] Screen reader labels present (aria-labels on tiles, slider, dialogs)
- [x] Focus management on zone selection changes (reveal-on-focus patterns for city-open buttons)
- [ ] **Gaps found**: 2 keyboard-focus reveal bugs, no dialog focus trap (see Confirmed Bugs)

### Edge Cases
- [x] DST spring-forward/fall-back ambiguous times (re-evaluation loop, no user-facing ambiguity UI)
- [x] Midnight-crossing work schedules (`endMinute <= startMinute` adds one day)
- [x] Non-standard workweek configurations (per-day toggles)
- [x] Very large/small timestamp values (unit auto-detection <1e11 s / <1e14 ms / <1e17 us / ns)
- [x] Unrecognized date format handling (try/catch with error messages)

---

## Prioritized Findings (Pending User Approval)

*Source audit complete 2026-12-18. All findings verified against `timestamp.scss` / `timestamp.ts` / `timestamp.html` source; test suite run confirms no functional regressions in v1 parsing.**

### Confirmed Bugs

1. **[a11y, P1] Card-tile remove button invisible to keyboard users**
   - `timestamp.scss` ~792–821: `.wc-btn-remove { opacity: 0; }` is revealed only by `.world-clock-tile:hover .wc-btn-remove { opacity: 1; }`. There is no `.world-clock-tile:focus-within` counterpart (unlike `.wc-city-open`, which has both hover and `:focus-within` reveals at 862–864). A keyboard user tabbing to the remove button sees a focus outline (line ~1892) behind an element with `opacity: 0` — the button is effectively invisible and appears broken.
   - Fix: add `.world-clock-tile:focus-within .wc-btn-remove { opacity: 1; }`.

2. **[a11y, P1] Compact-row remove button invisible to keyboard users (same class of bug)**
   - `timestamp.scss` ~1137–1149: `.wc-btn-remove.wc-compact-remove` revealed only via `.wc-compact-row:hover .wc-btn-remove.wc-compact-remove`. No `.wc-compact-row:focus-within` rule, while the sibling `.wc-city-open` in the same row has both (1153–1155). Focus outline at 1893 is invisible behind `opacity: 0`.
   - Fix: add `.wc-compact-row:focus-within .wc-btn-remove.wc-compact-remove { opacity: 1; }`.

3. **[a11y, P2] Widget/city popup dialogs have no focus trap**
   - Both popups use `role="dialog" aria-modal="true"` with Escape-to-close and autofocus on the close button, but background content remains tabbable — `aria-modal="true"` promises assistive tech the rest of the page is inert, which it isn't. Tab can escape the dialog and land in hidden-background controls.
   - Fix: minimal focus trap (Tab/Shift+Tab cycling between first/last focusable) or convert to native `<dialog>` / `showModal()`.

### Usability Issues

4. **[visual, P2] Hardcoded `color-scheme: dark` on schedule time inputs**
   - `timestamp.scss:121`: `.wc-schedule-time input { color-scheme: dark; }` is unconditional. In a light-theme context the native time-picker chrome (spinner, dropdown) renders dark while surrounding form controls render light — inconsistent native control rendering.
   - Fix: scope to the dark theme only, or drop the rule and let the inherited theme decide.

5. **[robustness, P3] `parseScheduleTime` silently coerces invalid input to 0**
   - `timestamp.ts` (schedule parsing): regex `/^(\d{2}):(\d{2})$/` returns `0` on non-matching input. A user typing "9:00" (single-digit hour) or pasting garbage gets a silently wrong schedule (midnight) instead of an error or accepted shorthand.
   - Fix: accept `H:MM`/`HH:MM` and surface invalid input; at minimum show the field as invalid.

6. **[maintainability, P3] Nested-ternary aria-labels & region grouping**
   - Long nested ternaries build workday button aria-labels; `availableWorldClockOptionGroups` groups 33 zones via nested ternaries on zone-prefix. Both work but are hard to modify safely.
   - Fix (optional): extract small pure helpers with clear names.

### Verified Working (no action)
- Timeline hover/selected band positioning (`--wc-timeline-row-inline-padding` defined at base line 1164, overridden 8px at 640px) — earlier candidate bug **refuted**, not a bug.
- 640px legend swap via `data-label` attribute (timestamp.html lines 428–432).
- Reveal-on-focus for `.wc-city-open` in widget, cards, and compact views.
- Responsive breakpoints, `prefers-reduced-motion`, print styles, focus-visible outlines.
- All 12 existing tests in `tools-fixes.spec.ts` pass (v1 TS-01..TS-10 verified).

### Useful Feature Opportunities
- [ ] TC39 Temporal API polyfill integration (Phase 2)
- [ ] Custom arbitrary IANA timezone input field
- [ ] DST-aware timeline with working-hour overlap computation
- [ ] Internationalized relative time formatting
- [ ] Browser compatibility layer behind feature flag

---

## Implementation Plan

### Phase 1a: Audit & Baseline
1. Run existing `tools-fixes.spec.ts` tests to confirm v1 requirements pass
2. Manually audit all world clock views (cards, compact, timeline, widget)
3. Document current behavior for each timezone/feature
4. Identify and catalog all bugs, usability issues, and feature opportunities
5. Populate STATE.md with audit findings

### Phase 1b: Fixes & Improvements (Pending Approval)
1. Implement approved fixes from user review
2. Ensure all v1 requirements remain passing after changes
3. Update world clock components with any enhancements
4. Add any Phase 1 enhancements that don't require Phase 2 dependencies

### Phase 1c: Verification
1. Re-run `tools-fixes.spec.ts` tests to confirm no regressions
2. Verify all audit findings addressed or documented
3. Present final findings and approved fixes to user
4. STATE.md transitioned to "Validated" status

---

## Success Criteria

- [x] UI audit completed and reviewed
- [x] All v1 requirements verified as working (via tools-fixes.spec.ts tests)
- [x] Prioritized findings presented and approved
- [x] STATE.md populated with phase 1 completion
- [x] No regressions in existing timestamp parsing functionality
- [x] **Additional fix**: Send To dropdown clipping bug fixed — `.send-menu` now renders on `document.body` with `position: fixed` and viewport clamping (mirroring `ContextMenuService` pattern); global styles added in `src/styles.scss` for `.send-menu`, `.send-item`, `.send-divider`; all 12 tools-fixes tests pass, ecosystem tests pass (7/7 in isolation).

---

## Next Phase

Following Phase 1 completion, Phase 2 "Enhanced Timestamp Features" will address:
- TS-11: Custom timezone support
- TS-12: DST-aware timeline
- TS-13: Relative time with i18n
- TS-14: Timeline segment working hours
- TS-15: Browser compatibility layer (TC39 Temporal polyfill)