import { parseCurlCommand } from '../../dotnet-tools/curl-client/curl-client.util';
import { yamlToJson } from '../../yaml-converter/yaml.util';

export type SpringClientInputMode = 'curl' | 'openapi';
export type SpringClientTarget = 'restclient' | 'httpexchange' | 'webclient' | 'controller';

interface EndpointSpec {
  method: string;
  operationName: string;
  path: string;
  queryParams: Array<{ name: string; type: string }>;
  pathParams: Array<{ name: string; type: string }>;
  headers: Array<{ key: string; value: string }>;
  requestBodyType?: string;
  requestBodyExample?: string;
  responseType: string;
}

function toCamel(name: string): string {
  const clean = name.replace(/[^A-Za-z0-9]+(.)?/g, (_, ch) => (ch ? ch.toUpperCase() : ''));
  return clean ? clean.charAt(0).toLowerCase() + clean.slice(1) : 'execute';
}

function toPascal(name: string): string {
  const c = toCamel(name);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

function schemaToJavaType(schema: Record<string, any> | undefined): string {
  if (!schema || typeof schema !== 'object') return 'Object';
  if (schema['$ref']) return toPascal(String(schema['$ref']).split('/').pop() || 'Dto');
  const t = schema['type'];
  if (t === 'integer') return schema['format'] === 'int64' ? 'Long' : 'Integer';
  if (t === 'number') return schema['format'] === 'decimal' ? 'BigDecimal' : 'Double';
  if (t === 'boolean') return 'Boolean';
  if (t === 'string') {
    if (schema['format'] === 'uuid') return 'UUID';
    if (schema['format'] === 'date-time') return 'Instant';
    if (schema['format'] === 'date') return 'LocalDate';
    return 'String';
  }
  if (t === 'array') return `List<${schemaToJavaType(schema['items'])}>`;
  if (t === 'object') return 'Map<String, Object>';
  return 'Object';
}

function parseOpenApiToSpec(raw: string): { baseUrl: string; endpoints: EndpointSpec[]; dtoRecords: string[] } {
  const trimmed = raw.trim();
  const obj = (trimmed.startsWith('{') ? JSON.parse(trimmed) : JSON.parse(yamlToJson(trimmed))) as Record<string, any>;
  if (!obj || typeof obj !== 'object' || !obj['paths']) {
    throw new Error('OpenAPI spec must include a "paths" object.');
  }

  const baseUrl = String(obj['servers']?.[0]?.['url'] ?? 'https://api.example.com');
  const dtoRecords: string[] = [];
  const schemas = (obj['components']?.['schemas'] ?? obj['definitions'] ?? {}) as Record<string, Record<string, any>>;

  for (const [name, schema] of Object.entries(schemas)) {
    if (schema && schema['properties'] && typeof schema['properties'] === 'object') {
      const fields = Object.entries(schema['properties'] as Record<string, any>).map(
        ([prop, propSchema]) => `    ${schemaToJavaType(propSchema)} ${toCamel(prop)}`
      );
      if (fields.length) {
        dtoRecords.push(`public record ${toPascal(name)}(\n${fields.join(',\n')}\n) {}`);
      }
    }
  }

  const endpoints: EndpointSpec[] = [];
  const paths = obj['paths'] as Record<string, Record<string, any>>;
  for (const [pathStr, pathItem] of Object.entries(paths)) {
    if (!pathItem || typeof pathItem !== 'object') continue;
    for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
      const op = pathItem[method];
      if (!op) continue;
      const allParams = [...(Array.isArray(pathItem['parameters']) ? pathItem['parameters'] : []), ...(Array.isArray(op['parameters']) ? op['parameters'] : [])];
      const pathParams: Array<{ name: string; type: string }> = [];
      const queryParams: Array<{ name: string; type: string }> = [];
      const headers: Array<{ key: string; value: string }> = [];

      for (const p of allParams) {
        if (!p?.['name']) continue;
        const jType = schemaToJavaType(p['schema'] ?? p);
        if (p['in'] === 'path') pathParams.push({ name: String(p['name']), type: jType });
        else if (p['in'] === 'query') queryParams.push({ name: String(p['name']), type: jType });
        else if (p['in'] === 'header') headers.push({ key: String(p['name']), value: 'headerVal' });
      }

      const bodySchema = op['requestBody']?.['content']?.['application/json']?.['schema'];
      const requestBodyType = op['requestBody'] ? schemaToJavaType(bodySchema) : undefined;
      const resp200 = op['responses']?.['200'] ?? op['responses']?.['201'];
      const respSchema = resp200?.['content']?.['application/json']?.['schema'] ?? resp200?.['schema'];
      const responseType = respSchema ? schemaToJavaType(respSchema) : 'String';

      const opId = op['operationId']
        ? toCamel(String(op['operationId']))
        : toCamel(`${method}_${pathStr.replace(/[{}]/g, '').replace(/\//g, '_')}`);

      endpoints.push({
        method: method.toUpperCase(),
        operationName: opId,
        path: pathStr,
        queryParams,
        pathParams,
        headers,
        requestBodyType,
        responseType,
      });
    }
  }

  return { baseUrl, endpoints, dtoRecords };
}

function parseCurlToSpec(raw: string): { baseUrl: string; endpoints: EndpointSpec[]; dtoRecords: string[] } {
  const req = parseCurlCommand(raw);
  let baseUrl = req.url;
  let path = '/';
  const queryParams: Array<{ name: string; type: string }> = [];
  try {
    const u = new URL(req.url);
    baseUrl = u.origin;
    path = u.pathname || '/';
    u.searchParams.forEach((_, k) => queryParams.push({ name: k, type: 'String' }));
  } catch {
    path = req.url;
  }

  const dtoRecords: string[] = [];
  let requestBodyType: string | undefined;
  if (req.body) {
    if (req.isJson) {
      try {
        const parsed = JSON.parse(req.body);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const fields = Object.entries(parsed as Record<string, unknown>).map(([k, v]) => {
            const jt = typeof v === 'number' ? (Number.isInteger(v) ? 'Integer' : 'Double')
              : typeof v === 'boolean' ? 'Boolean' : 'String';
            return `    ${jt} ${toCamel(k)}`;
          });
          if (fields.length) {
            requestBodyType = 'RequestPayload';
            dtoRecords.push(`public record RequestPayload(\n${fields.join(',\n')}\n) {}`);
          }
        }
      } catch {
        requestBodyType = 'String';
      }
    } else {
      requestBodyType = 'String';
    }
  }

  return {
    baseUrl,
    dtoRecords,
    endpoints: [{
      method: req.method,
      operationName: toCamel(`${req.method.toLowerCase()}_${path.replace(/[^A-Za-z0-9]+/g, '_') || 'resource'}`),
      path,
      queryParams,
      pathParams: [],
      headers: req.headers,
      requestBodyType,
      requestBodyExample: req.body,
      responseType: 'String',
    }],
  };
}

function buildParamsSignature(ep: EndpointSpec, includeSpringAnns: 'exchange' | 'controller' | 'none'): string {
  const args: string[] = [];
  for (const p of ep.pathParams) {
    const ann = includeSpringAnns === 'exchange' || includeSpringAnns === 'controller' ? `@PathVariable("${p.name}") ` : '';
    args.push(`${ann}${p.type} ${toCamel(p.name)}`);
  }
  for (const q of ep.queryParams) {
    const ann = includeSpringAnns === 'exchange'
      ? `@RequestParam("${q.name}") `
      : includeSpringAnns === 'controller'
        ? `@RequestParam(value = "${q.name}", required = false) `
        : '';
    args.push(`${ann}${q.type} ${toCamel(q.name)}`);
  }
  if (ep.requestBodyType) {
    const ann = includeSpringAnns === 'exchange'
      ? '@RequestBody '
      : includeSpringAnns === 'controller'
        ? '@Valid @RequestBody '
        : '';
    args.push(`${ann}${ep.requestBodyType} body`);
  }
  return args.join(', ');
}

export function generateSpringCode(
  raw: string,
  inputMode: SpringClientInputMode,
  target: SpringClientTarget,
  packageName = 'com.example.api',
  controllerBasePath = '/api'
): string {
  if (!raw.trim()) return '';
  const { baseUrl, endpoints, dtoRecords } = inputMode === 'curl' ? parseCurlToSpec(raw) : parseOpenApiToSpec(raw);
  if (!endpoints.length) throw new Error('No HTTP endpoints detected in input.');
  const pkg = packageName.trim() || 'com.example.api';
  const dtoSection = dtoRecords.length ? '\n\n// DTO Records\n' + dtoRecords.join('\n\n') : '';

  if (target === 'httpexchange') {
    const lines = [
      `package ${pkg};`,
      '',
      'import java.time.*;',
      'import java.util.*;',
      'import org.springframework.web.bind.annotation.PathVariable;',
      'import org.springframework.web.bind.annotation.RequestBody;',
      'import org.springframework.web.bind.annotation.RequestParam;',
      'import org.springframework.web.service.annotation.*;',
      '',
      `@HttpExchange(url = "${baseUrl}")`,
      'public interface ApiClient {',
    ];
    for (const ep of endpoints) {
      const capMethod = ep.method.charAt(0) + ep.method.slice(1).toLowerCase();
      lines.push(`    @${capMethod}Exchange("${ep.path}")`);
      lines.push(`    ${ep.responseType} ${ep.operationName}(${buildParamsSignature(ep, 'exchange')});`, '');
    }
    lines.push('}');
    return lines.join('\n') + dtoSection;
  }

  if (target === 'controller') {
    const cleanBasePath = controllerBasePath.trim() || '/api';
    const lines = [
      `package ${pkg};`,
      '',
      'import jakarta.validation.Valid;',
      'import java.time.*;',
      'import java.util.*;',
      'import org.springframework.http.ResponseEntity;',
      'import org.springframework.web.bind.annotation.*;',
      '',
      '@RestController',
      `@RequestMapping("${cleanBasePath}")`,
      'public class ApiController {',
    ];
    for (const ep of endpoints) {
      const capMethod = ep.method.charAt(0) + ep.method.slice(1).toLowerCase();
      lines.push(`    @${capMethod}Mapping("${ep.path}")`);
      lines.push(`    public ResponseEntity<${ep.responseType}> ${ep.operationName}(${buildParamsSignature(ep, 'controller')}) {`);
      lines.push(`        return ResponseEntity.ok().build();`);
      lines.push('    }', '');
    }
    lines.push('}');
    return lines.join('\n') + dtoSection;
  }

  const isWebClient = target === 'webclient';
  const lines = [
    `package ${pkg};`,
    '',
    'import java.time.*;',
    'import java.util.*;',
    'import org.springframework.http.MediaType;',
    'import org.springframework.stereotype.Service;',
    isWebClient
      ? 'import org.springframework.web.reactive.function.client.WebClient;\nimport reactor.core.publisher.Mono;'
      : 'import org.springframework.web.client.RestClient;',
    '',
    '@Service',
    `public class Api${isWebClient ? 'WebClient' : 'RestClient'}Service {`,
    isWebClient
      ? `    private final WebClient client = WebClient.builder().baseUrl("${baseUrl}").build();`
      : `    private final RestClient client = RestClient.builder().baseUrl("${baseUrl}").build();`,
    '',
  ];

  for (const ep of endpoints) {
    const ret = isWebClient ? `Mono<${ep.responseType}>` : ep.responseType;
    lines.push(`    public ${ret} ${ep.operationName}(${buildParamsSignature(ep, 'none')}) {`);
    lines.push(`        return client.method(org.springframework.http.HttpMethod.${ep.method})`);
    const pathArgs = ep.pathParams.map(p => toCamel(p.name));
    if (ep.queryParams.length) {
      const qChains = ep.queryParams.map(q => `.queryParam("${q.name}", ${toCamel(q.name)})`).join('');
      const buildArg = pathArgs.length ? pathArgs.join(', ') : '';
      lines.push(`                .uri(uriBuilder -> uriBuilder.path("${ep.path}")${qChains}.build(${buildArg}))`);
    } else {
      const uriArgs = pathArgs.length ? `, ${pathArgs.join(', ')}` : '';
      lines.push(`                .uri("${ep.path}"${uriArgs})`);
    }
    for (const h of ep.headers) {
      lines.push(`                .header(${JSON.stringify(h.key)}, ${JSON.stringify(h.value)})`);
    }
    if (ep.requestBodyType) {
      lines.push('                .contentType(MediaType.APPLICATION_JSON)');
      lines.push(isWebClient ? '                .bodyValue(body)' : '                .body(body)');
    }
    lines.push('                .retrieve()');
    lines.push(
      isWebClient
        ? `                .bodyToMono(${ep.responseType.replace(/<.*>/, '')}.class);`
        : `                .body(${ep.responseType.replace(/<.*>/, '')}.class);`
    );
    lines.push('    }', '');
  }
  lines.push('}');
  return lines.join('\n') + dtoSection;
}
