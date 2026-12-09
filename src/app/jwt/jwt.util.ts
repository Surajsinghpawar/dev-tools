import { encodeUtf8Base64 } from '../shared/clipboard';

export type JwtVerifyStatus = 'none' | 'valid' | 'invalid' | 'unsupported';

const HMAC_HASH: Record<string, 'SHA-256' | 'SHA-384' | 'SHA-512'> = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
};

const RSA_HASH: Record<string, 'SHA-256' | 'SHA-384' | 'SHA-512'> = {
  RS256: 'SHA-256',
  RS384: 'SHA-384',
  RS512: 'SHA-512',
};

const EC_PARAMS: Record<string, { namedCurve: 'P-256' | 'P-384' | 'P-521'; hash: 'SHA-256' | 'SHA-384' | 'SHA-512' }> = {
  ES256: { namedCurve: 'P-256', hash: 'SHA-256' },
  ES384: { namedCurve: 'P-384', hash: 'SHA-384' },
  ES512: { namedCurve: 'P-521', hash: 'SHA-512' },
};

export function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(b64url: string): Uint8Array<ArrayBuffer> {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '=');
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function toBase64UrlJson(obj: unknown): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(obj)));
}

export async function signJwtHmac(signingInput: string, secret: string, alg: 'HS256' | 'HS384' | 'HS512'): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: HMAC_HASH[alg] },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(signingInput));
  return toBase64Url(new Uint8Array(sig));
}

function parsePkcs8Pem(pem: string): ArrayBuffer | null {
  const m = /-----BEGIN PRIVATE KEY-----([\s\S]*?)-----END PRIVATE KEY-----/.exec(pem);
  const rawB64 = (m ? m[1] : '').replace(/\s+/g, '');
  if (!rawB64) return null;
  try {
    const bin = atob(rawB64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  } catch {
    return null;
  }
}

function formatDerAsPem(der: ArrayBuffer, label: 'PRIVATE KEY' | 'PUBLIC KEY'): string {
  const bytes = new Uint8Array(der);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  const b64 = btoa(bin).replace(/(.{64})/g, '$1\n').trim();
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

/** Generates a 2048-bit RSA PKCS#8 private PEM and SPKI public PEM pair for local RS256 signing & verification. */
export async function generateTestRsaKeypairPem(): Promise<{ privatePem: string; publicPem: string }> {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify']
  );
  const [pkcs8, spki] = await Promise.all([
    crypto.subtle.exportKey('pkcs8', pair.privateKey),
    crypto.subtle.exportKey('spki', pair.publicKey),
  ]);
  return {
    privatePem: formatDerAsPem(pkcs8, 'PRIVATE KEY'),
    publicPem: formatDerAsPem(spki, 'PUBLIC KEY'),
  };
}

/** Signs a JWT signingInput using an RSA PKCS#8 private PEM or RSA private JWK. */
export async function signJwtRsa(
  signingInput: string,
  privatePemOrJwk: string,
  alg: 'RS256' | 'RS384' | 'RS512' = 'RS256'
): Promise<string> {
  const trimmed = privatePemOrJwk.trim();
  const algDef = { name: 'RSASSA-PKCS1-v1_5', hash: RSA_HASH[alg] };
  let key: CryptoKey;
  if (trimmed.startsWith('{')) {
    const jwk = JSON.parse(trimmed) as JsonWebKey;
    key = await crypto.subtle.importKey('jwk', jwk, algDef, false, ['sign']);
  } else {
    const pkcs8 = parsePkcs8Pem(trimmed);
    if (!pkcs8) throw new Error('Enter a valid PKCS#8 -----BEGIN PRIVATE KEY----- PEM or RSA private JWK.');
    key = await crypto.subtle.importKey('pkcs8', pkcs8, algDef, false, ['sign']);
  }
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(signingInput));
  return toBase64Url(new Uint8Array(sig));
}

function parseSpkiPem(pem: string): ArrayBuffer | null {
  const m = /-----BEGIN PUBLIC KEY-----([\s\S]*?)-----END PUBLIC KEY-----/.exec(pem);
  const rawB64 = (m ? m[1] : '').replace(/\s+/g, '');
  if (!rawB64) return null;
  try {
    const bin = atob(rawB64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  } catch {
    return null;
  }
}

function pickJwk(rawJson: string, kid: string | undefined, expectedKty: 'RSA' | 'EC' | 'oct'): JsonWebKey | null {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (Array.isArray(parsed['keys'])) {
      const list = parsed['keys'] as Array<Record<string, unknown>>;
      const matched =
        (kid ? list.find(k => k['kid'] === kid && (!expectedKty || k['kty'] === expectedKty)) : undefined) ??
        list.find(k => k['kty'] === expectedKty) ??
        list[0];
      return (matched as JsonWebKey) ?? null;
    }
    return parsed as JsonWebKey;
  } catch {
    return null;
  }
}

export function isSupportedJwtAlg(alg: string): boolean {
  return alg in HMAC_HASH || alg in RSA_HASH || alg in EC_PARAMS;
}

/** Verifies HS256/384/512 secrets, RS256/384/512, or ES256/384/512 signatures using PEM SPKI or JWK/JWKS. */
export async function verifyJwtToken(token: string, keyOrSecret: string): Promise<JwtVerifyStatus> {
  const secret = keyOrSecret.trim();
  const parts = token.trim().split('.');
  if (!secret || parts.length !== 3 || !parts[2]) return 'none';

  let header: Record<string, unknown>;
  try {
    const headerStr = new TextDecoder().decode(fromBase64Url(parts[0]));
    header = JSON.parse(headerStr) as Record<string, unknown>;
  } catch {
    return 'invalid';
  }

  const alg = typeof header['alg'] === 'string' ? header['alg'] : '';
  const kid = typeof header['kid'] === 'string' ? header['kid'] : undefined;
  if (!isSupportedJwtAlg(alg)) return 'unsupported';

  try {
    const signingData = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const sigBytes = fromBase64Url(parts[2]);

    if (alg in HMAC_HASH) {
      let keyBytes: Uint8Array<ArrayBuffer>;
      if (secret.startsWith('{')) {
        const jwk = pickJwk(secret, kid, 'oct');
        keyBytes = typeof jwk?.k === 'string'
          ? fromBase64Url(jwk.k)
          : new TextEncoder().encode(keyOrSecret);
      } else {
        // Keep exact un-trimmed whitespace for plaintext HMAC secrets
        keyBytes = new TextEncoder().encode(keyOrSecret);
      }
      const key = await crypto.subtle.importKey(
        'raw',
        keyBytes,
        { name: 'HMAC', hash: HMAC_HASH[alg] },
        false,
        ['verify']
      );
      const ok = await crypto.subtle.verify('HMAC', key, sigBytes, signingData);
      return ok ? 'valid' : 'invalid';
    }

    if (alg in RSA_HASH) {
      const algDef = { name: 'RSASSA-PKCS1-v1_5', hash: RSA_HASH[alg] };
      let key: CryptoKey;
      if (secret.startsWith('{')) {
        const jwk = pickJwk(secret, kid, 'RSA');
        if (!jwk) return 'invalid';
        key = await crypto.subtle.importKey('jwk', jwk, algDef, false, ['verify']);
      } else {
        const spki = parseSpkiPem(secret);
        if (!spki) return 'invalid';
        key = await crypto.subtle.importKey('spki', spki, algDef, false, ['verify']);
      }
      const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sigBytes, signingData);
      return ok ? 'valid' : 'invalid';
    }

    if (alg in EC_PARAMS) {
      const ec = EC_PARAMS[alg];
      const importDef = { name: 'ECDSA', namedCurve: ec.namedCurve };
      let key: CryptoKey;
      if (secret.startsWith('{')) {
        const jwk = pickJwk(secret, kid, 'EC');
        if (!jwk) return 'invalid';
        key = await crypto.subtle.importKey('jwk', jwk, importDef, false, ['verify']);
      } else {
        const spki = parseSpkiPem(secret);
        if (!spki) return 'invalid';
        key = await crypto.subtle.importKey('spki', spki, importDef, false, ['verify']);
      }
      const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: ec.hash }, key, sigBytes, signingData);
      return ok ? 'valid' : 'invalid';
    }
  } catch {
    return 'invalid';
  }
  return 'invalid';
}

export function createSampleJwt(): string {
  const b64u = (obj: unknown) => encodeUtf8Base64(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const now = Math.floor(Date.now() / 1000);
  const header = b64u({ alg: 'HS256', typ: 'JWT' });
  const payload = b64u({
    sub: 'usr_9042',
    name: 'Ada Lovelace',
    role: 'admin',
    iat: now,
    exp: now + 3600,
  });
  return `${header}.${payload}.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c`;
}
