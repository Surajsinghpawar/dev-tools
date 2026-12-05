import { yamlToJson } from '../../yaml-converter/yaml.util';

export interface OpenApiGenResult {
  models: string;
  service: string;
  full: string;
  endpointCount: number;
  modelCount: number;
}

type SchemaObj = Record<string, any>;

function sanitizeIdent(name: string): string {
  return name.replace(/[^A-Za-z0-9_$]/g, '_') || 'Model';
}

function toCamel(name: string): string {
  const clean = name.replace(/[^A-Za-z0-9]+(.)?/g, (_, ch) => (ch ? ch.toUpperCase() : ''));
  return clean ? clean.charAt(0).toLowerCase() + clean.slice(1) : 'call';
}

function toPascal(name: string): string {
  const c = toCamel(name);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

function refName(ref: string): string {
  const seg = ref.split('/').pop() ?? 'Model';
  return sanitizeIdent(seg);
}

function schemaToTs(schema: SchemaObj | undefined): string {
  if (!schema || typeof schema !== 'object') return 'unknown';
  if (schema['$ref']) return refName(String(schema['$ref']));
  if (Array.isArray(schema['enum'])) {
    return schema['enum'].map((v: unknown) => JSON.stringify(v)).join(' | ') || 'string';
  }
  if (Array.isArray(schema['allOf'])) {
    return schema['allOf'].map((s: SchemaObj) => schemaToTs(s)).join(' & ') || 'unknown';
  }
  if (Array.isArray(schema['oneOf']) || Array.isArray(schema['anyOf'])) {
    const arr = (schema['oneOf'] ?? schema['anyOf']) as SchemaObj[];
    return arr.map(s => schemaToTs(s)).join(' | ') || 'unknown';
  }
  const t = schema['type'];
  if (t === 'integer' || t === 'number') return 'number';
  if (t === 'boolean') return 'boolean';
  if (t === 'string') return 'string';
  if (t === 'array') {
    const inner = schemaToTs(schema['items']);
    return inner.includes(' ') || inner.includes('|') ? `(${inner})[]` : `${inner}[]`;
  }
  if (t === 'object' || schema['properties']) {
    if (schema['additionalProperties'] && typeof schema['additionalProperties'] === 'object') {
      return `Record<string, ${schemaToTs(schema['additionalProperties'])}>`;
    }
    return 'Record<string, unknown>';
  }
  return 'unknown';
}

function generateModels(doc: SchemaObj): { code: string; count: number } {
  const schemas: Record<string, SchemaObj> = doc['components']?.['schemas'] ?? doc['definitions'] ?? {};
  const blocks: string[] = [];

  for (const [rawName, schema] of Object.entries(schemas)) {
    const name = sanitizeIdent(rawName);
    if (Array.isArray(schema?.['enum'])) {
      blocks.push(`export type ${name} = ${schema['enum'].map((v: unknown) => JSON.stringify(v)).join(' | ')};`);
      continue;
    }
    const props = (schema?.['properties'] ?? {}) as Record<string, SchemaObj>;
    const requiredSet = new Set<string>(Array.isArray(schema?.['required']) ? schema['required'] : []);
    const propLines = Object.entries(props).map(([k, propSchema]) => {
      const safeKey = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
      const opt = requiredSet.has(k) ? '' : '?';
      const nullSuffix = propSchema?.['nullable'] ? ' | null' : '';
      return `  ${safeKey}${opt}: ${schemaToTs(propSchema)}${nullSuffix};`;
    });
    if (propLines.length) {
      blocks.push(`export interface ${name} {\n${propLines.join('\n')}\n}`);
    } else {
      blocks.push(`export type ${name} = ${schemaToTs(schema)};`);
    }
  }
  return { code: blocks.join('\n\n'), count: blocks.length };
}

function pickResponseSchema(op: SchemaObj): string {
  const responses = op['responses'] ?? {};
  const ok = responses['200'] ?? responses['201'] ?? responses['default'];
  if (!ok) return 'void';
  const jsonContent = ok['content']?.['application/json']?.['schema'] ?? ok['schema'];
  return jsonContent ? schemaToTs(jsonContent) : 'void';
}

function pickBodySchema(op: SchemaObj): { hasBody: boolean; type: string } {
  const reqBody = op['requestBody'];
  if (reqBody?.['content']?.['application/json']?.['schema']) {
    return { hasBody: true, type: schemaToTs(reqBody['content']['application/json']['schema']) };
  }
  const params = Array.isArray(op['parameters']) ? op['parameters'] : [];
  const bodyParam = params.find((p: SchemaObj) => p['in'] === 'body');
  if (bodyParam?.['schema']) {
    return { hasBody: true, type: schemaToTs(bodyParam['schema']) };
  }
  return { hasBody: false, type: 'unknown' };
}

function buildMethodName(method: string, path: string, op: SchemaObj): string {
  if (typeof op['operationId'] === 'string' && op['operationId'].trim()) {
    return toCamel(op['operationId'].trim());
  }
  const cleanSegs = path
    .split('/')
    .filter(Boolean)
    .map(s => (s.startsWith('{') && s.endsWith('}') ? 'By_' + s.slice(1, -1) : s));
  return toCamel(`${method}_${cleanSegs.join('_')}`);
}

/** Parses an OpenAPI 3 / Swagger 2 JSON or YAML document into Angular HttpClient service & TS DTOs. */
export function generateAngularOpenApiClient(
  rawSpec: string,
  serviceClassName = 'ApiService'
): OpenApiGenResult {
  const trimmed = rawSpec.trim();
  if (!trimmed) return { models: '', service: '', full: '', endpointCount: 0, modelCount: 0 };

  const doc = (trimmed.startsWith('{') ? JSON.parse(trimmed) : JSON.parse(yamlToJson(trimmed))) as SchemaObj;
  if (!doc || typeof doc !== 'object') {
    throw new Error('Could not parse OpenAPI/Swagger specification.');
  }

  const { code: models, count: modelCount } = generateModels(doc);
  const paths = (doc['paths'] ?? {}) as Record<string, SchemaObj>;
  const serverUrl = doc['servers']?.[0]?.['url'] ?? doc['basePath'] ?? '/api';
  const clsName = sanitizeIdent(serviceClassName.trim() || `${toPascal(String(doc['info']?.['title'] ?? 'Api'))}Service`);

  const methods: string[] = [];
  const httpMethods = new Set(['get', 'post', 'put', 'patch', 'delete']);

  for (const [pathStr, pathItem] of Object.entries(paths)) {
    if (!pathItem || typeof pathItem !== 'object') continue;
    const sharedParams = Array.isArray(pathItem['parameters']) ? pathItem['parameters'] : [];

    for (const [verb, op] of Object.entries(pathItem)) {
      if (!httpMethods.has(verb.toLowerCase()) || !op || typeof op !== 'object') continue;
      const lowerVerb = verb.toLowerCase();
      const opParams = [...sharedParams, ...(Array.isArray(op['parameters']) ? op['parameters'] : [])] as SchemaObj[];
      const pathParams = opParams.filter(p => p['in'] === 'path');
      const queryParams = opParams.filter(p => p['in'] === 'query');
      const bodyInfo = pickBodySchema(op);
      const resType = pickResponseSchema(op);
      const methodName = buildMethodName(lowerVerb, pathStr, op);

      const sigArgs: string[] = [];
      for (const p of pathParams) {
        sigArgs.push(`${toCamel(String(p['name']))}: ${schemaToTs(p['schema'] ?? p)}`);
      }
      if (bodyInfo.hasBody) {
        sigArgs.push(`body: ${bodyInfo.type}`);
      } else if (lowerVerb === 'post' || lowerVerb === 'put' || lowerVerb === 'patch') {
        sigArgs.push('body: unknown = {}');
      }
      if (queryParams.length) {
        const qFields = queryParams
          .map(q => `${toCamel(String(q['name']))}${q['required'] ? '' : '?'}: ${schemaToTs(q['schema'] ?? q)}`)
          .join('; ');
        sigArgs.push(`query?: { ${qFields} }`);
      }

      const urlExpr = '`${this.baseUrl}' + pathStr.replace(/\{([^}]+)\}/g, (_, k) => `\${${toCamel(k)}}`) + '`';
      const bodyLines: string[] = [];
      let optsArg = '';
      if (queryParams.length) {
        bodyLines.push('    let params = new HttpParams();');
        bodyLines.push('    if (query) {');
        bodyLines.push('      for (const [k, v] of Object.entries(query)) {');
        bodyLines.push('        if (v !== undefined && v !== null) params = params.set(k, String(v));');
        bodyLines.push('      }');
        bodyLines.push('    }');
        optsArg = ', { params }';
      }

      const callArgs = lowerVerb === 'post' || lowerVerb === 'put' || lowerVerb === 'patch'
        ? `${urlExpr}, body${optsArg}`
        : `${urlExpr}${optsArg}`;

      bodyLines.push(`    return this.http.${lowerVerb}<${resType}>(${callArgs});`);
      methods.push(`  ${methodName}(${sigArgs.join(', ')}): Observable<${resType}> {\n${bodyLines.join('\n')}\n  }`);
    }
  }

  const imports = [
    "import { HttpClient, HttpParams } from '@angular/common/http';",
    "import { inject, Injectable } from '@angular/core';",
    "import { Observable } from 'rxjs';",
  ].join('\n');

  const serviceBody = [
    "@Injectable({ providedIn: 'root' })",
    `export class ${clsName} {`,
    '  private readonly http = inject(HttpClient);',
    `  private readonly baseUrl = ${JSON.stringify(String(serverUrl).replace(/\/$/, ''))};`,
    ...(methods.length ? ['', methods.join('\n\n')] : ['\n  // No endpoints found in paths']),
    '}',
  ].join('\n');

  const full = [imports, ...(models ? ['', models] : []), '', serviceBody].join('\n');
  const service = `${imports}\n\n${serviceBody}`;

  return { models, service, full, endpointCount: methods.length, modelCount };
}
