import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { MockApiStudioTool } from './mock-api';
import {
  BUILTIN_MOCK_API_PRESETS,
  exportMockBackendCode,
  importOpenApiOrCurlToRoutes,
  inferMockRouteContracts,
  normalizePathTemplate,
  parseHarToMockRoutes,
  simulateMockApiRequest,
} from './mock-api.util';

describe('HAR & OpenAPI Replay / Mock API Studio', () => {
  it('parses HAR 1.2 traces, skips static assets, normalizes parameterized paths, and computes waterfall timings', () => {
    const harObj = JSON.parse(BUILTIN_MOCK_API_PRESETS[0].rawInput) as { log: { entries: any[] } };
    harObj.log.entries.push({
      startedDateTime: '2026-12-13T10:00:00.500Z',
      time: 18,
      _resourceType: 'stylesheet',
      request: { method: 'GET', url: 'https://api.acme.dev/assets/app.css', headers: [] },
      response: { status: 200, headers: [], content: { mimeType: 'text/css', text: 'body{}' } },
    });

    const parsed = parseHarToMockRoutes(JSON.stringify(harObj), { apiOnly: true });
    expect(parsed.filteredOutCount).toBe(1);
    expect(parsed.entryCount).toBe(4);
    expect(parsed.routes.some(r => r.pathTemplate === '/api/orders/{id}')).toBe(true);
    expect(parsed.routes.some(r => r.traceMeta?.isSlow)).toBe(true);
    expect(normalizePathTemplate('/users/550e8400-e29b-41d4-a716-446655440000/profile')).toBe('/users/{id}/profile');
  });

  it('imports OpenAPI 3 specs & cURL commands and simulates parameterized routes + chaos faults', () => {
    const oaRoutes = importOpenApiOrCurlToRoutes(BUILTIN_MOCK_API_PRESETS[1].rawInput);
    expect(oaRoutes.length).toBe(3);

    const hit = simulateMockApiRequest(oaRoutes, { method: 'GET', url: '/api/users/usr_99' }, 0.9);
    expect(hit.matched).toBe(true);
    expect(hit.status).toBe(200);
    expect(hit.params['id']).toBe('usr_99');
    expect(JSON.parse(hit.body).id).toBe('usr_99');

    const curlRoutes = importOpenApiOrCurlToRoutes('curl -X POST https://api.acme.dev/api/audit -d \'{"ok":true}\'');
    expect(curlRoutes[0].method).toBe('POST');
    expect(curlRoutes[0].pathTemplate).toBe('/api/audit');

    // Verify chaos fault injection when failRatePct = 50 and rng = 0.25
    oaRoutes[0].failRatePct = 50;
    const chaos = simulateMockApiRequest(oaRoutes, { method: 'GET', url: '/api/users' }, 0.25);
    expect(chaos.status).toBe(503);
    expect(chaos.simulatedError).toBe(true);
  });

  it('infers TypeScript, C# DTO, and JSON Schema contracts and exports MSW/Angular/.NET/Express/OpenAPI code', () => {
    const routes = parseHarToMockRoutes(BUILTIN_MOCK_API_PRESETS[0].rawInput).routes;
    const contracts = inferMockRouteContracts(routes[0]);
    expect(contracts.validJson).toBe(true);
    expect(contracts.typeScript).toContain('export interface TaxRules');
    expect(contracts.csharp).toContain('public class TaxRules');
    expect(contracts.jsonSchema).toContain('"vatRate"');

    expect(exportMockBackendCode(routes, 'msw')).toContain('HttpResponse.json');
    expect(exportMockBackendCode(routes, 'angular-interceptor')).toContain('HttpInterceptorFn');
    expect(exportMockBackendCode(routes, 'dotnet-minimal')).toContain('Results.Content');
    expect(exportMockBackendCode(routes, 'express')).toContain("import express from 'express'");
    expect(exportMockBackendCode(routes, 'openapi')).toContain('"openapi": "3.0.3"');
  });

  it('renders MockApiStudioTool, filters routes, switches tabs, runs simulations, and opens route context menus', async () => {
    await TestBed.configureTestingModule({
      imports: [MockApiStudioTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(MockApiStudioTool);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('.ma-route-row').length).toBe(4);

    comp.centerTab.set('contracts');
    fixture.detectChanges();
    expect(comp.activeContractCode()).toContain('interface');

    comp.centerTab.set('export');
    comp.exportTarget.set('angular-interceptor');
    fixture.detectChanges();
    expect(comp.exportedCode()).toContain('mockApiInterceptor');

    comp.simMethod.set('GET');
    comp.simUrl.set('/api/orders/777');
    await comp.runSimulation(false);
    fixture.detectChanges();
    expect(comp.simResult()?.status).toBe(200);
    expect(comp.simResult()?.body).toContain('777');

    // Right-click context menu on a route row
    const firstRow = el.querySelector('.ma-route-row') as HTMLElement;
    firstRow.dispatchEvent(new MouseEvent('contextmenu', { clientX: 160, clientY: 220, bubbles: true, cancelable: true }));
    expect(document.body.textContent).toContain('Simulate This Route Now');
  });
});
