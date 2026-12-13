import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from '../app';
import { routes } from '../app.routes';
import { SidecarStudioTool } from './sidecar';
import {
  buildSidecarEmbedUrl,
  generateHostScaffold,
  isValidSidecarMessage,
  runSidecarQuickTransform,
  SIDECAR_CHANNEL,
} from './sidecar.util';

describe('Embeddable Swiss-Army Sidecar', () => {
  it('validates sidecar protocol envelopes and builds clean embed URLs', () => {
    const url = buildSidecarEmbedUrl('https://tools.acme.dev/', {
      tool: 'xray',
      host: 'vscode',
      theme: 'dark',
    });
    expect(url).toBe('https://tools.acme.dev/xray?embed=1&host=vscode&theme=dark');

    expect(
      isValidSidecarMessage({
        channel: SIDECAR_CHANNEL,
        version: 1,
        type: 'dev-tools:set-payload',
        payload: '{}',
        timestamp: '2026-12-13T00:00:00Z',
      })
    ).toBe(true);
    expect(isValidSidecarMessage({ type: 'other' })).toBe(false);
  });

  it('runs built-in micro-transforms for X-Ray, key casing, PII scrub, and Base64', () => {
    const camel = runSidecarQuickTransform('to-camel', '{"user_id": 1, "first_name": "Ada"}');
    expect(camel.ok).toBe(true);
    expect(camel.output).toContain('"userID"');
    expect(camel.output).toContain('"firstName"');

    const b64 = runSidecarQuickTransform('base64-encode', 'hello sidecar');
    expect(b64.ok).toBe(true);
    const decoded = runSidecarQuickTransform('base64-decode', b64.output);
    expect(decoded.output).toBe('hello sidecar');

    const scrubbed = runSidecarQuickTransform('pii-scrub', '{"email":"dev@corp.io"}');
    expect(scrubbed.ok).toBe(true);
    expect(scrubbed.output).not.toContain('dev@corp.io');
  });

  it('generates valid extension & SDK scaffolds for VS Code, Chrome DevTools, Teams & Widget', () => {
    const opts = {
      baseUrl: 'https://devtools.local',
      initialTool: 'xray',
      theme: 'dark' as const,
      extensionName: 'Acme Sidecar',
      widthPx: 380,
    };

    const vscodeFiles = generateHostScaffold('vscode', opts);
    expect(vscodeFiles.some(f => f.path === 'src/extension.ts' && f.content.includes('WebviewViewProvider'))).toBe(true);
    const vsPkg = JSON.parse(vscodeFiles.find(f => f.path === 'package.json')!.content);
    expect(vsPkg.contributes.views['devtools-sidecar'][0].type).toBe('webview');

    const chromeFiles = generateHostScaffold('chrome', opts);
    const mv3 = JSON.parse(chromeFiles.find(f => f.path === 'manifest.json')!.content);
    expect(mv3.manifest_version).toBe(3);
    expect(chromeFiles.some(f => f.path === 'devtools.js' && f.content.includes('chrome.devtools.panels.create'))).toBe(true);

    const teamsFiles = generateHostScaffold('teams', opts);
    const teamsManifest = JSON.parse(teamsFiles.find(f => f.path === 'manifest.json')!.content);
    expect(teamsManifest.staticTabs[0].contentUrl).toContain('host=teams');
    expect(teamsFiles.some(f => f.path === 'teams-bridge.ts' && f.content.includes('@microsoft/teams-js'))).toBe(true);

    const widgetFiles = generateHostScaffold('widget', opts);
    expect(widgetFiles.some(f => f.path === 'sidecar-sdk.ts' && f.content.includes('mountDevToolsSidecar'))).toBe(true);
  });

  it('supports chromeless ?embed=1&host=vscode mode inside App shell and restores Full UI cleanly', async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    });

    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();

    await router.navigateByUrl('/xray?embed=1&host=vscode&theme=dark');
    fixture.detectChanges();

    expect(fixture.componentInstance.embedMode()).toBe(true);
    expect(fixture.componentInstance.embedHost()).toBe('vscode');
    expect(fixture.nativeElement.querySelector('#tool-sidebar')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('VSCODE');

    fixture.componentInstance.exitEmbedMode();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.embedMode()).toBe(false);
    expect(fixture.nativeElement.querySelector('#tool-sidebar')).not.toBeNull();
  });

  it('renders SidecarStudioTool UI, switches hosts, simulates wire events, and updates file preview', () => {
    TestBed.configureTestingModule({
      imports: [SidecarStudioTool],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(SidecarStudioTool);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.selectedHostId()).toBe('vscode');

    comp.selectHost('chrome');
    fixture.detectChanges();
    expect(comp.embedUrl()).toContain('host=chrome');
    expect(comp.generatedFiles()[0].path).toBe('manifest.json');

    comp.simulatePushFromHost();
    comp.simulateApplyBackToHost();
    fixture.detectChanges();
    expect(comp.wireLog().length).toBe(2);
    expect(comp.wireLog()[0].direction).toBe('sidecar->host');
  });
});
