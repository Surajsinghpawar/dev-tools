import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { NodePipelineTool } from './node-pipeline';
import {
  arePortsCompatible,
  BUILTIN_GRAPH_PRESETS,
  executePipelineGraphAsync,
  executePipelineGraphSync,
  getNodeDef,
  PipelineGraph,
  wouldCreateCycle,
} from './node-pipeline.util';

describe('Visual Node Pipeline Engine & Canvas UI', () => {
  it('executes the branching API Fan-Out preset into TypeScript, C#, and PostgreSQL DDL simultaneously', () => {
    const preset = BUILTIN_GRAPH_PRESETS.find(p => p.id === 'api-fanout')!;
    const res = executePipelineGraphSync(preset.graph);

    expect(res.cycleError).toBeUndefined();
    expect(res.results['n5']?.status).toBe('ok');
    expect(res.results['n5']?.output).toContain('export interface UserDto');
    expect(res.results['n5']?.output).toContain('userID: number;');
    expect(res.results['n5']?.output).not.toContain('legacyNote');

    expect(res.results['n6']?.status).toBe('ok');
    expect(res.results['n6']?.output).toContain('public record UserDto');
    expect(res.results['n6']?.output).toContain('[JsonPropertyName("fullName")]');

    expect(res.results['n7']?.status).toBe('ok');
    expect(res.results['n7']?.output).toContain('CREATE TABLE "users"');
    expect(res.results['n7']?.output).toContain('INSERT INTO "users"');
  });

  it('executes Log → Unescape → Regex → JWT → YAML + async SHA-256 hash cleanly', async () => {
    const preset = BUILTIN_GRAPH_PRESETS.find(p => p.id === 'log-jwt-yaml')!;
    const res = await executePipelineGraphAsync(preset.graph);

    expect(res.results['n4']?.status).toBe('ok');
    expect(res.results['n4']?.output).toContain('"usr_42_admin"');
    expect(res.results['n5']?.status).toBe('ok');
    expect(res.results['n5']?.output).toContain('role: admin');
    expect(res.results['n6']?.status).toBe('ok');
    expect(res.results['n6']?.output).toMatch(/^[0-9a-f]{64}$/);
  });

  it('executes CSV → JSON → Clean → PostgreSQL DDL + SQL Formatter preset cleanly', () => {
    const preset = BUILTIN_GRAPH_PRESETS.find(p => p.id === 'csv-sql-pipeline')!;
    const res = executePipelineGraphSync(preset.graph);

    expect(res.results['n2']?.status).toBe('ok');
    expect(res.results['n2']?.output).toContain('"id": 1');
    expect(res.results['n5']?.status).toBe('ok');
    expect(res.results['n5']?.output).toContain('CREATE TABLE');
  });

  it('enforces port compatibility and prevents cyclic wiring', () => {
    expect(arePortsCompatible('json', 'sql')).toBe(false);
    expect(arePortsCompatible('json', 'text')).toBe(true);
    expect(arePortsCompatible('any', 'yaml')).toBe(true);
    expect(arePortsCompatible('text', null)).toBe(false);

    const cyclic: PipelineGraph = {
      nodes: [
        { id: 'a', defId: 'json-clean', x: 0, y: 0, config: {} },
        { id: 'b', defId: 'json-sort', x: 200, y: 0, config: {} },
      ],
      edges: [
        { id: 'e1', fromNodeId: 'a', toNodeId: 'b' },
      ],
    };

    expect(wouldCreateCycle(cyclic, 'b', 'a')).toBe(true);
    expect(wouldCreateCycle(cyclic, 'a', 'a')).toBe(true);

    const withCycle: PipelineGraph = {
      ...cyclic,
      edges: [...cyclic.edges, { id: 'e2', fromNodeId: 'b', toNodeId: 'a' }],
    };
    const res = executePipelineGraphSync(withCycle);
    expect(res.cycleError).toContain('Cycle detected');
  });

  it('supports JSONPath, Flatten, Base64 round-trip, URL parse, and SQL IN nodes', () => {
    const graph: PipelineGraph = {
      nodes: [
        { id: 's', defId: 'source-input', x: 0, y: 0, config: { text: 'https://example.com/search?ids=10&tag=ops&tag=dev' } },
        { id: 'u', defId: 'url-parse', x: 100, y: 0, config: { sortKeys: true } },
        { id: 'jp', defId: 'jsonpath', x: 200, y: 0, config: { expression: '$.tag[*]' } },
        { id: 'in', defId: 'text-to-sql-in', x: 300, y: 0, config: { valueMode: 'string', deduplicate: true, multiline: false } },
        { id: 'b64e', defId: 'base64-encode', x: 400, y: 0, config: { urlSafe: true } },
        { id: 'b64d', defId: 'base64-decode', x: 500, y: 0, config: {} },
      ],
      edges: [
        { id: 'e1', fromNodeId: 's', toNodeId: 'u' },
        { id: 'e2', fromNodeId: 'u', toNodeId: 'jp' },
        { id: 'e3', fromNodeId: 'jp', toNodeId: 'in' },
        { id: 'e4', fromNodeId: 'in', toNodeId: 'b64e' },
        { id: 'e5', fromNodeId: 'b64e', toNodeId: 'b64d' },
      ],
    };

    const res = executePipelineGraphSync(graph);
    expect(res.results['in']?.output).toBe("IN ('ops', 'dev')");
    expect(res.results['b64d']?.output).toBe("IN ('ops', 'dev')");
  });

  it('renders NodePipelineTool, adds nodes, switches inspector tabs, and updates source live', async () => {
    await TestBed.configureTestingModule({
      imports: [NodePipelineTool],
      providers: [provideRouter([{ path: 'node-pipeline', component: NodePipelineTool }])],
    }).compileComponents();

    const fixture = TestBed.createComponent(NodePipelineTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.np-node').length).toBe(7);
    expect(el.querySelectorAll('svg .np-wire').length).toBe(6);

    // Add a JSON Sort node downstream of n4
    comp.selectedNodeId.set('n4');
    comp.addNodeAndAutoConnect(getNodeDef('json-sort')!);
    fixture.detectChanges();
    expect(comp.graph().nodes.length).toBe(8);
    expect(comp.graph().edges.length).toBe(7);

    // Switch to All Outputs tab and verify leaf outputs render
    const tabs = Array.from(el.querySelectorAll('.np-inspector-head [role="tab"]')) as HTMLButtonElement[];
    expect(tabs.length).toBe(2);
    tabs[1].click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.np-leaf-card').length).toBe(4);

    // Auto-layout executes cleanly
    comp.autoLayout();
    fixture.detectChanges();
    expect(comp.graph().nodes.every(n => n.x >= 24 && n.y >= 24)).toBe(true);
  });

  it('rejects nested-quantifier ReDoS patterns in regex nodes and jsonpath filters', () => {
    const graph: PipelineGraph = {
      nodes: [
        { id: 's', defId: 'source-input', x: 0, y: 0, config: { text: 'aaaaaaaaaa!' } },
        { id: 're', defId: 'regex-extract', x: 100, y: 0, config: { pattern: '(a+)+$' } },
      ],
      edges: [{ id: 'e1', fromNodeId: 's', toNodeId: 're' }],
    };
    const res = executePipelineGraphSync(graph);
    expect(res.results['re']?.error).toContain('catastrophic backtracking');

    const jpGraph: PipelineGraph = {
      nodes: [
        { id: 's', defId: 'source-input', x: 0, y: 0, config: { text: '{"items":[{"name":"abc"}]}' } },
        { id: 'jp', defId: 'jsonpath', x: 100, y: 0, config: { expression: '$.items[?(@.name =~ /(a+)+$/)]' } },
      ],
      edges: [{ id: 'e1', fromNodeId: 's', toNodeId: 'jp' }],
    };
    const jpRes = executePipelineGraphSync(jpGraph);
    expect(jpRes.results['jp']?.error).toContain('Unsafe or invalid regex');
  });
});
