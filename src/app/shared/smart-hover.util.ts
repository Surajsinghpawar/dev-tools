import { parseCronExpression } from '../dotnet-tools/cron-tool/cron.util';

export type SmartHoverKind =
  | 'timestamp'
  | 'duration'
  | 'ulid'
  | 'uuidv7'
  | 'uuid'
  | 'bytes'
  | 'color'
  | 'jwt'
  | 'cidr'
  | 'http'
  | 'cron'
  | 'base64'
  | 'chmod';

export interface SmartHoverInfo {
  kind: SmartHoverKind;
  badge: string;
  primary: string;
  secondary?: string;
  swatch?: string;
}

const MIN_EPOCH_SEC = 1_000_000_000; // 2001-09-09T01:46:40Z
const MAX_EPOCH_SEC = 4_102_444_800; // 2100-01-01T00:00:00Z

const CROCKFORD_MAP: Record<string, number> = (() => {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const map: Record<string, number> = {};
  for (let i = 0; i < alphabet.length; i++) {
    map[alphabet[i]] = i;
    map[alphabet[i].toLowerCase()] = i;
  }
  return map;
})();

const DURATION_KEY_RE = /(?:^|[_.\-])(ttl|expir(?:y|es|ation|esIn|esAt)?|max[_-]?age|duration|timeout|connect[_-]?timeout|read[_-]?timeout|write[_-]?timeout|idle[_-]?timeout|socket[_-]?timeout|delay|initial[_-]?delay|retry[_-]?delay|interval|cooldown|retention|latency|elapsed|uptime|wait|backoff|window|keep[_-]?alive|heartbeat|grace[_-]?period|lease|lifetime|max[_-]?lifetime|period|periodSeconds|initialDelaySeconds|timeoutSeconds|terminationGracePeriodSeconds|tokenValidity)(?:[_.\-]?(?:ms|ns|us|s|sec|secs|seconds|min|mins|minutes|hr|hrs|hours|millis|nanos|micros))?$/i;
const BYTE_KEY_RE = /(?:^|[_.\-])(bytes|byteSize|contentLength|fileSize|payloadSize|heapSize|memory|quota|maxBytes|minBytes|maxFileSize|maxRequestSize|bufferSize|chunkSize|limitBytes|diskSpace|maxPayload|maxSize|size)(?:[_.\-]?bytes)?$/i;
const HTTP_STATUS_KEY_RE = /^(?:status|statusCode|httpStatus|http_status|responseCode|status_code|http_code|code)$/i;
const PERM_KEY_RE = /(?:^|[_.\-])(chmod|perm|permissions|fileMode|umask|mode)$/i;
const CRON_KEY_RE = /(?:^|[_.\-])(cron|schedule|cronExpression|trigger)$/i;

const HTTP_STATUS_MAP: Record<number, { text: string; group: string }> = {
  100: { text: 'Continue', group: '1xx Informational' },
  101: { text: 'Switching Protocols', group: '1xx Informational' },
  200: { text: 'OK', group: '2xx Success' },
  201: { text: 'Created', group: '2xx Success' },
  202: { text: 'Accepted', group: '2xx Success' },
  204: { text: 'No Content', group: '2xx Success' },
  206: { text: 'Partial Content', group: '2xx Success' },
  301: { text: 'Moved Permanently', group: '3xx Redirection' },
  302: { text: 'Found (Temporary Redirect)', group: '3xx Redirection' },
  304: { text: 'Not Modified', group: '3xx Redirection · Cache hit' },
  307: { text: 'Temporary Redirect', group: '3xx Redirection' },
  308: { text: 'Permanent Redirect', group: '3xx Redirection' },
  400: { text: 'Bad Request', group: '4xx Client Error' },
  401: { text: 'Unauthorized', group: '4xx Client Error · Auth required' },
  403: { text: 'Forbidden', group: '4xx Client Error · Permission denied' },
  404: { text: 'Not Found', group: '4xx Client Error' },
  405: { text: 'Method Not Allowed', group: '4xx Client Error' },
  408: { text: 'Request Timeout', group: '4xx Client Error' },
  409: { text: 'Conflict', group: '4xx Client Error' },
  410: { text: 'Gone', group: '4xx Client Error' },
  413: { text: 'Payload Too Large', group: '4xx Client Error' },
  415: { text: 'Unsupported Media Type', group: '4xx Client Error' },
  422: { text: 'Unprocessable Content', group: '4xx Client Error · Validation' },
  429: { text: 'Too Many Requests', group: '4xx Client Error · Rate limited' },
  500: { text: 'Internal Server Error', group: '5xx Server Error' },
  501: { text: 'Not Implemented', group: '5xx Server Error' },
  502: { text: 'Bad Gateway', group: '5xx Server Error · Upstream failure' },
  503: { text: 'Service Unavailable', group: '5xx Server Error · Overloaded/down' },
  504: { text: 'Gateway Timeout', group: '5xx Server Error · Upstream timeout' },
};

const DOTNET_EPOCH_TICKS_OFFSET = 621_355_968_000_000_000n;
const UUID_V1_EPOCH_MS_OFFSET = 12_219_292_800_000; // 1582-10-15 -> 1970-01-01 in ms

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Formats an epoch millisecond timestamp in readable local wall time + UTC ISO + relative offset. */
export function formatEpochReadable(ms: number, nowMs = Date.now()): { local: string; utc: string; relative: string } {
  const date = new Date(ms);
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const mins = pad2(date.getMinutes());
  const secs = pad2(date.getSeconds());

  const tzOffsetMin = -date.getTimezoneOffset();
  const tzSign = tzOffsetMin >= 0 ? '+' : '-';
  const absTz = Math.abs(tzOffsetMin);
  const tzLabel = `UTC${tzSign}${pad2(Math.floor(absTz / 60))}:${pad2(absTz % 60)}`;

  return {
    local: `${year}-${month}-${day} ${hours}:${mins}:${secs} (${tzLabel})`,
    utc: date.toISOString().replace('T', ' ').replace('.000Z', ' UTC').replace('Z', ' UTC'),
    relative: formatRelativeTime(ms, nowMs),
  };
}

/** Formats a relative difference against nowMs in human-readable form. */
export function formatRelativeTime(targetMs: number, nowMs = Date.now()): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 5) return 'just now';

  const suffix = diffSec >= 0 ? 'from now' : 'ago';
  if (abs < 60) return `${abs}s ${suffix}`;
  if (abs < 3600) {
    const m = Math.floor(abs / 60);
    const s = abs % 60;
    return `${m}m${s > 0 ? ` ${s}s` : ''} ${suffix}`;
  }
  if (abs < 86400) {
    const h = Math.floor(abs / 3600);
    const m = Math.floor((abs % 3600) / 60);
    return `${h}h${m > 0 ? ` ${m}m` : ''} ${suffix}`;
  }
  const d = Math.floor(abs / 86400);
  if (d < 365) {
    const h = Math.floor((abs % 86400) / 3600);
    return `${d}d${h > 0 ? ` ${h}h` : ''} ${suffix}`;
  }
  const y = Math.floor(d / 365);
  const remDays = d % 365;
  return `${y}y${remDays > 0 ? ` ${remDays}d` : ''} ${suffix}`;
}

/** Formats a duration given in milliseconds into human-readable units. */
export function formatDurationMs(totalMs: number): string {
  if (!Number.isFinite(totalMs) || totalMs < 0) return '';
  if (totalMs < 1000) return `${Math.round(totalMs * 100) / 100} ms`;

  const totalSec = totalMs / 1000;
  if (totalSec < 60) {
    const rounded = Math.round(totalSec * 100) / 100;
    return `${rounded} s`;
  }

  let rem = Math.floor(totalSec);
  const days = Math.floor(rem / 86400);
  rem %= 86400;
  const hours = Math.floor(rem / 3600);
  rem %= 3600;
  const minutes = Math.floor(rem / 60);
  const seconds = rem % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 && parts.length < 3) parts.push(`${seconds}s`);
  return parts.join(' ') || '0s';
}

function formatReadableBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let val = bytes / 1024;
  let unitIndex = 0;
  while (val >= 1024 && unitIndex < units.length - 1) {
    val /= 1024;
    unitIndex++;
  }
  return `${val.toFixed(2)} ${units[unitIndex]}`;
}

/** Decodes a ULID's leading 10 Crockford Base32 characters into Unix ms. */
export function decodeUlidTimestampMs(ulid: string): number | null {
  const clean = ulid.trim();
  if (!/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(clean)) return null;
  let ts = 0;
  for (let i = 0; i < 10; i++) {
    const val = CROCKFORD_MAP[clean[i]];
    if (val === undefined) return null;
    ts = ts * 32 + val;
  }
  if (ts < MIN_EPOCH_SEC * 1000 || ts > MAX_EPOCH_SEC * 1000) return null;
  return ts;
}

/** Decodes a UUID v7 string's leading 48-bit millisecond timestamp. */
export function decodeUuidV7TimestampMs(uuid: string): number | null {
  const clean = uuid.trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clean)) {
    return null;
  }
  const hex48 = clean.slice(0, 8) + clean.slice(9, 13);
  const ts = parseInt(hex48, 16);
  if (!Number.isFinite(ts) || ts < MIN_EPOCH_SEC * 1000 || ts > MAX_EPOCH_SEC * 1000) return null;
  return ts;
}

function inspectNumericEpoch(clean: string, nowMs: number): SmartHoverInfo | null {
  // Integer or fractional 10-digit Unix seconds (2001..2100)
  if (/^\d{10}(?:\.\d{1,9})?$/.test(clean)) {
    const sec = Number(clean);
    if (sec >= MIN_EPOCH_SEC && sec <= MAX_EPOCH_SEC) {
      const f = formatEpochReadable(Math.round(sec * 1000), nowMs);
      return {
        kind: 'timestamp',
        badge: 'Epoch · sec',
        primary: f.local,
        secondary: `${f.utc} · ${f.relative}`,
      };
    }
    return null;
  }

  // 13-digit Unix milliseconds
  if (/^\d{13}$/.test(clean)) {
    const ms = Number(clean);
    if (ms >= MIN_EPOCH_SEC * 1000 && ms <= MAX_EPOCH_SEC * 1000) {
      const f = formatEpochReadable(ms, nowMs);
      return {
        kind: 'timestamp',
        badge: 'Epoch · ms',
        primary: f.local,
        secondary: `${f.utc} · ${f.relative}`,
      };
    }
    return null;
  }

  // 16-digit Unix microseconds
  if (/^\d{16}$/.test(clean)) {
    try {
      const us = BigInt(clean);
      const minUs = BigInt(MIN_EPOCH_SEC) * 1_000_000n;
      const maxUs = BigInt(MAX_EPOCH_SEC) * 1_000_000n;
      if (us >= minUs && us <= maxUs) {
        const ms = Number(us / 1000n);
        const f = formatEpochReadable(ms, nowMs);
        return {
          kind: 'timestamp',
          badge: 'Epoch · µs',
          primary: f.local,
          secondary: `${f.utc} · ${f.relative}`,
        };
      }
    } catch {
      return null;
    }
  }

  // 18-digit .NET DateTime.Ticks (years ~1902..2140)
  if (/^\d{18}$/.test(clean)) {
    try {
      const ticks = BigInt(clean);
      if (ticks >= 600_000_000_000_000_000n && ticks <= 675_000_000_000_000_000n) {
        const ms = Number((ticks - DOTNET_EPOCH_TICKS_OFFSET) / 10_000n);
        const f = formatEpochReadable(ms, nowMs);
        return {
          kind: 'timestamp',
          badge: 'C# .NET Ticks',
          primary: f.local,
          secondary: `${f.utc} · ${Math.trunc(ms / 1000)}s`,
        };
      }
    } catch {
      return null;
    }
  }

  // 19-digit Unix nanoseconds
  if (/^\d{19}$/.test(clean)) {
    try {
      const ns = BigInt(clean);
      const minNs = BigInt(MIN_EPOCH_SEC) * 1_000_000_000n;
      const maxNs = BigInt(MAX_EPOCH_SEC) * 1_000_000_000n;
      if (ns >= minNs && ns <= maxNs) {
        const ms = Number(ns / 1_000_000n);
        const f = formatEpochReadable(ms, nowMs);
        return {
          kind: 'timestamp',
          badge: 'Epoch · ns',
          primary: f.local,
          secondary: `${f.utc} · ${f.relative}`,
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function inspectIsoTimestamp(clean: string, nowMs: number): SmartHoverInfo | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(clean);
  if (!m) return null;
  const isoCandidate = m[4] ? clean.replace(' ', 'T') : `${clean}T00:00:00Z`;
  const ms = Date.parse(isoCandidate);
  if (!Number.isFinite(ms)) return null;
  const f = formatEpochReadable(ms, nowMs);
  return {
    kind: 'timestamp',
    badge: m[4] ? 'ISO Date' : 'Calendar Date',
    primary: `${f.local} (${f.relative})`,
    secondary: `Unix ${Math.trunc(ms / 1000)} · ${ms} ms`,
  };
}

function inspectExplicitUnitLiteral(clean: string): SmartHoverInfo | null {
  const subSec = /^(\d+(?:\.\d+)?)(ms|us|µs|ns)$/i.exec(clean);
  if (subSec) {
    const val = Number(subSec