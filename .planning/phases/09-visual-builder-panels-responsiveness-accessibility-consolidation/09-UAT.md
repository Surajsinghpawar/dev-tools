# Phase 9 UAT — Visual Rule Builder Manual Verification

**Phase:** `09-visual-builder-panels-responsiveness-accessibility-consolidation`
**Milestone:** `v1.11.0`
**Status:** Pending user live-browser verification

## Manual Checklist

1. **Canvas `in` / `out` ports & enum choice chips (`VB-05`):**
   - Open Validation Rule Designer → Canvas.
   - Verify `in` and `out` buttons render as rounded pills with colored dots (no raw browser button styling).
   - Select a condition on an enum field with `in` / `notIn` operator and verify `.vr-choice-chip` buttons render as pills.
2. **Toolbar dividers & wrapping (`VB-04`):**
   - Verify thin vertical `18px` dividers render cleanly between chip categories in the canvas palette and table toolbar without stretching across wrapped rows.
3. **Keyboard node cycling (`VB-06`):**
   - Focus a block on the canvas and press `[`, `]`, and `Alt+Arrow` — confirm focus/selection cycles with wrap-around.
   - Expand the keyboard shortcuts legend and confirm `[ / ] / Alt+Arrow` is listed.
4. **FieldSelect `sortMode` persistence (`VB-08`):**
   - Open a field dropdown, switch sort mode (e.g., A→Z), reload the page, and confirm the chosen sort mode persists from `localStorage` (`vr-fs-sort-mode`).
5. **Audit severity filter (`VB-09`):**
   - Open the right-side **Audit** tab when diagnostics exist.
   - Confirm `All (N)` / `Errors (N)` / `Warnings (N)` segmented buttons filter correctly and errors appear before warnings.
6. **Responsive & dark/light theme check (`VB-10`, `VB-11`):**
   - Toggle dark and light themes; verify `.vr-state-badge` readability and `.vr-start-step` focus ring.
   - Resize viewport below `760px`; confirm `.vr-fs-sort-btn` and `.vr-node-inline-ctrl` meet comfortable touch height.
7. **Optional scope check (`timestamp.scss`):**
   - Confirm whether you want to keep the pill button restyle in `src/app/timestamp/timestamp.scss` or revert it (`git restore src/app/timestamp/timestamp.scss`).
