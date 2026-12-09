import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { ToolShellComponent } from '../shared/tool-shell';
import { EditorPanelComponent } from '../shared/editor-panel';
import { formatBytes } from '../shared/text-metrics.util';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';

type HashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' | 'ALL';
type SingleHashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
type HashEncoding = 'hex' | 'base64' | 'base64url';

function encodeDigest(buf: ArrayBuffer, encoding: HashEncoding, hexUpper = false): string {
  const arr = new Uint8Array(buf);
  if (encoding === 'hex') {
    const h = Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
    return hexUpper ? h.toUpperCase() : h;
  }
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < arr.length; i += chunk) {
    bin += String.fromCharCode(...arr.subarray(i, i + chunk));
  }
  const b64 = btoa(bin);
  return encoding === 'base64url'
    ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    : b64;
}

@Component({
  selector: 'app-hash-generator',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, EditorPanelComponent],
  templateUrl: './hash.html',
  styleUrl: './hash.scss'
})
export class HashGenerator implements OnInit {
  private readonly handoff = inject(ToolHandoffService);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'encode', label: 'Base64 / URL / Hex', icon: 'lock' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly mode = signal<'digest' | 'pbkdf2'>('digest');
  readonly algorithm = signal<HashAlgorithm>('SHA-256');
  readonly encoding = signal<HashEncoding>('hex');
  readonly hexUppercase = signal(false);
  readonly useHmac = signal(false);
  readonly secret = signal('');
  readonly pbkdfSalt = signal('app-salt-v1');
  readonly pbkdfIterations = signal(100000);
  readonly pbkdfBits = signal<128 | 256 | 512>(256);
  readonly input = signal('');
  readonly expectedHash = signal('');
  readonly fileMeta = signal<{ name: string; sizeText: string; bytes: Uint8Array<ArrayBuffer> } | null>(null);
  readonly output = signal('');
  readonly sriValue = signal('');
  readonly processing = signal(false);
  readonly copiedSri = signal(false);

  readonly algorithms: HashAlgorithm[] = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512', 'ALL'];
  readonly singleAlgorithms: SingleHashAlgorithm[] = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
  readonly pbkdfBitOptions: Array<128 | 256 | 512> = [128, 256, 512];

  ngOnInit(): void {
    const incoming = this.handoff.consume('hash');
    const sharedState = readShareState<{
      input?: string;
      mode?: 'digest' | 'pbkdf2';
      algorithm?: HashAlgorithm;
      encoding?: HashEncoding;
      hexUppercase?: boolean;
      pbkdfSalt?: string;
      pbkdfIterations?: number;
      pbkdfBits?: 128 | 256 | 512;
    }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (sharedState?.algorithm) this.algorithm.set(sharedState.algorithm);
    if (sharedState?.encoding) this.encoding.set(sharedState.encoding);
    if (sharedState?.hexUppercase !== undefined) this.hexUppercase.set(sharedState.hexUppercase);
    if (sharedState?.pbkdfSalt !== undefined) this.pbkdfSalt.set(sharedState.pbkdfSalt);
    if (sharedState?.pbkdfIterations !== undefined) this.pbkdfIterations.set(sharedState.pbkdfIterations);
    if (sharedState?.pbkdfBits) this.pbkdfBits.set(sharedState.pbkdfBits);

    const initial = incoming ?? sharedState?.input ?? '';
    if (initial) {
      this.input.set(initial);
      void this.generate();
    } else if (shouldAutoLoadExample('hash')) {
      this.loadExample();
    }
  }

  readonly matchState = computed<'none' | 'match' | 'mismatch'>(() => {
    const exp = this.expectedHash().trim().replace(/^0x/i, '');
    const out = this.output().trim();
    if (!exp || !out) return 'none';
    const isHex = this.encoding() === 'hex';
    if (this.mode() === 'digest' && this.algorithm() === 'ALL') {
      const matched = out
        .split('\n')
        .map(line => line.split(/:\s*/).slice(1).join(': ').trim())
        .some(val => (isHex ? val.toLowerCase() === exp.toLowerCase() : val === exp));
      return matched ? 'match' : 'mismatch';
    }
    const equal = isHex ? exp.toLowerCase() === out.toLowerCase() : exp === out;
    return equal ? 'match' : 'mismatch';
  });

  setMode(mode: 'digest' | 'pbkdf2'): void {
    this.mode.set(mode);
    if (mode === 'pbkdf2' && this.algorithm() === 'ALL') {
      this.algorithm.set('SHA-256');
    }
    void this.generate();
  }

  setAlgorithm(algorithm: HashAlgorithm): void {
    this.algorithm.set(algorithm);
    void this.generate();
  }

  setEncoding(encoding: HashEncoding): void {
    this.encoding.set(encoding);
    void this.generate();
  }

  toggleHexUpper(): void {
    this.hexUppercase.update(v => !v);
    void this.generate();
  }

  setPbkdfBits(bits: 128 | 256 | 512): void {
    this.pbkdfBits.set(bits);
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

  onSalt(event: Event): void {
    this.pbkdfSalt.set((event.target as HTMLInputElement).value);
    void this.generate();
  }

  onIterations(event: Event): void {
    const val = Math.max(1000, Math.min(2_000_000, Number((event.target as HTMLInputElement).value) || 100000));
    this.pbkdfIterations.set(val);
    void this.generate();
  }

  onExpectedHash(event: Event): void {
    this.expectedHash.set((event.target as HTMLInputElement).value);
  }

  onPanelPaste(text: string): void {
    this.fileMeta.set(null);
    this.input.set(text);
    void this.generate();
  }

  onInput(event: Event): void {
    this.fileMeta.set(null);
    this.input.set((event.target as HTMLTextAreaElement).value);
    void this.generate();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      void this.loadFile(file);
    }
    input.value = '';
  }

  onDropFile(event: DragEvent): void {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    event.preventDefault();
    event.stopPropagation();
    void this.loadFile(file);
  }

  private async loadFile(file: File): Promise<void> {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    this.fileMeta.set({
      name: file.name,
      sizeText: formatBytes(file.size),
      bytes,
    });
    this.input.set('');
    await this.generate();
  }

  clearFile(): void {
    this.fileMeta.set(null);
    this.output.set('');
    this.sriValue.set('');
  }

  loadExample(): void {
    this.fileMeta.set(null);
    this.input.set('payload={"userId":42,"role":"admin"}');
    if (this.useHmac() && !this.secret()) this.secret.set('super-secret-key');
    void this.generate();
  }

  clear(): void {
    this.fileMeta.set(null);
    this.input.set('');
    this.expectedHash.set('');
    this.output.set('');
    this.sriValue.set('');
  }

  async generate(): Promise<void> {
    const file = this.fileMeta();
    const text = this.input();
    if (!file && !text) {
      this.output.set('');
      this.sriValue.set('');
      return;
    }
    this.processing.set(true);
    try {
      const enc = new TextEncoder();
      const bytes: Uint8Array<ArrayBuffer> = file ? file.bytes : enc.encode(text);
      const upper = this.hexUppercase();
      if (this.mode() === 'pbkdf2') {
        const alg = this.algorithm() === 'ALL' ? 'SHA-256' : this.algorithm();
        const keyMaterial = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveBits']);
        const raw = await crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            salt: enc.encode(this.pbkdfSalt() || 'salt'),
            iterations: this.pbkdfIterations(),
            hash: alg,
          },
          keyMaterial,
          this.pbkdfBits()
        );
        this.output.set(encodeDigest(raw, this.encoding(), upper));
        this.sriValue.set('');
      } else if (this.algorithm() === 'ALL') {
        const lines: string[] = [];
        for (const alg of this.singleAlgorithms) {
          let raw: ArrayBuffer;
          if (this.useHmac()) {
            const key = await crypto.subtle.importKey('raw', enc.encode(this.secret()), { name: 'HMAC', hash: alg }, false, ['sign']);
            raw = await crypto.subtle.sign('HMAC', key, bytes);
          } else {
            raw = await crypto.subtle.digest(alg, bytes);
          }
          lines.push(`${alg.padEnd(7)}: ${encodeDigest(raw, this.encoding(), upper)}`);
        }
        this.output.set(lines.join('\n'));
        this.sriValue.set('');
      } else {
        const alg = this.algorithm();
        let raw: ArrayBuffer;
        if (this.useHmac()) {
          const key = await crypto.subtle.importKey('raw', enc.encode(this.secret()), { name: 'HMAC', hash: alg }, false, ['sign']);
          raw = await crypto.subtle.sign('HMAC', key, bytes);
          this.sriValue.set('');
        } else {
          raw = await crypto.subtle.digest(alg, bytes);
          if (alg !== 'SHA-1') {
            this.sriValue.set(`${alg.toLowerCase().replace('-', '')}-${encodeDigest(raw, 'base64')}`);
          } else {
            this.sriValue.set('');
          }
        }
        this.output.set(encodeDigest(raw, this.encoding(), upper));
      }
    } finally {
      this.processing.set(false);
    }
  }

  async copySri(): Promise<void> {
    const sri = this.sriValue();
    if (!sri) return;
    if (await copyToClipboard(`integrity="${sri}"`)) {
      this.copiedSri.set(true);
      setTimeout(() => this.copiedSri.set(false), 1800);
    }
  }
}
