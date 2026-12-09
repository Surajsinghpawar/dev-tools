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
import { copyToClipboard } from '../shared/clipboard';
import { CodeEditorComponent } from '../shared/code-editor';
import { ContextMenuItem, ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { CodeEditorMarker, MonacoLoaderService } from '../shared/monaco-loader.service';
import { OutputActionsComponent } from '../shared/output-actions';
import { ToolActionsService } from '../shared/tool-actions.service';
import { SQL_DIALECTS } from '../sql-tools/sql-dialect.registry';
import { SqlDialectService } from '../sql-tools/sql-dialect.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { buildCompressedShareUrl, HandoffTarget, ToolHandoffService } from '../shared/tool-handoff';
import { buildJsonSchemaObject, dbTableToJsonSchemaDoc } from './json-schema-designer.util';
import {
  CanvasWheelController,
  createCanvasViewportState,
  cycleCanvasWheelMode,
  wheelModeLabel,
  wheelModeTooltip,
  zoomCanvasAtPoint,
} from './canvas-viewport.util';
import {
  applyDiagnosticQuickFix,
  autoLayoutDbTables,
  COMMON_SQL_TYPES,
  computeRelationGeometry,
  createSampleDbSchema,
  DB_TABLE_HEADER_HEIGHT,
  DB_TABLE_ROW_HEIGHT,
  DB_TABLE_WIDTH,
  DbCardinality,
  DbColumn,
  DbFkAction,
  DbIndex,
  DbRelation,
  DbSchemaModel,
  DbSqlDialect,
  DbTable,
  generateDbSchemaDdl,
  generateMermaidErDiagram,
  getRelationColumnPairs,
  nextDesignerId,
  RelationGeometry,
  SchemaDiagnostic,
  TABLE_ACCENT_COLORS,
  validateDbSchema,
} from './db-schema.util';
import { DesignerHistory } from './history.util';
import { parseSqlDdlAsync } from './schema-ddl.worker';
import {
  createManyToManyJunction,
  diffDbSchemas,
  generateDbmlSchema,
  generateEfCoreSchema,
  generatePrismaSchema,
  generateSchemaSvgSnapshot,
  SchemaSnapshot,
} from './schema-exports.util';

interface RenderedRelation {
  rel: DbRelation;
  geom: RelationGeometry;
  fromLabel: string;
  toLabel: string;
  crowsFootPath: string;
  oneTickPath: string;
  touchesHoveredOrSelected: boolean;
}

type OutputMode = 'ddl' | 'mermaid' | 'dbml' | 'prisma' | 'efcore' | 'diff';
type DrawerKind = 'none' | 'import' | 'm2m' | 'snapshots';

const SAMPLE_MULTI_DDL = `CREATE TABLE [dbo].[departments] (
  [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  [code] VARCHAR(16) NOT NULL UNIQUE,
  [name] NVARCHAR(100) NOT NULL
);

CREATE TABLE [dbo].[employees] (
  [id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
  [department_id] INT NOT NULL REFERENCES [dbo].[departments]([id]) ON DELETE NO ACTION,
  [manager_id] UNIQUEIDENTIFIER NULL REFERENCES [dbo].[employees]([id]) ON DELETE NO ACTION,
  [email] VARCHAR(150) NOT NULL UNIQUE,
  [full_name] NVARCHAR(120) NOT NULL,
  [hired_at] DATETIMEOFFSET NOT NULL
);`;

@Component({
  selector: 'app-db-erd-designer',
  standalone: true,
  imports: [MatCardModule, MatIconModule, CodeEditorComponent, OutputActionsComponent],
  templateUrl: './db-erd-designer.html',
  styleUrl: './db-erd-designer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DbErdDesignerComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly handoff = inject(ToolHandoffService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly monacoLoader = inject(MonacoLoaderService);
  private _canvasViewport?: ElementRef<HTMLElement>;
  @ViewChild('canvasViewport')
  set canvasViewport(ref: ElementRef<HTMLElement> | undefined) {
    if (this._canvasViewport?.nativeElement === ref?.nativeElement) return;
    this.wheelCleanup?.();
    this.wheelCleanup = null;
    this._canvasViewport = ref;
    const el = ref?.nativeElement;
    if (!el || typeof el.addEventListener !== 'function') return;
    const onWheel = (event: WheelEvent) => this.wheelCtrl.handleWheel(event, el, this.vpState);
    el.addEventListener('wheel', onWheel, { passive: false });
    this.wheelCleanup = () => el.removeEventListener('wheel', onWheel);
  }
  get canvasViewport(): ElementRef<HTMLElement> | undefined {
    return this._canvasViewport;
  }

  readonly schemaModel = model.required<DbSchemaModel>();
  readonly dialect = model<DbSqlDialect>('tsql');
  readonly snapshots = model<SchemaSnapshot[]>([]);
  readonly convertToJsonSchema = output<DbTable>();

  readonly tableWidth = DB_TABLE_WIDTH;
  readonly sqlTypes = COMMON_SQL_TYPES;
  readonly accentColors = TABLE_ACCENT_COLORS;

  readonly dialects: { value: DbSqlDialect; label: string }[] = SQL_DIALECTS.map(d => ({ value: d.id, label: d.label }));

  readonly outputTabs: { value: OutputMode; label: string }[] = [
    { value: 'ddl', label: 'SQL DDL' },
    { value: 'mermaid', label: 'Mermaid' },
    { value: 'dbml', label: 'DBML' },
    { value: 'prisma', label: 'Prisma' },
    { value: 'efcore', label: 'EF Core' },
    { value: 'diff', label: 'Schema Diff' },
  ];

  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-formatter', label: 'SQL Formatter', icon: 'format_align_left' },
    { path: 'sql-ddl-model', label: 'DDL → C# / TS / Java', icon: 'code' },
    { path: 'sql-dialect', label: 'SQL Dialect Conv', icon: 'translate' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly selectedTableId = signal<string | null>(null);
  readonly selectedTableIds = signal<Set<string>>(new Set());
  readonly hoveredTableId = signal<string | null>(null);
  readonly selectedRelationId = signal<string | null>(null);
  readonly inspectorTab = signal<'table' | 'relations' | 'checks'>('table');
  readonly outputTab = signal<OutputMode>('ddl');

  readonly ifNotExists = signal(false);
  readonly includeForeignKeys = signal(true);
  readonly includeIndexes = signal(true);
  readonly includeComments = signal(true);

  readonly snapToGrid = signal(true);
  readonly showLabelsAlways = signal(false);
  readonly pinnedHighlightTableId = signal<string | null>(null);
  readonly renamingTableId = signal<string | null>(null);
  readonly renamingTableValue = signal('');
  readonly copiedTable = signal<DbTable | null>(null);

  readonly activeDrawer = signal<DrawerKind>('none');
  readonly isFullscreen = signal(false);
  readonly inspectorCollapsed = signal(false);
  readonly fullscreenShowOutput = signal(false);
  readonly importDdlText = signal('');
  readonly importError = signal('');
  readonly importBusy = signal(false);

  // M:N junction table wizard state
  readonly m2mTableAId = signal('');
  readonly m2mTableBId = signal('');
  readonly m2mJunctionName = signal('');
  readonly m2mIncludeTimestamp = signal(true);

  // Snapshots & Diff state
  readonly snapshotNameInput = signal('');
  readonly diffBaseSnapshotId = signal<string>('__current__');
  readonly diffTargetSnapshotId = signal<string>('__current__');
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

  // FK Builder state (supports single & composite FKs + ON UPDATE)
  readonly relFromTableId = signal('');
  readonly relToTableId = signal('');
  readonly relPairs = signal<Array<{ fromColId: string; toColId: string }>>([]);
  readonly relCardinality = signal<DbCardinality>('N:1');
  readonly relOnDelete = signal<DbFkAction>('CASCADE');
  readonly relOnUpdate = signal<DbFkAction>('NO ACTION');

  // Keyboard / click-to-link alternative for drag-to-link
  readonly armedLinkSource = signal<{ tableId: string; columnId: string; label: string } | null>(null);

  readonly connectingPreview = signal<{
    fromTableId: string;
    fromColumnId: string;
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);

  private readonly history = new DesignerHistory<DbSchemaModel>(50);
  readonly historyTick = signal(0);
  private activeCleanup: (() => void) | null = null;
  private dragRafId: number | null = null;
  private outputTimer: ReturnType<typeof setTimeout> | null = null;
  private shareTimer: ReturnType<typeof setTimeout> | null = null;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartZoom = 1;

  readonly debouncedOutput = signal('');

  constructor() {
    const unregisterSqlCtx = this.monacoLoader.registerSqlSchemaContext(() =>
      this.schemaModel().tables.map(t => ({
        schema: t.schema,
        name: t.name,
        columns: t.columns.map(c => ({ name: c.name, type: c.length ? `${c.type}(${c.length})` : c.type, primaryKey: c.primaryKey })),
      }))
    );

    this.destroyRef.onDestroy(() => {
      unregisterSqlCtx();
      this.activeCleanup?.();
      this.wheelCleanup?.();
      this.ctxMenu.close();
      if (this.dragRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.dragRafId);
      }
      if (this.outputTimer) clearTimeout(this.outputTimer);
      if (this.shareTimer) clearTimeout(this.shareTimer);
    });

    // Debounce code output regeneration when model has 15+ tables so canvas dragging stays at 60fps
    effect(() => {
      const m = this.schemaModel();
      const d = this.dialect();
      const tab = this.outputTab();
      const ine = this.ifNotExists();
      const fks = this.includeForeignKeys();
      const idxs = this.includeIndexes();
      const cmts = this.includeComments();
      const baseId = this.diffBaseSnapshotId();
      const targetId = this.diffTargetSnapshotId();
      const snaps = this.snapshots();

      const computeNow = () => {
        if (tab === 'ddl') {
          return generateDbSchemaDdl(m, d, { ifNotExists: ine, includeForeignKeys: fks, includeIndexes: idxs, includeComments: cmts });
        }
        if (tab === 'mermaid') return generateMermaidErDiagram(m);
        if (tab === 'dbml') return generateDbmlSchema(m);
        if (tab === 'prisma') return generatePrismaSchema(m, d);
        if (tab === 'efcore') return generateEfCoreSchema(m);
        const resolveSnap = (id: string): DbSchemaModel =>
          id === '__current__' ? m : (snaps.find(s => s.id === id)?.model ?? m);
        return diffDbSchemas(resolveSnap(baseId), resolveSnap(targetId), d).alterSql;
      };

      if (this.outputTimer) clearTimeout(this.outputTimer);
      if (m.tables.length < 15) {
        this.debouncedOutput.set(computeNow());
      } else {
        this.outputTimer = setTimeout(() => {
          this.debouncedOutput.set(computeNow());
        }, 90);
      }
    });

    this.toolActions.register(this.destroyRef, () => [
      { id: 'erd-add-table', label: 'ERD: Add Table', icon: 'add_box', category: 'ER Diagram', run: () => this.addTable() },
      { id: 'erd-dup-table', label: 'ERD: Duplicate Selected Table', icon: 'content_copy', shortcut: 'Ctrl+D', category: 'ER Diagram', disabled: !this.selectedTable(), run: () => { const t = this.selectedTable(); if (t) this.duplicateTable(t.id); } },
      { id: 'erd-rename-table', label: 'ERD: Rename Selected Table', icon: 'edit', shortcut: 'F2', category: 'ER Diagram', disabled: !this.selectedTable(), run: () => { const t = this.selectedTable(); if (t) this.startRenameTable(t); } },
      { id: 'erd-layout', label: 'ERD: Auto Layout Tables', icon: 'auto_fix_high', category: 'ER Diagram', disabled: this.schemaModel().tables.length === 0, run: () => this.autoLayout() },
      { id: 'erd-fit', label: 'ERD: Fit Diagram to View', icon: 'fit_screen', category: 'ER Diagram', disabled: this.schemaModel().tables.length === 0, run: () => this.fitToView() },
      { id: 'erd-reset-zoom', label: 'ERD: Reset Zoom & Pan', icon: 'center_focus_strong', category: 'ER Diagram', run: () => this.resetView() },
      { id: 'erd-fullscreen', label: this.isFullscreen() ? 'ERD: Exit Full Screen' : 'ERD: Full Screen Design', icon: this.isFullscreen() ? 'fullscreen_exit' : 'fullscreen', shortcut: 'F', category: 'ER Diagram', run: () => this.toggleFullscreen() },
      { id: 'erd-toggle-inspector', label: this.inspectorCollapsed() ? 'ERD: Show Inspector' : 'ERD: Hide Inspector', icon: 'view_sidebar', category: 'ER Diagram', run: () => this.inspectorCollapsed.update(v => !v) },
      { id: 'erd-import', label: 'ERD: Import SQL DDL', icon: 'upload_file', category: 'ER Diagram', run: () => this.toggleDrawer('import') },
      { id: 'erd-svg', label: 'ERD: Export SVG Diagram', icon: 'image', category: 'ER Diagram', disabled: this.schemaModel().tables.length === 0, run: () => this.downloadSvgDiagram() },
      { id: 'erd-png', label: 'ERD: Export PNG Diagram', icon: 'image', category: 'ER Diagram', disabled: this.schemaModel().tables.length === 0, run: () => this.downloadPngDiagram() },
      { id: 'erd-undo', label: 'ERD: Undo', icon: 'undo', shortcut: 'Ctrl+Z', category: 'ER Diagram', disabled: !this.canUndo(), run: () => this.undo() },
      { id: 'erd-redo', label: 'ERD: Redo', icon: 'redo', shortcut: 'Ctrl+Y', category: 'ER Diagram', disabled: !this.canRedo(), run: () => this.redo() },
    ]);
  }

  readonly canUndo = computed(() => {
    this.historyTick();
    return this.history.canUndo;
  });

  readonly canRedo = computed(() => {
    this.historyTick();
    return this.history.canRedo;
  });

  readonly selectedTable = computed<DbTable | null>(() => {
    const tables = this.schemaModel().tables;
    if (!tables.length) return null;
    const id = this.selectedTableId();
    return tables.find(t => t.id === id) ?? tables[0];
  });

  readonly selectedRelation = computed<DbRelation | null>(() => {
    const id = this.selectedRelationId();
    if (!id) return null;
    return this.schemaModel().relations.find(r => r.id === id) ?? null;
  });

  readonly fkColumnIds = computed<Set<string>>(() => {
    const set = new Set<string>();
    for (const r of this.schemaModel().relations) {
      for (const id of getRelationColumnPairs(r).fromIds) set.add(id);
    }
    return set;
  });

  readonly diagnostics = computed<SchemaDiagnostic[]>(() =>
    validateDbSchema(this.schemaModel(), this.dialect())
  );

  readonly errorCount = computed(() => this.diagnostics().filter(d => d.severity === 'error').length);
  readonly warningCount = computed(() => this.diagnostics().filter(d => d.severity === 'warning').length);

  readonly focusTableId = computed(() => this.hoveredTableId() ?? this.pinnedHighlightTableId() ?? this.selectedTable()?.id ?? null);

  readonly connectedTableIds = computed<Set<string>>(() => {
    const focusId = this.focusTableId();
    const selRel = this.selectedRelation();
    const set = new Set<string>();
    if (selRel) {
      set.add(selRel.fromTableId);
      set.add(selRel.toTableId);
      return set;
    }
    if (!focusId) return set;
    set.add(focusId);
    for (const r of this.schemaModel().relations) {
      if (r.fromTableId === focusId) set.add(r.toTableId);
      if (r.toTableId === focusId) set.add(r.fromTableId);
    }
    return set;
  });

  readonly canvasBounds = computed(() => {
    const tables = this.schemaModel().tables;
    let maxX = 1120;
    let maxY = 560;
    for (const t of tables) {
      const h = DB_TABLE_HEADER_HEIGHT + Math.max(1, t.columns.length) * DB_TABLE_ROW_HEIGHT + 30;
      maxX = Math.max(maxX, t.x + DB_TABLE_WIDTH + 120);
      maxY = Math.max(maxY, t.y + h + 100);
    }
    return { width: maxX, height: maxY };
  });

  readonly renderedRelations = computed<RenderedRelation[]>(() => {
    const m = this.schemaModel();
    const byId = new Map(m.tables.map(t => [t.id, t]));
    const focusTbl = this.focusTableId();
    const selRelId = this.selectedRelationId();
    const out: RenderedRelation[] = [];

    for (const rel of m.relations) {
      const fromTbl = byId.get(rel.fromTableId);
      const toTbl = byId.get(rel.toTableId);
      if (!fromTbl || !toTbl) continue;

      const { fromIds, toIds } = getRelationColumnPairs(rel);
      const fromIdx = fromTbl.columns.findIndex(c => c.id === fromIds[0]);
      const toIdx = toTbl.columns.findIndex(c => c.id === toIds[0]);
      if (fromIdx === -1 || toIdx === -1) continue;

      const geom = computeRelationGeometry(fromTbl, fromIdx, toTbl, toIdx);
      const fromColNames = fromIds.map(id => fromTbl.columns.find(c => c.id === id)?.name).filter(Boolean).join(', ');
      const toColNames = toIds.map(id => toTbl.columns.find(c => c.id === id)?.name).filter(Boolean).join(', ');

      const startDir = geom.startSide === 'right' ? 1 : -1;
      const endDir = geom.endSide === 'right' ? 1 : -1;

      const crowsFootPath = rel.cardinality === '1:1'
        ? `M ${geom.startX + startDir * 7} ${geom.startY - 6} L ${geom.startX + startDir * 7} ${geom.startY + 6}`
        : `M ${geom.startX + startDir * 10} ${geom.startY} L ${geom.startX} ${geom.startY - 6} M ${geom.startX + startDir * 10} ${geom.startY} L ${geom.startX} ${geom.startY + 6} M ${geom.startX + startDir * 10} ${geom.startY - 6} L ${geom.startX + startDir * 10} ${geom.startY + 6}`;

      const oneTickPath = `M ${geom.endX + endDir * 7} ${geom.endY - 6} L ${geom.endX + endDir * 7} ${geom.endY + 6}`;
      const touches = selRelId === rel.id || (Boolean(focusTbl) && (rel.fromTableId === focusTbl || rel.toTableId === focusTbl));

      out.push({
        rel,
        geom,
        fromLabel: `${fromTbl.name}.${fromColNames}`,
        toLabel: `${toTbl.name}.${toColNames}`,
        crowsFootPath,
        oneTickPath,
        touchesHoveredOrSelected: touches,
      });
    }
    return out;
  });

  readonly importMarkers = computed<CodeEditorMarker[]>(() => {
    const markers: CodeEditorMarker[] = [];
    const err = this.importError();
    if (err) {
      const m = /^Line\s+(\d+):\s*(.+)$/i.exec(err);
      markers.push({
        line: m ? Number(m[1]) : 1,
        message: m ? m[2] : err,
        severity: 'error',
      });
    }
    const ddl = this.importDdlText();
    if (ddl.length > 0 && ddl.length < 80_000) {
      markers.push(...this.monacoLoader.computeSqlLintMarkers(ddl));
    }
    return markers;
  });

  readonly outputMonacoLang = computed<string>(() => {
    const tab = this.outputTab();
    if (tab === 'efcore') return 'csharp';
    if (tab === 'prisma') return 'typescript';
    if (tab === 'ddl' || tab === 'diff') return this.dialect();
    return 'markdown';
  });

  readonly downloadFilename = computed(() => {
    const map: Record<OutputMode, string> = {
      ddl: `schema-${this.dialect()}.sql`,
      mermaid: 'schema-erd.mmd',
      dbml: 'schema.dbml',
      prisma: 'schema.prisma',
      efcore: 'AppDbContext.cs',
      diff: `migration-${this.dialect()}.sql`,
    };
    return map[this.outputTab()];
  });

  readonly relFromColumns = computed(() => {
    const tblId = this.relFromTableId() || this.selectedTable()?.id || '';
    return this.schemaModel().tables.find(t => t.id === tblId)?.columns ?? [];
  });

  readonly relToColumns = computed(() => {
    const tblId = this.relToTableId() || this.schemaModel().tables[0]?.id || '';
    return this.schemaModel().tables.find(t => t.id === tblId)?.columns ?? [];
  });

  readonly minimapViewportRect = computed(() => {
    const z = this.zoom();
    const bounds = this.canvasBounds();
    const viewW = 720 / z;
    const viewH = 540 / z;
    return {
      x: Math.max(0, -this.panX() / z),
      y: Math.max(0, -this.panY() / z),
      w: Math.min(bounds.width, viewW),
      h: Math.min(bounds.height, viewH),
    };
  });

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const isEditingText = Boolean(
      target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
    );

    if (event.key === 'Escape') {
      if (this.armedLinkSource()) {
        this.armedLinkSource.set(null);
        return;
      }
      if (!isEditingText && this.isFullscreen()) {
        this.isFullscreen.set(false);
        return;
      }
    }

    if (isEditingText) return;

    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      this.toggleFullscreen();
      return;
    }

    if ((event.key === 'Delete' || event.key === 'Backspace') && this.selectedRelationId()) {
      event.preventDefault();
      this.deleteRelation(this.selectedRelationId()!);
      return;
    }

    if ((event.key === 'Delete' || event.key === 'Backspace') && !this.selectedRelationId() && this.selectedTableId()) {
      event.preventDefault();
      this.deleteTable(this.selectedTableId()!);
      return;
    }

    if (event.key === 'F2' && this.selectedTable()) {
      event.preventDefault();
      this.startRenameTable(this.selectedTable()!);
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd' && this.selectedTable()) {
      event.preventDefault();
      this.duplicateTable(this.selectedTable()!.id);
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.redo();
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

  private mutateSchema(updater: (m: DbSchemaModel) => DbSchemaModel, recordHistory = true): void {
    const current = this.schemaModel();
    if (recordHistory) {
      this.history.push(current);
      this.historyTick.update(v => v + 1);
    }
    this.schemaModel.set(updater(current));
  }

  undo(): void {
    const prev = this.history.undo(this.schemaModel());
    if (prev) {
      this.schemaModel.set(prev);
      this.historyTick.update(v => v + 1);
    }
  }

  redo(): void {
    const next = this.history.redo(this.schemaModel());
    if (next) {
      this.schemaModel.set(next);
      this.historyTick.update(v => v + 1);
    }
  }

  private readonly dialectService = inject(SqlDialectService);

  setDialect(d: DbSqlDialect): void {
    this.dialect.set(d);
    this.dialectService.setDialect(d);
  }

  selectTable(tableId: string, event?: MouseEvent): void {
    if (event && (event.shiftKey || event.ctrlKey || event.metaKey)) {
      this.selectedTableIds.update(prev => {
        const next = new Set(prev);
        if (next.has(tableId)) next.delete(tableId);
        else next.add(tableId);
        return next;
      });
    } else {
      this.selectedTableIds.set(new Set([tableId]));
    }
    this.selectedTableId.set(tableId);
    this.selectedRelationId.set(null);
    if (this.inspectorTab() === 'relations') {
      this.inspectorTab.set('table');
    }
  }

  selectRelation(relId: string, event?: Event, centerOnCanvas = false): void {
    event?.stopPropagation();
    this.selectedRelationId.set(relId);
    if (!this.relFromTableId()) this.initRelationFormDefaults();
    this.inspectorTab.set('relations');

    if (centerOnCanvas) {
      const rendered = this.renderedRelations().find(r => r.rel.id === relId);
      const vp = this.canvasViewport?.nativeElement;
      if (rendered && vp) {
        const rect = vp.getBoundingClientRect();
        const z = this.zoom();
        const w = rect.width || 720;
        const h = rect.height || 540;
        this.panX.set(Math.round(w / 2 - rendered.geom.midX * z));
        this.panY.set(Math.round(h / 2 - rendered.geom.midY * z));
      }
    }
  }

  focusDiagnostic(diag: SchemaDiagnostic): void {
    if (diag.tableId) {
      this.selectTable(diag.tableId);
      const tbl = this.schemaModel().tables.find(t => t.id === diag.tableId);
      const vp = this.canvasViewport?.nativeElement;
      if (tbl && vp) {
        const rect = vp.getBoundingClientRect();
        const z = this.zoom();
        this.panX.set(Math.round((rect.width || 720) / 2 - (tbl.x + DB_TABLE_WIDTH / 2) * z));
        this.panY.set(Math.round((rect.height || 540) / 2 - (tbl.y + 80) * z));
      }
    } else if (diag.relationId) {
      this.selectRelation(diag.relationId, undefined, true);
    }
  }

  applyQuickFix(diag: SchemaDiagnostic): void {
    this.mutateSchema(m => applyDiagnosticQuickFix(m, diag));
  }

  addTable(atX?: number, atY?: number): void {
    const idx = this.schemaModel().tables.length + 1;
    const newTbl: DbTable = {
      id: nextDesignerId('tbl'),
      name: `table_${idx}`,
      x: typeof atX === 'number' ? Math.max(16, Math.round(atX / 16) * 16) : 70 + ((idx * 42) % 320),
      y: typeof atY === 'number' ? Math.max(16, Math.round(atY / 16) * 16) : 60 + ((idx * 36) % 240),
      color: TABLE_ACCENT_COLORS[(idx - 1) % TABLE_ACCENT_COLORS.length],
      columns: [
        { id: nextDesignerId('col'), name: 'id', type: 'BIGINT', nullable: false, primaryKey: true, unique: false, autoIncrement: true },
        { id: nextDesignerId('col'), name: 'name', type: 'VARCHAR', length: '120', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
        { id: nextDesignerId('col'), name: 'created_at', type: 'TIMESTAMPTZ', nullable: false, primaryKey: false, unique: false, autoIncrement: false, defaultValue: 'CURRENT_TIMESTAMP' },
      ],
      indexes: [],
    };
    this.mutateSchema(m => ({ ...m, tables: [...m.tables, newTbl] }));
    this.selectTable(newTbl.id);
  }

  openRelationContextMenu(item: RenderedRelation, event: MouseEvent): void {
    this.selectRelation(item.rel.id);
    const fkActions: DbFkAction[] = ['CASCADE', 'SET NULL', 'RESTRICT', 'NO ACTION'];

    this.ctxMenu.open(event, {
      title: `${item.fromLabel} → ${item.toLabel}`,
      items: [
        {
          label: 'Cardinality',
          icon: 'swap_horiz',
          children: [
            {
              label: 'N:1 (Many-to-One)',
              checked: item.rel.cardinality === 'N:1',
              action: () => this.updateRelation(item.rel.id, { cardinality: 'N:1' }),
            },
            {
              label: '1:1 (Unique FK)',
              checked: item.rel.cardinality === '1:1',
              action: () => this.updateRelation(item.rel.id, { cardinality: '1:1' }),
            },
          ],
        },
        {
          label: 'ON DELETE',
          icon: 'bolt',
          children: fkActions.map(act => ({
            label: act,
            checked: item.rel.onDelete === act,
            action: () => this.updateRelation(item.rel.id, { onDelete: act }),
          })),
        },
        {
          label: 'ON UPDATE',
          icon: 'update',
          children: fkActions.map(act => ({
            label: act,
            checked: (item.rel.onUpdate ?? 'NO ACTION') === act,
            action: () => this.updateRelation(item.rel.id, { onUpdate: act }),
          })),
        },
        {
          label: 'Reverse Direction',
          icon: 'swap_calls',
          action: () => this.reverseRelation(item.rel.id),
        },
        {
          label: 'Jump to Relation in Inspector',
          icon: 'center_focus_strong',
          action: () => this.selectRelation(item.rel.id, undefined, true),
        },
        { kind: 'separator' },
        {
          label: 'Delete Link',
          icon: 'delete_outline',
          shortcut: 'Del',
          danger: true,
          action: () => this.deleteRelation(item.rel.id),
        },
      ],
    });
  }

  openColumnContextMenu(table: DbTable, col: DbColumn, event: MouseEvent): void {
    this.selectTable(table.id);
    const colIndex = table.columns.findIndex(c => c.id === col.id);
    const attached = this.renderedRelations().filter(r => {
      const pairs = getRelationColumnPairs(r.rel);
      return (r.rel.fromTableId === table.id && pairs.fromIds.includes(col.id)) ||
        (r.rel.toTableId === table.id && pairs.toIds.includes(col.id));
    });

    const items: ContextMenuItem[] = [
      {
        label: 'Create FK from Here',
        icon: 'add_link',
        action: () => {
          this.armedLinkSource.set({ tableId: table.id, columnId: col.id, label: `${table.name}.${col.name}` });
          this.relFromTableId.set(table.id);
          this.relPairs.set([{ fromColId: col.id, toColId: '' }]);
        },
      },
      { kind: 'separator' },
      {
        label: 'Primary Key (PK)',
        icon: 'key',
        checked: col.primaryKey,
        action: () => this.updateColumn(table.id, col.id, { primaryKey: !col.primaryKey }),
      },
      {
        label: 'Unique (UQ)',
        icon: 'fingerprint',
        checked: col.unique,
        action: () => this.updateColumn(table.id, col.id, { unique: !col.unique }),
      },
      {
        label: 'Not Null (NN)',
        icon: 'check_circle_outline',
        checked: !col.nullable,
        disabled: col.primaryKey,
        disabledReason: 'Primary key columns are always NOT NULL',
        action: () => this.updateColumn(table.id, col.id, { nullable: !col.nullable }),
      },
      {
        label: 'Auto Increment / Identity (AI)',
        icon: 'exposure_plus_1',
        checked: col.autoIncrement,
        action: () => this.updateColumn(table.id, col.id, { autoIncrement: !col.autoIncrement }),
      },
      { kind: 'separator' },
      {
        label: 'Move Column Up',
        icon: 'arrow_upward',
        disabled: colIndex <= 0,
        disabledReason: 'Already the first column',
        action: () => this.moveColumn(table.id, colIndex, -1),
      },
      {
        label: 'Move Column Down',
        icon: 'arrow_downward',
        disabled: colIndex < 0 || colIndex >= table.columns.length - 1,
        disabledReason: 'Already the last column',
        action: () => this.moveColumn(table.id, colIndex, 1),
      },
      {
        label: 'Duplicate Column',
        icon: 'content_copy',
        action: () => this.duplicateColumn(table.id, col.id),
      },
      {
        label: 'Copy Column Name',
        icon: 'text_fields',
        action: () => void copyToClipboard(col.name),
      },
    ];

    for (const rel of attached) {
      items.push({
        label: `Delete Link (${rel.fromLabel} → ${rel.toLabel})`,
        icon: 'link_off',
        danger: true,
        action: () => this.deleteRelation(rel.rel.id),
      });
    }

    items.push(
      { kind: 'separator' },
      {
        label: 'Delete Column',
        icon: 'delete_outline',
        danger: true,
        disabled: table.columns.length <= 1,
        disabledReason: 'A table should retain at least one column or delete the whole table',
        action: () => this.deleteColumn(table.id, col.id),
      }
    );

    this.ctxMenu.open(event, { title: `${table.name}.${col.name}`, items });
  }

  openTableContextMenu(table: DbTable, event: MouseEvent): void {
    this.selectTable(table.id);
    const isHighlighted = this.pinnedHighlightTableId() === table.id;
    const singleTableDdl = () =>
      generateDbSchemaDdl(
        { tables: [table], relations: [] },
        this.dialect(),
        { ifNotExists: this.ifNotExists(), includeForeignKeys: false, includeIndexes: true, includeComments: true }
      );
    const singleTableJsonSchema = () =>
      JSON.stringify(buildJsonSchemaObject(dbTableToJsonSchemaDoc(table, this.schemaModel())), null, 2);

    this.ctxMenu.open(event, {
      title: table.schema ? `${table.schema}.${table.name}` : table.name,
      items: [
        { label: 'Add Column', icon: 'add', action: () => this.addColumn(table.id) },
        { label: 'Rename Table', icon: 'edit', shortcut: 'F2', action: () => this.startRenameTable(table) },
        { label: 'Duplicate Table', icon: 'content_copy', shortcut: 'Ctrl+D', action: () => this.duplicateTable(table.id) },
        {
          label: isHighlighted ? 'Clear Related Highlight' : 'Highlight Related Tables',
          icon: 'hub',
          checked: isHighlighted,
          action: () => this.pinnedHighlightTableId.set(isHighlighted ? null : table.id),
        },
        {
          label: 'Change Color',
          icon: 'palette',
          children: this.accentColors.map((clr, idx) => ({
            label: `Color ${idx + 1}`,
            swatchColor: clr,
            checked: table.color === clr,
            action: () => this.updateTableField(table.id, { color: clr }),
          })),
        },
        { kind: 'separator' },
        {
          label: 'Copy CREATE TABLE SQL',
          icon: 'storage',
          action: () => {
            void copyToClipboard(singleTableDdl()).then(ok => {
              if (ok) this.setShareNote(`Copied ${table.name} SQL DDL`);
            });
          },
        },
        {
          label: 'Copy as JSON Schema',
          icon: 'data_object',
          action: () => {
            void copyToClipboard(singleTableJsonSchema()).then(ok => {
              if (ok) this.setShareNote(`Copied ${table.name} JSON Schema`);
            });
          },
        },
        {
          label: 'Open in JSON Schema Designer',
          icon: 'schema',
          action: () => this.convertToJsonSchema.emit(table),
        },
        {
          label: 'Copy Table for Paste',
          icon: 'content_cut',
          action: () => {
            this.copiedTable.set(JSON.parse(JSON.stringify(table)) as DbTable);
            this.setShareNote(`Copied ${table.name} for pasting`);
          },
        },
        buildSendToSubmenu(this.handoff, this.sendTargets, singleTableDdl),
        { kind: 'separator' },
        {
          label: 'Delete Table',
          icon: 'delete_outline',
          shortcut: 'Del',
          danger: true,
          action: () => this.deleteTable(table.id),
        },
      ],
    });
  }

  openCanvasContextMenu(event: MouseEvent): void {
    if ((event.target as HTMLElement).closest('.erd-table-card, .rel-hit, .rel-pill, .minimap-card')) return;
    const rect = this.canvasViewport?.nativeElement.getBoundingClientRect();
    const scale = this.zoom();
    const canvasX = rect ? (event.clientX - rect.left - this.panX()) / scale : 80;
    const canvasY = rect ? (event.clientY - rect.top - this.panY()) / scale : 80;
    const hasTables = this.schemaModel().tables.length > 0;
    const clipTable = this.copiedTable();

    this.ctxMenu.open(event, {
      title: 'ER Canvas',
      items: [
        { label: 'Add Table Here', icon: 'add_box', action: () => this.addTable(canvasX, canvasY) },
        {
          label: clipTable ? `Paste Table (${clipTable.name})` : 'Paste Table',
          icon: 'content_paste',
          disabled: !clipTable,
          disabledReason: 'Copy or duplicate a table first via table menu',
          action: () => this.pasteTableAt(canvasX, canvasY),
        },
        { kind: 'separator' },
        {
          label: 'Auto Layout',
          icon: 'auto_fix_high',
          disabled: !hasTables,
          disabledReason: 'Add at least one table first',
          action: () => this.autoLayout(),
        },
        {
          label: 'Fit Diagram to View',
          icon: 'fit_screen',
          disabled: !hasTables,
          disabledReason: 'Add at least one table first',
          action: () => this.fitToView(),
        },
        { label: 'Reset Zoom & Pan', icon: 'center_focus_strong', action: () => this.resetView() },
        {
          label: this.isFullscreen() ? 'Exit Full Screen' : 'Full Screen Design',
          icon: this.isFullscreen() ? 'fullscreen_exit' : 'fullscreen',
          shortcut: 'F',
          action: () => this.toggleFullscreen(),
        },
        {
          label: this.inspectorCollapsed() ? 'Show Inspector' : 'Hide Inspector',
          icon: 'view_sidebar',
          action: () => this.inspectorCollapsed.update(v => !v),
        },
        { kind: 'separator' },
        { label: 'Import SQL DDL…', icon: 'upload_file', action: () => this.toggleDrawer('import') },
        {
          label: 'Export Diagram',
          icon: 'download',
          disabled: !hasTables,
          disabledReason: 'Add at least one table first',
          children: [
            { label: 'Export PNG Image', icon: 'image', action: () => this.downloadPngDiagram() },
            { label: 'Export SVG Vector', icon: 'polyline', action: () => this.downloadSvgDiagram() },
            { label: 'Copy Full SQL DDL', icon: 'storage', action: () => void copyToClipboard(this.debouncedOutput()) },
          ],
        },
        buildSendToSubmenu(this.handoff, this.sendTargets, () => this.debouncedOutput(), 'Add a table to generate SQL first'),
      ],
    });
  }

  startRenameTable(table: DbTable): void {
    this.selectTable(table.id);
    this.renamingTableId.set(table.id);
    this.renamingTableValue.set(table.name);
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        const inp = window.document.querySelector('.tbl-rename-input') as HTMLInputElement | null;
        inp?.focus();
        inp?.select();
      }, 20);
    }
  }

  commitRenameTable(tableId: string): void {
    if (this.renamingTableId() !== tableId) return;
    const nextName = this.renamingTableValue().trim();
    this.renamingTableId.set(null);
    if (nextName) {
      this.updateTableField(tableId, { name: nextName });
    }
  }

  cancelRenameTable(): void {
    this.renamingTableId.set(null);
  }

  duplicateTable(tableId: string, atX?: number, atY?: number): void {
    const src = this.schemaModel().tables.find(t => t.id === tableId);
    if (!src) return;
    const existingNames = new Set(this.schemaModel().tables.map(t => t.name.toLowerCase()));
    let copyName = `${src.name}_copy`;
    let n = 2;
    while (existingNames.has(copyName.toLowerCase())) {
      copyName = `${src.name}_copy_${n++}`;
    }
    const cloned: DbTable = {
      id: nextDesignerId('tbl'),
      name: copyName,
      schema: src.schema,
      comment: src.comment,
      x: typeof atX === 'number' ? Math.max(16, Math.round(atX / 16) * 16) : src.x + 36,
      y: typeof atY === 'number' ? Math.max(16, Math.round(atY / 16) * 16) : src.y + 36,
      color: src.color,
      columns: src.columns.map(c => ({ ...c, id: nextDesignerId('col') })),
      indexes: src.indexes.map(ix => ({ ...ix, id: nextDesignerId('idx'), columns: [...ix.columns] })),
    };
    this.copiedTable.set(JSON.parse(JSON.stringify(src)) as DbTable);
    this.mutateSchema(m => ({ ...m, tables: [...m.tables, cloned] }));
    this.selectTable(cloned.id);
  }

  pasteTableAt(atX: number, atY: number): void {
    const src = this.copiedTable();
    if (!src) return;
    const existingNames = new Set(this.schemaModel().tables.map(t => t.name.toLowerCase()));
    let pasteName = existingNames.has(src.name.toLowerCase()) ? `${src.name}_copy` : src.name;
    let n = 2;
    while (existingNames.has(pasteName.toLowerCase())) {
      pasteName = `${src.name}_copy_${n++}`;
    }
    const pasted: DbTable = {
      id: nextDesignerId('tbl'),
      name: pasteName,
      schema: src.schema,
      comment: src.comment,
      x: Math.max(16, Math.round(atX / 16) * 16),
      y: Math.max(16, Math.round(atY / 16) * 16),
      color: src.color,
      columns: src.columns.map(c => ({ ...c, id: nextDesignerId('col') })),
      indexes: src.indexes.map(ix => ({ ...ix, id: nextDesignerId('idx'), columns: [...ix.columns] })),
    };
    this.mutateSchema(m => ({ ...m, tables: [...m.tables, pasted] }));
    this.selectTable(pasted.id);
  }

  duplicateColumn(tableId: string, colId: string): void {
    const tbl = this.schemaModel().tables.find(t => t.id === tableId);
    if (!tbl) return;
    const idx = tbl.columns.findIndex(c => c.id === colId);
    if (idx === -1) return;
    const src = tbl.columns[idx];
    const existing = new Set(tbl.columns.map(c => c.name.toLowerCase()));
    let nextName = `${src.name}_copy`;
    let n = 2;
    while (existing.has(nextName.toLowerCase())) nextName = `${src.name}_copy_${n++}`;
    const cloned: DbColumn = {
      ...src,
      id: nextDesignerId('col'),
      name: nextName,
      primaryKey: false,
      autoIncrement: false,
    };
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t => {
        if (t.id !== tableId) return t;
        const cols = [...t.columns];
        cols.splice(idx + 1, 0, cloned);
        return { ...t, columns: cols };
      }),
    }));
  }

  reverseRelation(relId: string): void {
    this.mutateSchema(m => ({
      ...m,
      relations: m.relations.map(r => {
        if (r.id !== relId) return r;
        const pairs = getRelationColumnPairs(r);
        const fromTbl = m.tables.find(t => t.id === r.toTableId);
        const colName = fromTbl?.columns.find(c => c.id === pairs.toIds[0])?.name;
        return {
          ...r,
          fromTableId: r.toTableId,
          fromColumnId: pairs.toIds[0],
          toTableId: r.fromTableId,
          toColumnId: pairs.fromIds[0],
          fromColumnIds: pairs.toIds.length > 1 ? pairs.toIds : undefined,
          toColumnIds: pairs.fromIds.length > 1 ? pairs.fromIds : undefined,
          name: fromTbl && colName ? `fk_${fromTbl.name}_${colName}` : r.name,
        };
      }),
    }));
  }

  fitToView(): void {
    const tables = this.schemaModel().tables;
    if (!tables.length) {
      this.resetView();
      return;
    }
    const minX = Math.min(...tables.map(t => t.x));
    const minY = Math.min(...tables.map(t => t.y));
    const maxX = Math.max(...tables.map(t => t.x + DB_TABLE_WIDTH));
    const maxY = Math.max(...tables.map(t => t.y + DB_TABLE_HEADER_HEIGHT + Math.max(1, t.columns.length) * DB_TABLE_ROW_HEIGHT + 24));
    const boxW = Math.max(200, maxX - minX);
    const boxH = Math.max(160, maxY - minY);
    const vpRect = this.canvasViewport?.nativeElement.getBoundingClientRect();
    const viewW = vpRect?.width || 720;
    const viewH = vpRect?.height || 540;
    const nextZoom = Math.min(1.4, Math.max(0.25, Number((Math.min((viewW - 48) / boxW, (viewH - 48) / boxH)).toFixed(2))));
    this.zoom.set(nextZoom);
    this.panX.set(Math.round((viewW - boxW * nextZoom) / 2 - minX * nextZoom));
    this.panY.set(Math.round((viewH - boxH * nextZoom) / 2 - minY * nextZoom));
  }

  onTableCardKeyDown(event: KeyboardEvent, table: DbTable): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;

    if ((event.key === 'F10' && event.shiftKey) || event.key === 'ContextMenu') {
      event.preventDefault();
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      this.openTableContextMenu(
        table,
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: Math.round(rect.left + 28),
          clientY: Math.round(rect.top + 28),
        })
      );
      return;
    }

    const step = this.snapToGrid() ? 16 : 8;
    let dx = 0;
    let dy = 0;
    if (event.key === 'ArrowLeft') dx = -step;
    else if (event.key === 'ArrowRight') dx = step;
    else if (event.key === 'ArrowUp') dy = -step;
    else if (event.key === 'ArrowDown') dy = step;

    if (dx !== 0 || dy !== 0) {
      event.preventDefault();
      this.mutateSchema(m => ({
        ...m,
        tables: m.tables.map(t =>
          t.id === table.id ? { ...t, x: Math.max(12, t.x + dx), y: Math.max(12, t.y + dy) } : t
        ),
      }));
    }
  }

  deleteTable(tableId: string, event?: Event): void {
    event?.stopPropagation();
    const remaining = this.schemaModel().tables.filter(t => t.id !== tableId);
    this.mutateSchema(m => ({
      tables: m.tables.filter(t => t.id !== tableId),
      relations: m.relations.filter(r => r.fromTableId !== tableId && r.toTableId !== tableId),
    }));
    if (this.selectedTableId() === tableId) {
      this.selectedTableId.set(remaining[0]?.id ?? null);
    }
    this.selectedTableIds.update(s => {
      const next = new Set(s);
      next.delete(tableId);
      return next;
    });
  }

  updateTableField(tableId: string, patch: Partial<Pick<DbTable, 'name' | 'schema' | 'comment' | 'color'>>): void {
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t => (t.id === tableId ? { ...t, ...patch } : t)),
    }));
  }

  addColumn(tableId: string, event?: Event): void {
    event?.stopPropagation();
    const table = this.schemaModel().tables.find(t => t.id === tableId);
    if (!table) return;
    const col: DbColumn = {
      id: nextDesignerId('col'),
      name: `column_${table.columns.length + 1}`,
      type: 'VARCHAR',
      length: '100',
      nullable: true,
      primaryKey: false,
      unique: false,
      autoIncrement: false,
    };
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t => (t.id === tableId ? { ...t, columns: [...t.columns, col] } : t)),
    }));
    this.selectTable(tableId);
  }

  updateColumn(tableId: string, colId: string, patch: Partial<DbColumn>): void {
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t => {
        if (t.id !== tableId) return t;
        return {
          ...t,
          columns: t.columns.map(c => {
            if (c.id !== colId) return c;
            const next = { ...c, ...patch };
            if (next.primaryKey) next.nullable = false;
            return next;
          }),
        };
      }),
    }));
  }

  moveColumn(tableId: string, index: number, delta: -1 | 1): void {
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t => {
        if (t.id !== tableId) return t;
        const target = index + delta;
        if (target < 0 || target >= t.columns.length) return t;
        const cols = [...t.columns];
        [cols[index], cols[target]] = [cols[target], cols[index]];
        return { ...t, columns: cols };
      }),
    }));
  }

  deleteColumn(tableId: string, colId: string): void {
    this.mutateSchema(m => ({
      tables: m.tables.map(t => (t.id === tableId ? { ...t, columns: t.columns.filter(c => c.id !== colId) } : t)),
      relations: m.relations.filter(r => {
        const { fromIds, toIds } = getRelationColumnPairs(r);
        return !fromIds.includes(colId) && !toIds.includes(colId);
      }),
    }));
  }

  addIndex(tableId: string): void {
    const tbl = this.schemaModel().tables.find(t => t.id === tableId);
    if (!tbl || !tbl.columns.length) return;
    const firstCol = tbl.columns.find(c => !c.primaryKey)?.name ?? tbl.columns[0].name;
    const idx: DbIndex = {
      id: nextDesignerId('idx'),
      name: `ix_${tbl.name}_${firstCol}`,
      columns: [firstCol],
      unique: false,
    };
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t => (t.id === tableId ? { ...t, indexes: [...t.indexes, idx] } : t)),
    }));
  }

  toggleIndexColumn(tableId: string, indexId: string, colName: string): void {
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t => {
        if (t.id !== tableId) return t;
        return {
          ...t,
          indexes: t.indexes.map(ix => {
            if (ix.id !== indexId) return ix;
            const exists = ix.columns.includes(colName);
            return { ...ix, columns: exists ? ix.columns.filter(c => c !== colName) : [...ix.columns, colName] };
          }),
        };
      }),
    }));
  }

  updateIndex(tableId: string, indexId: string, patch: Partial<DbIndex>): void {
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t =>
        t.id === tableId ? { ...t, indexes: t.indexes.map(ix => (ix.id === indexId ? { ...ix, ...patch } : ix)) } : t
      ),
    }));
  }

  deleteIndex(tableId: string, indexId: string): void {
    this.mutateSchema(m => ({
      ...m,
      tables: m.tables.map(t => (t.id === tableId ? { ...t, indexes: t.indexes.filter(ix => ix.id !== indexId) } : t)),
    }));
  }

  // --- Relation Builder & Composite FKs ---

  private initRelationFormDefaults(): void {
    const tables = this.schemaModel().tables;
    if (!tables.length) return;
    const fromTbl = this.selectedTable() ?? tables[0];
    const toTbl = tables.find(t => t.id !== fromTbl.id) ?? fromTbl;
    this.relFromTableId.set(fromTbl.id);
    this.relToTableId.set(toTbl.id);
    this.relPairs.set([{
      fromColId: fromTbl.columns[0]?.id ?? '',
      toColId: toTbl.columns.find(c => c.primaryKey)?.id ?? toTbl.columns[0]?.id ?? '',
    }]);
  }

  openRelationsTab(): void {
    this.initRelationFormDefaults();
    this.inspectorTab.set('relations');
  }

  onRelFromTableChange(tableId: string): void {
    this.relFromTableId.set(tableId);
    const tbl = this.schemaModel().tables.find(t => t.id === tableId);
    const firstId = tbl?.columns[0]?.id ?? '';
    this.relPairs.update(pairs =>
      pairs.length ? pairs.map((p, i) => (i === 0 ? { ...p, fromColId: firstId } : p)) : [{ fromColId: firstId, toColId: '' }]
    );
  }

  onRelToTableChange(tableId: string): void {
    this.relToTableId.set(tableId);
    const tbl = this.schemaModel().tables.find(t => t.id === tableId);
    const pkId = tbl?.columns.find(c => c.primaryKey)?.id ?? tbl?.columns[0]?.id ?? '';
    this.relPairs.update(pairs =>
      pairs.length ? pairs.map((p, i) => (i === 0 ? { ...p, toColId: pkId } : p)) : [{ fromColId: '', toColId: pkId }]
    );
  }

  addCompositePair(): void {
    const fromCol = this.relFromColumns()[0]?.id ?? '';
    const toCol = this.relToColumns()[0]?.id ?? '';
    this.relPairs.update(p => [...p, { fromColId: fromCol, toColId: toCol }]);
  }

  updateCompositePair(idx: number, patch: Partial<{ fromColId: string; toColId: string }>): void {
    this.relPairs.update(list => list.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }

  removeCompositePair(idx: number): void {
    this.relPairs.update(list => (list.length > 1 ? list.filter((_, i) => i !== idx) : list));
  }

  addRelationFromForm(): void {
    const fromTableId = this.relFromTableId() || this.selectedTable()?.id || '';
    const toTableId = this.relToTableId() || this.schemaModel().tables[0]?.id || '';
    const pairs = this.relPairs().filter(p => p.fromColId && p.toColId);
    if (!fromTableId || !toTableId || !pairs.length) return;

    this.createRelation(
      fromTableId,
      pairs.map(p => p.fromColId),
      toTableId,
      pairs.map(p => p.toColId),
      this.relCardinality(),
      this.relOnDelete(),
      this.relOnUpdate()
    );
  }

  createRelation(
    fromTableId: string,
    fromColumnIds: string | string[],
    toTableId: string,
    toColumnIds: string | string[],
    cardinality: DbCardinality = 'N:1',
    onDelete: DbFkAction = 'CASCADE',
    onUpdate: DbFkAction = 'NO ACTION'
  ): void {
    const fIds = Array.isArray(fromColumnIds) ? fromColumnIds : [fromColumnIds];
    const tIds = Array.isArray(toColumnIds) ? toColumnIds : [toColumnIds];
    if (!fIds.length || fIds.length !== tIds.length) return;
    if (fromTableId === toTableId && fIds.join(',') === tIds.join(',')) return;

    const cur = this.schemaModel();
    const dup = cur.relations.some(r => {
      const rp = getRelationColumnPairs(r);
      return r.fromTableId === fromTableId && r.toTableId === toTableId && rp.fromIds.join(',') === fIds.join(',') && rp.toIds.join(',') === tIds.join(',');
    });
    if (dup) return;

    const fromTbl = cur.tables.find(t => t.id === fromTableId);
    const fromColNames = fIds.map(id => fromTbl?.columns.find(c => c.id === id)?.name).filter(Boolean);
    const rel: DbRelation = {
      id: nextDesignerId('rel'),
      name: fromTbl && fromColNames.length ? `fk_${fromTbl.name}_${fromColNames.join('_')}` : undefined,
      fromTableId,
      fromColumnId: fIds[0],
      toTableId,
      toColumnId: tIds[0],
      fromColumnIds: fIds.length > 1 ? fIds : undefined,
      toColumnIds: tIds.length > 1 ? tIds : undefined,
      cardinality,
      onDelete,
      onUpdate,
    };
    this.mutateSchema(m => ({ ...m, relations: [...m.relations, rel] }));
    this.selectedRelationId.set(rel.id);
  }

  updateRelation(relId: string, patch: Partial<DbRelation>): void {
    this.mutateSchema(m => ({
      ...m,
      relations: m.relations.map(r => (r.id === relId ? { ...r, ...patch } : r)),
    }));
  }

  deleteRelation(relId: string): void {
    this.mutateSchema(m => ({ ...m, relations: m.relations.filter(r => r.id !== relId) }));
    if (this.selectedRelationId() === relId) this.selectedRelationId.set(null);
  }

  // --- Multi-Select Alignment Tools ---

  alignSelectedTables(mode: 'left' | 'top' | 'dist-h' | 'dist-v'): void {
    const sel = this.selectedTableIds();
    const targets = this.schemaModel().tables.filter(t => sel.has(t.id));
    if (targets.length < 2) return;

    this.mutateSchema(m => {
      const updatedPos = new Map<string, { x: number; y: number }>();
      if (mode === 'left') {
        const minX = Math.min(...targets.map(t => t.x));
        targets.forEach(t => updatedPos.set(t.id, { x: minX, y: t.y }));
      } else if (mode === 'top') {
        const minY = Math.min(...targets.map(t => t.y));
        targets.forEach(t => updatedPos.set(t.id, { x: t.x, y: minY }));
      } else if (mode === 'dist-h') {
        const sorted = [...targets].sort((a, b) => a.x - b.x);
        const startX = sorted[0].x;
        sorted.forEach((t, i) => updatedPos.set(t.id, { x: startX + i * 320, y: t.y }));
      } else {
        const sorted = [...targets].sort((a, b) => a.y - b.y);
        let curY = sorted[0].y;
        sorted.forEach(t => {
          updatedPos.set(t.id, { x: t.x, y: curY });
          curY += DB_TABLE_HEADER_HEIGHT + Math.max(1, t.columns.length) * DB_TABLE_ROW_HEIGHT + 44;
        });
      }
      return {
        ...m,
        tables: m.tables.map(t => (updatedPos.has(t.id) ? { ...t, ...updatedPos.get(t.id)! } : t)),
      };
    });
  }

  // --- Many-to-Many Junction Table Wizard ---

  toggleDrawer(kind: DrawerKind): void {
    const next = this.activeDrawer() === kind ? 'none' : kind;
    this.activeDrawer.set(next);
    this.importError.set('');
    if (next === 'import' && !this.importDdlText().trim()) {
      this.importDdlText.set(SAMPLE_MULTI_DDL);
    } else if (next === 'm2m') {
      const tables = this.schemaModel().tables;
      if (tables.length >= 2) {
        this.m2mTableAId.set(tables[0].id);
        this.m2mTableBId.set(tables[1].id);
        this.m2mJunctionName.set(`${tables[0].name}_${tables[1].name}`);
      } else if (tables.length === 1) {
        this.m2mTableAId.set(tables[0].id);
        this.m2mTableBId.set(tables[0].id);
        this.m2mJunctionName.set(`${tables[0].name}_links`);
      }
    }
  }

  createJunctionTable(): void {
    const aId = this.m2mTableAId();
    const bId = this.m2mTableBId();
    if (!aId || !bId) return;
    this.mutateSchema(m => createManyToManyJunction(m, aId, bId, this.m2mJunctionName(), this.m2mIncludeTimestamp()));
    this.activeDrawer.set('none');
  }

  // --- Versioning, Snapshots, Project JSON & Diff Viewer Handoff ---

  saveNamedSnapshot(): void {
    const label = this.snapshotNameInput().trim() || `Snapshot ${this.snapshots().length + 1}`;
    const snap: SchemaSnapshot = {
      id: nextDesignerId('snap'),
      name: label,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      model: JSON.parse(JSON.stringify(this.schemaModel())) as DbSchemaModel,
    };
    this.snapshots.update(s => [snap, ...s]);
    this.snapshotNameInput.set('');
    if (this.diffBaseSnapshotId() === '__current__') {
      this.diffBaseSnapshotId.set(snap.id);
    }
  }

  restoreSnapshot(snap: SchemaSnapshot): void {
    this.mutateSchema(() => JSON.parse(JSON.stringify(snap.model)) as DbSchemaModel);
    this.selectedTableId.set(snap.model.tables[0]?.id ?? null);
  }

  deleteSnapshot(id: string): void {
    this.snapshots.update(list => list.filter(s => s.id !== id));
    if (this.diffBaseSnapshotId() === id) this.diffBaseSnapshotId.set('__current__');
    if (this.diffTargetSnapshotId() === id) this.diffTargetSnapshotId.set('__current__');
  }

  exportProjectJson(): void {
    const payload = JSON.stringify({
      version: 1,
      dialect: this.dialect(),
      model: this.schemaModel(),
      snapshots: this.snapshots(),
    }, null, 2);
    downloadTextFile('schema-project.schema.json', payload, 'application/json;charset=utf-8');
  }

  onProjectFilePicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as {
          dialect?: DbSqlDialect;
          model?: DbSchemaModel;
          snapshots?: SchemaSnapshot[];
        };
        if (!parsed.model?.tables) throw new Error('Invalid project schema JSON');
        this.mutateSchema(() => parsed.model!);
        if (parsed.dialect) this.dialect.set(parsed.dialect);
        if (Array.isArray(parsed.snapshots)) this.snapshots.set(parsed.snapshots);
        this.selectedTableId.set(parsed.model.tables[0]?.id ?? null);
      } catch (err) {
        this.importError.set(err instanceof Error ? err.message : 'Invalid project file');
      }
      input.value = '';
    };
    reader.readAsText(file);
  }

  openSqlDiffInDiffViewer(): void {
    const snaps = this.snapshots();
    const resolveSnap = (id: string) =>
      id === '__current__' ? this.schemaModel() : (snaps.find(s => s.id === id)?.model ?? this.schemaModel());
    const baseDdl = generateDbSchemaDdl(resolveSnap(this.diffBaseSnapshotId()), this.dialect());
    const targetDdl = generateDbSchemaDdl(resolveSnap(this.diffTargetSnapshotId()), this.dialect());
    this.handoff.send('text-diff', `${baseDdl}\n\n/* === TARGET SCHEMA === */\n\n${targetDdl}`);
  }

  // --- Share with Compressed URL Fragment + File Fallback ---

  async shareProject(): Promise<void> {
    const state = { mode: 'sql', dialect: this.dialect(), db: this.schemaModel() };
    const res = await buildCompressedShareUrl('schema-designer', state, 4000);
    if (res.tooLarge) {
      this.exportProjectJson();
      this.setShareNote('Schema exceeds 4 KB URL limit — downloaded .schema.json file instead');
      return;
    }
    if (await copyToClipboard(res.url)) {
      this.setShareNote(res.compressed ? 'Compressed fragment link copied' : 'Fragment link copied');
    }
  }

  private setShareNote(msg: string): void {
    this.shareFeedback.set(msg);
    if (this.shareTimer) clearTimeout(this.shareTimer);
    this.shareTimer = setTimeout(() => this.shareFeedback.set(''), 3200);
  }

  // --- SVG / PNG Diagram Export ---

  downloadSvgDiagram(): void {
    const svg = generateSchemaSvgSnapshot(this.schemaModel());
    downloadTextFile('er-diagram.svg', svg, 'image/svg+xml;charset=utf-8');
  }

  downloadPngDiagram(): void {
    if (typeof window === 'undefined' || typeof Image === 'undefined') return;
    const svg = generateSchemaSvgSnapshot(this.schemaModel());
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = window.document.createElement('canvas');
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(pngBlob => {
          if (pngBlob) {
            const a = window.document.createElement('a');
            a.href = URL.createObjectURL(pngBlob);
            a.download = 'er-diagram.png';
            a.click();
            URL.revokeObjectURL(a.href);
          }
          URL.revokeObjectURL(url);
        }, 'image/png');
      } else {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }

  // --- Layout, Zoom, Import, Reset ---

  autoLayout(): void {
    this.mutateSchema(m => autoLayoutDbTables(m));
    this.panX.set(0);
    this.panY.set(0);
  }

  adjustZoom(delta: number): void {
    const rect = this.canvasViewport?.nativeElement.getBoundingClientRect();
    const cx = rect && rect.width > 0 ? rect.width / 2 : 360;
    const cy = rect && rect.height > 0 ? rect.height / 2 : 270;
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

  loadSample(): void {
    const sample = createSampleDbSchema();
    this.mutateSchema(() => sample);
    this.selectedTableId.set(sample.tables[0]?.id ?? null);
    this.selectedTableIds.set(new Set(sample.tables[0] ? [sample.tables[0].id] : []));
    this.selectedRelationId.set(null);
    this.resetView();
  }

  clearAll(): void {
    this.mutateSchema(() => ({ tables: [], relations: [] }));
    this.selectedTableId.set(null);
    this.selectedTableIds.set(new Set());
    this.selectedRelationId.set(null);
  }

  async parseDdlIntoDesigner(): Promise<void> {
    const raw = this.importDdlText();
    if (!raw.trim()) {
      this.importError.set('Line 1: Paste one or more SQL CREATE TABLE statements first.');
      return;
    }
    this.importBusy.set(true);
    try {
      const { model: parsed } = await parseSqlDdlAsync(raw);
      this.mutateSchema(() => parsed);
      this.selectedTableId.set(parsed.tables[0]?.id ?? null);
      this.selectedTableIds.set(new Set(parsed.tables[0] ? [parsed.tables[0].id] : []));
      this.selectedRelationId.set(null);
      this.importError.set('');
      this.activeDrawer.set('none');
      this.resetView();
    } catch (e) {
      this.importError.set(e instanceof Error ? e.message : 'Failed to parse SQL DDL');
    } finally {
      this.importBusy.set(false);
    }
  }

  exportSelectedTableToJsonSchema(): void {
    const tbl = this.selectedTable();
    if (tbl) this.convertToJsonSchema.emit(tbl);
  }

  // --- Keyboard / Click-to-Link + Pointer Dragging (rAF-throttled) + Touch Pinch Zoom ---

  handleColumnRowClick(table: DbTable, col: DbColumn, event: Event): void {
    const armed = this.armedLinkSource();
    if (!armed) return;
    event.stopPropagation();
    if (armed.tableId !== table.id || armed.columnId !== col.id) {
      this.createRelation(armed.tableId, armed.columnId, table.id, col.id, 'N:1', 'CASCADE', 'NO ACTION');
    }
    this.armedLinkSource.set(null);
  }

  toggleKeyboardLinkMode(): void {
    if (this.armedLinkSource()) {
      this.armedLinkSource.set(null);
      return;
    }
    const tbl = this.selectedTable();
    const col = tbl?.columns[0];
    if (tbl && col) {
      this.armedLinkSource.set({ tableId: tbl.id, columnId: col.id, label: `${tbl.name}.${col.name}` });
    }
  }

  startTableDrag(table: DbTable, event: PointerEvent): void {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button, input, select')) return;
    event.stopPropagation();
    event.preventDefault();
    this.selectTable(table.id, event as unknown as MouseEvent);

    if (typeof window === 'undefined') return;
    this.history.push(this.schemaModel());
    this.historyTick.update(v => v + 1);

    const startClientX = event.clientX;
    const startClientY = event.clientY;
    const scale = this.zoom();
    const grid = this.snapToGrid() ? 16 : 1;

    const movingIds = this.selectedTableIds().has(table.id) && this.selectedTableIds().size > 1
      ? this.selectedTableIds()
      : new Set([table.id]);
    const origPositions = new Map(
      this.schemaModel().tables.filter(t => movingIds.has(t.id)).map(t => [t.id, { x: t.x, y: t.y }])
    );

    let pendingEv: PointerEvent | null = null;
    const flushMove = () => {
      this.dragRafId = null;
      if (!pendingEv) return;
      const dx = (pendingEv.clientX - startClientX) / scale;
      const dy = (pendingEv.clientY - startClientY) / scale;
      this.schemaModel.update(m => ({
        ...m,
        tables: m.tables.map(t => {
          const orig = origPositions.get(t.id);
          if (!orig) return t;
          const nextX = Math.max(12, Math.round((orig.x + dx) / grid) * grid);
          const nextY = Math.max(12, Math.round((orig.y + dy) / grid) * grid);
          return { ...t, x: nextX, y: nextY };
        }),
      }));
    };

    const onMove = (ev: PointerEvent) => {
      pendingEv = ev;
      if (typeof requestAnimationFrame !== 'function') {
        flushMove();
      } else if (this.dragRafId === null) {
        this.dragRafId = requestAnimationFrame(flushMove);
      }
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

  startCanvasPan(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.ctxMenu.close();
    if ((event.target as HTMLElement).closest('.erd-table-card, .rel-hit, .rel-pill, .minimap-card')) return;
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
        const rect = this.canvasViewport?.nativeElement.getBoundingClientRect();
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

  onMinimapClick(event: MouseEvent): void {
    event.stopPropagation();
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const bounds = this.canvasBounds();
    const normX = (event.clientX - rect.left) / rect.width;
    const normY = (event.clientY - rect.top) / rect.height;
    const targetCanvasX = normX * bounds.width;
    const targetCanvasY = normY * bounds.height;
    const vpRect = this.canvasViewport?.nativeElement.getBoundingClientRect();
    const z = this.zoom();
    this.panX.set(Math.round((vpRect?.width || 720) / 2 - targetCanvasX * z));
    this.panY.set(Math.round((vpRect?.height || 540) / 2 - targetCanvasY * z));
  }

  startPortConnect(table: DbTable, col: DbColumn, colIdx: number, side: 'left' | 'right', event: PointerEvent): void {
    if (event.button !== 0 || typeof window === 'undefined') return;
    event.stopPropagation();
    event.preventDefault();

    const downX = event.clientX;
    const downY = event.clientY;
    const startX = side === 'right' ? table.x + DB_TABLE_WIDTH : table.x;
    const startY = table.y + DB_TABLE_HEADER_HEIGHT + colIdx * DB_TABLE_ROW_HEIGHT + DB_TABLE_ROW_HEIGHT / 2;
    this.connectingPreview.set({ fromTableId: table.id, fromColumnId: col.id, startX, startY, endX: startX, endY: startY });

    const toCanvasCoords = (clientX: number, clientY: number) => {
      const rect = this.canvasViewport?.nativeElement.getBoundingClientRect();
      if (!rect) return { x: startX, y: startY };
      const scale = this.zoom();
      return {
        x: (clientX - rect.left - this.panX()) / scale,
        y: (clientY - rect.top - this.panY()) / scale,
      };
    };

    const onMove = (ev: PointerEvent) => {
      const pt = toCanvasCoords(ev.clientX, ev.clientY);
      this.connectingPreview.update(prev => (prev ? { ...prev, endX: pt.x, endY: pt.y } : null));
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      this.connectingPreview.set(null);
      this.activeCleanup = null;
    };

    const onUp = (ev: PointerEvent) => {
      const movedDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (movedDist < 5) {
        // Click-without-drag arms click-to-link mode (accessible alternative to dragging)
        this.armedLinkSource.set({ tableId: table.id, columnId: col.id, label: `${table.name}.${col.name}` });
        cleanup();
        return;
      }
      const el = window.document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      const rowEl = el?.closest('[data-col-id][data-table-id]') as HTMLElement | null;
      const targetTableId = rowEl?.getAttribute('data-table-id');
      const targetColId = rowEl?.getAttribute('data-col-id');
      if (targetTableId && targetColId) {
        this.createRelation(table.id, col.id, targetTableId, targetColId, 'N:1', 'CASCADE', 'NO ACTION');
      }
      cleanup();
    };

    this.activeCleanup?.();
    this.activeCleanup = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  toggleFullscreen(): void {
    this.isFullscreen.update(v => !v);
  }

  jumpToTableById(tableId: string): void {
    if (!tableId) return;
    const tbl = this.schemaModel().tables.find(t => t.id === tableId);
    if (!tbl) return;
    this.selectedTableId.set(tbl.id);
    this.selectedTableIds.set(new Set([tbl.id]));
    this.selectedRelationId.set(null);
    const vp = this.canvasViewport?.nativeElement;
    const rect = vp?.getBoundingClientRect();
    const z = this.zoom();
    this.panX.set(Math.round((rect?.width || 800) / 2 - (tbl.x + DB_TABLE_WIDTH / 2) * z));
    this.panY.set(Math.round((rect?.height || 620) / 2 - (tbl.y + 80) * z));
  }

  previewPath(): string {
    const p = this.connectingPreview();
    if (!p) return '';
    const dx = Math.max(48, Math.abs(p.endX - p.startX) * 0.45);
    const cp1x = p.endX >= p.startX ? p.startX + dx : p.startX - dx;
    const cp2x = p.endX >= p.startX ? p.endX - dx : p.endX + dx;
    return `M ${p.startX} ${p.startY} C ${cp1x} ${p.startY}, ${cp2x} ${p.endY}, ${p.endX} ${p.endY}`;
  }
}
