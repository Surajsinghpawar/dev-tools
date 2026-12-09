export type ToolCategory =
  | 'JSON & Data'
  | 'Text'
  | 'SQL & Databases'
  | 'Security & Encoding'
  | 'Utilities'
  | 'Angular / .NET';

export interface ToolGuideInfo {
  path: string;
  category: ToolCategory;
  title: string;
  icon: string;
  summary: string;
  howToUse: string[];
  formats: string[];
  tip?: string;
}

export const TOOL_GUIDES: Record<string, ToolGuideInfo> = {
  converter: {
    path: 'converter',
    category: 'JSON & Data',
    title: 'JSON Key Converter',
    icon: 'transform',
    summary: 'Recursively rename all JSON object keys between PascalCase, camelCase, snake_case, and UPPER_SNAKE.',
    howToUse: [
      'Select the target key casing above, then paste JSON, drop a .json file, or browse from disk.',
      'Use Beautify to format messy JSON or Copy Minified for compact payloads.',
      'Download or copy the transformed JSON directly.'
    ],
    formats: ['JSON Input', 'PascalCase', 'camelCase', 'snake_case', 'UPPER_SNAKE', '.json File'],
    tip: 'Nested objects and arrays of objects are converted recursively while primitive values stay untouched.'
  },
  diff: {
    path: 'diff',
    category: 'JSON & Data',
    title: 'Diff Viewer (JSON & Text)',
    icon: 'difference',
    summary: 'Compare two JSON documents structurally (key-path table) or compare plain text, configs, and logs line-by-line.',
    howToUse: [
      'Choose JSON Diff or Text Diff in the toolbar and paste Original and Modified inputs.',
      'Use Sort Keys for JSON, Swap to reverse inputs, and toggle Unchanged rows on or off.'
    ],
    formats: ['Structural JSON Diff', 'Key Table View', 'Line-by-Line Text Diff', 'Unified Diff Copy'],
    tip: 'Key ordering differences alone do not create false diffs in JSON Diff mode.'
  },
  schema: {
    path: 'schema',
    category: 'JSON & Data',
    title: 'JSON Schema Validator',
    icon: 'rule',
    summary: 'Validate a JSON payload against a JSON Schema (types, required fields, ranges, lengths, enums, and regex patterns).',
    howToUse: [
      'Paste your JSON payload on the left and your JSON Schema on the right (or click Load Example).',
      'Click Validate JSON to inspect pass/fail status and exact JSONPath error locations.'
    ],
    formats: ['type / integer', 'required', 'properties / items', 'min / max / length', 'enum & pattern'],
    tip: 'Deep object/array enum comparisons and invalid schema regex patterns are caught and reported safely.'
  },
  'json-schema': {
    path: 'json-schema',
    category: 'JSON & Data',
    title: 'JSON Schema Validator',
    icon: 'rule',
    summary: 'Validate a JSON payload against a JSON Schema (types, required fields, ranges, lengths, enums, and regex patterns).',
    howToUse: [
      'Paste your JSON payload on the left and your JSON Schema on the right (or click Load Example).',
      'Click Validate JSON to inspect pass/fail status and exact JSONPath error locations.'
    ],
    formats: ['type / integer', 'required', 'properties / items', 'min / max / length', 'enum & pattern'],
    tip: 'Deep object/array enum comparisons and invalid schema regex patterns are caught and reported safely.'
  },
  'schema-designer': {
    path: 'schema-designer',
    category: 'SQL & Databases',
    title: 'DB Schema Designer & Visual ERD',
    icon: 'account_tree',
    summary: 'Design relational tables, composite PK/FK relationships, and indexes on an interactive ER diagram with live validation, schema diffing, snapshots, and DDL/DBML/Prisma/EF Core export.',
    howToUse: [
      'Drag table headers (Shift/Ctrl+Click to multi-select & align), drag or click column ports to link single/composite FKs, or run the M:N Wizard to scaffold junction tables.',
      'Inspect validation diagnostics (SET NULL on NOT NULL, SQL Server Error 1785 cascade paths, FK type/uniqueness, cycles, identifier limits) and export SQL DDL, Mermaid, DBML, Prisma, EF Core, SVG, or PNG.'
    ],
    formats: ['Interactive ER Diagram + Minimap', 'SQL Server / PostgreSQL / MySQL / SQLite DDL', 'DBML / Prisma / EF Core / Mermaid / SVG / PNG', 'Snapshots & Schema Diff ALTER'],
    tip: 'Table → JSON Schema mapping: nullable → type: [T, "null"], VARCHAR(n) → maxLength: n, DATETIMEOFFSET/TIMESTAMPTZ → format: "date-time", IDENTITY/SERIAL/AUTO_INCREMENT → readOnly: true, FK → $ref (#/$defs) + x-foreign-key.'
  },
  'json-schema-designer': {
    path: 'json-schema-designer',
    category: 'JSON & Data',
    title: 'Visual JSON Schema Designer',
    icon: 'schema',
    summary: 'Visually build Draft 2020-12 or Draft-07 JSON Schemas using an object graph and property tree with type-array nullables, prefixItems/tuple items, $defs/definitions, and live validated samples.',
    howToUse: [
      'Add properties, nested objects, arrays, or tuple items in the Visual Graph or Property Tree, then configure format, readOnly, bounds, regex pattern, and enum constraints in the Inspector.',
      'Import existing JSON Schemas ($defs/definitions, $ref) or sample JSON payloads, or convert nested schemas into FK-linked SQL tables (Schema → DB ERD).'
    ],
    formats: ['Draft 2020-12 ($defs, prefixItems)', 'Draft-07 (definitions, tuple items)', 'type: ["...", "null"] Nullables', 'SQL ↔ JSON Schema Bridge'],
    tip: 'SQL ↔ JSON Schema mapping: nullable columns emit type: [T, "null"], VARCHAR(n) maps to maxLength, DATETIMEOFFSET maps to format: "date-time", identity columns map to readOnly: true, and FKs map to $ref + x-foreign-key.'
  },
  'json-models': {
    path: 'json-models',
    category: 'JSON & Data',
    title: 'JSON → TS / C# / Java Models',
    icon: 'code',
    summary: 'Generate TypeScript interfaces/types, C# classes/records, or Java 21 records, Lombok POJOs, and Spring Data JPA @Entity classes from any JSON.',
    howToUse: [
      'Choose TypeScript, C#, or Java 21 / JPA in the toolbar and configure Root name, attributes, or validation.',
      'Paste JSON (or auto-fix relaxed JSON) and copy or download the generated classes.'
    ],
    formats: ['TypeScript interface / type', 'C# class / record', 'Java 21 record / Lombok / JPA @Entity', 'Jackson & Jakarta Validation'],
    tip: 'UUIDs, ISO dates, and monetary values automatically infer UUID, Instant, LocalDate, and BigDecimal in Java mode.'
  },
  ts: {
    path: 'ts',
    category: 'JSON & Data',
    title: 'JSON → TypeScript',
    icon: 'code',
    summary: 'Generate TypeScript interfaces and union types from any JSON payload, merging properties across array items.',
    howToUse: [
      'Set the Root interface name if needed and paste valid JSON on the left.',
      'Copy the generated interfaces on the right.'
    ],
    formats: ['export interface', 'Union Types', 'Optional Keys (?)', 'Quoted Non-Identifier Keys'],
    tip: 'When array elements have differing fields, missing keys are marked optional automatically.'
  },
  csharp: {
    path: 'csharp',
    category: 'JSON & Data',
    title: 'JSON → C# Models',
    icon: 'terminal',
    summary: 'Generate C# POCO classes with inferred .NET types (int, double, bool, string, List<T>) and optional namespace.',
    howToUse: [
      'Customize the Root class name and Namespace in the toolbar.',
      'Paste JSON on the left and copy the generated C# classes on the right.'
    ],
    formats: ['public class', 'List<T>', 'File-Scoped Namespace', 'Nullable ? Inference'],
    tip: 'Mixed numeric types (int + double) in an array automatically widen to double.'
  },
  clean: {
    path: 'clean',
    category: 'JSON & Data',
    title: 'Clean JSON',
    icon: 'cleaning_services',
    summary: 'Recursively strip null values, empty strings, empty arrays, and empty objects from JSON payloads.',
    howToUse: [
      'Toggle which empty/null value types should be removed.',
      'Paste your JSON on the left to inspect and copy the cleaned output.'
    ],
    formats: ['Remove nulls', 'Remove ""', 'Remove []', 'Remove {}'],
    tip: 'Cleaning runs recursively, so an object whose fields all became null will also be pruned when empty-object removal is enabled.'
  },
  flatten: {
    path: 'flatten',
    category: 'JSON & Data',
    title: 'JSON Flatten / Unflatten',
    icon: 'unfold_more',
    summary: 'Convert deeply nested JSON objects into flat delimiter-separated key maps, or rebuild nested objects.',
    howToUse: [
      'Choose Flatten or Unflatten and set your key separator (default is dot ".").',
      'Paste JSON on the left and copy the flattened or restored object.'
    ],
    formats: ['Dot Notation', 'Custom Separator', 'Flatten', 'Unflatten'],
    tip: 'Arrays are preserved cleanly as leaf values during flatten.'
  },
  'csv-xml': {
    path: 'csv-xml',
    category: 'JSON & Data',
    title: 'CSV / XML Converter',
    icon: 'swap_horiz',
    summary: 'Convert between JSON ↔ CSV (RFC-4180 multiline quotes) and JSON ↔ XML cleanly in browser.',
    howToUse: [
      'Pick one of the four conversion directions in the top bar.',
      'Paste JSON, CSV, or XML on the left to preview and copy the converted output.'
    ],
    formats: ['JSON → CSV', 'CSV → JSON', 'JSON → XML', 'XML → JSON'],
    tip: 'CSV export collects the union of keys across all objects so sparse rows never lose columns.'
  },
  yaml: {
    path: 'yaml',
    category: 'JSON & Data',
    title: 'YAML ↔ JSON Converter',
    icon: 'swap_vert',
    summary: 'Convert Kubernetes/Docker/CI YAML configs to JSON or serialize JSON back into clean 2-space YAML.',
    howToUse: [
      'Choose YAML → JSON or JSON → YAML (or click Example to test right away).',
      'Use Swap to feed the converted output straight back into the input for round-trip checks.'
    ],
    formats: ['Nested Mappings', 'Lists & Flow []/{}', 'Block Scalars (| / >)', 'Safe Key Quoting'],
    tip: 'YAML requires spaces for indentation — tabs are flagged with the exact line number.'
  },
  'query-string': {
    path: 'query-string',
    category: 'Utilities',
    title: 'URL Query ↔ JSON',
    icon: 'manage_search',
    summary: 'Parse full URLs or ?query=strings into decoded JSON + parameter tables, or serialize JSON back to URLs.',
    howToUse: [
      'Paste any full URL or query string in Query / URL → JSON mode to view decoded JSON and key/value rows.',
      'Switch to JSON → Query and optionally set a Base URL to encode an object (including repeated array keys).'
    ],
    formats: ['Full URL', '?key=val', 'Repeated Keys → Arrays', 'Percent Encoding'],
    tip: 'Repeated parameters like ?tag=a&tag=b automatically group into JSON arrays.'
  },

  'text-diff': {
    path: 'text-diff',
    category: 'Text',
    title: 'Text Diff',
    icon: 'difference',
    summary: 'Compare two multi-line text blocks with line numbers and added/removed/unchanged line statistics.',
    howToUse: [
      'Paste original text on the left and modified text on the right.',
      'Use Show/Hide Unchanged to focus on edited lines.'
    ],
    formats: ['Line-by-Line LCS', 'Added / Removed Counts', 'Large-File Fallback'],
    tip: 'Identical prefix and suffix lines are trimmed first so large file diffs remain responsive.'
  },
  'text-case': {
    path: 'text-case',
    category: 'Text',
    title: 'Text Case Converter',
    icon: 'text_fields',
    summary: 'Convert any text into UPPER, lower, Title, Sentence, camelCase, PascalCase, snake_case, kebab-case, and CONSTANT_CASE at once.',
    howToUse: [
      'Type or paste text in the input box on the left.',
      'Click Copy on any of the 9 live-converted cards on the right.'
    ],
    formats: ['camelCase', 'PascalCase', 'snake_case', 'kebab-case', 'CONSTANT_CASE', 'Sentence case'],
    tip: 'Sentence case capitalizes the start of every sentence after ".", "!", or "?".'
  },
  'text-format': {
    path: 'text-format',
    category: 'Text',
    title: 'Text & Line Formatter',
    icon: 'format_list_bulleted',
    summary: 'Clean, deduplicate, sort, reverse, wrap lines with prefix/suffix, join with custom separators, or transform word casing.',
    howToUse: [
      'Choose Line or Word scope, toggle trimming, dedupe, or sorting rules, and optionally set Prefix, Suffix, or Join separator.',
      'Paste text on the left and copy or download the formatted output.'
    ],
    formats: ['Trim & Dedupe', 'Sort A–Z / Z–A', 'Line Prefix / Suffix', 'Custom Join', 'Word Title / Snake'],
    tip: 'Combine Prefix/Suffix with Join ", " to turn raw ID lists into SQL or CSV-ready snippets.'
  },
  encode: {
    path: 'encode',
    category: 'Security & Encoding',
    title: 'Encode / Decode Hub',
    icon: 'lock_open',
    summary: 'Encode or decode Base64 (including URL-safe), URL percent-encoding, and HTML entities from one unified tool.',
    howToUse: [
      'Pick Base64, URL, or HTML Entities and switch between Encode and Decode.',
      'Use Swap to feed output back into input when unwrapping nested encodings.'
    ],
    formats: ['UTF-8 Base64 & Base64URL', 'encodeURIComponent / URI', 'Named & Numeric HTML Entities'],
    tip: 'Base64 decode automatically supports unpadded Base64URL strings commonly found in JWTs.'
  },
  base64: {
    path: 'base64',
    category: 'Text',
    title: 'Base64 Encoder / Decoder',
    icon: 'lock_open',
    summary: 'UTF-8 safe Base64 encoding and decoding with optional URL-safe (- / _ without padding) mode.',
    howToUse: [
      'Switch between Encode and Decode, and toggle URL-safe (- / _) for JWTs or URL tokens.',
      'Paste plain text or Base64 to convert instantaneously.'
    ],
    formats: ['UTF-8 Safe', 'Standard Base64', 'Base64URL (- / _)', 'Unpadded JWT Support'],
    tip: 'Decode accepts both standard and URL-safe Base64 automatically.'
  },
  'url-encode': {
    path: 'url-encode',
    category: 'Text',
    title: 'URL Encode / Decode',
    icon: 'link',
    summary: 'Percent-encode or decode text and URI components safely using encodeURIComponent / decodeURIComponent.',
    howToUse: [
      'Select Encode or Decode and paste text or percent-encoded strings.',
      'Copy the resulting encoded parameter or readable text.'
    ],
    formats: ['encodeURIComponent', 'decodeURIComponent', 'Malformed Sequence Guard'],
    tip: 'Ideal for encoding individual query parameter values; use Query ↔ JSON to inspect whole URLs.'
  },
  jwt: {
    path: 'jwt',
    category: 'Security & Encoding',
    title: 'JWT Decoder & Verifier',
    icon: 'token',
    summary: 'Decode JWTs, verify HS256/RS256/ES256 signatures via secret, PEM SPKI public key, or JWK/JWKS, inspect claim timestamps, or sign test tokens.',
    howToUse: [
      'Paste a three-part JWT (header.payload.signature) into the input box.',
      'Inspect decoded Header and Payload JSON along with human-readable iat/exp claim timestamps.'
    ],
    formats: ['HS256 / RS256 Payloads', 'exp / iat Inspection', '100% Client-Side'],
    tip: 'Tokens stay strictly local in browser memory and are never sent to any server.'
  },
  regex: {
    path: 'regex',
    category: 'Text',
    title: 'Regex Tester',
    icon: 'search',
    summary: 'Test JavaScript regular expressions with selectable flags (g, i, m, s) and inspect every match and capture group.',
    howToUse: [
      'Enter your regex pattern (without outer /slashes/) and toggle g, i, m, or s flags.',
      'Paste test text below to see highlighted matches, character indices, and captured groups.'
    ],
    formats: ['Global (g)', 'Case-Insensitive (i)', 'Multiline (m)', 'DotAll (s)', 'Capture Groups'],
    tip: 'Turn off the "g" flag when you only want to inspect the very first match.'
  },
  hash: {
    path: 'hash',
    category: 'Security & Encoding',
    title: 'Hash & Key Derivation',
    icon: 'tag',
    summary: 'Compute cryptographic SHA-256, SHA-384, and SHA-512 hex digests locally via the browser Web Crypto API.',
    howToUse: [
      'Pick SHA-256, SHA-384, or SHA-512 and type or paste text.',
      'Copy the lowercase hexadecimal digest on the right.'
    ],
    formats: ['SHA-256', 'SHA-384', 'SHA-512', 'Web Crypto SubtleCrypto'],
    tip: 'Hashing happens purely on-device using native browser cryptography.'
  },
  lorem: {
    path: 'lorem',
    category: 'Text',
    title: 'Lorem Ipsum Generator',
    icon: 'article',
    summary: 'Generate placeholder text by exact characters, words, sentences, or paragraphs.',
    howToUse: [
      'Choose Characters, Words, Sentences, or Paragraphs and set the count.',
      'Click Regenerate if you want a fresh variation, then copy.'
    ],
    formats: ['Characters', 'Words', 'Sentences', 'Paragraphs'],
    tip: 'Output updates automatically as you change the count or unit.'
  },
  'line-transformer': {
    path: 'line-transformer',
    category: 'Text',
    title: 'Line Transformer',
    icon: 'transform',
    summary: 'Add prefixes/suffixes, sort, deduplicate, join, or number every word or every line of text.',
    howToUse: [
      'Choose Each Word or Each Line mode and type an optional Prefix and/or Suffix.',
      'Toggle sorting, blank-line removal, duplicate removal, joining, or line numbering.'
    ],
    formats: ['Prefix / Suffix', 'Word or Line Mode', 'Join Lines', 'Sort & Dedupe'],
    tip: 'Handy for wrapping lists in quotes/brackets or building quick code arrays.'
  },
  timestamp: {
    path: 'timestamp',
    category: 'Utilities',
    title: 'Unix Timestamp Converter',
    icon: 'schedule',
    summary: 'Live Unix epoch clock and two-way converter between seconds/ms/µs/ns timestamps and ISO / local dates.',
    howToUse: [
      'Paste a Unix epoch number on the left (unit auto-detects or override s/ms/µs/ns).',
      'Or enter an ISO date / pick a local date-time on the right to get exact Unix seconds and milliseconds.'
    ],
    formats: ['Auto s/ms/µs/ns', 'ISO 8601 UTC', 'Local Time', 'Relative Time'],
    tip: 'Click Fill Inputs with Now to snapshot the live epoch into both converters.'
  },
  uuid: {
    path: 'uuid',
    category: 'Utilities',
    title: 'UUID v4/v7/v5 & Token Generator',
    icon: 'key',
    summary: 'Batch-generate cryptographically random UUID v4, sortable ULIDs, Hex tokens, Base64URL secrets, and alphanumeric IDs.',
    howToUse: [
      'Select ID/token format, set quantity (up to 50), and toggle options like hyphens, casing, or byte length.',
      'Click Copy on a single row or Copy All.'
    ],
    formats: ['UUID v4', 'Sortable ULID', 'Hex Token', 'Base64URL Secret', 'crypto.getRandomValues'],
    tip: 'All values use browser CSPRNG entropy (crypto.randomUUID / crypto.getRandomValues).'
  },
  'html-entities': {
    path: 'html-entities',
    category: 'Text',
    title: 'HTML Entity Encoder / Decoder',
    icon: 'code_blocks',
    summary: 'Escape HTML reserved characters (<, >, &, quotes) or decode named, decimal (&#123;), and hex (&#x1F600;) entities safely.',
    howToUse: [
      'Choose Encode Entities or Decode Entities and paste raw HTML or escaped text.',
      'Enable Encode Non-ASCII when you also need Unicode characters converted to numeric entities.'
    ],
    formats: ['&lt; &gt; &amp; &quot;', 'Named Entities', 'Decimal &#...', 'Hex &#x...;'],
    tip: 'Decoding uses pure parser logic without DOM innerHTML injection.'
  },

  'sql-formatter': {
    path: 'sql-formatter',
    category: 'SQL & Databases',
    title: 'SQL Formatter & Minifier',
    icon: 'format_align_left',
    summary: 'Beautify or minify SQL (SQL Server default, PostgreSQL, MySQL, SQLite) with syntax highlighting and comment safety.',
    howToUse: [
      'Pick your SQL dialect (defaults to SQL Server), Beautify/Minify mode, keyword case, and indentation.',
      'Paste SQL (or click Example) on the left to inspect and copy formatted syntax-highlighted SQL.'
    ],
    formats: ['SQL Server (Default)', 'PostgreSQL', 'MySQL', 'SQLite', 'CTEs & DDL'],
    tip: 'Minify automatically strips "--" line comments before collapsing whitespace so remaining clauses never get commented out.'
  },
  'sql-in': {
    path: 'sql-in',
    category: 'SQL & Databases',
    title: 'SQL IN Clause Builder',
    icon: 'playlist_add_check',
    summary: 'Turn pasted Excel columns, CSV lists, logs, or JSON arrays into formatted SQL IN (...), NOT IN (...), or VALUES lists.',
    howToUse: [
      'Paste raw values separated by newlines, commas, tabs, or as a JSON array on the left.',
      'Optionally enter a Column name and Chunk limit (e.g. 1000) to split oversized lists into OR groups.'
    ],
    formats: ['IN / NOT IN / VALUES', 'Auto Text / Number', 'Deduplicate', 'Chunking (1000 limit)'],
    tip: 'Duplicate removal and surrounding quote cleanup happen automatically when Deduplicate is active.'
  },
  'sql-insert': {
    path: 'sql-insert',
    category: 'SQL & Databases',
    title: 'JSON / CSV → SQL / DDL',
    icon: 'table_chart',
    summary: 'Generate SQL Server, PostgreSQL, MySQL, or SQLite CREATE TABLE DDL, INSERTs, UPSERTs, or UPDATEs from JSON or CSV.',
    howToUse: [
      'Choose SQL mode and dialect, then paste JSON or CSV (comma, tab, semicolon, or pipe) or drop a .json/.csv file.',
      'Configure table name, delimiter, IF NOT EXISTS, or snake_case columns in Script Options.'
    ],
    formats: ['JSON Array / Object', 'CSV / TSV with Auto Delimiter', 'CREATE TABLE DDL', 'Batch INSERT / MERGE / UPDATE'],
    tip: 'Nullability and column types (INT, DECIMAL, BIT, TIMESTAMPTZ/DATETIME2, NVARCHAR/VARCHAR) are inferred across all JSON and CSV rows.'
  },
  'sql-ddl-model': {
    path: 'sql-ddl-model',
    category: 'SQL & Databases',
    title: 'DDL → C# / TS / Java Entity',
    icon: 'code',
    summary: 'Parse SQL CREATE TABLE DDL into C# entity classes, TypeScript interfaces, Java JPA @Entity / records / Lombok POJOs, or sample JSON.',
    howToUse: [
      'Select C#, TypeScript, Java JPA @Entity, Java 21 record, Java Lombok, or Sample JSON and set Package/Namespace if needed.',
      'Paste a CREATE TABLE statement (or click SQL Server Example) on the left.'
    ],
    formats: ['C# Entities', 'TypeScript Interfaces', 'Java JPA @Entity / Record', 'Sample JSON'],
    tip: 'Primary key and NOT NULL constraints automatically map to @Id/@GeneratedValue, @Column(nullable = false), and Jakarta @NotNull/@NotBlank.'
  },
  'sql-params': {
    path: 'sql-params',
    category: 'SQL & Databases',
    title: 'SQL Parameter Binder',
    icon: 'tune',
    summary: 'Substitute @param, :param, $1, and ? placeholders from ORM/API logs into runnable, formatted SQL.',
    howToUse: [
      'Paste parameterized SQL in the top-left editor (placeholders highlight in gold).',
      'Click Scaffold Params or paste JSON object / array / key = value pairs on the top-right to render runnable SQL.'
    ],
    formats: ['@param (SQL Server)', ':param (Oracle/PG)', '$1 (PostgreSQL)', '? (MySQL/JDBC)'],
    tip: 'Placeholders inside quoted string literals or SQL comments are preserved untouched.'
  },
  'sql-conn': {
    path: 'sql-conn',
    category: 'SQL & Databases',
    title: 'Connection String Generator',
    icon: 'settings_ethernet',
    summary: 'Build or reverse-parse database connection strings for SQL Server, PostgreSQL, MySQL, SQLite, Oracle, MongoDB, and Redis.',
    howToUse: [
      'Pick a database provider (SQL Server is selected by default) and fill host, port, database, auth, and SSL flags.',
      'Or paste an existing URI / ADO.NET string at the top and click Parse Into Fields.'
    ],
    formats: ['ADO.NET / EF Core', 'ODBC Driver 18', 'JDBC', 'URI / Prisma', 'appsettings.json & .env'],
    tip: 'Use the eye button to mask or inspect sensitive passwords while configuring TLS and pooling options.'
  },

  'csharp-ts': {
    path: 'csharp-ts',
    category: 'Angular / .NET',
    title: 'C# Class ↔ TypeScript Interface',
    icon: 'sync_alt',
    summary: 'Convert C# classes, properties, fields, records, and enums into Angular TypeScript interfaces or generate C# models from TS interfaces and classes.',
    howToUse: [
      'Choose C# → TypeScript or TypeScript → C# and configure interface/type, camelCase, nullable style, or C# Records.',
      'Paste classes, records, interfaces, or fields on the left (or click Load Sample) and copy the highlighted output.'
    ],
    formats: ['C# Class, Field & Record', 'TS Interface, Class & Type', 'List<T> / Dictionary / Tuple', '[JsonPropertyName]'],
    tip: 'Use Swap to verify round-trip fidelity between your .NET API contract and TypeScript interfaces.'
  },
  'appsettings-env': {
    path: 'appsettings-env',
    category: 'Angular / .NET',
    title: 'appsettings.json ↔ .NET Env Vars',
    icon: 'settings',
    summary: 'Convert nested appsettings.json files to Docker/Linux __ variables, Azure App Settings JSON, or Key Vault -- format and back.',
    howToUse: [
      'Select appsettings.json → Env or Env → appsettings.json in the top bar.',
      'Pick .env (__), Azure App Settings JSON array, or Key Vault (--) output format.'
    ],
    formats: ['.NET __ Hierarchy', 'Azure App Service JSON', 'Azure Key Vault --', 'Array Indexes (__0)'],
    tip: 'Converts numeric segments like Cors__Origins__0 cleanly back into JSON arrays when rebuilding appsettings.json.'
  },
  'curl-client': {
    path: 'curl-client',
    category: 'Angular / .NET',
    title: 'cURL → Angular / C# HttpClient',
    icon: 'http',
    summary: 'Convert raw cURL commands from browser DevTools or Swagger into Angular HttpClient, C# HttpClient, .http files, or Fetch.',
    howToUse: [
      'Select Angular HttpClient, C# HttpClient, .http File, or Fetch API.',
      'Paste any multi-line or single-line cURL command on the left to inspect generated client code.'
    ],
    formats: ['Angular inject(HttpClient)', 'C# HttpRequestMessage', 'VS Code / Rider .http', 'Bash / CMD ^ / PowerShell `'],
    tip: 'JSON request payloads are auto-detected even if Content-Type was omitted.'
  },
  cron: {
    path: 'cron',
    category: 'Utilities',
    title: 'CRON Expression Builder & Preview',
    icon: 'timer',
    summary: 'Validate 5-field standard and 6-field .NET NCrontab / Hangfire / Azure TimerTrigger schedules with next-run timestamps.',
    howToUse: [
      'Type any 5-field or 6-field CRON string or click one of the preset schedules.',
      'Review field breakdowns, human summary, and the next 8 UTC & local run timestamps.'
    ],
    formats: ['5-Field Standard', '6-Field .NET NCrontab', 'Hangfire & Azure Functions', 'MON–FRI / */n Steps'],
    tip: 'Include a leading seconds field (e.g. */30 * * * * *) for .NET Azure TimerTrigger and NCrontab.'
  },
  'enum-converter': {
    path: 'enum-converter',
    category: 'Angular / .NET',
    title: 'C# Enum ↔ TypeScript Enum & Options',
    icon: 'list_alt',
    summary: 'Convert C# enums (including [Description] / [Display] attributes) into Angular TypeScript enums, unions, and select option lists.',
    howToUse: [
      'Pick C# → TS Enum + Options, C# → TS Union + Options, or TS Enum → C# Enum.',
      'Paste your enum declaration on the left to generate typed constants and label maps.'
    ],
    formats: ['[Description("...")]', '[Display(Name = "...")]', 'Select { value, label }[]', 'Lookup Record Map'],
    tip: 'If no [Description] attribute is present, PascalCase member names are split automatically into readable dropdown labels.'
  },
  'log-unescape': {
    path: 'log-unescape',
    category: 'Angular / .NET',
    title: 'Stack Trace & Log Unescaper',
    icon: 'bug_report',
    summary: 'Format Serilog / App Insights JSON logs and unescape \\r\\n stack traces with syntax coloring, or escape text for C#/JSON.',
    howToUse: [
      'Paste a JSON log event, quoted JSON string, or escaped stack trace to expand newlines and count stack frames.',
      'Or switch to Escape as JSON / C# String to encode multi-line strings safely.'
    ],
    formats: ['Serilog / App Insights JSON', 'Colorized Stack Traces', '\\r\\n & \\u0022 Unescape', 'JSON / C# Escape'],
    tip: 'Pasting a full Serilog JSON payload automatically extracts Timestamp, Level, TraceId, Message, and Exception.'
  },
  jsonpath: {
    path: 'jsonpath',
    category: 'JSON & Data',
    title: 'JSONPath Evaluator & Filter',
    icon: 'filter_alt',
    summary: 'Query JSON documents with JSONPath selectors, wildcards, slices, recursive descent (..), and predicate filters.',
    howToUse: [
      'Paste JSON on the left and type a JSONPath query like $.items[?(@.price < 40)].title above.',
      'Inspect matching values as JSON, collapsible Tree, or clickable path list.'
    ],
    formats: ['$.path / ..descend', '[*] / [0:-1] Slices', '[?(@.field == val)] Filters', 'Clickable JSONPath List'],
    tip: 'Use "Send to" on matched JSON results to forward arrays directly to Clean JSON, SQL INSERT, or Models.'
  },
  'mock-data': {
    path: 'mock-data',
    category: 'JSON & Data',
    title: 'Mock Test Data Seeder',
    icon: 'dataset',
    summary: 'Generate realistic test datasets as JSON arrays, SQL INSERT batches, C# List<T>, or CSV from JSON templates, Schemas, DTOs, or DDL.',
    howToUse: [
      'Paste a JSON object, JSON Schema, C# class, or CREATE TABLE DDL on the left.',
      'Choose the output format and row count, then copy, download, or click Regenerate.'
    ],
    formats: ['JSON Array', 'SQL INSERT Values', 'C# List<T>', 'CSV Export'],
    tip: 'Field names like email, fullName, guid, price, and createdAt automatically generate context-aware values.'
  },
  'sql-dialect': {
    path: 'sql-dialect',
    category: 'SQL & Databases',
    title: 'SQL Dialect Converter',
    icon: 'translate',
    summary: 'Translate queries and CREATE TABLE DDL between SQL Server (T-SQL), PostgreSQL, MySQL, and SQLite.',
    howToUse: [
      'Select source and target SQL dialects, then paste queries or CREATE TABLE statements.',
      'Review applied translation rules above the output and click Swap to convert in reverse.'
    ],
    formats: ['[dbo] / "quotes" / `ticks`', 'TOP N ↔ LIMIT N', 'ISNULL ↔ COALESCE / IFNULL', 'IDENTITY / SERIAL / UNIQUEIDENTIFIER'],
    tip: 'String literals and comments are skipped automatically so column values are never rewritten.'
  },
  'sql-sp-dapper': {
    path: 'sql-sp-dapper',
    category: 'SQL & Databases',
    title: 'Stored Proc → C# Dapper & EXEC',
    icon: 'integration_instructions',
    summary: 'Convert SQL Server CREATE PROCEDURE definitions into typed C# Dapper repository methods and ready-to-run EXEC scripts.',
    howToUse: [
      'Paste a CREATE OR ALTER PROCEDURE statement on the left.',
      'Switch between C# Dapper Repository (with DynamicParameters & OUTPUT mapping) and Test EXEC Script.'
    ],
    formats: ['DynamicParameters & DbType', 'OUTPUT Param Mapping', 'Result Row Record', 'T-SQL EXEC Test Script'],
    tip: 'Columns in the final SELECT statement inside the stored procedure automatically scaffold a sealed C# record.'
  },
  'ng-form': {
    path: 'ng-form',
    category: 'Angular / .NET',
    title: 'Angular Reactive Form Generator',
    icon: 'dynamic_form',
    summary: 'Scaffold typed Angular NonNullableFormBuilder FormGroup code and HTML validation markup from C# DTOs or JSON.',
    howToUse: [
      'Paste a C# class (with DataAnnotations like [Required], [EmailAddress], [Range]) or a JSON object.',
      'Copy both the TypeScript FormGroup and Material or plain HTML template with validation @if blocks.'
    ],
    formats: ['NonNullableFormBuilder', 'C# DataAnnotations Mapping', 'Angular Material mat-form-field', '@if Validation Errors'],
    tip: 'C# [StringLength], [MinLength], [MaxLength], and [RegularExpression] attributes convert directly into Angular Validators.'
  },
  'openapi-client': {
    path: 'openapi-client',
    category: 'Angular / .NET',
    title: 'OpenAPI / Swagger → Angular Client',
    icon: 'api',
    summary: 'Generate injectable Angular HttpClient API services and TypeScript DTO interfaces from OpenAPI 3.x or Swagger 2.0 JSON/YAML.',
    howToUse: [
      'Paste an OpenAPI or Swagger specification in JSON or YAML format.',
      'Copy or download the full service + DTOs or view interfaces and service methods separately.'
    ],
    formats: ['OpenAPI 3.0 & Swagger 2.0', 'JSON & YAML Support', 'inject(HttpClient) Service', 'Path / Query / Body Types'],
    tip: 'Schema $ref references, enums, nullable properties, and query parameter objects are typed automatically.'
  },
  'color-contrast': {
    path: 'color-contrast',
    category: 'Utilities',
    title: 'Color & WCAG Contrast Checker',
    icon: 'palette',
    summary: 'Convert HEX, RGB, and HSL colors, preview text legibility live, and check WCAG 2.1 AA/AAA contrast compliance.',
    howToUse: [
      'Pick or enter foreground and background colors in HEX, rgb(), or hsl() format.',
      'Check AA/AAA badges, test presets, or copy CSS custom properties directly.'
    ],
    formats: ['HEX / RGB / HSL', 'WCAG AA & AAA', 'Alpha Compositing', 'CSS Variables Export'],
    tip: 'Foreground alpha values (e.g. rgba) are composited over the background color before computing luminance.'
  },
  'cert-decoder': {
    path: 'cert-decoder',
    category: 'Security & Encoding',
    title: 'X.509 PEM Certificate & JWK Inspector',
    icon: 'verified_user',
    summary: 'Parse PEM or Base64 X.509 certificates and JWK JSON keys locally to inspect Subject, Issuer, SANs, expiry, and SHA-256/SHA-1 thumbprints.',
    howToUse: [
      'Paste a -----BEGIN CERTIFICATE----- block, DER Base64 string, or JWK JSON key.',
      'Inspect validity countdown, SAN domains/IPs, serial number, and copy structured JSON.'
    ],
    formats: ['ASN.1 DER X.509 v3', 'PEM & Base64', 'SubjectAltName (SAN)', 'SHA-256 / SHA-1 Thumbprint & JWK'],
    tip: 'Decoding uses a pure client-side ASN.1 parser and Web Crypto hashing — certificates never leave your browser.'
  },
  cidr: {
    path: 'cidr',
    category: 'Utilities',
    title: 'IPv4 CIDR & Subnet Calculator',
    icon: 'lan',
    summary: 'Calculate IPv4 network ranges, broadcast addresses, usable hosts, subnet/wildcard masks, binary bits, and subnet splits.',
    howToUse: [
      'Enter an IPv4 CIDR block (e.g. 10.24.0.0/22) or IP + subnet mask, and optionally check whether a specific IP falls inside it.',
      'Click either next-level /n+1 subnet split button to drill down into sub-ranges.'
    ],
    formats: ['CIDR & Dotted Netmask', 'RFC 1918 Scope Detection', 'Binary Mask Breakdown', '/n+1 Subnet Split'],
    tip: 'Great for sizing Azure VNets, Docker bridge networks, or firewall IP allowlist ranges.'
  },
  'spring-config': {
    path: 'spring-config',
    category: 'Angular / .NET',
    title: 'application.yml ↔ Properties / Env',
    icon: 'settings_applications',
    summary: 'Convert between Spring Boot application.yml, application.properties, Docker/K8s UPPER_SNAKE_CASE environment variables, and Java 21 @ConfigurationProperties records.',
    howToUse: [
      'Choose application.yml or application.properties as input and select your target format.',
      'For @ConfigurationProperties output, set the config prefix and Java package name.'
    ],
    formats: ['application.yml', 'application.properties', 'Docker / K8s Env Vars', '@ConfigurationProperties Java Record'],
    tip: 'Use Docker Env output to copy relaxed-binding SPRING_* environment variables straight into compose.yml.'
  },
  'java-entity': {
    path: 'java-entity',
    category: 'Angular / .NET',
    title: 'JSON / SQL DDL → Java 21 DTO & JPA Entity',
    icon: 'code',
    summary: 'Generate Java 21 records, Lombok @Data/@Builder POJOs, or Spring Data JPA @Entity classes from JSON payloads or SQL CREATE TABLE DDL.',
    howToUse: [
      'Pick JSON or SQL DDL input mode and choose Java 21 record, Lombok @Data, or Spring JPA @Entity.',
      'Toggle Jackson @JsonProperty and Jakarta Validation annotations as needed.'
    ],
    formats: ['Java 21 record', 'Lombok @Data @Builder', 'Spring Data JPA @Entity', 'SQL DDL Column Mapping'],
    tip: 'UUIDs, ISO-8601 timestamps, dates, and money columns map automatically to UUID, Instant, LocalDate, and BigDecimal.'
  },
  'maven-gradle': {
    path: 'maven-gradle',
    category: 'Angular / .NET',
    title: 'Maven pom.xml ↔ Gradle DSL Converter',
    icon: 'build_circle',
    summary: 'Translate Maven pom.xml dependencies, scopes, properties, and exclusions to Gradle Groovy or Kotlin (build.gradle.kts) DSL and back.',
    howToUse: [
      'Select pom.xml → Gradle Groovy, pom.xml → build.gradle.kts, or Gradle → pom.xml.',
      'Paste your <dependencies> block or Gradle dependencies { ... } snippet.'
    ],
    formats: ['pom.xml Dependencies & Scopes', 'Gradle Groovy DSL', 'Gradle Kotlin DSL (.kts)', 'Lombok annotationProcessor'],
    tip: 'Maven optional Lombok entries automatically expand to compileOnly + annotationProcessor in Gradle.'
  },
  'spring-client': {
    path: 'spring-client',
    category: 'Angular / .NET',
    title: 'Spring Boot RestClient / @HttpExchange / Controller',
    icon: 'api',
    summary: 'Generate Spring Boot 3.2 RestClient services, Spring 6 @HttpExchange interfaces, reactive WebClient services, or @RestController stubs from cURL or OpenAPI 3.x.',
    howToUse: [
      'Choose cURL Command or OpenAPI 3.x (JSON/YAML) input and select your target Spring pattern.',
      'Copy or download the generated Java service, controller interface, and DTO records.'
    ],
    formats: ['Spring RestClient', '@HttpExchange Interface', 'Reactive WebClient', '@RestController + @Valid'],
    tip: 'Pairs nicely with the Java 21 DTO generator and application.yml converter.'
  },
  'api-client': {
    path: 'api-client',
    category: 'Angular / .NET',
    title: 'cURL / OpenAPI → Client & Spring Controller',
    icon: 'api',
    summary: 'Convert cURL commands or OpenAPI 3.x (JSON/YAML) into Angular HttpClient, Fetch, C# HttpClient, .http files, Spring RestClient, @HttpExchange, WebClient, or @RestController.',
    howToUse: [
      'Paste either a cURL command or an OpenAPI 3.x YAML/JSON spec (auto-detected automatically).',
      'Pick your target framework pill above to copy or download idiomatic client or server code.'
    ],
    formats: ['cURL & OpenAPI 3.x', 'Angular & Fetch', 'C# HttpClient & .http', 'Spring RestClient / @HttpExchange / @RestController'],
    tip: 'Switches between cURL and OpenAPI input modes automatically as soon as you paste.'
  },
  'config-env': {
    path: 'config-env',
    category: 'Angular / .NET',
    title: 'Config ↔ .env / YAML / Properties',
    icon: 'settings',
    summary: 'Convert seamlessly between appsettings.json, Spring application.yml, application.properties, Docker/Azure .env variables, Key Vault -- keys, and Java @ConfigurationProperties.',
    howToUse: [
      'Pick your input format (JSON, YAML, .properties, or .env) and choose any target format below it.',
      'Use Swap to round-trip output back into the input editor.'
    ],
    formats: ['appsettings.json & Azure JSON', 'Spring application.yml & .properties', 'Docker _ & .NET __ Env Vars', 'Java @ConfigurationProperties Record'],
    tip: 'Great for migrating Docker Compose env vars into .NET appsettings or Spring Boot YAML configs.'
  },
  'sql-type-mapper': {
    path: 'sql-type-mapper', category: 'SQL & Databases', title: 'SQL Data Type Mapper', icon: 'compare_arrows',
    summary: 'Cross-reference SQL types across SQL Server, PostgreSQL, MySQL, MariaDB, Oracle, SQLite, Snowflake, and BigQuery alongside C# and TypeScript equivalents.',
    howToUse: ['Choose your SQL dialect above and toggle Nullable to compare nullable C# and TS mappings.', 'Click any row to copy a ready-to-use DDL column and DTO snippet.'],
    formats: ['8 SQL Dialects', 'C# Nullable/Non-Nullable', 'TypeScript Types'],
    tip: 'Use DateTimeOffset in C# and DATETIMEOFFSET / TIMESTAMPTZ in SQL for API timestamps.'
  },
  'sql-cheatsheet': {
    path: 'sql-cheatsheet', category: 'SQL & Databases', title: 'SQL Dialect Cheat Sheet', icon: 'menu_book',
    summary: 'Copy dialect-accurate TOP/LIMIT pagination, atomic UPSERT/MERGE, string aggregation, and date arithmetic snippets.',
    howToUse: ['Pick your target SQL database from the shared dialect bar.', 'Click Copy on any pattern card to copy its SQL script.'],
    formats: ['Pagination', 'Atomic UPSERT / MERGE', 'String Aggregation', 'UTC Date Math'],
    tip: 'Oracle 12c+ supports standard OFFSET ... FETCH NEXT pagination just like SQL Server.'
  },
  'sql-plan': {
    path: 'sql-plan', category: 'SQL & Databases', title: 'SQL Execution Plan Viewer (.sqlplan)', icon: 'insights',
    summary: 'Inspect SQL Server .sqlplan XML execution plans offline to spot full Table Scans, Key Lookups, warnings, and Missing Index recommendations.',
    howToUse: ['Save an estimated or actual plan as .sqlplan XML from SSMS or Azure Data Studio and paste or upload it.', 'Review costly operators and copy the suggested CREATE NONCLUSTERED INDEX DDL.'],
    formats: ['ShowPlanXML (.sqlplan)', 'Operator Subtree Cost', 'Missing Index DDL'],
    tip: 'Eliminate Key Lookups on hot queries by adding queried columns into an index INCLUDE list.'
  },
  'sql-sp-crud': {
    path: 'sql-sp-crud', category: 'SQL & Databases', title: 'Stored Procedure CRUD Generator', icon: 'terminal',
    summary: 'Scaffold GetById, Insert, Update, and Delete stored procedures or functions directly from CREATE TABLE DDL.',
    howToUse: ['Paste a CREATE TABLE statement on the left and choose T-SQL, PostgreSQL, MySQL, MariaDB, or Oracle.', 'Copy the generated procedures as raw SQL or C# string literals.'],
    formats: ['T-SQL Stored Procs', 'PostgreSQL Functions', 'MySQL / MariaDB Procs', 'Oracle PL/SQL'],
    tip: 'Send generated procedures straight to Stored Procedure → C# Dapper afterward.'
  },
  'dto-validator': {
    path: 'dto-validator', category: 'Angular / .NET', title: 'DTO → FluentValidation / DataAnnotations', icon: 'fact_check',
    summary: 'Convert C# DTO classes or records (and existing validation attributes) into FluentValidation AbstractValidator rules or annotated DTOs.',
    howToUse: ['Paste a C# DTO on the left and choose FluentValidation or DataAnnotations.', 'Copy or download the generated validator class.'],
    formats: ['FluentValidation AbstractValidator<T>', 'System.ComponentModel.DataAnnotations'],
    tip: 'Translates [Required], [StringLength], [EmailAddress], [Phone], [Url], and [Range] automatically.'
  },
  'dotnet-endpoints': {
    path: 'dotnet-endpoints', category: 'Angular / .NET', title: '.NET Minimal API & Controller Scaffolder', icon: 'route',
    summary: 'Generate ASP.NET Core MapGroup / TypedResults Minimal APIs or [ApiController] CRUD actions directly from a C# DTO.',
    howToUse: ['Paste a C# DTO, pick Minimal API or [ApiController], and adjust the base route prefix.', 'Copy the endpoint scaffold into your .NET 8/9 API project.'],
    formats: ['Minimal API MapGroup + TypedResults', '[ApiController] + ProducesResponseType'],
    tip: 'Pairs well with the Angular HttpClient Service generator.'
  },
  'date-format-tester': {
    path: 'date-format-tester', category: 'Angular / .NET', title: '.NET ↔ Angular Date Format Tester', icon: 'event_note',
    summary: 'Translate .NET DateTime custom format strings into Angular DatePipe format patterns with live output preview.',
    howToUse: ['Edit the .NET format string or load a preset above.', 'Compare .NET ToString output side-by-side with Angular {{ value | date:... }}.'],
    formats: ['.NET C# DateTime Specifiers', 'Angular DatePipe Tokens'],
    tip: '.NET uses "tt" for AM/PM and "ddd" for weekday, whereas Angular DatePipe uses "a" and "EEE".'
  },
  'ng-service-gen': {
    path: 'ng-service-gen', category: 'Angular / .NET', title: 'C# Controller → Angular HttpClient Service', icon: 'webhook',
    summary: 'Generate typed Angular HttpClient injectable services and TypeScript interfaces from C# ASP.NET Core controllers.',
    howToUse: ['Paste a C# [ApiController] class with [HttpGet]/[HttpPost]/[HttpPut]/[HttpDelete] attributes.', 'Copy the generated Angular service directly into your frontend app.'],
    formats: ['Angular 19/22 inject(HttpClient)', 'Route Parameter Interpolation', 'Typed Observables'],
    tip: 'Also check out cURL / OpenAPI → Client Code for OpenAPI 3.x specs.'
  },
  'markup-formatter': {
    path: 'markup-formatter', category: 'JSON & Data', title: 'XML / HTML / CSS Formatter & Minifier', icon: 'html',
    summary: 'Format messy XML, HTML, or CSS with clean indentation or minify into a compact single line.',
    howToUse: ['Select XML, HTML, or CSS above, choose Beautify or Minify, and paste or upload your file.', 'Use Output → Input to chain passes or copy/download cleanly.'],
    formats: ['XML', 'HTML5 Void Tags', 'CSS Beautify & Minify'],
    tip: 'HTML mode automatically preserves void elements like <input> and <br> without false indentation drift.'
  },
  'xpath-tester': {
    path: 'xpath-tester', category: 'JSON & Data', title: 'XPath 1.0 Query Tester', icon: 'troubleshoot',
    summary: 'Evaluate live XPath 1.0 expressions against XML documents offline and export matched nodes as JSON.',
    howToUse: ['Paste XML on the left and type an XPath query such as //book/title/text() or count(//book).', 'Copy or download matching node results as JSON.'],
    formats: ['XPath 1.0 Node Sets', 'Scalar Numbers / Strings / Booleans'],
    tip: 'Runs natively using your browser DOMParser and document.evaluate.'
  },
  'text-counter': {
    path: 'text-counter', category: 'Text', title: 'Word, Character & Byte Counter', icon: 'analytics',
    summary: 'Count words, characters with and without spaces, lines, sentences, paragraphs, UTF-8 bytes, reading time, and top terms.',
    howToUse: ['Paste or upload any document to see real-time metrics.', 'Toggle stop-word filtering to inspect top meaningful keywords.'],
    formats: ['UTF-8 Byte Length', 'Reading & Speaking Time', 'Top Word Frequency'],
    tip: 'Helpful for checking database VARCHAR byte budgets when storing multi-byte Unicode text.'
  },
  'markdown-preview': {
    path: 'markdown-preview', category: 'Text', title: 'Markdown Safe Preview & HTML Export', icon: 'preview',
    summary: 'Edit GitHub-flavored Markdown with headings, tables, code blocks, and links while safely exporting escaped HTML.',
    howToUse: ['Write Markdown on the left to inspect the live preview on the right.', 'Switch to Sanitized HTML or copy/download the HTML file.'],
    formats: ['GFM Tables & Fenced Code', 'XSS-Safe URL Filtering', 'Clean HTML Export'],
    tip: 'No raw HTML script injection — all links and elements are strictly sanitized.'
  },
  'number-byte-converter': {
    path: 'number-byte-converter', category: 'Utilities', title: 'Number Base & Byte Size Converter', icon: 'calculate',
    summary: 'Convert arbitrary-precision BigInt integers across Binary, Octal, Decimal, and Hex, alongside SI/IEC byte sizes.',
    howToUse: ['Choose the input radix and enter a number, or enter a byte value and unit (KB vs KiB).', 'Copy conversions from either output panel.'],
    formats: ['BigInt Radix 2/8/10/16', 'SI (KB/MB/GB) vs IEC (KiB/MiB/GiB)'],
    tip: 'Supports underscore and comma grouping separators like CAFE_BABE.'
  },
  'http-reference': {
    path: 'http-reference', category: 'Utilities', title: 'HTTP Status Code & Header Reference', icon: 'http',
    summary: 'Search HTTP status codes alongside ASP.NET Core StatusCodes.* constants and essential security/caching headers.',
    howToUse: ['Filter by status code (e.g. 422), keyword, or ASP.NET constant.', 'Click any row to copy its snippet and recommendation.'],
    formats: ['2xx–5xx Status Codes', '.NET StatusCodes.*', 'CORS / HSTS / CSP Headers'],
    tip: 'Use 409 Conflict for concurrency clashes and 422 Unprocessable Entity for semantic domain failures.'
  },
  'totp': {
    path: 'totp', category: 'Security & Encoding', title: 'TOTP Authenticator / 2FA Tool', icon: 'pin',
    summary: 'Generate and verify live RFC 6238 6-digit TOTP codes using Web Crypto HMAC and export otpauth:// provisioning URIs.',
    howToUse: ['Paste a Base32 authenticator secret or click RFC 6238 Test Secret.', 'Enter a 6-digit candidate in Verify Code to check whether it matches the live token.'],
    formats: ['Base32 Secrets', 'HMAC SHA-1 / SHA-256 / SHA-512', 'otpauth:// URIs'],
    tip: 'Your Base32 secret never leaves the browser — tokens are computed completely offline.'
  },
  'password-tool': {
    path: 'password-tool', category: 'Security & Encoding', title: 'Password Generator & Entropy Analyzer', icon: 'password',
    summary: 'Generate CSPRNG passwords or multi-word passphrases and evaluate bit entropy and structural hygiene locally.',
    howToUse: ['Choose Random Password or Word Passphrase and adjust length.', 'Paste any password on the first line to inspect its offline entropy rating.'],
    formats: ['crypto.getRandomValues CSPRNG', 'Multi-Word Passphrases', 'Entropy Bits'],
    tip: 'Aim for >= 60 bits for standard accounts and >= 80 bits for admin credentials.'
  },
  'chmod': {
    path: 'chmod', category: 'Security & Encoding', title: 'Unix chmod Permission Calculator', icon: 'admin_panel_settings',
    summary: 'Toggle Owner, Group, Other, and special bits (setuid/setgid/sticky) to compute octal modes, symbolic strings, and umask equivalents.',
    howToUse: ['Toggle permission switches or type an octal value like 0755 or 4755.', 'Copy the ready-to-run chmod command.'],
    formats: ['Octal (0644 / 0755 / 4755)', 'Symbolic (-rwxr-xr-x)', 'umask Calculator'],
    tip: 'Use 0600 for SSH private keys and 0755 for executable scripts.'
  },
  'semver': {
    path: 'semver', category: 'Utilities', title: 'SemVer 2.0 Comparer & Range Tester', icon: 'upgrade',
    summary: 'Compare SemVer 2.0 versions including prerelease tags, test ^ / ~ / >= ranges, compute next bumps, and sort version lists.',
    howToUse: ['Enter Version A, Version B, and an npm/NuGet range above.', 'Paste multiple versions on the left to sort them from newest to oldest.'],
    formats: ['SemVer 2.0 Prerelease Ordering', 'Caret (^) & Tilde (~) Ranges', 'Multi-Version Sorter'],
    tip: '2.4.0-rc.2 always orders lower than 2.4.0 according to SemVer 2.0 precedence rules.'
  },
  'k8s-compose-validator': {
    path: 'k8s-compose-validator', category: 'Utilities', title: 'Docker Compose & Kubernetes YAML Validator', icon: 'cloud_done',
    summary: 'Validate multi-document Kubernetes manifests and Docker Compose YAML offline for syntax and operational best practices.',
    howToUse: ['Paste or upload a Compose or Kubernetes YAML manifest on the left.', 'Review findings (mutable :latest tags, missing resource limits, probes) and copy parsed JSON.'],
    formats: ['Docker Compose services', 'Kubernetes Deployments/Services', 'Multi-Document YAML'],
    tip: 'Pin explicit image digests or semver tags instead of :latest for reproducible rollouts.'
  },
  'qr-generator': {
    path: 'qr-generator', category: 'Utilities', title: 'Offline QR Code Generator (SVG)', icon: 'qr_code_2',
    summary: 'Encode URLs, Wi-Fi configurations, or otpauth:// URIs as crisp vector SVG QR codes 100% locally in your browser.',
    howToUse: ['Enter text, URL, or pick a Wi-Fi / URL preset.', 'Customize foreground/background colors and download the crisp SVG.'],
    formats: ['SVG Vector QR', 'URL & Wi-Fi Payloads', 'Zero Network Requests'],
    tip: 'Works completely air-gapped — safe for internal staging URLs or TOTP provisioning URIs.'
  },
  'css-studio': {
    path: 'css-studio', category: 'Utilities', title: 'CSS Gradient, Box-Shadow & px ↔ rem Studio', icon: 'gradient',
    summary: 'Design CSS linear/radial gradients and multi-parameter box-shadows alongside a live px ↔ rem unit scale table.',
    howToUse: ['Adjust gradient colors/angle, box-shadow offsets, and root font pixel size.', 'Copy the generated CSS rule and custom property spacing scale.'],
    formats: ['Linear & Radial Gradients', 'Box Shadow', 'px ↔ rem Custom Properties'],
    tip: 'Keep root font-size at 16px unless your design system overrides :root explicitly.'
  },
  'svg-optimizer': {
    path: 'svg-optimizer', category: 'Utilities', title: 'SVG Optimizer & Previewer', icon: 'draw',
    summary: 'Clean up exported SVGs locally by stripping comments, metadata, and redundant decimal precision while showing exact byte savings.',
    howToUse: ['Paste or upload a raw .svg file from Figma/Illustrator on the left.', 'Copy the minified SVG markup or Data URI with live preview.'],
    formats: ['Compact Vector SVG', 'Metadata/Comment Stripping', 'SVG Data URI Export'],
    tip: 'Rounding decimals to 2 digits preserves sharp UI icon geometry while slashing payload size.'
  },
  tools: {
    path: 'tools',
    category: 'JSON & Data',
    title: 'All Tools Directory',
    icon: 'apps',
    summary: 'Browse, search, and star every developer utility grouped across JSON & Data, Text, Security & Encoding, Utilities, SQL & Databases, and Angular / .NET.',
    howToUse: [
      'Filter by keyword or click any category pill to narrow down tools.',
      'Click the star icon on any card to pin it to your Favorites filter in the sidebar.'
    ],
    formats: ['6 Workflow Categories', 'Live Keyword Search', 'Favorite Pinning'],
    tip: 'Press Ctrl+K anywhere in the app to open the Quick Jump command palette.'
  }
};
