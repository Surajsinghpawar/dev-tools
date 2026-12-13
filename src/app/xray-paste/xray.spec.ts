import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { detectPayloadToolSuggestions } from '../shared/tool-catalog';
import { ToolHandoffService } from '../shared/tool-handoff';
import { XrayPasteTool } from './xray-paste';
import { analyzeXrayAsync, analyzeXraySync, extractSecretsAndRedact, XRAY_SAMPLES } from './xray.util';

describe('X-Ray Omni-Paste Forensic Decoder & UI', () => {
  it('recursively peels escaped JSON, JWT, URL query params, and Base64 inside an incident log', () => {
    const sample = XRAY_SAMPLES.find(s => s.id === 'incident-log')!.payload;
    const report = analyzeXraySync(sample, { nowMs: Date.UTC(2026, 11, 10, 17, 0, 0) });

    expect(report.layerCount).toBeGreaterThanOrEqual(5);
    expect(report.maxDepth).toBeGreaterThanOrEqual(3);

    const jsonChild = report.rootNode.children.find(c => c.kind === 'json');
    expect(jsonChild).toBeTruthy();

    const jwtChild = jsonChild?.children.find(c => c.kind === 'jwt');
    expect(jwtChild).toBeTruthy();
    expect(jwtChild?.badge).toContain('HS256');
    expect(jwtChild?.status).toBe('danger'); // Expired in 2024 vs 2026

    const urlChild = jsonChild?.children.find(c => c.kind === 'url');
    expect(urlChild).toBeTruthy();
    const b64State = urlChild?.children.find(c => c.kind === 'base64');
    expect(b64State?.content).toContain('"role":"admin"');

    // Findings should include ULID, UUIDv7, .NET ticks, CIDR, TTL, and JWT
    expect(report.findings.some(f => f.kind === 'ulid')).toBe(true);
    expect(report.findings.some(f => f.kind === 'uuidv7')).toBe(true);
    expect(report.findings.some(f => f.kind === 'cidr')).toBe(true);
    expect(report.findings.some(f => f.kind === 'timestamp')).toBe(true);
    expect(report.findings.some(f => f.kind === 'jwt')).toBe(true);

    // JWT secret detected and masked in redacted output
    expect(report.secrets.some(s => s.kind === 'JWT Token')).toBe(true);
    expect(report.redactedText).toContain('[REDACTED:JWT(');
    expect(report.redactedText).not.toContain('SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c');
  });

  it('decodes cURL requests with Bearer JWT, Base64 JSON body, and API key redaction', () => {
    const sample = XRAY_SAMPLES.find(s => s.id === 'curl-bearer')!.payload;
    const report = analyzeXraySync(sample);

    expect(report.rootNode.kind).toBe('curl');
    expect(report.rootNode.badge).toContain('POST');

    const headerJwt = report.rootNode.children.find(c => c.kind === 'jwt');
    expect(headerJwt).toBeTruthy();
    expect(headerJwt?.summary).toContain('svc_ci');

    const bodyJson = report.rootNode.children.find(c => c.kind === 'json');
    expect(bodyJson).toBeTruthy();
    const b64Inner = bodyJson?.children.find(c => c.kind === 'base64');
    expect(b64Inner?.children.some(c => c.kind === 'json')).toBe(true);

    expect(report.secrets.some(s => s.kind === 'OpenAI / API Key')).toBe(true);
    expect(report.redactedText).not.toContain('sk-proj-demo1234567890abcdef');
  });

  it('decodes URLs with nested Hex-encoded JSON and URL-encoded connection strings', () => {
    const sample = XRAY_SAMPLES.find(s => s.id === 'hex-url')!.payload;
    const report = analyzeXraySync(sample);

    expect(report.rootNode.kind).toBe('url');
    const hexNode = report.rootNode.children.find(c => c.kind === 'hex');
    expect(hexNode).toBeTruthy();
    expect(hexNode?.children.some(c => c.kind === 'json' && c.content.includes('"billing"'))).toBe(true);

    expect(report.rootNode.content).toContain('Server=db.internal');
    expect(report.secrets.some(s => s.kind === 'Credential Value')).toBe(true);

    const { secrets, redactedText } = extractSecretsAndRedact(report.rootNode.content, 'Query');
    expect(secrets.some(s => s.kind === 'Credential Value')).toBe(true);
    expect(redactedText).toContain('Pwd=[REDACTED]');
    expect(redactedText).not.toContain('SuperSecret99!');
  });

  it('repairs relaxed JSON and decodes HTML entities without false-positive Base64 on normal words', () => {
    const relaxed = "{ app: 'DevTools', ports: [4200,], }";
    const r1 = analyzeXraySync(relaxed);
    expect(r1.rootNode.kind).toBe('json');
    expect(r1.rootNode.badge).toContain('Repaired');

    const html = '&lt;div data-msg=&quot;hello&quot;&gt;ok&lt;/div&gt;';
    const r2 = analyzeXraySync(html);
    expect(r2.rootNode.kind).toBe('html-entities');
    expect(r2.rootNode.content).toBe('<div data-msg="hello">ok</div>');

    const plain = 'authentication_configuration_value';
    const r3 = analyzeXraySync(plain);
    expect(r3.rootNode.kind).toBe('log');
    expect(r3.layerCount).toBe(1);
  });

  it('handles async Gzip + Base64 decompression when CompressionStream is available', async () => {
    if (typeof CompressionStream === 'undefined' || typeof DecompressionStream === 'undefined') return;
    const payload = JSON.stringify({ service: 'xray', ok: true, count: 42 });
    const cs = new CompressionStream('gzip');
    const w = cs.writable.getWriter();
    await w.write(new TextEncoder().encode(payload));
    await w.close();
    const buf = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    let bin = '';
    for (const b of buf) bin += String.fromCharCode(b);
    const b64 = btoa(bin);

    const report = await analyzeXrayAsync(b64);
    expect(report.rootNode.kind).toBe('gzip');
    expect(report.rootNode.children.some(c => c.kind === 'json' && c.content.includes('"xray"'))).toBe(true);
  });

  it('suggests X-Ray in detectPayloadToolSuggestions for encoded/escaped logs', () => {
    const det = detectPayloadToolSuggestions('2026-12-10 ERROR \\"payload\\":\\"eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig\\"');
    expect(det?.tools.some(t => t.path === 'xray')).toBe(true);
  });

  it('renders XrayPasteTool, switches tabs, toggles secret masking, and consumes handoff payloads', async () => {
    await TestBed.configureTestingModule({
      imports: [XrayPasteTool],
      providers: [provideRouter([{ path: 'xray', component: XrayPasteTool }])],
    }).compileComponents();

    const handoff = TestBed.inject(ToolHandoffService);
    handoff.send('xray', XRAY_SAMPLES[1].payload);

    const fixture = TestBed.createComponent(XrayPasteTool);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('cURL · POST');

    // Switch to Artifacts tab
    const tabs = Array.from(el.querySelectorAll('[role="tab"]')) as HTMLButtonElement[];
    expect(tabs.length).toBe(3);
    tabs[1].click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Detected Secrets');

    // Switch to Redacted tab and toggle secret masking
    tabs[2].click();
    fixture.detectChanges();
    expect(el.querySelector('.xray-clean-pre')?.textContent).toContain('[REDACTED:');

    fixture.componentInstance.toggleMaskSecrets();
    fixture.detectChanges();
    expect(el.querySelector('.xray-clean-pre')?.textContent).toContain('sk-proj-demo1234567890abcdef');
  });
});
