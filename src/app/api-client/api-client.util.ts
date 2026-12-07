import { curlToCode } from '../dotnet-tools/curl-client/curl-client.util';
import { generateAngularOpenApiClient } from '../dotnet-tools/openapi-client/openapi-client.util';
import { generateSpringCode, SpringClientTarget } from '../java-tools/spring-client/spring-client.util';
import { yamlToJson } from '../yaml-converter/yaml.util';

export type ApiInputMode = 'curl' | 'openapi';
export type ApiTarget =
  | 'angular'
  | 'fetch'
  | 'csharp'
  | 'dothttp'
  | 'spring-restclient'
  | 'spring-exchange'
  | 'spring-webclient'
  | 'spring-controller';

export interface ApiGenerateResult {
  code: string;
  serviceOnly?: string;
  modelsOnly?: string;
  stats?: { endpoints: number; models: number };
}

export function detectApiInputKind(raw: string): ApiInputMode | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^curl\s+/i.test(t)) return 'curl';
  if (
    t.startsWith('{') ||
    /^(?:openapi|swagger)\s*:/im.test(t) ||
    /^paths\s*:/im.test(t)
  ) {
    return 'openapi';
  }
  return null;
}

function countOpenApiStats(spec: Record<string, any>): { endpoints: number; models: number } {
  const paths = (spec['paths'] ?? {}) as Record<string, Record<string, any>>;
  let endpoints = 0;
  for (const item of Object.values(paths)) {
    if (!item || typeof item !== 'object') continue;
    for (const m of ['get', 'post', 'put', 'patch', 'delete']) {
      if (item[m]) endpoints++;
    }
  }
  const schemas = (spec['components']?.['schemas'] ?? spec['definitions'] ?? {}) as Record<string, unknown>;
  return { endpoints, models: Object.keys(schemas).length };
}

function generateOpenApiExtra(raw: string, target: 'fetch' | 'csharp' | 'dothttp'): { code: string; stats: { endpoints: number; models: number } } {
  const trimmed = raw.trim();
  const spec = (trimmed.startsWith('{') ? JSON.parse(trimmed) : JSON.parse(yamlToJson(trimmed))) as Record<string, any>;
  if (!spec || typeof spec !== 'object' || !spec['paths']) {
    throw new Error('OpenAPI spec must include a "paths" object.');
  }
  const stats = countOpenApiStats(spec);
  const baseUrl = String(spec['servers']?.[0]?.['url'] ?? 'https://api.example.com').replace(/\/$/, '');
  const paths = spec['paths'] as Record<string, Record<string, any>>;

  if (target === 'dothttp') {
    const blocks: string[] = [`@baseUrl = ${baseUrl}`];
    for (const [pathStr, item] of Object.entries(paths)) {
      if (!item || typeof item !== 'object') continue;
      for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
        const op = item[method];
        if (!op) continue;
        blocks.push('', `### ${op['operationId'] ?? `${method.toUpperCase()} ${pathStr}`}`);
        blocks.push(`${method.toUpperCase()} {{baseUrl}}${pathStr}`);
        if (op['requestBody']) {
          blocks.push('Content-Type: application/json', '', '{}');
        }
      }
    }
    return { code: blocks.join('\n'), stats };
  }

  if (target === 'fetch') {
    const fns: string[] = [`const BASE_URL = ${JSON.stringify(baseUrl)};`, ''];
    for (const [pathStr, item] of Object.entries(paths)) {
      if (!item || typeof item !== 'object') continue;
      for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
        const op = item[method];
        if (!op) continue;
        const fnName = String(op['operationId'] ?? `${method}_${pathStr}`)
          .replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''));
        const hasBody = Boolean(op['requestBody']) || ['post', 'put', 'patch'].includes(method);
        const pathArgs = Array.from(pathStr.matchAll(/\{([^}]+)\}/g)).map(m => m[1]);
        const args = [...pathArgs.map(a => `${a}: string | number`), ...(hasBody ? ['body: unknown'] : [])];
        const urlTemplate = '`${BASE_URL}' + pathStr.replace(/\{([^}]+)\}/g, (_, k) => `\${encodeURIComponent(String(${k}))}`) + '`';
        fns.push(`export async function ${fnName}(${args.join(', ')}) {`);
        fns.push(`  const res = await fetch(${urlTemplate}, {`);
        fns.push(`    method: '${method.toUpperCase()}',`);
        if (hasBody) {
          fns.push(`    headers: { 'Content-Type': 'application/json' },`);
          fns.push(`    body: JSON.stringify(body),`);
        }
        fns.push('  });');
        fns.push('  if (!res.ok) throw new Error(`HTTP ${res.status}`);');
        fns.push('  return res.json();');
        fns.push('}', '');
      }
    }
    return { code: fns.join('\n'), stats };
  }

  // C# HttpClient from OpenAPI
  const lines = [
    'using System.Net.Http.Json;',
    '',
    'public sealed class ApiHttpClient(HttpClient http)',
    '{',
  ];
  for (const [pathStr, item] of Object.entries(paths)) {
    if (!item || typeof item !== 'object') continue;
    for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
      const op = item[method];
      if (!op) continue;
      const rawName = String(op['operationId'] ?? `${method}_${pathStr}`);
      const pascalName = rawName
        .replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
        .replace(/^(.)/, c => c.toUpperCase());
      const pathArgs = Array.from(pathStr.matchAll(/\{([^}]+)\}/g)).map(m => `string ${m[1]}`);
      const hasBody = Boolean(op['requestBody']);
      const args = [...pathArgs, ...(hasBody ? ['object body'] : []), 'CancellationToken ct = default'];
      const cleanPath = pathStr.replace(/^\//, '');
      lines.push(`    public async Task<string> ${pascalName}Async(${args.join(', ')})`);
      lines.push('    {');
      if (method === 'get') {
        lines.push(`        return await http.GetStringAsync($"${cleanPath}", ct);`);
      } else if (method === 'delete') {
        lines.push(`        using var res = await http.DeleteAsync($"${cleanPath}", ct);`);
        lines.push('        res.EnsureSuccessStatusCode();');
        lines.push('        return await res.Content.ReadAsStringAsync(ct);');
      } else {
        const cap = method.charAt(0).toUpperCase() + method.slice(1);
        lines.push(`        using var res = await http.${cap}AsJsonAsync($"${cleanPath}", ${hasBody ? 'body' : 'new {}'}, ct);`);
        lines.push('        res.EnsureSuccessStatusCode();');
        lines.push('        return await res.Content.ReadAsStringAsync(ct);');
      }
      lines.push('    }', '');
    }
  }
  lines.push('}');
  return { code: lines.join('\n'), stats };
}

const SPRING_MAP: Partial<Record<ApiTarget, SpringClientTarget>> = {
  'spring-restclient': 'restclient',
  'spring-exchange': 'httpexchange',
  'spring-webclient': 'webclient',
  'spring-controller': 'controller',
};

/** Unified generator turning cURL or OpenAPI 3.x specs into Angular, Fetch, C#, .http, or Spring Boot code. */
export function generateApiCode(
  raw: string,
  inputMode: ApiInputMode,
  target: ApiTarget,
  options?: { serviceName?: string; javaPackage?: string; controllerBasePath?: string }
): ApiGenerateResult {
  if (!raw.trim()) return { code: '' };

  const springTarget = SPRING_MAP[target];
  if (springTarget) {
    let stats: { endpoints: number; models: number } | undefined;
    if (inputMode === 'openapi') {
      try {
        const trimmed = raw.trim();
        const spec = (trimmed.startsWith('{') ? JSON.parse(trimmed) : JSON.parse(yamlToJson(trimmed))) as Record<string, any>;
        if (spec && typeof spec === 'object' && spec['paths']) stats = countOpenApiStats(spec);
      } catch {
        // Ignore; generateSpringCode will validate and raise structured error
      }
    }
    return {
      code: generateSpringCode(
        raw,
        inputMode,
        springTarget,
        options?.javaPackage || 'com.example.api',
        options?.controllerBasePath || '/api'
      ),
      stats,
    };
  }

  if (inputMode === 'curl') {
    const mapped = target === 'angular' ? 'angular' : target === 'csharp' ? 'csharp' : target === 'dothttp' ? 'dothttp' : 'fetch';
    return { code: curlToCode(raw, mapped) };
  }

  if (target === 'angular') {
    const res = generateAngularOpenApiClient(raw, options?.serviceName || 'ApiService');
    return {
      code: res.full,
      serviceOnly: res.service,
      modelsOnly: res.models,
      stats: { endpoints: res.endpointCount, models: res.modelCount },
    };
  }

  if (target === 'fetch' || target === 'csharp' || target === 'dothttp') {
    return generateOpenApiExtra(raw, target);
  }

  return { code: '' };
}
