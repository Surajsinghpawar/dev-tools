# Dev Tools — Living Tool Reference (`TOOLS.md`)

> **Maintenance Rule:** When working on **any** tool, open its section below first to jump directly to the exact files, entry points, storage keys, and known quirks — **do not scan the whole repository**. After modifying, adding, or removing a tool's features, files, routes, shortcuts, or bugs, **update that tool's entry in this file** (and keep the `Last updated` line or bug status accurate).

**Last full source audit:** 2026-12-20 · **Catalog count:** 80 tools across 6 categories (100% client-side, Angular 22 standalone + signals + `OnPush`, Vitest)

**Related docs:** [ARCHITECTURE.md](./ARCHITECTURE.md) · [src/app/shared/tool-catalog.ts](./src/app/shared/tool-catalog.ts) · [src/app/app.routes.ts](./src/app/app.routes.ts) · [src/app/tool-guide/tool-guides.data.ts](./src/app/tool-guide/tool-guides.data.ts)

---

## Quick Jump Index

| Category | Count | Tools (route) |
|---|---|---|
| [JSON & Data](#json--data-17-tools) | 17 | [`/converter`](#key-converter-converter) · [`/diff`](#diff-viewer-diff-alias-text-diff) · [`/schema`](#json-schema-validator-schema-alias-json-schema) · [`/json-schema-designer`](#json-schema-designer-json-schema-designer) · [`/json-models`](#json--typescript--c--java-json-models-aliases-ts-csharp-java-entity) · [`/clean`](#clean--format-json-clean) · [`/flatten`](#flatten--unflatten-json-flatten) · [`/yaml`](#yaml--json-yaml) · [`/csv-xml`](#csv--xml--json-csv-xml) · [`/jsonpath`](#jsonpath-query-tester-jsonpath) · [`/mock-data`](#mock-data-generator-mock-data) · [`/markup-formatter`](#xml--html--css-formatter-markup-formatter) · [`/xpath-tester`](#xpath-query-tester-xpath-tester) · [`/node-pipeline`](#visual-node-pipeline-node-pipeline) · [`/validation-rules`](#validation-rule-designer-validation-rules) · [`/contract-diff`](#contract-diff-auditor-contract-diff) · [`/graphql-studio`](#graphql-studio-graphql-studio) |
| [SQL & Databases](#sql--databases-16-tools) | 16 | [`/schema-designer`](#database-schema-designer-schema-designer) · [`/sql-formatter`](#sql-formatter--linter-sql-formatter) · [`/sql-in`](#sql-in-clause-builder-sql-in) · [`/sql-insert`](#json--csv--sql--ddl-sql-insert) · [`/sql-ddl-model`](#ddl--c--typescript--java-sql-ddl-model) · [`/sql-params`](#sql-parameter-binder-sql-params) · [`/sql-conn`](#connection-string-builder-sql-conn) · [`/sql-dialect`](#sql-dialect-converter-sql-dialect) · [`/sql-sp-dapper`](#stored-procedure--c-dapper-sql-sp-dapper) · [`/sql-type-mapper`](#sql-data-type-mapper-sql-type-mapper) · [`/sql-cheatsheet`](#sql-dialect-cheat-sheet-sql-cheatsheet) · [`/sql-plan`](#execution-plan-viewer-sqlplan-sql-plan) · [`/sql-sp-crud`](#stored-proc-crud-generator-sql-sp-crud) · [`/sql-playground`](#in-browser-sql-playground-sql-playground) · [`/sql-advisor`](#sql-index-advisor--proc-linter-sql-advisor) · [`/migration-lint`](#database-migration-risk-checker-migration-lint) |
| [Security & Encoding](#security--encoding-7-tools) | 7 | [`/jwt`](#jwt-decoder--signer-jwt) · [`/encode`](#encode--decode-encode-aliases-base64-url-encode-html-entities) · [`/hash`](#hash--checksum-hash) · [`/cert-decoder`](#x509-certificate-inspector-cert-decoder) · [`/totp`](#totp-authenticator--2fa-totp) · [`/password-tool`](#password--entropy-tool-password-tool) · [`/chmod`](#unix-chmod-calculator-chmod) |
| [Text](#text-6-tools) | 6 | [`/text-format`](#text--line-formatter-text-format-alias-line-transformer) · [`/text-case`](#text-case-converter-text-case) · [`/regex`](#regex-tester-regex) · [`/lorem`](#lorem-ipsum-generator-lorem) · [`/text-counter`](#word-char--byte-counter-text-counter) · [`/markdown-preview`](#markdown-preview--html-markdown-preview) |
| [Angular / .NET / Java](#angular--net--java-13-tools) | 13 | [`/csharp-ts`](#c-class--typescript-interface-csharp-ts) · [`/enum-converter`](#enum--typescript-options-enum-converter) · [`/ng-form`](#angular-reactive-form-generator-ng-form) · [`/api-client`](#curl--openapi--client-code-api-client) · [`/config-env`](#config--env--yaml-config-env) · [`/log-unescape`](#log--stack-trace-unescaper-log-unescape) · [`/maven-gradle`](#maven--gradle-converter-maven-gradle) · [`/dto-validator`](#dto--fluentvalidation--dataannotations-dto-validator) · [`/dotnet-endpoints`](#net-minimal-api--controller-scaffolder-dotnet-endpoints) · [`/date-format-tester`](#net--angular-date-format-tester-date-format-tester) · [`/ng-service-gen`](#c-controller--angular-httpclient-ng-service-gen) · [`/fullstack-slice`](#full-stack-slice-generator-zip-fullstack-slice) · [`/linq-sql`](#ef-core--linq--sql-helper-linq-sql) |
| [Utilities](#utilities-21-tools) | 21 | [`/query-string`](#url--query-string--json-query-string) · [`/uuid`](#uuid--token-generator-uuid) · [`/timestamp`](#timestamp-converter-timestamp) · [`/cron`](#cron-schedule-parser-cron) · [`/cidr`](#cidr--ip-subnet-calculator-cidr) · [`/color-contrast`](#color--contrast-checker-color-contrast) · [`/number-byte-converter`](#number-base--byte-size-converter-number-byte-converter) · [`/http-reference`](#http-status--header-reference-http-reference) · [`/semver`](#semver-comparer--range-tester-semver) · [`/k8s-compose-validator`](#docker-compose--k8s-validator-k8s-compose-validator) · [`/qr-generator`](#qr-code-generator-svg-qr-generator) · [`/css-studio`](#css-token--gradient-studio-css-studio) · [`/svg-optimizer`](#svg-editor--token-studio-svg-optimizer-alias-svg-editor) · [`/xray`](#x-ray-omni-paste-xray) · [`/war-room`](#zero-server-p2p-war-room-war-room) · [`/webmcp`](#webmcp-agent-bridge-webmcp) · [`/time-travel`](#time-travel-history-time-travel) · [`/mock-api`](#har--mock-api-studio-mock-api) · [`/data-shield`](#pii-scrubber--seed-factory-data-shield) · [`/sidecar`](#embeddable-swiss-army-sidecar-sidecar) · [`/git-studio`](#git-command--gitignore-builder-git-studio) |

Also see: [Shared SQL Infrastructure](#shared-sql-infrastructure) · [Core Shell & Shared Modules](#core-shell--shared-modules) · [Known Bugs Found in 2026-12-20 Audit](#known-bugs-found-in-2026-12-20-audit) · [Conventions & Budgets](#conventions--budgets)

---

## Known Bugs Found in 2026-12-20 Audit

Quick list of real bugs spotted during source review (fix when touching those tools, then remove from this list):

| Severity | Tool / File | Bug |
|---|---|---|
| — | *(None open)* | All bugs found in the 2026-12-20 audit have been resolved. |

*(Resolved 2026-12-20: `svg-optimizer` recursive deselect, `contract-diff`/`data-shield`/`sidecar`/`sql-advisor` swapped `downloadTextFile` args, `chmod` octal `umask`, `sql-playground` `RIGHT JOIN`, `http-reference` literal `\n`, `markdown-preview` inline span parity, `sql-params`/`config-env`/`maven-gradle`/`ng-form` download & clear fixes, `json-models` `buildShareUrl()`, `tools-hub` `workflowTier` default, `password-tool` passphrase word count, `sql-dialect` `convertTopLimit` string/comment masking, and shared `isSafeRegexPattern()` ReDoS guard in `jsonpath` & `node-pipeline`.)*

---

## JSON & Data (17 tools)

### Key Converter (`/converter`)
- **What it does:** Converts JSON object keys across 8 casing styles recursively or at top level, with acronym preservation, collision detection, syntax-highlighted editing, and Web Worker offloading for large payloads.
- **Features:**
  - 8 casing modes: `pascal`, `camel`, `snake`, `upper_snake`, `kebab`, `train`, `dot`, `title`
  - Options: Depth (`deep` vs top-level), Acronyms (`preserve` using 40+ `KNOWN_ACRONYMS` / mixed-case runs vs `normalize`), Indent (`2` | `4`), comma/space-separated `Ignore keys`
  - Output views: syntax-highlighted `code` (highlights renamed keys `.json-key-renamed`) and collapsible `tree` (`app-json-tree`)
  - Diagnostics: `Ln/Col` parse errors (`parseJsonWithLocation`), relaxed JSON repair (`fixJson` / `repairRelaxedJson`), collision banner (first 3 inline + overflow), renamed/ignored key counts
  - Actions: paste, drop/upload (`.json,.txt`), format input, Output → Input swap, Copy (original/converted/minified), download `converted.json`, share URL (`buildShareUrl`), Send-To (8 targets)
  - Command palette: switch camel/snake/pascal, toggle tree/code, swap output→input, load example
- **Files:** `json-converter/json-converter.ts`, `json-converter/json-converter.html`, `json-converter/json-converter.scss`, `json-converter/json-converter.util.ts`, `json-converter/json-converter-worker.ts`, `json-converter/json-converter.spec.ts`, `json-converter/json-converter.util.spec.ts`
- **Key entry points:** `JsonConverter` (`caseMode`, `deep`, `acronymMode`, `ignoreKeysInput`, `indent`, `viewMode`, `originalJson`, `convertedJson`, `collisions`, `renamedKeyFlags`, `usedWorker`, `workerBusy`; `applyJsonString()`, `fixJson()`, `formatJson()`, `swapToInput()`, `copyMinified()`, `download()`, `share()`). Utils: `transformKey()`, `convertJsonKeys()`, `splitKeyWords()`, `parseIgnoreList()`, `runConversionAsync()`. Draft key: `dev-tools-draft:converter`. Shared deps: `shared/text-metrics.util.ts`, `shared/json-tree.ts`, `syntax-highlight/`. **Quirks:** Inline `Blob` Web Worker (`WORKER_SCRIPT`, duplicates key-transform logic) triggers at `WORKER_THRESHOLD_CHARS = 40_000`.

### Diff Viewer (`/diff`, alias `/text-diff`)
- **What it does:** Compares two JSON payloads or plain text inputs structurally, line-by-line, side-by-side, or via Monaco IDE Diff with intraline token highlighting and RFC 6902 JSON Patch generation.
- **Features:**
  - Modes: `/diff` (`json`), `/text-diff` (`text`); switchable at runtime
  - 4 views: `line` (unified), `side` (split), `table` (JSON Key Diff Table with type-change badges), `monaco` (VS Code Monaco diff, side-by-side/unified toggle); optional Monaco inputs (`useMonacoInputs`)
  - JSON compare rules: `sortKeys`, `ignoreArrayOrder`, `showTypeChanges`, `ignoreKeys` (dot paths / `$.` prefix), `numberTolerance`; lossless AST preserves raw number tokens (e.g. `91.0` vs `91`)
  - Text compare rules: `ignoreCase`, `ignoreWhitespace`, `ignoreBlankLines`; auto-detects syntax highlight language (`json`, `xml`, `sql`, `csharp`, `typescript`, `java`, `yaml`, `properties`, `text`)
  - Navigation/history: Prev/Next change jump, collapse unchanged hunks (≥8 lines, 3 context lines), synced A↔B scrolling, resizable editor height (`140–580px`), sequential `Paste A → B` (10s timeout), Swap A↔B, 40-step Undo/Redo (`DesignerHistory`)
  - Table row context menu: Copy Key Path, Original/Modified Value, RFC 6902 op, Row Summary, Ignore Key, Accept (`B → A`), Revert (`A → B`), Send-To, Undo
  - Exports/import: Copy Diff / Changes Only / Unified Patch / RFC 6902 JSON Patch, download `changes.diff`, upload/drop (`.json,.txt,.log,.sql,.xml,.yaml,.yml`), share URL
  - Shortcuts: `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Shift+Z` / `Ctrl/Cmd+Y` redo (outside inputs); palette actions for modes, views, swap, undo/redo
- **Files:** `diff-viewer/diff-viewer.ts`, `diff-viewer/diff-viewer.html`, `diff-viewer/diff-viewer.scss`, `diff-viewer/diff-viewer.util.ts`, `diff-viewer/diff-core.util.ts`, `diff-viewer/line-diff.util.ts`, `diff-viewer/diff-viewer.worker.ts`, `diff-viewer/diff-viewer-bg.worker.ts`, `diff-viewer/diff-viewer.util.spec.ts`
- **Key entry points:** `DiffViewerTool` (`mode`, `leftRaw`, `rightRaw`, `viewMode`, `useMonacoInputs`, `monacoSideBySide`, `showSame`, `sortKeys`, `syncScroll`, `showTypeChanges`, `ignoreArrayOrder`, `ignoreKeysInput`, `toleranceInput`, `ignoreCase`, `ignoreWhitespace`, `ignoreBlankLines`, `diffBusy`, `expandedHunks`, `activeChangeIdx`). Utils: `parseLosslessJson()`, `formatLosslessNode()`, `prepareAstPair()`, `diffAstObjects()`, `computeIntralineChangeMask()`, `detectDiffSyntaxLanguage()`, `enrichDiffLines()`, `collapseUnchangedRuns()`, `buildUnifiedPatch()`, `buildJsonPatchOperations()`, `diffRowToJsonPatchOp()`, `applyDiffValueToJson()`, `computeTextDiffWithOptions()`, `computeLineDiff()`, `createDiffWorkerClient()`. Draft key: `dev-tools-draft:diff`. **Quirks:** Module Web Worker (`diff-viewer-bg.worker.ts`) triggers at `DIFF_WORKER_CHAR_THRESHOLD = 10_000`; LCS DP capped at `MAX_DP_CELLS = 2_000_000` (64-line sliding fallback); intraline mask skipped if `a.length * b.length > 25_000`; `buildJsonPatchOperations()` replaces arrays atomically.

### JSON Schema Validator (`/schema`, alias `/json-schema`)
- **What it does:** Validates JSON payloads offline against a practical Draft-07 / Draft 2020-12 JSON Schema subset or infers a starter Draft 2020-12 schema from sample JSON.
- **Features:**
  - Dual `contenteditable` JSON editors (Data & Schema) with syntax highlighting, `Ln/Col` error reporting, Format, and relaxed-JSON Fix (`tryFixRelaxedJson`)
  - Keywords: local JSON Pointer `$ref` (`#`, `#/$defs/...`, `#/definitions/...`, `~0`/`~1`, max depth `32`), `const`, `enum`, `type` (single/union), `minLength`/`maxLength`/`pattern`/`format` (`email`, `uuid`, `date`, `date-time`, `ipv4`, `uri`), `minimum`/`exclusiveMinimum`/`maximum`/`exclusiveMaximum`/`multipleOf`, `minItems`/`maxItems`/`uniqueItems`/`prefixItems`/`items`/`additionalItems`, `minProperties`/`maxProperties`/`required`/`properties`/`additionalProperties`, `not`/`allOf`/`anyOf`/`oneOf`
  - Draft detection badge (`Draft 2020-12 · subset`, `Draft-07 · subset`, undeclared, unrecognized warning) + `$ref` help callout for remote URLs/named anchors
  - Infer Schema (`inferJsonSchema`) with format detection and auto-validation
  - Actions: paste, upload (`.json,.txt` / `.json,.schema.json`), copy data/schema/errors, download `data.json`/`schema.json`, share URL, Send-To (5 targets incl. `json-schema-designer`)
- **Files:** `json-schema/json-schema.ts`, `json-schema/json-schema.html`, `json-schema/json-schema.scss`, `json-schema/json-schema.util.ts`, `json-schema/json-schema-ajv.spec.ts`
- **Key entry points:** `JsonSchema` (`jsonRaw`, `schemaRaw`, `schemaDraftInfo`, `jsonError`, `schemaError`, `jsonFixable`, `schemaFixable`, `result`, `hasReferenceErrors`; `validate()`, `inferSchemaFromData()`, `fixJson()`, `formatSide()`, `copyErrors()`, `downloadSide()`, `share()`). Utils: `validateAgainstSchema()`, `inferJsonSchema()`. No draft key (URL share & handoff only). **Quirks:** Zero-dep runtime validator (AJV is dev-only in `json-schema-ajv.spec.ts`); remote `$ref`/named anchors unsupported; array inference checks `val[0]` only.

### JSON Schema Designer (`/json-schema-designer`)
- **What it does:** Visual graph-and-tree editor for Draft 2020-12 and Draft-07 JSON Schemas with constraint editing, `$defs`/`$ref` extraction, live valid sample payload generation, and bidirectional SQL ERD conversion.
- **Features:**
  - Hosted by `SchemaDesignerTool` (switches between `/schema-designer` SQL & `/json-schema-designer` JSON modes, auto-save toggle, `.workspace.json` bundle import/export)
  - Draft switcher: Draft 2020-12 (`$defs`, `prefixItems`) vs Draft-07 (`definitions`, tuple `items[]`); emits standard `type: [type, "null"]` nullables
  - Stage views: `graph` (draggable 256px cards, Bezier edges, pan/zoom/pinch, wheel-mode cycle, fit-to-view, 16px snap grid, auto-layout) and `tree` (indented Property Tree with reorder up/down)
  - Inspector constraints: title/description, name, type, `required`, `nullable`, `readOnly`, `additionalProperties: false`, `uniqueItems`, tuple slots, `default`, `$ref` target, string `format`/`pattern`/`minLength`/`maxLength`, number `minimum`/`maximum`/`multipleOf`, array `minItems`/`maxItems`, comma-separated `enum`
  - Output tabs: read-only Monaco `JSON Schema` & `Sample Payload` (auto-validated via `validateAgainstSchema`); configures Monaco JSON schemas globally (`monacoLoader.configureJsonSchemas`)
  - Import/export: import existing Schema or sample JSON, Schema → DB ERD (`jsonSchemaDocToDbModel`), compressed URL share (`buildCompressedShareUrl`, falls back to downloading `schema-designer.json` > 4 KB), download `schema.json`/`sample.json`, Send-To (4 targets)
  - Context menus (node & canvas): Add Property/Tuple, Duplicate, Wrap in Array, Change Type, Set Format, toggles, Extract to `$defs`, Replace with `$ref`, Copy JSON Pointer/Subschema, Send-To, Move Up/Down, Delete, Auto Layout, Convert to DB Schema
  - History/shortcuts: 50-step Undo/Redo (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Ctrl/Cmd+Shift+Z`), `Ctrl/Cmd+D`, `Delete`/`Backspace`, `F` fullscreen (`Esc` exits), `+`/`=`/`-`/`0` zoom; 12 `js-*` palette actions
- **Files:** `schema-designer/json-schema-designer.ts`, `schema-designer/json-schema-designer.html`, `schema-designer/json-schema-designer.scss`, `schema-designer/json-schema-designer.util.ts`, `schema-designer/schema-designer.ts`, `schema-designer/schema-designer.html`, `schema-designer/schema-designer.scss`, `schema-designer/schema-designer.spec.ts`, `schema-designer/schema-designer-menus.spec.ts`
- **Key entry points:** `JsonSchemaDesignerComponent`, `SchemaDesignerTool`. Utils: `createSampleJsonSchemaDoc()`, `buildJsonSchemaObject()`, `nodeToSchemaObject()`, `parseJsonSchemaOrDataToDoc()`, `generateSamplePayloadFromNode()`, `buildJsonSchemaGraph()`, `autoLayoutJsonSchemaGraph()`, `dbTableToJsonSchemaDoc()`, `jsonSchemaDocToDbModel()`, `buildJsonSchemaPointer()`, `cloneJsonSchemaNode()`, `extractSchemaNodeToDef()`. Storage keys: `dev-tools-draft:json-schema-designer`, `dev-tools-draft:schema-designer`, `dev-tools-schema-autosave`. **Quirks:** `supportsEditorPrefs: false`.

### JSON → TypeScript / C# / Java (`/json-models`, aliases `/ts`, `/csharp`, `/java-entity`)
- **What it does:** Generates strongly typed TypeScript interfaces/types, C# classes/records, or Java 21 records / Lombok `@Data` / JPA `@Entity` models from sample JSON.
- **Features:**
  - Route presets (`data.lang`): `/json-models` & `/ts` (`typescript`), `/csharp` (`csharp`), `/java-entity` (`java`); editable Root name (`Root` default)
  - TypeScript: `interface` vs `type`; merges array items, optional `?` for missing keys, union types, quoted keys
  - C#: `class` vs `record`, namespace (`MyApp.Models`), serializer attrs (`none` | `stj` `[JsonPropertyName]` | `newtonsoft` `[JsonProperty]`); merges array items, widens `int`+`double`→`double`, nullability `?`
  - Java (`java-entity.util.ts`): package (`com.example.model`), style (`record` | `lombok` | `jpa`), `@JsonProperty`, Jakarta Validation (`@NotBlank`/`@NotNull`/`@Size`); infers `BigDecimal`, `Long`, `UUID`, `Instant`, `LocalDate`
  - Actions: paste, upload (`.json,.txt`), format, relaxed JSON fix, copy, download `<Root>.ts|.cs|.java`, Send-To (4 targets)
- **Files:** `json-models/json-models.ts`, `json-models/json-models.html`, `json-models/json-models.scss`, `json-models/models-gen.util.ts`, `java-tools/java-entity/java-entity.util.ts`, `java-tools/java-tools.spec.ts`
- **Key entry points:** `JsonModelsTool`. Utils: `generateTypeScript()`, `generateCSharp()`, `generateJavaModels()`. No draft key. **Quirks:** Java array inference inspects `parsed[0]` only. (`share()` now uses `buildShareUrl()`.)

### Clean & Format JSON (`/clean`)
- **What it does:** Strips nulls, empty strings, empty arrays, and empty objects recursively from JSON (with optional JSON5/JSONC auto-repair), sorts keys, formats or minifies output, and lists removed paths.
- **Features:**
  - Cleanup toggles (default on): `removeNulls`, `removeEmptyStrings`, `removeEmptyArrays`, `removeEmptyObjects`
  - Output options: `autoRepairJson5`, `sortKeys` A–Z (`sortKeysDeep`), `minify`, indent (`2` | `4`)
  - Views: syntax-highlighted `code` and editable `tree` (`app-json-tree` `[editable]="true"`)
  - Diagnostics: expandable removed-path report (`$[key]`, `[idx]`) + sort-order warning note
  - Actions: Sample JSON / JSON5, paste, upload (`.json,.json5,.jsonc,.txt`), Format, Fix JSON, Output → Input swap, Copy / Copy Minified, download `cleaned.json`, share URL, Send-To (6 targets)
- **Files:** `json-clean/json-clean.ts`, `json-clean/json-clean.html`, `json-clean/json-clean.scss`
- **Key entry points:** `JsonClean` (`clean()`, `onTreeEdited()`, `loadJson5Sample()`, `copyMinifiedOutput()`, `swapToInput()`, `share()`). Draft key: `dev-tools-draft:clean`. Shared deps: `shared/text-metrics.util.ts`, `shared/json-tree.ts`.

### Flatten ↔ Unflatten JSON (`/flatten`)
- **What it does:** Converts nested JSON objects (and optionally arrays) to flat separator-delimited key pairs and safely rebuilds nested objects back with prototype-pollution guards.
- **Features:**
  - Modes: `flatten`, `unflatten` + Swap button; custom `separator` (default `.`, max 3 chars); `flattenArrays` toggle
  - Output views: syntax-highlighted `code` and collapsible `tree` (`app-json-tree`)
  - Diagnostics: `Ln/Col` parse error, relaxed JSON fix, Web Worker busy indicator
  - Actions: paste, upload (`.json,.txt`), Format, download `flattened.json`/`unflattened.json`, share URL, Send-To (4 targets)
- **Files:** `json-flatten/json-flatten.ts`, `json-flatten/json-flatten.html`, `json-flatten/json-flatten.scss`, `json-flatten/json-flatten.util.ts`, `json-flatten/json-flatten.worker.ts`, `json-flatten/json-flatten-bg.worker.ts`
- **Key entry points:** `JsonFlatten`. Utils: `flattenJson()`, `unflattenJson()`, `createFlattenWorkerClient()`. No draft key. **Quirks:** Module Web Worker triggers at `FLATTEN_WORKER_CHAR_THRESHOLD = 8_000` (uses `__PARSE__`/`__FALLBACK__` sentinels); `unflattenJson()` drops `__proto__`, `constructor`, `prototype`.

### YAML ↔ JSON (`/yaml`)
- **What it does:** Converts two-way between a clean YAML subset (mappings, sequences, flow collections, block scalars) and formatted JSON with configurable indentation and key sorting.
- **Features:**
  - Modes: `yaml-to-json`, `json-to-yaml` + Swap; options: indent (`2` | `4`), `sortKeys` A–Z
  - YAML parser: quote-aware `#` comments, single/double quoted strings, flow `[...]`/`{...}`, block scalars `|`/`>`, nested inline mapping sequences, compact lists, prototype-key guard, tab-indent error with line number
  - Views: syntax-highlighted JSON/YAML + `tree` view in `yaml-to-json`
  - Actions: paste, upload (`.yaml,.yml,.json,.txt`), relaxed JSON fix (`json-to-yaml`), download `converted.json`/`.yaml`, share URL, direction-aware Send-To
- **Files:** `yaml-converter/yaml-converter.ts`, `yaml-converter/yaml-converter.html`, `yaml-converter/yaml-converter.scss`, `yaml-converter/yaml.util.ts`, `yaml-converter/yaml.util.spec.ts`
- **Key entry points:** `YamlConverter`. Utils: `yamlToJson()`, `jsonToYaml()`. No draft key. **Quirks:** Zero-dep subset parser — no YAML anchors/aliases (`&`/`*`), tags, or multi-doc streams (`---`/`...` lines skipped).

### CSV / XML ↔ JSON (`/csv-xml`)
- **What it does:** Converts JSON arrays/objects to RFC 4180 CSV or formatted XML, and parses CSV or XML back into JSON with configurable delimiters, type inference, and Markdown table export.
- **Features:**
  - 4 modes: `json-to-csv`, `csv-to-json`, `json-to-xml`, `xml-to-json` + Swap; auto-detects XML vs CSV on handoff
  - CSV: delimiter `,` | `;` | `\t` | `|`, `csvTyped` toggle, prototype-key guard
  - XML: editable `xmlRootTag` (sanitized via `sanitizeXmlTag`); `xmlToJson` merges repeated sibling tags into arrays
  - Views: syntax-highlighted JSON/XML, plain CSV, `tree` for JSON outputs
  - Actions: paste, upload (`.json,.csv,.tsv,.xml,.txt`), relaxed JSON fix, Copy as Markdown Table (CSV modes), download `converted.csv|.xml|.json`, share URL, Send-To (5 targets)
- **Files:** `json-csv-xml/json-csv-xml.ts`, `json-csv-xml/json-csv-xml.html`, `json-csv-xml/json-csv-xml.scss`
- **Key entry points:** `JsonCsvXml`; exported helpers `jsonToCsv()`, `csvToJson()`, `jsonToXml()`, re-exported `parseCsvRows()` (from `shared/csv.util.ts`); `buildMarkdownTable()`. No draft key. **Quirks:** Switching between incompatible modes clears input/output; `xmlToJson()` ignores XML attributes and requires browser `DOMParser`.

### JSONPath Query Tester (`/jsonpath`)
- **What it does:** Evaluates live JSONPath expressions against JSON payloads and displays matched values, collapsible trees, or clickable canonical paths.
- **Features:**
  - Syntax: `$`, dot/bracket props, `.*`/`[*]`, recursive descent `..`, negative index `[-1]`, slices `[start:end]`, unions `[a,b]`, filters `[?(...)]` with `&&`/`||`, `==`/`===`/`!=`/`!==`/`<`/`<=`/`>`/`>=`, `=~ /pat/flags`, `contains`/`startsWith`/`endsWith`, truthy `@.field`/`!@.field`
  - 5 presets (All Titles, In Stock Only, Price < 40, All Authors, Last Book); `unwrapSingle` toggle
  - 3 result views: `code` (JSON), `tree` (`app-json-tree`), `paths` (click-to-copy + right-click menu: Use as Query, Copy JSONPath/Relative/All, Send-To)
  - Actions: paste, upload (`.json,.txt`), Format, relaxed JSON fix, download `jsonpath-matches.json`/`jsonpath-paths.txt`, share URL, handoff meta `{ expression }`, Send-To (4 targets); 3 palette actions
- **Files:** `jsonpath/jsonpath.ts`, `jsonpath/jsonpath.html`, `jsonpath/jsonpath.scss`, `jsonpath/jsonpath.util.ts`
- **Key entry points:** `JsonPathTool`. Util: `evaluateJsonPath()` (guards `=~` regex filters with shared `isSafeRegexPattern()` from `shared/text-metrics.util.ts`). Draft key: `dev-tools-draft:jsonpath`.

### Mock Data Generator (`/mock-data`)
- **What it does:** Generates deterministic multi-row seed fixtures in JSON, dialect-aware SQL INSERT, C# `List<T>`, TypeScript `as const`, or CSV from JSON templates, JSON Schema, C# DTOs, TypeScript interfaces, or SQL `CREATE TABLE` DDL.
- **Features:**
  - Auto-detects JSON Template, JSON Schema, SQL DDL, TS interface/type, or C# DTO; 3 sample presets (`json`, `csharp`, `ddl`)
  - 5 outputs: `json` (with `tree` toggle), `sql` (uses `SqlDialectSelectorComponent` + Oracle `INSERT ALL`), `csharp` (`List<T>`), `typescript` (`as const`), `csv`
  - Controls: row count (`1–200`, default `5`), `seed` + Regenerate, Table/Var/Class name, SQL dialect
  - Deterministic FNV-1a heuristics for uuid/bool/date/int/decimal/email/name/phone/url/city/status
  - Actions: SQL copy variants, download per format, paste/upload (`.json,.cs,.ts,.sql,.txt`), share URL, Send-To
- **Files:** `mock-data/mock-data.ts`, `mock-data/mock-data.html`, `mock-data/mock-data.scss`, `mock-data/mock-data.util.ts`, `mock-data/mock-data.worker.ts`, `mock-data/mock-data-bg.worker.ts`
- **Key entry points:** `MockDataTool`. Utils: `generateMockDataset()`, `createMockDataWorkerClient()`. No draft key. **Quirks:** Module Web Worker triggers when `count >= 40` (`MOCK_WORKER_COUNT_THRESHOLD`).

### XML / HTML / CSS Formatter (`/markup-formatter`)
- **What it does:** Beautifies or minifies raw XML, HTML, or CSS offline with clean tag/rule indentation and zero external dependencies.
- **Features:**
  - 3 languages: `xml`, `html` (void-tag aware), `css` (quote/comment aware); 2 modes: `beautify` (2-space indent, keeps single-text tags inline) & `minify` (strips comments/whitespace)
  - Auto-detects language on handoff; sample per language, Swap, paste, upload (`.xml,.html,.htm,.css,.svg,.txt`), download `formatted.xml|.html|.css`, share URL
- **Files:** `markup-formatter/markup-formatter.ts` (inline template), `markup-formatter/markup-formatter.util.ts`
- **Key entry points:** `MarkupFormatterTool`. Utils: `formatMarkupOrCss()`, `formatXmlOrHtml()`, `formatCss()`, `MARKUP_SAMPLES`. No draft key.

### XPath Query Tester (`/xpath-tester`)
- **What it does:** Evaluates live XPath 1.0 expressions against XML documents via browser `document.evaluate` and displays matched nodes or scalars as syntax-highlighted JSON.
- **Features:**
  - 3 quick presets (`//book/title/text()`, `//book[price > 40]`, `count(//book)`); handles numbers, strings, booleans, and serialized node iterators (capped at `200` matches)
  - Sample XML catalog, paste, upload (`.xml,.svg,.txt`), download `xpath-results.json`, share URL
- **Files:** `xpath-tester/xpath-tester.ts` (inline template, self-contained)
- **Key entry points:** `XPathTesterTool`; exported `evaluateXPathQuery()`. No draft key. **Quirks:** Browser-only (`DOMParser`/`XMLSerializer`); capped at 200 matches.

### Visual Node Pipeline (`/node-pipeline`)
- **What it does:** Drag-and-drop DAG workflow canvas that chains and branches 38 deterministic tool transforms (JSON, SQL, Codegen, Text/Regex, Security/Encoding) with live per-node execution and compressed URL sharing.
- **Features:**
  - 6 categories (`source`, `json`, `sql`, `codegen`, `text`, `security`) & 38 node defs (`PIPELINE_NODE_DEFS`) spanning JSON, SQL, Codegen, Text/Regex, X-Ray, Markup, SVG, Markdown, Base64/URL/HTML/JWT/SHA-256, PII Scrub
  - 4 built-in presets: `api-fanout`, `log-jwt-yaml`, `csv-sql-pipeline`, `pii-safe-export`
  - DAG canvas: drag nodes (10px snap), port-type compatibility (`arePortsCompatible`), cycle prevention (`wouldCreateCycle`), single incoming edge per transform, disconnect, Auto-Layout (`computeDagAutoLayout`), per-node status & duration (`ms`)
  - Inspector tabs: `selected` (source/config/output/Open Tool/Copy/Download/Send-To) & `leaves` (All Outputs grid)
  - Compressed share URL (`buildCompressedShareUrl`), auto-saved draft, 3 palette actions
- **Files:** `node-pipeline/node-pipeline.ts`, `node-pipeline/node-pipeline.html`, `node-pipeline/node-pipeline.scss`, `node-pipeline/node-pipeline.util.ts`, `node-pipeline/node-pipeline.spec.ts`
- **Key entry points:** `NodePipelineTool`. Utils: `PIPELINE_NODE_CATEGORIES`, `PIPELINE_NODE_DEFS`, `BUILTIN_GRAPH_PRESETS`, `arePortsCompatible()`, `wouldCreateCycle()`, `executePipelineGraphSync()`, `executePipelineGraphAsync()`. Draft key: `dev-tools-draft:node-pipeline`. Shared deps: `shared/dag-canvas.util.ts` + imports utils from 17 other tools. **Quirks:** `supportsEditorPrefs: false`; `sha256-hash` resolves in async pass only; regex nodes guarded by shared `isSafeRegexPattern()`.

### Validation Rule Designer (`/validation-rules`)
- **What it does:** Visual Condition → Group (`AND`/`OR`/negate) → Effect → Target DAG designer with nested rule simulation, conflict/cycle/coverage auditing, real-form testing, and multi-target code/SQL generation.
- **Features:**
  - 5 center views: `canvas` (pan/zoom/pinch DAG, multi-select, drag-wire, search highlight, focus-chain dimming, context menu), `table` (searchable/filterable `all`/`active`/`muted`/`warnings` matrix, sticky headers), `sql` (`sqlserver`|`postgresql`|`mysql`; `full`|`ddl`|`upsert`|`sp`), `angular` (`DynamicValidationRuleService` + directives), `server` (`typescript`|`csharp` `validatable`/`fluent`|`spec`)
  - 3 right tabs: `inspector` (searchable `FieldSelectComponent` with persisted `sortMode`), `test` (live form simulation incl. `FormArray` `items[*].qty`, scenarios, coverage %), `diagnostics` (severity filter `All`/`Errors`/`Warnings` + error-first sort, suggested fixes, field remapping)
  - 20 operators (`RULE_OPERATORS`), 14 effects (`RuleEffectKind`, priority `0–9999`), 10 diagnostic kinds (`graph-cycle`, `field-cycle`, `contradiction`, `self-dependency`, `unconnected`, `invalid-operator`, `invalid-regex`, `pass-limit`, `unmapped-field`, `uncovered-rule`)
  - 6 presets, 5 Quick Rule templates, natural-language parser (`parseQuickRuleSentence`), IO drawer (`import-rules`, `import-fields` from 14+ formats, `import-baseline` diff, `export-rules`)
  - Runtime API: `ValidationRuleEngineService`, `VrFormRulesDirective`, `VrFieldRuleDirective`, `FieldSelectComponent`
  - Shortcuts: `Ctrl/Cmd+Z`/`Y`/`Shift+Z`, `F` fullscreen, `Esc`, `Delete`/`Backspace`, `Ctrl/Cmd+A`, Arrows (`10px` / `Shift` `40px`), `Shift+F10`, `[`/`]`/`Alt+Arrow` node focus cycling
  - **v1.11.0+ updates (2026-12-20):** Added pure helper module `validation-rules-extras.util.ts` powering 5 reusable Rule Packs (in Examples drawer), Field Impact strip + Highlight button (under Schema Fields), live canvas summary strip (`active · muted · conflicts · % covered`), Quick Rule `<datalist>` field autocomplete + recent phrases (`vr-quick-recent`), palette `⋯ More` overflow toggle, keyboard wire focus/`Delete` disconnect + context-menu *Disconnect Incoming/Outgoing*, Visual Rule-Set Diff chips (added/removed/changed/priority in Audit), `Auto-Generate` boundary test scenarios (Live Test), Zod / Yup / JSON Schema `if`/`then`/`else` exports (Server & Tests), Effect rule `tags` + canvas tag filter & *Mute Tag*, and Saved Local Library (`vr-saved-library`, `.rules-bundle.json` import/export in History panel). *(Earlier same day: moved `@use './vr-panels'` into lazy `validation-rules.scss` for `-15.61 kB` initial bundle, memoized `renderedNodes`, reused `evalResult()` in `scenarioCoverage`, mobile pane switcher, resizable panels `vr-panel-widths`, collapsible Effect Inspector & Plain-English `<details>`, hover/focus/touch `.vr-edge-del`, state-badge icons, palette kind-accents, `fitToSelection()`, pinch-zoom, `aria-keyshortcuts`, DOM-focus cycling fix, tracked `fitToView()` timers, clickable `.vr-zoom-pct` reset, `.vr-wire:hover` color preservation.)*
  - **Open backlog:** Optional full HTML split of Table / Live Test / Audit / Inspector subcomponents.
- **Files:** `validation-rules/validation-rules.ts`, `validation-rules/validation-rules.html`, `validation-rules/validation-rules.scss` (`21.3 KB`, `@use './vr-panels'`), `validation-rules/_vr-panels.scss` (`16.3 KB`), `validation-rules/validation-rules.util.ts`, `validation-rules/validation-rules-extras.util.ts`, `validation-rules/validation-rules-export.util.ts` (barrel, lazy-imported; re-exports `validation-rules-export-{shared,sql,angular,server,import}.util.ts`), `validation-rules/validation-rules-import.util.ts` (lazy-imported), `validation-rules/validation-rules-defaults.util.ts`, `validation-rules/validation-rules-names.util.ts`, `validation-rules/validation-rules-types.ts`, `validation-rules/validation-rule-engine.service.ts`, `validation-rules/field-select.ts`, `validation-rules/schema-field-panel.{ts,scss}`, `validation-rules/vr-codegen-pane.ts`, `validation-rules/vr-diagnostics-panel.ts`, `validation-rules/validation-rules.spec.ts`, `validation-rules/validation-rules-matrix.spec.ts`
- **Key entry points:** `ValidationRulesTool`, `ValidationRuleEngineService`, `VrFormRulesDirective`, `VrFieldRuleDirective`, `FieldSelectComponent`; `renderedNodes`, `evaluateValidationRules()`, `detectRuleDiagnostics()`, `isSafeRegexPattern()` (`MAX_REGEX_LENGTH = 512`, nested-quantifier rejection — intentionally duplicated inside `validation-rules-export.util.ts` emitted template code), `MAX_EVAL_PASSES = 6`, `scheduleFitToView()`, `fitToSelection()`, `startPanelResize()`, `appendRulePack()`, `computeFieldImpact()`, `generateBoundaryScenarios()`, `buildVisualRuleDiff()`, `generateSchemaExportCode()`. Storage keys: `dev-tools-draft:validation-rules`, `vr-fs-sort-mode`, `vr-panel-widths`, `vr-saved-library`, `vr-quick-recent`. **Quirks & budget watch:** `supportsEditorPrefs: false`; `ViewEncapsulation.None`; combined SCSS ~`37.6 KB` source vs `40kB` warn / `44kB` error budget; initial bundle `516.79 kB` / `600 kB` (`83.21 kB` headroom), lazy chunk `447.93 kB` (`88.43 kB` transfer).

### Contract Diff Auditor (`/contract-diff`)
- **What it does:** Audits v1 vs v2 OpenAPI 3 / Swagger, JSON Schema, SQL DDL, or sample JSON contracts for breaking changes, computes SemVer bumps (`MAJOR`/`MINOR`/`PATCH`/`NONE`), and generates SQL ALTER, TypeScript adapter, C# DTO, and Markdown CHANGELOG artifacts.
- **Features:**
  - Modes: `auto`, `openapi`, `json-schema`, `sql-ddl`, `json-sample` (JSON or YAML); 3 presets (`openapi-checkout`, `sql-orders`, `json-schema-customer`)
  - Controls: SQL dialect (`postgres`, `tsql`, `mysql`, `sqlite`), `baseVersion`, collapsible dual Monaco editors, upload, Swap v1/v2, Format JSON
  - 3 output tabs: `matrix` (severity pills `all`/`breaking`/`warn`/`safe`/`info`, search, direction-aware request vs response rules, remediation hints, context menu), `migrations` (`sql`/`ts`/`csharp`), `changelog` (release checklist + Markdown editor)
  - Send-To (4 targets), handoff meta `{ v2 }`, 4 palette actions
- **Files:** `contract-diff/contract-diff.ts`, `contract-diff/contract-diff.html`, `contract-diff/contract-diff.scss`, `contract-diff/contract-diff.util.ts`, `contract-diff/contract-diff.spec.ts`
- **Key entry points:** `ContractDiffTool`. Utils: `auditContractDiff()`, `detectContractFormat()`, `computeSemVerBump()`, `bumpSemVer()`, `CONTRACT_PRESETS`. Draft key: `dev-tools-draft:contract-diff`. `supportsEditorPrefs: false`.

### GraphQL Studio (`/graphql-studio`)
- **What it does:** Parses and validates GraphQL SDL schemas and optional Query/Mutation operations offline, formats SDL with 2-space indentation, and generates TypeScript interfaces, C# records, Zod schemas, or realistic mock JSON.
- **Features:** SDL brace/field diagnostics (`type`, `input`, `interface`, `enum`), root operation field validation against `Query`/`Mutation`/`Subscription` (styled query box matching `--dt-code-bg`/`--dt-code-fg` tokens + valid indicator), 5 targets (`typescript`, `csharp`, `zod`, `mock-json`, `formatted`), Format SDL button, upload (`.graphql,.gql,.txt`), share URL, draft autosave, stats bar (`types`/`inputs`/`enums`/`ops`), payload auto-detection, Tools Hub Quick Workflow
- **Files:** `graphql-studio/graphql-studio.ts` (inline), `graphql-studio/graphql-studio.util.ts`
- **Key entry points:** `GraphqlStudioTool`; `parseGraphqlSchema()`, `validateGraphqlQuery()`, `formatGraphql()`, `generateGraphqlOutput()`, `SAMPLE_GRAPHQL_SDL`, `SAMPLE_GRAPHQL_QUERY`. Draft key: `dev-tools-draft:graphql-studio`.

---

## SQL & Databases (16 tools)

### Database Schema Designer (`/schema-designer`)
- **What it does:** Interactive ER diagram and database schema designer supporting visual table/column/index/FK modeling, multi-dialect DDL import (AST + Web Worker), live diagnostics with quick-fixes, snapshots/diff, and multi-format export (plus mode switch to Draft 2020-12 JSON Schema Designer).
- **Features:**
  - Dual-mode shell (`sql` `/schema-designer` ↔ `json` `/json-schema-designer`) with bidirectional `Table ↔ JSON Schema` conversion
  - 8 SQL dialects (`tsql`, `postgres`, `mysql`, `mariadb`, `oracle`, `sqlite`, `snowflake`, `bigquery`) via `SqlDialectAdapter` classes
  - Canvas: draggable tables, snap-to-grid (16px/8px), multi-select align/distribute, crow's-foot SVG relations (`1:1`, `1:N`, `N:1`), click-to-link & drag-from-port FK wiring, auto-layout, fit-to-view, zoom `0.25–2.5`, wheel-mode cycle, pinch/ctrl-wheel zoom, minimap, fullscreen, context menus
  - Inspector tabs: `table` (metadata, accent color, columns w/ PK/nullable/unique/identity/default/computed/check/comment, indexes), `relations` (single/composite FKs, `ON DELETE`/`ON UPDATE`), `checks` (diagnostics)
  - Diagnostics (`validateDbSchema`): `duplicate-table`, `identifier-too-long`, `missing-pk`, `duplicate-column`, `fk-arity-mismatch`, `set-null-not-null`, `fk-non-unique-target`, `fk-type-mismatch`, `circular-fk`, `multiple-cascade-paths` (SQL Server Error 1785); quick-fixes (`add-pk`, `make-nullable`, `make-unique`, `set-no-action`)
  - Drawers: `import` (Monaco SQL DDL, Web Worker ≥ `20_000` chars), `m2m` (junction wizard), `snapshots` (`.schema.json` import/export)
  - 6 output tabs (debounced 90ms ≥ 15 tables): `SQL DDL`, `Mermaid` (`.mmd`), `DBML`, `Prisma`, `EF Core` (`AppDbContext.cs`), `Schema Diff` (`migration-<dialect>.sql`)
  - Exports: SVG, 2× PNG, `.schema.json`, combined `.workspace.json`, compressed URL share (auto-downloads > 4 KB)
  - Shortcuts: `Esc`, `F` fullscreen, `Delete`/`Backspace`, `F2` rename, `Ctrl/Cmd+D`, `Ctrl/Cmd+Z`/`Y`/`Shift+Z`, `+`/`=`/`-`/`0`, Arrow nudge, `Shift+F10`; 50-step `DesignerHistory`; 13 palette actions
- **Files:** `schema-designer/schema-designer.{ts,html,scss}`, `schema-designer/db-erd-designer.{ts,html,scss}`, `schema-designer/db-schema.util.ts`, `schema-designer/schema-exports.util.ts`, `schema-designer/sql-ast.ts`, `schema-designer/sql-ast-parser.ts`, `schema-designer/sql-tokenizer.ts`, `schema-designer/sql-adapters.ts`, `schema-designer/canvas-viewport.util.ts`, `schema-designer/history.util.ts`, `schema-designer/schema-ddl.worker.ts`, `schema-designer/schema-ddl-parser.worker.ts`, `schema-designer/schema-designer.spec.ts`, `schema-designer/schema-designer-menus.spec.ts`, `schema-designer/sql-ast-parser.spec.ts`
- **Key entry points:** `SchemaDesignerTool`, `DbErdDesignerComponent`; `parseSqlDdlToSchema`, `parseSqlDdlToAst`, `parseSqlDdlAsync`, `validateDbSchema`, `applyDiagnosticQuickFix`, `generateDbSchemaDdl`, `generateMermaidErDiagram`, `generateDbmlSchema`, `generatePrismaSchema`, `generateEfCoreSchema`, `diffDbSchemas`, `generateSchemaSvgSnapshot`, `createManyToManyJunction`, `autoLayoutDbTables`, `getSqlAdapter`, `CanvasWheelController`, `DesignerHistory`. Storage keys: `dev-tools-schema-autosave`, `dev-tools-draft:schema-designer`, `dev-tools-draft:json-schema-designer`. **Quirks:** `sql-ast.ts` lists 4 dialects while `sql-adapters.ts` handles all 8; `supportsEditorPrefs: false`. *(Moved `schema-field-panel.{ts,scss}` to `validation-rules/`.)*

### SQL Formatter & Linter (`/sql-formatter`)
- **What it does:** Beautifies or minifies SQL and stored procedures across 8 dialects, repairs hard-wrapped SQL tokens, lints for safety/performance anti-patterns, and exports queries as embedded language strings.
- **Features:**
  - Modes: `beautify`, `minify`; all 8 dialects; keyword/function casing (`upper`|`lower`|`preserve`), indent (`2`|`4`|`tab`), 1st col new line, comma-first, compact batches, max width (`60`/`80`/`100`/`120`)
  - Hard-wrap repair (`repairWrappedSql`) with clickable `Fix N wrapped tokens` badge
  - 11 dialect-aware lint rules (`lintSql`) w/ line jump flash + 1-click `Remove NOLOCK` (`removeSqlNoLock`)
  - Export-as-string variants: C# verbatim, C# raw, Java text block, Python triple, JS template, JSON string
  - 8 dialect samples, upload (`.sql,.txt`), download `formatted.sql`, share URL, Send-To (5 targets)
- **Files:** `sql-tools/sql-formatter/sql-formatter.{ts,html,scss}`, `sql-tools/sql-formatter.util.ts` (spec: `sql-tools/sql-tools.spec.ts`)
- **Key entry points:** `SqlFormatterTool`; `formatSql`, `minifySql`, `lintSql`, `repairWrappedSql`, `removeSqlNoLock`, `formatSqlExportString`, `tokenizeSql`. Uses `dev-tools-sql-dialect` via `SqlDialectService`; no tool draft key.

### SQL IN Clause Builder (`/sql-in`)
- **What it does:** Parses pasted lists, delimited values, CSV rows, or JSON arrays into deduplicated, dialect-checked `IN (...)`, `NOT IN (...)`, or `VALUES (...)` clauses with optional chunking and `INSERT INTO` / `AS alias` wrappers.
- **Features:**
  - All 8 dialects; output modes: `in`, `not-in`, `values` (layouts: `rows`, `tuple`, `multi-row`)
  - Value modes: `auto`, `string`, `number`; options: dedupe, multi-line, `N'...'` Unicode prefix, column/table/alias, chunking (presets `Off`, `Oracle 1000`, `SQL 2100`)
  - Dialect warnings: Oracle > 1,000 (`ORA-01795`), SQL Server > 2,100 params
  - Upload (`.txt,.csv,.json`), download `in-clause.sql`, copy bare list, SQL copy variants, context menu, 10 palette actions, Send-To (3 targets)
- **Files:** `sql-tools/sql-in/sql-in.{ts,html,scss}` (logic in `sql-tools/sql-tools.util.ts`)
- **Key entry points:** `SqlInBuilder`; `buildSqlInClause`. Uses `dev-tools-sql-dialect`; no tool draft key.

### JSON / CSV → SQL & DDL (`/sql-insert`)
- **What it does:** Auto-detects JSON or CSV/TSV input to generate dialect-specific `CREATE TABLE` DDL and DML scripts (`INSERT`, `UPDATE`, `UPSERT`/`MERGE`, `DELETE`), or reverses SQL `INSERT ... VALUES` back into JSON or CSV.
- **Features:**
  - All 8 dialects; 8 modes: `both`, `ddl`, `insert`, `update`, `upsert`, `delete`, `to-json`, `to-csv`
  - Input: `auto`/`json`/`csv`, delimiters (`auto`, `,`, `\t`, `;`, `|`), table name, key col, batching, `IF NOT EXISTS`, `snake_case cols`, smart SQL type inference
  - Dialect-specific Oracle `INSERT ALL`, `MERGE INTO`, `ON DUPLICATE KEY UPDATE`, `ON CONFLICT ... DO UPDATE`
  - Samples (JSON, CSV, SQL INSERT), inline review notes, upload, dynamic download (`.sql`/`.json`/`.csv`), SQL copy variants, Send-To (5 targets)
- **Files:** `sql-tools/sql-insert/sql-insert.{ts,html,scss}` (logic in `sql-tools/sql-tools.util.ts`)
- **Key entry points:** `SqlInsertTool`; `generateSqlFromStructuredInput`, `generateSqlFromRecords`, `generateSqlFromJson`, `generateSqlFromCsv`, `parseSqlInsertToRecords`. Uses `dev-tools-sql-dialect` + `shared/csv.util.ts`.

### DDL → C# / TypeScript / Java (`/sql-ddl-model`)
- **What it does:** Parses SQL `CREATE TABLE` DDL into C# classes/records, EF Core `DbContext` + Fluent API, TypeScript interfaces, Java models (`@Entity`, `record`, Lombok), or sample JSON payloads.
- **Features:**
  - 8 targets: `csharp`, `csharp-record`, `efcore-dbcontext`, `typescript`, `java-jpa`, `java-record`, `java-lombok`, `json`
  - Options: namespace/package, `EF Annotations`, Java `@JsonProperty`, Jakarta `@NotNull`; 4 dialect samples (`tsql`, `postgres`, `mysql`, `oracle`)
  - Composite PKs, nullability, `NUMBER(p,s)`, `RAW(16)`→`Guid`, `TIMESTAMPTZ`/`DATETIMEOFFSET`→`DateTimeOffset`; Send-To (4 targets)
- **Files:** `sql-tools/sql-ddl-model/sql-ddl-model.{ts,html,scss,util.ts}`
- **Key entry points:** `SqlDdlModelTool`; `parseCreateTableDdl`, `ddlToModel`. **Quirks:** Parses first `CREATE TABLE` only; minor redundant expressions in `mapSqlTypeToCSharp` (L155) and `mapSqlTypeToTs` (L181).

### SQL Parameter Binder (`/sql-params`)
- **What it does:** Extracts named (`@p`, `:p`, `$p`), positional (`?`, `$1`), and inline T-SQL `EXEC` assigned arguments from SQL and substitutes values inline or scaffolds C# Dapper, `SqlCommand`, Java JDBC, or Spring `NamedParameterJdbcTemplate` code.
- **Features:**
  - All 8 dialects; 5 output modes: `sql`, `dapper`, `csharp-cmd`, `jdbc`, `spring-jdbc`; auto-format toggle
  - Bidirectional inline param grid + `Scaffold (N)` JSON template; accepts JSON, relaxed JSON, array, `key=value`/`DECLARE`/`SET` lines, raw values
  - Safely skips literals/comments/`@@globals`/`DECLARE` vars/SP arg labels; handles `EXEC sp @a=null, b=45`; reports bound count & missing params
  - 3 samples (`@p`, `$1`, `EXEC`), upload (`.sql,.txt`), SQL copy variants (`sql` mode), share URL, Send-To (3 targets)
- **Files:** `sql-tools/sql-params/sql-params.{ts,html,scss}` (logic in `sql-tools/sql-tools.util.ts`)
- **Key entry points:** `SqlParamsTool`; `transformSqlParameters`, `extractSqlParameters`, `inspectSqlParameters`, `parseSqlParamInput`, `resolveParamLookup`, `bindSqlParameters`.

### Connection String Builder (`/sql-conn`)
- **What it does:** Builds multi-format database connection strings and config snippets from form fields, and parses existing ADO.NET, ODBC, JDBC, or URI strings back into editable fields offline.
- **Features:**
  - 8 providers: `sqlserver`, `postgres`, `mysql`, `mariadb`, `oracle`, `sqlite`, `mongodb`, `redis` (with `.NET` provider badge)
  - Dynamic outputs: ADO.NET/Npgsql/MySqlConnector/ODP.NET/StackExchange.Redis, ODBC 18, JDBC, Oracle TNS, Prisma/Node URI, libpq DSN, PHP PDO, `appsettings.json`, Spring `application.properties`/`application.yml`, `.env`
  - Auth modes (`sql`/`windows`/`azuread`), SSL/TLS, pool/timeout/extras, `Secrets masked` toggle (enabled by default; also strips password from share URLs), reverse parser drawer, Send-To (`config-env`, `diff`)
- **Files:** `sql-tools/sql-conn/sql-conn.{ts,html,scss,util.ts}`
- **Key entry points:** `SqlConnectionBuilder`; `defaultConnConfig`, `generateConnectionStrings`, `parseConnectionString`, `DEFAULT_PORTS`, `CONN_DOTNET_PROVIDERS`. **Quirk:** URI regex omits `oracle` (`jdbc:oracle:thin:`).

### SQL Dialect Converter (`/sql-dialect`)
- **What it does:** Performs rule-based SQL query and DDL translation any-to-any across 8 SQL dialects with applied-rule notes and warnings for non-convertible constructs.
- **Features:**
  - Any-to-any across all 8 dialects, `Format output` toggle, `Swap`, dialect samples
  - Rewrites quotes, PG `::cast`, `ILIKE`, `NOLOCK`, data types, null-coalescing, clock/UUID/length functions, `TOP`/`LIMIT`/`FETCH FIRST`
  - Applied rule chips + warnings for Oracle `(+)`, `CONNECT BY`, `APPLY`, `#temp`, `PIVOT`, `MERGE`, `ROWNUM`, `WITH TIES`, `LISTAGG`/`STRING_AGG`/`GROUP_CONCAT`, BigQuery auto-increment; Send-To (4 targets)
- **Files:** `sql-tools/sql-dialect/sql-dialect.{ts,html,scss,util.ts}`
- **Key entry points:** `SqlDialectTool`; `convertSqlDialect` (masks strings/comments before `convertTopLimit()`).

### Stored Procedure → C# Dapper (`/sql-sp-dapper`)
- **What it does:** Parses SQL stored procedures or functions across 5 dialects into C# Dapper repository methods (with `DynamicParameters`, DTO record, and output params) or test execution scripts.
- **Features:**
  - 5 dialects (`tsql`, `postgres`, `mysql`, `mariadb`, `oracle`, incl. `OracleDynamicParameters` / `SYS_REFCURSOR`)
  - Modes: `csharp` (Dapper repo), `exec` (test script); call kinds: `auto`, `query`, `queryFirst`, `execute`, `queryMultiple`; DTO/repo naming; `repairWrappedSql` auto-run
  - Send-To (3 targets)
- **Files:** `sql-tools/sql-sp-dapper/sql-sp-dapper.{ts,html,scss,util.ts}`
- **Key entry points:** `SqlSpDapperTool`; `convertStoredProcToDapper`. **Quirks:** `queryMultiple` return type hardcoded to 2-tuple even for 3+ `SELECT` sets; `shareState` omits `dialect`.

### SQL Data Type Mapper (`/sql-type-mapper`)
- **What it does:** Interactive cross-reference matrix comparing equivalent data types across 8 SQL dialects, C#, and TypeScript with nullability toggle and copyable DDL/DTO snippets.
- **Features:** All 8 dialects, `Nullable` toggle, live search, 12 logical type rows across 6 categories, right-hand DDL/C#/TS snippet panel, download `type-mapping.txt`, share URL, handoff
- **Files:** `sql-tools/sql-type-mapper/sql-type-mapper.ts` (inline), `sql-tools/sql-type-mapper/sql-type-mapper.util.ts`
- **Key entry points:** `SqlTypeMapperTool`; `SQL_TYPE_MATRIX`, `filterSqlTypeMatrix`, `buildTypeComparisonSnippet`. `supportsEditorPrefs: false`.

### SQL Dialect Cheat Sheet (`/sql-cheatsheet`)
- **What it does:** Generates dialect-accurate quick-reference SQL pattern cards across 8 SQL engines with one-click copy and `.sql` download per card.
- **Features:** All 8 dialects; 6 cards (`Quick Syntax`, `Top N Rows`, `Keyset / Offset Pagination`, `UPSERT`, `String Aggregation`, `Current UTC & Date Math`), per-card copy & download
- **Files:** `sql-tools/sql-cheatsheet/sql-cheatsheet.ts` (inline), `sql-tools/sql-cheatsheet/sql-cheatsheet.util.ts`
- **Key entry points:** `SqlCheatsheetTool`; `buildSqlCheatsheetCards`. **Quirk:** no `ToolHandoffService` or `readShareState`. `supportsEditorPrefs: false`.

### Execution Plan Viewer (.sqlplan) (`/sql-plan`)
- **What it does:** Parses SQL Server ShowPlanXML (`.sqlplan`) files client-side via `DOMParser` to display indented execution operators, cost/row metrics, warnings, and missing index `CREATE NONCLUSTERED INDEX` DDL.
- **Features:** Upload (`.sqlplan,.xml,.txt`) / paste / sample, summary stats (cost/ops/warnings/missing indexes), indented `RelOp` tree + heuristic `Table Scan` / `Key Lookup` warnings, missing index DDL generator, download `execution-plan-summary.sql`, share URL
- **Files:** `sql-tools/sql-plan/sql-plan.ts` (inline), `sql-tools/sql-plan/sql-plan.util.ts`
- **Key entry points:** `SqlPlanTool`; `parseSqlExecutionPlanXml`, `SAMPLE_SQLPLAN_XML`.

### Stored Proc CRUD Generator (`/sql-sp-crud`)
- **What it does:** Generates dialect-appropriate CRUD stored procedures or functions from a `CREATE TABLE` DDL statement.
- **Features:** 5 dialects (`tsql`, `postgres`, `mysql`, `mariadb`, `oracle`), upload (`.sql,.ddl,.txt`), download `crud-procedures.sql`, SQL copy variants, share URL
- **Files:** `sql-tools/sql-sp-crud/sql-sp-crud.ts` (inline), `sql-tools/sql-sp-crud/sql-sp-crud.util.ts`
- **Key entry points:** `SqlSpCrudTool`; `generateStoredProcedureCrud`, `SAMPLE_CRUD_DDL`. Shared dep: `parseCreateTableDdl`. **Quirk:** PG emits `upsert` instead of separate Insert/Update; Oracle omits `Insert`.

### In-Browser SQL Playground (`/sql-playground`)
- **What it does:** Pure TypeScript in-memory SQL engine that mounts JSON/CSV datasets as tables and executes `SELECT`, `JOIN`, `GROUP BY`, `CREATE TABLE`, and DML statements live offline with Monaco SQL IntelliSense and execution trace.
- **Features:**
  - Statements: `SELECT` (`DISTINCT`, aliases, `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`, `LIMIT`, `OFFSET`), `JOIN` (`INNER`/`LEFT`/`RIGHT`/`CROSS`), `INSERT`, `UPDATE`, `DELETE`, `CREATE TABLE`, `DROP TABLE`, `SHOW TABLES`, `DESCRIBE`
  - Operators/functions: boolean/comparison/arithmetic/`||`, `IS [NOT] NULL`, `[NOT] IN`/`BETWEEN`/`LIKE`/`ILIKE`, `CASE WHEN`, aggregates (`COUNT`/`SUM`/`AVG`/`MIN`/`MAX`), scalars (`UPPER`/`LOWER`/`TRIM`/`LENGTH`/`ABS`/`ROUND`/`COALESCE`/`CONCAT`)
  - Mount JSON/CSV drawer (auto-repair via `tryFixRelaxedJson`), quick table chips, Monaco SQL editor with live schema IntelliSense + lint markers, expandable schema chip browser
  - 4 result tabs: `Table`, `JSON` (Send-To `json-models`), `CSV`, `Trace`; 2 samples; Format; `Ctrl/Cmd+Enter` run; 3 palette actions
- **Files:** `sql-playground/sql-playground.{ts,html,scss}`, `sql-playground/sql-engine.util.ts`, `sql-playground/sql-playground.spec.ts`
- **Key entry points:** `SqlPlaygroundTool`; `executeSqlBatch`, `mountDataAsTable`, `splitSqlStatements`, `serializeResultRowsToCsv`, `SQL_PLAYGROUND_SAMPLES`. Draft key: `dev-tools-draft:sql-playground`. `supportsEditorPrefs: false`.

### SQL Index Advisor & Proc Linter (`/sql-advisor`)
- **What it does:** Cross-checks `CREATE TABLE` / `CREATE INDEX` DDL against SQL queries or stored procedures to score query health, detect SARGability/security/safety issues, recommend composite/covering/FK indexes, and propose rewrites.
- **Features:**
  - 4 UI dialects (`tsql`, `postgres`, `mysql`, `sqlite`), 3 presets, health score `5–100` (`A–F`), dual collapsible Monaco SQL editors
  - 11 static checks: `SELECT *`, non-SARGable calls in `WHERE`/`ON`, leading-wildcard `LIKE`, left-hand arithmetic, `UPDATE`/`DELETE` without `WHERE`, dynamic SQL injection, `NOT IN (SELECT ...)`, `CURSOR`, missing `SET NOCOUNT ON`, missing `TRY...CATCH`, `WITH (NOLOCK)`, unindexed FK columns
  - 3 tabs: `Findings` (severity filter, search, context menu), `Index Advisor` (FK & composite/covering `CREATE INDEX` script + coverage matrix), `SARGable Rewrite` (auto-rewrite `YEAR(col)=YYYY`, apply to editor)
  - Send-To (4 targets), 3 palette actions
- **Files:** `sql-advisor/sql-advisor.{ts,html,scss,util.ts}`, `sql-advisor/sql-advisor.spec.ts`
- **Key entry points:** `SqlAdvisorTool`; `analyzeSqlAdvisor`, `SQL_ADVISOR_PRESETS`. Draft key: `dev-tools-draft:sql-advisor`. `supportsEditorPrefs: false`.

### Database Migration Risk Checker (`/migration-lint`)
- **What it does:** Audits EF Core, Flyway, Liquibase, or raw SQL migration scripts for destructive data loss, table-locking DDL/index operations, missing defaults on `NOT NULL`, and rolling-deploy breaks with a 0–100 safety score and zero-downtime 2-step rewrite hints.
- **Features:** 5 dialects (`postgres`, `tsql`, `mysql`, `oracle`, `sqlite`), severity-ranked findings (`critical`/`high`/`medium`/`info`) with line numbers, safe expand-and-contract rewrites, score/grade badge (`SAFE`/`CAUTION`/`HIGH RISK`), upload (`.sql,.txt`), downloadable report `migration-risk-report.txt`, share URL
- **Files:** `migration-lint/migration-lint.ts` (inline), `migration-lint/migration-lint.util.ts`
- **Key entry points:** `MigrationLintTool`; `lintMigrationSql()`, `SAMPLE_MIGRATION_SQL`. Draft key: `dev-tools-draft:migration-lint`.

### Shared SQL Infrastructure
- `sql-tools/sql-dialect.registry.ts` — Single source of truth for all 8 SQL dialects (`SQL_DIALECTS`, `SQL_DIALECT_MAP`, `quoteIdentifierByDialect`, `quoteSqlLiteralByDialect`, `serializeLiteralByDialect`, `buildSqlOutputCopyVariants`).
- `sql-tools/sql-dialect.service.ts` — Root service persisting preferred dialect under `dev-tools-sql-dialect` (default `'tsql'`).
- `sql-tools/sql-dialect-selector.ts` — Reusable `<app-sql-dialect-selector>` component.
- `sql-tools/sql-tools.util.ts` — Shared helpers for `sql-in`, `sql-insert`, `sql-params`, `sql-advisor`, `schema-designer`.
- `sql-tools/sql-formatter.util.ts` — Shared SQL tokenizer, `repairWrappedSql`, `formatSql`, `minifySql`, `lintSql`, `removeSqlNoLock`, `formatSqlExportString`.
- `shared/sql-intellisense.util.ts` — Schema-aware SQL autocomplete engine (`computeSqlSuggestions`, `mergeCompletionTables`, `extractInlineCreateTables`).
- `sql-tools/sql-tools.spec.ts` — Unit & TestBed suite for SQL formatter, utils, conn, ddl-model, sp-dapper, params, and in-clause builder.

---

## Security & Encoding (7 tools)

### JWT Decoder & Signer (`/jwt`)
- **What it does:** Decodes JWT headers, payloads, and timestamp claims, verifies HS/RS/ES signatures against plaintext secrets, SPKI PEM keys, or JWK/JWKS JSON, and signs new HS256/384/512 or RS256 tokens locally via Web Crypto.
- **Features:**
  - Modes: **Decode & Verify** (color-coded header/payload/signature overlay, auto-strips `Authorization:`/`Bearer `, pretty JSON, `iat`/`nbf`/`exp`/`auth_time`/`updated_at` badges, validity pill) and **Sign / Generate** (`HS256`/`384`/`512`, `RS256` w/ 2048-bit RSA keypair generator, optional `kid`, TTL presets `+15m`/`+1h`/`+24h`/`+7d`, **Inspect** button)
  - Verify supports HS/RS/ES 256/384/512 (secret/PEM/JWK/JWKS, matches `kid`/`kty`)
  - Upload (`.jwt,.txt`), paste, sample, Copy Bearer/Header/Signature variants, download `jwt-header.json`/`jwt-payload.json`/`token.jwt`, share URL (secrets/keys excluded), Send-To
- **Files:** `jwt/jwt.{ts,html,scss,util.ts}` (specs: `new-tools-part6.spec.ts`, `upgraded-tools.spec.ts`, `utils-coverage.spec.ts`)
- **Key entry points:** `JwtDecoder`; `toBase64Url`, `fromBase64Url`, `signJwtHmac`, `generateTestRsaKeypairPem`, `signJwtRsa`, `verifyJwtToken`, `createSampleJwt`. Web Crypto (`crypto.subtle`). **Quirks:** UI Sign tab omits RS384/512 (util supports them); HMAC verify preserves whitespace unless `trim()` is empty.

### Encode ↔ Decode (`/encode`; aliases: `/base64`, `/url-encode`, `/html-entities`)
- **What it does:** Encodes and decodes UTF-8 Base64/Base64URL, URL components/URIs, HTML entities, Hex bytes, and Unicode escape sequences, including binary file-to-Data-URI encoding and Base64 image preview.
- **Features:**
  - 5 codecs: `base64` (URL-safe, auto-strips `data:...;base64,`, binary file→Data URI drag/drop, live image preview w/ dimensions), `url` (full URI vs component, `+` for space), `html` (non-ASCII entities, 30 named entities), `hex` (uppercase, space-separated, fatal UTF-8 decode), `unicode` (escape-all, `\u{...}`/`\uXXXX`/`\xXX` decode)
  - Encode/Decode toggle + Swap, upload, sample per codec, download, share URL, Send-To (5 targets)
- **Files:** `encode-hub/encode-hub.{ts,html,scss}`, `encode-hub/codecs.util.ts` (specs: `tools-fixes.spec.ts`, `tool-options-upgrades.spec.ts`, `utils-coverage.spec.ts`)
- **Key entry points:** `EncodeHubTool`; `encodeBase64`, `decodeBase64`, `encodeHtmlEntities`, `decodeHtmlEntities`, `encodeHex`, `decodeHex`, `encodeUnicodeEscapes`, `decodeUnicodeEscapes`. **Quirks:** HTML toggle tooltip says hex but outputs decimal `&#...;`; binary upload puts placeholder text into `input`.

### Hash & Checksum (`/hash`)
- **What it does:** Computes cryptographic SHA digests, HMACs, and PBKDF2 derived keys from text or local binary files, verifies expected checksums, and generates HTML Subresource Integrity (SRI) attributes.
- **Features:**
  - Modes: **Digest / HMAC** and **PBKDF2 Key** (salt, iterations `1000..2_000_000`, `128`/`256`/`512`-bit)
  - Algorithms: `SHA-1`, `SHA-256`, `SHA-384`, `SHA-512`, `ALL`; encodings: `Hex` (uppercase toggle), `Base64`, `Base64URL`
  - Drag/drop & upload binary file hashing, expected checksum comparator, **Copy SRI** button, download `checksum.txt`, share URL (HMAC secret & file excluded), Send-To
- **Files:** `hash/hash.{ts,html,scss}` (self-contained, no `.util.ts`/spec)
- **Key entry points:** `HashGenerator` (`generate()`, `copySri()`, `loadFile()`, `clearFile()`). Web Crypto (`digest`, `HMAC`, `PBKDF2`; no MD5).

### X.509 Certificate Inspector (`/cert-decoder`)
- **What it does:** Parses X.509 PEM/DER certificates, standalone SPKI public key PEMs, and JWK/JWKS JSON locally using a custom ASN.1 DER parser, displaying metadata, SANs, validity status, and SHA-256/SHA-1 thumbprints.
- **Features:** X.509 PEM/DER, SPKI PEM, JWK/JWKS #1; extracts version, serial/kid, algorithms, Subject/Issuer, validity pill, SAN chips (`DNS`, IPv4 `IP`, `URI`), click-to-copy SHA-256/SHA-1 thumbprints, syntax-highlighted JSON summary, synthetic Sample PEM/JWK, copy variants, download `cert-summary.json`, share URL, Send-To
- **Files:** `cert-decoder/cert-decoder.{ts,html,scss,util.ts}` (specs: `new-tools.spec.ts`, `utils-coverage.spec.ts`)
- **Key entry points:** `CertDecoderTool`; `parseAsn1Node`, `parseCertificateOrJwk`, `computeDerThumbprints`, `buildSamplePemCertificate`. **Quirks:** 16 known OIDs; SAN IP is IPv4-only; `rawSummaryJson` collapses duplicate RDNs.

### TOTP Authenticator / 2FA (`/totp`)
- **What it does:** Generates live 6-digit RFC 6238 TOTP one-time codes every second from a Base32 secret using Web Crypto HMAC, verifies candidate codes, and builds the corresponding `otpauth://` provisioning URI.
- **Features:** `SHA-1`/`SHA-256`/`SHA-512`, Base32 secret + RFC 6238 test secret, live 30s countdown, verify code matcher, `otpauth://` URI output, handoff extracts `secret=`, download `totp-code.txt`/`totp-uri.txt`
- **Files:** `totp/totp.ts` (inline), `totp/totp.util.ts` (spec: `new-tools-part6.spec.ts`)
- **Key entry points:** `TotpTool`; `decodeBase32`, `generateTotpCode`, `buildOtpAuthUri`. **Quirks:** UI hardcodes 6 digits/30s/DevTools issuer, no ±1 step skew tolerance, `shareTool="totp"` omits `[shareState]`.

### Password & Entropy Tool (`/password-tool`)
- **What it does:** Generates CSPRNG batches of 5 random passwords or hyphenated word passphrases and calculates pool size, entropy bits, strength rating, and actionable feedback for the first line.
- **Features:** Modes: Random Password (symbols toggle, excludes `l`/`I`/`O`/`0`/`1`) & Word Passphrase (50-word list); length input (`4–64`); live strength/entropy/rating analyzer (`Weak`/`Fair`/`Strong`/`Very Strong`), download `passwords.txt`
- **Files:** `password-tool/password-tool.ts` (inline), `password-tool/password-tool.util.ts` (spec: `new-tools-part6.spec.ts`)
- **Key entry points:** `PasswordTool`; `generateCryptoPassword`, `generatePassphrase`, `analyzePasswordStrength`. **Quirks:** passphrase mode uses direct word count (`3–12`, default `5`); `shareTool` omits `[shareState]`.

### Unix chmod Calculator (`/chmod`)
- **What it does:** Interactive owner/group/other `rwx` and special-bit (`setuid`, `setgid`, `sticky`) matrix converting bidirectionally between Unix octal modes, symbolic strings, and `chmod` command output.
- **Features:** Quick presets (`0755`, `0644`, `0600`), direct octal input (`3–4` digits), directory + special bits + 3×3 matrix toggles, symbolic `s`/`S`/`t`/`T`, download `chmod.sh`
- **Files:** `chmod/chmod.ts` (inline), `chmod/chmod.util.ts` (spec: `new-tools-part6.spec.ts`)
- **Key entry points:** `ChmodTool`; `chmodToOctal`, `chmodToSymbolic`, `parseChmodOctal`.

---

## Text (6 tools)

### Text & Line Formatter (`/text-format`, alias `/line-transformer`)
- **What it does:** Cleans, trims, wraps with prefix/suffix, deduplicates, sorts, reverses, joins, and numbers multi-line text either per line or per word.
- **Features:** Scopes: `line` (`/text-format`) & `word` (`/line-transformer`); prefix/suffix, join + separator, collapsible filters (trim trailing/leading, remove blanks, dedupe, sort A–Z/desc, reverse, number lines, case-insensitive), Swap, upload, download `formatted-text.txt`, share URL, Send-To (5 targets)
- **Files:** `text-format/text-format.{ts,html,scss,spec.ts}`
- **Key entry points:** `TextFormat` (`setScope`, `toggle`, `swapOutputToInput`, `process`). **Quirks:** detects `/line-transformer` via `globalThis.location`; processing order differs between `word` and `line` scopes; `shareState` omits the 8 checkbox flags.

### Text Case Converter (`/text-case`)
- **What it does:** Simultaneously converts text or multi-line identifier lists into 11 casing conventions side by side with individual and bulk copy/export.
- **Features:** 11 live cards (`UPPER`, `lower`, `Title`, `Sentence`, `camel`, `Pascal`, `snake`, `kebab`, `CONSTANT`, `dot`, `Train`), line-by-line toggle, smart identifier tokenizer, per-card copy, Copy All, download `case-conversions.txt`, share URL, Send-To (3 targets)
- **Files:** `text-case/text-case.{ts,html,scss}`
- **Key entry points:** `TextCase` (`convert`, `convertSingle`, `toWords`).

### Regex Tester (`/regex`)
- **What it does:** Tests JavaScript regular expressions against text with match lists, capture group badges, inline highlights, live replacements, and code export for TypeScript/JS, Java, and C#.
- **Features:** 3 modes (`Match`, `Replace`, `Export Code`), flags `g`/`i`/`m`/`s`/`u`, 5 presets (Email, UUID, URL, IPv4, Named Date), Match List vs Highlight view, zero-length match guard, copy variants (JSON matches, `/pattern/flags`), download, share URL, Send-To
- **Files:** `regex/regex.{ts,html,scss}`
- **Key entry points:** `RegexTester` (`setMode`, `toggleFlag`, `applyPreset`, `test`). **Quirks:** hides `$1` badges when named groups exist; Java/C# exporters omit `u` flag.

### Lorem Ipsum Generator (`/lorem`)
- **What it does:** Generates configurable Lorem Ipsum placeholder copy by character, word, sentence, or paragraph count in Plain, HTML, Markdown, or JSON format.
- **Features:** Units (`chars`/`words`/`sentences`/`paragraphs`), formats (`plain`/`html`/`md`/`json`), classic-start toggle, count (`1–1000`), stats badge, download `lorem.{txt,html,md,json}`, share URL, Send-To
- **Files:** `lorem/lorem.{ts,html,scss}`
- **Key entry points:** `LoremIpsum` (`generate`, `makeWords`). Uses `Math.random()`; no handoff consumer.

### Word, Char & Byte Counter (`/text-counter`)
- **What it does:** Measures Unicode-aware word counts, characters (with/without spaces), lines, sentences, paragraphs, UTF-8 bytes, reading/speaking times, and top-12 word frequency.
- **Features:** Stop-word toggle (22 words), stat cards + top-12 word chips, downloadable report `text-stats.txt` (includes UTF-8 bytes, speaking time ~135 wpm, non-empty lines), upload, share URL
- **Files:** `text-counter/text-counter.ts` (inline), `text-counter/text-counter.util.ts` (spec: `new-tools-part6.spec.ts`)
- **Key entry points:** `TextCounterTool`; `analyzeTextMetrics`.

### Markdown Preview & HTML (`/markdown-preview`)
- **What it does:** Parses Markdown into a safe AST for live XSS-safe Angular preview (no `[innerHTML]`) and exports escaped, syntax-highlighted HTML.
- **Features:** Views: Rendered Preview & Sanitized HTML; headings, paragraphs, blockquotes, rules, lists, fenced code, GFM tables, bold/italic/code/links; `sanitizeHref()` allows only `http:`/`https:`/`mailto:`/`#`; upload (`.md,.markdown,.txt`), download `document.html`, share URL
- **Files:** `markdown-preview/markdown-preview.ts` (inline), `markdown-preview/markdown-preview.util.ts` (spec: `new-tools-part6.spec.ts`)
- **Key entry points:** `MarkdownPreviewTool`; `parseMarkdownInline`, `parseMarkdownAst`, `renderMarkdownToSafeHtml`, `SAMPLE_MARKDOWN`.

---

## Angular / .NET / Java (13 tools)

### C# Class ↔ TypeScript Interface (`/csharp-ts`)
- **What it does:** Bidirectionally converts C# classes, records, structs, interfaces, and enums into TypeScript interfaces/types and vice versa.
- **Features:** C#→TS (`camelCase`, `interface`|`type`, nullable style, `DateTime as Date`) & TS→C# (records, `decimal`|`int`|`double`, namespace, `[JsonPropertyName]`); handles collections, `byte[]`, dicts, `ValueTuple`, unwraps `Task`/`ActionResult`, skips `[JsonIgnore]`/`static`/`const`, nested types; Swap, upload, download `models.ts`/`Models.cs`, share URL, Send-To (3 targets)
- **Files:** `dotnet-tools/csharp-ts/csharp-ts.{ts,html,scss,util.ts}` (spec: `dotnet-tools/dotnet-tools.spec.ts`)
- **Key entry points:** `CsharpTsTool`; `csharpToTypeScript`, `typeScriptToCSharp`.

### Enum ↔ TypeScript Options (`/enum-converter`)
- **What it does:** Converts C# enums into TypeScript enums/unions/`as const` objects with dropdown option arrays or Java enums, and converts TypeScript enums/`as const`/literal unions back into C# enums.
- **Features:** 5 modes (`C#→TS Enum+Options`, `C#→TS Union+Options`, `C#→TS as const`, `C#→Java Enum`, `TS→C# Enum`), namespace & `JsonStringEnumConverter`, parses `[Description]`/`[Display]`/`[EnumMember]`, hex/negative values, Swap, upload, download, share URL, Send-To
- **Files:** `dotnet-tools/enum-converter/enum-converter.{ts,html,scss,util.ts}` (spec: `dotnet-tools/dotnet-tools.spec.ts`)
- **Key entry points:** `EnumConverterTool`; `convertEnumCode`, `parseCSharpEnums`, `parseTsEnums`.

### Angular Reactive Form Generator (`/ng-form`)
- **What it does:** Generates typed Angular `NonNullableFormBuilder` `FormGroup` code, validation templates (Material or plain HTML), and Angular Material table boilerplate from C# DTOs, TypeScript interfaces, or JSON objects.
- **Features:** 4 output tabs (`ts`, `html`, `both`, `mat-table`), `formName`, Material toggle, auto-detects JSON/TS/C#, parses `record` params + properties + DataAnnotations (`[Required]`, `[EmailAddress]`, `[Phone]`, `[CreditCard]`, `[Url]`, `[StringLength]`, `[MaxLength]`, `[MinLength]`, `[Range]`, `[RegularExpression]`, `[Compare]`), copy TS/HTML variants, upload, download, share URL, Send-To
- **Files:** `dotnet-tools/ng-form/ng-form.{ts,html,scss,util.ts}` (specs: `new-tools.spec.ts`, `new-tools-part6.spec.ts`)
- **Key entry points:** `NgFormTool`; `generateAngularForm`. **Quirks:** TS parser skips arrays/inline objects.

### cURL / OpenAPI → Client Code (`/api-client`)
- **Aliases:** `/curl-client`, `/openapi-client`, `/spring-client`
- **What it does:** Converts cURL commands or OpenAPI 3 / Swagger 2 (YAML or JSON) specs into typed HTTP client or Spring Boot controller code across 8 targets.
- **Features:** Input auto-detect (`curl` / `openapi`); 8 targets (`angular`, `fetch`, `csharp`, `dothttp`, `spring-restclient`, `spring-exchange`, `spring-webclient`, `spring-controller`); Angular view (`Full`/`Service`/`Models`); naming/package/basePath options; bash/CMD/PowerShell cURL continuations; OpenAPI stats badge; 3 samples; upload, download, share URL, Send-To (4 targets)
- **Files:** `api-client/api-client.{ts,html,scss,util.ts}`, `dotnet-tools/curl-client/curl-client.util.ts`, `dotnet-tools/openapi-client/openapi-client.util.ts`, `java-tools/spring-client/spring-client.util.ts`
- **Key entry points:** `ApiClientTool`; `detectApiInputKind`, `generateApiCode`, `parseCurlCommand`, `curlToCode`, `generateAngularOpenApiClient`, `generateSpringCode`. **Quirks:** `serviceName` only consumed by Angular OpenAPI; OpenAPI→`fetch`/`csharp` skip DTO models/query params.

### Config ↔ .env / YAML (`/config-env`)
- **Aliases:** `/appsettings-env`, `/spring-config`
- **What it does:** Converts hierarchical and flat configuration files across JSON, YAML, `.properties`, `.env`, Azure/Key Vault formats, Kubernetes/Compose manifests, and Spring Boot `@ConfigurationProperties` Java 21 records.
- **Features:** 4 inputs (`JSON`, `YAML`, `.properties`, `.env`), 11 outputs (`env-dotnet`, `env-docker`, `azure-json`, `keyvault`, `yaml`, `properties`, `json`, `k8s-configmap`, `k8s-secret`, `docker-compose`, `spring-record`), `Mask Secrets` (also redacts URL share links), `Quote Values`, Spring prefix/package, prototype-pollution guards, Swap, upload, download, Send-To (7 targets)
- **Files:** `config-env/config-env.{ts,html,scss,util.ts}`, `dotnet-tools/appsettings-env/appsettings-env.util.ts`, `java-tools/spring-config/spring-config.util.ts`
- **Key entry points:** `ConfigEnvTool`; `convertConfig`, `appsettingsToEnv`, `envToAppsettings`, `parseSpringProperties`, `convertSpringConfig`.

### Log & Stack Trace Unescaper (`/log-unescape`)
- **What it does:** Unescapes JSON/Serilog/Spring structured logs and multi-line stack traces with optional framework-frame folding, or escapes raw text into JSON, C#, Java, SQL, or Regex string literals.
- **Features:** 8 modes (`unescape`, `escape-json`, `escape-csharp`, `escape-csharp-verbatim`, `escape-csharp-raw`, `escape-sql`, `escape-regex`, `escape-java`), auto-extracts `Timestamp`/`Level`/`Logger`/`TraceId`/`Message`/`Exception`, `Collapse Framework Frames` toggle + counts, quick copy TraceId/Exception, Swap, Spring/Serilog samples, upload, download `log-output.txt`, share URL, Send-To (4 targets)
- **Files:** `dotnet-tools/log-unescape/log-unescape.{ts,html,scss,util.ts}`
- **Key entry points:** `LogUnescapeTool`; `processLogOrString`, `unescapeEscapedText`.

### Maven ↔ Gradle Converter (`/maven-gradle`)
- **What it does:** Converts Maven `pom.xml` dependencies, scopes, properties, parent Spring Boot metadata, and exclusions into Gradle Groovy DSL, Gradle Kotlin DSL, or Gradle Version Catalog (`libs.versions.toml`), and converts Gradle dependencies back to Maven XML.
- **Features:** 4 directions (`Groovy`, `Kotlin DSL`, `libs.versions.toml`, `Gradle→Maven`), resolves `${prop}` versions, Spring Boot parent + Java toolchain detection, splits Lombok into `compileOnly`+`annotationProcessor`, Swap, upload, download, share URL, Send-To
- **Files:** `java-tools/maven-gradle/maven-gradle.{ts,html,scss,util.ts}` (spec: `java-tools/java-tools.spec.ts`)
- **Key entry points:** `MavenGradleTool`; `convertBuildFile`, `parseMavenDependencies`, `convertMavenToGradle`, `convertMavenToVersionCatalog`, `parseGradleDependencies`, `convertGradleToMaven`.

### DTO → FluentValidation / DataAnnotations (`/dto-validator`)
- **What it does:** Parses C# DTO class/record properties and scaffolds either a FluentValidation `AbstractValidator<T>` class or a DataAnnotations-annotated C# DTO.
- **Features:** 2 targets (`FluentValidation`, `DataAnnotations DTO`), maps attributes & name heuristics (`email`, `phone`, `url`, `Range`, `StringLength`, `Regex`), upload (`.cs,.txt`), download, share URL
- **Files:** `dotnet-tools/dto-validator/dto-validator.ts` (inline), `dotnet-tools/dto-validator/dto-validator.util.ts` (spec: `new-tools-part6.spec.ts`)
- **Key entry points:** `DtoValidatorTool`; `parseCSharpDtoForValidation`, `generateDtoValidationCode`. **Quirk:** parser matches `{ get; set; }` only (not positional `record` params).

### .NET Minimal API / Controller Scaffolder (`/dotnet-endpoints`)
- **What it does:** Scaffolds 5 ASP.NET Core CRUD endpoints (GET list/by id, POST, PUT, DELETE) from a C# DTO as either Minimal API `MapGroup` endpoints or an `[ApiController]` class.
- **Features:** 2 styles (`Minimal API` `TypedResults`, `[ApiController]`), route prefix input (default `/api/orders`), `CancellationToken`, upload (`.cs,.txt`), download, share URL
- **Files:** `dotnet-tools/dotnet-endpoints/dotnet-endpoints.ts` (inline), `dotnet-tools/dotnet-endpoints/dotnet-endpoints.util.ts`
- **Key entry points:** `DotnetEndpointsTool`; `generateDotnetEndpoints`. Shared dep: `parseCSharpDtoForValidation`.

### .NET ↔ Angular Date Format Tester (`/date-format-tester`)
- **What it does:** Translates .NET `DateTime` custom format specifiers into Angular `DatePipe` patterns and shows live formatted previews alongside a token reference table.
- **Features:** 3 presets (`ISO DateTime`, `Readable`, `UTC Precision`), live `.NET` vs `DatePipe` output snippet, 11-row reference table, download `date-format.txt`, share URL
- **Files:** `dotnet-tools/date-format-tester/date-format-tester.ts` (inline), `dotnet-tools/date-format-tester/date-format-tester.util.ts`
- **Key entry points:** `DateFormatTesterTool`; `DATE_TOKEN_REFERENCE`, `translateDotnetToAngularDateFormat`, `formatSampleDateByPattern`. **Quirk:** `formatSampleDateByPattern` uses local browser TZ. `supportsEditorPrefs: false`.

### C# Controller → Angular HttpClient (`/ng-service-gen`)
- **What it does:** Parses an ASP.NET Core `[ApiController]` class and generates a root-injectable Angular `HttpClient` service with typed `Observable<T>` methods and stub DTO interfaces.
- **Features:** Resolves `[Route]`/`[controller]` & `[HttpGet|Post|Put|Patch|Delete]`, strips `Async`/`CancellationToken`/`[FromBody]`, unwraps `Task<T>`/`ActionResult<T>`/collections, emits stub DTO interfaces, upload (`.cs,.txt`), download `api.service.ts`, share URL
- **Files:** `dotnet-tools/ng-service-gen/ng-service-gen.ts` (inline), `dotnet-tools/ng-service-gen/ng-service-gen.util.ts`
- **Key entry points:** `NgServiceGenTool`; `generateAngularServiceFromCSharp`. **Quirk:** does not emit `HttpParams` for query params.

### Full-Stack Slice Generator (.zip) (`/fullstack-slice`)
- **What it does:** Generates a cohesive 11-file full-stack feature slice (SQL DDL + CRUD procs, EF Core entity/DbContext, FluentValidation, Minimal API or `[ApiController]`, Angular model/service/form/table, `.http` requests, and JSON fixture) from one SQL DDL, JSON, or C# DTO contract and exports it as a pure-JS `.zip` bundle.
- **Features:** Auto/SQL/JSON/C# inputs, 4 SQL dialects, Minimal API vs Controller, entity/namespace/Material/EF toggles, 3 samples, layer filter tabs (`All`/`SQL`/`DOTNET`/`Angular`/`Tests`), Download `.zip` (`buildZipArchive`), Copy File/All, Send-To, 3 palette actions
- **Files:** `fullstack-slice/fullstack-slice.{ts,html,scss,util.ts,spec.ts}`
- **Key entry points:** `FullstackSliceTool`; `detectSliceInputKind`, `generateFullStackSlice`, `SLICE_SAMPLES`. Draft key: `dev-tools-draft:fullstack-slice`. Shared deps: reuses 8 tool utils + `shared/zip.util.ts`. `supportsEditorPrefs: false`.

### EF Core / LINQ ↔ SQL Helper (`/linq-sql`)
- **What it does:** Translates common EF Core / LINQ method chains to SQL across 4 dialects or converts SQL `SELECT` queries back to C# LINQ while surfacing EF Core performance warnings.
- **Features:** Bidirectional `linq-to-sql` / `sql-to-linq`, Swap Direction, 4 dialects (`tsql`, `postgres`, `mysql`, `sqlite`), EF Core perf checks (missing `AsNoTracking()`, client-side `.ToList().Where()`, `.Contains(ids)` parameter limits, non-SARGable `.ToLower()`/`.ToUpper()`, multiple `.Include()` without `.AsSplitQuery()`), syntax-highlighted output, share URL, download `query.sql`/`Query.cs`
- **Files:** `linq-sql/linq-sql.ts` (inline), `linq-sql/linq-sql.util.ts`
- **Key entry points:** `LinqSqlTool`; `convertLinqSql()`, `SAMPLE_LINQ`, `SAMPLE_SQL_FOR_LINQ`. Draft key: `dev-tools-draft:linq-sql`.

---

## Utilities (21 tools)

### URL / Query String ↔ JSON (`/query-string`)
- **What it does:** Parses full URLs or raw query strings into editable grouped JSON and parameter tables, and serializes JSON objects back into encoded URLs or query strings.
- **Features:** `query-to-json` / `json-to-query` + Swap, Sort Keys, Skip Empty, `+` for spaces, Base URL, Code/Tree views, editable params table w/ context menu, `fetch()`/`curl` copy variants, 40-step Undo/Redo (`Ctrl/Cmd+Z`/`Y`), 5 palette actions, prototype-pollution guard, Send-To (7 targets)
- **Files:** `query-string/query-string.{ts,html,scss,util.ts,util.spec.ts}`
- **Key entry points:** `QueryStringTool`; `parseQueryToJson`, `jsonToQueryString`, `rebuildQueryUrlFromEntries`, `buildQueryFetchSnippet`, `buildQueryCurlSnippet`. Draft key: `dev-tools-draft:query-string`.

### UUID & Token Generator (`/uuid`)
- **What it does:** Generates CSPRNG batches of UUID v4/v7/v5, ULIDs, hex, Base64URL, and alphanumeric secrets, and inspects any UUID/ULID for version, variant, URN, Base64, and embedded timestamp.
- **Features:** 7 formats (`uuid`, `uuidv7`, `uuidv5`, `ulid`, `hex`, `base64url`, `alnum`), batch `1–50`, length presets, hyphens/uppercase toggles, built-in Inspector, bulk output (`Lines`/`JSON`/`SQL List`/`C# Array`), per-row actions & context menu, 40-step Undo/Redo, 4 palette actions, Send-To (3 targets)
- **Files:** `uuid-generator/uuid-generator.{ts,html,scss,util.ts}`
- **Key entry points:** `UuidGenerator`; `generateUuidV4`, `generateUuidV7`, `generateUuidV5`, `generateUlid`, `inspectUuidOrUlid`, `formatBulkTokens`. Draft key: `dev-tools-draft:uuid`. `supportsEditorPrefs: false`.

### Timestamp Converter (`/timestamp`)
- **What it does:** Converts Unix timestamps (`s`/`ms`/`µs`/`ns`) and ISO/date strings bidirectionally, computes duration diffs (`T2 − T1`), and provides a live multi-city World Clock with workday overlap and DST diagnostics.
- **Features:**
  - Live epoch ticker (Pause/Resume, Fill Now), display TZ selector (8 presets + custom IANA w/ validation)
  - World Clock: 33 cities + custom IANA, 12h/24h, 4 views (`cards`, `compact`, `timeline` 24h axis w/ keyboard slider & DST badges, `widget`), pop-out Widget & City modals (focus-trapped), Work Schedule drawer (Standard/Night/custom, overlap segments across 23h/25h DST days), TC39 `Temporal` vs `Intl/Date` badge
  - Timestamp → Date (auto/s/ms/µs/ns, quick offsets `-1d..+7d`, ISO/SQL/RFC 2822/Zoned/.NET Ticks/Relative), Date → Timestamp (`datetime-local`), Duration Diff (`T2 − T1`), share URL
- **Files:** `timestamp/timestamp.{ts,html,scss,spec.ts}`, `timestamp/dst-timeline.util.ts`, `timestamp/temporal-compat.ts`
- **Key entry points:** `TimestampTool`; `detectTimestampUnit`, `formatRelativeTime`, `parseTimestampInput`, `parseDateStringInput`, `toSqlTimestampUtc`, `toDotNetTicks`, `computeDurationDiff`, `resolveZonedWallTimeInstant`, `detectZoneDstInfo`, `computeBusinessOverlapSummary`, `detectTemporalSupport`. Storage key: `timestamp-world-clock-work-schedule-v1`. `supportsEditorPrefs: false`.

### CRON Schedule Parser (`/cron`)
- **What it does:** Parses 5-field standard and 6-field (.NET NCrontab / Spring) CRON expressions or macros into plain-English explanations, field breakdowns, upcoming run previews, and ready code snippets.
- **Features:** 5-field & 6-field leading-seconds, macros (`@daily`, etc.), visual dropdown builder, 6 presets, next runs (`5`/`8`/`15`/`25` across 6 TZs, bounded 366d/600k guard), snippet tabs (`C#`, `Spring`, `K8s CronJob`, `Linux crontab`), share URL, Send-To
- **Files:** `dotnet-tools/cron-tool/cron-tool.{ts,html,scss}`, `dotnet-tools/cron-tool/cron.util.ts`
- **Key entry points:** `CronTool`; `parseCronExpression`.

### CIDR / IP Subnet Calculator (`/cidr`)
- **What it does:** Calculates IPv4 subnet ranges, netmasks, wildcard masks, cloud usable hosts, binary representations, IP containment, CIDR overlap, and subnet splits/supernets.
- **Features:** Accepts CIDR, IP+netmask, or bare IP; live IP containment & CIDR overlap checks, 5 presets, AWS/Azure `-5` host count, RFC 1918/scope & IP class, binary view, Supernet zoom-out, `/n+1..4` splits, Nginx/Terraform copy variants, download `subnet-summary.json`, share URL
- **Files:** `dotnet-tools/cidr/cidr.{ts,html,scss,util.ts}`
- **Key entry points:** `CidrTool`; `ipToInt`, `intToIp`, `parseCidr`, `isIpInCidr`, `splitCidrSubnets`, `supernetCidr`, `doCidrsOverlap`. `supportsEditorPrefs: false`.

### Color & Contrast Checker (`/color-contrast`)
- **What it does:** Evaluates WCAG 2.1 contrast ratios for HEX, RGB/RGBA, and HSL/HSLA color pairs with alpha compositing, one-click AA/AAA foreground auto-fixing, and multi-color palette auditing.
- **Features:** Color pickers + text inputs (HEX/RGB/HSL w/ alpha), 5 presets, Swap, live preview + AA/AAA matrix, Auto-Fix AA (`4.5:1`) / AAA (`7:1`), normalized tokens + `:root` CSS download, multi-color Palette Contrast Audit
- **Files:** `color-contrast/color-contrast.{ts,html,scss,util.ts}`
- **Key entry points:** `ColorContrastTool`; `parseColor`, `formatColorFormats`, `relativeLuminance`, `evaluateContrast`, `suggestContrastForeground`. `supportsEditorPrefs: false`.

### Number Base & Byte Size Converter (`/number-byte-converter`)
- **What it does:** Converts arbitrary-precision integers (`BigInt`) across Binary, Octal, Decimal, and Hex, and converts storage quantities across SI (decimal) and IEC (binary) byte units.
- **Features:** Input base (`Dec`/`Hex`/`Bin`/`Oct` w/ prefixes & separators), BigInt conversions, `B`/`KB`/`KiB`/`MB`/`MiB`/`GB`/`GiB`/`TB`/`TiB`, handoff auto-detect, share URL
- **Files:** `number-byte-converter/number-byte-converter.ts` (inline), `number-byte-converter/number-byte-converter.util.ts`
- **Key entry points:** `NumberByteConverterTool`; `BYTE_UNITS`, `parseBigIntInBase`, `formatIntegerBases`, `convertByteSizes`. `supportsEditorPrefs: false`.

### HTTP Status & Header Reference (`/http-reference`)
- **What it does:** Searchable reference table of 18 common HTTP status codes (with ASP.NET `StatusCodes.*` constants) and 8 key HTTP request/response headers with copyable snippets.
- **Features:** 2 tabs (`Status Codes`, `HTTP Headers`), live search, click row for snippet panel, download `http-snippet.txt`
- **Files:** `http-reference/http-reference.ts` (inline), `http-reference/http-reference.util.ts`
- **Key entry points:** `HttpReferenceTool`; `HTTP_STATUS_CODES`, `HTTP_HEADERS_REF`. `supportsEditorPrefs: false`.

### SemVer Comparer & Range Tester (`/semver`)
- **What it does:** Compares two SemVer 2.0 versions (including prereleases and build metadata), tests npm/NuGet range constraints, computes next patch/minor/major bumps, and sorts multi-version lists.
- **Features:** `^`/`~`/`>=`/`<=`/`>`/`<`/`=`/`*`/`x` space-AND ranges, A vs B relation, next patch/minor/major bumps, High→Low multi-version sort, download `semver-report.txt`, share URL
- **Files:** `semver/semver.ts` (inline), `semver/semver.util.ts`
- **Key entry points:** `SemverTool`; `parseSemver`, `compareSemver`, `satisfiesSemverRange`. `supportsEditorPrefs: false`.

### Docker Compose & K8s Validator (`/k8s-compose-validator`)
- **What it does:** Parses single or multi-document Docker Compose and Kubernetes YAML manifests offline, flags structural and best-practice issues, and outputs syntax-highlighted JSON.
- **Features:** Auto-detects `kubernetes`/`compose`/`yaml`, multi-doc `---`/`...`, checks required fields, `:latest` tags, missing `healthcheck`/`readinessProbe`/`resources.limits`, 2 samples, upload (`.yml,.yaml,.txt`), download `manifest.json`, share URL
- **Files:** `k8s-compose-validator/k8s-compose-validator.ts` (inline), `k8s-compose-validator/k8s-compose-validator.util.ts`
- **Key entry points:** `K8sComposeValidatorTool`; `validateInfraManifestYaml`. Shared dep: `yamlToJson`.

### QR Code Generator (SVG) (`/qr-generator`)
- **What it does:** Generates crisp client-side vector SVG and 512×512 PNG QR codes (ISO/IEC 18004 Byte mode, ECC Level L, Versions 1–6 up to 134 UTF-8 bytes) without any network calls.
- **Features:** Pure TS GF(256) Reed-Solomon encoder, 8 masks w/ run-penalty scoring, dark/light pickers, URL/Wi-Fi presets, SVG preview/copy/download (`qrcode.svg`), 512×512 PNG download, share URL
- **Files:** `qr-generator/qr-generator.ts` (inline), `qr-generator/qr-generator.util.ts`
- **Key entry points:** `QrGeneratorTool`; `generateQrSvg`. `supportsEditorPrefs: false`.

### CSS Token & Gradient Studio (`/css-studio`)
- **What it does:** Builds dark/light `:root` and `.dark-theme` CSS variables, linear/radial gradients, box shadows, and `px ↔ rem` spacing scales with live theme previews, SVG Studio handoff, and ZIP export.
- **Features:** Linear/radial gradient + dark tint auto-gen, box shadow sliders, light/dark surface pickers, bidirectional `px ↔ rem` (`Root px` `8–32`), live preview cards, `tokens.css` & W3C `tokens.json`, `Send to SVG Library`, `Export Kit .zip`, Send-To (3 targets)
- **Files:** `css-studio/css-studio.ts` (inline), `css-studio/css-studio.util.ts`
- **Key entry points:** `CssStudioTool`; `buildCssGradient`, `buildCssBoxShadow`, `pxToRem`, `remToPx`, `tintHexForDark`, `buildCssStudioTokenBundle`. `supportsEditorPrefs: false`.

### SVG Editor & Token Studio (`/svg-optimizer`, alias `/svg-editor`)
- **What it does:** Combines an AST-based SVG optimizer/XSS sanitizer, an interactive vector drawing editor, a batch `<symbol>` sprite builder, and a dark/light CSS Design Token Icon Library generator with ZIP export.
- **Features:**
  - 4 modes: `single` (Optimizer: 5 presets, 14 passes, precision `0–5`, side-by-side/split/after compare, color remapping, PNG 16–512px export, CSS/React TSX/Angular/Vue 3 codegen), `editor` (drawing tools `V`/`R`/`C`/`E`/`L`/`G`/`S`/`P`/`T`, move/resize/rotate, multi-select, `Ctrl+G`/`Ctrl+Shift+G` group, `Ctrl+D`, arrows, 30-step Undo/Redo, snap grid, layer tree, autosave draft), `batch` (multi-file `<symbol>` sprite builder), `library` (`--css-var` Light/Dark bindings, token import, 6 generated files, `.zip` export)
- **Files:** `svg-optimizer/svg-optimizer.{ts,html,scss}`, `svg-optimizer/_svg-design-system.scss`, `svg-optimizer/svg-optimizer.util.ts`, `svg-optimizer/svg-editor.util.ts`, `svg-optimizer/svg-design-system.util.ts`, `svg-optimizer/svg-optimizer.spec.ts`
- **Key entry points:** `SvgOptimizerTool`; `optimizeSvg`, `buildSvgSprite`, `parseSvgForEditor`, `serializeEditorDocument`, `generateDesignSystemPackage`. Storage key: `dev-tools.svg-editor.draft.v1`.

### X-Ray Omni-Paste (`/xray`)
- **What it does:** Recursively peels nested escaped strings, relaxed JSON, JWTs, Base64/Gzip, Hex, URLs, HTML entities, cURL commands, logs, and X.509 certs, extracts embedded artifacts, and auto-redacts secrets locally.
- **Features:** Peel depth (`4`/`6`/`8`), `Auto-Mask Secrets`, 3 samples (`Incident Log`, `cURL + JWT`, `Hex + URL`), 3 tabs (`Layers` tree, `Artifacts` cards w/ Open-in-Tool, `Redacted`/`Unescaped`), sync + async Gzip (`DecompressionStream`, 500k cap), context menus, 3 palette actions, Send-To
- **Files:** `xray-paste/xray-paste.{ts,html,scss}`, `xray-paste/xray.util.ts`, `xray-paste/xray.spec.ts`
- **Key entry points:** `XrayPasteTool`; `analyzeXraySync`, `analyzeXrayAsync`, `extractSecretsAndRedact`, `XRAY_SAMPLES`. Draft key: `dev-tools-draft:xray`. `supportsEditorPrefs: false`.

### Zero-Server P2P War Room (`/war-room`)
- **What it does:** Syncs live payload diffs, a shared incident scratchpad, and peer chat across browser tabs (`BroadcastChannel`) or remote machines (`WebRTC DataChannel` with QR/token signaling) using zero backend server.
- **Features:** Room code (`WR-XXXXXX`), hash auto-join (`?room=`), 3 tabs (`Synced Diff`, `Scratchpad & Chat` CRDT LWW + 100-item chat, `QR & WebRTC Pairing`), multi-tab `BroadcastChannel`, WebRTC w/ optional Google STUN (off by default), compressed signaling tokens (`WR1:`/`WR0:`), paginated QR frame chunks (`WRC:i/n:`), 3 palette actions
- **Files:** `war-room/war-room.{ts,html,scss,util.ts,spec.ts}`
- **Key entry points:** `WarRoomTool`; `generateRoomCode`, `mergeWarRoomState`, `computeWarRoomDiff`, `encodeSignalPacket`, `decodeSignalPacket`, `buildRoomInviteQr`, `buildSignalQrChunks`. `supportsEditorPrefs: false`.

### WebMCP Agent Bridge (`/webmcp`)
- **What it does:** Exposes 20 deterministic browser-local Dev Tools utilities to AI agents via `navigator.modelContext` and `window.__devToolsMcp`, with an interactive JSON runner, schema viewer, manifest exporter, and call log.
- **Features:** Enable/disable toggle (persisted), mirrors to `window.__devToolsMcp`, 20 lazy-loaded tools (19 `readOnly` + `devtools_open_tool`), 3 tabs (`Runner & Output`, `JSON Schema`, `Call Log` capped at 50), export `webmcp-manifest.json` (`webmcp/1.0`)
- **Files:** `webmcp/webmcp.{ts,html,scss,spec.ts}`, `webmcp/webmcp.service.ts`
- **Key entry points:** `WebMcpTool`, `WebMcpService` (initialized by `app.ts` on startup). Storage key: `dev-tools-webmcp-enabled-v1`. `supportsEditorPrefs: false`.

### Time-Travel History (`/time-travel`)
- **What it does:** Lists, filters, scrubs, diffs, pins, and restores auto-captured browser-local drafts and copied outputs across Dev Tools with one-click rollback.
- **Features:** Auto-capture toggle, Pinned/Tool/Search filters, timeline range scrubber, context menu, `Payload` (Restore w/ `skipTimeTravel: true`, X-Ray, Copy, Download) & `Diff vs Baseline` tabs, Demo seed, Clear Unpinned, capped at 120 snapshots (40k chars each)
- **Files:** `time-travel/time-travel.{ts,html,scss,util.ts,spec.ts}`
- **Key entry points:** `TimeTravelTool`; `recordTimeTravelSnapshot`, `readTimeTravelSnapshots`, `computeSnapshotDiff`, `onTimeTravelUpdated`. Storage keys: `dev-tools-time-travel-v1`, `dev-tools-time-travel-enabled-v1`. `supportsEditorPrefs: false`.

### HAR & Mock API Studio (`/mock-api`)
- **What it does:** Imports Chrome/Edge `.har` traces, OpenAPI 3 specs, or cURL commands to inspect request waterfalls, edit mock routes with chaos/latency rules, simulate requests in-browser, infer contracts, and export mock server code.
- **Features:** 2 presets, import drawer (`API / XHR only` filter) + `.har` file picker, 3-pane collapsible layout, 4 center tabs (`Trace & Waterfall`, `Mock Editor` w/ `{{params.id}}`/`{{query.page}}`/`{{uuid}}`/`{{now}}` & chaos %, `Contracts` TS/C#/Schema, `Export Backend` MSW v2/Angular/.NET/Express/OpenAPI 3), live simulator + 25-entry log, Send-To (4 targets), 3 palette actions
- **Files:** `mock-api/mock-api.{ts,html,scss,util.ts,spec.ts}`
- **Key entry points:** `MockApiStudioTool`; `parseHarToMockRoutes`, `importOpenApiOrCurlToRoutes`, `simulateMockApiRequest`, `inferMockRouteContracts`, `exportMockBackendCode`. Draft key: `dev-tools-draft:mock-api`. `supportsEditorPrefs: false`.

### PII Scrubber & Seed Factory (`/data-shield`)
- **What it does:** Detects and deterministically masks PII across JSON, CSV, SQL INSERT dumps, and logs with compliance scores, or synthesizes FK-ordered relational seed data from SQL `CREATE TABLE` DDL.
- **Features:** Modes: `scrub` (5 strategies `pseudonymize`/`partial`/`synthetic`/`redact`/`keep`, salt rotation, Privacy Score, 12 PII categories tagged GDPR/CCPA/HIPAA/SOX, per-field overrides) & `seed` (1–50 rows/table, PRNG seed, null %, 4 SQL dialects, SQL/JSON/EF Core/TS output, topological FK order); dual Monaco editors, 3 presets, upload, Send-To (4 targets), 3 palette actions
- **Files:** `data-shield/data-shield.{ts,html,scss,util.ts,spec.ts}`
- **Key entry points:** `DataShieldTool`; `maskPiiValue`, `detectScrubFormat`, `scrubPayload`, `generateRelationalSeed`. Draft key: `dev-tools-draft:data-shield`. `supportsEditorPrefs: false`.

### Embeddable Swiss-Army Sidecar (`/sidecar`)
- **What it does:** Simulates the chromeless `?embed=1` Sidecar host bridge protocol interactively and generates ready-to-install extension/tab/widget scaffolds for VS Code, Chrome DevTools, MS Teams, and web portals.
- **Features:** 4 host scaffolds (`vscode`, `chrome` MV3, `teams`, `widget` iframe/bookmarklet), live `?embed=1` URL bar & Preview, interactive Host↔Sidecar `postMessage` simulator w/ 9 micro-transforms & wire log, dual Monaco editors, scaffold file tabs, 3 palette actions
- **Files:** `sidecar/sidecar.{ts,html,scss,util.ts,spec.ts}`
- **Key entry points:** `SidecarStudioTool`; `SIDECAR_HOSTS`, `SIDECAR_QUICK_ACTIONS`, `buildSidecarEmbedUrl`, `runSidecarQuickTransform`, `generateHostScaffold`. Draft key: `dev-tools-draft:sidecar`. `supportsEditorPrefs: false`.

### Git Command & .gitignore Builder (`/git-studio`)
- **What it does:** Generates safe, parameterized Git commands for recovery/history/branching workflows, validates Conventional Commits 1.0.0 messages, and assembles deduplicated stack-based `.gitignore` files.
- **Features:** 3 tabs (`Commands`, `Commit Lint`, `.gitignore`), 12 parameterized Git recipes (`undo-soft`, `undo-mixed`, `undo-hard`, `reflog-recover`, `squash-n`, `rebase-i`, `cherry-pick`, `bisect`, `branch-rename`, `tag-push`, `stash-ops`, `clean-untracked`) with safety ratings & notes, Conventional Commits linter (type/scope/breaking/length/blank-line/imperative checks, 0–100 score), 11-stack `.gitignore` builder (`node`, `angular`, `dotnet`, `java`, `python`, `vscode`, `jetbrains`, `macos`, `windows`, `docker`, `env`) with download, share URL
- **Files:** `git-studio/git-studio.ts` (inline), `git-studio/git-studio.util.ts`
- **Key entry points:** `GitStudioTool`; `buildGitCommand()`, `lintCommitMessage()`, `buildGitignore()`, `GIT_RECIPES`, `GITIGNORE_STACKS`. Draft key: `dev-tools-draft:git-studio`. `supportsEditorPrefs: false`. Included in `ESSENTIAL_TOOL_PATHS` & Tools Hub `everyday` Quick Workflows.

---

## Core Shell & Shared Modules

| Module | Path(s) | Purpose & Key Entry Points |
|---|---|---|
| **App Shell** | `app.ts`, `app.html`, `app.scss`, `app.routes.ts` | Root `App`: collapsible sidebar, `Ctrl/Cmd+K` palette, shortcuts (`?`, `Alt+L`, `Alt+W`, `Alt+S`, `Alt+X`, `Alt+H`), global paste banner, theme toggle (`dev-tools-theme`), settings import/export, changelog, SW update prompt, `?embed=1`/`?sidecar=1` Sidecar mode + Teams theme sync, Time-Travel auto-capture, lazy `WebMcpService.init()`. Keys: `dev-tools-theme`, `dev-tools-sidebar-collapsed`, `dev-tools-sidebar-compact`, `dev-tools-sections-v2`. |
| **Tools Hub** | `tools-hub/tools-hub.{ts,html,scss,spec.ts}` | `/tools` directory (`ToolsHubComponent`): fuzzy search (`/`), paste-to-detect, category/starred/Essential filters, pinned/recent/favorites, inline Pipeline Recipes builder (`pipeline.util.ts`). |
| **Tool Guide** | `tool-guide/tool-guide.{ts,html,scss,spec.ts}`, `tool-guides.data.ts` | Collapsible per-tool help panel (`ToolGuideComponent`); key: `dev-tools-guide-open`. |
| **Route Content** | `route-content/route-content.ts` | `<main>` wrapper mounting `<router-outlet>`, `appLineNumberManager`, and `[appEditorAssist]`. |
| **Line Numbers** | `line-numbers/line-number-settings.ts`, `line-number-manager.directive.ts` | Per-tool line-number & word-wrap mutual-exclusion service + directive. |
| **Syntax Highlight** | `syntax-highlight/syntax-highlight.pipe.ts`, `syntax-highlight-input.directive.ts` | Tokenizes JSON/SQL/XML/YAML/TS/C#/Java/properties for `<pre>` & `contenteditable`. |
| **Shell & Panels** | `shared/tool-shell.ts`, `shared/editor-panel.ts`, `shared/output-actions.ts`, `shared/send-to.ts` | Standard layout, I/O panel, Copy/Download/Share/Send-To row, body-mounted Send-To menu. |
| **Catalog & Prefs** | `shared/tool-catalog-nav.ts`, `shared/tool-catalog.ts`, `shared/payload-detect.util.ts`, `shared/stack-preferences.ts`, `shared/stack-picker/stack-picker.{ts,scss}`, `shared/app-preferences.ts`, `shared/favorites.ts` | Slim eager `TOOL_NAV_ITEMS` (80 tools with `stacks: StackId[]`), lazy `TOOL_CATALOG` metadata + `resolveCompatibleTargets`, lazy `detectPayloadToolSuggestions`, `StackPreferencesService` (`dev-tools-stack-profile`, lazy `@defer` Stack Picker modal, dialect/language/framework soft-filtering across `SqlDialectSelectorComponent`, `sql-conn`, `linq-sql`, `migration-lint`, `contract-diff`, `json-models`, `sql-ddl-model`, `api-client`, `config-env`, `mock-data`, `graphql-studio`, and `vr-codegen-pane.ts`), `AppPreferencesService` (incl. local-only `dev-tools-usage-counts` & settings export/import with `stackProfile`), `FavoritesService` (`dev-tools-favorites`). |
| **Handoff & Actions** | `shared/tool-handoff.ts`, `shared/tool-actions.service.ts`, `shared/context-menu.service.ts`, `shared/tool-context-menu.ts` | `ToolHandoffService`, `saveToolDraft`/`readToolDraft` (`dev-tools-draft:<path>`, max 200k chars, gated by `dev-tools-remember-drafts`), `buildShareUrl`/`readShareState`, `ToolActionsService`, `ContextMenuService`. |
| **Editors & Viewers** | `shared/code-editor.ts`, `shared/monaco-loader.service.ts`, `shared/monaco-diff-editor.ts`, `shared/editor-assist.directive.ts`, `shared/json-tree.ts`, `shared/json-tree.util.ts`, `shared/json-tree*.worker.ts` | Lazy Monaco Editor/Diff, smart hover directive, worker-backed ARIA JSON tree (≥ 40 KB). |
| **Core Utils & Bridge** | `shared/clipboard.ts`, `shared/download.ts`, `shared/zip.util.ts`, `shared/smart-hover.util.ts`, `shared/pipeline.util.ts`, `shared/text-metrics.util.ts`, `shared/csv.util.ts`, `shared/dag-canvas.util.ts`, `shared/sidecar-bridge.service.ts`, `shared/sidecar-protocol.ts` | Note exact signature: `downloadTextFile(filename, content, mimeType)`. Pure-TS PKZIP (`buildZipArchive`), smart hover decoder, pipeline runner, JSON repair/sort, CSV parser, DAG geometry, Sidecar `postMessage` bridge. |

---

## Conventions & Budgets

- **Zero backend:** All tools run 100% client-side; share state stays in URL `#fragment` parameters only.
- **Drafts:** Use `saveToolDraft`/`readToolDraft` (`dev-tools-draft:<path>`); respect `isDraftMemoryEnabled()`.
- **Angular budgets (`angular.json`):** Initial bundle `600kB` warn / `1MB` error (currently `516.79 kB` — `83.21 kB` headroom after slimming `tool-catalog-nav.ts`, lazy `payload-detect.util.ts`, dropping `MatButtonModule`, and moving `_svg-design-system.scss` & `_vr-panels.scss` out of eager initial load); `anyComponentStyle` `40kB` warn / `44kB` error.
- **Design tokens:** Use `--dt-*` tokens from `src/_tokens.scss` and `src/styles.scss` (no hardcoded `#hex`/`rgba(` in tool SCSS).
- **Adding a tool:** Follow the 5 steps in [ARCHITECTURE.md](./ARCHITECTURE.md#how-to-add-a-new-tool-42) **plus** add an entry to this `TOOLS.md` file.
- **Verify:** `npm exec stylelint <changed.scss>`, `npx ng test --no-watch --include=<spec>`, `npm run build`.
