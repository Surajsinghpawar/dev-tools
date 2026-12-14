import { parseCertificateOrJwk } from '../cert-decoder/cert-decoder.util';
import { parseCurlCommand } from '../dotnet-tools/curl-client/curl-client.util';
import { processLogOrString, unescapeEscapedText } from '../dotnet-tools/log-unescape/log-unescape.util';
import { decodeBase64, decodeHex, decodeHtmlEntities } from '../encode-hub/codecs.util';
import { fromBase64Url } from '../jwt/jwt.util';
import { parseQueryToJson } from '../query-string/query-string.util';
import { formatEpochReadable, inspectHoverToken, SmartHoverInfo } from '../shared/smart-hover.util';
import { tryFixRelaxedJson } from '../shared/text-metrics.util';

export type XrayNodeKind =
  | 'root'
  | 'escaped'
  | 'json'
  | 'jwt'
  | 'base64'
  | 'gzip'
  | 'url'
  | 'url-encoded'
  | 'hex'
  | 'html-entities'
  | 'curl'
  | 'cert'
  | 'log'
  | 'xml'
  | 'yaml'
  | 'sql';

export type XrayFindingKind =
  | 'jwt'
  | 'timestamp'
  | 'ulid'
  | 'uuidv7'
  | 'uuid'
  | 'cidr'
  | 'ip'
  | 'url'
  | 'cron'
  | 'color'
  | 'duration'
  | 'bytes'
  | 'http'
  | 'chmod'
  | 'secret';

export interface XrayToolTarget {
  path: string;
  label: string;
  icon: string;
  payload: string;
}

export interface XrayNode {
  id: string;
  depth: number;
  kind: XrayNodeKind;
  badge: string;
  sourceLabel: string;
  summary: string;
  status: 'ok' | 'warn' | 'danger' | 'info';
  content: string;
  rawValue: string;
  recommendedTools: XrayToolTarget[];
  children: XrayNode[];
}

export interface XrayFinding {
  id: string;
  kind: XrayFindingKind;
  badge: string;
  token: string;
  primary: string;
  secondary?: string;
  swatch?: string;
  source: string;
  severity: 'normal' | 'warn' | 'danger';
  toolTarget?: XrayToolTarget;
}

export interface XraySecretMatch {
  id: string;
  kind: string;
  preview: string;
  source: string;
}

export interface XrayAnalyzeOptions {
  maxDepth?: number;
  extractFindings?: boolean;
  nowMs?: number;
}

export interface XrayReport {
  rootKindLabel: string;
  layerCount: number;
  maxDepth: number;
  rootNode: XrayNode;
  findings: XrayFinding[];
  secrets: XraySecretMatch[];
  unescapedText: string;
  redactedText: string;
  truncated: boolean;
}

const MAX_XRAY_INPUT_CHARS = 500_000;
const MAX_NODES = 160;
const MAX_FINDINGS = 120;
const JWT_RE = /\beyJ[A-Za-z0-9_-]{4,}\.eyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]*\b/g;

function toolTarget(path: string, label: string, icon: string, payload: string): XrayToolTarget {
  return { path, label, icon, payload };
}

function isMostlyPrintableText(text: string): boolean {
  if (!text) return false;
  let printable = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0xfffd) return false;
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code <= 126) || code >= 160) {
      printable++;
    } else if (code < 32) {
      return false;
    }
  }
  return printable / text.length >= 0.9;
}

function decodeBase64ToBytes(raw: string): Uint8Array | null {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!cleaned || cleaned.length % 4 === 1) return null;
  if (!/^[A-Za-z0-9+/]+=*$/.test(cleaned)) return null;
  const padded = cleaned.padEnd(cleaned.length + ((4 - (cleaned.length % 4)) % 4), '=');
  try {
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function tryDecodeBase64Text(raw: string): string | null {
  let candidate = raw.trim();
  const dataUri = /^data:[^;,]+;base64,([A-Za-z0-9+/=_-]+)$/i.exec(candidate);
  if (dataUri) {
    candidate = dataUri[1];
  } else {
    if (candidate.length < 16 || candidate.includes(' ')) return null;
    // Avoid mistaking plain hex or dotted JWTs for single-segment Base64
    if (candidate.includes('.')) return null;
    if (/^[0-9a-fA-F]+$/.test(candidate) && candidate.length < 32) return null;
  }
  try {
    const decoded = decodeBase64(candidate);
    if (!isMostlyPrintableText(decoded)) return null;
    // Reject accidental English word collisions unless structured or multi-word
    const looksStructured = /^[\s]*[{\[<]|^https?:\/\//i.test(decoded) || /[:=,\n\s]/.test(decoded);
    if (!dataUri && decoded.length < 8 && !looksStructured) return null;
    if (!dataUri && !looksStructured && !/^[A-Za-z0-9._\-/@:+]+$/.test(decoded)) return null;
    return decoded;
  } catch {
    return null;
  }
}

async function tryDecompressBase64Async(raw: string): Promise<{ text: string; encoding: 'gzip' | 'deflate' } | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  let candidate = raw.trim();
  const dataUri = /^data:[^;,]+;base64,([A-Za-z0-9+/=_-]+)$/i.exec(candidate);
  if (dataUri) candidate = dataUri[1];
  if (candidate.length < 16 || candidate.includes('.')) return null;
  const bytes = decodeBase64ToBytes(candidate);
  if (!bytes || bytes.length < 4) return null;

  let format: 'gzip' | 'deflate' | null = null;
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    format = 'gzip';
  } else if (bytes[0] === 0x78 && (bytes[1] === 0x9c || bytes[1] === 0xda || bytes[1] === 0x01)) {
    format = 'deflate';
  }
  if (!format) return null;

  try {
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    await writer.write(new Uint8Array(bytes));
    await writer.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    const text = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(buf));
    if (!isMostlyPrintableText(text)) return null;
    return { text, encoding: format };
  } catch {
    return null;
  }
}

function tryDecodeHexText(raw: string): string | null {
  const trimmed = raw.trim();
  const hasPrefix = /^0x[0-9a-fA-F]{12,}$/.test(trimmed);
  const plainHex = /^[0-9a-fA-F]{24,}$/.test(trimmed);
  if (!hasPrefix && !plainHex) return null;
  try {
    const decoded = decodeHex(trimmed);
    return isMostlyPrintableText(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

function tryDecodePercentText(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed.includes('%')) return null;
  const pctCount = trimmed.match(/%[0-9A-Fa-f]{2}/g)?.length ?? 0;
  if (pctCount < 2) return null;
  try {
    const decoded = decodeURIComponent(trimmed);
    if (decoded === trimmed || !isMostlyPrintableText(decoded)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function tryDecodeJwt(raw: string, nowMs: number): {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  formatted: string;
  alg: string;
  summary: string;
  status: 'ok' | 'warn' | 'danger' | 'info';
} | null {
  const trimmed = raw.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1]) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]+$/.test(parts[1])) return null;
  try {
    const headerStr = new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(parts[0]));
    const payloadStr = new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(parts[1]));
    const header = JSON.parse(headerStr) as Record<string, unknown>;
    const payload = JSON.parse(payloadStr) as Record<string, unknown>;
    if (!header || typeof header !== 'object' || !payload || typeof payload !== 'object') return null;

    const alg = typeof header['alg'] === 'string' ? header['alg'] : 'unknown';
    const sub = typeof payload['sub'] === 'string' ? payload['sub'] : '';
    const exp = typeof payload['exp'] === 'number' ? payload['exp'] : null;
    const nbf = typeof payload['nbf'] === 'number' ? payload['nbf'] : null;

    let status: 'ok' | 'warn' | 'danger' | 'info' = alg.toLowerCase() === 'none' ? 'danger' : 'ok';
    const summaryParts: string[] = [`alg=${alg}`];
    if (sub) summaryParts.push(`sub=${sub}`);

    if (exp !== null) {
      const expMs = exp * 1000;
      const f = formatEpochReadable(expMs, nowMs);
      if (expMs < nowMs) {
        status = 'danger';
        summaryParts.push(`Expired (${f.relative})`);
      } else {
        summaryParts.push(`Expires ${f.relative}`);
      }
    }
    if (nbf !== null && nbf * 1000 > nowMs) {
      status = 'warn';
      summaryParts.push('Not yet valid (nbf)');
    }
    if (alg.toLowerCase() === 'none') {
      summaryParts.push('Unsecured alg=none');
    }

    const formatted = JSON.stringify({ header, payload, signatureLengthBytes: Math.floor((parts[2].length * 3) / 4) }, null, 2);
    return { header, payload, formatted, alg, summary: summaryParts.join(' · '), status };
  } catch {
    return null;
  }
}

function tryUnescapeWrapper(raw: string): { text: string; label: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Quoted JSON string literal e.g. "{\"a\":1}"
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 4) {
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === 'string' && parsed !== trimmed && parsed.trim()) {
        return { text: parsed, label: 'Unquoted JSON String' };
      }
    } catch {
      // Fall through to general escape check
    }
  }

  // C# verbatim / raw / SQL single-quoted
  if ((trimmed.startsWith('@"') && trimmed.endsWith('"') && trimmed.length >= 4) || (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 4)) {
    const res = processLogOrString(trimmed, 'unescape');
    if (res.output && res.output !== trimmed) {
      return { text: res.output, label: 'Unescaped String Literal' };
    }
  }

  // Escaped JSON / log blob containing \n, \", \t, \uXXXX (skip unquoted log lines that embed quoted JSON strings)
  const hasEmbeddedQuotedJson = /"(?:\{(?:[^"\\]|\\.)*\}|\[(?:[^"\\]|\\.)*\])"/.test(trimmed);
  const escapeHits = trimmed.match(/\\(?:n|r|t|"|'|\\|u[0-9a-fA-F]{4})/g)?.length ?? 0;
  if (!hasEmbeddedQuotedJson && escapeHits >= 2 && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    const unescaped = unescapeEscapedText(trimmed);
    if (unescaped !== trimmed && isMostlyPrintableText(unescaped)) {
      return { text: unescaped, label: `Unescaped Text (${escapeHits} escapes)` };
    }
  }

  return null;
}

function tryParseJsonLayer(raw: string): { value: unknown; formatted: string; repaired: boolean } | null {
  const trimmed = raw.trim();
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return null;
  try {
    const value = JSON.parse(trimmed);
    return { value, formatted: JSON.stringify(value, null, 2), repaired: false };
  } catch {
    const fixed = tryFixRelaxedJson(trimmed);
    if (!fixed) return null;
    try {
      const value = JSON.parse(fixed);
      return { value, formatted: JSON.stringify(value, null, 2), repaired: true };
    } catch {
      return null;
    }
  }
}

function collectNestedJsonStringValues(
  value: unknown,
  pathPrefix: string,
  out: Array<{ path: string; text: string }>,
  limit = 24
): void {
  if (out.length >= limit || value === null || value === undefined) return;
  if (typeof value === 'string') {
    const s = value.trim();
    if (s.length >= 10) {
      out.push({ path: pathPrefix, text: s });
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length && i < 20 && out.length < limit; i++) {
      collectNestedJsonStringValues(value[i], `${pathPrefix}[${i}]`, out, limit);
    }
    return;
  }
  if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (out.length >= limit) break;
      const nextPath = pathPrefix ? `${pathPrefix}.${k}` : k;
      collectNestedJsonStringValues(v, nextPath, out, limit);
    }
  }
}

function formatDurationBadge(kind: SmartHoverInfo['kind']): XrayFindingKind {
  if (kind === 'timestamp' || kind === 'ulid' || kind === 'uuidv7' || kind === 'uuid' || kind === 'cidr' || kind === 'cron' || kind === 'color' || kind === 'jwt' || kind === 'duration' || kind === 'bytes' || kind === 'http' || kind === 'chmod') {
    return kind;
  }
  return 'timestamp';
}

function maskSecretToken(token: string): string {
  if (token.length <= 10) return '****';
  return `${token.slice(0, 6)}••••${token.slice(-4)}`;
}

export function extractSecretsAndRedact(raw: string, sourceLabel = 'Input'): {
  secrets: XraySecretMatch[];
  redactedText: string;
} {
  const secrets: XraySecretMatch[] = [];
  const seen = new Set<string>();
  let redacted = raw;
  let seq = 0;

  const addSecret = (kind: string, value: string, replacement: string) => {
    const key = `${kind}:${value}`;
    if (seen.has(key)) return;
    seen.add(key);
    secrets.push({
      id: `sec-${++seq}`,
      kind,
      preview: maskSecretToken(value),
      source: sourceLabel,
    });
    redacted = redacted.split(value).join(replacement);
  };

  // Private key PEM blocks
  redacted = redacted.replace(
    /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/g,
    match => {
      addSecret('Private Key PEM', match, '[REDACTED:PRIVATE_KEY]');
      return '[REDACTED:PRIVATE_KEY]';
    }
  );

  // JWTs
  for (const m of raw.matchAll(JWT_RE)) {
    addSecret('JWT Token', m[0], `[REDACTED:JWT(${maskSecretToken(m[0])})]`);
  }

  // Known API Key / Token prefixes
  const apiPatterns: Array<[string, RegExp]> = [
    ['OpenAI / API Key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g],
    ['GitHub Token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g],
    ['AWS Access Key', /\bAKIA[0-9A-Z]{16}\b/g],
    ['Slack Token', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g],
    ['Bearer Token', /\bBearer\s+([A-Za-z0-9._~+/=-]{16,})/gi],
  ];
  for (const [kind, re] of apiPatterns) {
    for (const m of raw.matchAll(re)) {
      const val = m[1] ?? m[0];
      addSecret(kind, val, `[REDACTED:${kind.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}]`);
    }
  }

  // Connection string passwords
  redacted = redacted.replace(/((?:Password|Pwd|Secret|ApiKey)\s*=\s*)([^;\r\n"']+)/gi, (full, prefix: string, val: string) => {
    if (val.startsWith('[REDACTED')) return full;
    addSecret('Credential Value', val, '[REDACTED]');
    return `${prefix}[REDACTED]`;
  });

  // JSON / Config sensitive keys
  redacted = redacted.replace(
    /("(?:password|passwd|secret|client_secret|clientSecret|api_key|apiKey|access_token|accessToken|refresh_token|refreshToken|privateKey|connectionString)"\s*:\s*")([^"]{4,})(")/gi,
    (full, pre: string, val: string, post: string) => {
      if (val.startsWith('[REDACTED')) return full;
      addSecret('Sensitive JSON Field', val, '[REDACTED]');
      return `${pre}[REDACTED]${post}`;
    }
  );

  return { secrets, redactedText: redacted };
}

function scanFindingsInText(
  text: string,
  sourceLabel: string,
  nowMs: number,
  seenKeys: Set<string>,
  out: XrayFinding[]
): void {
  if (out.length >= MAX_FINDINGS || !text) return;

  const pushFinding = (f: Omit<XrayFinding, 'id'>) => {
    if (out.length >= MAX_FINDINGS) return;
    const dedupe = `${f.kind}:${f.token}`;
    if (seenKeys.has(dedupe)) return;
    seenKeys.add(dedupe);
    out.push({ id: `fnd-${out.length + 1}`, ...f });
  };

  // 1. JWTs
  for (const m of text.matchAll(JWT_RE)) {
    const jwt = tryDecodeJwt(m[0], nowMs);
    if (jwt) {
      pushFinding({
        kind: 'jwt',
        badge: `JWT · ${jwt.alg}`,
        token: m[0],
        primary: jwt.summary,
        secondary: `Header & ${Object.keys(jwt.payload).length} payload claims`,
        source: sourceLabel,
        severity: jwt.status === 'danger' ? 'danger' : jwt.status === 'warn' ? 'warn' : 'normal',
        toolTarget: toolTarget('jwt', 'JWT Decoder', 'token', m[0]),
      });
    }
  }

  // 2. Contextual key-value lines ("key": value or key=value)
  const kvRe = /["']?([A-Za-z_][A-Za-z0-9_.-]{1,48})["']?\s*[:=]\s*["']?([^\s"',;\]}]+)["']?/g;
  for (const m of text.matchAll(kvRe)) {
    const contextKey = m[1];
    const token = m[2];
    const info = inspectHoverToken(token, contextKey, nowMs);
    if (info && info.kind !== 'jwt' && info.kind !== 'base64') {
      const kind = formatDurationBadge(info.kind);
      const target =
        kind === 'timestamp' || kind === 'ulid' || kind === 'uuidv7'
          ? toolTarget('timestamp', 'Timestamp', 'schedule', token)
          : kind === 'cidr'
            ? toolTarget('cidr', 'CIDR Calc', 'lan', token)
            : kind === 'color'
              ? toolTarget('color-contrast', 'Color', 'palette', token)
              : kind === 'cron'
                ? toolTarget('cron', 'CRON', 'timer', token)
                : kind === 'uuid'
                  ? toolTarget('uuid', 'UUID', 'key', token)
                  : undefined;

      pushFinding({
        kind,
        badge: info.badge,
        token,
        primary: info.primary,
        secondary: info.secondary ? `${contextKey} · ${info.secondary}` : `Field: ${contextKey}`,
        swatch: info.swatch,
        source: sourceLabel,
        severity: 'normal',
        toolTarget: target,
      });
    }
  }

  // 3. Standalone ISO dates, ULIDs, UUIDs, CIDRs, Epochs, Colors, URLs
  const isoRe = /\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?\b/g;
  for (const m of text.matchAll(isoRe)) {
    const info = inspectHoverToken(m[0], '', nowMs);
    if (info) {
      pushFinding({
        kind: 'timestamp',
        badge: info.badge,
        token: m[0],
        primary: info.primary,
        secondary: info.secondary,
        source: sourceLabel,
        severity: 'normal',
        toolTarget: toolTarget('timestamp', 'Timestamp', 'schedule', m[0]),
      });
    }
  }

  const tokenRe = /\b(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|[0-7][0-9A-HJKMNP-TV-Z]{25}|(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\/(?:[0-9]|[12]\d|3[0-2])|6\d{17}|\d{10}(?:\d{3})?(?:\d{3})?)\b/gi;
  for (const m of text.matchAll(tokenRe)) {
    const info = inspectHoverToken(m[0], '', nowMs);
    if (info && info.kind !== 'http' && info.kind !== 'chmod') {
      const kind = formatDurationBadge(info.kind);
      pushFinding({
        kind,
        badge: info.badge,
        token: m[0],
        primary: info.primary,
        secondary: info.secondary,
        source: sourceLabel,
        severity: 'normal',
        toolTarget: kind === 'cidr'
          ? toolTarget('cidr', 'CIDR Calc', 'lan', m[0])
          : kind === 'uuid'
            ? toolTarget('uuid', 'UUID', 'key', m[0])
            : toolTarget('timestamp', 'Timestamp', 'schedule', m[0]),
      });
    }
  }

  const colorRe = /(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|(?:rgba?|hsla?)\([^)]+\))/g;
  for (const m of text.matchAll(colorRe)) {
    const info = inspectHoverToken(m[0], '', nowMs);
    if (info && info.kind === 'color') {
      pushFinding({
        kind: 'color',
        badge: info.badge,
        token: m[0],
        primary: info.primary,
        secondary: info.secondary,
        swatch: info.swatch,
        source: sourceLabel,
        severity: 'normal',
        toolTarget: toolTarget('color-contrast', 'Color', 'palette', m[0]),
      });
    }
  }

  const urlRe = /https?:\/\/[^\s"'<>\]})]+/gi;
  for (const m of text.matchAll(urlRe)) {
    const url = m[0].replace(/[.,;]+$/, '');
    pushFinding({
      kind: 'url',
      badge: 'URL',
      token: url,
      primary: url.length > 90 ? `${url.slice(0, 87)}...` : url,
      source: sourceLabel,
      severity: 'normal',
      toolTarget: toolTarget('query-string', 'URL Parser', 'manage_search', url),
    });
  }
}

function extractEmbeddedLogCandidates(trimmed: string): Array<{ label: string; text: string }> {
  const candidates: Array<{ label: string; text: string }> = [];
  const seen = new Set<string>();
  const add = (label: string, text: string) => {
    const t = text.trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    candidates.push({ label, text: t });
  };

  // 1. Embedded JSON-quoted strings (e.g. Serilog/log lines containing "{\"a\":1}")
  for (const m of trimmed.matchAll(/"((?:[^"\\]|\\.){12,})"/g)) {
    try {
      const unquoted = JSON.parse(m[0]);
      if (typeof unquoted === 'string' && (unquoted.trim().startsWith('{') || unquoted.trim().startsWith('['))) {
        add('Embedded Escaped JSON', unquoted);
      }
    } catch {
      // Ignore non-JSON quoted strings
    }
  }

  // 2. Embedded JWTs
  for (const m of trimmed.matchAll(JWT_RE)) {
    add('Embedded JWT', m[0]);
  }

  // 3. Inline JSON objects on log lines
  const lines = trimmed.split(/\r?\n/);
  for (let li = 0; li < lines.length && candidates.length < 18; li++) {
    const line = lines[li];
    const braceIdx = line.indexOf('{');
    if (braceIdx !== -1) {
      const candidate = line.slice(braceIdx).trim();
      if (tryParseJsonLayer(candidate)) {
        add(`Line ${li + 1} JSON`, candidate);
      }
    }
  }

  // 4. Embedded URLs
  for (const um of trimmed.matchAll(/https?:\/\/[^\s"'<>\]})]+/gi)) {
    if (candidates.length >= 22) break;
    add('Embedded URL', um[0].replace(/[.,;]+$/, ''));
  }

  return candidates.slice(0, 20);
}

interface PeelContext {
  maxDepth: number;
  nowMs: number;
  seen: Set<string>;
  nodeCount: number;
  allowAsyncGzip: boolean;
}

function buildRecommendedTools(kind: XrayNodeKind, payload: string): XrayToolTarget[] {
  switch (kind) {
    case 'jwt':
      return [toolTarget('jwt', 'JWT Decoder', 'token', payload)];
    case 'json':
      return [
        toolTarget('converter', 'Key Converter', 'transform', payload),
        toolTarget('json-models', 'TS / C# / Java Models', 'code_blocks', payload),
        toolTarget('jsonpath', 'JSONPath Tester', 'filter_alt', payload),
        toolTarget('clean', 'Clean JSON', 'cleaning_services', payload),
        toolTarget('data-shield', 'PII Scrubber', 'enhanced_encryption', payload),
        toolTarget('node-pipeline', 'Node Pipeline', 'device_hub', payload),
      ];
    case 'curl':
      return [toolTarget('api-client', 'API Client Codegen', 'api', payload)];
    case 'url':
      return [
        toolTarget('query-string', 'URL / Query Parser', 'manage_search', payload),
        toolTarget('qr-generator', 'QR Code SVG', 'qr_code_2', payload),
      ];
    case 'cert':
      return [toolTarget('cert-decoder', 'X.509 Inspector', 'verified_user', payload)];
    case 'escaped':
    case 'log':
      return [
        toolTarget('log-unescape', 'Log Unescaper', 'bug_report', payload),
        toolTarget('data-shield', 'PII Scrubber', 'enhanced_encryption', payload),
      ];
    case 'base64':
    case 'url-encoded':
    case 'hex':
    case 'html-entities':
      return [toolTarget('encode', 'Encode / Decode', 'lock_open', payload)];
    case 'sql':
      return [
        toolTarget('sql-formatter', 'SQL Formatter', 'format_align_left', payload),
        toolTarget('sql-dialect', 'SQL Dialect', 'translate', payload),
        toolTarget('sql-advisor', 'SQL Index Advisor', 'speed', payload),
        toolTarget('sql-playground', 'SQL Playground', 'query_stats', payload),
      ];
    case 'xml':
      return /^\s*<svg\b/i.test(payload)
        ? [
            toolTarget('svg-optimizer', 'SVG Editor & Optimizer', 'draw', payload),
            toolTarget('markup-formatter', 'XML Formatter', 'html', payload),
            toolTarget('xpath-tester', 'XPath Tester', 'troubleshoot', payload),
          ]
        : [
            toolTarget('markup-formatter', 'XML Formatter', 'html', payload),
            toolTarget('xpath-tester', 'XPath Tester', 'troubleshoot', payload),
          ];
    case 'yaml':
      return [
        toolTarget('yaml', 'YAML ↔ JSON', 'swap_vert', payload),
        toolTarget('k8s-compose-validator', 'K8s / Compose Lint', 'cloud_done', payload),
      ];
    default:
      return [
        toolTarget('clean', 'Clean / Format', 'cleaning_services', payload),
        toolTarget('diff', 'Diff Viewer', 'difference', payload),
      ];
  }
}

async function peelNode(
  raw: string,
  depth: number,
  sourceLabel: string,
  ctx: PeelContext
): Promise<XrayNode | null> {
  const trimmed = raw.trim();
  if (!trimmed || depth > ctx.maxDepth || ctx.nodeCount >= MAX_NODES) return null;

  const dedupeKey = `${sourceLabel}:${trimmed.slice(0, 500)}:${trimmed.length}`;
  if (ctx.seen.has(dedupeKey) && depth > 0) return null;
  ctx.seen.add(dedupeKey);

  const id = `node-${++ctx.nodeCount}`;

  // 1. JWT
  const jwt = tryDecodeJwt(trimmed, ctx.nowMs);
  if (jwt) {
    const children: XrayNode[] = [];
    const nested: Array<{ path: string; text: string }> = [];
    collectNestedJsonStringValues(jwt.payload, 'jwt.payload', nested, 10);
    for (const item of nested) {
      const child = await peelChildCandidate(item.text, depth + 1, item.path, ctx);
      if (child) children.push(child);
    }
    return {
      id,
      depth,
      kind: 'jwt',
      badge: `JWT · ${jwt.alg}`,
      sourceLabel,
      summary: jwt.summary,
      status: jwt.status,
      content: jwt.formatted,
      rawValue: trimmed,
      recommendedTools: buildRecommendedTools('jwt', trimmed),
      children,
    };
  }

  // 2. X.509 / Public Key PEM
  if (/-----BEGIN (?:CERTIFICATE|PUBLIC KEY)-----/.test(trimmed)) {
    try {
      const cert = parseCertificateOrJwk(trimmed, ctx.nowMs);
      return {
        id,
        depth,
        kind: 'cert',
        badge: cert.kind === 'jwk' ? 'JWK' : `X.509 ${cert.version}`,
        sourceLabel,
        summary: `${cert.validityText}${cert.sans.length ? ` · ${cert.sans.length} SANs` : ''}`,
        status: cert.validityStatus === 'expired' ? 'danger' : cert.validityStatus === 'valid' ? 'ok' : 'info',
        content: cert.rawSummaryJson,
        rawValue: trimmed,
        recommendedTools: buildRecommendedTools('cert', trimmed),
        children: [],
      };
    } catch {
      // Fall through if malformed
    }
  }

  // 3. cURL Command
  if (/^curl\s+/i.test(trimmed)) {
    try {
      const parsed = parseCurlCommand(trimmed);
      const children: XrayNode[] = [];
      const urlNode = await peelNode(parsed.url, depth + 1, 'cURL URL', ctx);
      if (urlNode) children.push(urlNode);
      for (const h of parsed.headers) {
        const bearerMatch = /^Bearer\s+(.+)$/i.exec(h.value);
        const targetVal = bearerMatch ? bearerMatch[1].trim() : h.value;
        const hNode = await peelChildCandidate(targetVal, depth + 1, `Header ${h.key}`, ctx);
        if (hNode) children.push(hNode);
      }
      if (parsed.body) {
        const bNode = await peelChildCandidate(parsed.body, depth + 1, 'cURL Body', ctx);
        if (bNode) children.push(bNode);
      }
      return {
        id,
        depth,
        kind: 'curl',
        badge: `cURL · ${parsed.method}`,
        sourceLabel,
        summary: `${parsed.method} ${parsed.url} · ${parsed.headers.length} header${parsed.headers.length === 1 ? '' : 's'}`,
        status: 'info',
        content: JSON.stringify(parsed, null, 2),
        rawValue: trimmed,
        recommendedTools: buildRecommendedTools('curl', trimmed),
        children,
      };
    } catch {
      // Fall through
    }
  }

  // 4. Escaped string wrapper
  const unescaped = tryUnescapeWrapper(trimmed);
  if (unescaped) {
    const children: XrayNode[] = [];
    const inner = await peelNode(unescaped.text, depth + 1, 'Unescaped Content', ctx);
    if (inner) children.push(inner);
    return {
      id,
      depth,
      kind: 'escaped',
      badge: unescaped.label,
      sourceLabel,
      summary: `${unescaped.text.length.toLocaleString()} chars after unescaping`,
      status: 'info',
      content: unescaped.text,
      rawValue: unescaped.text,
      recommendedTools: buildRecommendedTools('escaped', unescaped.text),
      children,
    };
  }

  // 5. JSON (or repaired Relaxed JSON)
  const jsonLayer = tryParseJsonLayer(trimmed);
  if (jsonLayer) {
    const children: XrayNode[] = [];
    const nestedStrings: Array<{ path: string; text: string }> = [];
    collectNestedJsonStringValues(jsonLayer.value, 'JSON', nestedStrings, 24);
    for (const item of nestedStrings) {
      const child = await peelChildCandidate(item.text, depth + 1, item.path, ctx);
      if (child) children.push(child);
    }

    const keysCount =
      jsonLayer.value && typeof jsonLayer.value === 'object' && !Array.isArray(jsonLayer.value)
        ? Object.keys(jsonLayer.value as Record<string, unknown>).length
        : Array.isArray(jsonLayer.value)
          ? jsonLayer.value.length
          : 0;
    const shapeLabel = Array.isArray(jsonLayer.value) ? `${keysCount} items` : `${keysCount} keys`;
    return {
      id,
      depth,
      kind: 'json',
      badge: jsonLayer.repaired ? 'Relaxed JSON (Repaired)' : 'JSON',
      sourceLabel,
      summary: `${shapeLabel}${children.length ? ` · ${children.length} nested encoded field${children.length === 1 ? '' : 's'}` : ''}`,
      status: jsonLayer.repaired ? 'warn' : 'ok',
      content: jsonLayer.formatted,
      rawValue: jsonLayer.formatted,
      recommendedTools: buildRecommendedTools('json', jsonLayer.formatted),
      children,
    };
  }

  // 6. Gzip / Deflate Base64 (async)
  if (ctx.allowAsyncGzip) {
    const decompressed = await tryDecompressBase64Async(trimmed);
    if (decompressed) {
      const children: XrayNode[] = [];
      const inner = await peelNode(decompressed.text, depth + 1, `Decompressed (${decompressed.encoding})`, ctx);
      if (inner) children.push(inner);
      return {
        id,
        depth,
        kind: 'gzip',
        badge: `Base64 + ${decompressed.encoding.toUpperCase()}`,
        sourceLabel,
        summary: `Inflated to ${decompressed.text.length.toLocaleString()} chars`,
        status: 'ok',
        content: decompressed.text,
        rawValue: decompressed.text,
        recommendedTools: buildRecommendedTools('base64', decompressed.text),
        children,
      };
    }
  }

  // 7. Base64 / Base64URL
  const b64Text = tryDecodeBase64Text(trimmed);
  if (b64Text && b64Text !== trimmed) {
    const children: XrayNode[] = [];
    const inner = await peelNode(b64Text, depth + 1, 'Base64 Decoded', ctx);
    if (inner) children.push(inner);
    return {
      id,
      depth,
      kind: 'base64',
      badge: 'Base64 → UTF-8',
      sourceLabel,
      summary: `${b64Text.length.toLocaleString()} decoded chars`,
      status: 'ok',
      content: b64Text,
      rawValue: b64Text,
      recommendedTools: buildRecommendedTools('base64', b64Text),
      children,
    };
  }

  // 8. Hex-encoded UTF-8
  const hexText = tryDecodeHexText(trimmed);
  if (hexText && hexText !== trimmed) {
    const children: XrayNode[] = [];
    const inner = await peelNode(hexText, depth + 1, 'Hex Decoded', ctx);
    if (inner) children.push(inner);
    return {
      id,
      depth,
      kind: 'hex',
      badge: 'Hex → UTF-8',
      sourceLabel,
      summary: `${hexText.length.toLocaleString()} decoded chars`,
      status: 'ok',
      content: hexText,
      rawValue: hexText,
      recommendedTools: buildRecommendedTools('hex', hexText),
      children,
    };
  }

  // 9. URL / Query String
  const isUrl = /^https?:\/\/[^\s]+$/i.test(trimmed);
  const isRawQuery = !isUrl && /^[^=\s&?]+=[^&\s]*(?:&[^=\s&]+=[^&\s]*)+$/.test(trimmed);
  if (isUrl || isRawQuery) {
    const parsed = parseQueryToJson(trimmed);
    const children: XrayNode[] = [];
    for (const entry of parsed.entries.slice(0, 20)) {
      if (entry.value.length >= 6) {
        const child = await peelChildCandidate(entry.value, depth + 1, `Query ?${entry.key}=`, ctx);
        if (child) children.push(child);
      }
    }
    if (parsed.hash && parsed.hash.includes('?')) {
      const hashQ = parsed.hash.slice(parsed.hash.indexOf('?') + 1);
      const hashNode = await peelNode(hashQ, depth + 1, 'URL Hash Params', ctx);
      if (hashNode) children.push(hashNode);
    }
    return {
      id,
      depth,
      kind: 'url',
      badge: isUrl ? 'URL & Query Params' : 'Query String',
      sourceLabel,
      summary: `${parsed.entries.length} parameter${parsed.entries.length === 1 ? '' : 's'}${parsed.baseUrl ? ` · ${parsed.baseUrl}` : ''}`,
      status: 'info',
      content: parsed.entries.length ? parsed.json : trimmed,
      rawValue: trimmed,
      recommendedTools: buildRecommendedTools('url', trimmed),
      children,
    };
  }

  // 10. Percent-encoded string
  const pctDecoded = tryDecodePercentText(trimmed);
  if (pctDecoded) {
    const children: XrayNode[] = [];
    const inner = await peelNode(pctDecoded, depth + 1, 'URL-Decoded', ctx);
    if (inner) children.push(inner);
    return {
      id,
      depth,
      kind: 'url-encoded',
      badge: 'URL-Encoded (%XX)',
      sourceLabel,
      summary: `${pctDecoded.length.toLocaleString()} decoded chars`,
      status: 'ok',
      content: pctDecoded,
      rawValue: pctDecoded,
      recommendedTools: buildRecommendedTools('url-encoded', pctDecoded),
      children,
    };
  }

  // 11. HTML entities
  if (/&(?:#x[0-9a-fA-F]+|#[0-9]+|quot|amp|lt|gt|apos|nbsp);/.test(trimmed)) {
    const htmlDecoded = decodeHtmlEntities(trimmed);
    if (htmlDecoded !== trimmed) {
      const children: XrayNode[] = [];
      const inner = await peelNode(htmlDecoded, depth + 1, 'HTML-Decoded', ctx);
      if (inner) children.push(inner);
      return {
        id,
        depth,
        kind: 'html-entities',
        badge: 'HTML Entities',
        sourceLabel,
        summary: 'Decoded HTML character entities',
        status: 'ok',
        content: htmlDecoded,
        rawValue: htmlDecoded,
        recommendedTools: buildRecommendedTools('html-entities', htmlDecoded),
        children,
      };
    }
  }

  // Only return leaf specializations at root (depth === 0) or if SQL/XML/Log
  if (depth === 0) {
    const lines = trimmed.split(/\r?\n/);

    if (/^\s*(SELECT|INSERT|UPDATE|DELETE|WITH|CREATE\s+TABLE|ALTER\s+TABLE|EXEC)\b/i.test(trimmed)) {
      return {
        id,
        depth,
        kind: 'sql',
        badge: 'SQL Statement',
        sourceLabel,
        summary: `${lines.length} line${lines.length === 1 ? '' : 's'} SQL`,
        status: 'info',
        content: trimmed,
        rawValue: trimmed,
        recommendedTools: buildRecommendedTools('sql', trimmed),
        children: [],
      };
    }

    if (/^\s*<[a-zA-Z?][^>]*>/.test(trimmed)) {
      return {
        id,
        depth,
        kind: 'xml',
        badge: 'XML / Markup',
        sourceLabel,
        summary: `${lines.length} line${lines.length === 1 ? '' : 's'} markup`,
        status: 'info',
        content: trimmed,
        rawValue: trimmed,
        recommendedTools: buildRecommendedTools('xml', trimmed),
        children: [],
      };
    }

    const children: XrayNode[] = [];
    for (const item of extractEmbeddedLogCandidates(trimmed)) {
      if (children.length >= 20) break;
      const child = await peelNode(item.text, depth + 1, item.label, ctx);
      if (child) children.push(child);
    }

    const processedLog = processLogOrString(trimmed, 'unescape', { collapseFrameworkFrames: false });
    return {
      id,
      depth,
      kind: 'log',
      badge: children.length ? `Forensic Log (${children.length} embedded)` : 'Plain Text / Log',
      sourceLabel,
      summary: `${lines.length} line${lines.length === 1 ? '' : 's'} · ${trimmed.length.toLocaleString()} chars`,
      status: 'info',
      content: processedLog.output || trimmed,
      rawValue: processedLog.output || trimmed,
      recommendedTools: buildRecommendedTools('log', processedLog.output || trimmed),
      children,
    };
  }

  return null;
}

async function peelChildCandidate(
  text: string,
  depth: number,
  sourceLabel: string,
  ctx: PeelContext
): Promise<XrayNode | null> {
  const trimmed = text.trim();
  if (!trimmed || depth > ctx.maxDepth || ctx.nodeCount >= MAX_NODES) return null;
  // For nested children (e.g. inside JSON values or Query Params), only peel if it's actually encoded/structured!
  const looksDecodable =
    Boolean(tryDecodeJwt(trimmed, ctx.nowMs)) ||
    Boolean(tryParseJsonLayer(trimmed)) ||
    Boolean(tryUnescapeWrapper(trimmed)) ||
    Boolean(tryDecodeBase64Text(trimmed)) ||
    Boolean(tryDecodeHexText(trimmed)) ||
    Boolean(tryDecodePercentText(trimmed)) ||
    /^https?:\/\/[^\s]+$/i.test(trimmed) ||
    /^curl\s+/i.test(trimmed) ||
    /-----BEGIN (?:CERTIFICATE|PUBLIC KEY)-----/.test(trimmed) ||
    (ctx.allowAsyncGzip && Boolean(await tryDecompressBase64Async(trimmed)));

  if (!looksDecodable) return null;
  return peelNode(trimmed, depth, sourceLabel, ctx);
}

function collectTreeStats(node: XrayNode): { count: number; maxDepth: number; texts: Array<{ label: string; text: string }> } {
  let count = 1;
  let maxDepth = node.depth;
  const texts: Array<{ label: string; text: string }> = [{ label: node.sourceLabel, text: node.content }];
  for (const child of node.children) {
    const sub = collectTreeStats(child);
    count += sub.count;
    if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth;
    texts.push(...sub.texts);
  }
  return { count, maxDepth, texts };
}

function finalizeReport(
  rawInput: string,
  rootNode: XrayNode,
  truncated: boolean,
  options: XrayAnalyzeOptions
): XrayReport {
  const nowMs = options.nowMs ?? Date.now();
  const stats = collectTreeStats(rootNode);
  const findings: XrayFinding[] = [];
  const seenFindings = new Set<string>();

  if (options.extractFindings !== false) {
    scanFindingsInText(rawInput, 'Root Input', nowMs, seenFindings, findings);
    for (const item of stats.texts) {
      if (item.text !== rawInput) {
        scanFindingsInText(item.text, item.label, nowMs, seenFindings, findings);
      }
    }
  }

  const unescaped = processLogOrString(rawInput, 'unescape', { collapseFrameworkFrames: false }).output || rawInput;
  const combinedForSecrets = [unescaped, ...stats.texts.map(t => t.text)].join('\n');
  const { secrets } = extractSecretsAndRedact(combinedForSecrets, 'Payload');
  const { redactedText } = extractSecretsAndRedact(unescaped, 'Payload');

  return {
    rootKindLabel: rootNode.badge,
    layerCount: stats.count,
    maxDepth: stats.maxDepth,
    rootNode,
    findings,
    secrets,
    unescapedText: unescaped,
    redactedText,
    truncated,
  };
}

/**
 * Synchronous forensic X-Ray analyzer for unit tests and instant previews.
 * Decodes escaped strings, relaxed JSON, JWTs, Base64/Base64URL, URLs, hex, HTML entities, PEM certs, and cURL commands.
 */
export function analyzeXraySync(rawInput: string, options: XrayAnalyzeOptions = {}): XrayReport {
  const truncated = rawInput.length > MAX_XRAY_INPUT_CHARS;
  const bounded = truncated ? rawInput.slice(0, MAX_XRAY_INPUT_CHARS) : rawInput;
  const maxDepth = Math.max(1, Math.min(10, options.maxDepth ?? 6));
  const nowMs = options.nowMs ?? Date.now();

  if (!bounded.trim()) {
    const emptyRoot: XrayNode = {
      id: 'node-0',
      depth: 0,
      kind: 'root',
      badge: 'Empty',
      sourceLabel: 'Root Input',
      summary: 'Paste any messy log, JWT, Base64, cURL, or JSON blob',
      status: 'info',
      content: '',
      rawValue: '',
      recommendedTools: [],
      children: [],
    };
    return finalizeReport('', emptyRoot, false, options);
  }

  const ctx: PeelContext = {
    maxDepth,
    nowMs,
    seen: new Set<string>(),
    nodeCount: 0,
    allowAsyncGzip: false,
  };

  // Run synchronous peeling via explicit sync helper
  const rootNode = peelNodeSync(bounded, 0, 'Root Input', ctx);
  return finalizeReport(bounded, rootNode, truncated, options);
}

/**
 * Async forensic X-Ray analyzer supporting everything in `analyzeXraySync` plus browser-native Gzip/Deflate inflation.
 */
export async function analyzeXrayAsync(rawInput: string, options: XrayAnalyzeOptions = {}): Promise<XrayReport> {
  const truncated = rawInput.length > MAX_XRAY_INPUT_CHARS;
  const bounded = truncated ? rawInput.slice(0, MAX_XRAY_INPUT_CHARS) : rawInput;
  const maxDepth = Math.max(1, Math.min(10, options.maxDepth ?? 6));
  const nowMs = options.nowMs ?? Date.now();

  if (!bounded.trim()) {
    return analyzeXraySync('', options);
  }

  const ctx: PeelContext = {
    maxDepth,
    nowMs,
    seen: new Set<string>(),
    nodeCount: 0,
    allowAsyncGzip: true,
  };

  const rootNode = (await peelNode(bounded, 0, 'Root Input', ctx)) ?? {
    id: 'node-1',
    depth: 0,
    kind: 'root',
    badge: 'Plain Text',
    sourceLabel: 'Root Input',
    summary: `${bounded.length.toLocaleString()} chars`,
    status: 'info',
    content: bounded,
    rawValue: bounded,
    recommendedTools: [],
    children: [],
  };

  return finalizeReport(bounded, rootNode, truncated, options);
}

function peelNodeSync(raw: string, depth: number, sourceLabel: string, ctx: PeelContext): XrayNode {
  const trimmed = raw.trim();
  const dedupeKey = `${sourceLabel}:${trimmed.slice(0, 500)}:${trimmed.length}`;
  if (ctx.seen.has(dedupeKey) && depth > 0) {
    return {
      id: `node-${++ctx.nodeCount}`,
      depth,
      kind: 'root',
      badge: 'Cycle Guard',
      sourceLabel,
      summary: 'Duplicate layer skipped',
      status: 'info',
      content: trimmed,
      rawValue: trimmed,
      recommendedTools: [],
      children: [],
    };
  }
  ctx.seen.add(dedupeKey);
  const id = `node-${++ctx.nodeCount}`;

  const jwt = tryDecodeJwt(trimmed, ctx.nowMs);
  if (jwt) {
    const children: XrayNode[] = [];
    if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
      const nested: Array<{ path: string; text: string }> = [];
      collectNestedJsonStringValues(jwt.payload, 'jwt.payload', nested, 10);
      for (const item of nested) {
        const child = peelChildCandidateSync(item.text, depth + 1, item.path, ctx);
        if (child) children.push(child);
      }
    }
    return {
      id,
      depth,
      kind: 'jwt',
      badge: `JWT · ${jwt.alg}`,
      sourceLabel,
      summary: jwt.summary,
      status: jwt.status,
      content: jwt.formatted,
      rawValue: trimmed,
      recommendedTools: buildRecommendedTools('jwt', trimmed),
      children,
    };
  }

  if (/-----BEGIN (?:CERTIFICATE|PUBLIC KEY)-----/.test(trimmed)) {
    try {
      const cert = parseCertificateOrJwk(trimmed, ctx.nowMs);
      return {
        id,
        depth,
        kind: 'cert',
        badge: cert.kind === 'jwk' ? 'JWK' : `X.509 ${cert.version}`,
        sourceLabel,
        summary: `${cert.validityText}${cert.sans.length ? ` · ${cert.sans.length} SANs` : ''}`,
        status: cert.validityStatus === 'expired' ? 'danger' : cert.validityStatus === 'valid' ? 'ok' : 'info',
        content: cert.rawSummaryJson,
        rawValue: trimmed,
        recommendedTools: buildRecommendedTools('cert', trimmed),
        children: [],
      };
    } catch {
      // Fall through
    }
  }

  if (/^curl\s+/i.test(trimmed)) {
    try {
      const parsed = parseCurlCommand(trimmed);
      const children: XrayNode[] = [];
      if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
        children.push(peelNodeSync(parsed.url, depth + 1, 'cURL URL', ctx));
        for (const h of parsed.headers) {
          const bearerMatch = /^Bearer\s+(.+)$/i.exec(h.value);
          const targetVal = bearerMatch ? bearerMatch[1].trim() : h.value;
          const hNode = peelChildCandidateSync(targetVal, depth + 1, `Header ${h.key}`, ctx);
          if (hNode) children.push(hNode);
        }
        if (parsed.body) {
          const bNode = peelChildCandidateSync(parsed.body, depth + 1, 'cURL Body', ctx);
          if (bNode) children.push(bNode);
        }
      }
      return {
        id,
        depth,
        kind: 'curl',
        badge: `cURL · ${parsed.method}`,
        sourceLabel,
        summary: `${parsed.method} ${parsed.url} · ${parsed.headers.length} header${parsed.headers.length === 1 ? '' : 's'}`,
        status: 'info',
        content: JSON.stringify(parsed, null, 2),
        rawValue: trimmed,
        recommendedTools: buildRecommendedTools('curl', trimmed),
        children,
      };
    } catch {
      // Fall through
    }
  }

  const unescaped = tryUnescapeWrapper(trimmed);
  if (unescaped) {
    const children: XrayNode[] = [];
    if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
      children.push(peelNodeSync(unescaped.text, depth + 1, 'Unescaped Content', ctx));
    }
    return {
      id,
      depth,
      kind: 'escaped',
      badge: unescaped.label,
      sourceLabel,
      summary: `${unescaped.text.length.toLocaleString()} chars after unescaping`,
      status: 'info',
      content: unescaped.text,
      rawValue: unescaped.text,
      recommendedTools: buildRecommendedTools('escaped', unescaped.text),
      children,
    };
  }

  const jsonLayer = tryParseJsonLayer(trimmed);
  if (jsonLayer) {
    const children: XrayNode[] = [];
    if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
      const nestedStrings: Array<{ path: string; text: string }> = [];
      collectNestedJsonStringValues(jsonLayer.value, 'JSON', nestedStrings, 24);
      for (const item of nestedStrings) {
        const child = peelChildCandidateSync(item.text, depth + 1, item.path, ctx);
        if (child) children.push(child);
      }
    }
    const keysCount =
      jsonLayer.value && typeof jsonLayer.value === 'object' && !Array.isArray(jsonLayer.value)
        ? Object.keys(jsonLayer.value as Record<string, unknown>).length
        : Array.isArray(jsonLayer.value)
          ? jsonLayer.value.length
          : 0;
    return {
      id,
      depth,
      kind: 'json',
      badge: jsonLayer.repaired ? 'Relaxed JSON (Repaired)' : 'JSON',
      sourceLabel,
      summary: `${Array.isArray(jsonLayer.value) ? `${keysCount} items` : `${keysCount} keys`}${children.length ? ` · ${children.length} nested encoded field${children.length === 1 ? '' : 's'}` : ''}`,
      status: jsonLayer.repaired ? 'warn' : 'ok',
      content: jsonLayer.formatted,
      rawValue: jsonLayer.formatted,
      recommendedTools: buildRecommendedTools('json', jsonLayer.formatted),
      children,
    };
  }

  const b64Text = tryDecodeBase64Text(trimmed);
  if (b64Text && b64Text !== trimmed) {
    const children: XrayNode[] = [];
    if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
      children.push(peelNodeSync(b64Text, depth + 1, 'Base64 Decoded', ctx));
    }
    return {
      id,
      depth,
      kind: 'base64',
      badge: 'Base64 → UTF-8',
      sourceLabel,
      summary: `${b64Text.length.toLocaleString()} decoded chars`,
      status: 'ok',
      content: b64Text,
      rawValue: b64Text,
      recommendedTools: buildRecommendedTools('base64', b64Text),
      children,
    };
  }

  const hexText = tryDecodeHexText(trimmed);
  if (hexText && hexText !== trimmed) {
    const children: XrayNode[] = [];
    if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
      children.push(peelNodeSync(hexText, depth + 1, 'Hex Decoded', ctx));
    }
    return {
      id,
      depth,
      kind: 'hex',
      badge: 'Hex → UTF-8',
      sourceLabel,
      summary: `${hexText.length.toLocaleString()} decoded chars`,
      status: 'ok',
      content: hexText,
      rawValue: hexText,
      recommendedTools: buildRecommendedTools('hex', hexText),
      children,
    };
  }

  const isUrl = /^https?:\/\/[^\s]+$/i.test(trimmed);
  const isRawQuery = !isUrl && /^[^=\s&?]+=[^&\s]*(?:&[^=\s&]+=[^&\s]*)+$/.test(trimmed);
  if (isUrl || isRawQuery) {
    const parsed = parseQueryToJson(trimmed);
    const children: XrayNode[] = [];
    if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
      for (const entry of parsed.entries.slice(0, 20)) {
        if (entry.value.length >= 6) {
          const child = peelChildCandidateSync(entry.value, depth + 1, `Query ?${entry.key}=`, ctx);
          if (child) children.push(child);
        }
      }
    }
    return {
      id,
      depth,
      kind: 'url',
      badge: isUrl ? 'URL & Query Params' : 'Query String',
      sourceLabel,
      summary: `${parsed.entries.length} parameter${parsed.entries.length === 1 ? '' : 's'}${parsed.baseUrl ? ` · ${parsed.baseUrl}` : ''}`,
      status: 'info',
      content: parsed.entries.length ? parsed.json : trimmed,
      rawValue: trimmed,
      recommendedTools: buildRecommendedTools('url', trimmed),
      children,
    };
  }

  const pctDecoded = tryDecodePercentText(trimmed);
  if (pctDecoded) {
    const children: XrayNode[] = [];
    if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
      children.push(peelNodeSync(pctDecoded, depth + 1, 'URL-Decoded', ctx));
    }
    return {
      id,
      depth,
      kind: 'url-encoded',
      badge: 'URL-Encoded (%XX)',
      sourceLabel,
      summary: `${pctDecoded.length.toLocaleString()} decoded chars`,
      status: 'ok',
      content: pctDecoded,
      rawValue: pctDecoded,
      recommendedTools: buildRecommendedTools('url-encoded', pctDecoded),
      children,
    };
  }

  if (/&(?:#x[0-9a-fA-F]+|#[0-9]+|quot|amp|lt|gt|apos|nbsp);/.test(trimmed)) {
    const htmlDecoded = decodeHtmlEntities(trimmed);
    if (htmlDecoded !== trimmed) {
      const children: XrayNode[] = [];
      if (depth < ctx.maxDepth && ctx.nodeCount < MAX_NODES) {
        children.push(peelNodeSync(htmlDecoded, depth + 1, 'HTML-Decoded', ctx));
      }
      return {
        id,
        depth,
        kind: 'html-entities',
        badge: 'HTML Entities',
        sourceLabel,
        summary: 'Decoded HTML character entities',
        status: 'ok',
        content: htmlDecoded,
        rawValue: htmlDecoded,
        recommendedTools: buildRecommendedTools('html-entities', htmlDecoded),
        children,
      };
    }
  }

  const lines = trimmed.split(/\r?\n/);
  if (depth === 0) {
    if (/^\s*(SELECT|INSERT|UPDATE|DELETE|WITH|CREATE\s+TABLE|ALTER\s+TABLE|EXEC)\b/i.test(trimmed)) {
      return {
        id,
        depth,
        kind: 'sql',
        badge: 'SQL Statement',
        sourceLabel,
        summary: `${lines.length} line${lines.length === 1 ? '' : 's'} SQL`,
        status: 'info',
        content: trimmed,
        rawValue: trimmed,
        recommendedTools: buildRecommendedTools('sql', trimmed),
        children: [],
      };
    }

    if (/^\s*<[a-zA-Z?][^>]*>/.test(trimmed)) {
      return {
        id,
        depth,
        kind: 'xml',
        badge: 'XML / Markup',
        sourceLabel,
        summary: `${lines.length} line${lines.length === 1 ? '' : 's'} markup`,
        status: 'info',
        content: trimmed,
        rawValue: trimmed,
        recommendedTools: buildRecommendedTools('xml', trimmed),
        children: [],
      };
    }
  }

  const children: XrayNode[] = [];
  if (depth === 0 && ctx.maxDepth > 0) {
    for (const item of extractEmbeddedLogCandidates(trimmed)) {
      if (children.length >= 20) break;
      children.push(peelNodeSync(item.text, depth + 1, item.label, ctx));
    }
  }

  const processedLog = processLogOrString(trimmed, 'unescape', { collapseFrameworkFrames: false });
  return {
    id,
    depth,
    kind: 'log',
    badge: children.length ? `Forensic Log (${children.length} embedded)` : 'Plain Text / Log',
    sourceLabel,
    summary: `${lines.length} line${lines.length === 1 ? '' : 's'} · ${trimmed.length.toLocaleString()} chars`,
    status: 'info',
    content: processedLog.output || trimmed,
    rawValue: processedLog.output || trimmed,
    recommendedTools: buildRecommendedTools('log', processedLog.output || trimmed),
    children,
  };
}

function peelChildCandidateSync(text: string, depth: number, sourceLabel: string, ctx: PeelContext): XrayNode | null {
  const trimmed = text.trim();
  if (!trimmed || depth > ctx.maxDepth || ctx.nodeCount >= MAX_NODES) return null;
  const looksDecodable =
    Boolean(tryDecodeJwt(trimmed, ctx.nowMs)) ||
    Boolean(tryParseJsonLayer(trimmed)) ||
    Boolean(tryUnescapeWrapper(trimmed)) ||
    Boolean(tryDecodeBase64Text(trimmed)) ||
    Boolean(tryDecodeHexText(trimmed)) ||
    Boolean(tryDecodePercentText(trimmed)) ||
    /^https?:\/\/[^\s]+$/i.test(trimmed) ||
    /^curl\s+/i.test(trimmed) ||
    /-----BEGIN (?:CERTIFICATE|PUBLIC KEY)-----/.test(trimmed);

  if (!looksDecodable) return null;
  return peelNodeSync(trimmed, depth, sourceLabel, ctx);
}

export const XRAY_SAMPLES: Array<{ id: string; label: string; payload: string }> = [
  {
    id: 'incident-log',
    label: 'Incident Log (Escaped JSON + JWT + Ticks)',
    payload:
      '2026-12-10T16:45:12.408Z ERROR AuthGateway [trace=01JEVX9M3K7QW2R5P8N1B4C6D0] Request failed for subnet 10.24.0.0/22: "{\\"userId\\":\\"01936a42-7c90-7a10-b2d1-98a4c5e12001\\",\\"createdTicks\\":\\"638694459120000000\\",\\"ttl\\":3600,\\"redirect\\":\\"https://auth.example.com/callback?state=eyJub25jZSI6ImFiYzEyMyIsInJvbGUiOiJhZG1pbiJ9\\u0026code=9912\\",\\"token\\":\\"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOTA0MiIsIm5hbWUiOiJBZGEgTG92ZWxhY2UiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3MzM4NTAwMDAsImV4cCI6MTczMzg1MzYwMH0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c\\"}"',
  },
  {
    id: 'curl-bearer',
    label: 'cURL + Bearer JWT + Base64 Body',
    payload:
      "curl -X POST 'https://api.example.com/v2/webhooks?env=prod&accent=%231d4ed8' -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJzdmNfY2kiLCJzY29wZSI6IndyaXRlOmV2ZW50cyIsImV4cCI6MTk5OTk5OTk5OX0.sig123' -d '{\"envelope\":\"eyJldmVudCI6ImRlcGxveSIsImJ5dGVzIjoxMDQ4NTc2MCwic2NoZWR1bGUiOiIqLzE1ICogKiAqICoifQ==\",\"apiKey\":\"sk-proj-demo1234567890abcdef\"}'",
  },
  {
    id: 'hex-url',
    label: 'URL + Nested Hex + Connection String',
    payload:
      'https://ops.example.internal/debug?payload=7b2273657276696365223a2262696c6c696e67222c226d61784279746573223a353234323838302c227473223a313733333835303030307d&conn=Server%3Ddb.internal%3BDatabase%3DOrders%3BPwd%3DSuperSecret99%21',
  },
];
