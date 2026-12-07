export type TokenFormat = 'uuid' | 'uuidv7' | 'uuidv5' | 'ulid' | 'hex' | 'base64url' | 'alnum';

export const UUID_NAMESPACES: Record<string, string> = {
  DNS: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
  URL: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
  OID: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
  X500: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
};

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function formatUuidBytes(b: Uint8Array, options?: { uppercase?: boolean; hyphens?: boolean }): string {
  const hex = Array.from(b, byte => byte.toString(16).padStart(2, '0')).join('');
  let uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  if (options?.hyphens === false) uuid = uuid.replace(/-/g, '');
  if (options?.uppercase) uuid = uuid.toUpperCase();
  return uuid;
}

function uuidToBytes(uuid: string): Uint8Array | null {
  const clean = uuid.replace(/-/g, '').trim();
  if (!/^[0-9a-f]{32}$/i.test(clean)) return null;
  const out = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function generateUuidV4(options?: { uppercase?: boolean; hyphens?: boolean }): string {
  let uuid: string;
  if (typeof crypto.randomUUID === 'function') {
    uuid = crypto.randomUUID();
  } else {
    const b = randomBytes(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    return formatUuidBytes(b, options);
  }
  if (options?.hyphens === false) uuid = uuid.replace(/-/g, '');
  if (options?.uppercase) uuid = uuid.toUpperCase();
  return uuid;
}

/** Generates an RFC 9562 time-ordered UUID v7 with 48-bit millisecond timestamp + CSPRNG random bits. */
export function generateUuidV7(nowMs = Date.now(), options?: { uppercase?: boolean; hyphens?: boolean }): string {
  const b = randomBytes(16);
  const t = BigInt(Math.max(0, Math.floor(nowMs)));
  b[0] = Number((t >> 40n) & 0xffn);
  b[1] = Number((t >> 32n) & 0xffn);
  b[2] = Number((t >> 24n) & 0xffn);
  b[3] = Number((t >> 16n) & 0xffn);
  b[4] = Number((t >> 8n) & 0xffn);
  b[5] = Number(t & 0xffn);
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  return formatUuidBytes(b, options);
}

/** Generates an RFC 4122 deterministic SHA-1 UUID v5 from a namespace UUID and name string. */
export async function generateUuidV5(
  namespaceUuid: string,
  name: string,
  options?: { uppercase?: boolean; hyphens?: boolean }
): Promise<string> {
  const nsBytes = uuidToBytes(namespaceUuid) ?? uuidToBytes(UUID_NAMESPACES['DNS'])!;
  const nameBytes = new TextEncoder().encode(name);
  const input = new Uint8Array(nsBytes.length + nameBytes.length);
  input.set(nsBytes, 0);
  input.set(nameBytes, nsBytes.length);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', input)).slice(0, 16);
  digest[6] = (digest[6] & 0x0f) | 0x50;
  digest[8] = (digest[8] & 0x3f) | 0x80;
  return formatUuidBytes(digest, options);
}

export function generateUlid(nowMs = Date.now(), uppercase = true): string {
  let t = Math.max(0, Math.floor(nowMs));
  let timePart = '';
  for (let i = 0; i < 10; i++) {
    timePart = CROCKFORD[t % 32] + timePart;
    t = Math.floor(t / 32);
  }
  const bytes = randomBytes(16);
  let randPart = '';
  for (let i = 0; i < 16; i++) {
    randPart += CROCKFORD[bytes[i] % 32];
  }
  const id = `${timePart}${randPart}`;
  return uppercase ? id : id.toLowerCase();
}

export function generateHexToken(byteLen = 16, uppercase = false): string {
  const bytes = randomBytes(byteLen);
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return uppercase ? hex.toUpperCase() : hex;
}

export function generateBase64UrlToken(byteLen = 24): string {
  const bytes = randomBytes(byteLen);
  const bin = Array.from(bytes, b => String.fromCharCode(b)).join('');
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateAlnumToken(length = 24): string {
  const result: string[] = [];
  const maxValid = 256 - (256 % ALNUM.length);
  while (result.length < length) {
    const bytes = randomBytes(length * 2);
    for (const b of bytes) {
      if (b < maxValid) {
        result.push(ALNUM[b % ALNUM.length]);
        if (result.length === length) break;
      }
    }
  }
  return result.join('');
}

export type BulkTokenFormat = 'lines' | 'json' | 'sql' | 'csharp';

export function formatBulkTokens(items: string[], format: BulkTokenFormat): string {
  switch (format) {
    case 'json':
      return JSON.stringify(items, null, 2);
    case 'sql':
      return items.map(v => `'${v.replace(/'/g, "''")}'`).join(', ');
    case 'csharp':
      return `new[] { ${items.map(v => JSON.stringify(v)).join(', ')} }`;
    default:
      return items.join('\n');
  }
}

export interface InspectedToken {
  kind: 'UUID' | 'ULID';
  version?: string;
  variant?: string;
  canonical: string;
  uppercase: string;
  urn?: string;
  base64?: string;
  timestampMs?: number;
  isoUtc?: string;
}

export function inspectUuidOrUlid(raw: string): InspectedToken | null {
  const trimmed = raw.trim().replace(/^urn:uuid:/i, '');
  if (!trimmed) return null;

  const cleanHex = trimmed.replace(/-/g, '');
  if (/^[0-9a-f]{32}$/i.test(cleanHex)) {
    const low = cleanHex.toLowerCase();
    const canonical = `${low.slice(0, 8)}-${low.slice(8, 12)}-${low.slice(12, 16)}-${low.slice(16, 20)}-${low.slice(20, 32)}`;
    const versionNibble = parseInt(low[12], 16);
    const variantByte = parseInt(low.slice(16, 18), 16);
    let variant = 'RFC 4122 / 9562';
    if ((variantByte & 0x80) === 0) variant = 'NCS backward compatibility';
    else if ((variantByte & 0xe0) === 0xc0) variant = 'Microsoft COM / GUID';
    else if ((variantByte & 0xe0) === 0xe0) variant = 'Future reserved';

    const bytes = new Uint8Array(16);
    for (let i = 0; i < 16; i++) bytes[i] = parseInt(low.slice(i * 2, i * 2 + 2), 16);
    const bin = Array.from(bytes, b => String.fromCharCode(b)).join('');

    let timestampMs: number | undefined;
    let isoUtc: string | undefined;
    if (versionNibble === 7) {
      const hex48 = low.slice(0, 12);
      const ms = parseInt(hex48, 16);
      if (Number.isFinite(ms) && ms > 0) {
        timestampMs = ms;
        isoUtc = new Date(ms).toISOString();
      }
    }

    return {
      kind: 'UUID',
      version: `v${versionNibble}`,
      variant,
      canonical,
      uppercase: canonical.toUpperCase(),
      urn: `urn:uuid:${canonical}`,
      base64: btoa(bin),
      timestampMs,
      isoUtc,
    };
  }

  if (/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(trimmed)) {
    const up = trimmed.toUpperCase();
    let ts = 0;
    for (let i = 0; i < 10; i++) {
      const idx = CROCKFORD.indexOf(up[i]);
      if (idx === -1) return null;
      ts = ts * 32 + idx;
    }
    return {
      kind: 'ULID',
      canonical: up,
      uppercase: up,
      timestampMs: ts,
      isoUtc: new Date(ts).toISOString(),
    };
  }

  return null;
}

/** Wraps a UUID/token in curly braces ({...}). */
export function formatBracedToken(val: string): string {
  const trimmed = val.trim().replace(/^\{|\}$/g, '');
  return `{${trimmed}}`;
}

/** Formats a UUID as C# Guid.Parse("..."). */
export function formatCsharpGuidParse(val: string): string {
  return `Guid.Parse(${JSON.stringify(val.trim())})`;
}

/** Formats a UUID or hex/ASCII token as comma-separated 0xHH hex bytes. */
export function formatTokenAsHexBytes(val: string): string {
  const hexCandidate = val.replace(/-/g, '').trim();
  if (/^[0-9a-f]+$/i.test(hexCandidate) && hexCandidate.length % 2 === 0 && hexCandidate.length > 0) {
    const pairs: string[] = [];
    for (let i = 0; i < hexCandidate.length; i += 2) {
      pairs.push(`0x${hexCandidate.slice(i, i + 2).toLowerCase()}`);
    }
    return pairs.join(', ');
  }
  const bytes = new TextEncoder().encode(val);
  return Array.from(bytes, b => `0x${b.toString(16).padStart(2, '0')}`).join(', ');
}
