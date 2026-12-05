import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { ToolHandoffService } from '../shared/tool-handoff';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';

type HmacAlg = 'HS256' | 'HS384' | 'HS512';
const HASH_FOR_ALG: Record<HmacAlg, 'SHA-256' | 'SHA-384' | 'SHA-512'> = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
};

function toB64UrlBytes(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function toB64UrlJson(obj: unknown): string {
  return toB64UrlBytes(new TextEncoder().encode(JSON.stringify(obj)));
}

async function signJwtHmac(signingInput: string, secret: string, alg: HmacAlg): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: HASH_FOR_ALG[alg] },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(signingInput));
  return toB64UrlBytes(new Uint8Array(sig));
}

function createSampleJwt(): string {
  const b64u = (obj: unknown) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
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

function formatDuration(seconds: number): string {
  const abs = Math.abs(Math.round(seconds));
  if (abs < 60) return `${abs}s`;
  if (abs < 3600) return `${Math.round(abs / 60)}m`;
  if (abs < 86400) return `${Math.round(abs / 3600)}h`;
  return `${Math.round(abs / 86400)}d`;
}

@Component({
  selector: 'app-jwt-decoder',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  templateUrl: './jwt.html',
  styleUrl: './jwt.scss'
})
export class JwtDecoder implements OnInit {
  private readonly handoff = inject(ToolHandoffService);

  readonly tab = signal<'decode' | 'generate'>('decode');
  readonly token = signal('');
  readonly tokenSegments = signal({ header: '', payload: '', signature: '' });
  readonly signature = signal('');
  readonly headerJson = signal('');
  readonly payloadJson = signal('');
  readonly verifySecret = signal('');
  readonly verifyStatus = signal<'none' | 'valid' | 'invalid' | 'unsupported'>('none');
  readonly error = signal('');
  readonly previewScrollTop = signal(0);
  readonly claimStatus = signal<{ kind: 'valid' | 'expired' | 'pending' | 'info'; text: string } | null>(null);
  readonly copiedHeader = signal(false);
  readonly copiedPayload = signal(false);

  readonly genAlg = signal<HmacAlg>('HS256');
  readonly genSecret = signal('your-256-bit-secret-key-change-me');
  readonly genPayload = signal(JSON.stringify({
    sub: 'usr_9042',
    name: 'Ada Lovelace',
    role: 'admin',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  }, null, 2));
  readonly generatedJwt = signal('');
  readonly genError = signal('');
  readonly copiedGen = signal(false);

  readonly decodedAlg = computed(() => {
    try {
      const h = JSON.parse(this.headerJson() || '{}') as Record<string, unknown>;
      return typeof h['alg'] === 'string' ? h['alg'] : '';
    } catch {
      return '';
    }
  });

  ngOnInit(): void {
    const incoming = this.handoff.consume('jwt');
    if (incoming) this.setToken(incoming.trim());
  }

  setTab(tab: 'decode' | 'generate'): void {
    this.tab.set(tab);
    if (tab === 'generate' && !this.generatedJwt()) {
      void this.buildJwt();
    }
  }

  onSecretInput(event: Event): void {
    this.verifySecret.set((event.target as HTMLInputElement).value);
    void this.verifySignature();
  }

  setGenAlg(alg: HmacAlg): void {
    this.genAlg.set(alg);
    void this.buildJwt();
  }

  onGenSecret(event: Event): void {
    this.genSecret.set((event.target as HTMLInputElement).value);
    void this.buildJwt();
  }

  onGenPayload(event: Event): void {
    this.genPayload.set((event.target as HTMLTextAreaElement).value);
    void this.buildJwt();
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

  async copyGenerated(): Promise<void> {
    if (await copyToClipboard(this.generatedJwt())) {
      this.copiedGen.set(true);
      setTimeout(() => this.copiedGen.set(false), 1800);
    }
  }

  inspectGenerated(): void {
    const tok = this.generatedJwt();
    if (!tok) return;
    this.verifySecret.set(this.genSecret());
    this.tab.set('decode');
    this.setToken(tok);
  }

  async buildJwt(): Promise<void> {
    const secret = this.genSecret();
    if (!secret) {
      this.genError.set('Enter a signing secret.');
      this.generatedJwt.set('');
      return;
    }
    try {
      const claims = JSON.parse(this.genPayload());
      const headerB64 = toB64UrlJson({ alg: this.genAlg(), typ: 'JWT' });
      const payloadB64 = toB64UrlJson(claims);
      const signingInput = `${headerB64}.${payloadB64}`;
      const sig = await signJwtHmac(signingInput, secret, this.genAlg());
      this.generatedJwt.set(`${signingInput}.${sig}`);
      this.genError.set('');
    } catch (e: unknown) {
      this.genError.set(e instanceof Error ? e.message : 'Invalid payload JSON');
      this.generatedJwt.set('');
    }
  }

  private async verifySignature(): Promise<void> {
    const secret = this.verifySecret();
    const raw = this.token();
    const parts = raw.split('.');
    if (!secret || parts.length !== 3 || !this.signature()) {
      this.verifyStatus.set('none');
      return;
    }
    const alg = this.decodedAlg();
    if (alg !== 'HS256' && alg !== 'HS384' && alg !== 'HS512') {
      this.verifyStatus.set('unsupported');
      return;
    }
    try {
      const expected = await signJwtHmac(`${parts[0]}.${parts[1]}`, secret, alg);
      this.verifyStatus.set(expected === parts[2] ? 'valid' : 'invalid');
    } catch {
      this.verifyStatus.set('invalid');
    }
  }

  onInput(event: Event): void {
    this.setToken((event.target as HTMLTextAreaElement).value.trim());
  }

  loadExample(): void {
    this.setToken(createSampleJwt());
  }

  clear(): void {
    this.setToken('');
  }

  async copyPart(part: 'header' | 'payload'): Promise<void> {
    const val = part === 'header' ? this.headerJson() : this.payloadJson();
    if (await copyToClipboard(val)) {
      const sig = part === 'header' ? this.copiedHeader : this.copiedPayload;
      sig.set(true);
      setTimeout(() => sig.set(false), 2000);
    }
  }

  private setToken(token: string): void {
    this.token.set(token);
    const [header = '', payload = '', ...signature] = token.split('.');
    this.tokenSegments.set({ header, payload, signature: signature.join('.') });
    this.decode(token);
  }

  syncPreviewScroll(event: Event): void {
    this.previewScrollTop.set((event.target as HTMLTextAreaElement).scrollTop);
  }

  private decode(token: string): void {
    this.signature.set('');
    this.headerJson.set('');
    this.payloadJson.set('');
    this.claimStatus.set(null);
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
