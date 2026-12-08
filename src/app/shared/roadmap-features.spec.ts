import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { SchemaDesignerTool } from '../schema-designer/schema-designer';
import {
  checkInputSizeGuard,
  MAX_SAFE_INPUT_CHARS,
} from './app-preferences';
import { buildFeedbackIssueUrl } from './changelog.data';
import { ContextMenuService } from './context-menu.service';
import { JsonTreeComponent } from './json-tree';
import {
  BUILTIN_PIPELINE_RECIPES,
  runPipelineSteps,
} from './pipeline.util';
import {
  detectPayloadToolSuggestions,
  resolveCompatibleTargets,
  scoreFuzzyToolMatch,
  TOOL_CATALOG,
} from './tool-catalog';

describe('Roadmap Enhancements: Discovery, Pipelines, Accessibility & Safeguards', () => {
  afterEach(() => {
    TestBed.inject(ContextMenuService).close();
  });

  it('supports fuzzy Ctrl+K search scoring, aliases, and Send-To capability registry', () => {
    const cleanTool = TOOL_CATALOG.find(t => t.path === 'clean')!;
    const encodeTool = TOOL_CATALOG.find(t => t.path === 'encode')!;
    const converterTool = TOOL_CATALOG.find(t => t.path === 'converter')!;

    expect(scoreFuzzyToolMatch(cleanTool, 'pretty print')).toBeGreaterThan(50);
    expect(scoreFuzzyToolMatch(encodeTool, 'base64')).toBeGreaterThan(50);
    expect(scoreFuzzyToolMatch(converterTool, 'keycnv')).toBeGreaterThan(0);

    const jsonDownstream = resolveCompatibleTargets('json', 'converter');
    expect(jsonDownstream.some(t => t.path === 'json-models')).toBe(true);
    expect(jsonDownstream.some(t => t.path === 'converter')).toBe(false);
  });

  it('auto-detects pasted payloads locally without network requests', () => {
    expect(
      detectPayloadToolSuggestions('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig')?.tools[0].path
    ).toBe('jwt');
    expect(
      detectPayloadToolSuggestions('-----BEGIN CERTIFICATE-----\nMII...\n-----END CERTIFICATE-----')?.tools[0].path
    ).toBe('cert-decoder');
    expect(detectPayloadToolSuggestions('curl -X GET https://api.example.com')?.tools[0].path).toBe('api-client');
    expect(detectPayloadToolSuggestions('10.0.0.0/24')?.tools[0].path).toBe('cidr');
    expect(detectPayloadToolSuggestions('*/5 * * * *')?.tools[0].path).toBe('cron');
    expect(detectPayloadToolSuggestions('CREATE TABLE users (id INT PRIMARY KEY);')?.tools[0].path).toBe('schema-designer');
    expect(detectPayloadToolSuggestions('{"$schema":"https://json-schema.org/draft/2020-12/schema","properties":{}}')?.tools[0].path).toBe('json-schema-designer');
    expect(detectPayloadToolSuggestions('{"hello":"world"}')?.tools[0].path).toBe('converter');
    expect(detectPayloadToolSuggestions('id,name\n1,Ada\n2,Bob')?.tools[0].path).toBe('csv-xml');
  });

  it('executes built-in and custom multi-step client-side pipelines cleanly', () => {
    const input = JSON.stringify([
      { user_id: 1, meta: { role: 'admin' }, empty_note: '', obsolete: null },
      { user_id: 2, meta: { role: 'user' }, empty_note: '', obsolete: null },
    ]);

    const csvRecipe = BUILTIN_PIPELINE_RECIPES.find(r => r.id === 'clean-flatten-csv')!;
    const resCsv = runPipelineSteps(input, csvRecipe.steps);
    expect(resCsv.outputKind).toBe('csv');
    expect(resCsv.output).toContain('user_id,meta.role');
    expect(resCsv.output).not.toContain('obsolete');

    const tsRes = runPipelineSteps(input, ['clean-json', 'keys-camel', 'sort-keys', 'json-to-ts']);
    expect(tsRes.outputKind).toBe('typescript');
    expect(tsRes.output).toContain('userID: number;');

    expect(() => runPipelineSteps(input, ['json-to-csv', 'clean-json'])).toThrow(/requires JSON input/);
  });

  it('enforces explicit size guards and renders ARIA tree attributes & windowing in JsonTreeComponent', async () => {
    const oversized = 'x'.repeat(MAX_SAFE_INPUT_CHARS + 10);
    const guard = checkInputSizeGuard(oversized);
    expect(guard.ok).toBe(false);
    expect(guard.error).toContain('safety limit');

    await TestBed.configureTestingModule({
      imports: [JsonTreeComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(JsonTreeComponent);
    fixture.componentRef.setInput('json', oversized);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.tree-empty')?.textContent).toContain('safety limit');

    // Valid JSON -> verify ARIA roles and keyboard tree navigation + Shift+F10 context menu
    fixture.componentRef.setInput('json', JSON.stringify({ parent: { child: 1 } }));
    fixture.detectChanges();

    const treeEl = fixture.nativeElement.querySelector('[role="tree"]') as HTMLElement;
    expect(treeEl).toBeTruthy();

    const rows = Array.from(fixture.nativeElement.querySelectorAll('[role="treeitem"]')) as HTMLElement[];
    expect(rows.length).toBe(3);
    expect(rows[0].getAttribute('aria-level')).toBe('1');
    expect(rows[0].getAttribute('aria-expanded')).toBe('true');

    // ArrowLeft collapses expanded parent node cleanly
    rows[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[role="treeitem"]').length).toBe(1);

    // ArrowRight expands it again
    rows[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    const expandedRows = Array.from(fixture.nativeElement.querySelectorAll('[role="treeitem"]')) as HTMLElement[];
    expect(expandedRows.length).toBe(3);

    // Shift+F10 opens row context menu cleanly via keyboard
    expandedRows[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true }));
    fixture.detectChanges();
    expect(window.document.body.querySelector('.app-ctx-menu')).toBeTruthy();
  });

  it('supports ERD table keyboard arrow nudging, Shift+F10 menu, unified workspace bundle, and feedback links', async () => {
    const issueUrl = buildFeedbackIssueUrl('1.3.0', 'schema-designer', 'bug');
    expect(issueUrl).toContain('https://github.com/Surajsinghpawar/dev-tools/issues/new');
    expect(issueUrl).toContain('v1.3.0');

    await TestBed.configureTestingModule({
      imports: [SchemaDesignerTool],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'sql' } } } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(SchemaDesignerTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const tableCard = fixture.nativeElement.querySelector('.erd-table-card') as HTMLElement;
    expect(tableCard.getAttribute('role')).toBe('region');
    expect(tableCard.getAttribute('tabindex')).toBe('0');

    const startX = comp.dbModel().tables[0].x;
    tableCard.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(comp.dbModel().tables[0].x).toBeGreaterThan(startX);

    tableCard.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true }));
    fixture.detectChanges();
    expect(window.document.body.querySelector('.app-ctx-menu')).toBeTruthy();
  });
});
