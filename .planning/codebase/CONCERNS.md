---
last_mapped_commit: 4351be32433290b40cc7dfb06c8343b9ecd0159d
last_mapped_at: 2026-12-17
---
# Codebase Concerns

**Analysis Date:** 2026-12-17

## Tech Debt

**Very large feature modules:**
- Issue: Several single files combine UI state, parsing, rendering, persistence, and export logic at sizes that are difficult to review or safely change.
- Files: `src/app/validation-rules/validation-rules.ts`, `src/app/validation-rules/validation-rules.util.ts`, `src/app/validation-rules/validation-rules-export.util.ts`, `src/app/schema-designer/db-erd-designer.ts`, `src/app/svg-optimizer/svg-optimizer.ts`, `src/styles.scss`
- Impact: High merge-conflict risk, slow review, and changes can affect unrelated behavior with limited isolation.
- Fix approach: Extract domain models, state reducers/services, import/export adapters, and presentational components; preserve behavior with focused utility and component tests.

**Duplicated tool wiring and aliases:**
- Issue: `src/app/app.routes.ts` contains many aliases that load the same component, while tool metadata is separately maintained in the catalog and guides.
- Files: `src/app/app.routes.ts`, `src/app/shared/tool-catalog.ts`, `src/app/tool-guide/tool-guides.data.ts`
- Impact: New tools can become routable but undiscoverable, or acquire inconsistent labels, defaults, and persistence behavior.
- Fix approach: Define route aliases and catalog metadata from one typed registry and add a consistency test for every route/tool entry.

**Generated-output logic embedded in runtime utilities:**
- Issue: Code generators construct large source files with string templates and weak `any`-typed intermediate objects.
- Files: `src/app/api-client/api-client.util.ts`, `src/app/dotnet-tools/curl-client/curl-client.util.ts`, `src/app/svg-optimizer/svg-design-system.util.ts`
- Impact: Escaping, syntax, and target-language regressions are easy to introduce and are hard to detect from TypeScript compilation.
- Fix approach: Use typed intermediate representations, centralized escaping, golden fixtures, and compile/parse checks for generated targets.

## Known Bugs

**Test command contract is unclear:**
- Symptoms: `npm test -- --run --reporter=dot` forwards unsupported arguments to Angular's unit-test builder and exits with `Unknown arguments: run, reporter`.
- Files: `package.json`, `angular.json`
- Trigger: Running common Vitest-style CI/local flags through the documented `npm test` script.
- Workaround: Use Angular builder-supported flags or document a separate direct Vitest command; keep CI and README commands aligned.

**Service-worker cache can serve stale non-hashed requests:**
- Symptoms: The service worker returns cached assets before attempting the network, and cache failures can silently leave old resources active.
- Files: `public/sw.js`
- Trigger: A deployed build requests an unchanged URL for an asset or HTML fallback while an older cache remains available.
- Workaround: Clear site data or unregister the worker.

## Security Considerations

**Trusted HTML is applied to generated SVG:**
- Risk: `bypassSecurityTrustHtml` disables Angular sanitization; if SVG or QR markup ever includes untrusted input, script/event or unsafe URL content can become DOM XSS.
- Files: `src/app/war-room/war-room.ts`, `src/app/svg-optimizer/svg-design-system.util.ts`, `src/app/war-room/war-room.html`
- Current mitigation: Inputs are intended to be locally generated and Angular templates otherwise use normal bindings.
- Recommendations: Sanitize with an allowlist of SVG elements/attributes before trusting, avoid trust bypass for user-derived markup, and add malicious SVG/URL regression tests.

**Generated bookmarklet embeds interpolated URL text:**
- Risk: The sidecar bookmarklet is assembled as JavaScript source containing `embedUrl`; insufficient escaping could break out of the string or execute code when pasted into a browser.
- Files: `src/app/sidecar/sidecar.util.ts`
- Current mitigation: The feature is user-initiated and constructs a same-tool URL.
- Recommendations: Serialize all embedded values with `JSON.stringify`, constrain URL origins, and test quotes, backslashes, and hostile query strings.

**Sensitive data is retained in browser storage:**
- Risk: Tool drafts and workspace state can include JWTs, credentials, certificates, SQL, or incident data and persist in `localStorage`, readable by any script running on the origin.
- Files: `src/app/shared/app-preferences.ts`, `src/app/shared/tool-handoff.ts`, `src/app/timestamp/timestamp.ts`, `src/app/svg-optimizer/svg-optimizer.ts`, `src/app/data-shield/data-shield.ts`
- Current mitigation: Users can clear drafts through application controls; storage access is guarded for SSR/restricted contexts.
- Recommendations: Make sensitive-draft persistence opt-in, show retention scope, add expiry/size limits, and provide one authoritative purge path.

## Performance Bottlenecks

**Large client bundle and eager static data:**
- Problem: Large catalogs, guides, stylesheets, and validation definitions are imported into browser features, increasing parse/memory cost even when a user opens one tool.
- Files: `src/app/shared/tool-catalog.ts`, `src/app/tool-guide/tool-guides.data.ts`, `src/app/validation-rules/validation-rules*.{ts,html}`, `src/styles.scss`
- Cause: Large data and UI surfaces are maintained in source modules and loaded with feature components.
- Improvement path: Split data by route/tool, lazy-load heavy definitions, measure production bundle budgets, and move static content to optimized assets where appropriate.

**Repeated parsing on the main thread:**
- Problem: JSON/YAML/SQL/SVG and diff operations can process large pasted documents synchronously.
- Files: `src/app/diff-viewer/diff-viewer.util.ts`, `src/app/sql-tools/sql-formatter.util.ts`, `src/app/svg-optimizer/svg-optimizer.util.ts`, `src/app/validation-rules/validation-rules.util.ts`
- Cause: Only selected features use workers; synchronous utility calls remain on keystroke or action paths.
- Improvement path: Add input-size thresholds, debounce expensive updates, and move CPU-heavy parsing/formatting to dedicated workers with cancellation.

## Fragile Areas

**Global document listeners and timers:**
- Files: `src/app/app.ts`, `src/app/shared/context-menu.service.ts`, `src/app/shared/editor-assist.directive.ts`, `src/app/diff-viewer/diff-viewer.ts`
- Why fragile: Global listeners, focus restoration, and multiple `setTimeout` callbacks coordinate UI state outside Angular's normal component tree.
- Safe modification: Centralize listener registration through `DestroyRef`, cancel timers on teardown, and add navigation/repeated-open tests.
- Test coverage: Existing tests cover selected menu interactions, but timer races and teardown across route changes are not evident.

**Browser-only APIs mixed with SSR-capable app:**
- Files: `src/app/app.ts`, `src/app/shared/monaco-loader.service.ts`, `src/app/war-room/war-room.ts`, `src/app/sidecar/sidecar.util.ts`
- Why fragile: `document`, `window`, BroadcastChannel, WebRTC, clipboard, and Monaco paths require browser feature checks while the project also has `src/server.ts` SSR entry points.
- Safe modification: Gate browser APIs behind platform checks/services and test SSR rendering plus restricted-browser fallbacks.
- Test coverage: Unit tests mock some storage/document APIs, but broad SSR and browser-capability matrix coverage is not evident.

**WebRTC/QR collaboration protocol:**
- Files: `src/app/war-room/war-room.ts`, `src/app/war-room/war-room.util.ts`
- Why fragile: Signaling, chunked QR payloads, BroadcastChannel fallback, Lamport state, and peer cleanup are coupled in one feature.
- Safe modification: Version and validate wire packets, isolate transport adapters, and test reconnect, malformed packets, stale peers, and cleanup.
- Test coverage: No focused `war-room` protocol test was found in the inspected source list.

## Scaling Limits

**LocalStorage draft capacity:**
- Current capacity: Browser origin storage quota and synchronous string serialization.
- Limit: Large editor contents or many tool drafts can exceed quota or block the main thread; failures may be swallowed by defensive catches.
- Scaling path: Enforce per-draft byte limits, evict by age, move large drafts to IndexedDB, and surface persistence errors.

**In-memory collaboration state:**
- Current capacity: Room state and peer lists live in each tab's memory and BroadcastChannel/WebRTC messages.
- Limit: No server durability, authentication, authorization, or multi-device discovery; peers disappear on reload and hostile room codes can be joined.
- Scaling path: Add an authenticated signaling/persistence service only if cross-device or durable collaboration is required.

## Dependencies at Risk

**Rapidly moving Angular/TypeScript toolchain:**
- Risk: Angular 22, TypeScript 6, Vitest 4, and related build tooling are pinned to current major lines with caret ranges for many packages.
- Impact: Minor installs can change compiler/test behavior; unsupported CLI flags and SSR/browser integration regressions can surface unexpectedly.
- Migration plan: Pin reproducible versions with lockfile verification in CI, run build/test/style checks on upgrades, and document supported Node/npm versions.

## Missing Critical Features

**No visible security headers/CSP policy:**
- Problem: The Express SSR server serves the application without explicit security headers or a CSP policy.
- Blocks: Defense-in-depth against XSS and unsafe third-party/resource injection, especially for trusted SVG and bookmarklet features.

## Test Coverage Gaps

**SSR and security-sensitive rendering:**
- What's not tested: SSR execution of browser-only paths, sanitization boundaries, bookmarklet escaping, service-worker update/cache behavior.
- Files: `src/server.ts`, `src/app/war-room/war-room.ts`, `src/app/sidecar/sidecar.util.ts`, `public/sw.js`
- Risk: Browser-only regressions or unsafe generated markup can ship while unit tests remain green.
- Priority: High

**Large-tool integration behavior:**
- What's not tested: End-to-end flows across the validation-rules, SVG optimizer, schema designer, and War Room features under large inputs.
- Files: `src/app/validation-rules/`, `src/app/svg-optimizer/`, `src/app/schema-designer/`, `src/app/war-room/`
- Risk: Performance, memory, teardown, and export regressions are likely to evade narrow utility tests.
- Priority: Medium

---

*Concerns audit: 2026-12-17*
