---
phase: 05-targeted-validation-rule-designer-enhancements
plan: "01"
subsystem: ui
tags: [angular, validation-rules, a11y, quick-rule, regex-safety, priority-validation]
requirements-completed: [VR-05]
status: complete
one_liner: "Quick Rule example chips with drawer auto-focus and live parsed preview, enum/boolean-aware extra/compound value pickers, and Inspector inline regex/ReDoS and priority bounds validation."
key-files:
  created: []
  modified:
    - src/app/validation-rules/validation-rules.ts
    - src/app/validation-rules/validation-rules.html
    - src/app/validation-rules/validation-rules.scss
decisions:
  - "All new Phase 5 styles placed strictly inside lazy src/app/validation-rules/validation-rules.scss; globally loaded _vr-panels.scss untouched in Wave 1."
  - "Reused parseQuickRuleSentence and isSafeRegexPattern from validation-rules.util.ts without duplicating parser or ReDoS safety logic."
  - "Rejected decimal, empty, non-finite, and out-of-range (< 0 or > 9999) priority values with !Number.isInteger(parsed) and synchronized input display on blur via syncPriorityInput."
  - "Left all edits uncommitted (no git add / git commit) for clean user review alongside prior Phase 4 working-tree changes."
completed: "2026-12-19"
commits: 0
---

# Phase 05 Plan 01: Quick Rule Builder, Typed Pickers & Inline Inspector Validation Summary

**Quick Rule example chips with drawer auto-focus and live parsed preview, enum/boolean-aware extra/compound value pickers, and Inspector inline regex/ReDoS and priority bounds validation.**

## Accomplishments

### Task 1: Quick Rule Example Chips, Drawer Auto-Focus & Live Parsed Preview (D-01)
- Added `@ViewChild('quickEnglishInput')`, `quickRuleFocusRef: AfterRenderRef | null`, `scheduleQuickRuleFocus()`, and `clearQuickRuleFocusRef()` in `validation-rules.ts`, wired across `toggleQuickRuleBar()`, `openQuickRuleBuilder()`, `openQuickRuleForField()`, `handleEscapeKey()`, and `DestroyRef.onDestroy`.
- Added schema-aware `quickRuleExamples` computed signal deriving 4 clickable plain-English example chips (`Require ...`, `Hide ...`, `Disable ...`, and numeric `> 100` or filled fallback) from `this.doc().fields`, plus `applyQuickRuleExample()` which populates `quickEnglishText`, clears `quickRuleError`, and focuses `#quickEnglishInput` without auto-committing a rule.
- Added `quickEnglishPreview` computed signal calling `parseQuickRuleSentence` directly, formatting valid results via `formatQuickCondition()` and `formatEffectVerb()` (covering all 14 `RuleEffectKind` values) or surfacing parse hints when invalid.
- Updated `validation-rules.html` inside `#vr-quick-drawer` with `#quickEnglishInput`, `<div class="vr-quick-examples" role="group" aria-label="Plain English examples">`, chip buttons tracked by `ex.label`, and live `<div class="vr-quick-preview" role="status" aria-live="polite">`.
- Added lazy token-based styles for `.vr-quick-examples`, `.vr-quick-example-chip`, and `.vr-quick-preview` (including `.invalid`) in `src/app/validation-rules/validation-rules.scss`.

### Task 2: Enum/Boolean-Aware Value Pickers for Extra Conditions & Compound Table Rows (D-02)
- Updated `quickExtraConditions` in `validation-rules.html` with `@let extraFld = getFieldById(extra.sourceFieldId);`, rendering an enum `<select>` (excluding `in`/`notIn`), a `true`/`false` boolean `<select>`, or a typed `<input [type]="fieldInputType(extraFld?.type)">`.
- Updated expanded compound table rows in `validation-rules.html` with `@let cmpFld = getFieldById(cn.condition.fieldId);`, applying the exact same enum/boolean/typed-input pattern.
- Updated `addQuickExtraCondition()` to default boolean values to `'true'`, and updated `updateQuickExtraCondition()` to synchronize enum (`fld.enumValues[0]`) and boolean (`'true'`) defaults when `sourceFieldId` changes with `patch.value === undefined`.

### Task 3: Inspector Inline Regex/ReDoS Validation & Priority Bounds Sync (D-03)
- Imported `isSafeRegexPattern` from `./validation-rules.util` and added `regexPatternError(raw)` distinguishing syntax errors (`'Invalid regular expression syntax.'`) from ReDoS/complexity rejections (`'Unsafe or overly complex regex pattern (risk of catastrophic backtracking / ReDoS).'`). Never calls `.test()` or `.match()`.
- Bound `aria-invalid`, `aria-describedby`, and inline `<span class="vr-inline-err" role="alert" aria-live="polite">` beneath both Inspector `matchesRegex` condition value input and `pattern` effect constraint input.
- Added `MIN_RULE_PRIORITY = 0`, `MAX_RULE_PRIORITY = 9999`, `priorityError` signal, `priorityErrorFor(effectNodeId)`, and `syncPriorityInput(effectNodeId, inputEl)`.
- Updated `updateEffectPriority()` to reject empty input, non-finite values, non-integers (`!Number.isInteger(parsed)`), and values outside `0–9999` without mutating document state, displaying `'Priority must be a whole number between 0 and 9999.'` for invalid/decimal/out-of-range input and `'Priority is required (enter 0–9999).'` for blank input.
- Cleared stale `priorityError` in `loadPreset()` and `removeNodes()` when the targeted node is removed.
- Wired `min="0" max="9999" step="1"`, `aria-invalid`, `aria-describedby`, `(blur)="syncPriorityInput(...)"`, and inline `role="alert"` error elements on both Inspector and Table priority inputs.
- Added `.vr-inline-err` and `[aria-invalid="true"]` error border rules in lazy `src/app/validation-rules/validation-rules.scss`.

## Patched Checks Confirmed
- `role="group"` present on `.vr-quick-examples` in `src/app/validation-rules/validation-rules.html`.
- `!Number.isInteger(parsed)` check present in `updateEffectPriority()` in `src/app/validation-rules/validation-rules.ts`, rejecting decimals with `'Priority must be a whole number between 0 and 9999.'`.

## Verification Results
- `npx stylelint "src/app/validation-rules/*.scss" --formatter=verbose`: **2 sources checked, 0 problems found (0 errors, 0 warnings)**
- `npx ng test --no-watch --include=src/app/validation-rules/validation-rules.spec.ts`: **17/17 passed** (1 test file passed)
- `npx ng test --no-watch --include=src/app/validation-rules/validation-rules-matrix.spec.ts`: **62/62 passed** (1 test file passed)
- `git diff --stat src/app/validation-rules/_vr-panels.scss`: `1 file changed, 35 insertions(+), 11 deletions(-)` — unchanged from pre-Wave-1 Phase 4 baseline (zero new Wave 1 edits).
- `git diff --stat -- src/app/validation-rules/validation-rules-export.util.ts src/app/validation-rules/validation-rules-import.util.ts package.json package-lock.json`: empty (untouched).

## Deviations from Plan
None - plan executed cleanly as written. All edits intentionally left uncommitted per execution instructions (`git add` / `git commit` not run).

## Threat Flag Check
No new security-relevant surface introduced outside the plan's `<threat_model>`. All chip/preview strings use Angular `{{ }}` interpolation only, and `regexPatternError` validates strictly via `isSafeRegexPattern` without executing regex matching.

## Self-Check: PASSED
- `src/app/validation-rules/validation-rules.ts` updated and verified by Vitest (17/17, 62/62)
- `src/app/validation-rules/validation-rules.html` updated and verified by Angular template compilation + Vitest
- `src/app/validation-rules/validation-rules.scss` updated and verified by Stylelint (0 errors, 0 warnings)
- `.planning/phases/05-targeted-validation-rule-designer-enhancements/05-01-SUMMARY.md` created
