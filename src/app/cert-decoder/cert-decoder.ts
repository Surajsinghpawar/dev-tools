import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { OutputActionsComponent } from '../shared/output-actions';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, OutputActionsComponent],
  templateUrl: './cert-decoder.html',
  styleUrl: './cert-decoder.scss',
})
export class CertDecoderTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly input = signal('');
  readonly parsed = signal<ParsedCertificate | null>(null);
  readonly thumbprints = signal<{ sha256: string; sha1: string } | null>(null);
  readonly error = signal('');
  readonly copied = signal(false);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'jwt', label: 'JWT Decoder & Sign', icon: 'token' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly subjectText = computed(() =>
    this.parsed()?.subject.map(s => `${s.key}=${s.value}`).join(', ') || '—'
  );
  readonly issuerText = computed(() =>
    this.parsed()?.issuer.map(s => `${s.key}=${s.value}`).join(', ') || '—'
  );

  ngOnInit(): void {
    const incoming = this.handoff.consume('cert-decoder');
    const sharedState = readShareState<{ input?: string }>();
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.input()) {
      this.input.set(initial);
      void this.run();
    } else if (!this.input() && shouldAutoLoadExample('cert-decoder')) {
      this.loadSamplePem();
    }
  }

  onFileSelected(event: Event): void {
    const el = event.target as HTMLInputElement;
    const file = el.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.input.set(reader.result);
        void this.run();
      }
    };
    reader.readAsText(file);
    el.value = '';
  }

  async copyField(text: string): Promise<void> {
    await copyToClipboard(text);
  }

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
