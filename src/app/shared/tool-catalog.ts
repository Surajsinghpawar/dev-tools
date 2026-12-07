export type ToolGroupId = 'json' | 'sql' | 'security' | 'devops' | 'text' | 'frameworks';

export interface ToolCatalogEntry {
  path: string;
  icon: string;
  label: string;
  group: ToolGroupId;
  category: string;
  keywords: string;
  summary: string;
  /** Whether top-bar Lines & Wrap toggles apply to this tool (defaults to true). */
  supportsEditorPrefs?: boolean;
}

export interface ToolCategoryGroup {
  id: ToolGroupId;
  label: string;
  icon: string;
}

export const TOOL_CATEGORY_GROUPS: ToolCategoryGroup[] = [
  { id: 'json',       label: 'JSON & Data',    icon: 'data_object' },
  { id: 'text',       label: 'Text Tools',     icon: 'text_fields' },
  { id: 'sql',        label: 'SQL Tools',      icon: 'storage' },
  { id: 'security',   label: 'Auth & Crypto',  icon: 'verified_user' },
  { id: 'devops',     label: 'API & DevOps',   icon: 'hub' },
  { id: 'frameworks', label: 'Frameworks',     icon: 'integration_instructions' },
];

export const TOOL_CATALOG: ToolCatalogEntry[] = [
  // JSON & Data (11)
  { path: 'converter',    icon: 'transform',         group: 'json', category: 'JSON & Data', label: 'Key Converter',       keywords: 'pascal camel snake kebab train title case json', summary: 'Convert JSON object keys across PascalCase, camelCase, snake_case, kebab-case, and more.' },
  { path: 'diff',         icon: 'difference',        group: 'json', category: 'JSON & Data', label: 'Diff Viewer',         keywords: 'json text compare lcs side by side patch',       summary: 'Compare JSON structures or text side-by-side and inline with character diffs and key sorting.' },
  { path: 'schema',       icon: 'rule',              group: 'json', category: 'JSON & Data', label: 'Schema Validator',    keywords: 'json schema validate infer draft 2020 ref',      summary: 'Validate JSON payloads against JSON Schema ($ref, format, combinators) or infer a new schema.' },
  { path: 'json-schema-designer', icon: 'schema',    group: 'json', category: 'JSON & Data', label: 'JSON Schema Designer', keywords: 'json schema designer visual builder draft 2020 properties required enum pattern format ref graph', summary: 'Visually design Draft 2020-12 JSON Schemas with nested object graphs, constraints, and sample payloads.', supportsEditorPrefs: false },
  { path: 'json-models',  icon: 'code',              group: 'json', category: 'JSON & Data', label: 'JSON → TS / C# / Java', keywords: 'typescript interface csharp record java lombok jpa entity', summary: 'Generate TypeScript interfaces, C# classes/records, or Java 21 / Lombok / JPA models from JSON.' },
  { path: 'clean',        icon: 'cleaning_services', group: 'json', category: 'JSON & Data', label: 'Clean & Format JSON', keywords: 'strip null empty sort minify repair fix',        summary: 'Strip nulls/empty values, sort keys alphabetically, minify, or auto-repair relaxed JSON.' },
  { path: 'flatten',      icon: 'unfold_more',       group: 'json', category: 'JSON & Data', label: 'Flatten / Unflatten', keywords: 'unflatten dot separator nested object',          summary: 'Flatten nested JSON to dot-delimited key pairs or rebuild deeply nested objects safely.' },
  { path: 'yaml',         icon: 'swap_vert',         group: 'json', category: 'JSON & Data', label: 'YAML ↔ JSON',         keywords: 'k8s docker config yaml json',                    summary: 'Convert two-way between multi-line YAML configs and formatted JSON with syntax highlighting.' },
  { path: 'csv-xml',      icon: 'swap_horiz',        group: 'json', category: 'JSON & Data', label: 'CSV / XML ↔ JSON',    keywords: 'excel table xml json csv',                       summary: 'Convert arrays of JSON objects into RFC 4180 CSV or formatted XML, and parse them back.' },
  { path: 'jsonpath',     icon: 'filter_alt',        group: 'json', category: 'JSON & Data', label: 'JSONPath Tester',     keywords: 'jsonpath query filter jq find paths',            summary: 'Evaluate live JSONPath queries, wildcard filters, and slices against any JSON payload.' },
  { path: 'mock-data',    icon: 'dataset',           group: 'json', category: 'JSON & Data', label: 'Mock Data Seeder',    keywords: 'fake seed rows sql insert json csv ts',          summary: 'Generate realistic multi-row seed fixtures in JSON, SQL INSERT, CSV, or TypeScript.' },

  // SQL & Databases (9)
  { path: 'schema-designer', icon: 'account_tree', group: 'sql', category: 'SQL Tools', label: 'DB Schema Designer', keywords: 'sql database erd diagram schema designer table foreign key relation ddl postgres mysql tsql sqlite mermaid', summary: 'Visually design database tables, PK/FK relationships, interactive ER diagrams, and multi-dialect SQL DDL.', supportsEditorPrefs: false },
  { path: 'sql-formatter', icon: 'format_align_left',        group: 'sql', category: 'SQL Tools', label: 'SQL Formatter',      keywords: 'beautify minify tsql postgres mysql lint',       summary: 'Format and lint T-SQL, PostgreSQL, MySQL, and SQLite queries with casing and export modes.' },
  { path: 'sql-in',        icon: 'playlist_add_check',       group: 'sql', category: 'SQL Tools', label: 'IN Clause Builder',  keywords: 'sql in not in values chunk temp table',          summary: 'Turn copied ID lists into SQL IN (...) clauses, VALUES tables, or batched chunks.' },
  { path: 'sql-insert',    icon: 'table_chart',              group: 'sql', category: 'SQL Tools', label: 'JSON → SQL / DDL',   keywords: 'create table insert update merge',               summary: 'Generate CREATE TABLE DDL, batched INSERT statements, and UPDATE scripts from JSON arrays.' },
  { path: 'sql-ddl-model', icon: 'code',                     group: 'sql', category: 'SQL Tools', label: 'DDL → C# / TS / Java', keywords: 'create table entity model jpa record csharp ts', summary: 'Convert SQL CREATE TABLE DDL into C# classes, TypeScript interfaces, or Java JPA / records.' },
  { path: 'sql-params',    icon: 'tune',                     group: 'sql', category: 'SQL Tools', label: 'Param Binder',       keywords: 'bind parameter dapper sqlcommand jdbc',          summary: 'Inline SQL @param/:param values for debugging or generate SqlCommand/Dapper parameter code.' },
  { path: 'sql-conn',      icon: 'settings_ethernet',        group: 'sql', category: 'SQL Tools', label: 'Connection Strings', keywords: 'ado odbc jdbc uri sqlserver postgres mysql',     summary: 'Build and convert ADO.NET, JDBC, and URI database connection strings without server trips.' },
  { path: 'sql-dialect',   icon: 'translate',                group: 'sql', category: 'SQL Tools', label: 'SQL Dialect Conv',   keywords: 'tsql postgres mysql sqlite translate',           summary: 'Translate common SQL syntax, TOP/LIMIT pagination, and data types across SQL dialects.' },
  { path: 'sql-sp-dapper', icon: 'integration_instructions', group: 'sql', category: 'SQL Tools', label: 'SP → C# Dapper',     keywords: 'stored procedure dapper repository exec',        summary: 'Generate strongly typed C# Dapper DynamicParameters and repository methods from stored procs.' },

  // Auth, Crypto & Time (6)
  { path: 'jwt',          icon: 'token',         group: 'security', category: 'Auth & Crypto', label: 'JWT Decoder & Sign', keywords: 'token header payload exp rs256 es256 hs256 jwk pem', summary: 'Decode JWTs, verify HS/RS/ES signatures via secret/PEM/JWK, inspect exp claims, or sign tokens.' },
  { path: 'encode',       icon: 'lock_open',     group: 'security', category: 'Auth & Crypto', label: 'Encode / Decode',    keywords: 'base64 base64url url html entities',               summary: 'Encode and decode UTF-8 Base64, Base64URL, URL components, and HTML entities.' },
  { path: 'hash',         icon: 'tag',           group: 'security', category: 'Auth & Crypto', label: 'Hash & Checksum',    keywords: 'sha256 sha384 sha512 hmac pbkdf2 file verify',     summary: 'Compute SHA/HMAC digests, drop files for checksums, verify matches, or derive PBKDF2 keys.' },
  { path: 'uuid',         icon: 'key',           group: 'security', category: 'Auth & Crypto', label: 'UUID / Token Gen',   keywords: 'guid uuidv4 uuidv7 uuidv5 ulid hex random secret', summary: 'Generate UUID v4, time-sortable v7, namespace v5, ULIDs, and crypto random secrets.', supportsEditorPrefs: false },
  { path: 'timestamp',    icon: 'schedule',      group: 'security', category: 'Auth & Crypto', label: 'Timestamp Converter', keywords: 'unix epoch date iso utc ms ns timezone',         summary: 'Convert Unix seconds/ms/µs/ns timestamps, ISO-8601 dates, and live epoch clocks.', supportsEditorPrefs: false },
  { path: 'cert-decoder', icon: 'verified_user', group: 'security', category: 'Auth & Crypto', label: 'X.509 / PEM Cert',   keywords: 'ssl tls certificate x509 pem jwk thumbprint',      summary: 'Inspect PEM/DER X.509 certificates, SubjectAltNames, expiry countdown, SHA-256, and JWKs.' },

  // API, DevOps & Config (6)
  { path: 'api-client',   icon: 'api',        group: 'devops', category: 'API & DevOps', label: 'cURL / OpenAPI → Code', keywords: 'curl openapi swagger angular fetch csharp spring restclient httpexchange webclient controller http', summary: 'Turn cURL commands or OpenAPI specs into Angular, Fetch, C#, .http, or Spring Boot client/controller code.' },
  { path: 'config-env',   icon: 'settings',   group: 'devops', category: 'API & DevOps', label: 'Config ↔ .env / YAML',  keywords: 'appsettings spring application yml properties docker k8s azure keyvault env configurationproperties', summary: 'Convert appsettings.json, Spring application.yml, .properties, Docker/Azure env vars, and @ConfigurationProperties.' },
  { path: 'query-string', icon: 'manage_search', group: 'devops', category: 'API & DevOps', label: 'URL / Query ↔ JSON',  keywords: 'url params query string pathname searchParams', summary: 'Parse URLs & query strings into editable JSON parameters and rebuild encoded URLs cleanly.' },
  { path: 'cron',         icon: 'schedule',   group: 'devops', category: 'API & DevOps', label: 'CRON Parser',           keywords: 'cron schedule linux spring scheduled hangfire ncrontab', summary: 'Explain 5-field & 6-field CRON expressions or Spring macros, preview UTC/local runs, and export snippets.' },
  { path: 'log-unescape', icon: 'bug_report', group: 'devops', category: 'API & DevOps', label: 'Log & Stack Trace',     keywords: 'serilog spring logback stack trace unescape fold frames', summary: 'Unescape JSON/Serilog/Spring logs, fold framework stack frames, or escape literals cleanly.' },
  { path: 'cidr',         icon: 'lan',        group: 'devops', category: 'API & DevOps', label: 'CIDR / IP Subnet',      keywords: 'ipv4 subnet netmask azure docker range cidr',           summary: 'Compute IPv4 network bounds, usable hosts, binary masks, and /n+1 subnet splits.', supportsEditorPrefs: false },

  // Text, Regex & Color (5)
  { path: 'text-format',    icon: 'format_list_bulleted', group: 'text', category: 'Text Tools', label: 'Text & Line Formatter', keywords: 'trim sort dedupe prefix suffix join lines words', summary: 'Wrap lines/words with prefixes or suffixes, sort, deduplicate, number, and join text.' },
  { path: 'text-case',      icon: 'text_fields',          group: 'text', category: 'Text Tools', label: 'Case Converter',        keywords: 'upper lower camel pascal snake kebab title',     summary: 'Transform text between UPPER, lower, camelCase, PascalCase, snake_case, and kebab-case.' },
  { path: 'regex',          icon: 'search',               group: 'text', category: 'Text Tools', label: 'Regex Tester',          keywords: 'regexp match replace named capture group java ts csharp', summary: 'Test regexes with live named/numbered capture badges and export TypeScript, Java, or C# code.' },
  { path: 'lorem',          icon: 'article',              group: 'text', category: 'Text Tools', label: 'Lorem Ipsum',           keywords: 'placeholder text words sentences paragraphs',    summary: 'Generate configurable placeholder text by characters, words, sentences, or paragraphs.' },
  { path: 'color-contrast', icon: 'palette',              group: 'text', category: 'Text Tools', label: 'Color & Contrast',      keywords: 'hex rgb hsl wcag accessibility aa aaa',          summary: 'Convert HEX/RGB/HSL with alpha compositing and check WCAG 2.1 AA/AAA text contrast.', supportsEditorPrefs: false },

  // Frameworks & Build (4)
  { path: 'csharp-ts',      icon: 'sync_alt',     group: 'frameworks', category: 'Frameworks', label: 'C# ↔ TS DTO',       keywords: 'record class interface angular dotnet dto',          summary: 'Convert C# classes and records directly into TypeScript interfaces and back cleanly.' },
  { path: 'enum-converter', icon: 'list_alt',     group: 'frameworks', category: 'Frameworks', label: 'Enum ↔ TS Options', keywords: 'enum dropdown description display angular csharp',   summary: 'Turn C# or TypeScript enums into typed dropdown option arrays and union types.' },
  { path: 'ng-form',        icon: 'dynamic_form', group: 'frameworks', category: 'Frameworks', label: 'Reactive Form Gen', keywords: 'angular formgroup validators csharp dto html',       summary: 'Scaffold Angular NonNullableFormBuilder FormGroups and HTML templates from C# DTOs or JSON.' },
  { path: 'maven-gradle',   icon: 'build_circle', group: 'frameworks', category: 'Frameworks', label: 'Maven ↔ Gradle',    keywords: 'pom xml build gradle kts spring boot dependencies',  summary: 'Convert Maven pom.xml dependencies/scopes/exclusions into Gradle Groovy or Kotlin DSL and back.' },
];

/** Returns true when global editor Line Numbers and Word Wrap toggles apply to the tool route. */
export function toolSupportsEditorPrefs(canonicalPath: string): boolean {
  const entry = TOOL_CATALOG.find(t => t.path === canonicalPath);
  return Boolean(entry && entry.supportsEditorPrefs !== false);
}
