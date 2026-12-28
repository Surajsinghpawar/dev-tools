import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { StackPreferencesService } from '../shared/stack-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { OutputCopyVariant } from '../shared/output-actions';
import { ToolShellComponent } from '../shared/tool-shell';
import { EditorPanelComponent } from '../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../syntax-highlight/syntax-highlight.pipe';
import { ApiInputMode, ApiTarget, detectApiInputKind, generateApiCode } from './api-client.util';

const SAMPLE_CURL = `curl -X POST "https://api.example.com/v1/orders?dryRun=false" \\
  -H "Authorization: Bearer eyJhbGci..." \\
  -H "Content-Type: application/json" \\
  -d '{"customerId":"cust_42","currency":"USD","items":[{"sku":"PRO-1","qty":2}]}'`;

const SAMPLE_OPENAPI_YAML = `openapi: 3.0.3
info:
  title: Orders API
  version: 1.0.0
servers:
  - url: https://api.example.com/v1
paths:
  /orders/{orderId}:
    get:
      operationId: getOrderById
      parameters:
        - name: orderId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/OrderDto'
  /orders:
    post:
      operationId: createOrder
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateOrderRequest'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/OrderDto'
components:
  schemas:
    CreateOrderRequest:
      type: object
      required: [customerId, amount]
      properties:
        customerId:
          type: string
          format: uuid
        amount:
          type: number
    OrderDto:
      type: object
      required: [id, status]
      properties:
        id:
          type: string
        status:
          type: string`;

const SAMPLE_OPENAPI_JSON = JSON.stringify({
  openapi: '3.0.3',
  info: { title: 'Orders API', version: '1.0.0' },
  servers: [{ url: 'https://api.example.com/v1' }],
  paths: {
    '/orders': {
      get: {
        operationId: 'listOrders',
        parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }],
        responses: { '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/OrderDto' } } } } },
      },
    },
  },
  components: {
    schemas: {
      OrderDto: {
        type: 'object',
        properties: { id: { type: 'string' }, total: { type: 'number' } },
      },
    },
  },
}, null, 2);

@Component({
  selector: 'app-api-client',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  templateUrl: './api-client.html',
  styleUrl: './api-client.scss',
})
export class ApiClientTool implements OnInit {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);
  readonly stackPrefs = inject(StackPreferencesService);
  readonly showAllTargets = signal(false);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'query-string', label: 'Query / URL → JSON', icon: 'manage_search' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  readonly inputMode = signal<ApiInputMode>('curl');
  readonly target = signal<ApiTarget>('angular');
  readonly angularView = signal<'full' | 'service' | 'models'>('full');
  readonly serviceName = signal('OrdersApiService');
  readonly javaPackage = signal('com.example.api');
  readonly controllerBasePath = signal('/api');

  readonly input = signal('');
  readonly codeOutput = signal('');
  readonly serviceOnly = signal('');
  readonly modelsOnly = signal('');
  readonly stats = signal<{ endpoints: number; models: number } | null>(null);
  readonly error = signal('');
  readonly copied = signal(false);

  readonly targets: Array<{ value: ApiTarget; label: string }> = [
    { value: 'angular', label: 'Angular HttpClient' },
    { value: 'fetch', label: 'Fetch API' },
    { value: 'csharp', label: 'C# HttpClient' },
    { value: 'dothttp', label: '.http File' },
    { value: 'spring-restclient', label: 'Spring RestClient' },
    { value: 'spring-exchange', label: '@HttpExchange' },
    { value: 'spring-webclient', label: 'WebClient' },
    { value: 'spring-controller', label: '@RestController' },
  ];

  private isApiTargetAllowed(t: ApiTarget): boolean {
    if (t === 'angular') return this.stackPrefs.isFrameworkAllowed('angular');
    if (t === 'fetch') return this.stackPrefs.isFrameworkAllowed('fetch');
    if (t === 'csharp') return this.stackPrefs.isLanguageAllowed('csharp');
    if (t === 'dothttp') return this.stackPrefs.isFrameworkAllowed('http-file');
    return this.stackPrefs.isFrameworkAllowed('spring') || this.stackPrefs.isLanguageAllowed('java');
  }

  readonly visibleTargets = computed(() => {
    if (this.showAllTargets()) return this.targets;
    const allowed = this.targets.filter(t => this.isApiTargetAllowed(t.value) || t.value === this.target());
    return allowed.length > 0 ? allowed : this.targets;
  });

  readonly canExpandTargets = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.targets.some(t => !this.isApiTargetAllowed(t.value))
  );

  readonly displayedOutput = computed(() => {
    if (this.inputMode() === 'openapi' && this.target() === 'angular') {
      const m = this.angularView();
      if (m === 'service') return this.serviceOnly() || this.codeOutput();
      if (m === 'models') return this.modelsOnly() || this.codeOutput();
    }
    return this.codeOutput();
  });

  readonly outputSyntax = computed<SyntaxLanguage>(() => {
    const t = this.target();
    if (t === 'csharp') return 'csharp';
    if (t === 'dothttp') return 'connstr';
    if (t.startsWith('spring-')) return 'java';
    return 'typescript';
  });

  readonly outputFilename = computed(() => {
    const extMap: Record<ApiTarget, string> = {
      angular: 'api.service.ts',
      fetch: 'api-client.ts',
      csharp: 'ApiHttpClient.cs',
      dothttp: 'request.http',
      'spring-restclient': 'ApiRestClientService.java',
      'spring-exchange': 'ApiClient.java',
      'spring-webclient': 'ApiWebClientService.java',
      'spring-controller': 'ApiController.java',
    };
    return extMap[this.target()];
  });

  ngOnInit(): void {
    const d = this.route?.snapshot?.data;
    if (d?.['inputMode'] === 'openapi' || d?.['inputMode'] === 'curl') {
      this.inputMode.set(d['inputMode']);
    }
    if (typeof d?.['target'] === 'string') {
      this.target.set(d['target'] as ApiTarget);
    }

    const incoming = this.handoff.consume('api-client');
    const sharedState = readShareState<{
      inputMode?: ApiInputMode;
      target?: ApiTarget;
      angularView?: 'full' | 'service' | 'models';
      serviceName?: string;
      javaPackage?: string;
      controllerBasePath?: string;
      input?: string;
    }>();
    if (sharedState?.inputMode) this.inputMode.set(sharedState.inputMode);
    if (sharedState?.target) this.target.set(sharedState.target);
    if (sharedState?.angularView) this.angularView.set(sharedState.angularView);
    if (typeof sharedState?.serviceName === 'string') this.serviceName.set(sharedState.serviceName);
    if (typeof sharedState?.javaPackage === 'string') this.javaPackage.set(sharedState.javaPackage);
    if (typeof sharedState?.controllerBasePath === 'string') this.controllerBasePath.set(sharedState.controllerBasePath);

    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.input()) {
      const detected = detectApiInputKind(initial);
      if (detected) this.inputMode.set(detected);
      this.input.set(initial);
      this.run();
    } else if (!this.input() && shouldAutoLoadExample('api-client')) {
      this.loadExample(this.inputMode() === 'openapi' ? 'openapi-yaml' : 'curl');
    }
  }

  setInputMode(mode: ApiInputMode): void {
    this.inputMode.set(mode);
    this.run();
  }

  setTarget(target: ApiTarget): void {
    this.target.set(target);
    this.run();
  }

  onInput(e: Event): void {
    const val = (e.target as HTMLTextAreaElement).value;
    this.input.set(val);
    const detected = detectApiInputKind(val);
    if (detected && detected !== this.inputMode()) {
      this.inputMode.set(detected);
    }
    this.run();
  }

  readonly shareStateObj = computed(() => ({
    inputMode: this.inputMode(),
    target: this.target(),
    angularView: this.angularView(),
    serviceName: this.serviceName(),
    javaPackage: this.javaPackage(),
    controllerBasePath: this.controllerBasePath(),
    input: this.input(),
  }));

  readonly apiCopyVariants = computed<OutputCopyVariant[]>(() => {
    if (this.inputMode() !== 'openapi' || this.target() !== 'angular') return [];
    const variants: OutputCopyVariant[] = [];
    if (this.serviceOnly()) {
      variants.push({ id: 'service', label: 'Copy Service Only', icon: 'code', action: () => void copyToClipboard(this.serviceOnly()) });
    }
    if (this.modelsOnly()) {
      variants.push({ id: 'models', label: 'Copy Models Only', icon: 'data_object', action: () => void copyToClipboard(this.modelsOnly()) });
    }
    return variants;
  });

  onPanelPaste(text: string): void {
    this.input.set(text);
    const detected = detectApiInputKind(text);
    if (detected && detected !== this.inputMode()) this.inputMode.set(detected);
    this.run();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.input.set(payload.content);
    const detected = detectApiInputKind(payload.content);
    this.inputMode.set(detected ?? 'openapi');
    this.run();
  }

  loadDefaultExample(): void {
    this.loadExample(this.inputMode() === 'openapi' ? 'openapi-yaml' : 'curl');
  }

  onServiceName(e: Event): void {
    this.serviceName.set((e.target as HTMLInputElement).value);
    this.run();
  }

  onJavaPackage(e: Event): void {
    this.javaPackage.set((e.target as HTMLInputElement).value);
    this.run();
  }

  onControllerBasePath(e: Event): void {
    this.controllerBasePath.set((e.target as HTMLInputElement).value);
    this.run();
  }

  onFileSelected(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!text) return;
      this.input.set(text);
      const detected = detectApiInputKind(text);
      if (detected) this.inputMode.set(detected);
      else this.inputMode.set('openapi');
      this.run();
    };
    reader.readAsText(file);
    input.value = '';
  }

  loadExample(kind: 'curl' | 'openapi-yaml' | 'openapi-json'): void {
    if (kind === 'curl') {
      this.inputMode.set('curl');
      this.input.set(SAMPLE_CURL);
    } else if (kind === 'openapi-json') {
      this.inputMode.set('openapi');
      this.input.set(SAMPLE_OPENAPI_JSON);
    } else {
      this.inputMode.set('openapi');
      this.input.set(SAMPLE_OPENAPI_YAML);
    }
    this.run();
  }

  clear(): void {
    this.input.set('');
    this.codeOutput.set('');
    this.serviceOnly.set('');
    this.modelsOnly.set('');
    this.stats.set(null);
    this.error.set('');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.displayedOutput())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    const out = this.displayedOutput();
    if (!out) return;
    const t = this.target();
    const extMap: Record<ApiTarget, string> = {
      angular: 'api.service.ts',
      fetch: 'api-client.ts',
      csharp: 'ApiHttpClient.cs',
      dothttp: 'request.http',
      'spring-restclient': 'ApiRestClientService.java',
      'spring-exchange': 'ApiClient.java',
      'spring-webclient': 'ApiWebClientService.java',
      'spring-controller': 'ApiController.java',
    };
    downloadTextFile(extMap[t], out);
  }

  private run(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.codeOutput.set('');
      this.serviceOnly.set('');
      this.modelsOnly.set('');
      this.stats.set(null);
      this.error.set('');
      return;
    }
    try {
      const res = generateApiCode(raw, this.inputMode(), this.target(), {
        serviceName: this.serviceName(),
        javaPackage: this.javaPackage(),
        controllerBasePath: this.controllerBasePath(),
      });
      this.codeOutput.set(res.code);
      this.serviceOnly.set(res.serviceOnly ?? '');
      this.modelsOnly.set(res.modelsOnly ?? '');
      this.stats.set(res.stats ?? null);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Unable to parse cURL or OpenAPI input');
      this.codeOutput.set('');
      this.stats.set(null);
    }
  }
}
