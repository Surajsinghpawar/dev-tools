import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { generateAngularOpenApiClient } from './openapi-client.util';

const SAMPLE_OPENAPI_JSON = JSON.stringify({
  openapi: '3.0.3',
  info: { title: 'Orders API', version: '1.0.0' },
  servers: [{ url: 'https://api.example.com/v1' }],
  paths: {
    '/orders': {
      get: {
        operationId: 'listOrders',
        parameters: [
          { name: 'status', in: 'query', required: false, schema: { type: 'string' } },
          { name: 'page', in: 'query', required: false, schema: { type: 'integer' } },
        ],
        responses: {
          '200': { content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/OrderDto' } } } } },
        },
      },
      post: {
        operationId: 'createOrder',
        requestBody: {
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateOrderRequest' } } },
        },
        responses: {
          '201': { content: { 'application/json': { schema: { $ref: '#/components/schemas/OrderDto' } } } },
        },
      },
    },
    '/orders/{orderId}': {
      get: {
        operationId: 'getOrder',
        parameters: [{ name: 'orderId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/OrderDto' } } } },
        },
      },
    },
  },
  components: {
    schemas: {
      CreateOrderRequest: {
        type: 'object',
        required: ['customerId', 'amount'],
        properties: {
          customerId: { type: 'string' },
          amount: { type: 'number' },
          notes: { type: 'string', nullable: true },
        },
      },
      OrderDto: {
        type: 'object',
        required: ['id', 'status', 'amount'],
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['pending', 'paid', 'shipped'] },
          amount: { type: 'number' },
        },
      },
    },
  },
}, null, 2);

const SAMPLE_OPENAPI_YAML = `openapi: 3.0.3
info:
  title: Products API
servers:
  - url: /api
paths:
  /products/{id}:
    get:
      operationId: getProduct
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
      responses:
        '200':
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Product'
components:
  schemas:
    Product:
      type: object
      required: [id, name, price]
      properties:
        id:
          type: integer
        name:
          type: string
        price:
          type: number`;

@Component({
  selector: 'app-openapi-client',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  templateUrl: './openapi-client.html',
  styleUrl: './openapi-client.scss',
})
export class OpenApiClientTool {
  readonly viewMode = signal<'full' | 'service' | 'models'>('full');
  readonly serviceName = signal('OrdersApiService');
  readonly input = signal('');
  readonly fullOutput = signal('');
  readonly serviceOutput = signal('');
  readonly modelsOutput = signal('');
  readonly stats = signal({ endpoints: 0, models: 0 });
  readonly error = signal('');
  readonly copied = signal(false);

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.run();
  }

  onServiceName(e: Event): void {
    this.serviceName.set((e.target as HTMLInputElement).value);
    this.run();
  }

  activeOutput(): string {
    const m = this.viewMode();
    if (m === 'service') return this.serviceOutput();
    if (m === 'models') return this.modelsOutput();
    return this.fullOutput();
  }

  loadExample(kind: 'json' | 'yaml'): void {
    this.input.set(kind === 'json' ? SAMPLE_OPENAPI_JSON : SAMPLE_OPENAPI_YAML);
    this.run();
  }

  clear(): void {
    this.input.set('');
    this.fullOutput.set('');
    this.serviceOutput.set('');
    this.modelsOutput.set('');
    this.stats.set({ endpoints: 0, models: 0 });
    this.error.set('');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.activeOutput())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    const out = this.activeOutput();
    if (out) downloadTextFile('api.service.ts', out);
  }

  private run(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.fullOutput.set('');
      this.serviceOutput.set('');
      this.modelsOutput.set('');
      this.stats.set({ endpoints: 0, models: 0 });
      this.error.set('');
      return;
    }
    try {
      const res = generateAngularOpenApiClient(raw, this.serviceName());
      this.fullOutput.set(res.full);
      this.serviceOutput.set(res.service);
      this.modelsOutput.set(res.models);
      this.stats.set({ endpoints: res.endpointCount, models: res.modelCount });
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Invalid OpenAPI JSON / YAML');
      this.fullOutput.set('');
    }
  }
}
