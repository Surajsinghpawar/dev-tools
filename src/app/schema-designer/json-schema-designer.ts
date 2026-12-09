import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  model,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { validateAgainstSchema } from '../json-schema/json-schema.util';
import { copyToClipboard } from '../shared/clipboard';
import { CodeEditorComponent } from '../shared/code-editor';
import { ContextMenuItem, ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { CodeEditorMarker, MonacoLoaderService } from '../shared/monaco-loader.service';
import { OutputActionsComponent } from '../shared/output-actions';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { buildCompressedShareUrl, HandoffTarget, ToolHandoffService } from '../shared/tool-handoff';
import { nextDesignerId } from './db-schema.util';
import { DesignerHistory } from './history.util';
import {
  CanvasWheelController,
  createCanvasViewportState,
  cycleCanvasWheelMode,
  wheelModeLabel,
  wheelModeTooltip,
  zoomCanvasAtPoint,
} from './canvas-viewport.util';
import {
  autoLayoutJsonSchemaGraph,
  buildJsonSchemaGraph,
  buildJsonSchemaObject,
  buildJsonSchemaPointer,
  cloneJsonSchemaNode,
  createSampleJsonSchemaDoc,
  extractSchemaNodeToDef,
  generateSamplePayloadFromNode,
  JSON_GRAPH_HEADER_HEIGHT,
  JSON_GRAPH_NODE_WIDTH,
  JSON_GRAPH_ROW_HEIGHT,
  JsonGraphNode,
  JsonSchemaDocument,
  JsonSchemaDraft,
  JsonSchemaNode,
  JsonSchemaNodeType,
  JsonSchemaStringFormat,
  nodeToSchemaObject,
  parseJsonSchemaOrDataToDoc,
} from './json-schema-designer.util';

interface FlatTreeRow {
  node: JsonSchemaNode;
  depth: number;
  parentId: string | null;
  isArrayItem: boolean;
  indexInParent: number;
  siblingCount: number;
}

const SAMPLE_IMPORT_JSON = JSON.stringify({
  userId: '550e8400-e29b-41d4-a716-446655440000',
  email: 'ada@analytical.io',
  role: 'admin',
  profile: {
    displayName: 'Ada Lovelace',
    website: 'https://analytical.io',
  },
  permissions: ['read', 'write'],
}, null, 2);

@Component({
  selector: 'app-json-schema-designer',
  standalone: true,
  imports: [MatCardModule, MatIconModule, CodeEditorComponent, OutputActionsComponent],
  templateUrl: './json-schema-designer.html',
  styleUrl: './json-schema-designer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JsonSchemaDesignerComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly handoff = inject(ToolHandoffService, { optional: true });
  private readonly toolActions = inject(ToolActionsService);
  private readonly monacoLoader = inject(MonacoLoaderService);

  readonly schemaDoc = model.required<JsonSchemaDocument>();
  readonly convertToDbSchema = output<JsonSchemaDocument>();

  readonly nodeWidth = JSON_GRAPH_NODE_WIDTH;
  readonly nodeTypes: JsonSchemaNodeType[] = ['string', 'integer', 'number', 'boolean', 'object', 'array', 'null'];
  readonly stringFormats: { value: JsonSchemaStringFormat; label: string }[] = [
    { value: '', label: 'None' },
    { value: 'uuid', label: 'uuid' },
    { value: 'email', label: 'email' },
    { value: 'date-time', label: 'date-time' },
    { value: 'date', label: 'date' },
    { value: 'uri', label: 'uri' },
    { value: 'ipv4', label: 'ipv4' },
  ];

  readonly sendTargets: HandoffTarget[] = [
    { path: 'schema', label: 'Schema Validator', icon: 'rule' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
    { path: 'json-models', label: 'JSON → TS / C# / Java', icon: 'code' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
  ];

  readonly selectedNodeId = signal<string>('js_root');
  readonly stageView = signal<'graph' | 'tree'>('graph');
  readonly outputTab = signal<'schema' | 'sample'>('schema');
  readonly importOpen = signal(false);
  readonly isFullscreen = signal(false);
  readonly inspectorCollapsed = signal(false);
  readonly fullscreenShowOutput = signal(false);
  readonly importText = signal('');
  readonly importError = signal('');
  readonly shareFeedback = signal('');

  private readonly vpState = createCanvasViewportState();
  readonly zoom = this.vpState.zoom;
  readonly panX = this.vpState.panX;
  readonly panY = this.vpState.panY;
  readonly wheelMode = this.vpState.wheelMode;
  readonly wheelLabel = computed(() => wheelModeLabel(this.wheelMode()));
  readonly wheelTooltip = computed(() => wheelModeTooltip(this.wheelMode()));
  private readonly wheelCtrl = new CanvasWheelController();
  private wheelCleanup: (() => void) | null = null;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartZoom = 1;

  private _graphViewport?: ElementRef<HTMLElement>;
  @ViewChild('graphViewport')
  set graphViewport(ref: ElementRef<HTMLElement> | undefined) {
    if (this._graphViewport?.nativeElement === ref?.nativeElement) return;
    this.wheelCleanup?.();
    this.wheelCleanup = null;
    this._graphViewport = ref;
    const el = ref?.nativeElement;
    if (!el || typeof el.addEventListener !== 'function') return;
    const onWheel = (event: WheelEvent) => this.wheelCtrl.handleWheel(event, el, this.vpState);
    el.addEventListener('wheel', onWheel, { passive: false });
    this.wheelCleanup = () => el.removeEventListener('wheel', onWheel);
  }
  get graphViewport(): ElementRef<HTMLElement> | undefined {
    return this._graphViewport;
  }

  private readonly history = new DesignerHistory<JsonSchemaDocument>(50);
  readonly historyTick = signal(0);
  private activeCleanup: (() => void) | null = null;
  private dragRafId: number | null = null;
  private shareTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const schemaObj = this.schemaObject();
      if (!this.monacoLoader.isBrowserCapable()) return;
      void this.monacoLoader.configureJsonSchemas([
        { uri: 'inmemory://dev-tools/active-schema.json', fileMatch: ['*'], schema: schemaObj },
      ]);
    });

    this.destroyRef.onDestroy(() => {
      this.ctxMenu.close();
      this.activeCleanup?.();
      this.wheelCleanup?.();
      if (this.dragRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.dragRafId);
      }
      if (this.shareTimer) clearTimeout(this.shareTimer);
    });

    this.toolActions.register(this.destroyRef, () => {
      const sel = this.selectedRow();
      return [
        { id: 'js-add-prop', label: 'JSON Schema: Add Property to Root', icon: 'add', category: 'JSON Schema', run: () => this.addProperty(this.schemaDoc().root.id) },
        { id: 'js-dup-prop', label: 'JSON Schema: Duplicate Selected Property', icon: 'content_copy', shortcut: 'Ctrl+D', category: 'JSON Schema', disabled: !sel || !sel.parentId || sel.isArrayItem, run: () => { if (sel) this.duplicateNode(sel.node.id); } },
        { id: 'js-wrap-arr', label: 'JSON Schema: Wrap Selected in Array', icon: 'data_array', category: 'JSON Schema', disabled: !sel || sel.depth === 0, run: () => { if (sel) this.wrapNodeInArray(sel.node.id); } },
        { id: 'js-extract-def', label: 'JSON Schema: Extract Selected to $defs', icon: 'bookmark_add', category: 'JSON Schema', disabled: !sel || sel.depth === 0, run: () => { if (sel) this.extractToDefs(sel.node.id); } },
        { id: 'js-auto-layout', label: 'JSON Schema: Auto Layout Graph', icon: 'auto_awesome', category: 'JSON Schema', run: () => this.autoLayoutGraph() },
        { id: 'js-reset-zoom', label: 'JSON Schema: Reset Zoom & Pan', icon: 'center_focus_strong', category: 'JSON Schema', run: () => this.resetView() },
        { id: 'js-fit-view', label: 'JSON Schema: Fit Graph to Viewport', icon: 'fit_screen', category: 'JSON Schema', run: () => this.fitToView() },
        { id: 'js-toggle-view', label: 'JSON Schema: Toggle Graph / Tree View', icon: 'account_tree', category: 'JSON Schema', run: () => this.stageView.update(v => (v === 'graph' ? 'tree' : 'graph')) },
        { id: 'js-fullscreen', label: this.isFullscreen() ? 'JSON Schema: Exit Full Screen' : 'JSON Schema: Full Screen Design', icon: this.isFullscreen() ? 'fullscreen_exit' : 'fullscreen', shortcut: 'F', category: 'JSON Schema', run: () => this.isFullscreen.update(v => !v) },
        { id: 'js-inspector', label: this.inspectorCollapsed() ? 'JSON Schema: Show Inspector' : 'JSON Schema: Hide Inspector', icon: 'view_sidebar', category: 'JSON Schema', run: () => this.inspectorCollapsed.update(v => !v) },
        { id: 'js-undo', label: 'JSON Schema: Undo', icon: 'undo', shortcut: 'Ctrl+Z', category: 'JSON Schema', disabled: !this.canUndo(), run: () => this.undo() },
        { id: 'js-redo', label: 'JSON Schema: Redo', icon: 'redo', shortcut: 'Ctrl+Y', category: 'JSON Schema', disabled: !this.canRedo(), run: () => this.redo() },
      ];
    });
  }

  readonly canUndo = computed(() => {
    this.historyTick();
    return this.history.canUndo;
  });

  readonly canRedo = computed(() => {
    this.historyTick();
    return this.history.canRedo;
  });

  readonly defNames = computed(() => Object.keys(this.schemaDoc().defs ?? {}));

  readonly flatRows = computed<FlatTreeRow[]>(() => {
    const out: FlatTreeRow[] = [];
    const walk = (node: JsonSchemaNode, depth: number, parentId: string | null, isArrayItem: boolean, idx: number, count: number) => {
      out.push({ node, depth, parentId, isArrayItem, indexInParent: idx, siblingCount: count });
      if (node.type === 'object') {
        node.children.forEach((child, ci) => walk(child, depth + 1, node.id, false, ci, node.children.length));
      } else if (node.type === 'array') {
        if (node.isTuple && node.tupleItems) {
          node.tupleItems.forEach((ti, ci) => walk(ti, depth + 1, node.id, true, ci, node.tupleItems!.length));
        } else if (node.itemsNode) {
          walk(node.itemsNode, depth + 1, node.id, true, 0, 1);
        }
      }
    };
    walk(this.schemaDoc().root, 0, null, false, 0, 1);
    return out;
  });

  readonly selectedRow = computed<FlatTreeRow | null>(() => {
    const rows = this.flatRows();
    const id = this.selectedNodeId();
    return rows.find(r => r.node.id === id) ?? rows[0] ?? null;
  });

  readonly graph = computed(() => buildJsonSchemaGraph(this.schemaDoc()));

  readonly graphBounds = computed(() => {
    const nodes = this.graph().nodes;
    let width = 980;
    let height = 460;
    for (const n of nodes) {
      const h = JSON_GRAPH_HEADER_HEIGHT + Math.max(1, n.fields.length) * JSON_GRAPH_ROW_HEIGHT + 24;
      width = Math.max(width, n.x + JSON_GRAPH_NODE_WIDTH + 90);
      height = Math.max(height, n.y + h + 70);
    }
    return { width, height };
  });

  readonly schemaObject = computed(() => buildJsonSchemaObject(this.schemaDoc()));
  readonly schemaJsonOutput = computed(() => JSON.stringify(this.schemaObject(), null, 2));

  readonly samplePayloadValue = computed(() =>
    generateSamplePayloadFromNode(this.schemaDoc().root, 0, this.schemaDoc().defs)
  );
  readonly sampleJsonOutput = computed(() => JSON.stringify(this.samplePayloadValue(), null, 2));

  readonly sampleValidationErrors = computed(() =>
    validateAgainstSchema(this.samplePayloadValue(), this.schemaObject())
  );

  readonly importMarkers = computed<CodeEditorMarker[]>(() => {
    const err = this.importError();
    if (!err) return [];
    const m = /line\s+(\d+)/i.exec(err);
    return [{ line: m ? Number(m[1]) : 1, message: err, severity: 'error' }];
  });

  readonly activeOutput = computed(() =>
    this.outputTab() === 'schema' ? this.schemaJsonOutput() : this.sampleJsonOutput()
  );

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const isEditingText = Boolean(
      target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
    );
    if (event.key === 'Escape' && !isEditingText && this.isFullscreen()) {
      this.isFullscreen.set(false);
      return;
    }
    if (isEditingText) return;
    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      this.isFullscreen.update(v => !v);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.redo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
      const sel = this.selectedRow();
      if (sel && sel.parentId && !sel.isArrayItem) {
        event.preventDefault();
        this.duplicateNode(sel.node.id);
      }
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      const sel = this.selectedRow();
      if (sel && sel.parentId && !sel.isArrayItem) {
        event.preventDefault();
        this.deleteNode(sel.node.id);
      }
    } else if (!event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        this.adjustZoom(0.15);
      } else if (event.key === '-') {
        event.preventDefault();
        this.adjustZoom(-0.15);
      } else if (event.key === '0') {
        event.preventDefault();
        this.resetView();
      }
    }
  }

  private mutateDoc(updater: (doc: JsonSchemaDocument) => JsonSchemaDocument): void {
    this.history.push(this.schemaDoc());
    this.historyTick.update(v => v + 1);
    this.schemaDoc.update(updater);
  }

  undo(): void {
    const prev = this.history.undo(this.schemaDoc());
    if (prev) {
      this.schemaDoc.set(prev);
      this.historyTick.update(v => v + 1);
    }
  }

  redo(): void {
    const next = this.history.redo(this.schemaDoc());
    if (next) {
      this.schemaDoc.set(next);
      this.historyTick.update(v => v + 1);
    }
  }

  setDraft(draft: JsonSchemaDraft): void {
    this.mutateDoc(d => ({ ...d, schemaVersion: draft }));
  }

  updateDocMeta(patch: Partial<Pick<JsonSchemaDocument, 'title' | 'description'>>): void {
    this.mutateDoc(d => ({ ...d, ...patch }));
  }

  selectNode(nodeId: string): void {
    this.selectedNodeId.set(nodeId);
  }

  private mapNodeTree(node: JsonSchemaNode, targetId: string, updater: (n: JsonSchemaNode) => JsonSchemaNode): JsonSchemaNode {
    if (node.id === targetId) return updater(node);
    let changed = false;
    const nextChildren = node.children.map(c => {
      const updated = this.mapNodeTree(c, targetId, updater);
      if (updated !== c) changed = true;
      return updated;
    });
    const nextItems = node.itemsNode ? this.mapNodeTree(node.itemsNode, targetId, updater) : undefined;
    if (nextItems !== node.itemsNode) changed = true;
    const nextTuple = node.tupleItems?.map(t => {
      const updated = this.mapNodeTree(t, targetId, updater);
      if (updated !== t) changed = true;
      return updated;
    });
    return changed ? { ...node, children: nextChildren, itemsNode: nextItems, tupleItems: nextTuple } : node;
  }

  private removeNodeFromTree(node: JsonSchemaNode, targetId: string): JsonSchemaNode {
    const filtered = node.children
      .filter(c => c.id !== targetId)
      .map(c => this.removeNodeFromTree(c, targetId));
    const nextItems = node.itemsNode ? this.removeNodeFromTree(node.itemsNode, targetId) : undefined;
    const nextTuple = node.tupleItems?.filter(t => t.id !== targetId).map(t => this.removeNodeFromTree(t, targetId));
    return { ...node, children: filtered, itemsNode: nextItems, tupleItems: nextTuple };
  }

  updateNode(nodeId: string, patch: Partial<JsonSchemaNode>): void {
    this.mutateDoc(doc => {
      const nextRoot = this.mapNodeTree(doc.root, nodeId, cur => {
        const updated: JsonSchemaNode = { ...cur, ...patch };
        if (patch.type === 'array' && !updated.itemsNode) {
          updated.itemsNode = { id: nextDesignerId('js'), name: 'item', type: 'string', required: true, children: [] };
        }
        if (patch.isTuple === true && (!updated.tupleItems || !updated.tupleItems.length)) {
          updated.tupleItems = [
            { id: nextDesignerId('js'), name: 'item_0', type: 'string', required: true, children: [] },
            { id: nextDesignerId('js'), name: 'item_1', type: 'integer', required: true, children: [] },
          ];
        }
        return updated;
      });
      return { ...doc, root: nextRoot };
    });
  }

  addTupleSlot(arrayNodeId: string): void {
    this.mutateDoc(doc => ({
      ...doc,
      root: this.mapNodeTree(doc.root, arrayNodeId, cur => {
        const existing = cur.tupleItems ?? [];
        const nextSlot: JsonSchemaNode = {
          id: nextDesignerId('js'),
          name: `item_${existing.length}`,
          type: 'string',
          required: true,
          children: [],
        };
        return { ...cur, isTuple: true, tupleItems: [...existing, nextSlot] };
      }),
    }));
  }

  addProperty(parentId: string, event?: Event): void {
    event?.stopPropagation();
    const childId = nextDesignerId('js');
    this.mutateDoc(doc => {
      const nextRoot = this.mapNodeTree(doc.root, parentId, cur => {
        const newProp: JsonSchemaNode = {
          id: childId,
          name: `field_${cur.children.length + 1}`,
          type: 'string',
          required: false,
          children: [],
        };
        return { ...cur, type: 'object', children: [...cur.children, newProp] };
      });
      return { ...doc, root: nextRoot };
    });
    this.selectedNodeId.set(childId);
  }

  deleteNode(nodeId: string, event?: Event): void {
    event?.stopPropagation();
    const doc = this.schemaDoc();
    if (doc.root.id === nodeId) return;
    this.mutateDoc(d => ({ ...d, root: this.removeNodeFromTree(d.root, nodeId) }));
    if (this.selectedNodeId() === nodeId) {
      this.selectedNodeId.set(doc.root.id);
    }
  }

  moveChild(parentId: string, index: number, delta: -1 | 1): void {
    this.mutateDoc(doc => ({
      ...doc,
      root: this.mapNodeTree(doc.root, parentId, cur => {
        const target = index + delta;
        if (target < 0 || target >= cur.children.length) return cur;
        const copy = [...cur.children];
        [copy[index], copy[target]] = [copy[target], copy[index]];
        return { ...cur, children: copy };
      }),
    }));
  }

  updateEnumText(nodeId: string, raw: string): void {
    const parts = raw
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    this.updateNode(nodeId, { enumValues: parts.length ? parts : undefined });
  }

  parseOptionalNumber(raw: string): number | undefined {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : undefined;
  }

  autoLayoutGraph(): void {
    this.mutateDoc(d => autoLayoutJsonSchemaGraph(d));
    this.resetView();
  }

  adjustZoom(delta: number): void {
    const rect = this.graphViewport?.nativeElement.getBoundingClientRect();
    const cx = rect && rect.width > 0 ? rect.width / 2 : 360;
    const cy = rect && rect.height > 0 ? rect.height / 2 : 260;
    zoomCanvasAtPoint(this.vpState, cx, cy, this.zoom() + delta);
  }

  cycleWheelMode(): void {
    this.wheelMode.update(cycleCanvasWheelMode);
  }

  resetView(): void {
    this.zoom.set(1);
    this.panX.set(0);
    this.panY.set(0);
  }

  fitToView(): void {
    const nodes = this.graph().nodes;
    if (!nodes.length) {
      this.resetView();
      return;
    }
    const minX = Math.min(...nodes.map(n => n.x));
    const minY = Math.min(...nodes.map(n => n.y));
    const maxX = Math.max(...nodes.map(n => n.x + JSON_GRAPH_NODE_WIDTH));
    const maxY = Math.max(...nodes.map(n => n.y + JSON_GRAPH_HEADER_HEIGHT + Math.max(1, n.fields.length) * JSON_GRAPH_ROW_HEIGHT + 24));
    const boxW = Math.max(200, maxX - minX);
    const boxH = Math.max(160, maxY - minY);
    const vpRect = this.graphViewport?.nativeElement.getBoundingClientRect();
    const viewW = vpRect?.width || 720;
    const viewH = vpRect?.height || 520;
    const nextZoom = Math.min(1.4, Math.max(0.25, Number(Math.min((viewW - 48) / boxW, (viewH - 48) / boxH).toFixed(2))));
    this.zoom.set(nextZoom);
    this.panX.set(Math.round((viewW - boxW * nextZoom) / 2 - minX * nextZoom));
    this.panY.set(Math.round((viewH - boxH * nextZoom) / 2 - minY * nextZoom));
  }

  startCanvasPan(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.ctxMenu.close();
    if ((event.target as HTMLElement).closest('.graph-card')) return;
    event.preventDefault();
    if (typeof window === 'undefined') return;

    this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.pinchStartZoom = this.zoom();
    }

    const startClientX = event.clientX;
    const startClientY = event.clientY;
    const origPanX = this.panX();
    const origPanY = this.panY();

    const onMove = (ev: PointerEvent) => {
      if (this.activePointers.has(ev.pointerId)) {
        this.activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      }
      if (this.activePointers.size >= 2 && this.pinchStartDist > 0) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const rect = this.graphViewport?.nativeElement.getBoundingClientRect();
        const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
        const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
        zoomCanvasAtPoint(this.vpState, midX, midY, this.pinchStartZoom * (dist / this.pinchStartDist));
        return;
      }
      this.panX.set(origPanX + (ev.clientX - startClientX));
      this.panY.set(origPanY + (ev.clientY - startClientY));
    };

    const cleanup = () => {
      this.activePointers.delete(event.pointerId);
      if (this.activePointers.size < 2) this.pinchStartDist = 0;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      this.activeCleanup = null;
    };
    const onUp = (ev: PointerEvent) => {
      this.activePointers.delete(ev.pointerId);
      cleanup();
    };

    this.activeCleanup?.();
    this.activeCleanup = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  loadSample(): void {
    const sample = createSampleJsonSchemaDoc();
    this.mutateDoc(() => sample);
    this.selectedNodeId.set(sample.root.id);
  }

  clearAll(): void {
    const rootId = nextDesignerId('js');
    this.mutateDoc(() => ({
      schemaVersion: 'https://json-schema.org/draft/2020-12/schema',
      title: 'NewSchema',
      description: '',
      root: { id: rootId, name: 'root', type: 'object', required: true, additionalProperties: false, children: [] },
      defs: {},
      nodePositions: { [rootId]: { x: 40, y: 42 } },
    }));
    this.selectedNodeId.set(rootId);
  }

  toggleImportDrawer(): void {
    this.importOpen.update(v => !v);
    this.importError.set('');
    if (this.importOpen() && !this.importText().trim()) {
      this.importText.set(SAMPLE_IMPORT_JSON);
    }
  }

  importJsonOrSchema(): void {
    const raw = this.importText();
    if (!raw.trim()) {
      this.importError.set('Paste a JSON Schema or sample JSON payload first.');
      return;
    }
    try {
      const { doc } = parseJsonSchemaOrDataToDoc(raw);
      this.mutateDoc(() => doc);
      this.selectedNodeId.set(doc.root.id);
      this.importError.set('');
      this.importOpen.set(false);
    } catch (e) {
      this.importError.set(e instanceof Error ? e.message : 'Invalid JSON input');
    }
  }

  exportToDbErd(): void {
    this.convertToDbSchema.emit(this.schemaDoc());
  }

  async shareSchema(): Promise<void> {
    const res = await buildCompressedShareUrl('json-schema-designer', { mode: 'json', jsonDoc: this.schemaDoc() }, 4000);
    if (res.tooLarge) {
      downloadTextFile('schema-designer.json', this.schemaJsonOutput(), 'application/json;charset=utf-8');
      this.setShareNote('Schema > 4 KB — downloaded JSON file instead');
      return;
    }
    if (await copyToClipboard(res.url)) {
      this.setShareNote(res.compressed ? 'Compressed link copied' : 'Link copied');
    }
  }

  private setShareNote(msg: string): void {
    this.shareFeedback.set(msg);
    if (this.shareTimer) clearTimeout(this.shareTimer);
    this.shareTimer = setTimeout(() => this.shareFeedback.set(''), 3000);
  }

  startGraphNodeDrag(node: JsonGraphNode, event: PointerEvent): void {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    event.stopPropagation();
    event.preventDefault();
    this.selectNode(node.id);

    if (typeof window === 'undefined') return;
    this.history.push(this.schemaDoc());
    this.historyTick.update(v => v + 1);

    const startX = event.clientX;
    const startY = event.clientY;
    const scale = this.zoom();
    const origX = node.x;
    const origY = node.y;

    let pendingEv: PointerEvent | null = null;
    const flushMove = () => {
      this.dragRafId = null;
      if (!pendingEv) return;
      const nextX = Math.max(12, Math.round((origX + (pendingEv.clientX - startX) / scale) / 16) * 16);
      const nextY = Math.max(12, Math.round((origY + (pendingEv.clientY - startY) / scale) / 16) * 16);
      this.schemaDoc.update(doc => ({
        ...doc,
        nodePositions: { ...doc.nodePositions, [node.id]: { x: nextX, y: nextY } },
      }));
    };

    const onMove = (ev: PointerEvent) => {
      pendingEv = ev;
      if (typeof requestAnimationFrame !== 'function') flushMove();
      else if (this.dragRafId === null) this.dragRafId = requestAnimationFrame(flushMove);
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (this.dragRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.dragRafId);
        this.dragRafId = null;
      }
      this.activeCleanup = null;
    };
    const onUp = () => cleanup();

    this.activeCleanup?.();
    this.activeCleanup = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  openNodeContextMenuById(event: MouseEvent, nodeId: string): void {
    const row = this.flatRows().find(r => r.node.id === nodeId);
    if (!row) return;
    this.openNodeContextMenu(event, row);
  }

  duplicateNode(nodeId: string): void {
    const doc = this.schemaDoc();
    if (doc.root.id === nodeId) return;
    let newId = '';
    const insertDup = (n: JsonSchemaNode): JsonSchemaNode => {
      const idx = n.children.findIndex(c => c.id === nodeId);
      if (idx !== -1) {
        const orig = n.children[idx];
        const existingNames = new Set(n.children.map(c => c.name));
        let copyName = `${orig.name}_copy`;
        let suffix = 2;
        while (existingNames.has(copyName)) copyName = `${orig.name}_copy_${suffix++}`;
        const clone = cloneJsonSchemaNode(orig, copyName);
        newId = clone.id;
        const nextChildren = [...n.children];
        nextChildren.splice(idx + 1, 0, clone);
        return { ...n, children: nextChildren };
      }
      return {
        ...n,
        children: n.children.map(insertDup),
        itemsNode: n.itemsNode ? insertDup(n.itemsNode) : undefined,
        tupleItems: n.tupleItems?.map(insertDup),
      };
    };
    this.mutateDoc(d => ({ ...d, root: insertDup(d.root) }));
    if (newId) this.selectedNodeId.set(newId);
  }

  wrapNodeInArray(nodeId: string): void {
    const doc = this.schemaDoc();
    if (doc.root.id === nodeId) return;
    this.mutateDoc(d => ({
      ...d,
      root: this.mapNodeTree(d.root, nodeId, cur => {
        const inner = cloneJsonSchemaNode(cur, 'item');
        inner.required = true;
        return {
          id: cur.id,
          name: cur.name,
          type: 'array',
          required: cur.required,
          description: cur.description,
          children: [],
          itemsNode: inner,
        };
      }),
    }));
  }

  extractToDefs(nodeId: string): void {
    const res = extractSchemaNodeToDef(this.schemaDoc(), nodeId);
    if (!res) return;
    this.mutateDoc(() => res.doc);
    this.setShareNote(`Extracted to ${this.schemaDoc().schemaVersion.includes('draft-07') ? 'definitions' : '$defs'}.${res.defKey}`);
  }

  openNodeContextMenu(event: MouseEvent, row: FlatTreeRow): void {
    this.selectNode(row.node.id);
    const isRoot = row.depth === 0;
    const isMovableProp = Boolean(row.parentId && !row.isArrayItem);
    const isDraft07 = this.schemaDoc().schemaVersion.includes('draft-07');
    const pointer = buildJsonSchemaPointer(this.schemaDoc().root, row.node.id, isDraft07);
    const defs = this.defNames();
    const items: ContextMenuItem[] = [];

    if (row.node.type === 'array' && row.node.isTuple) {
      items.push({
        label: 'Add Tuple Slot',
        icon: 'add',
        action: () => this.addTupleSlot(row.node.id),
      });
    } else {
      items.push({
        label: 'Add Property',
        icon: 'add',
        disabled: row.node.type !== 'object',
        disabledReason: 'Change node type to "object" to add child properties',
        action: () => this.addProperty(row.node.id),
      });
    }

    items.push(
      {
        label: 'Duplicate Property',
        icon: 'content_copy',
        shortcut: 'Ctrl+D',
        disabled: !isMovableProp,
        disabledReason: isRoot ? 'Root schema node cannot be duplicated' : 'Select an object property to duplicate',
        action: () => this.duplicateNode(row.node.id),
      },
      {
        label: 'Wrap in Array',
        icon: 'data_array',
        disabled: isRoot,
        disabledReason: 'Root schema stays an object document',
        action: () => this.wrapNodeInArray(row.node.id),
      },
      {
        label: 'Change Type',
        icon: 'category',
        children: this.nodeTypes.map(t => ({
          label: t,
          checked: row.node.type === t,
          action: () => this.updateNode(row.node.id, { type: t }),
        })),
      },
      {
        label: 'Set Format',
        icon: 'tune',
        disabled: row.node.type !== 'string',
        disabledReason: 'Formats apply only when node type is string',
        children: this.stringFormats.map(fmt => ({
          label: fmt.label,
          checked: (row.node.format ?? '') === fmt.value,
          action: () => this.updateNode(row.node.id, { format: fmt.value }),
        })),
      },
      { kind: 'separator' },
      {
        label: 'Required',
        icon: 'star_outline',
        checked: !!row.node.required,
        disabled: !isMovableProp,
        disabledReason: isRoot ? 'Root object is always required' : 'Array item slots are positional',
        action: () => this.updateNode(row.node.id, { required: !row.node.required }),
      },
      {
        label: 'Nullable',
        icon: 'adjust',
        checked: !!row.node.nullable,
        action: () => this.updateNode(row.node.id, { nullable: !row.node.nullable }),
      },
      {
        label: 'Read-Only',
        icon: 'lock_outline',
        checked: !!row.node.readOnly,
        action: () => this.updateNode(row.node.id, { readOnly: !row.node.readOnly }),
      },
      { kind: 'separator' },
      {
        label: 'Extract to $defs',
        icon: 'bookmark_add',
        disabled: isRoot,
        disabledReason: 'Cannot extract root document into $defs',
        action: () => this.extractToDefs(row.node.id),
      },
      {
        label: 'Replace with $ref',
        icon: 'link',
        disabled: isRoot || defs.length === 0,
        disabledReason: isRoot
          ? 'Root node cannot be replaced with $ref'
          : 'No $defs exist yet — use "Extract to $defs" first',
        children: [
          ...defs.map(name => ({
            label: `#/${isDraft07 ? 'definitions' : '$defs'}/${name}`,
            checked: row.node.refTarget === name,
            action: () => this.updateNode(row.node.id, { refTarget: name }),
          })),
          ...(row.node.refTarget
            ? [
                { kind: 'separator' as const },
                {
                  label: 'Clear $ref Target',
                  icon: 'link_off',
                  action: () => this.updateNode(row.node.id, { refTarget: undefined }),
                },
              ]
            : []),
        ],
      },
      {
        label: 'Copy JSON Pointer',
        icon: 'route',
        action: () => {
          void copyToClipboard(pointer).then(ok => {
            if (ok) this.setShareNote(`Copied pointer ${pointer}`);
          });
        },
      },
      {
        label: 'Copy Subschema',
        icon: 'data_object',
        action: () => {
          const sub = JSON.stringify(nodeToSchemaObject(row.node, isDraft07), null, 2);
          void copyToClipboard(sub).then(ok => {
            if (ok) this.setShareNote(`Copied ${row.node.name} subschema`);
          });
        },
      },
      buildSendToSubmenu(this.handoff, this.sendTargets, () =>
        JSON.stringify(nodeToSchemaObject(row.node, isDraft07), null, 2)
      ),
      { kind: 'separator' },
      {
        label: 'Move Up',
        icon: 'arrow_upward',
        disabled: !isMovableProp || row.indexInParent === 0,
        disabledReason: !isMovableProp ? 'Select an object property to reorder' : 'Already first property',
        action: () => { if (row.parentId) this.moveChild(row.parentId, row.indexInParent, -1); },
      },
      {
        label: 'Move Down',
        icon: 'arrow_downward',
        disabled: !isMovableProp || row.indexInParent >= row.siblingCount - 1,
        disabledReason: !isMovableProp ? 'Select an object property to reorder' : 'Already last property',
        action: () => { if (row.parentId) this.moveChild(row.parentId, row.indexInParent, 1); },
      },
      {
        label: 'Delete Property',
        icon: 'delete_outline',
        shortcut: 'Del',
        danger: true,
        disabled: !isMovableProp,
        disabledReason: isRoot ? 'Root schema cannot be deleted' : 'Select an object property to delete',
        action: () => this.deleteNode(row.node.id),
      }
    );

    this.ctxMenu.open(event, {
      title: `${row.node.name} (${row.node.type})`,
      items,
    });
  }

  openGraphContextMenu(event: MouseEvent): void {
    if ((event.target as HTMLElement | null)?.closest('.graph-card')) return;
    this.ctxMenu.open(event, {
      title: 'JSON Schema Graph',
      items: [
        {
          label: 'Add Property to Root',
          icon: 'add',
          action: () => this.addProperty(this.schemaDoc().root.id),
        },
        {
          label: 'Auto Layout Graph',
          icon: 'auto_awesome',
          action: () => this.autoLayoutGraph(),
        },
        {
          label: 'Switch to Tree View',
          icon: 'account_tree',
          action: () => this.stageView.set('tree'),
        },
        { kind: 'separator' },
        {
          label: 'Copy Schema JSON',
          icon: 'content_copy',
          action: () => {
            void copyToClipboard(this.schemaJsonOutput()).then(ok => {
              if (ok) this.setShareNote('Schema JSON copied');
            });
          },
        },
        buildSendToSubmenu(this.handoff, this.sendTargets, () => this.schemaJsonOutput()),
        {
          label: 'Convert to DB Schema',
          icon: 'schema',
          action: () => this.exportToDbErd(),
        },
      ],
    });
  }
}
