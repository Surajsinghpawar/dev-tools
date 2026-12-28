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

export interface ToolNavEntry {
  path: string;
  icon: string;
  label: string;
  group: ToolGroupId;
  category: string;
  /** Whether top-bar Lines & Wrap toggles apply to this tool (defaults to true). */
  supportsEditorPrefs?: boolean;
  /** Curated everyday utility suitable for general non-power users. */
  isEssential?: boolean;
  isNew?: boolean;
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

export const TOOL_NAV_ITEMS: ToolNavEntry[] = [
  { path: 'converter', icon: 'transform', group: 'json', category: 'JSON & Data', label: 'Key Converter' },
  { path: 'diff', icon: 'difference', group: 'json', category: 'JSON & Data', label: 'Diff Viewer' },
  { path: 'schema', icon: 'rule', group: 'json', category: 'JSON & Data', label: 'JSON Schema Validator' },
  { path: 'json-schema-designer', icon: 'schema', group: 'json', category: 'JSON & Data', label: 'JSON Schema Designer', supportsEditorPrefs: false },
  { path: 'json-models', icon: 'code_blocks', group: 'json', category: 'JSON & Data', label: 'JSON → TypeScript / C# / Java' },
  { path: 'clean', icon: 'cleaning_services', group: 'json', category: 'JSON & Data', label: 'Clean & Format JSON' },
  { path: 'flatten', icon: 'unfold_more', group: 'json', category: 'JSON & Data', label: 'Flatten ↔ Unflatten JSON' },
  { path: 'yaml', icon: 'swap_vert', group: 'json', category: 'JSON & Data', label: 'YAML ↔ JSON' },
  { path: 'csv-xml', icon: 'swap_horiz', group: 'json', category: 'JSON & Data', label: 'CSV / XML ↔ JSON' },
  { path: 'jsonpath', icon: 'filter_alt', group: 'json', category: 'JSON & Data', label: 'JSONPath Query Tester' },
  { path: 'mock-data', icon: 'dataset', group: 'json', category: 'JSON & Data', label: 'Mock Data Generator' },
  { path: 'markup-formatter', icon: 'html', group: 'json', category: 'JSON & Data', label: 'XML / HTML / CSS Formatter' },
  { path: 'xpath-tester', icon: 'troubleshoot', group: 'json', category: 'JSON & Data', label: 'XPath Query Tester' },
  { path: 'schema-designer', icon: 'account_tree', group: 'sql', category: 'SQL & Databases', label: 'Database Schema Designer', supportsEditorPrefs: false },
  { path: 'sql-formatter', icon: 'format_align_left', group: 'sql', category: 'SQL & Databases', label: 'SQL Formatter & Linter' },
  { path: 'sql-in', icon: 'playlist_add_check', group: 'sql', category: 'SQL & Databases', label: 'SQL IN Clause Builder' },
  { path: 'sql-insert', icon: 'table_chart', group: 'sql', category: 'SQL & Databases', label: 'JSON / CSV → SQL & DDL' },
  { path: 'sql-ddl-model', icon: 'table_view', group: 'sql', category: 'SQL & Databases', label: 'DDL → C# / TypeScript / Java' },
  { path: 'sql-params', icon: 'tune', group: 'sql', category: 'SQL & Databases', label: 'SQL Parameter Binder' },
  { path: 'sql-conn', icon: 'settings_ethernet', group: 'sql', category: 'SQL & Databases', label: 'Connection String Builder' },
  { path: 'sql-dialect', icon: 'translate', group: 'sql', category: 'SQL & Databases', label: 'SQL Dialect Converter' },
  { path: 'sql-sp-dapper', icon: 'bolt', group: 'sql', category: 'SQL & Databases', label: 'Stored Procedure → C# Dapper' },
  { path: 'sql-type-mapper', icon: 'compare_arrows', group: 'sql', category: 'SQL & Databases', label: 'SQL Data Type Mapper', supportsEditorPrefs: false },
  { path: 'sql-cheatsheet', icon: 'menu_book', group: 'sql', category: 'SQL & Databases', label: 'SQL Dialect Cheat Sheet', supportsEditorPrefs: false },
  { path: 'sql-plan', icon: 'insights', group: 'sql', category: 'SQL & Databases', label: 'Execution Plan Viewer (.sqlplan)' },
  { path: 'sql-sp-crud', icon: 'terminal', group: 'sql', category: 'SQL & Databases', label: 'Stored Proc CRUD Generator' },
  { path: 'sql-playground', icon: 'query_stats', group: 'sql', category: 'SQL & Databases', label: 'In-Browser SQL Playground', supportsEditorPrefs: false },
  { path: 'jwt', icon: 'token', group: 'security', category: 'Security & Encoding', label: 'JWT Decoder & Signer' },
  { path: 'encode', icon: 'lock_open', group: 'security', category: 'Security & Encoding', label: 'Encode ↔ Decode' },
  { path: 'hash', icon: 'tag', group: 'security', category: 'Security & Encoding', label: 'Hash & Checksum' },
  { path: 'cert-decoder', icon: 'verified_user', group: 'security', category: 'Security & Encoding', label: 'X.509 Certificate Inspector' },
  { path: 'totp', icon: 'pin', group: 'security', category: 'Security & Encoding', label: 'TOTP Authenticator / 2FA', supportsEditorPrefs: false },
  { path: 'password-tool', icon: 'password', group: 'security', category: 'Security & Encoding', label: 'Password & Entropy Tool', supportsEditorPrefs: false },
  { path: 'chmod', icon: 'admin_panel_settings', group: 'security', category: 'Security & Encoding', label: 'Unix chmod Calculator', supportsEditorPrefs: false },
  { path: 'text-format', icon: 'format_list_bulleted', group: 'text', category: 'Text', label: 'Text & Line Formatter' },
  { path: 'text-case', icon: 'text_fields', group: 'text', category: 'Text', label: 'Text Case Converter' },
  { path: 'regex', icon: 'search', group: 'text', category: 'Text', label: 'Regex Tester' },
  { path: 'lorem', icon: 'article', group: 'text', category: 'Text', label: 'Lorem Ipsum Generator' },
  { path: 'text-counter', icon: 'analytics', group: 'text', category: 'Text', label: 'Word, Char & Byte Counter' },
  { path: 'markdown-preview', icon: 'preview', group: 'text', category: 'Text', label: 'Markdown Preview & HTML' },
  { path: 'csharp-ts', icon: 'sync_alt', group: 'dotnet', category: 'Angular / .NET', label: 'C# Class ↔ TypeScript Interface' },
  { path: 'enum-converter', icon: 'list_alt', group: 'dotnet', category: 'Angular / .NET', label: 'Enum ↔ TypeScript Options' },
  { path: 'ng-form', icon: 'dynamic_form', group: 'dotnet', category: 'Angular / .NET', label: 'Angular Reactive Form Generator' },
  { path: 'api-client', icon: 'api', group: 'dotnet', category: 'Angular / .NET', label: 'cURL / OpenAPI → Client Code' },
  { path: 'config-env', icon: 'settings', group: 'dotnet', category: 'Angular / .NET', label: 'Config ↔ .env / YAML' },
  { path: 'log-unescape', icon: 'bug_report', group: 'dotnet', category: 'Angular / .NET', label: 'Log & Stack Trace Unescaper' },
  { path: 'maven-gradle', icon: 'build_circle', group: 'dotnet', category: 'Angular / .NET', label: 'Maven ↔ Gradle Converter' },
  { path: 'dto-validator', icon: 'fact_check', group: 'dotnet', category: 'Angular / .NET', label: 'DTO → FluentValidation / DataAnnotations' },
  { path: 'dotnet-endpoints', icon: 'route', group: 'dotnet', category: 'Angular / .NET', label: '.NET Minimal API / Controller Scaffolder' },
  { path: 'date-format-tester', icon: 'event_note', group: 'dotnet', category: 'Angular / .NET', label: '.NET ↔ Angular Date Format Tester', supportsEditorPrefs: false },
  { path: 'ng-service-gen', icon: 'webhook', group: 'dotnet', category: 'Angular / .NET', label: 'C# Controller → Angular HttpClient' },
  { path: 'fullstack-slice', icon: 'folder_zip', group: 'dotnet', category: 'Angular / .NET', label: 'Full-Stack Slice Generator (.zip)', supportsEditorPrefs: false },
  { path: 'query-string', icon: 'manage_search', group: 'utilities', category: 'Utilities', label: 'URL / Query String ↔ JSON' },
  { path: 'uuid', icon: 'key', group: 'utilities', category: 'Utilities', label: 'UUID & Token Generator', supportsEditorPrefs: false },
  { path: 'timestamp', icon: 'schedule', group: 'utilities', category: 'Utilities', label: 'Timestamp Converter', supportsEditorPrefs: false },
  { path: 'cron', icon: 'timer', group: 'utilities', category: 'Utilities', label: 'CRON Schedule Parser' },
  { path: 'cidr', icon: 'lan', group: 'utilities', category: 'Utilities', label: 'CIDR / IP Subnet Calculator', supportsEditorPrefs: false },
  { path: 'color-contrast', icon: 'palette', group: 'utilities', category: 'Utilities', label: 'Color & Contrast Checker', supportsEditorPrefs: false },
  { path: 'number-byte-converter', icon: 'calculate', group: 'utilities', category: 'Utilities', label: 'Number Base & Byte Size Converter', supportsEditorPrefs: false },
  { path: 'http-reference', icon: 'http', group: 'utilities', category: 'Utilities', label: 'HTTP Status & Header Reference', supportsEditorPrefs: false },
  { path: 'semver', icon: 'upgrade', group: 'utilities', category: 'Utilities', label: 'SemVer Comparer & Range Tester', supportsEditorPrefs: false },
  { path: 'k8s-compose-validator', icon: 'cloud_done', group: 'utilities', category: 'Utilities', label: 'Docker Compose & K8s Validator' },
  { path: 'qr-generator', icon: 'qr_code_2', group: 'utilities', category: 'Utilities', label: 'QR Code Generator (SVG)', supportsEditorPrefs: false },
  { path: 'css-studio', icon: 'gradient', group: 'utilities', category: 'Utilities', label: 'CSS Token & Gradient Studio', supportsEditorPrefs: false },
  { path: 'svg-optimizer', icon: 'draw', group: 'utilities', category: 'Utilities', label: 'SVG Editor & Token Studio' },
  { path: 'xray', icon: 'biotech', group: 'utilities', category: 'Utilities', label: 'X-Ray Omni-Paste', supportsEditorPrefs: false },
  { path: 'node-pipeline', icon: 'device_hub', group: 'json', category: 'JSON & Data', label: 'Visual Node Pipeline', supportsEditorPrefs: false },
  { path: 'war-room', icon: 'podcasts', group: 'utilities', category: 'Utilities', label: 'Zero-Server P2P War Room', supportsEditorPrefs: false },
  { path: 'webmcp', icon: 'smart_toy', group: 'utilities', category: 'Utilities', label: 'WebMCP Agent Bridge', supportsEditorPrefs: false },
  { path: 'time-travel', icon: 'history', group: 'utilities', category: 'Utilities', label: 'Time-Travel History', supportsEditorPrefs: false },
  { path: 'validation-rules', icon: 'rule_folder', group: 'json', category: 'JSON & Data', label: 'Validation Rule Designer', supportsEditorPrefs: false },
  { path: 'mock-api', icon: 'waterfall_chart', group: 'utilities', category: 'Utilities', label: 'HAR & Mock API Studio', supportsEditorPrefs: false },
  { path: 'contract-diff', icon: 'published_with_changes', group: 'json', category: 'JSON & Data', label: 'Contract Diff Auditor', supportsEditorPrefs: false },
  { path: 'data-shield', icon: 'enhanced_encryption', group: 'utilities', category: 'Utilities', label: 'PII Scrubber & Seed Factory', supportsEditorPrefs: false },
  { path: 'sidecar', icon: 'picture_in_picture', group: 'utilities', category: 'Utilities', label: 'Embeddable Swiss-Army Sidecar', supportsEditorPrefs: false },
  { path: 'sql-advisor', icon: 'speed', group: 'sql', category: 'SQL & Databases', label: 'SQL Index Advisor & Proc Linter', supportsEditorPrefs: false },
  { path: 'graphql-studio', icon: 'hub', group: 'json', category: 'JSON & Data', label: 'GraphQL Studio', isNew: true },
  { path: 'migration-lint', icon: 'warning_amber', group: 'sql', category: 'SQL & Databases', label: 'Database Migration Risk Checker', isNew: true },
  { path: 'linq-sql', icon: 'join_inner', group: 'dotnet', category: 'Angular / .NET', label: 'EF Core / LINQ ↔ SQL Helper', isNew: true },
  { path: 'git-studio', icon: 'fork_right', group: 'utilities', category: 'Utilities', label: 'Git Command & .gitignore Builder', supportsEditorPrefs: false, isNew: true },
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
  const entry = TOOL_NAV_ITEMS.find(t => t.path === canonicalPath);
  return Boolean(entry && entry.supportsEditorPrefs !== false);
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
