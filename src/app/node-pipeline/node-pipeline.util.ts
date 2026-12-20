import { convertConfig, ConfigInputMode, ConfigOutputMode } from '../config-env/config-env.util';
import { scrubPayload, MaskingStrategy } from '../data-shield/data-shield.util';
import { curlToCode, HttpClientTarget } from '../dotnet-tools/curl-client/curl-client.util';
import { unescapeEscapedText } from '../dotnet-tools/log-unescape/log-unescape.util';
import { decodeBase64, decodeHtmlEntities, encodeBase64, encodeHtmlEntities } from '../encode-hub/codecs.util';
import { generateJavaModels, JavaModelStyle } from '../java-tools/java-entity/java-entity.util';
import { convertJsonKeys } from '../json-converter/json-converter.util';
import { flattenJson, unflattenJson } from '../json-flatten/json-flatten.util';
import { generateCSharp, generateTypeScript } from '../json-models/models-gen.util';
import { inferJsonSchema } from '../json-schema/json-schema.util';
import { evaluateJsonPath } from '../jsonpath/jsonpath.util';
import { fromBase64Url } from '../jwt/jwt.util';
import { renderMarkdownToSafeHtml } from '../markdown-preview/markdown-preview.util';
import { formatMarkupOrCss, MarkupFormatLang, MarkupFormatMode } from '../markup-formatter/markup-formatter.util';
import { parseQueryToJson } from '../query-string/query-string.util';
import { DbSqlDialect } from '../schema-designer/db-schema.util';
import { parseCsvRows } from '../shared/csv.util';
import { isSafeRegexPattern, sortKeysDeep, tryFixRelaxedJson } from '../shared/text-metrics.util';
import { topologicalSortDag, wouldDagEdgeCreateCycle } from '../shared/dag-canvas.util';
import { analyzeSqlAdvisor } from '../sql-advisor/sql-advisor.util';
import { convertSqlDialect } from '../sql-tools/sql-dialect/sql-dialect.util';
import { formatSql, minifySql } from '../sql-tools/sql-formatter.util';
import { buildSqlInClause, generateSqlFromRecords, SqlDialect } from '../sql-tools/sql-tools.util';
import { optimizeSvg } from '../svg-optimizer/svg-optimizer.util';
import { analyzeXraySync } from '../xray-paste/xray.util';
import { jsonToYaml, yamlToJson } from '../yaml-converter/yaml.util';

export type PortDataType = 'any' | 'text' | 'json' | 'yaml' | 'csv' | 'sql' | 'xml' | 'code';

export type NodeCategoryId = 'source' | 'json' | 'sql' | 'codegen' | 'text' | 'security';

export interface NodeConfigField {
  key: string;
  label: string;
  type: 'text' | 'select' | 'boolean';
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
}

export interface PipelineNodeDef {
  id: string;
  label: string;
  category: NodeCategoryId;
  icon: string;
  inputType: PortDataType | null; // null = source node (no input port)
  outputType: PortDataType;
  summary: string;
  defaultConfig: Record<string, string | boolean>;
  configFields: NodeConfigField[];
  handoffTool?: string;
}

export interface PipelineNodeInstance {
  id: string;
  defId: string;
  x: number;
  y: number;
  config: Record<string, string | boolean>;
}

export interface PipelineEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
}

export interface PipelineGraph {
  nodes: PipelineNodeInstance[];
  edges: PipelineEdge[];
}

export interface NodeExecutionResult {
  nodeId: string;
  status: 'ok' | 'error' | 'idle';
  output: string;
  outputType: PortDataType;
  error?: string;
  durationMs: number;
}

export interface GraphExecutionResult {
  order: string[];
  results: Record<string, NodeExecutionResult>;
  cycleError?: string;
}

export interface PipelineGraphPreset {
  id: string;
  name: string;
  desc: string;
  graph: PipelineGraph;
}

export const PIPELINE_NODE_CATEGORIES: Array<{ id: NodeCategoryId; label: string; icon: string }> = [
  { id: 'source', label: 'Source', icon: 'input' },
  { id: 'json', label: 'JSON & Data', icon: 'data_object' },
  { id: 'sql', label: 'SQL & DB', icon: 'storage' },
  { id: 'codegen', label: 'Codegen', icon: 'code_blocks' },
  { id: 'text', label: 'Text & Regex', icon: 'text_fields' },
  { id: 'security', label: 'Encoding & Hash', icon: 'security' },
];

export const PIPELINE_NODE_DEFS: PipelineNodeDef[] = [
  {
    id: 'source-input',
    label: 'Input Source',
    category: 'source',
    icon: 'input',
    inputType: null,
    outputType: 'any',
    summary: 'Starting payload (JSON, CSV, YAML, URL, SQL, or logs)',
    defaultConfig: { text: '' },
    configFields: [],
  },
  {
    id: 'json-repair',
    label: 'Repair & Format JSON',
    category: 'json',
    icon: 'build_circle',
    inputType: 'text',
    outputType: 'json',
    summary: 'Fix relaxed JSON5 comments/trailing commas and pretty-print',
    defaultConfig: { indent: '2' },
    configFields: [
      { key: 'indent', label: 'Indent', type: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: '0', label: 'Minify' }] },
    ],
    handoffTool: 'clean',
  },
  {
    id: 'json-clean',
    label: 'Clean JSON',
    category: 'json',
    icon: 'cleaning_services',
    inputType: 'json',
    outputType: 'json',
    summary: 'Strip null, empty strings, and empty {} / [] recursively',
    defaultConfig: { stripNulls: true, stripEmptyStrings: true, stripEmptyContainers: true },
    configFields: [
      { key: 'stripNulls', label: 'Strip nulls', type: 'boolean' },
      { key: 'stripEmptyStrings', label: 'Strip ""', type: 'boolean' },
      { key: 'stripEmptyContainers', label: 'Strip {} / []', type: 'boolean' },
    ],
    handoffTool: 'clean',
  },
  {
    id: 'json-keys',
    label: 'Rename JSON Keys',
    category: 'json',
    icon: 'transform',
    inputType: 'json',
    outputType: 'json',
    summary: 'Convert all object keys to camelCase, snake_case, PascalCase, or kebab-case',
    defaultConfig: { caseMode: 'camel' },
    configFields: [
      {
        key: 'caseMode',
        label: 'Target Case',
        type: 'select',
        options: [
          { value: 'camel', label: 'camelCase' },
          { value: 'snake', label: 'snake_case' },
          { value: 'pascal', label: 'PascalCase' },
          { value: 'kebab', label: 'kebab-case' },
        ],
      },
    ],
    handoffTool: 'converter',
  },
  {
    id: 'json-flatten',
    label: 'Flatten / Unflatten JSON',
    category: 'json',
    icon: 'unfold_more',
    inputType: 'json',
    outputType: 'json',
    summary: 'Flatten nested objects to dot keys or unflatten back',
    defaultConfig: { direction: 'flatten', separator: '.', flattenArrays: false },
    configFields: [
      { key: 'direction', label: 'Mode', type: 'select', options: [{ value: 'flatten', label: 'Flatten' }, { value: 'unflatten', label: 'Unflatten' }] },
      { key: 'separator', label: 'Separator', type: 'text', placeholder: '.' },
      { key: 'flattenArrays', label: 'Flatten arrays', type: 'boolean' },
    ],
    handoffTool: 'flatten',
  },
  {
    id: 'json-sort',
    label: 'Sort JSON Keys',
    category: 'json',
    icon: 'sort_by_alpha',
    inputType: 'json',
    outputType: 'json',
    summary: 'Alphabetize object keys recursively',
    defaultConfig: {},
    configFields: [],
    handoffTool: 'clean',
  },
  {
    id: 'jsonpath',
    label: 'JSONPath Query',
    category: 'json',
    icon: 'filter_alt',
    inputType: 'json',
    outputType: 'json',
    summary: 'Extract values matching a JSONPath expression',
    defaultConfig: { expression: '$[*]' },
    configFields: [{ key: 'expression', label: 'Expression', type: 'text', placeholder: '$.items[*].name' }],
    handoffTool: 'jsonpath',
  },
  {
    id: 'json-to-csv',
    label: 'JSON → CSV',
    category: 'json',
    icon: 'table_chart',
    inputType: 'json',
    outputType: 'csv',
    summary: 'Serialize JSON objects/arrays into RFC 4180 CSV',
    defaultConfig: {},
    configFields: [],
    handoffTool: 'csv-xml',
  },
  {
    id: 'csv-to-json',
    label: 'CSV → JSON',
    category: 'json',
    icon: 'swap_horiz',
    inputType: 'csv',
    outputType: 'json',
    summary: 'Parse CSV/TSV rows with header row into typed JSON array',
    defaultConfig: { inferTypes: true },
    configFields: [{ key: 'inferTypes', label: 'Infer numbers/booleans', type: 'boolean' }],
    handoffTool: 'csv-xml',
  },
  {
    id: 'json-to-yaml',
    label: 'JSON → YAML',
    category: 'json',
    icon: 'swap_vert',
    inputType: 'json',
    outputType: 'yaml',
    summary: 'Convert JSON into clean YAML config',
    defaultConfig: { sortKeys: false },
    configFields: [{ key: 'sortKeys', label: 'Sort keys', type: 'boolean' }],
    handoffTool: 'yaml',
  },
  {
    id: 'yaml-to-json',
    label: 'YAML → JSON',
    category: 'json',
    icon: 'data_object',
    inputType: 'yaml',
    outputType: 'json',
    summary: 'Convert YAML config into formatted JSON',
    defaultConfig: { sortKeys: false },
    configFields: [{ key: 'sortKeys', label: 'Sort keys', type: 'boolean' }],
    handoffTool: 'yaml',
  },
  {
    id: 'json-to-sql',
    label: 'JSON → SQL DDL & INSERT',
    category: 'sql',
    icon: 'storage',
    inputType: 'json',
    outputType: 'sql',
    summary: 'Infer CREATE TABLE DDL and batched INSERT statements',
    defaultConfig: { tableName: 'records', dialect: 'postgres', mode: 'both', snakeCase: true },
    configFields: [
      { key: 'tableName', label: 'Table', type: 'text', placeholder: 'records' },
      {
        key: 'dialect',
        label: 'Dialect',
        type: 'select',
        options: [
          { value: 'postgres', label: 'PostgreSQL' },
          { value: 'tsql', label: 'SQL Server' },
          { value: 'mysql', label: 'MySQL' },
          { value: 'sqlite', label: 'SQLite' },
        ],
      },
      {
        key: 'mode',
        label: 'Emit',
        type: 'select',
        options: [
          { value: 'both', label: 'DDL + INSERT' },
          { value: 'ddl', label: 'CREATE TABLE only' },
          { value: 'insert', label: 'INSERT only' },
        ],
      },
      { key: 'snakeCase', label: 'snake_case columns', type: 'boolean' },
    ],
    handoffTool: 'sql-insert',
  },
  {
    id: 'sql-format',
    label: 'SQL Formatter',
    category: 'sql',
    icon: 'format_align_left',
    inputType: 'sql',
    outputType: 'sql',
    summary: 'Beautify or minify SQL scripts with consistent casing',
    defaultConfig: { mode: 'beautify', keywordCase: 'upper' },
    configFields: [
      { key: 'mode', label: 'Mode', type: 'select', options: [{ value: 'beautify', label: 'Beautify' }, { value: 'minify', label: 'Minify' }] },
      { key: 'keywordCase', label: 'Keywords', type: 'select', options: [{ value: 'upper', label: 'UPPER' }, { value: 'lower', label: 'lower' }] },
    ],
    handoffTool: 'sql-formatter',
  },
  {
    id: 'text-to-sql-in',
    label: 'SQL IN (...) Builder',
    category: 'sql',
    icon: 'playlist_add_check',
    inputType: 'text',
    outputType: 'sql',
    summary: 'Convert line lists or JSON arrays into deduplicated SQL IN (...) filters',
    defaultConfig: { valueMode: 'auto', deduplicate: true, multiline: false },
    configFields: [
      { key: 'valueMode', label: 'Type', type: 'select', options: [{ value: 'auto', label: 'Auto' }, { value: 'string', label: 'String' }, { value: 'number', label: 'Number' }] },
      { key: 'deduplicate', label: 'Deduplicate', type: 'boolean' },
      { key: 'multiline', label: 'Multi-line', type: 'boolean' },
    ],
    handoffTool: 'sql-in',
  },
  {
    id: 'json-to-ts',
    label: 'JSON → TypeScript',
    category: 'codegen',
    icon: 'code',
    inputType: 'json',
    outputType: 'code',
    summary: 'Infer TypeScript interfaces or type aliases from JSON',
    defaultConfig: { rootName: 'RootModel', useTypeAlias: false },
    configFields: [
      { key: 'rootName', label: 'Root Name', type: 'text', placeholder: 'RootModel' },
      { key: 'useTypeAlias', label: 'Use type instead of interface', type: 'boolean' },
    ],
    handoffTool: 'json-models',
  },
  {
    id: 'json-to-csharp',
    label: 'JSON → C# Models',
    category: 'codegen',
    icon: 'code_blocks',
    inputType: 'json',
    outputType: 'code',
    summary: 'Generate C# classes or records with System.Text.Json attributes',
    defaultConfig: { rootName: 'RootModel', useRecord: true, jsonAttr: 'stj' },
    configFields: [
      { key: 'rootName', label: 'Root Name', type: 'text', placeholder: 'RootModel' },
      { key: 'useRecord', label: 'Emit C# record', type: 'boolean' },
      {
        key: 'jsonAttr',
        label: 'Attributes',
        type: 'select',
        options: [
          { value: 'stj', label: 'System.Text.Json' },
          { value: 'newtonsoft', label: 'Newtonsoft' },
          { value: 'none', label: 'None' },
        ],
      },
    ],
    handoffTool: 'csharp',
  },
  {
    id: 'regex-extract',
    label: 'Regex Extract',
    category: 'text',
    icon: 'search',
    inputType: 'text',
    outputType: 'text',
    summary: 'Extract all regex matches (outputs first match or newline list)',
    defaultConfig: { pattern: 'eyJ[A-Za-z0-9_-]+\\.eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]*', firstOnly: true },
    configFields: [
      { key: 'pattern', label: 'Pattern', type: 'text', placeholder: '\\d+' },
      { key: 'firstOnly', label: 'First match only', type: 'boolean' },
    ],
    handoffTool: 'regex',
  },
  {
    id: 'regex-replace',
    label: 'Regex Replace',
    category: 'text',
    icon: 'find_replace',
    inputType: 'text',
    outputType: 'text',
    summary: 'Find and replace text using a regular expression',
    defaultConfig: { pattern: '\\s+', replacement: ' ', flags: 'g' },
    configFields: [
      { key: 'pattern', label: 'Pattern', type: 'text', placeholder: '\\s+' },
      { key: 'replacement', label: 'Replace with', type: 'text', placeholder: ' ' },
      { key: 'flags', label: 'Flags', type: 'text', placeholder: 'g' },
    ],
    handoffTool: 'regex',
  },
  {
    id: 'line-transform',
    label: 'Line Sort & Dedupe',
    category: 'text',
    icon: 'format_list_bulleted',
    inputType: 'text',
    outputType: 'text',
    summary: 'Trim lines, drop blanks, deduplicate, and sort alphabetically',
    defaultConfig: { trim: true, dedupe: true, sort: true },
    configFields: [
      { key: 'trim', label: 'Trim lines', type: 'boolean' },
      { key: 'dedupe', label: 'Deduplicate', type: 'boolean' },
      { key: 'sort', label: 'Sort A→Z', type: 'boolean' },
    ],
    handoffTool: 'text-format',
  },
  {
    id: 'log-unescape',
    label: 'Unescape Logs / Strings',
    category: 'text',
    icon: 'bug_report',
    inputType: 'text',
    outputType: 'text',
    summary: 'Decode \\n, \\t, \\", and \\uXXXX escapes cleanly',
    defaultConfig: {},
    configFields: [],
    handoffTool: 'log-unescape',
  },
  {
    id: 'base64-encode',
    label: 'Base64 Encode',
    category: 'security',
    icon: 'lock',
    inputType: 'text',
    outputType: 'text',
    summary: 'Encode UTF-8 text into Base64 or Base64URL',
    defaultConfig: { urlSafe: false },
    configFields: [{ key: 'urlSafe', label: 'URL-safe (Base64URL)', type: 'boolean' }],
    handoffTool: 'encode',
  },
  {
    id: 'base64-decode',
    label: 'Base64 Decode',
    category: 'security',
    icon: 'lock_open',
    inputType: 'text',
    outputType: 'text',
    summary: 'Decode Base64 or Base64URL into UTF-8 text',
    defaultConfig: {},
    configFields: [],
    handoffTool: 'encode',
  },
  {
    id: 'url-parse',
    label: 'URL / Query → JSON',
    category: 'security',
    icon: 'manage_search',
    inputType: 'text',
    outputType: 'json',
    summary: 'Parse URL or query string parameters into structured JSON',
    defaultConfig: { sortKeys: true },
    configFields: [{ key: 'sortKeys', label: 'Sort param keys', type: 'boolean' }],
    handoffTool: 'query-string',
  },
  {
    id: 'jwt-decode',
    label: 'JWT → Claims JSON',
    category: 'security',
    icon: 'token',
    inputType: 'text',
    outputType: 'json',
    summary: 'Decode JWT header & payload claims into JSON',
    defaultConfig: { payloadOnly: false },
    configFields: [{ key: 'payloadOnly', label: 'Payload only', type: 'boolean' }],
    handoffTool: 'jwt',
  },
  {
    id: 'sha256-hash',
    label: 'SHA-256 Digest',
    category: 'security',
    icon: 'tag',
    inputType: 'text',
    outputType: 'text',
    summary: 'Compute lowercase hex SHA-256 hash using Web Crypto',
    defaultConfig: { uppercase: false },
    configFields: [{ key: 'uppercase', label: 'Uppercase HEX', type: 'boolean' }],
    handoffTool: 'hash',
  },
  {
    id: 'pii-scrub',
    label: 'PII Scrubber (Data Shield)',
    category: 'security',
    icon: 'enhanced_encryption',
    inputType: 'any',
    outputType: 'any',
    summary: 'Deterministically mask or pseudonymize PII across JSON, CSV, SQL, or logs',
    defaultConfig: { strategy: 'pseudonymize' },
    configFields: [
      {
        key: 'strategy',
        label: 'Strategy',
        type: 'select',
        options: [
          { value: 'pseudonymize', label: 'Pseudonymize' },
          { value: 'redact', label: 'Redact [REDACTED]' },
          { value: 'partial', label: 'Partial Mask (a***@b.com)' },
          { value: 'synthetic', label: 'Synthetic Fake' },
        ],
      },
    ],
    handoffTool: 'data-shield',
  },
  {
    id: 'url-codec',
    label: 'URL Encode / Decode',
    category: 'security',
    icon: 'link',
    inputType: 'text',
    outputType: 'text',
    summary: 'Encode or decode URI components cleanly',
    defaultConfig: { direction: 'decode' },
    configFields: [
      { key: 'direction', label: 'Mode', type: 'select', options: [{ value: 'decode', label: 'Decode' }, { value: 'encode', label: 'Encode' }] },
    ],
    handoffTool: 'encode',
  },
  {
    id: 'html-entities',
    label: 'HTML Entities Codec',
    category: 'security',
    icon: 'code',
    inputType: 'text',
    outputType: 'text',
    summary: 'Escape or unescape HTML entities (&lt; &gt; &amp;)',
    defaultConfig: { direction: 'decode' },
    configFields: [
      { key: 'direction', label: 'Mode', type: 'select', options: [{ value: 'decode', label: 'Decode' }, { value: 'encode', label: 'Encode' }] },
    ],
    handoffTool: 'encode',
  },
  {
    id: 'xray-peel',
    label: 'X-Ray Omni-Peel',
    category: 'text',
    icon: 'biotech',
    inputType: 'text',
    outputType: 'json',
    summary: 'Recursively peel escaped logs, Base64, JWTs, URLs, and JSON layers',
    defaultConfig: { emitMode: 'deepest' },
    configFields: [
      {
        key: 'emitMode',
        label: 'Emit',
        type: 'select',
        options: [
          { value: 'deepest', label: 'Deepest Decoded Payload' },
          { value: 'report', label: 'Full X-Ray Report JSON' },
        ],
      },
    ],
    handoffTool: 'xray',
  },
  {
    id: 'json-schema-infer',
    label: 'JSON → JSON Schema',
    category: 'json',
    icon: 'rule',
    inputType: 'json',
    outputType: 'json',
    summary: 'Infer a Draft 2020-12 JSON Schema from a sample JSON payload',
    defaultConfig: { title: 'RootSchema' },
    configFields: [{ key: 'title', label: 'Schema Title', type: 'text', placeholder: 'RootSchema' }],
    handoffTool: 'schema',
  },
  {
    id: 'config-convert',
    label: 'Config ↔ .env / YAML',
    category: 'json',
    icon: 'settings',
    inputType: 'any',
    outputType: 'text',
    summary: 'Translate JSON/YAML/Properties/.env configs with optional secret masking',
    defaultConfig: { inputMode: 'json', outputMode: 'env-docker', maskSecrets: true },
    configFields: [
      {
        key: 'inputMode',
        label: 'Input',
        type: 'select',
        options: [
          { value: 'json', label: 'JSON' },
          { value: 'yaml', label: 'YAML' },
          { value: 'properties', label: '.properties' },
          { value: 'env', label: '.env' },
        ],
      },
      {
        key: 'outputMode',
        label: 'Output',
        type: 'select',
        options: [
          { value: 'env-docker', label: '.env (Docker)' },
          { value: 'env-dotnet', label: '.env (.NET __)' },
          { value: 'yaml', label: 'YAML' },
          { value: 'properties', label: '.properties' },
          { value: 'json', label: 'JSON' },
        ],
      },
      { key: 'maskSecrets', label: 'Mask secrets', type: 'boolean' },
    ],
    handoffTool: 'config-env',
  },
  {
    id: 'sql-dialect',
    label: 'SQL Dialect Converter',
    category: 'sql',
    icon: 'translate',
    inputType: 'sql',
    outputType: 'sql',
    summary: 'Translate SQL queries and DDL across SQL Server, Postgres, MySQL, Oracle, and SQLite',
    defaultConfig: { from: 'tsql', to: 'postgres' },
    configFields: [
      {
        key: 'from',
        label: 'From',
        type: 'select',
        options: [
          { value: 'tsql', label: 'SQL Server' },
          { value: 'postgres', label: 'PostgreSQL' },
          { value: 'mysql', label: 'MySQL' },
          { value: 'oracle', label: 'Oracle' },
          { value: 'sqlite', label: 'SQLite' },
        ],
      },
      {
        key: 'to',
        label: 'To',
        type: 'select',
        options: [
          { value: 'postgres', label: 'PostgreSQL' },
          { value: 'tsql', label: 'SQL Server' },
          { value: 'mysql', label: 'MySQL' },
          { value: 'oracle', label: 'Oracle' },
          { value: 'sqlite', label: 'SQLite' },
        ],
      },
    ],
    handoffTool: 'sql-dialect',
  },
  {
    id: 'sql-advisor',
    label: 'SQL Index & Proc Advisor',
    category: 'sql',
    icon: 'speed',
    inputType: 'sql',
    outputType: 'text',
    summary: 'Audit SQL queries/procs for SARGability, security risks, and missing indexes',
    defaultConfig: { dialect: 'tsql' },
    configFields: [
      {
        key: 'dialect',
        label: 'Dialect',
        type: 'select',
        options: [
          { value: 'tsql', label: 'SQL Server' },
          { value: 'postgres', label: 'PostgreSQL' },
          { value: 'mysql', label: 'MySQL' },
          { value: 'sqlite', label: 'SQLite' },
        ],
      },
    ],
    handoffTool: 'sql-advisor',
  },
  {
    id: 'json-to-java',
    label: 'JSON → Java Models',
    category: 'codegen',
    icon: 'code_blocks',
    inputType: 'json',
    outputType: 'code',
    summary: 'Generate Java 21 records, Lombok classes, or JPA entities from JSON',
    defaultConfig: { className: 'OrderDto', style: 'record', packageName: 'com.example.model' },
    configFields: [
      { key: 'className', label: 'Class Name', type: 'text', placeholder: 'OrderDto' },
      { key: 'packageName', label: 'Package', type: 'text', placeholder: 'com.example.model' },
      {
        key: 'style',
        label: 'Style',
        type: 'select',
        options: [
          { value: 'record', label: 'Java 21 Record' },
          { value: 'lombok', label: 'Lombok @Data' },
          { value: 'jpa', label: 'JPA @Entity' },
        ],
      },
    ],
    handoffTool: 'java-entity',
  },
  {
    id: 'curl-codegen',
    label: 'cURL → Client Code',
    category: 'codegen',
    icon: 'api',
    inputType: 'text',
    outputType: 'code',
    summary: 'Turn a cURL command into Angular HttpClient, Fetch, C#, or .http code',
    defaultConfig: { target: 'angular' },
    configFields: [
      {
        key: 'target',
        label: 'Target',
        type: 'select',
        options: [
          { value: 'angular', label: 'Angular HttpClient' },
          { value: 'fetch', label: 'Fetch API' },
          { value: 'csharp-httpclient', label: 'C# HttpClient' },
          { value: 'http-file', label: '.http Request' },
        ],
      },
    ],
    handoffTool: 'api-client',
  },
  {
    id: 'markup-format',
    label: 'XML / HTML / CSS Format',
    category: 'text',
    icon: 'html',
    inputType: 'text',
    outputType: 'xml',
    summary: 'Beautify or minify XML, HTML, or CSS markup',
    defaultConfig: { lang: 'xml', mode: 'beautify' },
    configFields: [
      { key: 'lang', label: 'Language', type: 'select', options: [{ value: 'xml', label: 'XML' }, { value: 'html', label: 'HTML' }, { value: 'css', label: 'CSS' }] },
      { key: 'mode', label: 'Mode', type: 'select', options: [{ value: 'beautify', label: 'Beautify' }, { value: 'minify', label: 'Minify' }] },
    ],
    handoffTool: 'markup-formatter',
  },
  {
    id: 'svg-optimize',
    label: 'SVG Optimizer & Sanitizer',
    category: 'text',
    icon: 'draw',
    inputType: 'xml',
    outputType: 'xml',
    summary: 'Strip metadata, compact paths, and sanitize XSS vectors in SVG markup',
    defaultConfig: { prettify: false },
    configFields: [{ key: 'prettify', label: 'Pretty-print SVG', type: 'boolean' }],
    handoffTool: 'svg-optimizer',
  },
  {
    id: 'markdown-html',
    label: 'Markdown → Safe HTML',
    category: 'text',
    icon: 'preview',
    inputType: 'text',
    outputType: 'xml',
    summary: 'Render GitHub-flavored Markdown into XSS-sanitized HTML',
    defaultConfig: {},
    configFields: [],
    handoffTool: 'markdown-preview',
  },
];

export function getNodeDef(defId: string): PipelineNodeDef | undefined {
  return PIPELINE_NODE_DEFS.find(d => d.id === defId);
}

/** Checks whether output port type `outType` can feed input port type `inType`. */
export function arePortsCompatible(outType: PortDataType, inType: PortDataType | null): boolean {
  if (!inType) return false;
  if (outType === 'any' || inType === 'any' || inType === 'text') return true;
  if (outType === inType) return true;
  // Text sources (like decoded base64 or unescaped logs) can be attempted by structured parsers
  if (outType === 'text' && (inType === 'json' || inType === 'yaml' || inType === 'csv' || inType === 'sql' || inType === 'xml')) {
    return true;
  }
  return false;
}

function cleanJsonRecursive(
  val: unknown,
  stripNulls: boolean,
  stripEmptyStrings: boolean,
  stripEmptyContainers: boolean
): unknown {
  if (Array.isArray(val)) {
    return val
      .map(v => cleanJsonRecursive(v, stripNulls, stripEmptyStrings, stripEmptyContainers))
      .filter(v => {
        if (stripNulls && (v === null || v === undefined)) return false;
        if (stripEmptyStrings && v === '') return false;
        if (stripEmptyContainers && Array.isArray(v) && v.length === 0) return false;
        if (stripEmptyContainers && v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) {
          return false;
        }
        return true;
      });
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const cleaned = cleanJsonRecursive(v, stripNulls, stripEmptyStrings, stripEmptyContainers);
      if (stripNulls && (cleaned === null || cleaned === undefined)) continue;
      if (stripEmptyStrings && cleaned === '') continue;
      if (stripEmptyContainers && Array.isArray(cleaned) && cleaned.length === 0) continue;
      if (
        stripEmptyContainers &&
        cleaned &&
        typeof cleaned === 'object' &&
        !Array.isArray(cleaned) &&
        Object.keys(cleaned).length === 0
      ) {
        continue;
      }
      out[k] = cleaned;
    }
    return out;
  }
  return val;
}

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function inferCsvScalar(raw: string): unknown {
  const t = raw.trim();
  if (t === '') return '';
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (t === 'null') return null;
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(t)) {
    const n = Number(t);
    if (Number.isSafeInteger(n) || !Number.isInteger(n)) return n;
  }
  return raw;
}

async function computeSha256(text: string, uppercase: boolean): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto subtle.digest is unavailable in this environment');
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  return uppercase ? hex.toUpperCase() : hex;
}

function runNodeSyncTransform(
  def: PipelineNodeDef,
  inputText: string,
  config: Record<string, string | boolean>
): string {
  switch (def.id) {
    case 'source-input':
      return String(config['text'] ?? '');

    case 'json-repair': {
      const indent = Number(config['indent'] ?? '2');
      let parsed: unknown;
      try {
        parsed = JSON.parse(inputText);
      } catch {
        const repaired = tryFixRelaxedJson(inputText);
        if (!repaired) throw new Error('Input could not be parsed or repaired as JSON');
        parsed = JSON.parse(repaired);
      }
      return indent === 0 ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent);
    }

    case 'json-clean': {
      const parsed = JSON.parse(inputText);
      const cleaned = cleanJsonRecursive(
        parsed,
        config['stripNulls'] !== false,
        config['stripEmptyStrings'] !== false,
        config['stripEmptyContainers'] !== false
      );
      return JSON.stringify(cleaned, null, 2);
    }

    case 'json-keys': {
      const parsed = JSON.parse(inputText);
      const caseMode = (config['caseMode'] as 'camel' | 'snake' | 'pascal' | 'kebab') || 'camel';
      return convertJsonKeys(parsed, {
        caseMode,
        deep: true,
        acronymMode: 'preserve',
        ignoreKeys: [],
      }).outputJson;
    }

    case 'json-flatten': {
      const parsed = JSON.parse(inputText);
      const sep = String(config['separator'] ?? '.') || '.';
      const out =
        config['direction'] === 'unflatten'
          ? unflattenJson(parsed, sep)
          : flattenJson(parsed, sep, '', Boolean(config['flattenArrays']));
      return JSON.stringify(out, null, 2);
    }

    case 'json-sort': {
      const parsed = JSON.parse(inputText);
      return JSON.stringify(sortKeysDeep(parsed), null, 2);
    }

    case 'jsonpath': {
      const parsed = JSON.parse(inputText);
      const expr = String(config['expression'] ?? '$[*]').trim() || '$';
      const res = evaluateJsonPath(parsed, expr);
      return JSON.stringify(res.values, null, 2);
    }

    case 'json-to-csv': {
      const parsed = JSON.parse(inputText);
      const rows: Record<string, unknown>[] = Array.isArray(parsed)
        ? parsed.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r)))
        : parsed && typeof parsed === 'object'
          ? [parsed as Record<string, unknown>]
          : [];
      if (!rows.length) throw new Error('JSON → CSV requires an object or array of objects');
      const headers = Array.from(new Set(rows.flatMap(r => Object.keys(r))));
      return [
        headers.map(escapeCsvCell).join(','),
        ...rows.map(r => headers.map(h => escapeCsvCell(r[h])).join(',')),
      ].join('\n');
    }

    case 'csv-to-json': {
      const rows = parseCsvRows(inputText);
      if (rows.length < 2) throw new Error('CSV needs a header row and at least one data row');
      const headers = rows[0].map((h, i) => h.trim() || `col_${i + 1}`);
      const infer = config['inferTypes'] !== false;
      const out = rows.slice(1).map(row => {
        const obj: Record<string, unknown> = {};
        headers.forEach((h, i) => {
          const cell = row[i] ?? '';
          obj[h] = infer ? inferCsvScalar(cell) : cell;
        });
        return obj;
      });
      return JSON.stringify(out, null, 2);
    }

    case 'json-to-yaml':
      return jsonToYaml(inputText, 2, Boolean(config['sortKeys']));

    case 'yaml-to-json':
      return yamlToJson(inputText, 2, Boolean(config['sortKeys']));

    case 'json-to-sql': {
      const parsed = JSON.parse(inputText);
      const rows: Record<string, unknown>[] = Array.isArray(parsed)
        ? parsed.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r)))
        : parsed && typeof parsed === 'object'
          ? [parsed as Record<string, unknown>]
          : [];
      if (!rows.length) throw new Error('JSON → SQL requires an object or array of objects');
      return generateSqlFromRecords(rows, {
        tableName: String(config['tableName'] ?? 'records') || 'records',
        dialect: (config['dialect'] as SqlDialect) || 'postgres',
        mode: (config['mode'] as 'ddl' | 'insert' | 'both') || 'both',
        batchInsert: true,
        snakeCaseColumns: config['snakeCase'] !== false,
      });
    }

    case 'sql-format': {
      const keywordCase = (config['keywordCase'] as 'upper' | 'lower') || 'upper';
      if (config['mode'] === 'minify') {
        return minifySql(inputText, keywordCase);
      }
      return formatSql(inputText, {
        keywordCase,
        indent: '2',
      });
    }

    case 'text-to-sql-in':
      return buildSqlInClause(inputText, {
        valueMode: (config['valueMode'] as 'auto' | 'string' | 'number') || 'auto',
        outputMode: 'in',
        multiline: Boolean(config['multiline']),
        deduplicate: config['deduplicate'] !== false,
      }).sql;

    case 'json-to-ts':
      return generateTypeScript(
        JSON.parse(inputText),
        String(config['rootName'] ?? 'RootModel') || 'RootModel',
        Boolean(config['useTypeAlias'])
      );

    case 'json-to-csharp':
      return generateCSharp(
        JSON.parse(inputText),
        String(config['rootName'] ?? 'RootModel') || 'RootModel',
        '',
        {
          useRecord: config['useRecord'] !== false,
          jsonAttr: (config['jsonAttr'] as 'stj' | 'newtonsoft' | 'none') || 'stj',
        }
      );

    case 'regex-extract': {
      const pattern = String(config['pattern'] ?? '');
      if (!pattern) throw new Error('Enter a regex pattern');
      if (!isSafeRegexPattern(pattern)) throw new Error('Regex pattern is invalid or may cause catastrophic backtracking.');
      const re = new RegExp(pattern, 'g');
      const matches = Array.from(inputText.matchAll(re)).map(m => m[1] ?? m[0]);
      if (!matches.length) throw new Error('No regex matches found');
      return config['firstOnly'] !== false ? matches[0] : matches.join('\n');
    }

    case 'regex-replace': {
      const pattern = String(config['pattern'] ?? '');
      if (!pattern) return inputText;
      if (!isSafeRegexPattern(pattern)) throw new Error('Regex pattern is invalid or may cause catastrophic backtracking.');
      const flags = String(config['flags'] ?? 'g');
      const re = new RegExp(pattern, flags);
      return inputText.replace(re, String(config['replacement'] ?? ''));
    }

    case 'line-transform': {
      let lines = inputText.replace(/\r\n?/g, '\n').split('\n');
      if (config['trim'] !== false) {
        lines = lines.map(l => l.trim()).filter(Boolean);
      }
      if (config['dedupe'] !== false) {
        lines = Array.from(new Set(lines));
      }
      if (config['sort'] !== false) {
        lines = [...lines].sort((a, b) => a.localeCompare(b));
      }
      return lines.join('\n');
    }

    case 'log-unescape':
      return unescapeEscapedText(inputText);

    case 'base64-encode':
      return encodeBase64(inputText, Boolean(config['urlSafe']));

    case 'base64-decode':
      return decodeBase64(inputText);

    case 'url-parse':
      return parseQueryToJson(inputText, { sortKeys: config['sortKeys'] !== false }).json;

    case 'jwt-decode': {
      const parts = inputText.trim().split('.');
      if (parts.length < 2) throw new Error('Input is not a valid 3-part JWT');
      const header = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0])));
      const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1])));
      return JSON.stringify(config['payloadOnly'] ? payload : { header, payload }, null, 2);
    }

    case 'pii-scrub': {
      const report = scrubPayload({
        input: inputText,
        format: 'auto',
        defaultStrategy: (config['strategy'] as MaskingStrategy) || 'pseudonymize',
      });
      return report.sanitizedOutput;
    }

    case 'url-codec':
      return config['direction'] === 'encode'
        ? encodeURIComponent(inputText)
        : decodeURIComponent(inputText);

    case 'html-entities':
      return config['direction'] === 'encode'
        ? encodeHtmlEntities(inputText)
        : decodeHtmlEntities(inputText);

    case 'xray-peel': {
      const report = analyzeXraySync(inputText, { maxDepth: 6 });
      if (config['emitMode'] === 'report') {
        return JSON.stringify(
          {
            rootKindLabel: report.rootKindLabel,
            layerCount: report.layerCount,
            maxDepth: report.maxDepth,
            secretsCount: report.secrets.length,
            findings: report.findings,
            rootNode: report.rootNode,
          },
          null,
          2
        );
      }
      let deepest = report.rootNode;
      const walk = (n: typeof deepest) => {
        if (n.depth >= deepest.depth) deepest = n;
        for (const c of n.children) walk(c);
      };
      walk(report.rootNode);
      return deepest.content || report.unescapedText || inputText;
    }

    case 'json-schema-infer': {
      const parsed = JSON.parse(inputText);
      const schema = inferJsonSchema(parsed, String(config['title'] ?? 'RootSchema') || 'RootSchema');
      return JSON.stringify(schema, null, 2);
    }

    case 'config-convert':
      return convertConfig(
        inputText,
        (config['inputMode'] as ConfigInputMode) || 'json',
        (config['outputMode'] as ConfigOutputMode) || 'env-docker',
        { maskSecrets: Boolean(config['maskSecrets']) }
      );

    case 'sql-dialect':
      return convertSqlDialect(
        inputText,
        (config['from'] as SqlDialect) || 'tsql',
        (config['to'] as SqlDialect) || 'postgres',
        true
      ).sql;

    case 'sql-advisor': {
      const report = analyzeSqlAdvisor({
        sql: inputText,
        dialect: (config['dialect'] as DbSqlDialect) || 'tsql',
      });
      const lines = [
        `Score: ${report.healthScore}/100 (${report.grade}) · Critical: ${report.counts.critical} · High: ${report.counts.high} · Warnings: ${report.counts.warn} · Info: ${report.counts.info}`,
        ...report.findings.map(f => `[${f.severity.toUpperCase()}] ${f.title}: ${f.detail}`),
        ...(report.indexMigrationScript.trim() ? ['', '-- Suggested Indexes:', report.indexMigrationScript.trim()] : []),
      ];
      return lines.join('\n');
    }

    case 'json-to-java':
      return generateJavaModels(inputText, 'json', {
        packageName: String(config['packageName'] ?? 'com.example.model') || 'com.example.model',
        className: String(config['className'] ?? 'OrderDto') || 'OrderDto',
        style: (config['style'] as JavaModelStyle) || 'record',
        includeJackson: true,
        includeValidation: true,
      });

    case 'curl-codegen':
      return curlToCode(inputText, (config['target'] as HttpClientTarget) || 'angular');

    case 'markup-format':
      return formatMarkupOrCss(
        inputText,
        (config['lang'] as MarkupFormatLang) || 'xml',
        (config['mode'] as MarkupFormatMode) || 'beautify'
      );

    case 'svg-optimize':
      return optimizeSvg(inputText, {
        sanitizeXss: true,
        prettify: Boolean(config['prettify']),
      }).optimized;

    case 'markdown-html':
      return renderMarkdownToSafeHtml(inputText);

    default:
      return inputText;
  }
}

function topologicalSortGraph(graph: PipelineGraph): { order: string[]; hasCycle: boolean; cycleNodes: string[] } {
  return topologicalSortDag(graph.nodes, graph.edges);
}

/**
 * Executes a DAG of tool nodes synchronously (using a fallback marker for async crypto nodes).
 */
export function executePipelineGraphSync(graph: PipelineGraph): GraphExecutionResult {
  const topo = topologicalSortGraph(graph);
  const results: Record<string, NodeExecutionResult> = {};
  if (topo.hasCycle) {
    for (const id of topo.cycleNodes) {
      results[id] = { nodeId: id, status: 'error', output: '', outputType: 'any', error: 'Cycle detected in graph', durationMs: 0 };
    }
  }

  const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));
  const incomingEdge = new Map<string, PipelineEdge>();
  for (const e of graph.edges) {
    if (!incomingEdge.has(e.toNodeId)) incomingEdge.set(e.toNodeId, e);
  }

  for (const nodeId of topo.order) {
    const node = nodeMap.get(nodeId);
    const def = node ? getNodeDef(node.defId) : undefined;
    if (!node || !def) continue;

    const start = Date.now();
    if (def.inputType === null) {
      const out = String(node.config['text'] ?? '');
      results[nodeId] = { nodeId, status: out ? 'ok' : 'idle', output: out, outputType: def.outputType, durationMs: Date.now() - start };
      continue;
    }

    const parentEdge = incomingEdge.get(nodeId);
    if (!parentEdge) {
      results[nodeId] = { nodeId, status: 'idle', output: '', outputType: def.outputType, error: 'Connect an upstream node', durationMs: 0 };
      continue;
    }

    const parentRes = results[parentEdge.fromNodeId];
    if (!parentRes || parentRes.status === 'error') {
      results[nodeId] = {
        nodeId,
        status: 'error',
        output: '',
        outputType: def.outputType,
        error: parentRes?.error ? `Upstream error: ${parentRes.error}` : 'Upstream node failed',
        durationMs: 0,
      };
      continue;
    }

    if (!parentRes.output.trim()) {
      results[nodeId] = { nodeId, status: 'idle', output: '', outputType: def.outputType, durationMs: 0 };
      continue;
    }

    try {
      const output = def.id === 'sha256-hash'
        ? '[Run async execution for SHA-256]'
        : runNodeSyncTransform(def, parentRes.output, node.config);
      results[nodeId] = { nodeId, status: 'ok', output, outputType: def.outputType, durationMs: Date.now() - start };
    } catch (err) {
      results[nodeId] = {
        nodeId,
        status: 'error',
        output: '',
        outputType: def.outputType,
        error: err instanceof Error ? err.message : 'Transform failed',
        durationMs: Date.now() - start,
      };
    }
  }

  return {
    order: topo.order,
    results,
    cycleError: topo.hasCycle ? 'Cycle detected: remove feedback edges so data flows left-to-right.' : undefined,
  };
}

/**
 * Executes a DAG of tool nodes asynchronously (supporting Web Crypto SHA-256 alongside all sync transforms).
 */
export async function executePipelineGraphAsync(graph: PipelineGraph): Promise<GraphExecutionResult> {
  const topo = topologicalSortGraph(graph);
  const results: Record<string, NodeExecutionResult> = {};
  if (topo.hasCycle) {
    for (const id of topo.cycleNodes) {
      results[id] = { nodeId: id, status: 'error', output: '', outputType: 'any', error: 'Cycle detected in graph', durationMs: 0 };
    }
  }

  const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));
  const incomingEdge = new Map<string, PipelineEdge>();
  for (const e of graph.edges) {
    if (!incomingEdge.has(e.toNodeId)) incomingEdge.set(e.toNodeId, e);
  }

  for (const nodeId of topo.order) {
    const node = nodeMap.get(nodeId);
    const def = node ? getNodeDef(node.defId) : undefined;
    if (!node || !def) continue;

    const start = Date.now();
    if (def.inputType === null) {
      const out = String(node.config['text'] ?? '');
      results[nodeId] = { nodeId, status: out ? 'ok' : 'idle', output: out, outputType: def.outputType, durationMs: Date.now() - start };
      continue;
    }

    const parentEdge = incomingEdge.get(nodeId);
    if (!parentEdge) {
      results[nodeId] = { nodeId, status: 'idle', output: '', outputType: def.outputType, error: 'Connect an upstream node', durationMs: 0 };
      continue;
    }

    const parentRes = results[parentEdge.fromNodeId];
    if (!parentRes || parentRes.status === 'error') {
      results[nodeId] = {
        nodeId,
        status: 'error',
        output: '',
        outputType: def.outputType,
        error: parentRes?.error ? `Upstream error: ${parentRes.error}` : 'Upstream node failed',
        durationMs: 0,
      };
      continue;
    }

    if (!parentRes.output.trim()) {
      results[nodeId] = { nodeId, status: 'idle', output: '', outputType: def.outputType, durationMs: 0 };
      continue;
    }

    try {
      const output =
        def.id === 'sha256-hash'
          ? await computeSha256(parentRes.output, Boolean(node.config['uppercase']))
          : runNodeSyncTransform(def, parentRes.output, node.config);
      results[nodeId] = { nodeId, status: 'ok', output, outputType: def.outputType, durationMs: Date.now() - start };
    } catch (err) {
      results[nodeId] = {
        nodeId,
        status: 'error',
        output: '',
        outputType: def.outputType,
        error: err instanceof Error ? err.message : 'Transform failed',
        durationMs: Date.now() - start,
      };
    }
  }

  return {
    order: topo.order,
    results,
    cycleError: topo.hasCycle ? 'Cycle detected: remove feedback edges so data flows left-to-right.' : undefined,
  };
}

/** Checks if adding an edge from `fromId` -> `toId` would create a cycle in the graph. */
export function wouldCreateCycle(graph: PipelineGraph, fromId: string, toId: string): boolean {
  return wouldDagEdgeCreateCycle(graph.nodes, graph.edges, fromId, toId, true);
}

export const BUILTIN_GRAPH_PRESETS: PipelineGraphPreset[] = [
  {
    id: 'api-fanout',
    name: 'API JSON → Clean → TS + C# + SQL',
    desc: 'Repair/clean messy JSON, normalize keys to camelCase, and branch simultaneously into TypeScript, C#, and SQL DDL',
    graph: {
      nodes: [
        {
          id: 'n1',
          defId: 'source-input',
          x: 24,
          y: 120,
          config: {
            text: '{\n  // Relaxed API payload\n  user_id: 101,\n  full_name: "Ada Lovelace",\n  legacy_note: null,\n  tags: ["admin", "staff"],\n  empty_meta: {},\n}',
          },
        },
        { id: 'n2', defId: 'json-repair', x: 290, y: 120, config: { indent: '2' } },
        { id: 'n3', defId: 'json-clean', x: 550, y: 120, config: { stripNulls: true, stripEmptyStrings: true, stripEmptyContainers: true } },
        { id: 'n4', defId: 'json-keys', x: 810, y: 120, config: { caseMode: 'camel' } },
        { id: 'n5', defId: 'json-to-ts', x: 1090, y: 20, config: { rootName: 'UserDto', useTypeAlias: false } },
        { id: 'n6', defId: 'json-to-csharp', x: 1090, y: 155, config: { rootName: 'UserDto', useRecord: true, jsonAttr: 'stj' } },
        { id: 'n7', defId: 'json-to-sql', x: 1090, y: 290, config: { tableName: 'users', dialect: 'postgres', mode: 'both', snakeCase: true } },
      ],
      edges: [
        { id: 'e1', fromNodeId: 'n1', toNodeId: 'n2' },
        { id: 'e2', fromNodeId: 'n2', toNodeId: 'n3' },
        { id: 'e3', fromNodeId: 'n3', toNodeId: 'n4' },
        { id: 'e4', fromNodeId: 'n4', toNodeId: 'n5' },
        { id: 'e5', fromNodeId: 'n4', toNodeId: 'n6' },
        { id: 'e6', fromNodeId: 'n4', toNodeId: 'n7' },
      ],
    },
  },
  {
    id: 'log-jwt-yaml',
    name: 'Escaped Log → JWT → YAML + Hash',
    desc: 'Unescape log text, extract embedded JWT via Regex, decode claims JSON, and branch to YAML & SHA-256',
    graph: {
      nodes: [
        {
          id: 'n1',
          defId: 'source-input',
          x: 24,
          y: 120,
          config: {
            text: 'ERROR\\nAuthHeader="Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfNDJfYWRtaW4iLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3MzM4NTAwMDB9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"',
          },
        },
        { id: 'n2', defId: 'log-unescape', x: 290, y: 120, config: {} },
        { id: 'n3', defId: 'regex-extract', x: 550, y: 120, config: { pattern: 'eyJ[A-Za-z0-9_-]+\\.eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]*', firstOnly: true } },
        { id: 'n4', defId: 'jwt-decode', x: 810, y: 120, config: { payloadOnly: true } },
        { id: 'n5', defId: 'json-to-yaml', x: 1090, y: 45, config: { sortKeys: true } },
        { id: 'n6', defId: 'sha256-hash', x: 1090, y: 205, config: { uppercase: false } },
      ],
      edges: [
        { id: 'e1', fromNodeId: 'n1', toNodeId: 'n2' },
        { id: 'e2', fromNodeId: 'n2', toNodeId: 'n3' },
        { id: 'e3', fromNodeId: 'n3', toNodeId: 'n4' },
        { id: 'e4', fromNodeId: 'n4', toNodeId: 'n5' },
        { id: 'e5', fromNodeId: 'n4', toNodeId: 'n6' },
      ],
    },
  },
  {
    id: 'csv-sql-pipeline',
    name: 'CSV → JSON → Clean → SQL Format',
    desc: 'Parse CSV rows into typed JSON, strip empty fields, generate PostgreSQL DDL+INSERT, and format SQL',
    graph: {
      nodes: [
        {
          id: 'n1',
          defId: 'source-input',
          x: 24,
          y: 120,
          config: {
            text: 'id,email,role,active,note\n1,ada@example.com,admin,true,\n2,grace@example.com,editor,false,lead',
          },
        },
        { id: 'n2', defId: 'csv-to-json', x: 290, y: 120, config: { inferTypes: true } },
        { id: 'n3', defId: 'json-clean', x: 550, y: 120, config: { stripNulls: true, stripEmptyStrings: true, stripEmptyContainers: true } },
        { id: 'n4', defId: 'json-to-sql', x: 810, y: 120, config: { tableName: 'team_members', dialect: 'postgres', mode: 'both', snakeCase: true } },
        { id: 'n5', defId: 'sql-format', x: 1080, y: 120, config: { mode: 'beautify', keywordCase: 'upper' } },
      ],
      edges: [
        { id: 'e1', fromNodeId: 'n1', toNodeId: 'n2' },
        { id: 'e2', fromNodeId: 'n2', toNodeId: 'n3' },
        { id: 'e3', fromNodeId: 'n3', toNodeId: 'n4' },
        { id: 'e4', fromNodeId: 'n4', toNodeId: 'n5' },
      ],
    },
  },
  {
    id: 'pii-safe-export',
    name: 'PII Scrub → Clean → Schema + Java + SQL',
    desc: 'Pseudonymize customer PII first, clean nulls, and branch safely into JSON Schema, Java 21, and SQL DDL',
    graph: {
      nodes: [
        {
          id: 'n1',
          defId: 'source-input',
          x: 24,
          y: 120,
          config: {
            text: '{\n  "customer_id": 884,\n  "email": "ada.lovelace@example.com",\n  "phone": "+1-415-555-0192",\n  "tier": "enterprise",\n  "legacy_note": null\n}',
          },
        },
        { id: 'n2', defId: 'pii-scrub', x: 290, y: 120, config: { strategy: 'pseudonymize' } },
        { id: 'n3', defId: 'json-clean', x: 550, y: 120, config: { stripNulls: true, stripEmptyStrings: true, stripEmptyContainers: true } },
        { id: 'n4', defId: 'json-schema-infer', x: 830, y: 20, config: { title: 'CustomerSafe' } },
        { id: 'n5', defId: 'json-to-java', x: 830, y: 155, config: { className: 'CustomerSafe', style: 'record', packageName: 'com.example.model' } },
        { id: 'n6', defId: 'json-to-sql', x: 830, y: 290, config: { tableName: 'customers_safe', dialect: 'postgres', mode: 'both', snakeCase: true } },
      ],
      edges: [
        { id: 'e1', fromNodeId: 'n1', toNodeId: 'n2' },
        { id: 'e2', fromNodeId: 'n2', toNodeId: 'n3' },
        { id: 'e3', fromNodeId: 'n3', toNodeId: 'n4' },
        { id: 'e4', fromNodeId: 'n3', toNodeId: 'n5' },
        { id: 'e5', fromNodeId: 'n3', toNodeId: 'n6' },
      ],
    },
  },
];
