import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { WebMcpTool } from './webmcp';
import { WebMcpService } from './webmcp.service';

describe('WebMCP Agent Bridge (navigator.modelContext) & Runner UI', () => {
  afterEach(() => {
    delete (navigator as unknown as Record<string, unknown>)['modelContext'];
  });

  it('registers all 20 tools on navigator.modelContext and window.__devToolsMcp and cleans up on disable', () => {
    const registered = new Map<string, unknown>();
    Object.defineProperty(navigator, 'modelContext', {
      configurable: true,
      value: {
        registerTool: (t: { name: string }) => registered.set(t.name, t),
        unregisterTool: (name: string) => registered.delete(name),
      },
    });

    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    const svc = TestBed.inject(WebMcpService);
    svc.setEnabled(true);

    expect(svc.nativeApiAvailable()).toBe(true);
    expect(registered.size).toBe(20);
    expect(svc.registeredNames().length).toBe(20);
    expect((window as unknown as Record<string, unknown>)['__devToolsMcp']).toBeTruthy();

    svc.setEnabled(false);
    expect(registered.size).toBe(0);
    expect(svc.registeredNames().length).toBe(0);
    expect((window as unknown as Record<string, unknown>)['__devToolsMcp']).toBeUndefined();
  });

  it('executes deterministic WebMCP tools and logs invocations cleanly', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    const svc = TestBed.inject(WebMcpService);

    const keyRes = await svc.invokeTool('devtools_json_convert_keys', {
      json: '{"user_name":"ada"}',
      caseMode: 'camel',
    });
    expect(keyRes.isError).toBeFalsy();
    const keyOut = JSON.parse(keyRes.content[0].text) as { renamedCount: number; outputJson: string };
    expect(keyOut.renamedCount).toBe(1);
    expect(keyOut.outputJson).toContain('"userName": "ada"');

    const sqlRes = await svc.invokeTool('devtools_sql_query_json', {
      tableName: 'items',
      data: '[{"k":"a","v":10},{"k":"a","v":15}]',
      sql: 'SELECT k, SUM(v) AS total FROM items GROUP BY k;',
    });
    expect(sqlRes.isError).toBeFalsy();
    expect(sqlRes.content[0].text).toContain('"total": 25');

    const yamlRes = await svc.invokeTool('devtools_yaml_json', {
      input: 'env: prod\nport: 443',
      direction: 'yaml-to-json',
    });
    expect(yamlRes.content[0].text).toContain('"port": 443');

    const sliceRes = await svc.invokeTool('devtools_fullstack_slice', {
      input: 'CREATE TABLE Notes (Id INT PRIMARY KEY, Title NVARCHAR(80) NOT NULL);',
      dialect: 'postgres',
    });
    expect(sliceRes.content[0].text).toContain('NotesValidator.cs');

    const badRes = await svc.invokeTool('devtools_unknown_tool', {});
    expect(badRes.isError).toBe(true);

    expect(svc.callLogs().length).toBeGreaterThanOrEqual(4);

    const manifest = JSON.parse(svc.buildMcpManifestJson()) as { protocol: string; tools: unknown[] };
    expect(manifest.protocol).toBe('webmcp/1.0');
    expect(manifest.tools.length).toBe(20);

    const piiRes = await svc.invokeTool('devtools_data_shield_scrub', {
      input: '{"email":"ada@example.com"}',
      strategy: 'redact',
    });
    expect(piiRes.isError).toBeFalsy();
    expect(piiRes.content[0].text).toContain('[REDACTED_EMAIL]');

    const svgRes = await svc.invokeTool('devtools_svg_optimize', {
      svg: '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="10" height="10"/></svg>',
    });
    expect(svgRes.isError).toBeFalsy();
    expect(svgRes.content[0].text).not.toContain('<script>');
  });

  it('renders WebMcpTool, runs tools interactively, and switches Schema and Call Log tabs', async () => {
    await TestBed.configureTestingModule({
      imports: [WebMcpTool],
      providers: [provideRouter([{ path: 'webmcp', component: WebMcpTool }])],
    }).compileComponents();

    const fixture = TestBed.createComponent(WebMcpTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.wm-tool-item').length).toBe(20);

    // Select YAML <-> JSON tool and execute
    const yamlTool = comp.mcp.tools.find(t => t.name === 'devtools_yaml_json')!;
    comp.selectTool(yamlTool);
    await comp.runSelectedTool();
    fixture.detectChanges();
    expect(el.querySelector('.wm-code-pre')?.textContent).toContain('"service": "auth"');

    // Switch to JSON Schema tab
    const tabs = Array.from(el.querySelectorAll('.wm-tabs [role="tab"]')) as HTMLButtonElement[];
    expect(tabs.length).toBe(3);
    tabs[1].click();
    fixture.detectChanges();
    expect(el.querySelector('.wm-code-pre')?.textContent).toContain('"yaml-to-json"');

    // Switch to Call Log tab
    tabs[2].click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.wm-log-card').length).toBeGreaterThan(0);
  });
});
