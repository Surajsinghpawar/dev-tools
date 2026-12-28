import { TOOL_CATALOG, ToolCatalogEntry } from './tool-catalog';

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
    return { kindLabel: 'Looks like a JWT token', tools: pick(['jwt', 'xray', 'encode']) };
  }
  // PEM X.509 Cert or PEM Key
  if (/-----BEGIN CERTIFICATE-----/.test(trimmed)) {
    return { kindLabel: 'Looks like a PEM X.509 certificate', tools: pick(['cert-decoder', 'xray', 'hash']) };
  }
  // cURL
  if (/^curl\s+/i.test(trimmed)) {
    return { kindLabel: 'Looks like a cURL request', tools: pick(['api-client', 'xray', 'query-string']) };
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
    return { kindLabel: 'Looks like a URL / query string', tools: pick(['query-string', 'xray', 'encode']) };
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
      return { kindLabel: 'Looks like JSON', tools: pick(['converter', 'xray', 'clean', 'json-schema-designer', 'json-models', 'jsonpath']) };
    } catch {
      return { kindLabel: 'Looks like relaxed/broken JSON', tools: pick(['clean', 'xray', 'converter', 'diff']) };
    }
  }
  // SQL DDL
  if (/^\s*(CREATE\s+TABLE|ALTER\s+TABLE)/i.test(trimmed)) {
    return { kindLabel: 'Looks like SQL DDL', tools: pick(['schema-designer', 'migration-lint', 'sql-ddl-model', 'sql-formatter', 'sql-advisor', 'fullstack-slice']) };
  }
  // GraphQL SDL / Query
  if (/(?:^|\n)\s*(?:type|input|interface|enum|scalar)\s+\w+\s*\{/.test(trimmed) || /^\s*(?:query|mutation|subscription)\b[\s\S]*\{/.test(trimmed)) {
    return { kindLabel: 'Looks like GraphQL SDL / Query', tools: pick(['graphql-studio', 'json-models']) };
  }
  // EF Core / LINQ
  if (/\b(?:AsNoTracking|ToListAsync|FirstOrDefaultAsync|AsSplitQuery)\s*\(/.test(trimmed) || /\bdb\.[A-Za-z_]\w*\s*\.(?:Where|Include|Select|OrderBy)/i.test(trimmed)) {
    return { kindLabel: 'Looks like EF Core / LINQ', tools: pick(['linq-sql', 'csharp-ts']) };
  }
  // SQL query
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|WITH|EXEC)\b/i.test(trimmed)) {
    return { kindLabel: 'Looks like a SQL query', tools: pick(['sql-formatter', 'sql-dialect', 'sql-params', 'sql-advisor', 'linq-sql', 'sql-playground']) };
  }
  // SVG
  if (/^\s*<svg\b/i.test(trimmed)) {
    return { kindLabel: 'Looks like an SVG graphic', tools: pick(['svg-optimizer', 'markup-formatter', 'xray']) };
  }
  // XML
  if (/^\s*<[a-zA-Z?][^>]*>/.test(trimmed)) {
    return { kindLabel: 'Looks like XML', tools: pick(['csv-xml', 'maven-gradle', 'markup-formatter', 'xpath-tester']) };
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
  // Escaped / encoded / mixed forensic logs
  if (/\\n|\\"|eyJ[A-Za-z0-9_-]{4,}\.|-----BEGIN |0x[0-9a-fA-F]{12,}|^[A-Za-z0-9+/=_-]{24,}$/.test(trimmed)) {
    return { kindLabel: 'Looks like an encoded or multi-layer log payload', tools: pick(['xray', 'log-unescape', 'encode']) };
  }
  return null;
}
