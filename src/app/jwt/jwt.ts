import { Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, pasteFromClipboard } from '../shared/clipboard';
import { EditorPanelComponent } from '../shared/editor-panel';
import { OutputActionsComponent, OutputCopyVariant } from '../shared/output-actions';
import { formatEpochReadable } from '../shared/smart-hover.util';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import {
  createSampleJwt,
  generateTestRsaKeypairPem,
  isSupportedJwtAlg,
  JwtVerifyStatus,
  signJwtHmac,
  signJwtRsa,
  toBase64UrlJson,
  verifyJwtToken,
} from './jwt.util';

type JwtSignAlg = 'HS256' | 'HS384' | 'HS512' | 'RS256';

function defaultGenClaims(): string {
  const now = Math.floor(Date.now() / 1000);
  return JSON.stringify({
    sub: 'usr_9042',
    name: 'Ada Lovelace',
    role: 'admin',
    iat: now,
    exp: now + 3600,
  }, null, 2);
}

type UnusedHmacType = JwtSignAlg;

function formatDuration(seconds: number): string {
  const abs = Math.abs(Math.round(seconds));
  if (abs < 60) return `${abs}s`;
  if (abs < 3600) return `${Math.round(abs / 60)}m`;
  if (abs < 86400) return `${Math.round(abs / 3600)}h`;
  return `${Math.round(abs / 86400)}d`;
}

export interface ClaimTimestampBadge {
  claim: string;
  raw: number;
  readable: string;
  relative: string;
}

@Component({
  selector: 'app-jwt-decoder',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, OutputActionsComponent, ToolShellComponent, EditorPanelComponent],
  templateUrl: './jwt.html',
  styleUrl: './jwt.scss'
})
export class JwtDecoder implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('tokenPreview') tokenPreview?: ElementRef<HTMLElement>;
  @ViewChild('tokenInput') tokenInput?: ElementRef<HTMLTextAreaElement>;

  readonly payloadSendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'schema', label: 'JSON Schema', icon: 'rule' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly keySendTargets: HandoffTarget[] = [
    { path: 'cert-decoder', label: 'Cert / Key Inspector', icon: 'verified_user' },
    { path: 'timestamp', label: 'Epoch / Date Calc', icon: 'schedule' },
  ];

  readonly tokenSendTargets: HandoffTarget[] = [
    { path: 'encode', label: 'Base64 / URL / Hex', icon: 'lock' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly tab = signal<'decode' | 'generate'>('decode');
  readonly token = signal('');
  readonly tokenSegments = signal({ header: '', payload: '', signature: '' });
  readonly signature = signal('');
  readonly headerJson = signal('');
  readonly payloadJson = signal('');
  readonly verifySecret = signal('');
  readonly verifyStatus = signal<JwtVerifyStatus>('none');
  readonly error = signal('');
  readonly previewScrollTop = signal(0);
  readonly claimStatus = signal<{ kind: 'valid' | 'expired' | 'pending' | 'info'; text: string } | null>(null);
  readonly timeClaims = signal<ClaimTimestampBadge[]>([]);
  readonly copiedHeader = signal(false);
  readonly copiedBearer = signal(false);

  readonly genAlg = signal<JwtSignAlg>('HS256');
  readonly genKid = signal('');
  readonly genSecret = signal('your-256-bit-secret-key-change-me');
  readonly genRsaPrivatePem = signal('');
  readonly genRsaPublicPem = signal('');
  readonly genPayload = signal(defaultGenClaims());
  readonly generatedJwt = signal('');
  readonly genError = signal('');
  readonly copiedGenBearer = signal(false);

  readonly payloadCopyVariants: OutputCopyVariant[] = [
    { id: 'header', label: 'Copy Header JSON', icon: 'data_object', action: () => void this.copyHeader() },
    { id: 'bearer', label: 'Copy Authorization Bearer', icon: 'vpn_key', action: () => void this.copyBearer(this.token(), 'decode') },
    { id: 'sig', label: 'Copy Signature', icon: 'verified', action: () => void copyToClipboard(this.signature()) },
  ];

  readonly generatedCopyVariants: OutputCopyVariant[] = [
    { id: 'gen-bearer', label: 'Copy Authorization Bearer', icon: 'vpn_key', action: () => void this.copyBearer(this.generatedJwt(), 'gen') },
  ];

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.setToken(this.stripBearer(payload.content));
  }

  onPanelPasteText(text: string): void {
    this.setToken(this.stripBearer(text));
  }

  readonly decodedAlg = computed(() => {
    try {
      const h = JSON.parse(this.headerJson() || '{}') as Record<string, unknown>;
      return typeof h['alg'] === 'string' ? h['alg'] : '';
    } catch {
      return '';
    }
  });

  readonly isAlgSupported = computed(() => {
    const alg = this.decodedAlg();
    return !alg || isSupportedJwtAlg(alg);
  });

  ngOnInit(): void {
    const incoming = this.handoff.consume('jwt');
    const sharedState = readShareState<{
      tab?: 'decode' | 'generate';
      token?: string;
      genAlg?: JwtSignAlg;
      genKid?: string;
      genPayload?: string;
    }>();
    if (sharedState?.genAlg) this.genAlg.set(sharedState.genAlg);
    if (sharedState?.genKid !== undefined) this.genKid.set(sharedState.genKid);
    if (sharedState?.genPayload) this.genPayload.set(sharedState.genPayload);

    if (incoming) {
      this.setToken(this.stripBearer(incoming));
    } else if (sharedState?.tab === 'generate') {
      this.setTab('generate');
    } else if (sharedState?.token) {
      this.setToken(this.stripBearer(sharedState.token));
    } else if (shouldAutoLoadExample('jwt')) {
      this.loadExample();
    }
  }

  setTab(tab: 'decode' | 'generate'): void {
    this.tab.set(tab);
    if (tab === 'generate' && !this.generatedJwt()) {
      void this.buildJwt();
    }
  }

  onSecretInput(event: Event): void {
    this.verifySecret.set((event.target as HTMLTextAreaElement | HTMLInputElement).value);
    void this.verifySignature();
  }

  setGenAlg(alg: JwtSignAlg): void {
    this.genAlg.set(alg);
    if (alg === 'RS256' && !this.genRsaPrivatePem()) {
      void this.generateRsaPair();
      return;
    }
    void this.buildJwt();
  }

  onGenSecret(event: Event): void {
    const val = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    if (this.genAlg() === 'RS256') {
      this.genRsaPrivatePem.set(val);
    } else {
      this.genSecret.set(val);
    }
    void this.buildJwt();
  }

  async generateRsaPair(): Promise<void> {
    try {
      const pair = await generateTestRsaKeypairPem();
      this.genRsaPrivatePem.set(pair.privatePem);
      this.genRsaPublicPem.set(pair.publicPem);
      await this.buildJwt();
    } catch (e: unknown) {
      this.genError.set(e instanceof Error ? e.message : 'Unable to generate RSA keypair');
    }
  }

  onGenKid(event: Event): void {
    this.genKid.set((event.target as HTMLInputElement).value);
    void this.buildJwt();
  }

  onGenPayload(event: Event): void {
    this.genPayload.set((event.target as HTMLTextAreaElement).value);
    void this.buildJwt();
  }

  resetGen(): void {
    this.genAlg.set('HS256');
    this.genKid.set('');
    this.genSecret.set('your-256-bit-secret-key-change-me');
    this.genPayload.set(defaultGenClaims());
    void this.buildJwt();
  }

  clearGen(): void {
    this.genKid.set('');
    this.genSecret.set('');
    this.genPayload.set('{}');
    this.generatedJwt.set('');
    this.genError.set('');
  }

  applyTtl(seconds: number): void {
    const now = Math.floor(Date.now() / 1000);
    let obj: Record<string, unknown> = { sub: 'usr_9042', role: 'admin' };
    try {
      const parsed = JSON.parse(this.genPayload());
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) obj = parsed as Record<string, unknown>;
    } catch {
      // Fallback to default claims if JSON is currently invalid
    }
    obj['iat'] = now;
    obj['exp'] = now + seconds;
    this.genPayload.set(JSON.stringify(obj, null, 2));
    void this.buildJwt();
  }

  async copyBearer(raw: string, target: 'decode' | 'gen'): Promise<void> {
    if (!raw) return;
    if (await copyToClipboard(`Bearer ${raw}`)) {
      const sig = target === 'decode' ? this.copiedBearer : this.copiedGenBearer;
      sig.set(true);
      setTimeout(() => sig.set(false), 1800);
    }
  }

  inspectGenerated(): void {
    const tok = this.generatedJwt();
    if (!tok) return;
    this.verifySecret.set(this.genAlg() === 'RS256' ? (this.genRsaPublicPem() || this.genSecret()) : this.genSecret());
    this.tab.set('decode');
    this.setToken(tok);
  }

  async buildJwt(): Promise<void> {
    const alg = this.genAlg();
    const isRsa = alg === 'RS256';
    const keyMaterial = isRsa ? this.genRsaPrivatePem() : this.genSecret();
    if (!keyMaterial.trim()) {
      this.genError.set(isRsa ? 'Paste an RSA PKCS#8 private key PEM or generate a test keypair.' : 'Enter a signing secret.');
      this.generatedJwt.set('');
      return;
    }
    try {
      const claims = JSON.parse(this.genPayload());
      const kid = this.genKid().trim();
      const headerObj: Record<string, string> = { alg, typ: 'JWT' };
      if (kid) headerObj['kid'] = kid;
      const headerB64 = toBase64UrlJson(headerObj);
      const payloadB64 = toBase64UrlJson(claims);
      const signingInput = `${headerB64}.${payloadB64}`;
      const sig = isRsa
        ? await signJwtRsa(signingInput, keyMaterial, 'RS256')
        : await signJwtHmac(signingInput, keyMaterial, alg);
      this.generatedJwt.set(`${signingInput}.${sig}`);
      this.genError.set('');
    } catch (e: unknown) {
      this.genError.set(e instanceof Error ? e.message : 'Invalid payload JSON');
      this.generatedJwt.set('');
    }
  }

  private async verifySignature(): Promise<void> {
    const status = await verifyJwtToken(this.token(), this.verifySecret());
    this.verifyStatus.set(status);
  }

  onInput(event: Event): void {
    this.setToken(this.stripBearer((event.target as HTMLTextAreaElement).value));
  }

  async pasteToken(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.setToken(this.stripBearer(text));
  }

  loadExample(): void {
    this.setToken(createSampleJwt());
  }

  clear(): void {
    this.setToken('');
  }

  async copyHeader(): Promise<void> {
    if (await copyToClipboard(this.headerJson())) {
      this.copiedHeader.set(true);
      setTimeout(() => this.copiedHeader.set(false), 2000);
    }
  }

  private stripBearer(raw: string): string {
    return raw.trim().replace(/^authorization:\s*/i, '').replace(/^bearer\s+/i, '').trim();
  }

  private setToken(token: string): void {
    this.token.set(token);
    const [header = '', payload = '', ...signature] = token.split('.');
    this.tokenSegments.set({ header, payload, signature: signature.join('.') });
    this.decode(token);
    setTimeout(() => {
      if (this.tokenPreview?.nativeElement && this.tokenInput?.nativeElement) {
        this.tokenPreview.nativeElement.scrollTop = this.tokenInput.nativeElement.scrollTop;
        this.tokenPreview.nativeElement.scrollLeft = this.tokenInput.nativeElement.scrollLeft;
      }
    });
  }

  syncPreviewScroll(event: Event): void {
    const ta = event.target as HTMLTextAreaElement;
    this.previewScrollTop.set(ta.scrollTop);
    if (this.tokenPreview?.nativeElement) {
      this.tokenPreview.nativeElement.scrollTop = ta.scrollTop;
      this.tokenPreview.nativeElement.scrollLeft = ta.scrollLeft;
    }
  }

  private decode(token: string): void {
    this.signature.set('');
    this.headerJson.set('');
    this.payloadJson.set('');
    this.claimStatus.set(null);
    this.timeClaims.set([]);
    if (!token) { this.error.set(''); return; }
    const parts = token.split('.');
    if (parts.length !== 3) {
      this.verifyStatus.set('none');
      this.error.set('JWT must contain header, payload, and signature sections');
      return;
    }
    try {
      const header = this.decodeJson(parts[0]);
      const payloadObj = this.parseJsonObject(parts[1]);
      this.headerJson.set(header);
      this.payloadJson.set(JSON.stringify(payloadObj, null, 2));
      this.signature.set(parts[2]);
      this.error.set('');
      this.updateClaimStatus(payloadObj);
      void this.verifySignature();
    } catch {
      this.verifyStatus.set('none');
      this.error.set('Invalid JWT encoding or JSON');
    }
  }

  private updateClaimStatus(payload: unknown): void {
    if (!payload || typeof payload !== 'object') return;
    const obj = payload as Record<string, unknown>;
    const timeList: ClaimTimestampBadge[] = [];
    for (const key of ['iat', 'nbf', 'exp', 'auth_time', 'updated_at']) {
      const val = obj[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        const ms = val > 1e11 ? val : val * 1000;
        const formatted = formatEpochReadable(ms);
        timeList.push({ claim: key, raw: val, readable: formatted.local, relative: formatted.relative });
      }
    }
    this.timeClaims.set(timeList);

    const now = Math.floor(Date.now() / 1000);
    if (typeof obj['nbf'] === 'number' && obj['nbf'] > now) {
      this.claimStatus.set({ kind: 'pending', text: `Not active for ${formatDuration(obj['nbf'] - now)}` });
      return;
    }
    if (typeof obj['exp'] === 'number') {
      const diff = obj['exp'] - now;
      if (diff <= 0) {
        this.claimStatus.set({ kind: 'expired', text: `Expired ${formatDuration(diff)} ago` });
      } else {
        this.claimStatus.set({ kind: 'valid', text: `Valid · expires in ${formatDuration(diff)}` });
      }
      return;
    }
    this.claimStatus.set({ kind: 'info', text: 'No exp claim' });
  }

  private parseJsonObject(value: string): unknown {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '=');
    const json = decodeURIComponent(Array.from(atob(padded), c =>
      '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
    return JSON.parse(json);
  }

  private decodeJson(value: string): string {
    return JSON.stringify(this.parseJsonObject(value), null, 2);
  }
}
