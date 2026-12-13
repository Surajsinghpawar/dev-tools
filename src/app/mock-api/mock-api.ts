import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { CodeEditorComponent } from '../shared/code-editor';
import { ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { ToolActionsService } from '../shared/tool-actions.service';
import { HandoffTarget, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  BUILTIN_MOCK_API_PRESETS,
  exportMockBackendCode,
  importOpenApiOrCurlToRoutes,
  inferMockRouteContracts,
  MockApiRoute,
  MockExportTarget,
  MockHttpMethod,
  MockSimulationResult,
  parseHarToMockRoutes,
  simulateMockApiRequest,
} from './mock-api.util';

@Component({
  selector: 'app-mock-api',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, CodeEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mock-api.html',
  styleUrl: './mock-api.scss',
})
export class MockApiStudioTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly destroyRef = inject(DestroyRef);

  readonly presets = BUILTIN_MOCK_API_PRESETS;
  readonly httpMethods: MockHttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
  readonly sendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'json-models', label: 'JSON → TS / C#', icon: 'code_blocks' },
    { path: 'schema', label: 'Schema Validator', icon: 'rule' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly selectedPresetId = signal(BUILTIN_MOCK_API_PRESETS[0].id);
  readonly routes = signal<MockApiRoute[]>([]);
  readonly totalDurationMs = signal(1000);
  readonly totalBytes = signal(0);
  readonly selectedRouteId = signal('');
  readonly routeFilter = signal('');
  readonly apiOnlyImport = signal(true);

  readonly routesCollapsed = signal(false);
  readonly simulatorCollapsed = signal(false);
  readonly centerTab = signal<'waterfall' | 'editor' | 'contracts' | 'export'>('waterfall');
  readonly contractLang = signal<'ts' | 'csharp' | 'schema'>('ts');
  readonly exportTarget = signal<MockExportTarget>('msw');

  readonly importOpen = signal(false);
  readonly importText = signal('');
  readonly importError = signal('');
  readonly copyNote = signal('');

  // Simulator state
  readonly simMethod = signal<MockHttpMethod>('GET');
  readonly simUrl = signal('/api/orders/1042?expand=items');
  readonly simReqBody = signal('{\n  "code": "SAVE20"\n}');
  readonly simBusy = signal(false);
  readonly simResult = signal<MockSimulationResult | null>(null);
  readonly simLog = signal<MockSimulationResult[]>([]);

  private seq = 100;

  readonly filteredRoutes = computed(() => {
    const q = this.routeFilter().trim().toLowerCase();
    const list = this.routes();
    if (!q) return list;
    return list.filter(
      r =>
        r.pathTemplate.toLowerCase().includes(q) ||
        r.method.toLowerCase().includes(q) ||
        String(r.status).includes(q) ||
        r.summary.toLowerCase().includes(q)
    );
  });

  readonly selectedRoute = computed(() => {
    const id = this.selectedRouteId();
    return this.routes().find(r => r.id === id) ?? this.routes()[0] ?? null;
  });

  readonly selectedContracts = computed(() => {
    const r = this.selectedRoute();
    return r ? inferMockRouteContracts(r) : null;
  });

  readonly activeContractCode = computed(() => {
    const c = this.selectedContracts();
    if (!c) return '';
    const lang = this.contractLang();
    if (lang === 'csharp') return c.csharp;
    if (lang === 'schema') return c.jsonSchema;
    return c.typeScript;
  });

  readonly exportedCode = computed(() => exportMockBackendCode(this.routes(), this.exportTarget()));

  readonly slowRouteCount = computed(
    () => this.routes().filter(r => r.traceMeta?.isSlow).length
  );

  ngOnInit(): void {
    this.toolActions.register(this.destroyRef, () => [
      {
        id: 'ma-simulate',
        label: 'Run Simulated Request',
        icon: 'play_arrow',
        category: 'Mock API Studio',
        run: () => void this.runSimulation(),
      },
      {
        id: 'ma-add-route',
        label: 'Add New Mock Route',
        icon: 'add_circle_outline',
        category: 'Mock API Studio',
        run: () => this.addNewRoute(),
      },
      {
        id: 'ma-export-msw',
        label: 'Export MSW / Angular Interceptor',
        icon: 'download',
        category: 'Mock API Studio',
        run: () => this.centerTab.set('export'),
      },
    ]);

    this.destroyRef.onDestroy(() => this.ctxMenu.close());

    const handed = this.handoff.consume('mock-api');
    if (handed !== null) {
      this.tryApplyImportedText(handed);
      return;
    }

    const draft = readToolDraft('mock-api');
    if (draft) {
      try {
        const parsed = JSON.parse(draft) as { routes?: MockApiRoute[] };
        if (Array.isArray(parsed.routes) && parsed.routes.length > 0) {
          this.applyRoutes(parsed.routes);
          return;
        }
      } catch {
        // Fallback to default HAR preset
      }
    }

    this.loadPreset(BUILTIN_MOCK_API_PRESETS[0].id);
  }

  loadPreset(presetId: string): void {
    const preset = this.presets.find(p => p.id === presetId) ?? this.presets[0];
    this.selectedPresetId.set(preset.id);
    this.tryApplyImportedText(preset.rawInput);
  }

  tryApplyImportedText(raw: string): void {
    this.importError.set('');
    const trimmed = raw.trim();
    if (!trimmed) return;
    try {
      let importedRoutes: MockApiRoute[];
      let dur = 800;
      let bytes = 0;

      if (trimmed.startsWith('{') && /"log"\s*:/.test(trimmed) && /"entries"\s*:/.test(trimmed)) {
        const har = parseHarToMockRoutes(trimmed, { apiOnly: this.apiOnlyImport() });
        importedRoutes = har.routes;
        dur = har.totalDurationMs;
        bytes = har.totalBytes;
      } else {
        importedRoutes = importOpenApiOrCurlToRoutes(trimmed);
        bytes = importedRoutes.reduce((acc, r) => acc + r.responseBody.length, 0);
      }

      if (importedRoutes.length === 0) {
        this.importError.set('No API entries remained after filtering static assets.');
        return;
      }

      this.totalDurationMs.set(Math.max(100, dur));
      this.totalBytes.set(bytes);
      this.applyRoutes(importedRoutes);
      this.importOpen.set(false);
    } catch (err) {
      this.importError.set(err instanceof Error ? err.message : 'Could not parse HAR, OpenAPI, or cURL input');
    }
  }

  onHarFilePicked(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      this.importText.set(text);
      this.tryApplyImportedText(text);
    };
    reader.readAsText(file);
    input.value = '';
  }

  addNewRoute(): void {
    const id = `custom_${++this.seq}`;
    const route: MockApiRoute = {
      id,
      method: 'GET',
      pathTemplate: `/api/items/${this.seq}`,
      summary: 'Custom Mock Endpoint',
      status: 200,
      delayMs: 60,
      failRatePct: 0,
      enabled: true,
      reqHeaders: { Accept: 'application/json' },
      resHeaders: { 'Content-Type': 'application/json' },
      requestSample: '',
      responseBody: JSON.stringify({ id: '{{params.id}}', ok: true, timestamp: '{{now}}' }, null, 2),
    };
    this.updateRoutesList([...this.routes(), route]);
    this.selectRoute(route);
    this.centerTab.set('editor');
  }

  duplicateRoute(routeId: string): void {
    const src = this.routes().find(r => r.id === routeId);
    if (!src) return;
    const copy: MockApiRoute = {
      ...JSON.parse(JSON.stringify(src)),
      id: `copy_${++this.seq}`,
      summary: `${src.summary} (Copy)`,
    };
    this.updateRoutesList([...this.routes(), copy]);
    this.selectRoute(copy);
  }

  removeRoute(routeId: string, ev?: Event): void {
    ev?.stopPropagation();
    const next = this.routes().filter(r => r.id !== routeId);
    this.updateRoutesList(next);
    if (this.selectedRouteId() === routeId) {
      this.selectedRouteId.set(next[0]?.id ?? '');
    }
  }

  selectRoute(route: MockApiRoute): void {
    this.selectedRouteId.set(route.id);
    this.simMethod.set(route.method);
    const concretePath = route.pathTemplate.replace(/\{[^}]+\}/g, '1042');
    this.simUrl.set(route.traceMeta?.originalUrl || concretePath);
    if (route.requestSample) {
      this.simReqBody.set(route.requestSample);
    }
  }

  updateSelectedRoute(patch: Partial<MockApiRoute>): void {
    const sel = this.selectedRoute();
    if (!sel) return;
    this.updateRoutesList(
      this.routes().map(r => (r.id === sel.id ? { ...r, ...patch } : r))
    );
  }

  toggleRouteEnabled(routeId: string, ev?: Event): void {
    ev?.stopPropagation();
    this.updateRoutesList(
      this.routes().map(r => (r.id === routeId ? { ...r, enabled: !r.enabled } : r))
    );
  }

  async runSimulation(simulateDelay = false): Promise<void> {
    const result = simulateMockApiRequest(this.routes(), {
      method: this.simMethod(),
      url: this.simUrl(),
      body: this.simReqBody(),
    });

    if (simulateDelay && result.latencyMs > 0) {
      this.simBusy.set(true);
      await new Promise(r => setTimeout(r, Math.min(800, result.latencyMs)));
      this.simBusy.set(false);
    }

    this.simResult.set(result);
    this.simLog.update(prev => [result, ...prev].slice(0, 25));
  }

  openRouteContextMenu(ev: MouseEvent, route: MockApiRoute): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.selectRoute(route);
    this.ctxMenu.open(ev, {
      title: `${route.method} ${route.pathTemplate}`,
      items: [
        {
          label: 'Simulate This Route Now',
          icon: 'play_arrow',
          action: () => {
            this.simulatorCollapsed.set(false);
            void this.runSimulation(false);
          },
        },
        {
          label: 'Edit Mock Response & Delay',
          icon: 'tune',
          action: () => this.centerTab.set('editor'),
        },
        {
          label: 'View Inferred TS / C# Contract',
          icon: 'code',
          action: () => this.centerTab.set('contracts'),
        },
        { kind: 'separator' },
        {
          label: route.enabled ? 'Disable Route' : 'Enable Route',
          icon: route.enabled ? 'pause_circle' : 'check_circle',
          action: () => this.toggleRouteEnabled(route.id),
        },
        {
          label: 'Duplicate Route',
          icon: 'content_copy',
          action: () => this.duplicateRoute(route.id),
        },
        {
          label: 'Copy Response JSON',
          icon: 'content_copy',
          action: () => void this.copyText(route.responseBody, 'Response JSON copied'),
        },
        { kind: 'separator' },
        {
          label: 'Delete Route',
          icon: 'delete_outline',
          danger: true,
          action: () => this.removeRoute(route.id),
        },
      ],
    });
  }

  waterfallLeftPct(route: MockApiRoute): number {
    const total = Math.max(1, this.totalDurationMs());
    const off = route.traceMeta?.offsetMs ?? 0;
    return Math.min(92, Math.max(0, (off / total) * 100));
  }

  waterfallWidthPct(route: MockApiRoute): number {
    const total = Math.max(1, this.totalDurationMs());
    const dur = route.traceMeta?.durationMs ?? route.delayMs;
    return Math.min(100, Math.max(4, (dur / total) * 100));
  }

  headerEntries(headers: Record<string, string>): Array<[string, string]> {
    return Object.entries(headers);
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  sendPayloadTo(targetPath: string): void {
    const sel = this.selectedRoute();
    const body = this.simResult()?.body || sel?.responseBody || '';
    if (!body) return;
    this.handoff.send(targetPath, body);
  }

  async copyText(text: string, label: string): Promise<void> {
    if (!text) return;
    await copyToClipboard(text);
    this.copyNote.set(label);
    setTimeout(() => this.copyNote.set(''), 2200);
  }

  downloadExportCode(): void {
    const t = this.exportTarget();
    const ext = t === 'dotnet-minimal' ? 'cs' : t === 'openapi' ? 'json' : 'ts';
    downloadTextFile(`mock-api-${t}.${ext}`, this.exportedCode(), 'text/plain;charset=utf-8');
  }

  private applyRoutes(list: MockApiRoute[]): void {
    this.updateRoutesList(list);
    if (list[0]) {
      this.selectRoute(list[0]);
      void this.runSimulation(false);
    }
  }

  private updateRoutesList(list: MockApiRoute[]): void {
    this.routes.set(list);
    saveToolDraft('mock-api', JSON.stringify({ routes: list }));
  }
}
