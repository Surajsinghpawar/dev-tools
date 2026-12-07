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
    const val = Number(subSec[1]);
    const unit = subSec[2].toLowerCase();
    const ms = unit === 'ms' ? val : unit === 'ns' ? val / 1_000_000 : val / 1000;
    const formatted = formatDurationMs(ms);
    if (!formatted) return null;
    return {
      kind: 'duration',
      badge: `Duration · ${subSec[2]}`,
      primary: formatted,
      secondary: `${val.toLocaleString()} ${subSec[2]}`,
    };
  }

  if (/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.test(clean) && clean.length >= 3) {
    const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(clean);
    if (m && (m[1] || m[2] || m[3] || m[4])) {
      const totalMs =
        (Number(m[1] || 0) * 86_400 +
          Number(m[2] || 0) * 3_600 +
          Number(m[3] || 0) * 60 +
          Number(m[4] || 0)) * 1000;
      const formatted = formatDurationMs(totalMs);
      if (formatted) {
        return {
          kind: 'duration',
          badge: 'ISO Duration',
          primary: formatted,
          secondary: `${Math.round(totalMs / 1000).toLocaleString()} seconds`,
        };
      }
    }
  }

  const byteQty = /^(\d+(?:\.\d+)?)(Ki|Mi|Gi|Ti|KiB|MiB|GiB|TiB|KB|MB|GB|TB)$/i.exec(clean);
  if (byteQty) {
    const val = Number(byteQty[1]);
    const u = byteQty[2].toLowerCase();
    const binary = u.endsWith('i') || u.endsWith('ib');
    const base = binary ? 1024 : 1000;
    const pow = u.startsWith('k') ? 1 : u.startsWith('m') ? 2 : u.startsWith('g') ? 3 : 4;
    const bytes = Math.round(val * Math.pow(base, pow));
    return {
      kind: 'bytes',
      badge: `Size · ${byteQty[2]}`,
      primary: `${bytes.toLocaleString()} bytes`,
      secondary: formatReadableBytes(bytes),
    };
  }

  return null;
}

function inspectContextualDurationOrSize(clean: string, contextKey: string): SmartHoverInfo | null {
  if (!/^\d+(?:\.\d+)?$/.test(clean)) return null;
  const num = Number(clean);
  if (!Number.isFinite(num) || num < 0) return null;

  if (DURATION_KEY_RE.test(contextKey)) {
    let ms = num * 1000;
    let unit = 'sec';
    if (/(?:_?ns|nanos|nanoseconds)$/i.test(contextKey)) {
      ms = num / 1_000_000;
      unit = 'ns';
    } else if (/(?:_?us|micros|microseconds)$/i.test(contextKey)) {
      ms = num / 1000;
      unit = 'µs';
    } else if (/(?:_?ms|millis|milliseconds|Millis|Ms)$/i.test(contextKey)) {
      ms = num;
      unit = 'ms';
    } else if (/(?:_?mins?|minutes|Minutes)$/i.test(contextKey)) {
      ms = num * 60_000;
      unit = 'min';
    } else if (/(?:_?hrs?|hours|Hours)$/i.test(contextKey)) {
      ms = num * 3_600_000;
      unit = 'hr';
    }
    const formatted = formatDurationMs(ms);
    if (!formatted) return null;
    return {
      kind: 'duration',
      badge: `Duration · ${unit}`,
      primary: formatted,
      secondary: `${num.toLocaleString()} ${unit}`,
    };
  }

  if (BYTE_KEY_RE.test(contextKey) && num >= 1024) {
    return {
      kind: 'bytes',
      badge: 'Size',
      primary: formatReadableBytes(num),
      secondary: `${Math.round(num).toLocaleString()} bytes`,
    };
  }

  if (PERM_KEY_RE.test(contextKey) && /^0?[0-7]{3}$/.test(clean)) {
    const oct = clean.slice(-3);
    const decodeTriad = (d: string) => {
      const n = Number(d);
      return `${n & 4 ? 'r' : '-'}${n & 2 ? 'w' : '-'}${n & 1 ? 'x' : '-'}`;
    };
    const rwx = `${decodeTriad(oct[0])}${decodeTriad(oct[1])}${decodeTriad(oct[2])}`;
    return {
      kind: 'chmod',
      badge: `POSIX · ${oct}`,
      primary: rwx,
      secondary: `Owner ${decodeTriad(oct[0])} · Group ${decodeTriad(oct[1])} · Other ${decodeTriad(oct[2])}`,
    };
  }

  if (HTTP_STATUS_KEY_RE.test(contextKey) && /^\d{3}$/.test(clean)) {
    const code = Number(clean);
    const entry = HTTP_STATUS_MAP[code];
    if (entry) {
      return {
        kind: 'http',
        badge: 'HTTP Status',
        primary: `${code} ${entry.text}`,
        secondary: entry.group,
      };
    }
  }

  return null;
}

function parseColorFunctionOrHex(clean: string): SmartHoverInfo | null {
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(clean)) {
    let hex = clean.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex.split('').map(c => c + c).join('');
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const a = hex.length === 8 ? Math.round((parseInt(hex.slice(6, 8), 16) / 255) * 100) / 100 : null;
    const rgb = a !== null ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
    return {
      kind: 'color',
      badge: 'Hex Color',
      primary: rgb,
      secondary: clean.toUpperCase(),
      swatch: clean,
    };
  }

  const rgbM = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/i.exec(clean);
  if (rgbM) {
    const r = Math.min(255, Number(rgbM[1]));
    const g = Math.min(255, Number(rgbM[2]));
    const b = Math.min(255, Number(rgbM[3]));
    const hex = `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    return {
      kind: 'color',
      badge: 'RGB Color',
      primary: hex,
      secondary: clean,
      swatch: `rgb(${r}, ${g}, ${b})`,
    };
  }

  const hslM = /^hsla?\(\s*(\d{1,3}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)%\s*,\s*(\d{1,3}(?:\.\d+)?)%(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/i.exec(clean);
  if (hslM) {
    const h = ((Number(hslM[1]) % 360) + 360) % 360;
    const s = Math.min(100, Number(hslM[2])) / 100;
    const l = Math.min(100, Number(hslM[3])) / 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => {
      const k = (n + h / 30) % 12;
      const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color);
    };
    const [r, g, b] = [f(0), f(8), f(4)];
    const hex = `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    return {
      kind: 'color',
      badge: 'HSL Color',
      primary: `${hex} · rgb(${r}, ${g}, ${b})`,
      secondary: clean,
      swatch: `hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
    };
  }

  return null;
}

function inspectJwtToken(clean: string, nowMs: number): SmartHoverInfo | null {
  if (!/^eyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(clean)) return null;
  try {
    const decodePart = (seg: string): Record<string, unknown> => {
      const b64 = seg.replace(/-/g, '+').replace(/_/g, '/').padEnd(seg.length + ((4 - (seg.length % 4)) % 4), '=');
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    };
    const header = decodePart(clean.split('.')[0]);
    const payload = decodePart(clean.split('.')[1]);
    const alg = typeof header['alg'] === 'string' ? header['alg'] : 'JWT';
    const sub = typeof payload['sub'] === 'string' ? payload['sub'] : undefined;
    const exp = typeof payload['exp'] === 'number' ? payload['exp'] : undefined;
    let status = sub ? `sub: ${sub}` : 'Decoded JWT payload';
    if (exp !== undefined) {
      const f = formatEpochReadable(exp * 1000, nowMs);
      status = `${exp * 1000 <= nowMs ? 'Expired' : 'Valid'} (${f.relative})${sub ? ` · ${sub}` : ''}`;
    }
    const keys = Object.keys(payload).slice(0, 6).join(', ');
    return {
      kind: 'jwt',
      badge: `JWT · ${alg}`,
      primary: status,
      secondary: keys ? `Claims: ${keys}` : undefined,
    };
  } catch {
    return null;
  }
}

function inspectUuidAllVersions(clean: string, nowMs: number): SmartHoverInfo | null {
  const m = /^[0-9a-f]{8}-[0-9a-f]{4}-([0-9a-f])[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/i.exec(clean);
  if (!m) return null;
  const ver = parseInt(m[1], 16);
  const compact = clean.replace(/-/g, '').toLowerCase();

  if (compact === '0'.repeat(32)) {
    return { kind: 'uuid', badge: 'Nil UUID', primary: 'All-zero UUID', secondary: 'urn:uuid:' + clean.toLowerCase() };
  }

  if (ver === 1) {
    const hex60 = compact.slice(13, 16) + compact.slice(8, 12) + compact.slice(0, 8);
    const intervals = BigInt('0x' + hex60);
    const ms = Number(intervals / 10_000n) - UUID_V1_EPOCH_MS_OFFSET;
    if (Number.isFinite(ms) && ms > 0 && ms <= MAX_EPOCH_SEC * 1000) {
      const f = formatEpochReadable(ms, nowMs);
      return {
        kind: 'uuid',
        badge: 'UUID v1 Timestamp',
        primary: f.local,
        secondary: `${f.utc} · ${f.relative}`,
      };
    }
  }

  const label = ver === 4 ? 'Random (RFC 4122)' : ver === 5 ? 'SHA-1 Name (Deterministic)' : ver === 3 ? 'MD5 Name' : `RFC 9562 v${ver}`;
  return {
    kind: 'uuid',
    badge: `UUID v${ver}`,
    primary: label,
    secondary: `urn:uuid:${clean.toLowerCase()}`,
  };
}

function inspectCidrOrNetmask(clean: string): SmartHoverInfo | null {
  const cidrM = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(clean);
  if (cidrM) {
    const octs = [Number(cidrM[1]), Number(cidrM[2]), Number(cidrM[3]), Number(cidrM[4])];
    const prefix = Number(cidrM[5]);
    if (octs.some(o => o > 255) || prefix < 0 || prefix > 32) return null;
    const ipInt = (((octs[0] << 24) | (octs[1] << 16) | (octs[2] << 8) | octs[3]) >>> 0);
    const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const netInt = (ipInt & maskInt) >>> 0;
    const bcastInt = (netInt | (~maskInt >>> 0)) >>> 0;
    const toIp = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
    const total = Math.pow(2, 32 - prefix);
    const usable = prefix <= 30 ? total - 2 : prefix === 32 ? 1 : 2;
    const first = prefix <= 30 ? toIp((netInt + 1) >>> 0) : toIp(netInt);
    const last = prefix <= 30 ? toIp((bcastInt - 1) >>> 0) : toIp(bcastInt);
    return {
      kind: 'cidr',
      badge: `IPv4 CIDR · /${prefix}`,
      primary: `${first} – ${last}`,
      secondary: `${usable.toLocaleString()} usable IPs · Mask ${toIp(maskInt)}`,
    };
  }

  const maskM = /^(255)\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(clean);
  if (maskM) {
    const octs = [255, Number(maskM[2]), Number(maskM[3]), Number(maskM[4])];
    if (octs.some(o => o > 255)) return null;
    const maskInt = (((octs[0] << 24) | (octs[1] << 16) | (octs[2] << 8) | octs[3]) >>> 0);
    const bin = maskInt.toString(2).padStart(32, '0');
    if (!/^1*0*$/.test(bin)) return null;
    const prefix = bin.indexOf('0') === -1 ? 32 : bin.indexOf('0');
    const wildInt = (~maskInt) >>> 0;
    const toIp = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
    const total = Math.pow(2, 32 - prefix);
    return {
      kind: 'cidr',
      badge: `Subnet Mask · /${prefix}`,
      primary: `Wildcard ${toIp(wildInt)}`,
      secondary: `${total.toLocaleString()} total addresses`,
    };
  }

  return null;
}

function inspectBase64Snippet(clean: string): SmartHoverInfo | null {
  if (clean.length < 8 || clean.length > 512) return null;
  if (!clean.startsWith('eyJ') && !/^[A-Za-z0-9+/_-]{6,}={1,2}$/.test(clean)) return null;
  if (clean.includes('.')) return null;
  try {
    const norm = clean.replace(/-/g, '+').replace(/_/g, '/');
    const padded = norm.padEnd(norm.length + ((4 - (norm.length % 4)) % 4), '=');
    const bin = atob(padded);
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (!text || /[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(text)) return null;
    const preview = text.length > 88 ? text.slice(0, 88) + '…' : text;
    return {
      kind: 'base64',
      badge: 'Base64 · UTF-8',
      primary: preview,
      secondary: `Decoded length: ${text.length} chars`,
    };
  } catch {
    return null;
  }
}

function inspectCronExpr(clean: string, contextKey: string, nowMs: number): SmartHoverInfo | null {
  const t = clean.trim();
  const isMacro = /^@(?:yearly|annually|monthly|weekly|daily|midnight|hourly)$/i.test(t);
  const parts = t.split(/\s+/);
  const looksLikeCron = isMacro || ((parts.length === 5 || parts.length === 6) && /[*\/,-]/.test(t) && /^[*0-9A-Za-z,/\-?]+$/.test(parts.join('')));
  if (!looksLikeCron && !CRON_KEY_RE.test(contextKey)) return null;
  if (!isMacro && parts.length !== 5 && parts.length !== 6) return null;
  try {
    const parsed = parseCronExpression(t, new Date(nowMs), 1);
    const nextRun = parsed.nextRuns[0]?.utc ?? '';
    return {
      kind: 'cron',
      badge: parsed.dialect === 'ncrontab6' ? 'CRON · 6-field' : 'CRON · 5-field',
      primary: parsed.summary,
      secondary: nextRun ? `Next UTC: ${nextRun}` : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Inspects a hovered token (and optional enclosing JSON/property key) and returns
 * a human-readable interpretation for timestamps, .NET ticks, ISO dates, durations,
 * sizes, ULIDs, UUIDs, JWTs, CIDRs, HTTP status codes, Base64, colors, permissions, or CRON.
 */
export function inspectHoverToken(rawToken: string, contextKey = '', nowMs = Date.now()): SmartHoverInfo | null {
  let clean = rawToken.trim().replace(/^["'`({\[]+/, '');
  while (clean) {
    const next = clean.replace(/["'`,;\]}]+$/, '');
    if (next !== clean) {
      clean = next;
      continue;
    }
    if (clean.endsWith(')') && (clean.match(/\)/g)?.length ?? 0) > (clean.match(/\(/g)?.length ?? 0)) {
      clean = clean.slice(0, -1);
      continue;
    }
    break;
  }
  clean = clean.trim();
  if (!clean) return null;

  const jwt = inspectJwtToken(clean, nowMs);
  if (jwt) return jwt;

  const b64 = inspectBase64Snippet(clean);
  if (b64) return b64;

  const color = parseColorFunctionOrHex(clean);
  if (color) return color;

  const cron = inspectCronExpr(clean, contextKey, nowMs);
  if (cron) return cron;

  if (clean.length > 64) return null;

  const epoch = inspectNumericEpoch(clean, nowMs);
  if (epoch) return epoch;

  const iso = inspectIsoTimestamp(clean, nowMs);
  if (iso) return iso;

  const explicitUnit = inspectExplicitUnitLiteral(clean);
  if (explicitUnit) return explicitUnit;

  const cidr = inspectCidrOrNetmask(clean);
  if (cidr) return cidr;

  if (contextKey) {
    const ctx = inspectContextualDurationOrSize(clean, contextKey);
    if (ctx) return ctx;
  }

  const ulidMs = decodeUlidTimestampMs(clean);
  if (ulidMs !== null) {
    const f = formatEpochReadable(ulidMs, nowMs);
    return {
      kind: 'ulid',
      badge: 'ULID Timestamp',
      primary: f.local,
      secondary: `${f.utc} · ${f.relative}`,
    };
  }

  const v7Ms = decodeUuidV7TimestampMs(clean);
  if (v7Ms !== null) {
    const f = formatEpochReadable(v7Ms, nowMs);
    return {
      kind: 'uuidv7',
      badge: 'UUID v7 Timestamp',
      primary: f.local,
      secondary: `${f.utc} · ${f.relative}`,
    };
  }

  return inspectUuidAllVersions(clean, nowMs);
}

/**
 * Extracts the nearest token at a 0-based character offset within a line, plus any
 * preceding JSON/YAML/properties key name on the same line for contextual decoding.
 */
export function extractTokenAndKeyAtOffset(line: string, offset: number): { token: string; contextKey: string } | null {
  if (!line || offset < 0 || offset > line.length) return null;

  const colorFnRe = /(?:rgba?|hsla?)\([^)]+\)/gi;
  let cm: RegExpExecArray | null;
  while ((cm = colorFnRe.exec(line)) !== null) {
    if (offset >= cm.index && offset <= cm.index + cm[0].length) {
      const before = line.slice(0, cm.index);
      const keyMatch = /["']?([A-Za-z_][A-Za-z0-9_.-]{1,64})["']?\s*[:=]\s*["']?$/.exec(before);
      return { token: cm[0], contextKey: keyMatch?.[1] ?? '' };
    }
  }

  const isoRe = /\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?/g;
  let im: RegExpExecArray | null;
  while ((im = isoRe.exec(line)) !== null) {
    if (offset >= im.index && offset <= im.index + im[0].length) {
      const before = line.slice(0, im.index);
      const keyMatch = /["']?([A-Za-z_][A-Za-z0-9_.-]{1,64})["']?\s*[:=]\s*["']?$/.exec(before);
      return { token: im[0], contextKey: keyMatch?.[1] ?? '' };
    }
  }

  const quotedCronRe = /["'](@(?:yearly|annually|monthly|weekly|daily|midnight|hourly)|[*0-9A-Za-z,/\-?]+(?:\s+[*0-9A-Za-z,/\-?]+){4,5})["']/g;
  let qm: RegExpExecArray | null;
  while ((qm = quotedCronRe.exec(line)) !== null) {
    if (offset >= qm.index && offset <= qm.index + qm[0].length) {
      const before = line.slice(0, qm.index);
      const keyMatch = /["']?([A-Za-z_][A-Za-z0-9_.-]{1,64})["']?\s*[:=]\s*$/.exec(before);
      return { token: qm[1], contextKey: keyMatch?.[1] ?? 'cron' };
    }
  }

  const isTokenChar = (ch: string): boolean => /[A-Za-z0-9._#\-+/]/.test(ch);

  let idx = offset;
  if (idx === line.length || (!isTokenChar(line[idx]) && line[idx] !== '=')) {
    if (idx > 0 && isTokenChar(line[idx - 1])) idx -= 1;
    else return null;
  }

  let start = idx;
  while (start > 0 && isTokenChar(line[start - 1])) start--;
  let end = idx + 1;
  while (end < line.length && isTokenChar(line[end])) end++;
  while (end < line.length && line[end] === '=' && start < end && !line.slice(start, end).includes(' ')) {
    end++;
  }

  const token = line.slice(start, end);
  if (!token) return null;

  const before = line.slice(0, start);
  const keyMatch = /["']?([A-Za-z_][A-Za-z0-9_.-]{1,64})["']?\s*[:=]\s*["']?$/.exec(before);
  return {
    token,
    contextKey: keyMatch?.[1] ?? '',
  };
}
