import type { StackId } from './stack-preferences';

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
  /** Tech stacks that include this tool when stack filtering is active. */
  stacks?: StackId[];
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
  { path: 'converter', icon: 'transform', group: 'json', category: 'JSON & Data', label: 'Key Converter', stacks: ['core'] },
  { path: 'diff', icon: 'difference', group: 'json', category: 'JSON & Data', label: 'Diff Viewer', stacks: ['core'] },
  { path: 'schema', icon: 'rule', group: 'json', category: 'JSON & Data', label: 'JSON Schema Validator', stacks: ['core', 'devops'] },
  { path: 'json-schema-designer', icon: 'schema', group: 'json', category: 'JSON & Data', label: 'JSON Schema Designer', supportsEditorPrefs: false, stacks: ['core', 'angular', 'dotnet', 'java'] },
  { path: 'json-models', icon: 'code_blocks', group: 'json', category: 'JSON & Data', label: 'JSON → TypeScript / C# / Java', stacks: ['core', 'angular', 'dotnet', 'java'] },
  { path: 'clean', icon: 'cleaning_services', group: 'json', category: 'JSON & Data', label: 'Clean & Format JSON', stacks: ['core'] },
  { path: 'flatten', icon: 'unfold_more', group: 'json', category: 'JSON & Data', label: 'Flatten ↔ Unflatten JSON', stacks: ['core'] },
  { path: 'yaml', icon: 'swap_vert', group: 'json', category: 'JSON & Data', label: 'YAML ↔ JSON', stacks: ['core', 'devops'] },
  { path: 'csv-xml', icon: 'swap_horiz', group: 'json', category: 'JSON & Data', label: 'CSV / XML ↔ JSON', stacks: ['core'] },
  { path: 'jsonpath', icon: 'filter_alt', group: 'json', category: 'JSON & Data', label: 'JSONPath Query Tester', stacks: ['core'] },
  { path: 'mock-data', icon: 'dataset', group: 'json', category: 'JSON & Data', label: 'Mock Data Generator', stacks: ['core', 'sql', 'dotnet', 'angular'] },
  { path: 'markup-formatter', icon: 'html', group: 'json', category: 'JSON & Data', label: 'XML / HTML / CSS Formatter', stacks: ['core', 'angular', 'design'] },
  { path: 'xpath-tester', icon: 'troubleshoot', group: 'json', category: 'JSON & Data', label: 'XPath Query Tester', stacks: ['core', 'java'] },
  { path: 'schema-designer', icon: 'account_tree', group: 'sql', category: 'SQL & Databases', label: 'Database Schema Designer', supportsEditorPrefs: false, stacks: ['sql', 'dotnet', 'java'] },
  { path: 'sql-formatter', icon: 'format_align_left', group: 'sql', category: 'SQL & Databases', label: 'SQL Formatter & Linter', stacks: ['sql'] },
  { path: 'sql-in', icon: 'playlist_add_check', group: 'sql', category: 'SQL & Databases', label: 'SQL IN Clause Builder', stacks: ['sql'] },
  { path: 'sql-insert', icon: 'table_chart', group: 'sql', category: 'SQL & Databases', label: 'JSON / CSV → SQL & DDL', stacks: ['sql'] },
  { path: 'sql-ddl-model', icon: 'table_view', group: 'sql', category: 'SQL & Databases', label: 'DDL → C# / TypeScript / Java', stacks: ['sql', 'dotnet', 'angular', 'java'] },
  { path: 'sql-params', icon: 'tune', group: 'sql', category: 'SQL & Databases', label: 'SQL Parameter Binder', stacks: ['sql', 'dotnet', 'java'] },
  { path: 'sql-conn', icon: 'settings_ethernet', group: 'sql', category: 'SQL & Databases', label: 'Connection String Builder', stacks: ['sql', 'dotnet', 'java', 'devops'] },
  { path: 'sql-dialect', icon: 'translate', group: 'sql', category: 'SQL & Databases', label: 'SQL Dialect Converter', stacks: ['sql'] },
  { path: 'sql-sp-dapper', icon: 'bolt', group: 'sql', category: 'SQL & Databases', label: 'Stored Procedure → C# Dapper', stacks: ['sql', 'dotnet'] },
  { path: 'sql-type-mapper', icon: 'compare_arrows', group: 'sql', category: 'SQL & Databases', label: 'SQL Data Type Mapper', supportsEditorPrefs: false, stacks: ['sql', 'dotnet', 'angular'] },
  { path: 'sql-cheatsheet', icon: 'menu_book', group: 'sql', category: 'SQL & Databases', label: 'SQL Dialect Cheat Sheet', supportsEditorPrefs: false, stacks: ['sql'] },
  { path: 'sql-plan', icon: 'insights', group: 'sql', category: 'SQL & Databases', label: 'Execution Plan Viewer (.sqlplan)', stacks: ['sql'] },
  { path: 'sql-sp-crud', icon: 'terminal', group: 'sql', category: 'SQL & Databases', label: 'Stored Proc CRUD Generator', stacks: ['sql'] },
  { path: 'sql-playground', icon: 'query_stats', group: 'sql', category: 'SQL & Databases', label: 'In-Browser SQL Playground', supportsEditorPrefs: false, stacks: ['sql'] },
  { path: 'jwt', icon: 'token', group: 'security', category: 'Security & Encoding', label: 'JWT Decoder & Signer', stacks: ['core', 'devops'] },
  { path: 'encode', icon: 'lock_open', group: 'security', category: 'Security & Encoding', label: 'Encode ↔ Decode', stacks: ['core'] },
  { path: 'hash', icon: 'tag', group: 'security', category: 'Security & Encoding', label: 'Hash & Checksum', stacks: ['core'] },
  { path: 'cert-decoder', icon: 'verified_user', group: 'security', category: 'Security & Encoding', label: 'X.509 Certificate Inspector', stacks: ['devops'] },
  { path: 'totp', icon: 'pin', group: 'security', category: 'Security & Encoding', label: 'TOTP Authenticator / 2FA', supportsEditorPrefs: false, stacks: ['core'] },
  { path: 'password-tool', icon: 'password', group: 'security', category: 'Security & Encoding', label: 'Password & Entropy Tool', supportsEditorPrefs: false, stacks: ['core'] },
  { path: 'chmod', icon: 'admin_panel_settings', group: 'security', category: 'Security & Encoding', label: 'Unix chmod Calculator', supportsEditorPrefs: false, stacks: ['devops'] },
  { path: 'text-format', icon: 'format_list_bulleted', group: 'text', category: 'Text', label: 'Text & Line Formatter', stacks: ['core'] },
  { path: 'text-case', icon: 'text_fields', group: 'text', category: 'Text', label: 'Text Case Converter', stacks: ['core'] },
  { path: 'regex', icon: 'search', group: 'text', category: 'Text', label: 'Regex Tester', stacks: ['core'] },
  { path: 'lorem', icon: 'article', group: 'text', category: 'Text', label: 'Lorem Ipsum Generator', stacks: ['core', 'design'] },
  { path: 'text-counter', icon: 'analytics', group: 'text', category: 'Text', label: 'Word, Char & Byte Counter', stacks: ['core'] },
  { path: 'markdown-preview', icon: 'preview', group: 'text', category: 'Text', label: 'Markdown Preview & HTML', stacks: ['core'] },
  { path: 'csharp-ts', icon: 'sync_alt', group: 'dotnet', category: 'Angular / .NET', label: 'C# Class ↔ TypeScript Interface', stacks: ['dotnet', 'angular'] },
  { path: 'enum-converter', icon: 'list_alt', group: 'dotnet', category: 'Angular / .NET', label: 'Enum ↔ TypeScript Options', stacks: ['dotnet', 'angular'] },
  { path: 'ng-form', icon: 'dynamic_form', group: 'dotnet', category: 'Angular / .NET', label: 'Angular Reactive Form Generator', stacks: ['angular', 'dotnet'] },
  { path: 'api-client', icon: 'api', group: 'dotnet', category: 'Angular / .NET', label: 'cURL / OpenAPI → Client Code', stacks: ['devops', 'angular', 'dotnet', 'java'] },
  { path: 'config-env', icon: 'settings', group: 'dotnet', category: 'Angular / .NET', label: 'Config ↔ .env / YAML', stacks: ['devops', 'dotnet', 'java'] },
  { path: 'log-unescape', icon: 'bug_report', group: 'dotnet', category: 'Angular / .NET', label: 'Log & Stack Trace Unescaper', stacks: ['core', 'dotnet', 'java', 'devops'] },
  { path: 'maven-gradle', icon: 'build_circle', group: 'dotnet', category: 'Angular / .NET', label: 'Maven ↔ Gradle Converter', stacks: ['java'] },
  { path: 'dto-validator', icon: 'fact_check', group: 'dotnet', category: 'Angular / .NET', label: 'DTO → FluentValidation / DataAnnotations', stacks: ['dotnet'] },
  { path: 'dotnet-endpoints', icon: 'route', group: 'dotnet', category: 'Angular / .NET', label: '.NET Minimal API / Controller Scaffolder', stacks: ['dotnet'] },
  { path: 'date-format-tester', icon: 'event_note', group: 'dotnet', category: 'Angular / .NET', label: '.NET ↔ Angular Date Format Tester', supportsEditorPrefs: false, stacks: ['angular', 'dotnet'] },
  { path: 'ng-service-gen', icon: 'webhook', group: 'dotnet', category: 'Angular / .NET', label: 'C# Controller → Angular HttpClient', stacks: ['angular', 'dotnet'] },
  { path: 'fullstack-slice', icon: 'folder_zip', group: 'dotnet', category: 'Angular / .NET', label: 'Full-Stack Slice Generator (.zip)', supportsEditorPrefs: false, stacks: ['angular', 'dotnet', 'sql'] },
  { path: 'query-string', icon: 'manage_search', group: 'utilities', category: 'Utilities', label: 'URL / Query String ↔ JSON', stacks: ['core', 'devops'] },
  { path: 'uuid', icon: 'key', group: 'utilities', category: 'Utilities', label: 'UUID & Token Generator', supportsEditorPrefs: false, stacks: ['core'] },
  { path: 'timestamp', icon: 'schedule', group: 'utilities', category: 'Utilities', label: 'Timestamp Converter', supportsEditorPrefs: false, stacks: ['core'] },
  { path: 'cron', icon: 'timer', group: 'utilities', category: 'Utilities', label: 'CRON Schedule Parser', stacks: ['devops'] },
  { path: 'cidr', icon: 'lan', group: 'utilities', category: 'Utilities', label: 'CIDR / IP Subnet Calculator', supportsEditorPrefs: false, stacks: ['devops'] },
  { path: 'color-contrast', icon: 'palette', group: 'utilities', category: 'Utilities', label: 'Color & Contrast Checker', supportsEditorPrefs: false, stacks: ['core', 'design', 'angular'] },
  { path: 'number-byte-converter', icon: 'calculate', group: 'utilities', category: 'Utilities', label: 'Number Base & Byte Size Converter', supportsEditorPrefs: false, stacks: ['core'] },
  { path: 'http-reference', icon: 'http', group: 'utilities', category: 'Utilities', label: 'HTTP Status & Header Reference', supportsEditorPrefs: false, stacks: ['core', 'devops'] },
  { path: 'semver', icon: 'upgrade', group: 'utilities', category: 'Utilities', label: 'SemVer Comparer & Range Tester', supportsEditorPrefs: false, stacks: ['devops'] },
  { path: 'k8s-compose-validator', icon: 'cloud_done', group: 'utilities', category: 'Utilities', label: 'Docker Compose & K8s Validator', stacks: ['devops'] },
  { path: 'qr-generator', icon: 'qr_code_2', group: 'utilities', category: 'Utilities', label: 'QR Code Generator (SVG)', supportsEditorPrefs: false, stacks: ['core', 'design'] },
  { path: 'css-studio', icon: 'gradient', group: 'utilities', category: 'Utilities', label: 'CSS Token & Gradient Studio', supportsEditorPrefs: false, stacks: ['design', 'angular'] },
  { path: 'svg-optimizer', icon: 'draw', group: 'utilities', category: 'Utilities', label: 'SVG Editor & Token Studio', stacks: ['design', 'angular'] },
  { path: 'xray', icon: 'biotech', group: 'utilities', category: 'Utilities', label: 'X-Ray Omni-Paste', supportsEditorPrefs: false, stacks: ['core', 'devops'] },
  { path: 'node-pipeline', icon: 'device_hub', group: 'json', category: 'JSON & Data', label: 'Visual Node Pipeline', supportsEditorPrefs: false, stacks: ['advanced'] },
  { path: 'war-room', icon: 'podcasts', group: 'utilities', category: 'Utilities', label: 'Zero-Server P2P War Room', supportsEditorPrefs: false, stacks: ['advanced'] },
  { path: 'webmcp', icon: 'smart_toy', group: 'utilities', category: 'Utilities', label: 'WebMCP Agent Bridge', supportsEditorPrefs: false, stacks: ['advanced'] },
  { path: 'time-travel', icon: 'history', group: 'utilities', category: 'Utilities', label: 'Time-Travel History', supportsEditorPrefs: false, stacks: ['core', 'advanced'] },
  { path: 'validation-rules', icon: 'rule_folder', group: 'json', category: 'JSON & Data', label: 'Validation Rule Designer', supportsEditorPrefs: false, stacks: ['angular', 'dotnet', 'sql', 'advanced'] },
  { path: 'mock-api', icon: 'waterfall_chart', group: 'utilities', category: 'Utilities', label: 'HAR & Mock API Studio', supportsEditorPrefs: false, stacks: ['devops', 'angular', 'dotnet'] },
  { path: 'contract-diff', icon: 'published_with_changes', group: 'json', category: 'JSON & Data', label: 'Contract Diff Auditor', supportsEditorPrefs: false, stacks: ['devops', 'dotnet', 'java', 'sql'] },
  { path: 'data-shield', icon: 'enhanced_encryption', group: 'utilities', category: 'Utilities', label: 'PII Scrubber & Seed Factory', supportsEditorPrefs: false, stacks: ['advanced', 'sql'] },
  { path: 'sidecar', icon: 'picture_in_picture', group: 'utilities', category: 'Utilities', label: 'Embeddable Swiss-Army Sidecar', supportsEditorPrefs: false, stacks: ['advanced'] },
  { path: 'sql-advisor', icon: 'speed', group: 'sql', category: 'SQL & Databases', label: 'SQL Index Advisor & Proc Linter', supportsEditorPrefs: false, stacks: ['sql'] },
  { path: 'graphql-studio', icon: 'hub', group: 'json', category: 'JSON & Data', label: 'GraphQL Studio', isNew: true, stacks: ['devops', 'angular', 'dotnet'] },
  { path: 'migration-lint', icon: 'warning_amber', group: 'sql', category: 'SQL & Databases', label: 'Database Migration Risk Checker', isNew: true, stacks: ['sql', 'dotnet', 'java', 'devops'] },
  { path: 'linq-sql', icon: 'join_inner', group: 'dotnet', category: 'Angular / .NET', label: 'EF Core / LINQ ↔ SQL Helper', isNew: true, stacks: ['dotnet', 'sql'] },
  { path: 'git-studio', icon: 'fork_right', group: 'utilities', category: 'Utilities', label: 'Git Command & .gitignore Builder', supportsEditorPrefs: false, isNew: true, stacks: ['core', 'devops'] },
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
