import { generateCSharp, generateTypeScript } from '../json-models/models-gen.util';
import { inferJsonSchema } from '../json-schema/json-schema.util';
import { yamlToJson } from '../yaml-converter/yaml.util';

export type MockHttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type MockExportTarget = 'msw' | 'angular-interceptor' | 'express' | 'dotnet-minimal' | 'openapi';

export interface RouteTraceMeta {
  startedAt: string;
  offsetMs: number;
  durationMs: number;
  sizeBytes: number;
  originalUrl: string;
  mimeType: string;
  isSlow: boolean;
}

export interface MockApiRoute {
  id: string;
  method: MockHttpMethod;
  pathTemplate: string;
  summary: string;
  status: number;
  delayMs: number;
  failRatePct: number;
  enabled: boolean;
  reqHeaders: Record<string, string>;
  resHeaders: Record<string, string>;
  requestSample: string;
  responseBody: string;
  traceMeta?: RouteTraceMeta;
}

export interface MockSimulationRequest {
  method: MockHttpMethod;
  url: string;
  body?: string;
}

export interface MockSimulationResult {
  matched: boolean;
  routeId?: string;
  method: MockHttpMethod;
  url: string;
  status: number;
  latencyMs: number;
  headers: Record<string, string>;
  body: string;
  params: Record<string, string>;
  simulatedError: boolean;
  timestamp: string;
}

export interface InferredRouteContracts {
  rootName: string;
  typeScript: string;
  csharp: string;
  jsonSchema: string;
  validJson: boolean;
}

export interface HarParseResult {
  routes: MockApiRoute[];
  totalDurationMs: number;
  totalBytes: number;
  entryCount: number;
  filteredOutCount: number;
}

export interface MockApiPreset {
  id: string;
  name: string;
  kind: 'har' | 'openapi';
  description: string;
  rawInput: string;
}

const STATIC_EXT_RE = /\.(?:css|js|mjs|map|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|eot)(?:$|\?)/i;

function normalizeHttpMethod(raw: unknown): MockHttpMethod {
  const upper = String(raw || 'GET').toUpperCase();
  if (upper === 'POST' || upper === 'PUT' || upper === 'PATCH' || upper === 'DELETE') return upper;
  return 'GET';
}

/** Normalizes dynamic numeric or UUID path segments into parameterized `{id}` templates. */
export function normalizePathTemplate(pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const parts = clean.split('/').map(seg => {
    if (!seg) return '';
    if (/^\d+$/.test(seg)) return '{id}';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)) return '{id}';
    return seg;
  });
  return parts.join('/') || '/';
}

function tryPrettyJson(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  try {
    return JSON.stringify(JSON.parse(t), null, 2);
  } catch {
    return raw;
  }
}

function toRecordFromHarHeaders(list: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!Array.isArray(list)) return out;
  for (const h of list) {
    if (!h || typeof h !== 'object') continue;
    const name = String((h as Record<string, unknown>)['name'] ?? '').trim();
    const val = String((h as Record<string, unknown>)['value'] ?? '');
    if (!name || name.startsWith(':')) continue;
    out[name] = val;
  }
  return out;
}

/** Parses Chrome/Edge/Firefox HAR 1.2 JSON into normalized routes + waterfall timings. */
export function parseHarToMockRoutes(rawHar: string, options?: { apiOnly?: boolean }): HarParseResult {
  const parsed = JSON.parse(rawHar) as { log?: { entries?: unknown[] } };
  const entries = parsed?.log?.entries;
  if (!Array.isArray(entries)) {
    throw new Error('Invalid HAR file: expected { "log": { "entries": [...] } }.');
  }

  const apiOnly = options?.apiOnly !== false;
  const rawRecords: Array<{
    method: MockHttpMethod;
    urlObj: URL;
    pathTemplate: string;
    startedMs: number;
    startedAt: string;
    durationMs: number;
    status: number;
    sizeBytes: number;
    mimeType: string;
    reqHeaders: Record<string, string>;
    resHeaders: Record<string, string>;
    reqText: string;
    resText: string;
  }> = [];

  let filteredOutCount = 0;

  for (const rawEntry of entries) {
    if (!rawEntry || typeof rawEntry !== 'object') continue;
    const e = rawEntry as Record<string, any>;
    const req = e['request'] ?? {};
    const res = e['response'] ?? {};
    const urlStr = String(req['url'] ?? '');
    let urlObj: URL;
    try {
      urlObj = new URL(urlStr, 'https://api.example.com');
    } catch {
      continue;
    }

    const mimeType = String(res['content']?.['mimeType'] ?? '').toLowerCase();
    const resourceType = String(e['_resourceType'] ?? '').toLowerCase();
    const isStatic =
      STATIC_EXT_RE.test(urlObj.pathname) ||
      (resourceType && !['xhr', 'fetch', 'other', 'document'].includes(resourceType) && !mimeType.includes('json'));

    if (apiOnly && isStatic) {
      filteredOutCount++;
      continue;
    }

    const startedAt = String(e['startedDateTime'] ?? new Date().toISOString());
    const startedMs = Date.parse(startedAt) || 0;
    const durationMs = Math.max(1, Math.round(Number(e['time'] ?? 45)));
    const status = Number(res['status'] ?? 200) || 200;
    const resText = String(res['content']?.['text'] ?? '');
    const reqText = String(req['postData']?.['text'] ?? '');
    const sizeBytes = Math.max(
      Number(res['content']?.['size'] ?? 0),
      new TextEncoder().encode(resText).length
    );

    rawRecords.push({
      method: normalizeHttpMethod(req['method']),
      urlObj,
      pathTemplate: normalizePathTemplate(urlObj.pathname),
      startedMs,
      startedAt,
      durationMs,
      status,
      sizeBytes,
      mimeType,
      reqHeaders: toRecordFromHarHeaders(req['headers']),
      resHeaders: toRecordFromHarHeaders(res['headers']),
      reqText: tryPrettyJson(reqText),
      resText: tryPrettyJson(resText) || JSON.stringify({ ok: true }, null, 2),
    });
  }

  const minStart = rawRecords.length > 0 ? Math.min(...rawRecords.map(r => r.startedMs)) : 0;
  let maxEndOffset = 100;
  let totalBytes = 0;

  const routes: MockApiRoute[] = rawRecords.map((r, idx) => {
    const offsetMs = Math.max(0, Math.round(r.startedMs - minStart));
    const endOffset = offsetMs + r.durationMs;
    if (endOffset > maxEndOffset) maxEndOffset = endOffset;
    totalBytes += r.sizeBytes;

    return {
      id: `har_${idx + 1}`,
      method: r.method,
      pathTemplate: r.pathTemplate,
      summary: `${r.method} ${r.pathTemplate}`,
      status: r.status,
      delayMs: r.durationMs,
      failRatePct: 0,
      enabled: true,
      reqHeaders: r.reqHeaders,
      resHeaders: {
        'Content-Type': r.mimeType.includes('json') || !r.mimeType ? 'application/json' : r.mimeType,
        ...r.resHeaders,
      },
      requestSample: r.reqText,
      responseBody: r.resText,
      traceMeta: {
        startedAt: r.startedAt,
        offsetMs,
        durationMs: r.durationMs,
        sizeBytes: r.sizeBytes,
        originalUrl: r.urlObj.pathname + r.urlObj.search,
        mimeType: r.mimeType || 'application/json',
        isSlow: r.durationMs >= 400,
      },
    };
  });

  return {
    routes,
    totalDurationMs: maxEndOffset,
    totalBytes,
    entryCount: routes.length,
    filteredOutCount,
  };
}

function resolveSchemaRef(schema: unknown, rootSpec: Record<string, any>, seen = new Set<string>()): Record<string, any> {
  if (!schema || typeof schema !== 'object') return {};
  const s = schema as Record<string, any>;
  if (typeof s['$ref'] === 'string') {
    const refPath = s['$ref'].replace(/^#\//, '').split('/');
    if (seen.has(s['$ref'])) return {};
    seen.add(s['$ref']);
    let cur: any = rootSpec;
    for (const part of refPath) {
      cur = cur?.[part];
    }
    return resolveSchemaRef(cur, rootSpec, seen);
  }
  return s;
}

function synthesizeSampleFromOpenApiSchema(schema: unknown, rootSpec: Record<string, any>, depth = 0): unknown {
  if (depth > 4) return {};
  const s = resolveSchemaRef(schema, rootSpec);
  if (s['example'] !== undefined) return s['example'];
  if (Array.isArray(s['enum']) && s['enum'].length > 0) return s['enum'][0];

  const type = s['type'] ?? (s['properties'] ? 'object' : s['items'] ? 'array' : 'string');
  if (type === 'object') {
    const out: Record<string, unknown> = {};
    const props = (s['properties'] ?? {}) as Record<string, any>;
    for (const [k, v] of Object.entries(props)) {
      out[k] = synthesizeSampleFromOpenApiSchema(v, rootSpec, depth + 1);
    }
    return out;
  }
  if (type === 'array') {
    return [synthesizeSampleFromOpenApiSchema(s['items'], rootSpec, depth + 1)];
  }
  if (type === 'integer' || type === 'number') return 100;
  if (type === 'boolean') return true;
  if (s['format'] === 'uuid') return '550e8400-e29b-41d4-a716-446655440000';
  if (s['format'] === 'email') return 'user@example.com';
  if (s['format'] === 'date-time') return '2026-12-13T10:00:00Z';
  return 'sample';
}

/** Imports an OpenAPI 3.x (JSON or YAML) spec or a cURL snippet into editable MockApiRoute entries. */
export function importOpenApiOrCurlToRoutes(raw: string): MockApiRoute[] {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Provide OpenAPI JSON/YAML or a cURL command.');

  if (/^curl\s+/i.test(trimmed)) {
    const methodMatch = trimmed.match(/(?:-X|--request)\s+['"]?(GET|POST|PUT|PATCH|DELETE)['"]?/i);
    const urlMatch = trimmed.match(/['"]?(https?:\/\/[^\s'"]+|\/[^\s'"]+)['"]?/i);
    const bodyMatch = trimmed.match(/(?:-d|--data(?:-raw)?)\s+(['"])([\s\S]*?)\1/);
    const urlStr = urlMatch?.[1] ?? '/api/mock-endpoint';
    let urlObj: URL;
    try {
      urlObj = new URL(urlStr, 'https://api.example.com');
    } catch {
      urlObj = new URL('https://api.example.com/api/mock-endpoint');
    }
    const method = normalizeHttpMethod(methodMatch?.[1] ?? (bodyMatch ? 'POST' : 'GET'));
    const pathTemplate = normalizePathTemplate(urlObj.pathname);
    return [
      {
        id: 'curl_1',
        method,
        pathTemplate,
        summary: `Imported cURL ${method} ${pathTemplate}`,
        status: method === 'POST' ? 201 : 200,
        delayMs: 60,
        failRatePct: 0,
        enabled: true,
        reqHeaders: { 'Content-Type': 'application/json' },
        resHeaders: { 'Content-Type': 'application/json' },
        requestSample: tryPrettyJson(bodyMatch?.[2] ?? ''),
        responseBody: JSON.stringify({ status: 'ok', path: pathTemplate, received: '{{now}}' }, null, 2),
      },
    ];
  }

  const spec = (trimmed.startsWith('{') ? JSON.parse(trimmed) : JSON.parse(yamlToJson(trimmed))) as Record<string, any>;
  if (!spec || typeof spec !== 'object' || !spec['paths']) {
    throw new Error('OpenAPI spec must include a "paths" object.');
  }

  const routes: MockApiRoute[] = [];
  let idx = 0;
  for (const [pathStr, pathItem] of Object.entries(spec['paths'] as Record<string, any>)) {
    if (!pathItem || typeof pathItem !== 'object') continue;
    for (const m of ['get', 'post', 'put', 'patch', 'delete']) {
      const op = pathItem[m];
      if (!op) continue;
      idx++;
      const method = normalizeHttpMethod(m);
      const responses = (op['responses'] ?? {}) as Record<string, any>;
      const successStatus = Number(Object.keys(responses).find(k => /^2\d\d$/.test(k)) ?? (method === 'POST' ? 201 : 200));
      const respObj = responses[String(successStatus)] ?? responses['200'] ?? {};
      const respSchema = respObj?.['content']?.['application/json']?.['schema'];
      const respExample = respObj?.['content']?.['application/json']?.['example'];
      const sampleBody =
        respExample !== undefined
          ? JSON.stringify(respExample, null, 2)
          : respSchema
            ? JSON.stringify(synthesizeSampleFromOpenApiSchema(respSchema, spec), null, 2)
            : JSON.stringify({ ok: true, id: '{{params.id}}' }, null, 2);

      const reqSchema = op['requestBody']?.['content']?.['application/json']?.['schema'];
      const reqSample = reqSchema ? JSON.stringify(synthesizeSampleFromOpenApiSchema(reqSchema, spec), null, 2) : '';

      routes.push({
        id: `oa_${idx}`,
        method,
        pathTemplate: pathStr.startsWith('/') ? pathStr : `/${pathStr}`,
        summary: String(op['summary'] || op['operationId'] || `${method} ${pathStr}`),
        status: successStatus,
        delayMs: 80,
        failRatePct: 0,
        enabled: true,
        reqHeaders: { 'Content-Type': 'application/json' },
        resHeaders: { 'Content-Type': 'application/json' },
        requestSample: reqSample,
        responseBody: sampleBody,
      });
    }
  }

  if (routes.length === 0) {
    throw new Error('No HTTP operations found inside OpenAPI "paths".');
  }
  return routes;
}

function matchPathTemplate(template: string, actualPathname: string): { matched: boolean; params: Record<string, string>; exactScore: number } {
  const tSegs = template.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  const aSegs = actualPathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (tSegs.length !== aSegs.length) {
    return { matched: false, params: {}, exactScore: -1 };
  }

  const params: Record<string, string> = {};
  let exactScore = 0;

  for (let i = 0; i < tSegs.length; i++) {
    const t = tSegs[i];
    const a = aSegs[i];
    if (t.startsWith('{') && t.endsWith('}')) {
      params[t.slice(1, -1)] = decodeURIComponent(a);
    } else if (t.startsWith(':')) {
      params[t.slice(1)] = decodeURIComponent(a);
    } else if (t === a) {
      exactScore++;
    } else {
      return { matched: false, params: {}, exactScore: -1 };
    }
  }

  return { matched: true, params, exactScore };
}

function resolveTemplatePlaceholders(
  rawBody: string,
  ctx: {
    params: Record<string, string>;
    query: Record<string, string>;
    bodyObj: Record<string, unknown>;
    method: string;
    path: string;
    nowIso: string;
  }
): string {
  return rawBody.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, token: string) => {
    const key = token.trim();
    if (key === 'now') return ctx.nowIso;
    if (key === 'timestamp') return String(Date.now());
    if (key === 'uuid') return '550e8400-e29b-41d4-a716-446655440000';
    if (key === 'method') return ctx.method;
    if (key === 'path') return ctx.path;
    if (key.startsWith('params.')) return ctx.params[key.slice(7)] ?? '';
    if (key.startsWith('query.')) return ctx.query[key.slice(6)] ?? '';
    if (key.startsWith('body.')) {
      const val = ctx.bodyObj[key.slice(5)];
      return val === undefined || val === null ? '' : String(val);
    }
    return `{{${key}}}`;
  });
}

/** Matches an incoming HTTP request against enabled mock routes and returns a simulated response. */
export function simulateMockApiRequest(
  routes: readonly MockApiRoute[],
  request: MockSimulationRequest,
  rngValue = Math.random()
): MockSimulationResult {
  const urlObj = new URL(request.url.trim() || '/', 'https://mock.local');
  const query: Record<string, string> = {};
  urlObj.searchParams.forEach((v, k) => {
    query[k] = v;
  });

  let bodyObj: Record<string, unknown> = {};
  if (request.body?.trim()) {
    try {
      const parsed = JSON.parse(request.body);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        bodyObj = parsed as Record<string, unknown>;
      }
    } catch {
      // Non-JSON request body ignored for placeholder binding
    }
  }

  let best: { route: MockApiRoute; params: Record<string, string>; exactScore: number } | null = null;
  for (const r of routes) {
    if (!r.enabled || r.method !== request.method) continue;
    const m = matchPathTemplate(r.pathTemplate, urlObj.pathname);
    if (!m.matched) continue;
    if (!best || m.exactScore > best.exactScore) {
      best = { route: r, params: m.params, exactScore: m.exactScore };
    }
  }

  const nowIso = new Date().toISOString();
  if (!best) {
    return {
      matched: false,
      method: request.method,
      url: urlObj.pathname + urlObj.search,
      status: 404,
      latencyMs: 12,
      headers: { 'Content-Type': 'application/json', 'X-Mock-Source': 'dev-tools-simulator' },
      body: JSON.stringify(
        {
          error: 'No matching mock route enabled',
          method: request.method,
          path: urlObj.pathname,
        },
        null,
        2
      ),
      params: {},
      simulatedError: false,
      timestamp: nowIso,
    };
  }

  const { route, params } = best;
  if (route.failRatePct > 0 && rngValue * 100 < route.failRatePct) {
    return {
      matched: true,
      routeId: route.id,
      method: request.method,
      url: urlObj.pathname + urlObj.search,
      status: 503,
      latencyMs: route.delayMs,
      headers: { 'Content-Type': 'application/json', 'X-Mock-Chaos': 'injected-503' },
      body: JSON.stringify(
        {
          error: 'Simulated upstream chaos fault (503)',
          route: route.pathTemplate,
          failRatePct: route.failRatePct,
        },
        null,
        2
      ),
      params,
      simulatedError: true,
      timestamp: nowIso,
    };
  }

  const resolvedBody = resolveTemplatePlaceholders(route.responseBody, {
    params,
    query,
    bodyObj,
    method: request.method,
    path: urlObj.pathname,
    nowIso,
  });

  return {
    matched: true,
    routeId: route.id,
    method: request.method,
    url: urlObj.pathname + urlObj.search,
    status: route.status,
    latencyMs: route.delayMs,
    headers: {
      'Content-Type': 'application/json',
      'X-Mock-Source': 'dev-tools-simulator',
      ...route.resHeaders,
    },
    body: tryPrettyJson(resolvedBody),
    params,
    simulatedError: route.status >= 500,
    timestamp: nowIso,
  };
}

/** Infers JSON Schema, TypeScript interface, and C# DTO from the selected route's response or request JSON. */
export function inferMockRouteContracts(route: MockApiRoute): InferredRouteContracts {
  const cleanName =
    route.pathTemplate
      .replace(/\{[^}]+\}/g, '')
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/[^a-zA-Z0-9]+(.)?/g, (_, c: string) => (c ? c.toUpperCase() : ''))
      .replace(/^(.)/, c => c.toUpperCase()) || 'ApiResponse';

  const source = route.responseBody.trim() || route.requestSample.trim();
  try {
    const parsed = JSON.parse(source);
    return {
      rootName: cleanName,
      typeScript: generateTypeScript(parsed, cleanName),
      csharp: generateCSharp(parsed, cleanName),
      jsonSchema: JSON.stringify(inferJsonSchema(parsed, cleanName), null, 2),
      validJson: true,
    };
  } catch {
    return {
      rootName: cleanName,
      typeScript: `// Route response is not valid JSON — edit JSON body to infer TypeScript`,
      csharp: `// Route response is not valid JSON — edit JSON body to infer C# DTO`,
      jsonSchema: `// Route response is not valid JSON — edit JSON body to infer JSON Schema`,
      validJson: false,
    };
  }
}

/** Exports active mock routes into runnable MSW v2, Angular Interceptor, Express, .NET Minimal API, or OpenAPI 3.0 code. */
export function exportMockBackendCode(routes: readonly MockApiRoute[], target: MockExportTarget): string {
  const active = routes.filter(r => r.enabled);
  const list = active.length > 0 ? active : routes;

  if (target === 'msw') {
    const handlers = list
      .map(r => {
        const m = r.method.toLowerCase();
        const mswPath = r.pathTemplate.replace(/\{([^}]+)\}/g, ':$1');
        const bodyExpr = tryJsonLiteralOrString(r.responseBody);
        return `  http.${m}('${mswPath}', async () => {\n    await delay(${r.delayMs});\n    return HttpResponse.json(${bodyExpr}, { status: ${r.status} });\n  }),`;
      })
      .join('\n\n');
    return `import { delay, http, HttpResponse } from 'msw';\n\nexport const mockApiHandlers = [\n${handlers}\n];`;
  }

  if (target === 'angular-interceptor') {
    const entries = list
      .map(r => {
        const regexPattern = r.pathTemplate
          .replace(/[.*+?^${}()|[\]\\]/g, m => (m === '{' || m === '}' ? m : `\\${m}`))
          .replace(/\\\{([^}]+)\\\}|\{([^}]+)\}/g, '[^/]+');
        const bodyExpr = tryJsonLiteralOrString(r.responseBody);
        return `  if (req.method === '${r.method}' && /^${regexPattern}$/.test(path)) {\n    return of(new HttpResponse({ status: ${r.status}, body: ${bodyExpr} })).pipe(delay(${r.delayMs}));\n  }`;
      })
      .join('\n\n');
    return `import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';\nimport { delay, of } from 'rxjs';\n\nexport const mockApiInterceptor: HttpInterceptorFn = (req, next) => {\n  const path = new URL(req.url, 'http://localhost').pathname;\n\n${entries}\n\n  return next(req);\n};`;
  }

  if (target === 'express') {
    const handlers = list
      .map(r => {
        const m = r.method.toLowerCase();
        const expPath = r.pathTemplate.replace(/\{([^}]+)\}/g, ':$1');
        const bodyExpr = tryJsonLiteralOrString(r.responseBody);
        return `app.${m}('${expPath}', (req, res) => {\n  setTimeout(() => res.status(${r.status}).json(${bodyExpr}), ${r.delayMs});\n});`;
      })
      .join('\n\n');
    return `import express from 'express';\nconst app = express();\napp.use(express.json());\n\n${handlers}\n\napp.listen(3001, () => console.log('Mock server listening on http://localhost:3001'));`;
  }

  if (target === 'dotnet-minimal') {
    const mappings = list
      .map(r => {
        const mapFn = `Map${r.method.charAt(0) + r.method.slice(1).toLowerCase()}`;
        const rawJsonEscaped = JSON.stringify(r.responseBody.trim() || '{}');
        return `app.${mapFn}("${r.pathTemplate}", async () =>\n{\n    await Task.Delay(${r.delayMs});\n    return Results.Content(${rawJsonEscaped}, "application/json", statusCode: ${r.status});\n});`;
      })
      .join('\n\n');
    return `var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\n\n${mappings}\n\napp.Run();`;
  }

  // OpenAPI 3.0 JSON generated from captured/edited mock routes
  const paths: Record<string, Record<string, unknown>> = {};
  for (const r of list) {
    if (!paths[r.pathTemplate]) paths[r.pathTemplate] = {};
    let example: unknown = r.responseBody;
    try {
      example = JSON.parse(r.responseBody);
    } catch {
      // keep raw string
    }
    const pathParams = Array.from(r.pathTemplate.matchAll(/\{([^}]+)\}/g)).map(m => ({
      name: m[1],
      in: 'path',
      required: true,
      schema: { type: 'string' },
    }));
    paths[r.pathTemplate][r.method.toLowerCase()] = {
      summary: r.summary,
      ...(pathParams.length ? { parameters: pathParams } : {}),
      responses: {
        [String(r.status)]: {
          description: `Mocked ${r.status} response`,
          content: {
            'application/json': {
              example,
            },
          },
        },
      },
    };
  }
  return JSON.stringify(
    {
      openapi: '3.0.3',
      info: { title: 'Captured HAR & Mock API Studio Spec', version: '1.0.0' },
      paths,
    },
    null,
    2
  );
}

function tryJsonLiteralOrString(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw));
  } catch {
    return JSON.stringify({ raw });
  }
}

export const BUILTIN_MOCK_API_PRESETS: MockApiPreset[] = [
  {
    id: 'checkout-har',
    name: 'Checkout Trace (.har)',
    kind: 'har',
    description: 'Chrome HAR trace with list orders, parameterized /orders/{id}, slow 640ms query & 422 coupon error',
    rawInput: JSON.stringify(
      {
        log: {
          version: '1.2',
          entries: [
            {
              startedDateTime: '2026-12-13T10:00:00.000Z',
              time: 85,
              _resourceType: 'fetch',
              request: { method: 'GET', url: 'https://api.acme.dev/api/tax-rules?country=DE', headers: [{ name: 'Accept', value: 'application/json' }] },
              response: {
                status: 200,
                headers: [{ name: 'Content-Type', value: 'application/json' }],
                content: {
                  mimeType: 'application/json',
                  text: JSON.stringify({ country: 'DE', vatRate: 0.19, taxExemptEligible: true, requiredFields: ['vatNumber'] }, null, 2),
                },
              },
            },
            {
              startedDateTime: '2026-12-13T10:00:00.120Z',
              time: 640,
              _resourceType: 'fetch',
              request: { method: 'GET', url: 'https://api.acme.dev/api/orders?page=1', headers: [] },
              response: {
                status: 200,
                headers: [{ name: 'Content-Type', value: 'application/json' }],
                content: {
                  mimeType: 'application/json',
                  text: JSON.stringify({ items: [{ orderId: 1042, accountType: 'enterprise', total: 2500, currency: 'EUR' }], total: 1 }, null, 2),
                },
              },
            },
            {
              startedDateTime: '2026-12-13T10:00:00.820Z',
              time: 110,
              _resourceType: 'fetch',
              request: { method: 'GET', url: 'https://api.acme.dev/api/orders/1042', headers: [] },
              response: {
                status: 200,
                headers: [{ name: 'Content-Type', value: 'application/json' }],
                content: {
                  mimeType: 'application/json',
                  text: JSON.stringify({ orderId: '{{params.id}}', status: 'confirmed', checkedAt: '{{now}}', vatNumber: 'DE298765432' }, null, 2),
                },
              },
            },
            {
              startedDateTime: '2026-12-13T10:00:01.020Z',
              time: 52,
              _resourceType: 'fetch',
              request: {
                method: 'POST',
                url: 'https://api.acme.dev/api/coupons/validate',
                headers: [{ name: 'Content-Type', value: 'application/json' }],
                postData: { text: JSON.stringify({ code: 'EXPIRED20', accountType: 'enterprise' }) },
              },
              response: {
                status: 422,
                headers: [{ name: 'Content-Type', value: 'application/json' }],
                content: {
                  mimeType: 'application/json',
                  text: JSON.stringify({ valid: false, message: 'Promo codes are disabled for Enterprise contracts' }, null, 2),
                },
              },
            },
          ],
        },
      },
      null,
      2
    ),
  },
  {
    id: 'users-openapi',
    name: 'Users OpenAPI 3.0',
    kind: 'openapi',
    description: 'OpenAPI 3.0 spec imported into live parameterized mock routes + TypeScript/C# contracts',
    rawInput: JSON.stringify(
      {
        openapi: '3.0.3',
        info: { title: 'Identity & Access API', version: '2.1.0' },
        paths: {
          '/api/users': {
            get: {
              summary: 'List workspace users',
              responses: {
                '200': {
                  description: 'Users array',
                  content: {
                    'application/json': {
                      example: [{ id: 'usr_1', email: 'ada@analytical.io', role: 'admin', active: true }],
                    },
                  },
                },
              },
            },
            post: {
              summary: 'Invite new user',
              requestBody: {
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: { email: { type: 'string', format: 'email' }, role: { type: 'string', enum: ['admin', 'editor', 'viewer'] } },
                    },
                  },
                },
              },
              responses: {
                '201': {
                  description: 'Created',
                  content: {
                    'application/json': {
                      example: { id: '{{uuid}}', status: 'invited', createdAt: '{{now}}' },
                    },
                  },
                },
              },
            },
          },
          '/api/users/{id}': {
            get: {
              summary: 'Get user profile by ID',
              responses: {
                '200': {
                  description: 'User',
                  content: {
                    'application/json': {
                      example: { id: '{{params.id}}', email: 'ada@analytical.io', role: 'admin' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      null,
      2
    ),
  },
];
