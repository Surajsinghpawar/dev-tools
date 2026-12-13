import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { FullstackSliceTool } from './fullstack-slice';
import { buildZipArchive, computeCrc32, generateFullStackSlice, SLICE_SAMPLES } from './fullstack-slice.util';

describe('Full-Stack Slice Generator & Pure PKZIP Builder', () => {
  it('generates a complete 11-file SQL + .NET + Angular + Tests slice from SQL CREATE TABLE DDL', () => {
    const sample = SLICE_SAMPLES.find(s => s.id === 'orders-ddl')!.payload;
    const slice = generateFullStackSlice(sample, {
      dialect: 'postgres',
      apiStyle: 'minimal',
      namespace: 'Acme.Commerce',
      includeEfContext: true,
    });

    expect(slice.detectedKind).toBe('ddl');
    expect(slice.entityName).toBe('Order');
    expect(slice.files.length).toBe(11);

    const paths = slice.files.map(f => f.path);
    expect(paths.some(p => p.endsWith('/sql/01_orders.sql'))).toBe(true);
    expect(paths.some(p => p.endsWith('/sql/02_orders_crud.sql'))).toBe(true);
    expect(paths.some(p => p.endsWith('/dotnet/Models/Orders.cs'))).toBe(true);
    expect(paths.some(p => p.endsWith('/dotnet/Validators/OrdersValidator.cs'))).toBe(true);
    expect(paths.some(p => p.endsWith('/dotnet/Endpoints/OrdersEndpoints.cs'))).toBe(true);
    expect(paths.some(p => p.endsWith('/angular/models/order.model.ts'))).toBe(true);
    expect(paths.some(p => p.endsWith('/angular/services/order.service.ts'))).toBe(true);
    expect(paths.some(p => p.endsWith('/angular/forms/order-form.ts'))).toBe(true);
    expect(paths.some(p => p.endsWith('/angular/forms/order-form.html'))).toBe(true);
    expect(paths.some(p => p.endsWith('/tests/order.http'))).toBe(true);
    expect(paths.some(p => p.endsWith('/tests/order.fixture.json'))).toBe(true);

    const modelFile = slice.files.find(f => f.name === 'Orders.cs')!;
    expect(modelFile.content).toContain('AppDbContext');
    expect(modelFile.content).toContain('namespace Acme.Commerce.Orders;');

    const validatorFile = slice.files.find(f => f.name === 'OrdersValidator.cs')!;
    expect(validatorFile.content).toContain('AbstractValidator<Orders>');
    expect(validatorFile.content).toContain('EmailAddress()');

    const endpointsFile = slice.files.find(f => f.name === 'OrdersEndpoints.cs')!;
    expect(endpointsFile.content).toContain('MapOrdersEndpoints');

    const ngServiceFile = slice.files.find(f => f.name === 'order.service.ts')!;
    expect(ngServiceFile.content).toContain('HttpClient');
  });

  it('generates a full-stack slice from JSON payload and C# DTO with [ApiController]', () => {
    const jsonSample = SLICE_SAMPLES.find(s => s.id === 'product-json')!.payload;
    const fromJson = generateFullStackSlice(jsonSample, {
      entityName: 'Product',
      dialect: 'tsql',
      apiStyle: 'controller',
    });
    expect(fromJson.detectedKind).toBe('json');
    expect(fromJson.entityName).toBe('Product');
    expect(fromJson.files.some(f => f.name === 'ProductsController.cs')).toBe(true);
    expect(fromJson.files.find(f => f.name === '01_product.sql')?.content).toContain('CREATE TABLE');

    const dtoSample = SLICE_SAMPLES.find(s => s.id === 'customer-dto')!.payload;
    const fromDto = generateFullStackSlice(dtoSample, { dialect: 'mysql' });
    expect(fromDto.detectedKind).toBe('csharp');
    expect(fromDto.entityName).toBe('Customer');
    expect(fromDto.files.find(f => f.name === '02_customer_crud.sql')?.content).toContain('DELIMITER //');
  });

  it('builds a valid PKZIP binary archive with accurate IEEE CRC-32 and EOCD headers', () => {
    const files = [
      { path: 'demo/hello.txt', content: 'Hello ZIP!' },
      { path: 'demo/data.json', content: '{"ok":true}' },
    ];
    const zip = buildZipArchive(files);
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

    // Local file header signature PK\x03\x04
    expect(view.getUint32(0, true)).toBe(0x04034b50);

    // Standard CRC-32 check for "123456789" === 0xCBF43926
    const stdVec = computeCrc32(new TextEncoder().encode('123456789'));
    expect(stdVec).toBe(0xcbf43926);

    // End of Central Directory (last 22 bytes)
    const eocdOffset = zip.length - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdOffset + 8, true)).toBe(2);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(2);

    const cdOffset = view.getUint32(eocdOffset + 16, true);
    expect(view.getUint32(cdOffset, true)).toBe(0x02014b50);

    const decodedText = new TextDecoder().decode(zip);
    expect(decodedText).toContain('demo/hello.txt');
    expect(decodedText).toContain('Hello ZIP!');
    expect(decodedText).toContain('demo/data.json');
  });

  it('renders FullstackSliceTool, filters files by stack layer, and switches API style', async () => {
    await TestBed.configureTestingModule({
      imports: [FullstackSliceTool],
      providers: [provideRouter([{ path: 'fullstack-slice', component: FullstackSliceTool }])],
    }).compileComponents();

    const fixture = TestBed.createComponent(FullstackSliceTool);
    const comp = fixture.componentInstance;
    comp.loadSample('orders-ddl');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.fs-file-item').length).toBe(11);

    // Filter to Angular layer (4 files)
    const layerTabs = Array.from(el.querySelectorAll('.fs-layer-tabs [role="tab"]')) as HTMLButtonElement[];
    expect(layerTabs.length).toBe(5);
    layerTabs[3].click(); // Angular tab
    fixture.detectChanges();
    expect(el.querySelectorAll('.fs-file-item').length).toBe(4);

    // Switch back to All and toggle API style to Controller
    layerTabs[0].click();
    comp.apiStyle.set('controller');
    fixture.detectChanges();
    expect(el.textContent).toContain('OrdersController.cs');
  });
});
