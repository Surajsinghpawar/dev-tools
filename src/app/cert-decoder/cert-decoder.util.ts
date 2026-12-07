export interface Asn1Node {
  tag: number;
  constructed: boolean;
  headerLength: number;
  length: number;
  bytes: Uint8Array;
  children?: Asn1Node[];
}

export interface ParsedCertificate {
  kind: 'x509' | 'jwk';
  version: string;
  serialNumber: string;
  signatureAlgorithm: string;
  publicKeyAlgorithm: string;
  subject: Array<{ key: string; value: string }>;
  issuer: Array<{ key: string; value: string }>;
  notBefore: string;
  notAfter: string;
  validityStatus: 'valid' | 'expired' | 'not-yet-valid' | 'unknown';
  validityText: string;
  sans: string[];
  rawSummaryJson: string;
  derBytes?: Uint8Array;
}

const OID_NAMES: Record<string, string> = {
  '2.5.4.3': 'CN',
  '2.5.4.6': 'C',
  '2.5.4.7': 'L',
  '2.5.4.8': 'ST',
  '2.5.4.10': 'O',
  '2.5.4.11': 'OU',
  '1.2.840.113549.1.9.1': 'emailAddress',
  '1.2.840.113549.1.1.1': 'rsaEncryption',
  '1.2.840.113549.1.1.5': 'sha1WithRSAEncryption',
  '1.2.840.113549.1.1.11': 'sha256WithRSAEncryption',
  '1.2.840.113549.1.1.12': 'sha384WithRSAEncryption',
  '1.2.840.113549.1.1.13': 'sha512WithRSAEncryption',
  '1.2.840.10045.2.1': 'ecPublicKey',
  '1.2.840.10045.4.3.2': 'ecdsa-with-SHA256',
  '1.2.840.10045.4.3.3': 'ecdsa-with-SHA384',
  '2.5.29.17': 'subjectAltName',
};

function decodeBase64Bytes(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean.padEnd(clean.length + (4 - (clean.length % 4)) % 4, '=');
  const bin = atob(padded);
  return Uint8Array.from(bin, ch => ch.charCodeAt(0));
}

export function bytesToHex(bytes: Uint8Array, sep = ':'): string {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0').toUpperCase()).join(sep);
}

/** Parses one ASN.1 DER TLV node recursively for constructed tags. */
export function parseAsn1Node(buf: Uint8Array, offset = 0): { node: Asn1Node; nextOffset: number } {
  if (offset + 2 > buf.length) throw new Error('Truncated ASN.1 DER structure');
  const tag = buf[offset];
  const constructed = (tag & 0x20) !== 0;
  let lenByte = buf[offset + 1];
  let headerLength = 2;
  let length = 0;

  if ((lenByte & 0x80) === 0) {
    length = lenByte;
  } else {
    const numOctets = lenByte & 0x7f;
    if (numOctets === 0 || numOctets > 4 || offset + 2 + numOctets > buf.length) {
      throw new Error('Invalid ASN.1 DER length encoding');
    }
    headerLength += numOctets;
    for (let i = 0; i < numOctets; i++) {
      length = (length << 8) | buf[offset + 2 + i];
    }
  }

  const start = offset + headerLength;
  const end = start + length;
  if (end > buf.length) throw new Error('ASN.1 element exceeds buffer length');

  const bytes = buf.subarray(start, end);
  let children: Asn1Node[] | undefined;
  if (constructed) {
    children = [];
    let pos = start;
    while (pos < end) {
      const child = parseAsn1Node(buf, pos);
      children.push(child.node);
      pos = child.nextOffset;
    }
  }

  return {
    node: { tag, constructed, headerLength, length, bytes, children },
    nextOffset: end,
  };
}

function decodeOid(bytes: Uint8Array): string {
  if (!bytes.length) return '';
  const first = Math.floor(bytes[0] / 40);
  const second = bytes[0] % 40;
  const arcs = [first, second];
  let val = 0;
  for (let i = 1; i < bytes.length; i++) {
    val = (val << 7) | (bytes[i] & 0x7f);
    if ((bytes[i] & 0x80) === 0) {
      arcs.push(val);
      val = 0;
    }
  }
  const oid = arcs.join('.');
  return OID_NAMES[oid] ?? oid;
}

function decodeAsn1String(node: Asn1Node): string {
  if (node.tag === 0x1e) {
    // BMPString (UTF-16BE)
    let s = '';
    for (let i = 0; i + 1 < node.bytes.length; i += 2) {
      s += String.fromCharCode((node.bytes[i] << 8) | node.bytes[i + 1]);
    }
    return s;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(node.bytes);
}

function decodeAsn1Time(node: Asn1Node): Date | null {
  const s = new TextDecoder('ascii').decode(node.bytes).trim();
  const utc = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/.exec(s);
  if (utc) {
    const yy = Number(utc[1]);
    const year = yy >= 50 ? 1900 + yy : 2000 + yy;
    return new Date(Date.UTC(year, Number(utc[2]) - 1, Number(utc[3]), Number(utc[4]), Number(utc[5]), Number(utc[6] ?? '0')));
  }
  const gen = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/.exec(s);
  if (gen) {
    return new Date(Date.UTC(Number(gen[1]), Number(gen[2]) - 1, Number(gen[3]), Number(gen[4]), Number(gen[5]), Number(gen[6] ?? '0')));
  }
  return null;
}

function extractName(nameNode: Asn1Node | undefined): Array<{ key: string; value: string }> {
  const out: Array<{ key: string; value: string }> = [];
  for (const rdnSet of nameNode?.children ?? []) {
    for (const attrSeq of rdnSet.children ?? []) {
      const ch = attrSeq.children ?? [];
      if (ch.length >= 2 && ch[0].tag === 0x06) {
        out.push({ key: decodeOid(ch[0].bytes), value: decodeAsn1String(ch[1]) });
      }
    }
  }
  return out;
}

function extractSans(extWrapper: Asn1Node | undefined): string[] {
  const sans: string[] = [];
  const extSeq = extWrapper?.children?.[0];
  for (const ext of extSeq?.children ?? []) {
    const ch = ext.children ?? [];
    if (ch.length < 2 || ch[0].tag !== 0x06) continue;
    if (decodeOid(ch[0].bytes) !== 'subjectAltName') continue;
    const octetNode = ch.find(c => c.tag === 0x04);
    if (!octetNode) continue;
    try {
      const sanList = parseAsn1Node(octetNode.bytes, 0).node;
      for (const item of sanList.children ?? []) {
        const tagNum = item.tag & 0x1f;
        if (tagNum === 2) {
          sans.push(`DNS:${new TextDecoder('ascii').decode(item.bytes)}`);
        } else if (tagNum === 7 && item.bytes.length === 4) {
          sans.push(`IP:${Array.from(item.bytes).join('.')}`);
        } else if (tagNum === 6) {
          sans.push(`URI:${new TextDecoder('ascii').decode(item.bytes)}`);
        }
      }
    } catch {
      // Ignore malformed SAN extension
    }
  }
  return sans;
}

/** Parses PEM X.509 certificate, standalone SPKI public key PEM, DER, JWK, or JWKS locally in browser memory. */
export function parseCertificateOrJwk(rawInput: string, nowMs = Date.now()): ParsedCertificate {
  const trimmed = rawInput.trim();
  if (!trimmed) throw new Error('Paste a PEM certificate (-----BEGIN CERTIFICATE-----), Public Key PEM, or JWK JSON.');

  if (trimmed.startsWith('{')) {
    const parsedJson = JSON.parse(trimmed) as Record<string, unknown>;
    const keysArr = Array.isArray(parsedJson['keys']) ? (parsedJson['keys'] as Record<string, unknown>[]) : null;
    const jwk = keysArr ? keysArr[0] : parsedJson;
    if (!jwk || !jwk['kty']) throw new Error('JSON must be a valid JWK or JWKS containing a "kty" field.');
    return {
      kind: 'jwk',
      version: keysArr ? `JWKS (${keysArr.length} key${keysArr.length === 1 ? '' : 's'})` : 'JWK',
      serialNumber: String(jwk['kid'] ?? '—'),
      signatureAlgorithm: String(jwk['alg'] ?? '—'),
      publicKeyAlgorithm: `${String(jwk['kty'])}${jwk['crv'] ? ` (${jwk['crv']})` : ''}`,
      subject: Object.entries(jwk)
        .filter(([k]) => ['kty', 'use', 'key_ops', 'alg', 'kid', 'crv'].includes(k))
        .map(([key, value]) => ({ key, value: typeof value === 'string' ? value : JSON.stringify(value) })),
      issuer: [],
      notBefore: '—',
      notAfter: '—',
      validityStatus: 'unknown',
      validityText: keysArr ? `JWKS · Showing key #1 of ${keysArr.length}` : 'JSON Web Key (no fixed X.509 expiry)',
      sans: [],
      rawSummaryJson: JSON.stringify(parsedJson, null, 2),
    };
  }

  const spkiMatch = /-----BEGIN PUBLIC KEY-----([\s\S]+?)-----END PUBLIC KEY-----/.exec(trimmed);
  if (spkiMatch) {
    const derBytes = decodeBase64Bytes(spkiMatch[1]);
    const root = parseAsn1Node(derBytes, 0).node;
    const algOidNode = root.children?.[0]?.children?.[0];
    const algName = algOidNode?.tag === 0x06 ? decodeOid(algOidNode.bytes) : 'Public Key';
    const summary = { format: 'SPKI Public Key (PEM)', algorithm: algName, byteLength: derBytes.length };
    return {
      kind: 'x509',
      version: 'SPKI Public Key',
      serialNumber: '—',
      signatureAlgorithm: '—',
      publicKeyAlgorithm: algName,
      subject: [{ key: 'Type', value: 'SubjectPublicKeyInfo (PEM)' }],
      issuer: [],
      notBefore: '—',
      notAfter: '—',
      validityStatus: 'valid',
      validityText: `SPKI Public Key · ${derBytes.length} bytes`,
      sans: [],
      rawSummaryJson: JSON.stringify(summary, null, 2),
      derBytes,
    };
  }

  const pemMatch = /-----BEGIN CERTIFICATE-----([\s\S]+?)-----END CERTIFICATE-----/.exec(trimmed);
  const b64 = pemMatch ? pemMatch[1] : trimmed;
  const derBytes = decodeBase64Bytes(b64);
  const root = parseAsn1Node(derBytes, 0).node;
  if (root.tag !== 0x30 || !root.children?.length) {
    throw new Error('Expected top-level X.509 Certificate ASN.1 SEQUENCE.');
  }

  const tbs = root.children[0];
  const tbsChildren = tbs.children ?? [];
  let idx = 0;
  let version = 'v1';
  if (tbsChildren[0]?.tag === 0xa0) {
    const vNum = tbsChildren[0].children?.[0]?.bytes?.[0] ?? 0;
    version = `v${vNum + 1}`;
    idx = 1;
  }

  const serialNode = tbsChildren[idx++];
  const sigAlgNode = tbsChildren[idx++];
  const issuerNode = tbsChildren[idx++];
  const validityNode = tbsChildren[idx++];
  const subjectNode = tbsChildren[idx++];
  const spkiNode = tbsChildren[idx++];
  const extNode = tbsChildren.slice(idx).find(c => c.tag === 0xa3);

  const serialNumber = serialNode ? bytesToHex(serialNode.bytes, ':') : '—';
  const signatureAlgorithm = sigAlgNode?.children?.[0]?.tag === 0x06
    ? decodeOid(sigAlgNode.children[0].bytes)
    : 'Unknown';
  const publicKeyAlgorithm = spkiNode?.children?.[0]?.children?.[0]?.tag === 0x06
    ? decodeOid(spkiNode.children[0].children[0].bytes)
    : 'Unknown';

  const issuer = extractName(issuerNode);
  const subject = extractName(subjectNode);
  const sans = extractSans(extNode);

  const notBeforeDate = validityNode?.children?.[0] ? decodeAsn1Time(validityNode.children[0]) : null;
  const notAfterDate = validityNode?.children?.[1] ? decodeAsn1Time(validityNode.children[1]) : null;
  let validityStatus: ParsedCertificate['validityStatus'] = 'unknown';
  let validityText = 'Unknown validity window';

  if (notBeforeDate && notAfterDate) {
    if (nowMs < notBeforeDate.getTime()) {
      validityStatus = 'not-yet-valid';
      validityText = `Not valid until ${notBeforeDate.toISOString()}`;
    } else if (nowMs > notAfterDate.getTime()) {
      const daysAgo = Math.round((nowMs - notAfterDate.getTime()) / 86_400_000);
      validityStatus = 'expired';
      validityText = `Expired ${daysAgo} day${daysAgo === 1 ? '' : 's'} ago`;
    } else {
      const daysLeft = Math.round((notAfterDate.getTime() - nowMs) / 86_400_000);
      validityStatus = 'valid';
      validityText = `Valid · ${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining`;
    }
  }

  const summary = {
    version,
    serialNumber,
    signatureAlgorithm,
    publicKeyAlgorithm,
    subject: Object.fromEntries(subject.map(s => [s.key, s.value])),
    issuer: Object.fromEntries(issuer.map(i => [i.key, i.value])),
    notBefore: notBeforeDate?.toISOString() ?? '—',
    notAfter: notAfterDate?.toISOString() ?? '—',
    subjectAltNames: sans,
  };

  return {
    kind: 'x509',
    version,
    serialNumber,
    signatureAlgorithm,
    publicKeyAlgorithm,
    subject,
    issuer,
    notBefore: notBeforeDate?.toISOString() ?? '—',
    notAfter: notAfterDate?.toISOString() ?? '—',
    validityStatus,
    validityText,
    sans,
    rawSummaryJson: JSON.stringify(summary, null, 2),
    derBytes,
  };
}

export async function computeDerThumbprints(der: Uint8Array): Promise<{ sha256: string; sha1: string }> {
  const buf = der.buffer.slice(der.byteOffset, der.byteOffset + der.byteLength) as ArrayBuffer;
  const [s256, s1] = await Promise.all([
    crypto.subtle.digest('SHA-256', buf),
    crypto.subtle.digest('SHA-1', buf),
  ]);
  return {
    sha256: bytesToHex(new Uint8Array(s256), ':'),
    sha1: bytesToHex(new Uint8Array(s1), ':'),
  };
}

// Minimal DER TLV encoder to build an always-valid sample certificate
function tlv(tag: number, content: number[]): number[] {
  const len = content.length;
  if (len < 128) return [tag, len, ...content];
  const lenBytes: number[] = [];
  let n = len;
  while (n > 0) {
    lenBytes.unshift(n & 0xff);
    n >>>= 8;
  }
  return [tag, 0x80 | lenBytes.length, ...lenBytes, ...content];
}

function asciiBytes(s: string): number[] {
  return Array.from(s, c => c.charCodeAt(0));
}

function formatUtcTimeStr(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${String(d.getUTCFullYear()).slice(-2)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}

/** Generates a synthetic PEM X.509 v3 certificate for instant local inspection & testing. */
export function buildSamplePemCertificate(nowMs = Date.now()): string {
  const oidSha256Rsa = [0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b];
  const oidRsa = [0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01];
  const oidCn = [0x06, 0x03, 0x55, 0x04, 0x03];
  const oidO = [0x06, 0x03, 0x55, 0x04, 0x0a];
  const oidSan = [0x06, 0x03, 0x55, 0x1d, 0x11];

  const rdn = (oid: number[], val: string) =>
    tlv(0x31, tlv(0x30, [...oid, ...tlv(0x0c, asciiBytes(val))]));

  const nameBlock = tlv(0x30, [...rdn(oidO, 'DevTools Local CA'), ...rdn(oidCn, 'api.devtools.local')]);
  const algSeq = tlv(0x30, [...oidSha256Rsa, 0x05, 0x00]);
  const nb = new Date(nowMs - 86_400_000 * 30);
  const na = new Date(nowMs + 86_400_000 * 335);
  const validity = tlv(0x30, [
    ...tlv(0x17, asciiBytes(formatUtcTimeStr(nb))),
    ...tlv(0x17, asciiBytes(formatUtcTimeStr(na))),
  ]);
  const spki = tlv(0x30, [
    ...tlv(0x30, [...oidRsa, 0x05, 0x00]),
    ...tlv(0x03, [0x00, 0x30, 0x07, 0x02, 0x03, 0x01, 0x00, 0x01, 0x02, 0x00]),
  ]);
  const sanPayload = tlv(0x30, [
    ...tlv(0x82, asciiBytes('api.devtools.local')),
    ...tlv(0x82, asciiBytes('localhost')),
    ...tlv(0x87, [127, 0, 0, 1]),
  ]);
  const extBlock = tlv(0xa3, tlv(0x30, tlv(0x30, [...oidSan, ...tlv(0x04, sanPayload)])));

  const tbs = tlv(0x30, [
    ...tlv(0xa0, tlv(0x02, [0x02])), // v3
    ...tlv(0x02, [0x4a, 0x9f, 0x12, 0x8b, 0x3c, 0xe1]),
    ...algSeq,
    ...nameBlock,
    ...validity,
    ...nameBlock,
    ...spki,
    ...extBlock,
  ]);
  const fullCert = new Uint8Array(tlv(0x30, [...tbs, ...algSeq, ...tlv(0x03, [0x00, 0xde, 0xad, 0xbe, 0xef])]));
  let bin = '';
  for (const b of fullCert) bin += String.fromCharCode(b);
  const b64 = btoa(bin).replace(/.{1,64}/g, '$&\n').trimEnd();
  return `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----`;
}
