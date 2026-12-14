import { inject, Injectable, signal } from '@angular/core';
import type { CaseMode } from '../json-converter/json-converter.util';
import { getSafeStorage } from '../shared/clipboard';
import { TOOL_CATALOG } from '../shared/tool-catalog';
import { ToolHandoffService } from '../shared/tool-handoff';
import type { DdlTargetMode } from '../sql-tools/sql-ddl-model/sql-ddl-model.util';

export interface WebMcpTextContent {
  type: 'text';
  text: string;
}

export interface WebMcpCallResult {
  content: WebMcpTextContent[];
  isError?: boolean;
}

export interface WebMcpToolDef {
  name: string;
  title: string;
  description: string;
  readOnly: boolean;
  inputSchema: Record<string, unknown>;
  sampleArgs: Record<string, unknown>;
  execute: (args: Record<string, unknown>) => Promise<WebMcpCallResult> | WebMcpCallResult;
}

export interface WebMcpCallLogEntry {
  id: number;
  toolName: string;
  argsPreview: string;
  ok: boolean;
  durationMs: number;
  timestamp: string;
  resultPreview: string;
}

interface NavigatorModelContextLike {
  registerTool?: (tool: {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations?: { readOnlyHint?: boolean };
    execute: (args: Record<string, unknown>) => Promise<unknown>;
  }) => void;
  unregisterTool?: (name: string) => void;
  provideContext?: (ctx: { tools: unknown[] }) => void;
  clearContext?: () => void;
}

const WEBMCP_ENABLED_KEY = 'dev-tools-webmcp-enabled-v1';

function okText(data: unknown): WebMcpCallResult {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  return { content: [{ type: 'text', text }] };
}

function errText(message: string): WebMcpCallResult {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

/**
 * Exposes deterministic Dev Tools utilities as WebMCP tools via `navigator.modelContext`
 * and `window.__devToolsMcp`, keeping 100% of execution browser-local.
 */
@Injectable({ providedIn: 'root' })
export class WebMcpService {
  private readonly handoff = inject(ToolHandoffService);

  readonly enabled = signal<boolean>(this.readEnabledPref());
  readonly nativeApiAvailable = signal<boolean>(this.detectNativeModelContext());
  readonly registeredNames = signal<string[]>([]);
  readonly callLogs = signal<WebMcpCallLogEntry[]>([]);

  private initialized = false;
  private callSeq = 0;

  readonly tools: WebMcpToolDef[] = [
    {
      name: 'devtools_xray_decode',
      title: 'X-Ray Omni-Paste Decoder',
      description: 'Recursively peel escaped logs, relaxed JSON, JWTs, Base64/Gzip, Hex, URLs, and cURL commands, and detect/redact secrets.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          input: { type: 'string', description: 'Raw messy text, log line, JWT, Base64, URL, or cURL payload' },
          maxDepth: { type: 'number', description: 'Max recursive peel depth (1-10, default 6)' },
        },
        required: ['input'],
      },
      sampleArgs: {
        input: '2026-12-10T16:45:12.408Z ERROR Auth: "{\\"userId\\":\\"01936a42-7c90-7a10-b2d1-98a4c5e12001\\",\\"ttl\\":3600,\\"token\\":\\"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOTA0MiIsInJvbGUiOiJhZG1pbiJ9.sig123\\"}"',
        maxDepth: 6,
      },
      execute: async args => {
        const { analyzeXrayAsync } = await import('../xray-paste/xray.util');
        const input = String(args['input'] ?? '');
        const maxDepth = typeof args['maxDepth'] === 'number' ? args['maxDepth'] : 6;
        const report = await analyzeXrayAsync(input, { maxDepth });
        return okText({
          rootKindLabel: report.rootKindLabel,
          layerCount: report.layerCount,
          maxDepth: report.maxDepth,
          findings: report.findings,
          secretsCount: report.secrets.length,
          redactedText: report.redactedText,
          rootNode: report.rootNode,
        });
      },
    },
    {
      name: 'devtools_json_convert_keys',
      title: 'JSON Key Case Converter',
      description: 'Recursively rename JSON object keys between camelCase, snake_case, PascalCase, kebab-case, and UPPER_SNAKE.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          json: { type: 'string', description: 'JSON object or array string' },
          caseMode: {
            type: 'string',
            enum: ['camel', 'snake', 'pascal', 'kebab', 'upper_snake', 'train', 'dot', 'title'],
            description: 'Target key casing mode',
          },
          deep: { type: 'boolean', description: 'Convert nested objects recursively (default true)' },
        },
        required: ['json', 'caseMode'],
      },
      sampleArgs: { json: '{"user_id": 42, "first_name": "Ada", "meta_info": {"is_active": true}}', caseMode: 'camel', deep: true },
      execute: async args => {
        const { convertJsonKeys } = await import('../json-converter/json-converter.util');
        const parsed = JSON.parse(String(args['json'] ?? ''));
        const caseMode = (args['caseMode'] as CaseMode) || 'camel';
        const res = convertJsonKeys(parsed, {
          caseMode,
          deep: args['deep'] !== false,
          acronymMode: 'preserve',
          ignoreKeys: [],
        });
        return okText({ renamedCount: res.renamedCount, totalKeys: res.totalKeys, outputJson: res.outputJson });
      },
    },
    {
      name: 'devtools_json_to_models',
      title: 'JSON → TypeScript / C# Models',
      description: 'Generate strongly typed TypeScript interfaces or C# classes/records from a JSON payload.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          json: { type: 'string', description: 'Sample JSON payload' },
          language: { type: 'string', enum: ['typescript', 'csharp'], description: 'Target language' },
          rootName: { type: 'string', description: 'Root type name (default RootModel)' },
        },
        required: ['json', 'language'],
      },
      sampleArgs: { json: '{"orderId": 101, "customerEmail": "ada@example.com", "paid": true}', language: 'typescript', rootName: 'OrderDto' },
      execute: async args => {
        const { generateCSharp, generateTypeScript } = await import('../json-models/models-gen.util');
        const parsed = JSON.parse(String(args['json'] ?? ''));
        const rootName = String(args['rootName'] ?? 'RootModel') || 'RootModel';
        const lang = args['language'] === 'csharp' ? 'csharp' : 'typescript';
        const code = lang === 'csharp'
          ? generateCSharp(parsed, rootName, '', { useRecord: true, jsonAttr: 'stj' })
          : generateTypeScript(parsed, rootName, false);
        return okText(code);
      },
    },
    {
      name: 'devtools_sql_format',
      title: 'SQL Formatter & Linter',
      description: 'Format SQL queries consistently and return style/index lint warnings.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          sql: { type: 'string', description: 'SQL query or DDL script' },
          keywordCase: { type: 'string', enum: ['upper', 'lower', 'preserve'] },
          dialect: { type: 'string', enum: ['tsql', 'postgres', 'mysql', 'oracle', 'sqlite'] },
        },
        required: ['sql'],
      },
      sampleArgs: { sql: 'select id,name from users with (nolock) where year(created_at) = 2026', keywordCase: 'upper', dialect: 'tsql' },
      execute: async args => {
        const { formatSql, lintSql } = await import('../sql-tools/sql-formatter.util');
        const sql = String(args['sql'] ?? '');
        const keywordCase = (args['keywordCase'] as 'upper' | 'lower' | 'preserve') || 'upper';
        const dialect = String(args['dialect'] ?? 'tsql');
        const formatted = formatSql(sql, { keywordCase, indent: '2' });
        const warnings = lintSql(formatted, dialect);
        return okText({ formatted, warnings });
      },
    },
    {
      name: 'devtools_sql_query_json',
      title: 'In-Browser SQL Query on JSON/CSV',
      description: 'Mount JSON or CSV datasets as SQL tables and execute SELECT / JOIN / GROUP BY / ORDER BY queries offline.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          tableName: { type: 'string', description: 'Table name for the dataset (default data)' },
          data: { type: 'string', description: 'JSON array or CSV string' },
          sql: { type: 'string', description: 'SQL query to run against the mounted table' },
        },
        required: ['data', 'sql'],
      },
      sampleArgs: {
        tableName: 'orders',
        data: '[{"id":1,"tier":"pro","total":120},{"id":2,"tier":"pro","total":80},{"id":3,"tier":"free","total":15}]',
        sql: 'SELECT tier, COUNT(*) AS cnt, SUM(total) AS revenue FROM orders GROUP BY tier ORDER BY revenue DESC;',
      },
      execute: async args => {
        const { executeSqlBatch, mountDataAsTable } = await import('../sql-playground/sql-engine.util');
        const tbl = mountDataAsTable(String(args['tableName'] ?? 'data'), String(args['data'] ?? ''));
        const res = executeSqlBatch(String(args['sql'] ?? ''), [tbl]);
        if (res.error) return errText(res.error);
        return okText({
          message: res.lastResult?.message ?? 'OK',
          columns: res.lastResult?.columns ?? [],
          rows: res.lastResult?.rows ?? [],
          planSteps: res.lastResult?.planSteps ?? [],
        });
      },
    },
    {
      name: 'devtools_ddl_to_models',
      title: 'SQL DDL → Models Converter',
      description: 'Convert SQL CREATE TABLE DDL into C#, EF Core DbContext, TypeScript, Java JPA, or sample JSON.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          ddl: { type: 'string', description: 'SQL CREATE TABLE statement' },
          target: {
            type: 'string',
            enum: ['csharp', 'csharp-record', 'efcore-dbcontext', 'typescript', 'java-jpa', 'java-record', 'json'],
          },
          namespace: { type: 'string', description: 'Optional C# namespace or Java package' },
        },
        required: ['ddl', 'target'],
      },
      sampleArgs: {
        ddl: 'CREATE TABLE Products (Id INT PRIMARY KEY, Title NVARCHAR(120) NOT NULL, Price DECIMAL(18,2) NOT NULL);',
        target: 'typescript',
      },
      execute: async args => {
        const { ddlToModel } = await import('../sql-tools/sql-ddl-model/sql-ddl-model.util');
        const target = (args['target'] as DdlTargetMode) || 'typescript';
        const ns = String(args['namespace'] ?? 'MyApp.Models');
        return okText(ddlToModel(String(args['ddl'] ?? ''), target, ns, { efAnnotations: true }));
      },
    },
    {
      name: 'devtools_fullstack_slice',
      title: 'Full-Stack Slice Scaffolder',
      description: 'Generate an 11-file SQL + .NET + Angular + .http feature slice from one SQL DDL, JSON payload, or C# DTO.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          input: { type: 'string', description: 'SQL CREATE TABLE, JSON sample, or C# DTO' },
          dialect: { type: 'string', enum: ['postgres', 'tsql', 'mysql', 'oracle'] },
          apiStyle: { type: 'string', enum: ['minimal', 'controller'] },
        },
        required: ['input'],
      },
      sampleArgs: {
        input: 'CREATE TABLE Invoices (Id INT PRIMARY KEY, CustomerEmail NVARCHAR(120) NOT NULL, Amount DECIMAL(18,2) NOT NULL);',
        dialect: 'postgres',
        apiStyle: 'minimal',
      },
      execute: async args => {
        const { generateFullStackSlice } = await import('../fullstack-slice/fullstack-slice.util');
        const slice = generateFullStackSlice(String(args['input'] ?? ''), {
          dialect: (args['dialect'] as 'postgres' | 'tsql' | 'mysql' | 'oracle') || 'postgres',
          apiStyle: args['apiStyle'] === 'controller' ? 'controller' : 'minimal',
        });
        return okText(slice);
      },
    },
    {
      name: 'devtools_yaml_json',
      title: 'YAML ↔ JSON Converter',
      description: 'Convert cleanly between YAML configuration and formatted JSON.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          input: { type: 'string', description: 'YAML or JSON input' },
          direction: { type: 'string', enum: ['yaml-to-json', 'json-to-yaml'] },
        },
        required: ['input', 'direction'],
      },
      sampleArgs: { input: 'service: auth\nport: 8080\ntags:\n  - api\n  - edge', direction: 'yaml-to-json' },
      execute: async args => {
        const { jsonToYaml, yamlToJson } = await import('../yaml-converter/yaml.util');
        const input = String(args['input'] ?? '');
        const out = args['direction'] === 'json-to-yaml' ? jsonToYaml(input, 2) : yamlToJson(input, 2);
        return okText(out);
      },
    },
    {
      name: 'devtools_list_catalog',
      title: 'List Available Dev Tools',
      description: 'Return all registered browser-local tools in Dev Tools with routes, categories, and capabilities.',
      readOnly: true,
      inputSchema: { type: 'object', properties: { group: { type: 'string' } } },
      sampleArgs: {},
      execute: args => {
        const grp = String(args['group'] ?? '').trim().toLowerCase();
        const items = TOOL_CATALOG
          .filter(t => !grp || t.group === grp)
          .map(t => ({ path: t.path, label: t.label, category: t.category, summary: t.summary }));
        return okText(items);
      },
    },
    {
      name: 'devtools_open_tool',
      title: 'Open Tool with Payload',
      description: 'Navigate the active Dev Tools UI tab to a specific tool route pre-loaded with an optional payload.',
      readOnly: false,
      inputSchema: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Tool route path (e.g. xray, converter, diff, sql-playground, war-room)' },
          payload: { type: 'string', description: 'Optional payload to pre-fill in the target tool' },
        },
        required: ['path'],
      },
      sampleArgs: { path: 'xray', payload: '{"hello":"world"}' },
      execute: args => {
        const path = String(args['path'] ?? 'tools').replace(/^\/+/, '');
        const payload = String(args['payload'] ?? '');
        this.handoff.send(path, payload);
        return okText({ navigatedTo: `/${path}`, payloadLength: payload.length });
      },
    },
    {
      name: 'devtools_json_clean_repair',
      title: 'Clean, Sort & Repair Relaxed JSON',
      description: 'Auto-repair JSON5 comments/trailing commas, strip null/empty values, sort keys, and format or minify.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          input: { type: 'string', description: 'JSON or relaxed JSON5/JSONC string' },
          stripEmpty: { type: 'boolean', description: 'Strip nulls, empty strings, and empty {} / [] (default true)' },
          sortKeys: { type: 'boolean', description: 'Sort object keys alphabetically (default false)' },
          minify: { type: 'boolean', description: 'Minify output instead of indenting (default false)' },
        },
        required: ['input'],
      },
      sampleArgs: {
        input: '{ // comment\n  user_id: 1, note: "", obsolete: null, meta: { b: 2, a: 1, }, }',
        stripEmpty: true,
        sortKeys: true,
        minify: false,
      },
      execute: async args => {
        const { sortKeysDeep, tryFixRelaxedJson } = await import('../shared/text-metrics.util');
        const raw = String(args['input'] ?? '');
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          const fixed = tryFixRelaxedJson(raw);
          if (!fixed) return errText('Input is not valid JSON and could not be auto-repaired.');
          parsed = JSON.parse(fixed);
        }
        const strip = (val: unknown): unknown => {
          if (Array.isArray(val)) {
            return val
              .map(strip)
              .filter(v => !(v === null || v === '' || v === undefined || (Array.isArray(v) && v.length === 0) || (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0)));
          }
          if (val && typeof val === 'object') {
            const out: Record<string, unknown> = {};
            for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
              const c = strip(v);
              if (c === null || c === '' || c === undefined) continue;
              if (Array.isArray(c) && c.length === 0) continue;
              if (c && typeof c === 'object' && !Array.isArray(c) && Object.keys(c).length === 0) continue;
              out[k] = c;
            }
            return out;
          }
          return val;
        };
        let next = args['stripEmpty'] !== false ? strip(parsed) : parsed;
        if (args['sortKeys']) next = sortKeysDeep(next);
        return okText(args['minify'] ? JSON.stringify(next) : JSON.stringify(next, null, 2));
      },
    },
    {
      name: 'devtools_jsonpath_query',
      title: 'JSONPath Query Evaluator',
      description: 'Evaluate a JSONPath expression against a JSON payload and return matched values and paths.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          json: { type: 'string', description: 'JSON payload string' },
          expression: { type: 'string', description: 'JSONPath expression (e.g. $.items[*].name)' },
        },
        required: ['json', 'expression'],
      },
      sampleArgs: {
        json: '{"items":[{"id":1,"name":"Alpha","active":true},{"id":2,"name":"Beta","active":false}]}',
        expression: '$.items[?(@.active==true)].name',
      },
      execute: async args => {
        const { evaluateJsonPath } = await import('../jsonpath/jsonpath.util');
        const parsed = JSON.parse(String(args['json'] ?? ''));
        const res = evaluateJsonPath(parsed, String(args['expression'] ?? '$'));
        return okText(res);
      },
    },
    {
      name: 'devtools_schema_validate_infer',
      title: 'JSON Schema Validate / Infer',
      description: 'Validate JSON against a JSON Schema (Draft-07 / 2020-12) or infer a starter schema when schema is omitted.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          json: { type: 'string', description: 'JSON payload to validate or infer from' },
          schema: { type: 'string', description: 'Optional JSON Schema string; omit to infer a schema' },
          title: { type: 'string', description: 'Root schema title when inferring' },
        },
        required: ['json'],
      },
      sampleArgs: {
        json: '{"id":101,"email":"ada@example.com","roles":["admin"]}',
      },
      execute: async args => {
        const { inferJsonSchema, validateAgainstSchema } = await import('../json-schema/json-schema.util');
        const parsed = JSON.parse(String(args['json'] ?? ''));
        const schemaRaw = String(args['schema'] ?? '').trim();
        if (!schemaRaw) {
          return okText(inferJsonSchema(parsed, String(args['title'] ?? 'Root') || 'Root'));
        }
        const schemaObj = JSON.parse(schemaRaw) as Record<string, unknown>;
        const errors = validateAgainstSchema(parsed, schemaObj);
        return okText({ valid: errors.length === 0, errors });
      },
    },
    {
      name: 'devtools_contract_diff',
      title: 'Contract Diff Auditor (v1 → v2)',
      description: 'Compare v1 vs v2 OpenAPI, JSON Schema, SQL DDL, or JSON contracts for breaking changes, SemVer bump, and migrations.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          v1: { type: 'string', description: 'Baseline v1 contract (OpenAPI, JSON Schema, SQL DDL, or JSON)' },
          v2: { type: 'string', description: 'Target v2 contract' },
          baseVersion: { type: 'string', description: 'Current SemVer (default 1.0.0)' },
        },
        required: ['v1', 'v2'],
      },
      sampleArgs: {
        v1: 'CREATE TABLE Users (Id INT PRIMARY KEY, Email NVARCHAR(120) NOT NULL);',
        v2: 'CREATE TABLE Users (Id BIGINT PRIMARY KEY, Email NVARCHAR(120) NOT NULL, Role NVARCHAR(40));',
        baseVersion: '1.2.0',
      },
      execute: async args => {
        const { auditContractDiff } = await import('../contract-diff/contract-diff.util');
        const report = auditContractDiff({
          v1: String(args['v1'] ?? ''),
          v2: String(args['v2'] ?? ''),
          baseVersion: String(args['baseVersion'] ?? '1.0.0'),
        });
        return okText(report);
      },
    },
    {
      name: 'devtools_data_shield_scrub',
      title: 'PII Scrubber & Anonymizer',
      description: 'Detect and deterministically mask/pseudonymize PII (email, phone, SSN, card, JWT, IP) across JSON, CSV, SQL, or logs.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          input: { type: 'string', description: 'JSON, CSV, SQL INSERT, or log text' },
          strategy: { type: 'string', enum: ['pseudonymize', 'redact', 'partial', 'synthetic', 'keep'] },
        },
        required: ['input'],
      },
      sampleArgs: {
        input: '{"user":"Ada","email":"ada@example.com","ssn":"123-45-6789","ip":"203.0.113.19"}',
        strategy: 'pseudonymize',
      },
      execute: async args => {
        const { scrubPayload } = await import('../data-shield/data-shield.util');
        const report = scrubPayload({
          input: String(args['input'] ?? ''),
          format: 'auto',
          defaultStrategy: (args['strategy'] as 'pseudonymize' | 'redact' | 'partial' | 'synthetic' | 'keep') || 'pseudonymize',
        });
        return okText({
          detectedFormat: report.detectedFormat,
          totalHits: report.totalHits,
          maskedHits: report.maskedHits,
          privacyScore: report.privacyScore,
          sanitizedOutput: report.sanitizedOutput,
        });
      },
    },
    {
      name: 'devtools_sql_advisor_audit',
      title: 'SQL Index Advisor & Proc Linter',
      description: 'Audit SQL queries and stored procedures against CREATE TABLE DDL for missing indexes, SARGability, and SQL injection risks.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          sql: { type: 'string', description: 'SQL query or stored procedure' },
          ddl: { type: 'string', description: 'Optional CREATE TABLE DDL context' },
          dialect: { type: 'string', enum: ['tsql', 'postgres', 'mysql', 'sqlite'] },
        },
        required: ['sql'],
      },
      sampleArgs: {
        ddl: 'CREATE TABLE Orders (Id INT PRIMARY KEY, CustomerId INT NOT NULL, CreatedAt DATETIME2);',
        sql: 'SELECT * FROM Orders WHERE YEAR(CreatedAt) = 2026 AND CustomerId = 42 ORDER BY CreatedAt DESC;',
        dialect: 'tsql',
      },
      execute: async args => {
        const { analyzeSqlAdvisor } = await import('../sql-advisor/sql-advisor.util');
        const report = analyzeSqlAdvisor({
          sql: String(args['sql'] ?? ''),
          ddl: String(args['ddl'] ?? ''),
          dialect: (args['dialect'] as 'tsql' | 'postgres' | 'mysql' | 'sqlite') || 'tsql',
        });
        return okText(report);
      },
    },
    {
      name: 'devtools_svg_optimize',
      title: 'SVG AST Optimizer & XSS Sanitizer',
      description: 'Strip editor metadata, compact path coordinates, sanitize XSS vectors, and report byte savings on SVG markup.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          svg: { type: 'string', description: 'Raw SVG markup' },
          prettify: { type: 'boolean', description: 'Format output cleanly instead of minifying' },
        },
        required: ['svg'],
      },
      sampleArgs: {
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><!-- Figma --><g><path d="M 4.000 12.000 L 20.000 12.000" stroke="#000000" stroke-width="2"/></g></svg>',
        prettify: false,
      },
      execute: async args => {
        const { optimizeSvg } = await import('../svg-optimizer/svg-optimizer.util');
        const res = optimizeSvg(String(args['svg'] ?? ''), {
          sanitizeXss: true,
          prettify: Boolean(args['prettify']),
        });
        return okText({
          beforeBytes: res.beforeBytes,
          afterBytes: res.afterBytes,
          savedPercent: res.savedPercent,
          securityIssuesFixed: res.stats.securityIssuesFixed,
          optimizedSvg: res.optimized,
        });
      },
    },
    {
      name: 'devtools_jwt_inspect',
      title: 'JWT Decoder & Signature Verifier',
      description: 'Decode JWT header/payload claims offline and optionally verify HS/RS/ES signatures against a secret, PEM, or JWK.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          token: { type: 'string', description: 'JWT token string' },
          keyOrSecret: { type: 'string', description: 'Optional HMAC secret, PEM public key, or JWK JSON' },
        },
        required: ['token'],
      },
      sampleArgs: {
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfMSIsInJvbGUiOiJhZG1pbiJ9.sig',
      },
      execute: async args => {
        const { fromBase64Url, verifyJwtToken } = await import('../jwt/jwt.util');
        const token = String(args['token'] ?? '').trim();
        const parts = token.split('.');
        if (parts.length < 2) return errText('Invalid JWT format (expected header.payload.signature).');
        const header = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0])));
        const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1])));
        const secret = String(args['keyOrSecret'] ?? '').trim();
        const verification = secret ? await verifyJwtToken(token, secret) : 'not-checked';
        return okText({ header, payload, verification });
      },
    },
    {
      name: 'devtools_encode_decode',
      title: 'Encode / Decode (Base64, URL, HTML, Hex)',
      description: 'Encode or decode UTF-8 payloads using Base64, Base64URL, URI component, HTML Entities, or Hex.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          input: { type: 'string', description: 'Text to encode or decode' },
          codec: { type: 'string', enum: ['base64', 'base64url', 'url', 'html', 'hex'] },
          direction: { type: 'string', enum: ['encode', 'decode'] },
        },
        required: ['input', 'codec', 'direction'],
      },
      sampleArgs: { input: 'Hello Dev Tools!', codec: 'base64', direction: 'encode' },
      execute: async args => {
        const codecs = await import('../encode-hub/codecs.util');
        const input = String(args['input'] ?? '');
        const codec = String(args['codec'] ?? 'base64');
        const dir = args['direction'] === 'decode' ? 'decode' : 'encode';
        switch (codec) {
          case 'base64':
            return okText(dir === 'encode' ? codecs.encodeBase64(input, false) : codecs.decodeBase64(input));
          case 'base64url':
            return okText(dir === 'encode' ? codecs.encodeBase64(input, true) : codecs.decodeBase64(input));
          case 'url':
            return okText(dir === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input));
          case 'html':
            return okText(dir === 'encode' ? codecs.encodeHtmlEntities(input) : codecs.decodeHtmlEntities(input));
          case 'hex':
            return okText(dir === 'encode' ? codecs.encodeHex(input) : codecs.decodeHex(input));
          default:
            return errText(`Unsupported codec "${codec}".`);
        }
      },
    },
    {
      name: 'devtools_run_node_pipeline',
      title: 'Run Visual Node Pipeline Preset',
      description: 'Execute a built-in Visual Node Pipeline preset (optionally overriding the source input) and return all node outputs.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        properties: {
          presetId: {
            type: 'string',
            enum: ['api-fanout', 'log-jwt-yaml', 'csv-sql-pipeline', 'pii-safe-export'],
            description: 'Built-in pipeline preset ID',
          },
          inputOverride: { type: 'string', description: 'Optional payload to inject into source-input' },
        },
        required: ['presetId'],
      },
      sampleArgs: { presetId: 'pii-safe-export' },
      execute: async args => {
        const { BUILTIN_GRAPH_PRESETS, executePipelineGraphAsync } = await import('../node-pipeline/node-pipeline.util');
        const presetId = String(args['presetId'] ?? 'api-fanout');
        const preset = BUILTIN_GRAPH_PRESETS.find(p => p.id === presetId);
        if (!preset) return errText(`Unknown pipeline preset "${presetId}".`);
        const cloned = {
          nodes: preset.graph.nodes.map(n => ({ ...n, config: { ...n.config } })),
          edges: preset.graph.edges.map(e => ({ ...e })),
        };
        if (typeof args['inputOverride'] === 'string' && args['inputOverride'].trim()) {
          const src = cloned.nodes.find(n => n.defId === 'source-input');
          if (src) src.config['text'] = args['inputOverride'];
        }
        const res = await executePipelineGraphAsync(cloned);
        return okText(res);
      },
    },
  ];

  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.nativeApiAvailable.set(this.detectNativeModelContext());
    if (this.enabled()) {
      this.registerAll();
    }
  }

  setEnabled(next: boolean): void {
    this.enabled.set(next);
    try {
      getSafeStorage()?.setItem(WEBMCP_ENABLED_KEY, String(next));
    } catch {
      // Ignore storage error
    }
    if (next) this.registerAll();
    else this.unregisterAll();
  }

  async invokeTool(name: string, args: Record<string, unknown>): Promise<WebMcpCallResult> {
    const def = this.tools.find(t => t.name === name);
    if (!def) return errText(`Unknown WebMCP tool "${name}"`);

    const t0 = Date.now();
    try {
      const res = await def.execute(args ?? {});
      this.recordLog(name, args, !res.isError, Date.now() - t0, res.content[0]?.text ?? '');
      return res;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Tool execution error';
      this.recordLog(name, args, false, Date.now() - t0, msg);
      return errText(msg);
    }
  }

  buildMcpManifestJson(): string {
    return JSON.stringify(
      {
        protocol: 'webmcp/1.0',
        name: 'dev-tools-browser-workbench',
        runtime: '100% browser-local (zero external server)',
        tools: this.tools.map(t => ({
          name: t.name,
          title: t.title,
          description: t.description,
          annotations: { readOnlyHint: t.readOnly },
          inputSchema: t.inputSchema,
        })),
      },
      null,
      2
    );
  }

  registerAll(): void {
    this.nativeApiAvailable.set(this.detectNativeModelContext());
    const mc = this.getModelContext();

    if (mc?.registerTool) {
      for (const tool of this.tools) {
        try {
          mc.unregisterTool?.(tool.name);
          mc.registerTool({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema,
            annotations: { readOnlyHint: tool.readOnly },
            execute: args => this.invokeTool(tool.name, args),
          });
        } catch {
          // Ignore duplicate/unsupported registration errors
        }
      }
    } else if (mc?.provideContext) {
      try {
        mc.provideContext({
          tools: this.tools.map(tool => ({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema,
            annotations: { readOnlyHint: tool.readOnly },
            execute: (args: Record<string, unknown>) => this.invokeTool(tool.name, args),
          })),
        });
      } catch {
        // Ignore
      }
    }

    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>)['__devToolsMcp'] = {
        protocol: 'webmcp/1.0',
        listTools: () => this.tools.map(t => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })),
        callTool: (name: string, args: Record<string, unknown> = {}) => this.invokeTool(name, args),
      };
    }

    this.registeredNames.set(this.tools.map(t => t.name));
  }

  unregisterAll(): void {
    const mc = this.getModelContext();
    if (mc?.unregisterTool) {
      for (const tool of this.tools) {
        try { mc.unregisterTool(tool.name); } catch {}
      }
    } else if (mc?.clearContext) {
      try { mc.clearContext(); } catch {}
    }

    if (typeof window !== 'undefined') {
      delete (window as unknown as Record<string, unknown>)['__devToolsMcp'];
    }
    this.registeredNames.set([]);
  }

  private recordLog(
    toolName: string,
    args: Record<string, unknown>,
    ok: boolean,
    durationMs: number,
    resultText: string
  ): void {
    const argsStr = JSON.stringify(args);
    const entry: WebMcpCallLogEntry = {
      id: ++this.callSeq,
      toolName,
      argsPreview: argsStr.length > 90 ? `${argsStr.slice(0, 87)}...` : argsStr,
      ok,
      durationMs,
      timestamp: new Date().toLocaleTimeString(),
      resultPreview: resultText.length > 140 ? `${resultText.slice(0, 137)}...` : resultText,
    };
    this.callLogs.update(list => [entry, ...list].slice(0, 50));
  }

  private detectNativeModelContext(): boolean {
    return typeof navigator !== 'undefined' && Boolean((navigator as unknown as { modelContext?: unknown }).modelContext);
  }

  private getModelContext(): NavigatorModelContextLike | null {
    if (typeof navigator === 'undefined') return null;
    return ((navigator as unknown as { modelContext?: NavigatorModelContextLike }).modelContext) ?? null;
  }

  private readEnabledPref(): boolean {
    try {
      return getSafeStorage()?.getItem(WEBMCP_ENABLED_KEY) !== 'false';
    } catch {
      return true;
    }
  }
}
