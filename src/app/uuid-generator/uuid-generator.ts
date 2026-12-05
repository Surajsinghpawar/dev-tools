import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';

export type TokenFormat = 'uuid' | 'ulid' | 'hex' | 'base64url' | 'alnum';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function generateUuidV4(options?: { uppercase?: boolean; hyphens?: boolean }): string {
  let uuid: string;
  if (typeof crypto.randomUUID === 'function') {
    uuid = crypto.randomUUID();
  } else {
    const b = randomBytes(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const hex = Array.from(b, byte => byte.toString(16).padStart(2, '0')).join('');
    uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  if (options?.hyphens === false) uuid = uuid.replace(/-/g, '');
  if (options?.uppercase) uuid = uuid.toUpperCase();
  return uuid;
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

@Component({
  selector: 'app-uuid-generator',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './uuid-generator.html',
  styleUrl: './uuid-generator.scss'
})
export class UuidGenerator {
  readonly format = signal<TokenFormat>('uuid');
  readonly count = signal(5);
  readonly byteLength = signal(24);
  readonly uppercase = signal(false);
  readonly hyphens = signal(true);
  readonly items = signal<string[]>([]);
  readonly copiedIndex = signal<number | 'all' | null>(null);

  readonly formats: { value: TokenFormat; label: string }[] = [
    { value: 'uuid',      label: 'UUID v4' },
    { value: 'ulid',      label: 'ULID (Sortable)' },
    { value: 'hex',       label: 'Hex Token' },
    { value: 'base64url', label: 'Base64URL Secret' },
    { value: 'alnum',     label: 'Alphanumeric ID' },
  ];

  readonly byteOptions = [16, 24, 32, 48, 64];

  constructor() {
    this.generate();
  }

  setFormat(fmt: TokenFormat): void {
    this.format.set(fmt);
    this.generate();
  }

  setCount(e: Event): void {
    const val = Math.max(1, Math.min(50, Number((e.target as HTMLInputElement).value) || 1));
    this.count.set(val);
    this.generate();
  }

  setByteLength(len: number): void {
    this.byteLength.set(len);
    this.generate();
  }

  toggleUppercase(): void {
    this.uppercase.set(!this.uppercase());
    this.generate();
  }

  toggleHyphens(): void {
    this.hyphens.set(!this.hyphens());
    this.generate();
  }

  generate(): void {
    const fmt = this.format();
    const n = this.count();
    const upper = this.uppercase();
    const hyph = this.hyphens();
    const len = this.byteLength();

    const list = Array.from({ length: n }, () => {
      switch (fmt) {
        case 'uuid':      return generateUuidV4({ uppercase: upper, hyphens: hyph });
        case 'ulid':      return generateUlid(Date.now(), upper);
        case 'hex':       return generateHexToken(len, upper);
        case 'base64url': return generateBase64UrlToken(len);
        case 'alnum':     return generateAlnumToken(len);
      }
    });
    this.items.set(list);
  }

  async copyOne(idx: number): Promise<void> {
    if (await copyToClipboard(this.items()[idx] ?? '')) {
      this.copiedIndex.set(idx);
      setTimeout(() => this.copiedIndex.set(null), 1500);
    }
  }

  async copyAll(): Promise<void> {
    if (await copyToClipboard(this.items().join('\n'))) {
      this.copiedIndex.set('all');
      setTimeout(() => this.copiedIndex.set(null), 1800);
    }
  }

  download(): void {
    downloadTextFile(`${this.format()}-tokens.txt`, this.items().join('\n'));
  }
}
