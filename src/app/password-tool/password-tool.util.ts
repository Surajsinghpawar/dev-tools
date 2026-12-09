export interface PasswordStrengthReport {
  length: number;
  poolSize: number;
  entropyBits: number;
  rating: 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  feedback: string[];
}

const WORDS = [
  'amber', 'anchor', 'beacon', 'breeze', 'canyon', 'cipher', 'cobalt', 'cosmos', 'delta', 'ember',
  'falcon', 'fjord', 'forest', 'galaxy', 'glacier', 'harbor', 'horizon', 'jasper', 'kernel', 'lantern',
  'matrix', 'meadow', 'nebula', 'nexus', 'obsidian', 'oracle', 'orbit', 'pebble', 'photon', 'prism',
  'quartz', 'raven', 'redwood', 'ripple', 'saffron', 'signal', 'silver', 'solar', 'spark', 'summit',
  'timber', 'topaz', 'trident', 'vector', 'velvet', 'verge', 'vortex', 'willow', 'zenith', 'zephyr',
];

function secureRandInt(maxExclusive: number): number {
  const arr = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  while (true) {
    crypto.getRandomValues(arr);
    if (arr[0] < limit) return arr[0] % maxExclusive;
  }
}

export function generateCryptoPassword(opts: {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
}): string {
  let pool = '';
  if (opts.lower) pool += 'abcdefghijkmnopqrstuvwxyz';
  if (opts.upper) pool += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  if (opts.digits) pool += '23456789';
  if (opts.symbols) pool += '!@#$%^&*-_=+?';
  if (!pool) pool = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const len = Math.max(4, Math.min(128, opts.length));
  let out = '';
  for (let i = 0; i < len; i++) {
    out += pool[secureRandInt(pool.length)];
  }
  return out;
}

export function generatePassphrase(wordCount = 5, separator = '-'): string {
  const count = Math.max(3, Math.min(12, wordCount));
  const chosen: string[] = [];
  for (let i = 0; i < count; i++) {
    chosen.push(WORDS[secureRandInt(WORDS.length)]);
  }
  return chosen.join(separator);
}

export function analyzePasswordStrength(password: string): PasswordStrengthReport {
  const len = password.length;
  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/\d/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;
  const entropyBits = len > 0 && poolSize > 0 ? Number((len * Math.log2(poolSize)).toFixed(1)) : 0;

  const feedback: string[] = [];
  if (len < 12) feedback.push('Use at least 12 characters.');
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) feedback.push('Mix uppercase and lowercase characters.');
  if (!/\d/.test(password)) feedback.push('Include digits.');
  if (!/[^a-zA-Z0-9]/.test(password)) feedback.push('Add symbols or extra words.');
  if (/(.)\1{2,}/.test(password)) feedback.push('Avoid 3+ repeated characters.');

  const rating: PasswordStrengthReport['rating'] =
    entropyBits >= 80 ? 'Very Strong' :
    entropyBits >= 60 ? 'Strong' :
    entropyBits >= 36 ? 'Fair' :
    'Weak';

  return { length: len, poolSize, entropyBits, rating, feedback };
}
