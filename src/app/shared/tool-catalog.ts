export type ToolGroupId = 'json' | 'text' | 'security' | 'utilities' | 'sql' | 'dotnet';

export type ToolDataFormat =
  | 'json'
  | 'sql'
  | 'ddl'
  | 'schema'
  | 'csv'
  | 'xml'
  | 'yaml'
  | 'text'
  | 'jwt'
  | 'pem'
  | 'url'
  | 'cron'
  | 'color'
  | 'code';

export interface ToolCatalogEntry {
  path: string;
  icon: string;
  label: string;
  group: ToolGroupId;
  category: string;
  keywords: string;
  aliases?: string[];
  accepts?: ToolDataFormat[];
  produces?: ToolDataFormat[];
  whenToUse?: string;
  summary: string;
  /** Whether top-bar Lines & Wrap toggles apply to this tool (defaults to true). */
  supportsEditorPrefs?: boolean;
  /** Curated everyday utility suitable for general non-power users. */
  isEssential?: boolean;
  isNew?: boolean;
  related?: string[];
}

export interface ToolCategoryGroup {
  id: ToolGroupId;
  label: string;
  icon: string;
}

export const TOOL_CATEGORY_GROUPS: ToolCategoryGroup[] = [
  { id: 'json',      label: 'JSON & Data',         icon: 'data_object' },
  { id: 'text',      label: 'Text',                icon: 'text_snippet' },
  { id: 'security',  label: 'Security & Encoding', icon: 'security' },
  { id: 'utilities', label: 'Utilities',           icon: 'handyman' },
  { id: 'sql',       label: 'SQL & Databases',     icon: 'storage' },
  { id: 'dotnet',    label: 'Angular / .NET',      icon: 'view_quilt' },
];

export const TOOL_CATALOG: ToolCatalogEntry[] = [
  // JSON & Data (11)
  { path: 'converter',            icon: 'transform',         group: 'json', category: 'JSON & Data', label: 'Key Converter',                 keywords: 'pascal camel snake kebab train title case json format pretty', aliases: ['pretty print', 'rename keys', 'format json', 'format my json'], accepts: ['json'], produces: ['json'], whenToUse: 'Normalize API payload casing between backend and frontend models.', summary: 'Convert JSON object keys across PascalCase, camelCase, snake_case, kebab-case, and more.' },
  { path: 'diff',                 icon: 'difference',        group: 'json', category: 'JSON & Data', label: 'Diff Viewer',                   keywords: 'json text compare lcs side by side patch differences', aliases: ['json diff', 'text compare', 'compare two texts', 'compare files', 'rfc 6902'], accepts: ['json', 'text'], produces: ['text', 'json'], whenToUse: 'Inspect structural changes, type flips, or line diffs between two payloads.', summary: 'Compare JSON structures or text side-by-side and inline with character diffs and key sorting.' },
  { path: 'schema',               icon: 'rule',              group: 'json', category: 'JSON & Data', label: 'JSON Schema Validator',         keywords: 'json schema validate infer draft 2020 ref', aliases: ['ajv', 'validate payload', 'infer schema'], accepts: ['json', 'schema'], produces: ['schema', 'json'], whenToUse: 'Verify whether a JSON payload satisfies constraints or infer a starter schema.', summary: 'Validate JSON payloads against JSON Schema ($ref, format, combinators) or infer a new schema.' },
  { path: 'json-schema-designer', icon: 'schema',            group: 'json', category: 'JSON & Data', label: 'JSON Schema Designer',          keywords: 'json schema designer visual builder draft 2020 properties required enum pattern format ref graph', aliases: ['visual schema', 'draft 2020', 'draft-07', 'defs'], accepts: ['schema', 'json'], produces: ['schema', 'json', 'ddl'], whenToUse: 'Visually model nested objects, $defs refs, tuples, and export sample JSON or SQL tables.', summary: 'Visually design Draft 2020-12 JSON Schemas with nested object graphs, constraints, and sample payloads.', supportsEditorPrefs: false },
  { path: 'json-models',          icon: 'code_blocks',       group: 'json', category: 'JSON & Data', label: 'JSON → TypeScript / C# / Java', keywords: 'typescript interface csharp record java lombok jpa entity', aliases: ['codegen', 'dto', 'poco', 'pojo'], accepts: ['json'], produces: ['code'], whenToUse: 'Generate strongly typed TypeScript interfaces, C# records, or Java entities from JSON.', summary: 'Generate TypeScript interfaces, C# classes/records, or Java 21 / Lombok / JPA models from JSON.' },
  { path: 'clean',                icon: 'cleaning_services', group: 'json', category: 'JSON & Data', label: 'Clean & Format JSON',           keywords: 'strip null empty sort minify repair fix', aliases: ['pretty print', 'minify', 'beautify', 'fix json'], accepts: ['json'], produces: ['json'], whenToUse: 'Remove nulls/empty containers, repair relaxed JSON, sort keys, or minify payloads.', summary: 'Strip nulls/empty values, sort keys alphabetically, minify, or auto-repair relaxed JSON.' },
  { path: 'flatten',              icon: 'unfold_more',       group: 'json', category: 'JSON & Data', label: 'Flatten ↔ Unflatten JSON',      keywords: 'unflatten dot separator nested object', aliases: ['dot notation', 'nested json'], accepts: ['json'], produces: ['json'], whenToUse: 'Turn deep nested JSON into flat key paths for spreadsheets or configs, and reverse.', summary: 'Flatten nested JSON to dot-delimited key pairs or rebuild deeply nested objects safely.' },
  { path: 'yaml',                 icon: 'swap_vert',         group: 'json', category: 'JSON & Data', label: 'YAML ↔ JSON',                   keywords: 'k8s docker config yaml json', aliases: ['kubernetes', 'compose', 'yml'], accepts: ['yaml', 'json'], produces: ['json', 'yaml'], whenToUse: 'Convert Kubernetes manifests or CI configs between YAML and JSON cleanly.', summary: 'Convert two-way between multi-line YAML configs and formatted JSON with syntax highlighting.' },
  { path: 'csv-xml',              icon: 'swap_horiz',        group: 'json', category: 'JSON & Data', label: 'CSV / XML ↔ JSON',              keywords: 'excel table xml json csv', aliases: ['tsv', 'spreadsheet', 'export csv'], accepts: ['json', 'csv', 'xml'], produces: ['json', 'csv', 'xml'], whenToUse: 'Convert API JSON arrays into RFC 4180 CSV exports or XML documents and back.', summary: 'Convert arrays of JSON objects into RFC 4180 CSV or formatted XML, and parse them back.' },
  { path: 'jsonpath',             icon: 'filter_alt',        group: 'json', category: 'JSON & Data', label: 'JSONPath Query Tester',         keywords: 'jsonpath query filter jq find paths', aliases: ['jq', 'filter json', 'extract fields'], accepts: ['json'], produces: ['json', 'text'], whenToUse: 'Query nested JSON arrays and extract matching values or paths interactively.', summary: 'Evaluate live JSONPath queries, wildcard filters, and slices against any JSON payload.' },
  { path: 'mock-data',            icon: 'dataset',           group: 'json', category: 'JSON & Data', label: 'Mock Data Generator',           keywords: 'fake seed rows sql insert json csv ts seeder', aliases: ['faker', 'test data', 'seed sql'], accepts: ['json'], produces: ['json', 'sql', 'csv', 'code'], whenToUse: 'Generate realistic test datasets in JSON, SQL INSERT, CSV, or TypeScript arrays.', summary: 'Generate realistic multi-row seed fixtures in JSON, SQL INSERT, CSV, or TypeScript.' },
  { path: 'markup-formatter',     icon: 'html',              group: 'json', category: 'JSON & Data', label: 'XML / HTML / CSS Formatter',    keywords: 'xml html css format beautify minify indent', aliases: ['format xml', 'format html', 'format css', 'minify css'], accepts: ['xml', 'text'], produces: ['xml', 'text'], whenToUse: 'Beautify or minify raw XML, HTML, or CSS snippets cleanly.', summary: 'Format and minify XML, HTML, and CSS locally with clean tag/rule indentation.' },
  { path: 'xpath-tester',         icon: 'troubleshoot',      group: 'json', category: 'JSON & Data', label: 'XPath Query Tester',            keywords: 'xpath xml dom evaluate query nodes', aliases: ['xpath 1.0', 'xml query'], accepts: ['xml'], produces: ['json', 'text'], whenToUse: 'Test XPath 1.0 expressions against XML documents and extract matching nodes.', summary: 'Evaluate live XPath 1.0 queries against XML payloads and inspect matched nodes.' },

  // SQL & Databases (9)
  { path: 'schema-designer', icon: 'account_tree',        group: 'sql', category: 'SQL & Databases', label: 'Database Schema Designer',      keywords: 'sql database erd diagram schema designer table foreign key relation ddl postgres mysql tsql sqlite mermaid', aliases: ['erd', 'er diagram', 'dbml', 'prisma', 'ef core', 'tables'], accepts: ['ddl', 'schema'], produces: ['ddl', 'schema', 'code'], whenToUse: 'Draw ER diagrams visually, validate FKs & cascade paths, and emit SQL/DBML/Prisma/EF Core.', summary: 'Visually design database tables, PK/FK relationships, interactive ER diagrams, and multi-dialect SQL DDL.', supportsEditorPrefs: false },
  { path: 'sql-formatter',   icon: 'format_align_left',   group: 'sql', category: 'SQL & Databases', label: 'SQL Formatter & Linter',        keywords: 'beautify minify tsql postgres mysql oracle mariadb lint', aliases: ['pretty sql', 'sql beautify'], accepts: ['sql', 'ddl'], produces: ['sql'], whenToUse: 'Indent messy queries, standardize SQL keyword casing, or lint query style.', summary: 'Format and lint SQL Server, PostgreSQL, MySQL, MariaDB, Oracle, and SQLite queries.' },
  { path: 'sql-in',          icon: 'playlist_add_check',  group: 'sql', category: 'SQL & Databases', label: 'SQL IN Clause Builder',         keywords: 'sql in not in values chunk temp table', aliases: ['id list', 'where in'], accepts: ['text'], produces: ['sql'], whenToUse: 'Convert plain lists of IDs or strings into safe batched SQL IN (...) filters.', summary: 'Turn copied ID lists into SQL IN (...) clauses, VALUES tables, or batched chunks.' },
  { path: 'sql-insert',      icon: 'table_chart',         group: 'sql', category: 'SQL & Databases', label: 'JSON / CSV → SQL & DDL',        keywords: 'create table insert update merge csv tsv json to sql', aliases: ['seed table', 'json to sql', 'csv to sql', 'csv ddl'], accepts: ['json', 'csv'], produces: ['sql', 'ddl'], whenToUse: 'Turn JSON rows or CSV spreadsheets straight into CREATE TABLE DDL or batched SQL INSERT scripts.', summary: 'Generate CREATE TABLE DDL, batched INSERT, UPSERT, and UPDATE statements from JSON or CSV.' },
  { path: 'sql-ddl-model',   icon: 'table_view',          group: 'sql', category: 'SQL & Databases', label: 'DDL → C# / TypeScript / Java',  keywords: 'create table entity model jpa record csharp ts ef core', aliases: ['sql entity', 'ef model'], accepts: ['ddl'], produces: ['code'], whenToUse: 'Generate domain entities in C#, TypeScript, or Java from CREATE TABLE scripts.', summary: 'Convert SQL CREATE TABLE DDL into C# classes, TypeScript interfaces, or Java JPA / records.' },
  { path: 'sql-params',      icon: 'tune',                group: 'sql', category: 'SQL & Databases', label: 'SQL Parameter Binder',          keywords: 'bind parameter dapper sqlcommand jdbc', aliases: ['debug query', 'stored proc params'], accepts: ['sql'], produces: ['sql', 'code'], whenToUse: 'Substitute @param / :param placeholders inline to run parameterized queries directly.', summary: 'Inline SQL @param/:param values for debugging or generate SqlCommand/Dapper parameter code.' },
  { path: 'sql-conn',        icon: 'settings_ethernet',   group: 'sql', category: 'SQL & Databases', label: 'Connection String Builder',     keywords: 'ado odbc jdbc uri sqlserver postgres mysql oracle sqlite', aliases: ['jdbc url', 'db connection'], accepts: ['text'], produces: ['text'], whenToUse: 'Convert between ADO.NET, JDBC URLs, and Postgres/MySQL/Oracle URIs offline.', summary: 'Build and convert ADO.NET, JDBC, and URI database connection strings without server trips.' },
  { path: 'sql-dialect',     icon: 'translate',           group: 'sql', category: 'SQL & Databases', label: 'SQL Dialect Converter',         keywords: 'tsql postgres mysql mariadb oracle sqlite translate', aliases: ['migrate sql', 'top to limit'], accepts: ['sql', 'ddl'], produces: ['sql', 'ddl'], whenToUse: 'Port queries and DDL data types across SQL Server, PostgreSQL, MySQL, Oracle, and SQLite.', summary: 'Translate SQL syntax, pagination, and data types across SQL dialects with conversion warnings.' },
  { path: 'sql-sp-dapper',   icon: 'bolt',                group: 'sql', category: 'SQL & Databases', label: 'Stored Procedure → C# Dapper',  keywords: 'stored procedure function dapper repository exec', aliases: ['dapper', 'repository'], accepts: ['sql'], produces: ['code'], whenToUse: 'Scaffold C# Dapper repository boilerplate directly from stored procedures or functions.', summary: 'Generate strongly typed C# Dapper DynamicParameters and repository methods from stored procs.' },
  { path: 'sql-type-mapper', icon: 'compare_arrows',      group: 'sql', category: 'SQL & Databases', label: 'SQL Data Type Mapper',          keywords: 'sql server postgres mysql oracle sqlite snowflake bigquery c# typescript nullable mapping', aliases: ['type matrix', 'sql types'], accepts: ['sql'], produces: ['code', 'ddl'], whenToUse: 'Compare equivalent data types across 8 SQL engines, C#, and TypeScript with nullability.', summary: 'Cross-reference SQL Server, Postgres, MySQL, MariaDB, Oracle, SQLite, Snowflake, BigQuery, C#, and TS types.', supportsEditorPrefs: false },
  { path: 'sql-cheatsheet',  icon: 'menu_book',           group: 'sql', category: 'SQL & Databases', label: 'SQL Dialect Cheat Sheet',       keywords: 'pagination top limit offset upsert merge string_agg group_concat listagg dateadd', aliases: ['sql patterns', 'pagination cheat sheet'], produces: ['sql'], whenToUse: 'Grab dialect-accurate pagination, UPSERT, string_agg, and date math snippets.', summary: 'Interactive pagination, UPSERT, string aggregation, and date function snippets across 8 SQL dialects.', supportsEditorPrefs: false },
  { path: 'sql-plan',        icon: 'insights',            group: 'sql', category: 'SQL & Databases', label: 'Execution Plan Viewer (.sqlplan)', keywords: 'sqlplan xml showplan table scan key lookup missing index cost', aliases: ['showplan', 'query plan'], accepts: ['xml'], produces: ['text', 'sql'], whenToUse: 'Inspect SQL Server .sqlplan XML operators, table scans, warnings, and missing index DDL.', summary: 'Analyze SQL Server .sqlplan XML subtree costs, scans, key lookups, and missing index DDL.' },
  { path: 'sql-sp-crud',     icon: 'terminal',            group: 'sql', category: 'SQL & Databases', label: 'Stored Proc CRUD Generator',    keywords: 'crud stored procedure insert update delete getbyid ddl postgres mysql oracle tsql', aliases: ['sp crud', 'generate procedures'], accepts: ['ddl'], produces: ['sql'], whenToUse: 'Scaffold CRUD stored procedures or DB functions directly from CREATE TABLE DDL.', summary: 'Generate GetById, Insert, Update, and Delete stored procedures from CREATE TABLE DDL.' },
  { path: 'sql-playground',  icon: 'query_stats',         group: 'sql', category: 'SQL & Databases', label: 'In-Browser SQL Playground',     keywords: 'sql playground execute sqlite query json csv join group by order by create table insert update delete', aliases: ['sql sandbox', 'query json', 'query csv', 'run sql'], accepts: ['sql', 'ddl', 'json', 'csv'], produces: ['json', 'csv'], whenToUse: 'Mount JSON or CSV datasets as tables and execute SELECT, JOIN, GROUP BY, CREATE TABLE, and DML live offline.', summary: 'Run SELECT, JOIN, GROUP BY, CREATE TABLE, and INSERT queries live on mounted JSON/CSV data in-browser.', supportsEditorPrefs: false, related: ['sql-formatter', 'sql-insert', 'schema-designer', 'json-models'] },

  // Security & Encoding (4)
  { path: 'jwt',          icon: 'token',         group: 'security', category: 'Security & Encoding', label: 'JWT Decoder & Signer',        keywords: 'token header payload exp rs256 es256 hs256 jwk pem', aliases: ['jwt', 'bearer', 'token claims'], accepts: ['jwt'], produces: ['json'], whenToUse: 'Inspect header/payload claims, expiration timestamps, and verify HS/RS/ES signatures offline.', summary: 'Decode JWTs, verify HS/RS/ES signatures via secret/PEM/JWK, inspect exp claims, or sign tokens.' },
  { path: 'encode',       icon: 'lock_open',     group: 'security', category: 'Security & Encoding', label: 'Encode ↔ Decode',             keywords: 'base64 base64url url html entities', aliases: ['base64', 'url encode', 'html escape'], accepts: ['text'], produces: ['text'], whenToUse: 'Encode or decode Base64, Base64URL, URI components, and HTML entities cleanly.', summary: 'Encode and decode UTF-8 Base64, Base64URL, URL components, and HTML entities.' },
  { path: 'hash',         icon: 'tag',           group: 'security', category: 'Security & Encoding', label: 'Hash & Checksum',             keywords: 'sha256 sha384 sha512 hmac pbkdf2 file verify', aliases: ['checksum', 'sha256', 'hmac'], accepts: ['text'], produces: ['text'], whenToUse: 'Compute cryptographic digests, verify downloaded files locally, or test HMACs.', summary: 'Compute SHA/HMAC digests, drop files for checksums, verify matches, or derive PBKDF2 keys.' },
  { path: 'cert-decoder', icon: 'verified_user', group: 'security', category: 'Security & Encoding', label: 'X.509 Certificate Inspector', keywords: 'ssl tls certificate x509 pem jwk thumbprint', aliases: ['ssl', 'tls', 'pem', 'x509'], accepts: ['pem'], produces: ['json', 'text'], whenToUse: 'Inspect PEM certificate chains, SubjectAltNames, validity dates, and SHA-256 fingerprints.', summary: 'Inspect PEM/DER X.509 certificates, SubjectAltNames, expiry countdown, SHA-256, and JWKs.' },
  { path: 'totp',         icon: 'pin',           group: 'security', category: 'Security & Encoding', label: 'TOTP Authenticator / 2FA',    keywords: 'totp hotp 2fa mfa otpauth base32 rfc 6238 authenticator', aliases: ['2fa generator', 'otpauth'], accepts: ['text'], produces: ['text'], whenToUse: 'Generate and verify 6-digit RFC 6238 TOTP codes and otpauth:// URIs offline.', summary: 'Generate live 6-digit TOTP codes via Web Crypto HMAC and export otpauth:// URIs.', supportsEditorPrefs: false },
  { path: 'password-tool', icon: 'password',     group: 'security', category: 'Security & Encoding', label: 'Password & Entropy Tool',     keywords: 'password passphrase generator entropy strength csprng', aliases: ['password strength', 'passphrase'], accepts: ['text'], produces: ['text'], whenToUse: 'Generate cryptographic passwords or Diceware-style passphrases and measure entropy bits.', summary: 'Generate CSPRNG passwords/passphrases and evaluate entropy bits & password strength.', supportsEditorPrefs: false },
  { path: 'chmod',        icon: 'admin_panel_settings', group: 'security', category: 'Security & Encoding', label: 'Unix chmod Calculator', keywords: 'chmod octal symbolic umask rwx setuid sticky permissions', aliases: ['file permissions', 'umask'], produces: ['text'], whenToUse: 'Translate Unix rwx/setuid/sticky flags to octal modes and umask equivalents.', summary: 'Interactive owner/group/other chmod matrix converting octal, symbolic, and umask flags.', supportsEditorPrefs: false },

  // Text (4)
  { path: 'text-format', icon: 'format_list_bulleted', group: 'text', category: 'Text', label: 'Text & Line Formatter',  keywords: 'trim sort dedupe prefix suffix join lines words', aliases: ['dedupe lines', 'sort lines', 'wrap lines'], accepts: ['text'], produces: ['text'], whenToUse: 'Clean line lists: deduplicate, sort, trim, number lines, or wrap with quotes/commas.', summary: 'Wrap lines/words with prefixes or suffixes, sort, deduplicate, number, and join text.' },
  { path: 'text-case',   icon: 'text_fields',          group: 'text', category: 'Text', label: 'Text Case Converter',    keywords: 'upper lower camel pascal snake kebab title capitalize', aliases: ['uppercase', 'lowercase', 'make uppercase', 'snake case'], accepts: ['text'], produces: ['text'], whenToUse: 'Quickly convert identifiers or titles between casing conventions.', summary: 'Transform text between UPPER, lower, camelCase, PascalCase, snake_case, and kebab-case.' },
  { path: 'regex',       icon: 'search',               group: 'text', category: 'Text', label: 'Regex Tester',           keywords: 'regexp match replace named capture group java ts csharp', aliases: ['regexp', 'pattern match'], accepts: ['text'], produces: ['text', 'code'], whenToUse: 'Test regular expressions with highlighted capture groups and export code.', summary: 'Test regexes with live named/numbered capture badges and export TypeScript, Java, or C# code.' },
  { path: 'lorem',       icon: 'article',              group: 'text', category: 'Text', label: 'Lorem Ipsum Generator',  keywords: 'placeholder text words sentences paragraphs', aliases: ['dummy text', 'placeholder'], produces: ['text'], whenToUse: 'Generate placeholder copy for mockups, tests, and layouts.', summary: 'Generate configurable placeholder text by characters, words, sentences, or paragraphs.' },
  { path: 'text-counter', icon: 'analytics',           group: 'text', category: 'Text', label: 'Word, Char & Byte Counter', keywords: 'word count character utf8 byte sentence paragraph reading time frequency', aliases: ['word counter', 'word count', 'character count', 'count words'], accepts: ['text'], produces: ['text'], whenToUse: 'Measure words, characters with/without spaces, UTF-8 bytes, and top word frequency.', summary: 'Count words, characters, sentences, paragraphs, UTF-8 bytes, reading time, and top terms.' },
  { path: 'markdown-preview', icon: 'preview',         group: 'text', category: 'Text', label: 'Markdown Preview & HTML', keywords: 'markdown md preview sanitize html export gfm table code', aliases: ['md preview', 'markdown html'], accepts: ['text'], produces: ['xml', 'text'], whenToUse: 'Write Markdown alongside a live XSS-safe preview and export clean HTML.', summary: 'Preview GitHub-flavored Markdown safely in real time and copy sanitized HTML output.' },

  // Angular / .NET (7)
  { path: 'csharp-ts',      icon: 'sync_alt',     group: 'dotnet', category: 'Angular / .NET', label: 'C# Class ↔ TypeScript Interface', keywords: 'record class interface angular dotnet csharp dto typescript', aliases: ['c# class to typescript interface', 'csharp class to interface', 'class to interface', 'poco to ts', 'dotnet dto'], accepts: ['code'], produces: ['code'], whenToUse: 'Convert C# classes, fields, records, and enums directly into TypeScript interfaces and vice versa.', summary: 'Convert C# classes, records, fields, and enums directly into TypeScript interfaces and back cleanly.' },
  { path: 'enum-converter', icon: 'list_alt',     group: 'dotnet', category: 'Angular / .NET', label: 'Enum ↔ TypeScript Options',       keywords: 'enum dropdown description display angular csharp', aliases: ['select options', 'enum mapping'], accepts: ['code'], produces: ['code', 'json'], whenToUse: 'Turn C# or TypeScript enums into labeled dropdown arrays for UI components.', summary: 'Turn C# or TypeScript enums into typed dropdown option arrays and union types.' },
  { path: 'ng-form',        icon: 'dynamic_form', group: 'dotnet', category: 'Angular / .NET', label: 'Angular Reactive Form Generator', keywords: 'angular formgroup validators csharp dto html material table', aliases: ['formgroup', 'angular form'], accepts: ['code', 'json'], produces: ['code'], whenToUse: 'Scaffold strongly-typed Angular Reactive FormGroups + HTML from DTOs or JSON.', summary: 'Scaffold Angular NonNullableFormBuilder FormGroups and HTML templates from C# DTOs or JSON.' },
  { path: 'api-client',     icon: 'api',          group: 'dotnet', category: 'Angular / .NET', label: 'cURL / OpenAPI → Client Code',    keywords: 'curl openapi swagger angular fetch csharp spring restclient httpexchange webclient controller http', aliases: ['curl', 'swagger', 'fetch codegen'], accepts: ['text', 'json', 'yaml'], produces: ['code'], whenToUse: 'Convert copied browser cURL or OpenAPI specs into typed HTTP client code.', summary: 'Turn cURL commands or OpenAPI specs into Angular, Fetch, C#, .http, or Spring Boot client/controller code.' },
  { path: 'config-env',     icon: 'settings',     group: 'dotnet', category: 'Angular / .NET', label: 'Config ↔ .env / YAML',            keywords: 'appsettings spring application yml properties docker k8s azure keyvault env configurationproperties', aliases: ['dotenv', 'appsettings', 'application.yml'], accepts: ['json', 'yaml', 'text'], produces: ['json', 'yaml', 'text'], whenToUse: 'Translate hierarchical JSON/YAML app settings into flat Docker/.env keys and back.', summary: 'Convert appsettings.json, Spring application.yml, .properties, Docker/Azure env vars, and @ConfigurationProperties.' },
  { path: 'log-unescape',   icon: 'bug_report',   group: 'dotnet', category: 'Angular / .NET', label: 'Log & Stack Trace Unescaper',     keywords: 'serilog spring logback stack trace unescape escape csharp verbatim raw sql regex fold frames', aliases: ['stacktrace', 'unescape logs', 'string escape'], accepts: ['text'], produces: ['text'], whenToUse: 'Unescape JSON/Serilog logs, fold noisy stack frames, or escape strings for C#/SQL/JSON.', summary: 'Unescape JSON/Serilog/Spring logs, fold framework stack frames, or escape literals cleanly.' },
  { path: 'maven-gradle',   icon: 'build_circle', group: 'dotnet', category: 'Angular / .NET', label: 'Maven ↔ Gradle Converter',        keywords: 'pom xml build gradle kts spring boot dependencies', aliases: ['pom.xml', 'build.gradle', 'gradle kts'], accepts: ['xml', 'text'], produces: ['text', 'xml'], whenToUse: 'Convert Maven dependencies between pom.xml and Gradle Groovy/Kotlin DSL.', summary: 'Convert Maven pom.xml dependencies/scopes/exclusions into Gradle Groovy or Kotlin DSL and back.' },
  { path: 'dto-validator',  icon: 'fact_check',   group: 'dotnet', category: 'Angular / .NET', label: 'DTO → FluentValidation / DataAnnotations', keywords: 'fluentvalidation abstractvalidator dataannotations csharp dto required rulefor', aliases: ['fluentvalidation', 'rulefor'], accepts: ['code'], produces: ['code'], whenToUse: 'Convert C# DTO properties and attributes into FluentValidation AbstractValidator rules.', summary: 'Scaffold FluentValidation AbstractValidator<T> classes or annotated DTOs from C# models.' },
  { path: 'dotnet-endpoints', icon: 'route',      group: 'dotnet', category: 'Angular / .NET', label: '.NET Minimal API / Controller Scaffolder', keywords: 'minimal api mapgroup typedresults apicontroller crud csharp openapi', aliases: ['minimal api', 'web api controller'], accepts: ['code'], produces: ['code'], whenToUse: 'Scaffold ASP.NET Core CRUD Minimal APIs or [ApiController] endpoints from a DTO.', summary: 'Generate TypedResults Minimal API groups or [ApiController] CRUD actions from C# DTOs.' },
  { path: 'date-format-tester', icon: 'event_note', group: 'dotnet', category: 'Angular / .NET', label: '.NET ↔ Angular Date Format Tester', keywords: 'datetime datetimeoffset datepipe format string dotnet angular csharp', aliases: ['datepipe', 'c# date format'], accepts: ['text'], produces: ['text'], whenToUse: 'Translate .NET DateTime custom format strings to Angular DatePipe tokens with live preview.', summary: 'Test .NET DateTime specifiers side-by-side with Angular DatePipe format expressions.', supportsEditorPrefs: false },
  { path: 'ng-service-gen', icon: 'webhook',      group: 'dotnet', category: 'Angular / .NET', label: 'C# Controller → Angular HttpClient', keywords: 'angular httpclient service observable controller api client csharp', aliases: ['angular service', 'controller to service'], accepts: ['code'], produces: ['code'], whenToUse: 'Generate typed Angular HttpClient services directly from C# [ApiController] classes.', summary: 'Parse C# [ApiController] routes and generate Angular HttpClient services + interfaces.' },
  { path: 'fullstack-slice', icon: 'folder_zip',  group: 'dotnet', category: 'Angular / .NET', label: 'Full-Stack Slice Generator (.zip)', keywords: 'fullstack slice scaffold zip sql ddl json dto ef core fluentvalidation minimal api controller angular form httpclient', aliases: ['slice generator', 'zip scaffold', 'full stack'], accepts: ['ddl', 'json', 'code'], produces: ['code', 'sql'], whenToUse: 'Turn one SQL CREATE TABLE, JSON sample, or C# DTO into a complete .NET + Angular + SQL .zip bundle.', summary: 'Generate SQL CRUD, EF Core + FluentValidation + Minimal API, Angular service/form & .http tests as a .zip.', supportsEditorPrefs: false, related: ['sql-ddl-model', 'dotnet-endpoints', 'ng-form', 'ng-service-gen'] },

  // Utilities (6)
  { path: 'query-string',   icon: 'manage_search', group: 'utilities', category: 'Utilities', label: 'URL / Query String ↔ JSON',   keywords: 'url params query string pathname searchParams', aliases: ['searchparams', 'query params', 'url parse'], accepts: ['url', 'json'], produces: ['json', 'url'], whenToUse: 'Break long URLs into editable query parameter tables and curl/fetch snippets.', summary: 'Parse URLs & query strings into editable JSON parameters and rebuild encoded URLs cleanly.' },
  { path: 'uuid',           icon: 'key',           group: 'utilities', category: 'Utilities', label: 'UUID & Token Generator',      keywords: 'guid uuidv4 uuidv7 uuidv5 ulid hex random secret', aliases: ['guid', 'ulid', 'random secret'], accepts: ['text'], produces: ['text'], whenToUse: 'Generate batches of UUID v4/v7/v5, ULIDs, API secrets, or inspect embedded timestamps.', summary: 'Generate UUID v4, time-sortable v7, namespace v5, ULIDs, and crypto random secrets.', supportsEditorPrefs: false },
  { path: 'timestamp',      icon: 'schedule',      group: 'utilities', category: 'Utilities', label: 'Timestamp Converter',         keywords: 'unix epoch date iso utc ms ns timezone world clock city', aliases: ['epoch', 'unix time', 'iso date', 'world clock'], accepts: ['text'], produces: ['text'], whenToUse: 'Convert Unix seconds/ms/ns epochs, compare live city times, and inspect local or UTC dates.', summary: 'Convert Unix timestamps and ISO dates, with live epoch and multi-city world clocks.', supportsEditorPrefs: false },
  { path: 'cron',           icon: 'timer',         group: 'utilities', category: 'Utilities', label: 'CRON Schedule Parser',        keywords: 'cron schedule linux spring scheduled hangfire ncrontab', aliases: ['crontab', 'schedule'], accepts: ['cron'], produces: ['text'], whenToUse: 'Translate CRON expressions into plain English and preview upcoming trigger times.', summary: 'Explain 5-field & 6-field CRON expressions or Spring macros, preview UTC/local runs, and export snippets.' },
  { path: 'cidr',           icon: 'lan',           group: 'utilities', category: 'Utilities', label: 'CIDR / IP Subnet Calculator', keywords: 'ipv4 subnet netmask azure docker range cidr', aliases: ['ip range', 'netmask', 'subnet'], accepts: ['text'], produces: ['text'], whenToUse: 'Calculate IPv4 network ranges, broadcast addresses, and subnet splits.', summary: 'Compute IPv4 network bounds, usable hosts, binary masks, and /n+1 subnet splits.', supportsEditorPrefs: false },
  { path: 'color-contrast', icon: 'palette',       group: 'utilities', category: 'Utilities', label: 'Color & Contrast Checker',    keywords: 'hex rgb hsl wcag accessibility aa aaa', aliases: ['wcag', 'hex rgb', 'contrast ratio'], accepts: ['color'], produces: ['color'], whenToUse: 'Check WCAG AA/AAA text legibility and convert CSS color formats.', summary: 'Convert HEX/RGB/HSL with alpha compositing and check WCAG 2.1 AA/AAA text contrast.', supportsEditorPrefs: false },
  { path: 'number-byte-converter', icon: 'calculate', group: 'utilities', category: 'Utilities', label: 'Number Base & Byte Size Converter', keywords: 'binary octal decimal hex kb kib mb mib gb gib tb tib', aliases: ['hex converter', 'byte converter'], accepts: ['text'], produces: ['text'], whenToUse: 'Convert integers across bases 2/8/10/16 and compute decimal SI vs binary IEC byte sizes.', summary: 'Convert BigInt values across Bin/Oct/Dec/Hex and calculate SI/IEC storage units.', supportsEditorPrefs: false },
  { path: 'http-reference', icon: 'http',          group: 'utilities', category: 'Utilities', label: 'HTTP Status & Header Reference', keywords: 'status codes 200 400 404 422 503 dotnet statuscodes headers cors csp etag', aliases: ['http status', 'http headers'], produces: ['text'], whenToUse: 'Search HTTP status codes, ASP.NET StatusCodes constants, and security/caching headers.', summary: 'Quickly look up HTTP status codes, StatusCodes.* constants, and response header snippets.', supportsEditorPrefs: false },
  { path: 'semver',         icon: 'upgrade',       group: 'utilities', category: 'Utilities', label: 'SemVer Comparer & Range Tester', keywords: 'semver version compare caret tilde nuget npm prerelease sort', aliases: ['version compare', 'semver range'], accepts: ['text'], produces: ['text'], whenToUse: 'Compare SemVer 2.0 prerelease versions, test ^/~ ranges, and sort version lists.', summary: 'Compare SemVer 2.0 strings, verify ^ / ~ / >= ranges, compute bumps, and sort versions.', supportsEditorPrefs: false },
  { path: 'k8s-compose-validator', icon: 'cloud_done', group: 'utilities', category: 'Utilities', label: 'Docker Compose & K8s Validator', keywords: 'docker compose kubernetes deployment yaml lint latest probes resource limits', aliases: ['k8s lint', 'compose validator'], accepts: ['yaml'], produces: ['json', 'text'], whenToUse: 'Lint Docker Compose and Kubernetes YAML for mutable :latest images, probes, and limits.', summary: 'Validate Compose & Kubernetes YAML manifests offline with best-practice security/probe checks.' },
  { path: 'qr-generator',   icon: 'qr_code_2',     group: 'utilities', category: 'Utilities', label: 'QR Code Generator (SVG)',     keywords: 'qr code svg png wifi url otpauth offline encoder barcode', aliases: ['qr encoder', 'svg qr', 'create qr code', 'make qr code', 'wifi qr'], accepts: ['text', 'url'], produces: ['xml'], whenToUse: 'Encode URLs, Wi-Fi logins, or otpauth:// secrets as crisp offline SVG/PNG QR codes.', summary: 'Generate clean vector SVG & PNG QR codes offline without sending payloads to external services.', supportsEditorPrefs: false },
  { path: 'css-studio',     icon: 'gradient',      group: 'utilities', category: 'Utilities', label: 'CSS Token & Gradient Studio', keywords: 'css linear radial gradient box-shadow px rem tokens dark light variables zip', aliases: ['px to rem', 'css gradient', 'box shadow', 'css tokens'], accepts: ['text', 'code'], produces: ['code', 'json', 'text'], whenToUse: 'Design dark/light CSS variables, gradients, shadows, and px ↔ rem scales, then send tokens into SVG Icon Library or download a ZIP.', summary: 'Build dark/light CSS design tokens, gradients & shadows with live theme cards, SVG handoff, and ZIP export.', supportsEditorPrefs: false, related: ['svg-optimizer', 'color-contrast', 'converter'] },
  { path: 'svg-optimizer',  icon: 'draw',          group: 'utilities', category: 'Utilities', label: 'SVG Editor & Token Studio',   keywords: 'svg editor optimize minify draw shapes path viewbox data uri sprite symbol react tsx angular vue png design tokens dark light zip', aliases: ['svgo', 'svg editor', 'vector editor', 'draw svg', 'minify svg', 'svg sprite', 'svg to react', 'icon library'], accepts: ['xml', 'code', 'json'], produces: ['xml', 'code', 'json', 'text'], whenToUse: 'Draw or simplify SVGs, map colors to dark/light CSS variables, preview across themes, and export React/Angular icon library ZIPs.', summary: 'Interactive SVG editor, AST optimizer & design-token studio with live dark/light icon library previews and ZIP export.', related: ['css-studio', 'color-contrast', 'markup-formatter'] },
  { path: 'xray',           icon: 'biotech',       group: 'utilities', category: 'Utilities', label: 'X-Ray Omni-Paste',            keywords: 'xray omni paste forensic decode log jwt base64 gzip url hex secret redact', aliases: ['omni paste', 'forensic paste', 'auto decode', 'xray'], accepts: ['text', 'json', 'jwt', 'url'], produces: ['json', 'text'], whenToUse: 'Paste any messy log, cURL, JWT, Base64/Gzip, URL, or escaped JSON blob to decode nested layers automatically.', summary: 'Recursively peel escaped logs, JSON, JWTs, Base64/Gzip, URLs, Hex, and mask secrets in one paste.', supportsEditorPrefs: false, related: ['jwt', 'log-unescape', 'encode', 'converter'] },
  { path: 'node-pipeline',  icon: 'device_hub',    group: 'json',      category: 'JSON & Data', label: 'Visual Node Pipeline',      keywords: 'node graph pipeline dag workflow chain branch json sql regex jwt base64 typescript csharp yaml csv', aliases: ['node graph', 'visual pipeline', 'dag', 'pipe tools'], accepts: ['json', 'text', 'csv', 'yaml', 'sql'], produces: ['json', 'sql', 'code', 'csv', 'yaml', 'text'], whenToUse: 'Chain and branch JSON, SQL, Regex, Crypto, and Codegen transforms on a live interactive node canvas.', summary: 'Drag-and-drop node graph chaining 25+ JSON, SQL, Regex, Crypto, and Codegen tools with branching outputs.', supportsEditorPrefs: false, related: ['xray', 'converter', 'json-models', 'sql-insert'] },
  { path: 'war-room',       icon: 'podcasts',      group: 'utilities', category: 'Utilities',   label: 'Zero-Server P2P War Room',  keywords: 'p2p webrtc qr code live sync diff scratchpad chat broadcastchannel crdt', aliases: ['p2p diff', 'war room', 'webrtc sync', 'live share'], accepts: ['json', 'text'], produces: ['text', 'json'], whenToUse: 'Collaborate on live diffs, incident notes, and snippets peer-to-peer via WebRTC or local tabs with zero server.', summary: 'Sync live diffs, scratchpads, and chat peer-to-peer over WebRTC DataChannel, QR codes, or BroadcastChannel.', supportsEditorPrefs: false, related: ['diff', 'xray', 'qr-generator'] },
  { path: 'webmcp',         icon: 'smart_toy',     group: 'utilities', category: 'Utilities',   label: 'WebMCP Agent Bridge',       keywords: 'webmcp mcp modelcontext navigator agent ai tool runner schema manifest deterministic', aliases: ['mcp', 'webmcp', 'model context', 'ai tools'], produces: ['json'], whenToUse: 'Expose Dev Tools utilities to browser AI agents via navigator.modelContext and test MCP schemas live.', summary: 'Expose 20 deterministic JSON, SQL, Security, SVG, Pipeline, and X-Ray tools via navigator.modelContext with live runner & logs.', supportsEditorPrefs: false, related: ['xray', 'node-pipeline', 'sql-playground'] },
  { path: 'time-travel',    icon: 'history',       group: 'utilities', category: 'Utilities',   label: 'Time-Travel History',       keywords: 'time travel history snapshots undo rollback diff timeline restore pin drafts copies', aliases: ['history', 'rollback', 'snapshots', 'timeline'], produces: ['text', 'json'], whenToUse: 'Scrub through auto-captured drafts and copied outputs across tools, diff versions, or roll back in 1 click.', summary: 'Auto-capture browser-local snapshots across tools with timeline scrubbing, diff comparison, and 1-click rollback.', supportsEditorPrefs: false, related: ['diff', 'xray', 'converter'] },
  { path: 'validation-rules', icon: 'rule_folder', group: 'json',      category: 'JSON & Data', label: 'Validation Rule Designer',  keywords: 'validation rules designer visual condition and or nested group effect required disabled hidden table conflict cycle test', aliases: ['rule designer', 'conditional validation', 'form rules', 'business rules'], accepts: ['schema', 'json'], produces: ['json'], whenToUse: 'Visually design nested AND/OR conditional form rules, detect conflicts/cycles, and simulate required/disabled/hidden states live.', summary: 'Visual Condition → Group → Effect → Target canvas with nested AND/OR, table view, cycle/conflict audit & live test.', supportsEditorPrefs: false, related: ['json-schema-designer', 'schema', 'node-pipeline'] },
  { path: 'mock-api',         icon: 'waterfall_chart', group: 'utilities', category: 'Utilities',   label: 'HAR & Mock API Studio',     keywords: 'har openapi swagger curl mock api simulator waterfall latency msw angular interceptor dotnet minimal api express contracts', aliases: ['har viewer', 'mock server', 'openapi mock', 'network trace'], accepts: ['json', 'yaml', 'text'], produces: ['json', 'code'], whenToUse: 'Inspect browser .har network waterfalls, infer TS/C#/Schema contracts, and run simulated mock routes locally.', summary: 'Replay .har traces or OpenAPI/cURL specs with latency waterfalls, live mock API simulator & MSW/Angular/.NET codegen.', supportsEditorPrefs: false, related: ['api-client', 'json-models', 'schema', 'xray'] },
  { path: 'contract-diff',    icon: 'published_with_changes', group: 'json', category: 'JSON & Data', label: 'Contract Diff Auditor',    keywords: 'contract diff breaking change semver openapi json schema sql ddl alter migration changelog adapter dto', aliases: ['breaking changes', 'api diff', 'schema evolution', 'semver bump'], accepts: ['json', 'yaml', 'sql'], produces: ['sql', 'code', 'text'], whenToUse: 'Compare v1 vs v2 OpenAPI, JSON Schema, SQL DDL, or JSON payloads for breaking changes, SemVer bumps, and migration scripts.', summary: 'Audit v1 -> v2 OpenAPI, JSON Schema & SQL DDL contracts for breaking changes, SemVer bump & SQL/TS/C# migrations.', supportsEditorPrefs: false, related: ['diff', 'schema', 'schema-designer', 'json-models', 'mock-api'] },
  { path: 'data-shield',      icon: 'enhanced_encryption', group: 'utilities', category: 'Utilities', label: 'PII Scrubber & Seed Factory', keywords: 'pii gdpr hipaa pci mask pseudonymize anonymize redact sql insert csv json fk seed ef core hasdata', aliases: ['pii scrubber', 'data anonymizer', 'gdpr mask', 'fk seed', 'synthetic data'], accepts: ['json', 'csv', 'sql', 'text'], produces: ['json', 'sql', 'csv', 'code', 'text'], whenToUse: 'Deterministically mask PII in JSON, CSV, SQL INSERT dumps, or logs, or synthesize FK-consistent relational seeds from DDL.', summary: 'Scrub & pseudonymize PII across JSON/SQL/CSV/Logs with compliance scores, plus FK-ordered SQL/EF Core/TS seed synthesis.', supportsEditorPrefs: false, related: ['xray', 'sql-playground', 'mock-api', 'war-room', 'schema-designer'] },
  { path: 'sidecar',          icon: 'picture_in_picture', group: 'utilities', category: 'Utilities', label: 'Embeddable Swiss-Army Sidecar', keywords: 'sidecar embed vscode extension chrome devtools teams tab widget postmessage sdk bookmarklet', aliases: ['vscode extension', 'chrome devtools', 'teams tab', 'embed widget', 'sidecar'], accepts: ['json', 'text'], produces: ['code', 'json', 'text'], whenToUse: 'Embed Dev Tools inside VS Code, Chrome/Edge DevTools, MS Teams, or web portals via ?embed=1 and export ready host scaffolds.', summary: 'Live ?embed=1 host simulator & scaffold generator for VS Code Webview, Chrome DevTools MV3, MS Teams & Portal Widgets.', supportsEditorPrefs: false, related: ['xray', 'converter', 'data-shield', 'webmcp'] },
  { path: 'sql-advisor',      icon: 'speed',               group: 'sql',       category: 'SQL & Databases', label: 'SQL Index Advisor & Proc Linter', keywords: 'sql index advisor sargable stored procedure security dynamic sql injection missing fk index cursor select star', aliases: ['index advisor', 'sargability', 'proc linter', 'sql audit'], accepts: ['sql', 'ddl'], produces: ['sql', 'ddl'], whenToUse: 'Cross-check CREATE TABLE DDL with SQL queries or stored procs to find missing indexes, non-SARGable filters, and SQL injection risks.', summary: 'Audit SQL queries & stored procs against CREATE TABLE DDL for missing composite indexes, SARGability & security risks.', supportsEditorPrefs: false, related: ['sql-playground', 'sql-formatter', 'schema-designer', 'sql-plan'] },
  { path: 'graphql-studio',   icon: 'hub',                 group: 'json',      category: 'JSON & Data',     label: 'GraphQL Studio',                  keywords: 'graphql sdl schema query validation format typescript csharp record zod mock json', aliases: ['graphql', 'gql', 'graphql formatter', 'graphql to ts'], accepts: ['text', 'code'], produces: ['code', 'json', 'text'], whenToUse: 'Validate GraphQL SDL & queries offline, format SDL, and generate TypeScript, C#, Zod, or mock JSON.', summary: 'Parse & validate GraphQL SDL/queries, format 2-space SDL, and export TypeScript, C# records, Zod & mock JSON.', isNew: true, related: ['json-models', 'schema', 'contract-diff', 'mock-api'] },
  { path: 'migration-lint',   icon: 'warning_amber',       group: 'sql',       category: 'SQL & Databases', label: 'Database Migration Risk Checker', keywords: 'sql migration lint risk score zero downtime lock drop column alter table ef core flyway liquibase', aliases: ['migration checker', 'migration lint', 'ddl risk', 'zero downtime sql'], accepts: ['sql', 'ddl'], produces: ['text'], whenToUse: 'Audit SQL migration scripts before production deploy to catch table locks, data loss, and rolling-deploy breaks.', summary: 'Score EF Core/Flyway/raw SQL migrations for lock & data-loss risks with zero-downtime 2-step rewrites.', isNew: true, related: ['sql-advisor', 'contract-diff', 'sql-formatter', 'schema-designer'] },
  { path: 'linq-sql',         icon: 'join_inner',          group: 'dotnet',    category: 'Angular / .NET',  label: 'EF Core / LINQ ↔ SQL Helper',     keywords: 'ef core linq sql csharp asnotracking include assplitquery contains tolist tsql postgres mysql sqlite', aliases: ['linq to sql', 'sql to linq', 'ef core helper', 'linq translator'], accepts: ['code', 'sql'], produces: ['sql', 'code'], whenToUse: 'Translate EF Core LINQ chains to SQL or back and spot AsNoTracking, Cartesian Include, and client-side filter issues.', summary: 'Convert EF Core LINQ ↔ SQL across 4 dialects with performance warnings for tracking, Contains, and Includes.', isNew: true, related: ['sql-formatter', 'sql-advisor', 'csharp-ts', 'dotnet-endpoints'] },
  { path: 'git-studio',       icon: 'fork_right',          group: 'utilities', category: 'Utilities',       label: 'Git Command & .gitignore Builder', keywords: 'git commands undo rebase squash cherry-pick bisect reflog stash clean conventional commits lint gitignore', aliases: ['git helper', 'gitignore generator', 'commit lint', 'conventional commits'], accepts: ['text'], produces: ['text'], whenToUse: 'Build safe parameterized Git recovery/history commands, lint Conventional Commits, and generate stack-based .gitignore files.', summary: 'Generate parameterized Git recipes with safety notes, lint Conventional Commits & build stack .gitignore files.', supportsEditorPrefs: false, isNew: true, related: ['diff', 'semver', 'k8s-compose-validator'] },
];

export const ESSENTIAL_TOOL_PATHS = new Set<string>([
  'converter',
  'diff',
  'clean',
  'yaml',
  'csv-xml',
  'text-format',
  'text-case',
  'regex',
  'text-counter',
  'markdown-preview',
  'encode',
  'password-tool',
  'hash',
  'query-string',
  'timestamp',
  'color-contrast',
  'qr-generator',
  'number-byte-converter',
  'xray',
  'git-studio',
]);

export function isEssentialTool(canonicalPath: string): boolean {
  return ESSENTIAL_TOOL_PATHS.has(canonicalPath);
}

/** Returns true when global editor Line Numbers and Word Wrap toggles apply to the tool route. */
export function toolSupportsEditorPrefs(canonicalPath: string): boolean {
  const entry = TOOL_CATALOG.find(t => t.path === canonicalPath);
  return Boolean(entry && entry.supportsEditorPrefs !== false);
}

/** Resolves Send-To candidate tools from the shared catalog capability registry. */
export function resolveCompatibleTargets(
  format: ToolDataFormat,
  excludePath = ''
): ToolCatalogEntry[] {
  return TOOL_CATALOG.filter(t => t.path !== excludePath && t.accepts?.includes(format));
}

/** Resolves related tools for footer cross-navigation using explicit links, compatible formats, and peer tools. */
export function resolveRelatedTools(canonicalPath: string, limit = 4): ToolCatalogEntry[] {
  const entry = TOOL_CATALOG.find(t => t.path === canonicalPath);
  if (!entry) return [];

  const seen = new Set<string>([canonicalPath]);
  const out: ToolCatalogEntry[] = [];
  const push = (t: ToolCatalogEntry | undefined) => {
    if (!t || seen.has(t.path) || out.length >= limit) return;
    seen.add(t.path);
    out.push(t);
  };

  for (const relPath of entry.related ?? []) {
    push(TOOL_CATALOG.find(t => t.path === relPath));
  }
  for (const fmt of entry.produces ?? []) {
    for (const candidate of TOOL_CATALOG) {
      if (candidate.accepts?.includes(fmt)) push(candidate);
    }
  }
  for (const peer of TOOL_CATALOG) {
    if (peer.group === entry.group) push(peer);
  }
  return out;
}

/** Computes a fuzzy match score (>0 = match) checking exact substring, aliases, words, and character subsequence. */
export function scoreFuzzyToolMatch(tool: ToolCatalogEntry, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;
  const label = tool.label.toLowerCase();
  const path = tool.path.toLowerCase();
  const aliases = (tool.aliases ?? []).map(a => a.toLowerCase());

  if (label === q || path === q || aliases.includes(q)) return 100;
  if (label.startsWith(q) || aliases.some(a => a.startsWith(q))) return 80;
  if (label.includes(q) || path.includes(q)) return 65;
  if (aliases.some(a => a.includes(q))) return 55;
  if (tool.keywords.toLowerCase().includes(q) || tool.category.toLowerCase().includes(q)) return 40;
  if (tool.summary.toLowerCase().includes(q)) return 25;

  // Multi-word AND match or subsequence fuzzy match
  const words = q.split(/\s+/).filter(Boolean);
  const combined = `${label} ${path} ${aliases.join(' ')} ${tool.keywords.toLowerCase()} ${tool.category.toLowerCase()}`;
  if (words.length > 1 && words.every(w => combined.includes(w))) return 35;

  let qi = 0;
  const compactTarget = label.replace(/\s+/g, '');
  const compactQuery = q.replace(/\s+/g, '');
  for (let i = 0; i < compactTarget.length && qi < compactQuery.length; i++) {
    if (compactTarget[i] === compactQuery[qi]) qi++;
  }
  return qi === compactQuery.length && compactQuery.length >= 2 ? 15 : 0;
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

/** Splits a label into highlighted / non-highlighted segments for command-palette fuzzy matches. */
export function getFuzzyHighlightSegments(label: string, rawQuery: string): HighlightSegment[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [{ text: label, match: false }];

  const lower = label.toLowerCase();
  const directIdx = lower.indexOf(q);
  if (directIdx !== -1) {
    const out: HighlightSegment[] = [];
    if (directIdx > 0) out.push({ text: label.slice(0, directIdx), match: false });
    out.push({ text: label.slice(directIdx, directIdx + q.length), match: true });
    if (directIdx + q.length < label.length) {
      out.push({ text: label.slice(directIdx + q.length), match: false });
    }
    return out;
  }

  // Highlight multi-word terms or fuzzy subsequence characters
  const compactQ = q.replace(/\s+/g, '');
  const matchedIndices = new Set<number>();
  let qi = 0;
  for (let i = 0; i < label.length && qi < compactQ.length; i++) {
    if (lower[i] === compactQ[qi]) {
      matchedIndices.add(i);
      qi++;
    }
  }
  if (qi !== compactQ.length) {
    return [{ text: label, match: false }];
  }

  const segs: HighlightSegment[] = [];
  for (let i = 0; i < label.length; i++) {
    const isMatch = matchedIndices.has(i);
    const prev = segs[segs.length - 1];
    if (prev && prev.match === isMatch) {
      prev.text += label[i];
    } else {
      segs.push({ text: label[i], match: isMatch });
    }
  }
  return segs;
}

export interface DetectedInputSuggestion {
  kindLabel: string;
  tools: ToolCatalogEntry[];
}

/** Inspects a pasted payload snippet locally and suggests matching Dev Tools without network calls. */
export function detectPayloadToolSuggestions(rawText: string): DetectedInputSuggestion | null {
  const trimmed = rawText.trim();
  if (trimmed.length < 3) return null;

  const pick = (paths: string[]) =>
    paths.map(p => TOOL_CATALOG.find(t => t.path === p)).filter((t): t is ToolCatalogEntry => Boolean(t));

  // JWT
  if (/^eyJ[A-Za-z0-9_-]{4,}\.eyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]*$/.test(trimmed)) {
    return { kindLabel: 'Looks like a JWT token', tools: pick(['jwt', 'xray', 'encode']) };
  }
  // PEM X.509 Cert or PEM Key
  if (/-----BEGIN CERTIFICATE-----/.test(trimmed)) {
    return { kindLabel: 'Looks like a PEM X.509 certificate', tools: pick(['cert-decoder', 'xray', 'hash']) };
  }
  // cURL
  if (/^curl\s+/i.test(trimmed)) {
    return { kindLabel: 'Looks like a cURL request', tools: pick(['api-client', 'xray', 'query-string']) };
  }
  // Color
  if (/^(#[0-9a-f]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))$/i.test(trimmed)) {
    return { kindLabel: 'Looks like a CSS color', tools: pick(['color-contrast']) };
  }
  // CIDR
  if (/^(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\/(?:[0-9]|[12]\d|3[0-2])$/.test(trimmed)) {
    return { kindLabel: 'Looks like an IPv4 CIDR subnet', tools: pick(['cidr']) };
  }
  // UUID / ULID
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(trimmed) || /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(trimmed)) {
    return { kindLabel: 'Looks like a UUID / ULID', tools: pick(['uuid', 'sql-in']) };
  }
  // Unix timestamp
  if (/^\d{10}(\d{3})?(\d{3})?$/.test(trimmed)) {
    return { kindLabel: 'Looks like a Unix timestamp', tools: pick(['timestamp']) };
  }
  // URL or query string
  if (/^(https?:\/\/[^\s]+\?[^\s]+|\?[^\s=]+=[^\s]*|[^=\s&]+=.+&[^=\s&]+=.*)$/i.test(trimmed)) {
    return { kindLabel: 'Looks like a URL / query string', tools: pick(['query-string', 'xray', 'encode']) };
  }
  // CRON
  if (/^(@(annually|yearly|monthly|weekly|daily|hourly|midnight)|([\d*/,-]+\s+){4,5}[\d*/,-]+)$/i.test(trimmed)) {
    return { kindLabel: 'Looks like a CRON schedule', tools: pick(['cron']) };
  }
  // JSON / JSON Schema
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown> | null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && ('$schema' in parsed || 'properties' in parsed || '$defs' in parsed)) {
        return { kindLabel: 'Looks like a JSON Schema', tools: pick(['json-schema-designer', 'schema']) };
      }
      return { kindLabel: 'Looks like JSON', tools: pick(['converter', 'xray', 'clean', 'json-schema-designer', 'json-models', 'jsonpath']) };
    } catch {
      return { kindLabel: 'Looks like relaxed/broken JSON', tools: pick(['clean', 'xray', 'converter', 'diff']) };
    }
  }
  // SQL DDL
  if (/^\s*(CREATE\s+TABLE|ALTER\s+TABLE)/i.test(trimmed)) {
    return { kindLabel: 'Looks like SQL DDL', tools: pick(['schema-designer', 'migration-lint', 'sql-ddl-model', 'sql-formatter', 'sql-advisor', 'fullstack-slice']) };
  }
  // GraphQL SDL / Query
  if (/(?:^|\n)\s*(?:type|input|interface|enum|scalar)\s+\w+\s*\{/.test(trimmed) || /^\s*(?:query|mutation|subscription)\b[\s\S]*\{/.test(trimmed)) {
    return { kindLabel: 'Looks like GraphQL SDL / Query', tools: pick(['graphql-studio', 'json-models']) };
  }
  // EF Core / LINQ
  if (/\b(?:AsNoTracking|ToListAsync|FirstOrDefaultAsync|AsSplitQuery)\s*\(/.test(trimmed) || /\bdb\.[A-Za-z_]\w*\s*\.(?:Where|Include|Select|OrderBy)/i.test(trimmed)) {
    return { kindLabel: 'Looks like EF Core / LINQ', tools: pick(['linq-sql', 'csharp-ts']) };
  }
  // SQL query
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|WITH|EXEC)\b/i.test(trimmed)) {
    return { kindLabel: 'Looks like a SQL query', tools: pick(['sql-formatter', 'sql-dialect', 'sql-params', 'sql-advisor', 'linq-sql', 'sql-playground']) };
  }
  // SVG
  if (/^\s*<svg\b/i.test(trimmed)) {
    return { kindLabel: 'Looks like an SVG graphic', tools: pick(['svg-optimizer', 'markup-formatter', 'xray']) };
  }
  // XML
  if (/^\s*<[a-zA-Z?][^>]*>/.test(trimmed)) {
    return { kindLabel: 'Looks like XML', tools: pick(['csv-xml', 'maven-gradle', 'markup-formatter', 'xpath-tester']) };
  }
  // CSV
  const lines = trimmed.split(/\r?\n/).filter(Boolean);
  if (lines.length >= 2 && lines[0].includes(',') && lines[1].includes(',')) {
    return { kindLabel: 'Looks like CSV data', tools: pick(['csv-xml']) };
  }
  // YAML
  if (lines.length >= 2 && lines.every(l => /^\s*([A-Za-z0-9_.-]+:\s*.*|#.*|- .*)$/.test(l))) {
    return { kindLabel: 'Looks like YAML config', tools: pick(['yaml', 'config-env']) };
  }
  // Escaped / encoded / mixed forensic logs
  if (/\\n|\\"|eyJ[A-Za-z0-9_-]{4,}\.|-----BEGIN |0x[0-9a-fA-F]{12,}|^[A-Za-z0-9+/=_-]{24,}$/.test(trimmed)) {
    return { kindLabel: 'Looks like an encoded or multi-layer log payload', tools: pick(['xray', 'log-unescape', 'encode']) };
  }
  return null;
}
