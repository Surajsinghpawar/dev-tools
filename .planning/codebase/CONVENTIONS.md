---
last_mapped_commit: 4351be32433290b40cc7dfb06c8343b9ecd0159d
last_mapped_at: 2026-12-17
---
# Coding Conventions

**Analysis Date:** 2026-12-17

## Naming Patterns

**Files:**
- Feature folders use kebab-case (`src/app/json-converter/`, `src/app/color-contrast/`). Components and utilities use matching names with `.ts`, `.html`, `.scss`, and optional `.spec.ts` suffixes.

**Functions:**
- Use camelCase for functions and methods (`convertJsonKeys`, `parseIgnoreList` in `src/app/json-converter/json-converter.util.ts`). Prefer verb-led names and explicit return types for exported APIs.

**Variables:**
- Use camelCase; constants use UPPER_SNAKE_CASE (`KNOWN_ACRONYMS`, `WORKER_THRESHOLD_CHARS`). Signals and computed values are named as nouns or state descriptions (`isDark`, `filteredGroups`) in `src/app/app.ts`.

**Types:**
- Use PascalCase for classes, interfaces, and type aliases (`KeyConversionResult`, `ApiTarget`, `JsonConverter`). Discriminated unions and string-literal unions are preferred for finite modes.

## Code Style

**Formatting:**
- Prettier is configured in `.prettierrc` with 100-column width, single quotes, and Angular parsing for HTML. Keep trailing commas and multiline object literals consistent with formatted existing files.

**Linting:**
- SCSS is checked with `.stylelintrc.json` via `npm run lint:styles`. Use design-token custom properties from `src/_tokens.scss`; avoid literal hex/rgb/hsl colors and font sizes below 12px.
- No TypeScript ESLint configuration is present; rely on TypeScript compiler checks and Prettier formatting.

## Import Organization

**Order:**
1. Angular and third-party imports.
2. Local feature/component imports.
3. Type-only imports where useful.

Imports are generally grouped by purpose rather than enforced by an automated sorter, as shown in `src/app/app.ts`.

**Path Aliases:**
- No custom path aliases are detected. Use relative imports such as `../shared/...` and `./feature.util`.

## Error Handling

**Patterns:**
- Pure utilities return structured results or nullable values for expected invalid input (`parseJsonWithLocation`, `parseChmodOctal`). UI code reports recoverable failures through component state and user-facing notes. Browser/optional integrations are guarded with `try/catch` and warnings, as in `src/app/app.ts` Teams initialization.
- Narrow unknown errors before use; preserve success/error discriminants (`{ ok: true } | { ok: false }`) in parsing utilities.

## Logging

**Framework:** console (`console.warn`/`console.error`) is used for optional integration failures and diagnostics; no logging package is present.

**Patterns:**
- Log only exceptional integration/runtime conditions, not normal transformations. Keep user-visible status in signals/component state instead.

## Comments

**When to Comment:**
- Comment non-obvious parsing, browser compatibility, worker, and protocol behavior. Most straightforward functions are self-documenting and do not use explanatory comments.

**JSDoc/TSDoc:**
- Formal JSDoc is uncommon. Prefer clear exported names, interfaces, and literal types; add a focused comment for tricky algorithms such as the escaped-input handling in `src/app/xray-paste/xray.util.ts`.

## Function Design

**Size:** Keep pure transformations in `*.util.ts`; larger domain utilities may contain private helpers and staged parsing (for example `src/app/data-shield/data-shield.util.ts`). Keep Angular components responsible for orchestration and presentation.

**Parameters:** Use typed option objects for multi-option operations (`convertJsonKeys`, `scrubPayload`) and defaults for optional behavior.

**Return Values:** Prefer immutable/plain data objects, arrays, and explicit result unions. Avoid throwing for expected user input errors; return diagnostics or `null`.

## Module Design

**Exports:** Export public types and utility functions from feature utility modules; keep implementation helpers private. Standalone Angular components export one feature class per component file.

**Barrel Files:** No broad barrel convention is detected; import directly from the owning feature/shared file.

---

*Convention analysis: 2026-12-17*
