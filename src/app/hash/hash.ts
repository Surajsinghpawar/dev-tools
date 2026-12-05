import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { encodeBase64 } from '../base64/base64';
import { copyToClipboard } from '../shared/clipboard';

type HashAlgorithm = 'SHA-256' | 'SHA-384' | 'SHA-512';

@Component({
  selector: 'app-hash-generator',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './hash.html',
  styleUrl: './hash.scss'
})
export class HashGenerator {
  readonly algorithm = signal<HashAlgorithm>('SHA-256');
  readonly encoding = signal<'hex' | 'base64'>('hex');
  readonly useHmac = signal(false);
  readonly secret = signal('');
  readonly input = signal('');
  readonly output = signal('');
  readonly processing = signal(false);
  readonly copied = signal(false);

  readonly algorithms: HashAlgorithm[] = ['SHA-256', 'SHA-384', 'SHA-512'];

  setAlgorithm(algorithm: HashAlgorithm): void {
    this.algorithm.set(algorithm);
    void this.generate();
  }

  setEncoding(encoding: 'hex' | 'base64'): void {
    this.encoding.set(encoding);
    void this.generate();
  }

  toggleHmac(): void {
    this.useHmac.update(v => !v);
    void this.generate();
  }

  onSecret(event: Event): void {
    this.secret.set((event.target as HTMLInputElement).value);
    void this.generate();
  }

  onInput(event: Event): void {
    this.input.set((event.target as HTMLTextAreaElement).value);
    void this.generate();
  }

  loadExample(): void {
    this.input.set('payload={"userId":42,"role":"admin"}');
    if (this.useHmac() && !this.secret()) this.secret.set('super-secret-key');
    void this.generate();
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
  }

  async generate(): Promise<void> {
    if (!this.input()) { this.output.set(''); return; }
    this.processing.set(true);
    try {
      const enc = new TextEncoder();
      const bytes = enc.encode(this.input());
      let raw: ArrayBuffer;
      if (this.useHmac()) {
        const key = await crypto.subtle.importKey(
          'raw',
          enc.encode(this.secret()),
          { name: 'HMAC', hash: this.algorithm() },
          false,
          ['sign']
        );
        raw = await crypto.subtle.sign('HMAC', key, bytes);
      } else {
        raw = await crypto.subtle.digest(this.algorithm(), bytes);
      }
      const arr = new Uint8Array(raw);
      if (this.encoding() === 'base64') {
        let bin = '';
        arr.forEach(b => (bin += String.fromCharCode(b)));
        this.output.set(btoa(bin));
      } else {
        this.output.set(Array.from(arr, b => b.toString(16).padStart(2, '0')).join(''));
      }
    } finally {
      this.processing.set(false);
    }
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }
}
