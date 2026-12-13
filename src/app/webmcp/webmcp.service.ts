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
