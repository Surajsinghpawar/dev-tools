# Developer Toolbox Improvement Roadmap

This roadmap turns the toolbox review into an ordered implementation plan. The app already has several foundations in place: local-only processing, shared tool guides, tool search and payload detection, related-tool navigation, cross-tool handoff, saved recipes, history, and accessible shared components. Work should extend those foundations instead of duplicating them.

## Delivered improvements

- First-visit guides open on a user's first visit to any catalog tool, controlled by the existing preference. Guides include a shared recovery hint.
- Audited editor and result empty states. Added direct sample actions to the timestamp and SVG optimizer states that previously only described the next step or pointed users elsewhere.
- Most editor panels already expose a working `Try sample` action, and most result empty states already provide a sample button; keep these patterns consistent as tools evolve.
- JSON Clean now previews the paths and value types it removes. JSON-to-model and DDL-to-model outputs identify the generated filename and explain the limits of sample inference or vendor-specific mapping. SQL dialect output labels cross-dialect conversion as rule-based and review-required.
- Diff Viewer now offers an RFC 6902 JSON Patch copy option for valid JSON comparisons, alongside its existing unified diff patch. It escapes JSON Pointer path tokens and replaces changed arrays atomically.
- JSON Schema validation now resolves the root pointer (`#`), nested object pointers, and pointers through array entries; unresolved or unsupported refs explain the supported format and how to fix the pointer.
- JSON Schema Validator shows the declared draft and warns after validation when a different or unknown draft URI is declared; Draft-07 and 2020-12 are labeled as supported subsets.
- JSON/CSV → SQL now adds a generation review summary with operation, target dialect, detected input format, row/column counts, table, and mode-specific notes about inferred DDL, match keys, upsert constraints, NULL conversion, and transaction handling.

## Product goals

1. Help a first-time user get a useful result without reading documentation.
2. Make outputs predictable, inspectable, reversible, and easy to move to another tool.
3. Make every conversion's assumptions and limitations visible.
4. Keep payload processing local and keep large-input work responsive.
5. Prioritize improvements using task completion, error recovery, accessibility, and user feedback.

## Shared work for every tool

### P0 — Consistent first-use and recovery

- Add a compact example action to every tool guide, with an example input and expected result where the tool has text input/output.
- Provide a clear empty state with the next action (paste, type, load example, or choose a file).
- Normalize parsing and validation errors: human-readable message, location when available, and a focused recovery suggestion.
- Preserve input on errors and make reset/restore actions explicit.
- Keep Copy, Download, Share, and Send-To behavior and labels consistent.

### P1 — Confidence and accessibility

- Show conversion warnings and assumptions next to generated output; distinguish warnings from failures.
- Where practical, provide before/after summaries and a one-click way to compare or restore.
- Audit keyboard navigation, focus order, accessible names, status announcements, contrast, reduced motion, and narrow-screen layouts.
- Standardize loading, empty, success, warning, and error states.

### P2 — Discovery and workflow

- Improve search synonyms and task-oriented examples based on actual user phrasing.
- Add curated workflow recipes that connect tools, with clear step outputs and per-step errors.
- Make related-tool recommendations explain why a destination is relevant and what format will be handed off.
- Add lightweight local usage signals (favorites, recents, recipe use, optional feedback) to guide prioritization; do not collect payload contents.

## Tool-group feature backlog

### JSON & data

- Key Converter: configurable acronym/digit boundaries, collision detection, and preview of renamed paths.
- Diff Viewer: selectable JSON paths, patch export, clearer array matching, and a summary of added/removed/changed values.
- Schema Validator and Designer: more copy-ready examples, schema draft selection, clearer `$ref` diagnostics, and sample generation from constraints.
- JSON Models: namespace/module and nullability presets, naming controls, and editable file previews for generated projects.
- Clean/Flatten and YAML/CSV/XML: preview destructive cleanup, custom separators and quoting, CSV column/type preview, and round-trip warnings.
- JSONPath/XPath: result count, matched paths, empty-result guidance, and saved query snippets.
- Mock Data: reproducible seed, field-level generators, relationships, and export preview.
- Markup Formatter: explicit language mode, format options, and parse location diagnostics.

### SQL & databases

- SQL Formatter/Linter: selectable style profiles, rule explanations, and safe autofix previews.
- SQL generators and binders: preview generated statements, make dialect and parameter assumptions visible, and warn on lossy conversions.
- Schema Designer / DDL Model: validate unsupported constructs before export and show a generated-file or generated-DDL preview.
- SQL Playground: more built-in datasets and exercises, query execution limits, and clearer result/error states.
- SQL Plan and Advisor: explain each finding with evidence and confidence; let users copy findings individually.
- Connection Strings: mask credentials by default and add show/hide controls to every rendered form.

### Security & encoding

- JWT: add claim timeline and explicit distinction between decoding and signature verification.
- Encode/Hash: batch mode, drag/drop files where supported, and output format presets.
- Certificate Inspector: validity timeline, chain context where available, and exportable summary.
- TOTP: improve setup/import/export guidance and clearly label local secret handling.
- Password Tool: passphrase generation, policy checks, and clear entropy estimates with their assumptions.

### Text & markup

- Regex: common patterns, replace preview, match-group inspection, and plain-language explanations for supported syntax.
- Text Formatter/Case/Counter: saveable presets and configurable counting/line-ending rules.
- Markdown Preview: export controls and a side-by-side source/preview layout that works on mobile.
- Lorem: sentence/paragraph controls and output-format options.

### Angular / .NET / Java

- Add framework/runtime presets and explicit controls for namespaces, nullability, naming, async patterns, and validation style.
- Show generated files and assumptions before ZIP export; let users copy individual files.
- Add representative examples for API client, endpoint, form, DTO validation, and config conversion tools.
- Improve date-format guidance with concrete input/output examples and timezone caveats.
- Expand Java/Spring generation options while preserving existing C# and Angular paths.

### Utilities

- Query strings, UUIDs, timestamps, CRON, CIDR, numeric conversion, SemVer, and HTTP reference: add focused examples and copy-ready representations.
- CRON: show upcoming run times and timezone context.
- Color/Contrast and CSS/SVG: support reusable local palettes/tokens and accessible contrast summaries.
- Compose/Kubernetes validation: explain each check and separate correctness errors from recommendations.
- QR: show encoded content summary and provide print-friendly export settings.

### Workflow and advanced tools

- X-Ray: make each decoding step inspectable and let users copy a selected layer.
- Node Pipeline: templates, per-node diagnostics, and recipe export/import.
- War Room: make peer connection state and sync status explicit; provide a reconnect path.
- WebMCP: document each exposed operation's input/output schema and show validation errors before invocation.
- Time-Travel: filters, clearer snapshot provenance, and a preview before restoring.
- Validation Rules: show a human-readable explanation of the evaluated rule path and conflicting effects.
- Mock API: scenario presets, deterministic responses, and clearer route matching diagnostics.
- Contract Diff: severity rationale and migration preview per breaking change.
- Data Shield: field-level masking preview and deterministic seed controls.
- Sidecar: validate each host scaffold and show required permissions/configuration before export.

## Delivery sequence and acceptance criteria

### Phase 1 — Shared UX foundation

Audit existing guides, empty states, errors, output actions, keyboard support, and mobile behavior. Reuse existing shared shell and output components. Acceptance: every catalog tool has a usable first action; common errors preserve input and identify a recovery action; core workflows work by keyboard.

### Phase 2 — High-use conversion paths

Improve JSON/data, SQL, and code-generation previews and warnings. Acceptance: each generated result identifies its target format/dialect; destructive or lossy actions are previewable; Send-To passes the expected format.

### Phase 3 — Advanced workbenches

Improve pipeline, mock API, contract diff, data shield, schema designers, SQL advisor/plan, and collaboration states. Acceptance: each step/finding has a visible status and actionable explanation; saved artifacts can be exported/imported where appropriate.

### Phase 4 — Prioritize by evidence

Use local aggregate signals and opt-in feedback to select follow-up work. Do not record or transmit user payloads. Acceptance: the team can rank work by tool usage and friction without collecting content.

## Implementation notes

- Keep transformations deterministic and client-side; add tests for pure utility behavior when implementing changes.
- Prefer shared components and guide metadata over one-off UI patterns.
- Preserve the existing local-only privacy promise. Any feature that would send payloads off-device is out of scope unless the product privacy model changes explicitly.
- Ship improvements in small batches, updating the changelog and UI audit checklist with each batch.
