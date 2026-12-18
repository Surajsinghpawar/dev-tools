import { Component, DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContractDiffTool } from '../contract-diff/contract-diff';
import { DataShieldTool } from '../data-shield/data-shield';
import { DtoValidatorTool } from '../dotnet-tools/dto-validator/dto-validator';
import { K8sComposeValidatorTool } from '../k8s-compose-validator/k8s-compose-validator';
import { MarkupFormatterTool } from '../markup-formatter/markup-formatter';
import { BUILTIN_GRAPH_PRESETS, executePipelineGraphSync, PipelineGraph } from '../node-pipeline/node-pipeline.util';
import { QrGeneratorTool } from '../qr-generator/qr-generator';
import { SqlAdvisorTool } from '../sql-advisor/sql-advisor';
import { SvgOptimizerTool } from '../svg-optimizer/svg-optimizer';
import { TimeTravelTool } from '../time-travel/time-travel';
import { readTimeTravelSnapshots } from '../time-travel/time-travel.util';
import { XPathTesterTool } from '../xpath-tester/xpath-tester';
import { XrayPasteTool } from '../xray-paste/xray-paste';
import { ContextMenuService } from './context-menu.service';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}
import { OutputActionsComponent } from './output-actions';
import { SendToMenuComponent } from './send-to';
import { SidecarBridgeService } from './sidecar-bridge.service';
import { ToolActionsService } from './tool-actions.service';
import { TOOL_CATALOG, detectPayloadToolSuggestions } from './tool-catalog';
import { ToolHandoffService } from './tool-handoff';
import { ToolShellComponent } from './tool-shell';

describe('Cross-Tool Ecosystem Integration', () => {
  afterEach(() => {
    TestBed.inject(ContextMenuService).close();
  });

  it('merges ToolShell base ecosystem Ctrl+K actions beneath tool-specific actions', async () => {
    await TestBed.configureTestingModule({
      imports: [ToolShellComponent],
      providers: [provideRouter([{ path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ToolShellComponent);
    fixture.componentRef.setInput('toolPath', 'converter');
    fixture.detectChanges();

    const actionsSvc = TestBed.inject(ToolActionsService);
    const destroyRef = fixture.debugElement.injector.get(DestroyRef);
    actionsSvc.register(destroyRef, () => [
      { id: 'custom-act', label: 'Custom Tool Action', icon: 'bolt', run: () => {} },
    ]);

    const all = actionsSvc.getActiveActions();
    expect(all[0].id).toBe('custom-act');
    expect(all.some(a => a.id === 'shell-time-travel')).toBe(true);
    expect(all.some(a => a.id === 'shell-sidecar')).toBe(true);
    expect(all.some(a => a.id === 'shell-copy-link')).toBe(true);
  });

  it('auto-resolves Send-To catalog & ecosystem targets and emits Sidecar dev-tools:apply-payload when embedded', async () => {
    await TestBed.configureTestingModule({
      imports: [OutputActionsComponent, SendToMenuComponent],
      providers: [provideRouter([{ path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    const sidecar = TestBed.inject(SidecarBridgeService);
    sidecar.setEmbedState(true, 'vscode', 'converter');
    const postSpy = vi.spyOn(window, 'postMessage');

    const fixture = TestBed.createComponent(OutputActionsComponent);
    fixture.componentRef.setInput('payload', '{"hello":"world"}');
    fixture.componentRef.setInput('sourceTool', 'converter');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const applyBtn = el.querySelector('.sidecar-apply-btn') as HTMLButtonElement;
    expect(applyBtn).toBeTruthy();
    applyBtn.click();
    expect(postSpy).toHaveBeenCalled();
    const lastCallArg = postSpy.mock.calls.at(-1)?.[0] as { type?: string; payload?: string; host?: string };
    expect(lastCallArg.type).toBe('dev-tools:apply-payload');
    expect(lastCallArg.payload).toBe('{"hello":"world"}');
    expect(lastCallArg.host).toBe('vscode');

    // Auto-resolved Send-To menu renders compatible catalog targets + Ecosystem section
    const sendBtn = el.querySelector('.send-btn') as HTMLButtonElement;
    expect(sendBtn).toBeTruthy();
    sendBtn.click();
    fixture.detectChanges();
    const menuText = window.document.body.querySelector('.send-menu')?.textContent ?? '';
    expect(menuText).toContain('Clean & Format JSON');
    expect(menuText).toContain('X-Ray Omni-Paste');
    expect(menuText).toContain('Visual Node Pipeline');

    postSpy.mockRestore();
    sidecar.setEmbedState(false);
  });

  it('appends .send-menu to document.body before measuring offsetWidth/offsetHeight for positioning', async () => {
    await TestBed.configureTestingModule({
      imports: [OutputActionsComponent, SendToMenuComponent],
      providers: [provideRouter([{ path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    const origOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const origOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    const origInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    const origInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');

    const fixture = TestBed.createComponent(OutputActionsComponent);
    fixture.componentRef.setInput('payload', '{"hello":"world"}');
    fixture.componentRef.setInput('sourceTool', 'converter');
    fixture.detectChanges();

    try {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
        configurable: true,
        get(this: HTMLElement) {
          return this.isConnected ? 300 : 0;
        },
      });
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
        configurable: true,
        get(this: HTMLElement) {
          return this.isConnected ? 320 : 0;
        },
      });
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 600 });

      const el = fixture.nativeElement as HTMLElement;
      const sendToHost = el.querySelector('app-send-to') as HTMLElement;
      expect(sendToHost).toBeTruthy();
      vi.spyOn(sendToHost, 'getBoundingClientRect').mockReturnValue({
        left: 400,
        right: 500,
        top: 400,
        bottom: 430,
        width: 100,
        height: 30,
        x: 400,
        y: 400,
        toJSON: () => ({}),
      } as DOMRect);

      const sendBtn = el.querySelector('.send-btn') as HTMLButtonElement;
      expect(sendBtn).toBeTruthy();
      sendBtn.click();
      fixture.detectChanges();

      const menu = window.document.body.querySelector('.send-menu') as HTMLElement | null;
      expect(menu).toBeTruthy();
      expect(menu!.style.visibility).toBe('');
      // With connected 300x320: left = 500 - 300 = 200; top flips above = 400 - 320 - 6 = 74
      // (Detached 220x260 fallback would produce left = 280px, top = 134px.)
      expect(menu!.style.left).toBe('200px');
      expect(menu!.style.top).toBe('74px');
    } finally {
      if (origOffsetWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', origOffsetWidth);
      if (origOffsetHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', origOffsetHeight);
      if (origInnerWidth) Object.defineProperty(window, 'innerWidth', origInnerWidth);
      if (origInnerHeight) Object.defineProperty(window, 'innerHeight', origInnerHeight);
      fixture.destroy();
      vi.restoreAllMocks();
    }
  });

  it('records handoff snapshots in Time-Travel and restores toolFilter metadata', async () => {
    await TestBed.configureTestingModule({
      imports: [TimeTravelTool],
      providers: [provideRouter([{ path: 'time-travel', component: TimeTravelTool }, { path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    const handoff = TestBed.inject(ToolHandoffService);
    handoff.send('converter', '{"handoff_check":true}');
    await vi.waitFor(() => {
      const snaps = readTimeTravelSnapshots();
      expect(snaps.some(s => s.kind === 'handoff' && s.payload.includes('handoff_check'))).toBe(true);
    }, { timeout: 1000, interval: 20 });

    handoff.send('time-travel', '', { toolFilter: 'converter', skipTimeTravel: true });
    const fixture = TestBed.createComponent(TimeTravelTool);
    fixture.detectChanges();
    expect(fixture.componentInstance.toolFilter()).toBe('converter');
  });

  it('delivers handoff payloads cleanly into newly wired v1.4/v1.6 tools', async () => {
    await TestBed.configureTestingModule({
      imports: [
        MarkupFormatterTool,
        XPathTesterTool,
        K8sComposeValidatorTool,
        SvgOptimizerTool,
        QrGeneratorTool,
        DtoValidatorTool,
      ],
      providers: [provideRouter([{ path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    const handoff = TestBed.inject(ToolHandoffService);

    handoff.send('markup-formatter', '<html><body><p>Hi</p></body></html>');
    const mf = TestBed.createComponent(MarkupFormatterTool);
    mf.detectChanges();
    expect(mf.componentInstance.lang()).toBe('html');
    expect(mf.componentInstance.raw()).toContain('<p>Hi</p>');

    handoff.send('xpath-tester', '<root><item>42</item></root>');
    const xp = TestBed.createComponent(XPathTesterTool);
    xp.detectChanges();
    expect(xp.componentInstance.xml()).toContain('<item>42</item>');

    handoff.send('k8s-compose-validator', 'services:\n  web:\n    image: nginx:1.27\n');
    const k8s = TestBed.createComponent(K8sComposeValidatorTool);
    k8s.detectChanges();
    expect(k8s.componentInstance.yaml()).toContain('nginx:1.27');

    handoff.send('svg-optimizer', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>');
    const svg = TestBed.createComponent(SvgOptimizerTool);
    svg.detectChanges();
    expect(svg.componentInstance.svgInput()).toContain('<circle');

    handoff.send('qr-generator', 'https://example.org/docs');
    const qr = TestBed.createComponent(QrGeneratorTool);
    qr.detectChanges();
    expect(qr.componentInstance.payload()).toBe('https://example.org/docs');

    handoff.send('dto-validator', 'public class ItemDto { public string Name { get; set; } }');
    const dto = TestBed.createComponent(DtoValidatorTool);
    dto.detectChanges();
    expect(dto.componentInstance.source()).toContain('ItemDto');
  });

  it('runs new Node Pipeline ecosystem nodes (PII Scrub, Schema Infer, Java, SQL Dialect, SVG, Markdown)', () => {
    const preset = BUILTIN_GRAPH_PRESETS.find(p => p.id === 'pii-safe-export')!;
    const presetRes = executePipelineGraphSync(preset.graph);
    expect(presetRes.results['n2']?.status).toBe('ok');
    expect(presetRes.results['n2']?.output).not.toContain('ada.lovelace@example.com');
    expect(presetRes.results['n4']?.output).toContain('"$schema"');
    expect(presetRes.results['n5']?.output).toContain('record CustomerSafe');
    expect(presetRes.results['n6']?.output).toContain('CREATE TABLE "customers_safe"');

    const chain: PipelineGraph = {
      nodes: [
        { id: 's', defId: 'source-input', x: 0, y: 0, config: { text: '# Hello\n\n**Ecosystem**' } },
        { id: 'md', defId: 'markdown-html', x: 200, y: 0, config: {} },
        { id: 'fmt', defId: 'markup-format', x: 400, y: 0, config: { lang: 'html', mode: 'beautify' } },
      ],
      edges: [
        { id: 'e1', fromNodeId: 's', toNodeId: 'md' },
        { id: 'e2', fromNodeId: 'md', toNodeId: 'fmt' },
      ],
    };
    const chainRes = executePipelineGraphSync(chain);
    expect(chainRes.results['md']?.status).toBe('ok');
    expect(chainRes.results['fmt']?.output).toContain('<strong>Ecosystem</strong>');
  });

  it('detects SVG payloads in catalog suggestions and keeps every catalog entry wired', () => {
    const svgMatch = detectPayloadToolSuggestions('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>');
    expect(svgMatch?.tools[0].path).toBe('svg-optimizer');
    expect(TOOL_CATALOG.length).toBeGreaterThanOrEqual(75);
  });

  it('opens rich right-click context menus across X-Ray, Time-Travel, Data Shield, Contract Diff, and SQL Advisor', async () => {
    await TestBed.configureTestingModule({
      imports: [XrayPasteTool, TimeTravelTool, DataShieldTool, ContractDiffTool, SqlAdvisorTool],
      providers: [provideRouter([{ path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    // 1. X-Ray Omni-Paste layer context menu
    const xrFix = TestBed.createComponent(XrayPasteTool);
    xrFix.componentInstance.loadSample('incident-log');
    xrFix.detectChanges();
    const xrHead = xrFix.nativeElement.querySelector('.xray-node-head') as HTMLElement;
    xrHead.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 }));
    xrFix.detectChanges();
    expect(window.document.body.querySelector('.app-ctx-menu')?.textContent).toContain('Copy Decoded Layer');
    expect(window.document.body.querySelector('.app-ctx-menu')?.textContent).toContain('Send to…');

    // 2. Time-Travel snapshot context menu
    const ttFix = TestBed.createComponent(TimeTravelTool);
    ttFix.componentInstance.seedDemoTimeline();
    ttFix.detectChanges();
    const ttRow = ttFix.nativeElement.querySelector('.tt-item') as HTMLElement;
    ttRow.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 70, clientY: 70 }));
    ttFix.detectChanges();
    expect(window.document.body.querySelector('.app-ctx-menu')?.textContent).toContain('Restore into');
    expect(window.document.body.querySelector('.app-ctx-menu')?.textContent).toContain('Delete Snapshot');

    // 3. Data Shield PII field context menu
    const dsFix = TestBed.createComponent(DataShieldTool);
    dsFix.detectChanges();
    const dsCard = dsFix.nativeElement.querySelector('.ds-rule-card') as HTMLElement;
    dsCard.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 80, clientY: 80 }));
    dsFix.detectChanges();
    expect(window.document.body.querySelector('.app-ctx-menu')?.textContent).toContain('Masking Strategy');

    // 4. Contract Diff finding context menu
    const cdFix = TestBed.createComponent(ContractDiffTool);
    cdFix.detectChanges();
    const cdCard = cdFix.nativeElement.querySelector('.cd-finding-card') as HTMLElement;
    cdCard.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 90, clientY: 90 }));
    cdFix.detectChanges();
    expect(window.document.body.querySelector('.app-ctx-menu')?.textContent).toContain('Copy Contract Path');

    // 5. SQL Advisor finding context menu
    const saFix = TestBed.createComponent(SqlAdvisorTool);
    saFix.detectChanges();
    const saCard = saFix.nativeElement.querySelector('.sa-finding-card') as HTMLElement;
    saCard.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 100, clientY: 100 }));
    saFix.detectChanges();
    expect(window.document.body.querySelector('.app-ctx-menu')?.textContent).toContain('Copy Fix Hint');
  });
});
