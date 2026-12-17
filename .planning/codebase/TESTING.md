---
last_mapped_commit: 4351be32433290b40cc7dfb06c8343b9ecd0159d
last_mapped_at: 2026-12-17
---
# Testing Patterns

**Analysis Date:** 2026-12-17

## Test Framework

**Runner:**
- Angular CLI unit-test builder (`angular.json`) with Vitest globals configured through `tsconfig.spec.json`.
- Config: `angular.json`, `tsconfig.spec.json`; no standalone `vitest.config.*` or Jest config detected.

**Assertion Library:**
- Vitest `describe`, `it`, `expect`, lifecycle hooks, spies, and async helpers.

**Run Commands:**
```bash
npm test                 # Angular unit-test builder
npm run lint:styles      # SCSS lint checks
npm run ui:check         # style lint plus strict UI audit
```

## Test File Organization

**Location:**
- Tests are co-located under `src/app`, beside the feature or shared module they exercise.

**Naming:**
- Files use `<feature>.spec.ts`, `<feature>.util.spec.ts`, or focused names such as `syntax-highlight.pipe.spec.ts`.

**Structure:**
```text
src/app/<feature>/<feature>.spec.ts
src/app/<feature>/<feature>.util.spec.ts
src/app/shared/<service-or-concern>.spec.ts
```

## Test Structure

**Suite Organization:**
```typescript
describe('Key Converter utilities', () => {
  it('supports all 8 case modes', () => {
    expect(transformKey('first_name', 'pascal', 'normalize')).toBe('FirstName');
  });
});
```

**Patterns:**
- Group tests by feature behavior, with descriptive human-readable suite/test names. Pure utilities are tested directly with table-like examples and edge cases.
- Angular standalone components use `TestBed.configureTestingModule({ imports: [Component], providers: [...] })`, then `TestBed.createComponent`, `fixture.detectChanges()`, and DOM/state assertions (`src/app/app.spec.ts`).
- Shared TestBed state is explicitly cleaned for context-menu scenarios (`afterEach` in `src/app/shared/context-menu.spec.ts`); some suites reset TestBed before reconfiguration (`src/app/schema-designer/schema-designer.spec.ts`).

## Mocking

**Framework:** Vitest `vi` APIs.

**Patterns:**
```typescript
const navSpy = vi.spyOn(router, 'navigate');
const subSpy = vi.fn();
expect(navSpy).toHaveBeenCalled();
```

**What to Mock:**
- Mock browser/service side effects such as `window.postMessage`, router navigation, and callback handlers. Use project worker clients with fallback behavior for worker tests (`src/app/shared/workers.spec.ts`).

**What NOT to Mock:**
- Keep pure transformation, parsing, validation, and format-generation utilities real; tests in `src/app/*/*.util.spec.ts` assert their actual outputs.

## Fixtures and Factories

**Test Data:**
- Fixtures are generally inline constants and generated arrays inside specs (for example `DEFAULT_OPTS` and 2,000-item input in `src/app/json-converter/json-converter.util.spec.ts`). Reusable domain presets are imported from production utility modules.

**Location:**
- No dedicated test-fixture directory is detected.

## Coverage

**Requirements:** No numeric coverage threshold or coverage script is configured. Broad utility coverage is intentionally collected in `src/app/utils-coverage.spec.ts`.

**View Coverage:** No repository command is configured; use the underlying Vitest/Angular tooling if coverage reporting is needed.

## Test Types

**Unit Tests:**
- Extensive pure-function tests cover parsers, converters, serializers, validators, diff engines, and worker fallback clients.

**Integration Tests:**
- Angular component/service integration is exercised through TestBed, injected services, router providers, signals, and rendered DOM across feature specs such as `src/app/schema-designer/schema-designer.spec.ts`.

**E2E Tests:**
- No end-to-end test suite is detected. `scripts/ui-audit.mjs` provides a separate UI/static audit path.

## Common Patterns

**Async Testing:**
```typescript
const result = await runConversionAsync(raw, items, options);
await vi.waitFor(() => expect(condition).toBe(true));
```

Use `async` tests for TestBed compilation and worker/service promises; use `vi.waitFor` for eventual event-driven state.

**Error Testing:**
- Assert discriminated error results and diagnostic fields rather than expecting exceptions (`parseJsonWithLocation` in `src/app/json-converter/json-converter.util.spec.ts`). Test malformed input, collisions, empty values, boundaries, and fallback paths explicitly.

---

*Testing analysis: 2026-12-17*
