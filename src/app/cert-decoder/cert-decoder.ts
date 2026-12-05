import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { buildSamplePemCertificate, computeDerThumbprints, parseCertificateOrJwk, ParsedCertificate } from './cert-decoder.util';

const SAMPLE_JWK = JSON.stringify({
  kty: 'RSA',
  use: 'sig',
  alg: 'RS256',
  kid: 'dev-signing-key-2026',
  e: 'AQAB',
  n: 'u1v8xsampleModulusValueBase64UrlEncodedForInspectionOnly',
}, null, 2);

@Component({
  selector: 'app-cert-decoder',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  templateUrl: './cert-decoder.html',
  styleUrl: './cert-decoder.scss',
})
export class CertDecoderTool {
  readonly input = signal('');
  readonly parsed = signal<ParsedCertificate | null>(null);
  readonly thumbprints = signal<{ sha256: string; sha1: string } | null>(null);
  readonly error = signal('');
  readonly copied = signal(false);

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    void this.run();
  }

  loadSamplePem(): void {
    this.input.set(buildSamplePemCertificate());
    void this.run();
  }

  loadSampleJwk(): void {
    this.input.set(SAMPLE_JWK);
    void this.run();
  }

  clear(): void {
    this.input.set('');
    this.parsed.set(null);
    this.thumbprints.set(null);
    this.error.set('');
  }

  async copyJson(): Promise<void> {
    const val = this.parsed()?.rawSummaryJson ?? '';
    if (val && await copyToClipboard(val)) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  private async run(): Promise<void> {
    const raw = this.input();
    if (!raw.trim()) {
      this.parsed.set(null);
      this.thumbprints.set(null);
      this.error.set('');
      return;
    }
    try {
      const res = parseCertificateOrJwk(raw);
      this.parsed.set(res);
      this.error.set('');
      if (res.derBytes && typeof crypto !== 'undefined' && crypto.subtle) {
        this.thumbprints.set(await computeDerThumbprints(res.derBytes));
      } else {
        this.thumbprints.set(null);
      }
    } catch (e: unknown) {
      this.parsed.set(null);
      this.thumbprints.set(null);
      this.error.set(e instanceof Error ? e.message : 'Unable to decode certificate or JWK');
    }
  }
}
