import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard, pasteFromClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { ToolActionsService } from '../shared/tool-actions.service';
import {
  buildCompressedShareUrl,
  readShareStateAsync,
  readToolDraft,
  saveToolDraft,
  ToolHandoffService,
} from '../shared/tool-handoff';
import { buildDagWireGeometry, computeDagAutoLayout, computeDagStageBounds } from '../shared/dag-canvas.util';
import { SendToMenuComponent } from '../shared/send-to';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  arePortsCompatible,
  BUILTIN_GRAPH_PRESETS,
  executePipelineGraphAsync,
  executePipelineGraphSync,
  getNodeDef,
  GraphExecutionResult,
  PIPELINE_NODE_CATEGORIES,
  PIPELINE_NODE_DEFS,
  PipelineEdge,
  PipelineGraph,
  PipelineNodeDef,
  PipelineNodeInstance,
  wouldCreateCycle,
} from './node-pipeline.util';

const NODE_WIDTH = 228;
const NODE_HEADER_OFFSET_Y = 44;

interface RenderedEdge {
  id: string;
  path: string;
  midX: number;
  midY: number;
  fromNodeId: string;
  toNodeId: string;
  active: boolean;
  error: boolean;
}

@Component({
  selector: 'app-node-pipeline',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, SendToMenuComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './node-pipeline.html',
  styleUrl: './node-pipeline.scss',
})
export class NodePipelineTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('canvasRef') canvasRef?: ElementRef<HTMLElement>;

  readonly categories = PIPELINE_NODE_CATEGORIES;
  readonly nodeDefs = PIPELINE_NODE_DEFS;
  readonly presets = BUILTIN_GRAPH_PRESETS;

  readonly selectedCategory = signal<string>('json');
  readonly graph = signal<PipelineGraph>(this.cloneGraph(BUILTIN_GRAPH_PRESETS[0].graph));
  readonly selectedNodeId = signal<string>('n4');
  readonly wiringFromNodeId = signal<string | null>(null);
  readonly pointerPos = signal<{ x: number; y: number } | null>(null);
  readonly execResult = signal<GraphExecutionResult>(executePipelineGraphSync(BUILTIN_GRAPH_PRESETS[0].graph));
  readonly shareNote = signal('');
  readonly inspectorTab = signal<'selected' | 'leaves'>('selected');

  private execSeq = 0;
  private dragState: { nodeId: string; startX: number; startY: number; origX: number; origY: number } | null = null;
  private nextIdSeq = 100;

  readonly paletteNodes = computed(() => {
    const cat = this.selectedCategory();
    return this.nodeDefs.filter(d => d.category === cat);
  });

  readonly selectedNode = computed(() => {
    const id = this.selectedNodeId();
    return this.graph().nodes.find(n => n.id === id) ?? this.graph().nodes[0] ?? null;
  });

  readonly selectedNodeDef = computed(() => {
    const n = this.selectedNode();
    return n ? (getNodeDef(n.defId) ?? null) : null;
  });

  readonly selectedNodeResult = computed(() => {
    const n = this.selectedNode();
    return n ? (this.execResult().results[n.id] ?? null) : null;
  });

  readonly leafOutputs = computed(() => {
    const g = this.graph();
    const res = this.execResult();
    const parents = new Set(g.edges.map(e => e.fromNodeId));
    return g.nodes
      .filter(n => !parents.has(n.id) && n.defId !== 'source-input')
      .map(n => ({
        node: n,
        def: getNodeDef(n.defId),
        result: res.results[n.id],
      }));
  });

  readonly canvasBounds = computed(() => {
    return computeDagStageBounds(this.graph().nodes, NODE_WIDTH, { minWidth: 1120, minHeight: 420 });
  });

  readonly renderedEdges = computed<RenderedEdge[]>(() => {
    const g = this.graph();
    const res = this.execResult().results;
    const byId = new Map(g.nodes.map(n => [n.id, n]));
    const out: RenderedEdge[] = [];

    for (const e of g.edges) {
      const from = byId.get(e.fromNodeId);
      const to = byId.get(e.toNodeId);
      if (!from || !to) continue;
      const x1 = from.x + NODE_WIDTH;
      const y1 = from.y + NODE_HEADER_OFFSET_Y;
      const x2 = to.x;
      const y2 = to.y + NODE_HEADER_OFFSET_Y;
      const geom = buildDagWireGeometry(x1, y1, x2, y2);
      const fromStatus = res[from.id]?.status;
      const toStatus = res[to.id]?.status;
      out.push({
        id: e.id,
        path: geom.path,
        midX: geom.midX,
        midY: geom.midY,
        fromNodeId: e.fromNodeId,
        toNodeId: e.toNodeId,
        active: fromStatus === 'ok' && toStatus === 'ok',
        error: toStatus === 'error',
      });
    }
    return out;
  });

  readonly previewWirePath = computed(() => {
    const fromId = this.wiringFromNodeId();
    const ptr = this.pointerPos();
    if (!fromId || !ptr) return '';
    const from = this.graph().nodes.find(n => n.id === fromId);
    if (!from) return '';
    return buildDagWireGeometry(from.x + NODE_WIDTH, from.y + NODE_HEADER_OFFSET_Y, ptr.x, ptr.y).path;
  });

  ngOnInit(): void {
    this.toolActions.register(this.destroyRef, () => [
      {
        id: 'np-auto-layout',
        label: 'Auto-Layout Pipeline Graph',
        icon: 'auto_awesome_mosaic',
        category: 'Visual Node Pipeline',
        run: () => this.autoLayout(),
      },
      {
        id: 'np-preset-fanout',
        label: 'Load Preset: API JSON → TS + C# + SQL',
        icon: 'hub',
        category: 'Visual Node Pipeline',
        run: () => this.loadPreset('api-fanout'),
      },
      {
        id: 'np-leaves-tab',
        label: 'Inspect All Branch Outputs',
        icon: 'call_split',
        category: 'Visual Node Pipeline',
        run: () => this.inspectorTab.set('leaves'),
      },
    ]);

    const handed = this.handoff.consume('node-pipeline');
    if (handed !== null) {
      this.applyInputToSource(handed);
    } else {
      void this.restoreFromShareOrDraft();
    }

    if (typeof window !== 'undefined') {
      const onMove = (ev: PointerEvent) => this.handleWindowPointerMove(ev);
      const onUp = () => this.handleWindowPointerUp();
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      });
    }

    void this.runGraph(this.graph());
  }

  getDef(defId: string): PipelineNodeDef | undefined {
    return getNodeDef(defId);
  }

  loadPreset(presetId: string): void {
    const preset = this.presets.find(p => p.id === presetId) ?? this.presets[0];
    const next = this.cloneGraph(preset.graph);
    this.graph.set(next);
    this.selectedNodeId.set(next.nodes[next.nodes.length - 1]?.id ?? next.nodes[0]?.id ?? '');
    this.wiringFromNodeId.set(null);
    this.persistGraph(next);
    void this.runGraph(next);
  }

  addNodeAndAutoConnect(def: PipelineNodeDef): void {
    const cur = this.graph();
    const sel = this.selectedNode();
    const id = `n-${++this.nextIdSeq}`;
    const baseX = sel ? sel.x + 270 : 40 + (cur.nodes.length % 4) * 260;
    const siblingsOut = sel ? cur.edges.filter(e => e.fromNodeId === sel.id).length : 0;
    const baseY = sel ? Math.max(20, sel.y + siblingsOut * 145) : 120;

    const newNode: PipelineNodeInstance = {
      id,
      defId: def.id,
      x: Math.round(baseX / 10) * 10,
      y: Math.round(baseY / 10) * 10,
      config: { ...def.defaultConfig },
    };

    const nextEdges = [...cur.edges];
    if (sel && def.inputType !== null) {
      const selDef = getNodeDef(sel.defId);
      if (selDef && arePortsCompatible(selDef.outputType, def.inputType)) {
        nextEdges.push({ id: `e-${++this.nextIdSeq}`, fromNodeId: sel.id, toNodeId: id });
      }
    }

    const next: PipelineGraph = {
      nodes: [...cur.nodes, newNode],
      edges: nextEdges,
    };
    this.graph.set(next);
    this.selectedNodeId.set(id);
    this.inspectorTab.set('selected');
    this.persistGraph(next);
    void this.runGraph(next);
  }

  removeNode(nodeId: string, event?: Event): void {
    event?.stopPropagation();
    const cur = this.graph();
    if (cur.nodes.length <= 1) return;
    const next: PipelineGraph = {
      nodes: cur.nodes.filter(n => n.id !== nodeId),
      edges: cur.edges.filter(e => e.fromNodeId !== nodeId && e.toNodeId !== nodeId),
    };
    this.graph.set(next);
    if (this.selectedNodeId() === nodeId) {
      this.selectedNodeId.set(next.nodes[0]?.id ?? '');
    }
    if (this.wiringFromNodeId() === nodeId) {
      this.wiringFromNodeId.set(null);
    }
    this.persistGraph(next);
    void this.runGraph(next);
  }

  removeEdge(edgeId: string, event?: Event): void {
    event?.stopPropagation();
    const cur = this.graph();
    const next: PipelineGraph = {
      ...cur,
      edges: cur.edges.filter(e => e.id !== edgeId),
    };
    this.graph.set(next);
    this.persistGraph(next);
    void this.runGraph(next);
  }

  startWiring(nodeId: string, event: Event): void {
    event.stopPropagation();
    if (this.wiringFromNodeId() === nodeId) {
      this.wiringFromNodeId.set(null);
      return;
    }
    this.wiringFromNodeId.set(nodeId);
  }

  completeWiring(targetNodeId: string, event: Event): void {
    event.stopPropagation();
    const fromId = this.wiringFromNodeId();
    this.wiringFromNodeId.set(null);
    if (!fromId || fromId === targetNodeId) return;

    const cur = this.graph();
    const fromNode = cur.nodes.find(n => n.id === fromId);
    const toNode = cur.nodes.find(n => n.id === targetNodeId);
    const fromDef = fromNode ? getNodeDef(fromNode.defId) : undefined;
    const toDef = toNode ? getNodeDef(toNode.defId) : undefined;
    if (!fromDef || !toDef || !arePortsCompatible(fromDef.outputType, toDef.inputType)) return;
    if (wouldCreateCycle(cur, fromId, targetNodeId)) return;

    // Single incoming edge per transform node; replace any existing incoming edge to targetNodeId
    const nextEdges: PipelineEdge[] = [
      ...cur.edges.filter(e => e.toNodeId !== targetNodeId),
      { id: `e-${++this.nextIdSeq}`, fromNodeId: fromId, toNodeId: targetNodeId },
    ];
    const next: PipelineGraph = { ...cur, edges: nextEdges };
    this.graph.set(next);
    this.selectedNodeId.set(targetNodeId);
    this.persistGraph(next);
    void this.runGraph(next);
  }

  canAcceptWireFromSelected(targetNode: PipelineNodeInstance): boolean {
    const fromId = this.wiringFromNodeId();
    if (!fromId || fromId === targetNode.id) return false;
    const cur = this.graph();
    const fromNode = cur.nodes.find(n => n.id === fromId);
    const fromDef = fromNode ? getNodeDef(fromNode.defId) : undefined;
    const toDef = getNodeDef(targetNode.defId);
    if (!fromDef || !toDef) return false;
    return arePortsCompatible(fromDef.outputType, toDef.inputType) && !wouldCreateCycle(cur, fromId, targetNode.id);
  }

  onNodePointerDown(node: PipelineNodeInstance, event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button')) return;
    this.selectedNodeId.set(node.id);
    this.dragState = {
      nodeId: node.id,
      startX: event.clientX,
      startY: event.clientY,
      origX: node.x,
      origY: node.y,
    };
  }

  onCanvasClick(): void {
    if (this.wiringFromNodeId()) {
      this.wiringFromNodeId.set(null);
    }
  }

  updateSelectedConfig(key: string, value: string | boolean): void {
    const sel = this.selectedNode();
    if (!sel) return;
    const cur = this.graph();
    const next: PipelineGraph = {
      ...cur,
      nodes: cur.nodes.map(n => (n.id === sel.id ? { ...n, config: { ...n.config, [key]: value } } : n)),
    };
    this.graph.set(next);
    this.persistGraph(next);
    void this.runGraph(next);
  }

  async pasteIntoSource(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text) this.updateSelectedConfig('text', text);
  }

  autoLayout(): void {
    const cur = this.graph();
    const next: PipelineGraph = {
      ...cur,
      nodes: computeDagAutoLayout(cur.nodes, cur.edges),
    };
    this.graph.set(next);
    this.persistGraph(next);
  }

  async copyOutput(text: string): Promise<void> {
    if (!text) return;
    await copyToClipboard(text);
  }

  downloadOutput(nodeId: string, text: string): void {
    const node = this.graph().nodes.find(n => n.id === nodeId);
    const def = node ? getNodeDef(node.defId) : undefined;
    const ext =
      def?.outputType === 'json'
        ? 'json'
        : def?.outputType === 'sql'
          ? 'sql'
          : def?.outputType === 'yaml'
            ? 'yaml'
            : def?.outputType === 'xml'
              ? 'xml'
              : def?.outputType === 'csv'
                ? 'csv'
                : 'txt';
    downloadTextFile(`${node?.defId ?? 'pipeline'}-output.${ext}`, text, 'text/plain;charset=utf-8');
  }

  openNodeInTool(defId: string, payload: string): void {
    const def = getNodeDef(defId);
    if (!def?.handoffTool || !payload) return;
    this.handoff.send(def.handoffTool, payload);
  }

  async shareGraphUrl(): Promise<void> {
    const res = await buildCompressedShareUrl('node-pipeline', { graph: this.graph() });
    await copyToClipboard(res.url);
    this.shareNote.set(res.tooLarge ? 'Copied (URL long)' : 'Share link copied');
    setTimeout(() => this.shareNote.set(''), 2500);
  }

  previewSnippet(text: string): string {
    const oneLine = text.replace(/\s+/g, ' ').trim();
    return oneLine.length > 70 ? `${oneLine.slice(0, 67)}...` : oneLine;
  }

  private handleWindowPointerMove(ev: PointerEvent): void {
    if (this.dragState) {
      const dx = ev.clientX - this.dragState.startX;
      const dy = ev.clientY - this.dragState.startY;
      const nextX = Math.max(10, Math.round((this.dragState.origX + dx) / 10) * 10);
      const nextY = Math.max(10, Math.round((this.dragState.origY + dy) / 10) * 10);
      const targetId = this.dragState.nodeId;
      this.graph.update(cur => ({
        ...cur,
        nodes: cur.nodes.map(n => (n.id === targetId ? { ...n, x: nextX, y: nextY } : n)),
      }));
    } else if (this.wiringFromNodeId() && this.canvasRef?.nativeElement) {
      const rect = this.canvasRef.nativeElement.getBoundingClientRect();
      this.pointerPos.set({
        x: ev.clientX - rect.left + this.canvasRef.nativeElement.scrollLeft,
        y: ev.clientY - rect.top + this.canvasRef.nativeElement.scrollTop,
      });
    }
  }

  private handleWindowPointerUp(): void {
    if (this.dragState) {
      this.dragState = null;
      this.persistGraph(this.graph());
    }
  }

  private async runGraph(g: PipelineGraph): Promise<void> {
    const seq = ++this.execSeq;
    const syncRes = executePipelineGraphSync(g);
    this.execResult.set(syncRes);
    const asyncRes = await executePipelineGraphAsync(g);
    if (seq === this.execSeq) {
      this.execResult.set(asyncRes);
    }
  }

  private applyInputToSource(payload: string): void {
    const cur = this.cloneGraph(this.graph());
    const src = cur.nodes.find(n => n.defId === 'source-input');
    if (src) {
      src.config['text'] = payload;
      this.graph.set(cur);
      this.selectedNodeId.set(src.id);
    }
    void this.runGraph(cur);
  }

  private async restoreFromShareOrDraft(): Promise<void> {
    const shared = await readShareStateAsync<{ graph?: PipelineGraph }>();
    if (shared?.graph?.nodes?.length) {
      this.graph.set(shared.graph);
      this.selectedNodeId.set(shared.graph.nodes[0].id);
      void this.runGraph(shared.graph);
      return;
    }
    const draft = readToolDraft('node-pipeline');
    if (draft) {
      try {
        const parsed = JSON.parse(draft) as PipelineGraph;
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0 && Array.isArray(parsed.edges)) {
          this.graph.set(parsed);
          this.selectedNodeId.set(parsed.nodes[0].id);
          void this.runGraph(parsed);
        }
      } catch {
        // Ignore invalid draft
      }
    }
  }

  private persistGraph(g: PipelineGraph): void {
    saveToolDraft('node-pipeline', JSON.stringify(g));
  }

  private cloneGraph(g: PipelineGraph): PipelineGraph {
    return {
      nodes: g.nodes.map(n => ({ ...n, config: { ...n.config } })),
      edges: g.edges.map(e => ({ ...e })),
    };
  }
}
