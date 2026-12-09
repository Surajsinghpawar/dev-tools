const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export type TotpAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-512';

export function decodeBase32(input: string): Uint8Array<ArrayBuffer> {
  const clean = input.toUpperCase().replace(/[\s=-]/g, '');
  if (!clean) throw new Error('Enter a Base32 TOTP secret');
  const bytes: number[] = [];
  let buffer = 0;
  let bitsLeft = 0;

  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error(`Invalid Base32 character: "${ch}"`);
    buffer = (buffer << 5) | idx;
    bitsLeft += 5;
    if (bitsLeft >= 8) {
      bytes.push((buffer >>> (bitsLeft - 8)) & 0xff);
      bitsLeft -= 8;
    }
  }
  return new Uint8Array(bytes);
}

export async function generateTotpCode(
  base32Secret: string,
  options: { period?: number; digits?: number; algorithm?: TotpAlgorithm; timestampMs?: number } = {}
): Promise<{ code: string; counter: number; remainingSeconds: number }> {
  const period = options.period ?? 30;
  const digits = options.digits ?? 6;
  const algorithm = options.algorithm ?? 'SHA-1';
  const nowSec = Math.floor((options.timestampMs ?? Date.now()) / 1000);
  const counter = Math.floor(nowSec / period);
  const remainingSeconds = period - (nowSec % period);

  const keyBytes = decodeBase32(base32Secret);
  const counterBytes = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) {
    counterBytes[i] = c & 0xff;
    c = Math.floor(c / 256);
  }

  const cryptoKey = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: algorithm }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, counterBytes));
  const offset = sig[sig.length - 1] & 0x0f;
  const binary =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  const mod = 10 ** digits;
  return {
    code: String(binary % mod).padStart(digits, '0'),
    counter,
    remainingSeconds,
  };
}

export function buildOtpAuthUri(account: string, issuer: string, secret: string, algorithm: TotpAlgorithm, digits: number, period: number): string {
  const cleanSecret = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  const label = issuer ? `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}` : encodeURIComponent(account);
  const algParam = algorithm.replace('-', '');
  const issParam = issuer ? `&issuer=${encodeURIComponent(issuer)}` : '';
  return `otpauth://totp/${label}?secret=${cleanSecret}${issParam}&algorithm=${algParam}&digits=${digits}&period=${period}`;
}
