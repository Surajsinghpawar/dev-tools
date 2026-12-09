export type ToolGroupId = 'json' | 'text' | 'sql' | 'security' | 'devops' | 'frameworks' | 'utilities';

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
}

export interface ToolCategoryGroup {
  id: ToolGroupId;
  label: string;
  icon: string;
}

export const TOOL_CATEGORY_GROUPS: ToolCategoryGroup[] = [
  { id: 'json',       label: 'JSON & Data',         icon: 'data_object' },
  { id: 'text',       label: 'Text',                icon: 'text_snippet' },
  { id: 'sql',        label: 'SQL & Databases',     icon: 'storage' },
  { id: 'security',   label: 'Security & Encoding', icon: 'security' },
  { id: 'devops',     label: 'API & DevOps',        icon: 'hub' },
  { id: 'frameworks', label: 'Frameworks',          icon: 'view_quilt' },
  { id: 'utilities',  label: 'Utilities',           icon: 'handyman' },
];

export const TOOL_CATALOG: ToolCatalogEntry[] = [
  // JSON & Data (11)
  { path: 'converter',            icon: 'transform',         group: 'json', category: 'JSON & Data', label: 'Key Converter',                 keywords: 'pascal camel snake kebab train title case json', aliases: ['pretty print', 'rename keys', 'format json'], accepts: ['json'], produces: ['json'], whenToUse: 'Normalize API payload casing between backend and frontend models.', summary: 'Convert JSON object keys across PascalCase, camelCase, snake_case, kebab-case, and more.' },
  { path: 'diff',                 icon: 'difference',        group: 'json', category: 'JSON & Data', label: 'Diff Viewer',                   keywords: 'json text compare lcs side by side patch', aliases: ['json diff', 'text compare', 'rfc 6902'], accepts: ['json', 'text'], produces: ['text', 'json'], whenToUse: 'Inspect structural changes, type flips, or line diffs between two payloads.', summary: 'Compare JSON structures or text side-by-side and inline with character diffs and key sorting.' },
  { path: 'schema',               icon: 'rule',              group: 'json', category: 'JSON & Data', label: 'JSON Schema Validator',         keywords: 'json schema validate infer draft 2020 ref', aliases: ['ajv', 'validate payload', 'infer schema'], accepts: ['json', 'schema'], produces: ['schema', 'json'], whenToUse: 'Verify whether a JSON payload satisfies constraints or infer a starter schema.', summary: 'Validate JSON payloads against JSON Schema ($ref, format, combinators) or infer a new schema.' },
  { path: 'json-schema-designer', icon: 'schema',            group: 'json', category: 'JSON & Data', label: 'JSON Schema Designer',          keywords: 'json schema designer visual builder draft 2020 properties required enum pattern format ref graph', aliases: ['visual schema', 'draft 2020', 'draft-07', 'defs'], accepts: ['schema', 'json'], produces: ['schema', 'json', 'ddl'], whenToUse: 'Visually model nested objects, $defs refs, tuples, and export sample JSON or SQL tables.', summary: 'Visually design Draft 2020-12 JSON Schemas with nested object graphs, constraints, and sample payloads.', supportsEditorPrefs: false },
  { path: 'json-models',          icon: 'code_blocks',       group: 'json', category: 'JSON & Data', label: 'JSON → TypeScript / C# / Java', keywords: 'typescript interface csharp record java lombok jpa entity', aliases: ['codegen', 'dto', 'poco', 'pojo'], accepts: ['json'], produces: ['code'], whenToUse: 'Generate strongly typed TypeScript interfaces, C# records, or Java entities from JSON.', summary: 'Generate TypeScript interfaces, C# classes/records, or Java 21 / Lombok / JPA models from JSON.' },
  { path: 'clean',                icon: 'cleaning_services', group: 'json', category: 'JSON & Data', label: 'Clean & Format JSON',           keywords: 'strip null empty sort minify repair fix', aliases: ['pretty print', 'minify', 'beautify', 'fix json'], accepts: ['json'], produces: ['json'], whenToUse: 'Remove nulls/empty containers, repair relaxed JSON, sort keys, or minify payloads.', summary: 'Strip nulls/empty values, sort keys alphabetically, minify, or auto-repair relaxed JSON.' },
  { path: 'flatten',              icon: 'unfold_more',       group: 'json', category: 'JSON & Data', label: 'Flatten ↔ Unflatten JSON',      keywords: 'unflatten dot separator nested object', aliases: ['dot notation', 'nested json'], accepts: ['json'], produces: ['json'], whenToUse: 'Turn deep nested JSON into flat key paths for spreadsheets or configs, and reverse.', summary: 'Flatten nested JSON to dot-delimited key pairs or rebuild deeply nested objects safely.' },
  { path: 'yaml',                 icon: 'swap_vert',         group: 'json', category: 'JSON & Data', label: 'YAML ↔ JSON',                   keywords: 'k8s docker config yaml json', aliases: ['kubernetes', 'compose', 'yml'], accepts: ['yaml', 'json'], produces: ['json', 'yaml'], whenToUse: 'Convert Kubernetes manifests or CI configs between YAML and JSON cleanly.', summary: 'Convert two-way between multi-line YAML configs and formatted JSON with syntax highlighting.' },
  { path: 'csv-xml',              icon: 'swap_horiz',        group: 'json', category: 'JSON & Data', label: 'CSV / XML ↔ JSON',              keywords: 'excel table xml json csv', aliases: ['tsv', 'spreadsheet', 'export csv'], accepts: ['json', 'csv', 'xml'], produces: ['json', 'csv', 'xml'], whenToUse: 'Convert API JSON arrays into RFC 4180 CSV exports or XML documents and back.', summary: 'Convert arrays of JSON objects into RFC 4180 CSV or formatted XML, and parse them back.' },
  { path: 'jsonpath',             icon: 'filter_alt',        group: 'json', category: 'JSON & Data', label: 'JSONPath Query Tester',         keywords: 'jsonpath query filter jq find paths', aliases: ['jq', 'filter json', 'extract fields'], accepts: ['json'], produces: ['json', 'text'], whenToUse: 'Query nested JSON arrays and extract matching values or paths interactively.', summary: 'Evaluate live JSONPath queries, wildcard filters, and slices against any JSON payload.' },
  { path: 'mock-data',            icon: 'dataset',           group: 'json', category: 'JSON & Data', label: 'Mock Data Generator',           keywords: 'fake seed rows sql insert json csv ts seeder', aliases: ['faker', 'test data', 'seed sql'], accepts: ['json'], produces: ['json', 'sql', 'csv', 'code'], whenToUse: 'Generate realistic test datasets in JSON, SQL INSERT, CSV, or TypeScript arrays.', summary: 'Generate realistic multi-row seed fixtures in JSON, SQL INSERT, CSV, or TypeScript.' },

  // SQL & Databases (9)
  { path: 'schema-designer', icon: 'account_tree',        group: 'sql', category: 'SQL & Databases', label: 'Database Schema Designer',     keywords: 'sql database erd diagram schema designer table foreign key relation ddl postgres mysql tsql sqlite mermaid', aliases: ['erd', 'er diagram', 'dbml', 'prisma', 'ef core', 'tables'], accepts: ['ddl', 'schema'], produces: ['ddl', 'schema', 'code'], whenToUse: 'Draw ER diagrams visually, validate FKs & cascade paths, and emit SQL/DBML/Prisma/EF Core.', summary: 'Visually design database tables, PK/FK relationships, interactive ER diagrams, and multi-dialect SQL DDL.', supportsEditorPrefs: false },
  { path: 'sql-formatter',   icon: 'format_align_left',   group: 'sql', category: 'SQL & Databases', label: 'SQL Formatter & Linter',       keywords: 'beautify minify tsql postgres mysql lint', aliases: ['pretty sql', 'sql beautify'], accepts: ['sql', 'ddl'], produces: ['sql'], whenToUse: 'Indent messy queries, standardize SQL keyword casing, or lint query style.', summary: 'Format and lint T-SQL, PostgreSQL, MySQL, and SQLite queries with casing and export modes.' },
  { path: 'sql-in',          icon: 'playlist_add_check',  group: 'sql', category: 'SQL & Databases', label: 'SQL IN Clause Builder',        keywords: 'sql in not in values chunk temp table', aliases: ['id list', 'where in'], accepts: ['text'], produces: ['sql'], whenToUse: 'Convert plain lists of IDs or strings into safe batched SQL IN (...) filters.', summary: 'Turn copied ID lists into SQL IN (...) clauses, VALUES tables, or batched chunks.' },
  { path: 'sql-insert',      icon: 'table_chart',         group: 'sql', category: 'SQL & Databases', label: 'JSON / CSV → SQL / DDL',       keywords: 'create table insert update merge csv tsv json to sql', aliases: ['seed table', 'json to sql', 'csv to sql', 'csv ddl'], accepts: ['json', 'csv'], produces: ['sql', 'ddl'], whenToUse: 'Turn JSON rows or CSV spreadsheets straight into CREATE TABLE DDL or batched SQL INSERT scripts.', summary: 'Generate CREATE TABLE DDL, batched INSERT, UPSERT, and UPDATE statements from JSON or CSV.' },
  { path: 'sql-ddl-model',   icon: 'table_view',          group: 'sql', category: 'SQL & Databases', label: 'DDL → C# / TypeScript / Java', keywords: 'create table entity model jpa record csharp ts', aliases: ['sql entity', 'ef model'], accepts: ['ddl'], produces: ['code'], whenToUse: 'Generate domain entities in C#, TypeScript, or Java from CREATE TABLE scripts.', summary: 'Convert SQL CREATE TABLE DDL into C# classes, TypeScript interfaces, or Java JPA / records.' },
  { path: 'sql-params',      icon: 'tune',                group: 'sql', category: 'SQL & Databases', label: 'SQL Parameter Binder',         keywords: 'bind parameter dapper sqlcommand jdbc', aliases: ['debug query', 'stored proc params'], accepts: ['sql'], produces: ['sql', 'code'], whenToUse: 'Substitute @param / :param placeholders inline to run parameterized queries directly.', summary: 'Inline SQL @param/:param values for debugging or generate SqlCommand/Dapper parameter code.' },
  { path: 'sql-conn',        icon: 'settings_ethernet',   group: 'sql', category: 'SQL & Databases', label: 'Connection String Builder',    keywords: 'ado odbc jdbc uri sqlserver postgres mysql', aliases: ['jdbc url', 'db connection'], accepts: ['text'], produces: ['text'], whenToUse: 'Convert between ADO.NET, JDBC URLs, and Postgres/MySQL URIs offline.', summary: 'Build and convert ADO.NET, JDBC, and URI database connection strings without server trips.' },
  { path: 'sql-dialect',     icon: 'translate',           group: 'sql', category: 'SQL & Databases', label: 'SQL Dialect Converter',        keywords: 'tsql postgres mysql sqlite translate', aliases: ['migrate sql', 'top to limit'], accepts: ['sql', 'ddl'], produces: ['sql', 'ddl'], whenToUse: 'Port queries and DDL data types across SQL Server, PostgreSQL, MySQL, and SQLite.', summary: 'Translate common SQL syntax, TOP/LIMIT pagination, and data types across SQL dialects.' },
  { path: 'sql-sp-dapper',   icon: 'bolt',                group: 'sql', category: 'SQL & Databases', label: 'Stored Procedure → Dapper',    keywords: 'stored procedure dapper repository exec', aliases: ['dapper', 'repository'], accepts: ['sql'], produces: ['code'], whenToUse: 'Scaffold C# Dapper repository boilerplate directly from SQL Server stored procs.', summary: 'Generate strongly typed C# Dapper DynamicParameters and repository methods from stored procs.' },

  // Security & Encoding (4)
  { path: 'jwt',          icon: 'token',         group: 'security', category: 'Security & Encoding', label: 'JWT Decoder & Signer',        keywords: 'token header payload exp rs256 es256 hs256 jwk pem', aliases: ['jwt', 'bearer', 'token claims'], accepts: ['jwt'], produces: ['json'], whenToUse: 'Inspect header/payload claims, expiration timestamps, and verify HS/RS/ES signatures offline.', summary: 'Decode JWTs, verify HS/RS/ES signatures via secret/PEM/JWK, inspect exp claims, or sign tokens.' },
  { path: 'encode',       icon: 'lock_open',     group: 'security', category: 'Security & Encoding', label: 'Encode ↔ Decode',             keywords: 'base64 base64url url html entities', aliases: ['base64', 'url encode', 'html escape'], accepts: ['text'], produces: ['text'], whenToUse: 'Encode or decode Base64, Base64URL, URI components, and HTML entities cleanly.', summary: 'Encode and decode UTF-8 Base64, Base64URL, URL components, and HTML entities.' },
  { path: 'hash',         icon: 'tag',           group: 'security', category: 'Security & Encoding', label: 'Hash & Checksum',             keywords: 'sha256 sha384 sha512 hmac pbkdf2 file verify', aliases: ['checksum', 'sha256', 'hmac'], accepts: ['text'], produces: ['text'], whenToUse: 'Compute cryptographic digests, verify downloaded files locally, or test HMACs.', summary: 'Compute SHA/HMAC digests, drop files for checksums, verify matches, or derive PBKDF2 keys.' },
  { path: 'cert-decoder', icon: 'verified_user', group: 'security', category: 'Security & Encoding', label: 'X.509 Certificate Inspector', keywords: 'ssl tls certificate x509 pem jwk thumbprint', aliases: ['ssl', 'tls', 'pem', 'x509'], accepts: ['pem'], produces: ['json', 'text'], whenToUse: 'Inspect PEM certificate chains, SubjectAltNames, validity dates, and SHA-256 fingerprints.', summary: 'Inspect PEM/DER X.509 certificates, SubjectAltNames, expiry countdown, SHA-256, and JWKs.' },

  // API & DevOps (4)
  { path: 'api-client',   icon: 'api',           group: 'devops', category: 'API & DevOps', label: 'cURL / OpenAPI → Client Code',   keywords: 'curl openapi swagger angular fetch csharp spring restclient httpexchange webclient controller http', aliases: ['curl', 'swagger', 'fetch codegen'], accepts: ['text', 'json', 'yaml'], produces: ['code'], whenToUse: 'Convert copied browser cURL or OpenAPI specs into typed HTTP client code.', summary: 'Turn cURL commands or OpenAPI specs into Angular, Fetch, C#, .http, or Spring Boot client/controller code.' },
  { path: 'config-env',   icon: 'settings',      group: 'devops', category: 'API & DevOps', label: 'Config ↔ .env / YAML',           keywords: 'appsettings spring application yml properties docker k8s azure keyvault env configurationproperties', aliases: ['dotenv', 'appsettings', 'application.yml'], accepts: ['json', 'yaml', 'text'], produces: ['json', 'yaml', 'text'], whenToUse: 'Translate hierarchical JSON/YAML app settings into flat Docker/.env keys and back.', summary: 'Convert appsettings.json, Spring application.yml, .properties, Docker/Azure env vars, and @ConfigurationProperties.' },
  { path: 'query-string', icon: 'manage_search', group: 'devops', category: 'API & DevOps', label: 'URL / Query String ↔ JSON',      keywords: 'url params query string pathname searchParams', aliases: ['searchparams', 'query params', 'url parse'], accepts: ['url', 'json'], produces: ['json', 'url'], whenToUse: 'Break long URLs into editable query parameter tables and curl/fetch snippets.', summary: 'Parse URLs & query strings into editable JSON parameters and rebuild encoded URLs cleanly.' },
  { path: 'log-unescape', icon: 'bug_report',    group: 'devops', category: 'API & DevOps', label: 'Log & Stack Trace Unescaper',    keywords: 'serilog spring logback stack trace unescape fold frames', aliases: ['stacktrace', 'unescape logs'], accepts: ['text'], produces: ['text'], whenToUse: 'Unescape JSON-escaped stack traces and fold noisy framework frames.', summary: 'Unescape JSON/Serilog/Spring logs, fold framework stack frames, or escape literals cleanly.' },

  // Text (4)
  { path: 'text-format', icon: 'format_list_bulleted', group: 'text', category: 'Text', label: 'Text & Line Formatter',  keywords: 'trim sort dedupe prefix suffix join lines words', aliases: ['dedupe lines', 'sort lines', 'wrap lines'], accepts: ['text'], produces: ['text'], whenToUse: 'Clean line lists: deduplicate, sort, trim, number lines, or wrap with quotes/commas.', summary: 'Wrap lines/words with prefixes or suffixes, sort, deduplicate, number, and join text.' },
  { path: 'text-case',   icon: 'text_fields',          group: 'text', category: 'Text', label: 'Text Case Converter',    keywords: 'upper lower camel pascal snake kebab title', aliases: ['uppercase', 'lowercase', 'snake case'], accepts: ['text'], produces: ['text'], whenToUse: 'Quickly convert identifiers or titles between casing conventions.', summary: 'Transform text between UPPER, lower, camelCase, PascalCase, snake_case, and kebab-case.' },
  { path: 'regex',       icon: 'search',               group: 'text', category: 'Text', label: 'Regex Tester',           keywords: 'regexp match replace named capture group java ts csharp', aliases: ['regexp', 'pattern match'], accepts: ['text'], produces: ['text', 'code'], whenToUse: 'Test regular expressions with highlighted capture groups and export code.', summary: 'Test regexes with live named/numbered capture badges and export TypeScript, Java, or C# code.' },
  { path: 'lorem',       icon: 'article',              group: 'text', category: 'Text', label: 'Lorem Ipsum Generator',  keywords: 'placeholder text words sentences paragraphs', aliases: ['dummy text', 'placeholder'], produces: ['text'], whenToUse: 'Generate placeholder copy for mockups, tests, and layouts.', summary: 'Generate configurable placeholder text by characters, words, sentences, or paragraphs.' },

  // Frameworks (4)
  { path: 'csharp-ts',      icon: 'sync_alt',     group: 'frameworks', category: 'Frameworks', label: 'C# Class ↔ TypeScript Interface', keywords: 'record class interface angular dotnet csharp dto typescript', aliases: ['c# class to typescript interface', 'csharp class to interface', 'class to interface', 'poco to ts', 'dotnet dto'], accepts: ['code'], produces: ['code'], whenToUse: 'Convert C# classes, fields, records, and enums directly into TypeScript interfaces and vice versa.', summary: 'Convert C# classes, records, fields, and enums directly into TypeScript interfaces and back cleanly.' },
  { path: 'enum-converter', icon: 'list_alt',     group: 'frameworks', category: 'Frameworks', label: 'Enum ↔ TypeScript Options',      keywords: 'enum dropdown description display angular csharp', aliases: ['select options', 'enum mapping'], accepts: ['code'], produces: ['code', 'json'], whenToUse: 'Turn C# or TypeScript enums into labeled dropdown arrays for UI components.', summary: 'Turn C# or TypeScript enums into typed dropdown option arrays and union types.' },
  { path: 'ng-form',        icon: 'dynamic_form', group: 'frameworks', category: 'Frameworks', label: 'Angular Reactive Form Generator', keywords: 'angular formgroup validators csharp dto html', aliases: ['formgroup', 'angular form'], accepts: ['code', 'json'], produces: ['code'], whenToUse: 'Scaffold strongly-typed Angular Reactive FormGroups + HTML from DTOs or JSON.', summary: 'Scaffold Angular NonNullableFormBuilder FormGroups and HTML templates from C# DTOs or JSON.' },
  { path: 'maven-gradle',   icon: 'build_circle', group: 'frameworks', category: 'Frameworks', label: 'Maven ↔ Gradle Converter',       keywords: 'pom xml build gradle kts spring boot dependencies', aliases: ['pom.xml', 'build.gradle', 'gradle kts'], accepts: ['xml', 'text'], produces: ['text', 'xml'], whenToUse: 'Convert Maven dependencies between pom.xml and Gradle Groovy/Kotlin DSL.', summary: 'Convert Maven pom.xml dependencies/scopes/exclusions into Gradle Groovy or Kotlin DSL and back.' },

  // Utilities (5)
  { path: 'uuid',           icon: 'key',      group: 'utilities', category: 'Utilities', label: 'UUID & Token Generator',     keywords: 'guid uuidv4 uuidv7 uuidv5 ulid hex random secret', aliases: ['guid', 'ulid', 'random secret'], accepts: ['text'], produces: ['text'], whenToUse: 'Generate batches of UUID v4/v7/v5, ULIDs, API secrets, or inspect embedded timestamps.', summary: 'Generate UUID v4, time-sortable v7, namespace v5, ULIDs, and crypto random secrets.', supportsEditorPrefs: false },
  { path: 'timestamp',      icon: 'schedule', group: 'utilities', category: 'Utilities', label: 'Timestamp Converter',        keywords: 'unix epoch date iso utc ms ns timezone', aliases: ['epoch', 'unix time', 'iso date'], accepts: ['text'], produces: ['text'], whenToUse: 'Convert seconds/ms/ns Unix epochs to local & UTC ISO dates.', summary: 'Convert Unix seconds/ms/µs/ns timestamps, ISO-8601 dates, and live epoch clocks.', supportsEditorPrefs: false },
  { path: 'cron',           icon: 'timer',    group: 'utilities', category: 'Utilities', label: 'CRON Schedule Parser',       keywords: 'cron schedule linux spring scheduled hangfire ncrontab', aliases: ['crontab', 'schedule'], accepts: ['cron'], produces: ['text'], whenToUse: 'Translate CRON expressions into plain English and preview upcoming trigger times.', summary: 'Explain 5-field & 6-field CRON expressions or Spring macros, preview UTC/local runs, and export snippets.' },
  { path: 'cidr',           icon: 'lan',      group: 'utilities', category: 'Utilities', label: 'CIDR / IP Subnet Calculator', keywords: 'ipv4 subnet netmask azure docker range cidr', aliases: ['ip range', 'netmask', 'subnet'], accepts: ['text'], produces: ['text'], whenToUse: 'Calculate IPv4 network ranges, broadcast addresses, and subnet splits.', summary: 'Compute IPv4 network bounds, usable hosts, binary masks, and /n+1 subnet splits.', supportsEditorPrefs: false },
  { path: 'color-contrast', icon: 'palette',  group: 'utilities', category: 'Utilities', label: 'Color & Contrast Checker',   keywords: 'hex rgb hsl wcag accessibility aa aaa', aliases: ['wcag', 'hex rgb', 'contrast ratio'], accepts: ['color'], produces: ['color'], whenToUse: 'Check WCAG AA/AAA text legibility and convert CSS color formats.', summary: 'Convert HEX/RGB/HSL with alpha compositing and check WCAG 2.1 AA/AAA text contrast.', supportsEditorPrefs: false },
];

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
    return { kindLabel: 'Looks like a JWT token', tools: pick(['jwt', 'encode']) };
  }
  // PEM X.509 Cert or PEM Key
  if (/-----BEGIN CERTIFICATE-----/.test(trimmed)) {
    return { kindLabel: 'Looks like a PEM X.509 certificate', tools: pick(['cert-decoder', 'hash']) };
  }
  // cURL
  if (/^curl\s+/i.test(trimmed)) {
    return { kindLabel: 'Looks like a cURL request', tools: pick(['api-client', 'query-string']) };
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
    return { kindLabel: 'Looks like a URL / query string', tools: pick(['query-string', 'encode']) };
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
      return { kindLabel: 'Looks like JSON', tools: pick(['converter', 'clean', 'json-schema-designer', 'json-models', 'jsonpath']) };
    } catch {
      return { kindLabel: 'Looks like relaxed/broken JSON', tools: pick(['clean', 'converter', 'diff']) };
    }
  }
  // SQL DDL
  if (/^\s*(CREATE\s+TABLE|ALTER\s+TABLE)/i.test(trimmed)) {
    return { kindLabel: 'Looks like SQL DDL', tools: pick(['schema-designer', 'sql-ddl-model', 'sql-formatter']) };
  }
  // SQL query
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|WITH|EXEC)\b/i.test(trimmed)) {
    return { kindLabel: 'Looks like a SQL query', tools: pick(['sql-formatter', 'sql-dialect', 'sql-params']) };
  }
  // XML
  if (/^\s*<[a-zA-Z?][^>]*>/.test(trimmed)) {
    return { kindLabel: 'Looks like XML', tools: pick(['csv-xml', 'maven-gradle']) };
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
  return null;
}
