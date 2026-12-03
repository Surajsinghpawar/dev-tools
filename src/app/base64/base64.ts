import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';

export function encodeBase64(text: string, urlSafe = false): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const encoded = btoa(binary);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

export function decodeBase64(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (cleaned.length % 4)) % 4;
  const padded = cleaned + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

@Component({
  selector: 'app-base64',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './base64.html',
  styleUrl: './base64.scss'
})
export class Base64Tool {
  readonly mode = signal<'encode' | 'decode'>('encode');
  readonly urlSafe = signal(false);
  readonly input = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.process();
  }

  setMode(m: 'encode' | 'decode'): void {
    this.mode.set(m);
    this.process();
  }

  toggleUrlSafe(): void {
    this.urlSafe.set(!this.urlSafe());
    this.process();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private process(): void {
    const val = this.input();
    if (!val.trim()) { this.output.set(''); this.error.set(''); return; }
    try {
      if (this.mode() === 'encode') {
        this.output.set(encodeBase64(val, this.urlSafe()));
      } else {
        this.output.set(decodeBase64(val));
      }
      this.error.set('');
    } catch {
      this.error.set(this.mode() === 'decode' ? 'Invalid Base64 string' : 'Encoding error');
      this.output.set('');
    }
  }
}
