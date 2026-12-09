import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { routes } from '../app.routes';
import { validateAgainstSchema } from '../json-schema/json-schema.util';
import { buildCompressedShareUrl, readShareStateAsync } from '../shared/tool-handoff';
import { TOOL_CATALOG } from '../shared/tool-catalog';
import { CanvasWheelController, createCanvasViewportState, zoomCanvasAtPoint } from './canvas-viewport.util';
import {
  applyDiagnosticQuickFix,
  computeRelationGeometry,
  createSampleDbSchema,
  DbSchemaModel,
  generateDbSchemaDdl,
  generateMermaidErDiagram,
  parseSqlDdlToSchema,
  sortTablesTopologically,
  validateDbSchema,
} from './db-schema.util';
import { DesignerHistory } from './history.util';
import {
  buildJsonSchemaGraph,
  buildJsonSchemaObject,
  createSampleJsonSchemaDoc,
  dbTableToJsonSchemaDoc,
  generateSamplePayloadFromNode,
  jsonSchemaDocToDbModel,
  parseJsonSchemaOrDataToDoc,
} from './json-schema-designer.util';
import { SchemaDesignerTool } from './schema-designer';
import { parseSqlDdlAsync } from './schema-ddl.worker';
import {
  createManyToManyJunction,
  diffDbSchemas,
  generateDbmlSchema,
  generateEfCoreSchema,
  generatePrismaSchema,
  generateSchemaSvgSnapshot,
} from './schema-exports.util';

describe('Schema Designer Utilities, Correctness Checks & Components', () => {
  it('sanitizes comments against SQL injection and escapes identifiers and literals safely', () => {
    const model: DbSchemaModel = {
      tables: [{
        id: 't1',
        name: 'user]data',
        schema: 'dbo',
        x: 40,
        y: 40,
        color: '#3b82f6',
        comment: "evil\nDROP TABLE users; --",
        columns: [
          {
            id: 'c1',
            name: 'col"1',
            type: 'VARCHAR',
            length: '40',
            nullable: false,
            primaryKey: true,
            unique: false,
            autoIncrement: false,
            defaultValue: "O'Reilly",
            comment: "note\r\nDELETE FROM x; */",
          },
        ],
        indexes: [],
      }],
      relations: [],
    };

    const tsql = generateDbSchemaDdl(model, 'tsql', { ifNotExists: true });
    expect(tsql).toContain('[user]]data]');
    expect(tsql).toContain('[col"1]');
    expect(tsql).toContain("DEFAULT 'O''Reilly'");
    expect(tsql).not.toMatch(/--\s*evil\s*\r?\n\s*DROP TABLE/);
    expect(tsql).not.toMatch(/--\s*note\s*\r?\n\s*DELETE/);

    const pg = generateDbSchemaDdl(model, 'postgres');
    expect(pg).toContain('"col""1"');

    const mysqlModel: DbSchemaModel = {
      ...model,
      tables: [{ ...model.tables[0], name: 'a`b' }],
    };
    const mysql = generateDbSchemaDdl(mysqlModel, 'mysql');
    expect(mysql).toContain('`a``b`');
  });

  it('defers circular and self-referencing FKs to ALTER TABLE and enforces 1:1 UNIQUE + SQLite PRAGMA', () => {
    const cyclicModel: DbSchemaModel = {
      tables: [
        {
          id: 'ta',
          name: 'departments',
          x: 40,
          y: 40,
          color: '#3b82f6',
          columns: [
            { id: 'a_id', name: 'id', type: 'INT', nullable: false, primaryKey: true, unique: false, autoIncrement: true },
            { id: 'a_lead', name: 'lead_emp_id', type: 'INT', nullable: true, primaryKey: false, unique: false, autoIncrement: false },
          ],
          indexes: [],
        },
        {
          id: 'tb',
          name: 'employees',
          x: 380,
          y: 40,
          color: '#10b981',
          columns: [
            { id: 'b_id', name: 'id', type: 'INT', nullable: false, primaryKey: true, unique: false, autoIncrement: true },
            { id: 'b_dept', name: 'dept_id', type: 'INT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
            { id: 'b_mgr', name: 'manager_id', type: 'INT', nullable: true, primaryKey: false, unique: false, autoIncrement: false },
          ],
          indexes: [],
        },
      ],
      relations: [
        { id: 'r1', name: 'fk_dept_lead', fromTableId: 'ta', fromColumnId: 'a_lead', toTableId: 'tb', toColumnId: 'b_id', cardinality: '1:1', onDelete: 'SET NULL', onUpdate: 'NO ACTION' },
        { id: 'r2', name: 'fk_emp_dept', fromTableId: 'tb', fromColumnId: 'b_dept', toTableId: 'ta', toColumnId: 'a_id', cardinality: 'N:1', onDelete: 'CASCADE', onUpdate: 'CASCADE' },
        { id: 'r3', name: 'fk_emp_mgr', fromTableId: 'tb', fromColumnId: 'b_mgr', toTableId: 'tb', toColumnId: 'b_id', cardinality: 'N:1', onDelete: 'NO ACTION', onUpdate: 'NO ACTION' },
      ],
    };

    const sorted = sortTablesTopologically(cyclicModel);
    expect(sorted).toHaveLength(2);

    const pg = generateDbSchemaDdl(cyclicModel, 'postgres');
    expect(pg).toContain('CONSTRAINT "uq_departments_lead_emp_id" UNIQUE ("lead_emp_id")');
    expect(pg).toContain('ALTER TABLE');
    expect(pg).toContain('ADD CONSTRAINT "fk_emp_mgr" FOREIGN KEY ("manager_id")');

    const sqlite = generateDbSchemaDdl(cyclicModel, 'sqlite');
    expect(sqlite.startsWith('PRAGMA foreign_keys = ON;')).toBe(true);
  });

  it('detects SET NULL on NOT NULL, SQL Server Error 1785 multiple cascade paths, type mismatches, non-unique targets, missing PKs, duplicates, and identifier limits', () => {
    const badModel: DbSchemaModel = {
      tables: [
        {
          id: 't_root',
          name: 'root_entity',
          x: 0,
          y: 0,
          color: '#3b82f6',
          columns: [
            { id: 'r_id', name: 'id', type: 'INT', nullable: false, primaryKey: true, unique: false, autoIncrement: false },
            { id: 'r_nonuniq', name: 'tag', type: 'VARCHAR', length: '30', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          ],
          indexes: [],
        },
        {
          id: 't_left',
          name: 'left_branch',
          x: 200,
          y: 0,
          color: '#10b981',
          columns: [
            { id: 'l_id', name: 'id', type: 'INT', nullable: false, primaryKey: true, unique: false, autoIncrement: false },
            { id: 'l_root', name: 'root_id', type: 'BIGINT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          ],
          indexes: [],
        },
        {
          id: 't_right',
          name: 'right_branch',
          x: 200,
          y: 200,
          color: '#f59e0b',
          columns: [
            { id: 'rb_id', name: 'id', type: 'INT', nullable: false, primaryKey: true, unique: false, autoIncrement: false },
            { id: 'rb_root', name: 'root_id', type: 'INT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          ],
          indexes: [],
        },
        {
          id: 't_leaf',
          name: 'leaf_' + 'x'.repeat(65),
          x: 400,
          y: 100,
          color: '#ec4899',
          columns: [
            { id: 'lf_l', name: 'left_id', type: 'INT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
            { id: 'lf_r', name: 'right_id', type: 'INT', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
            { id: 'lf_tag', name: 'root_tag', type: 'VARCHAR', length: '30', nullable: false, primaryKey: false, unique: false, autoIncrement: false },
          ],
          indexes: [],
        },
      ],
      relations: [
        { id: 'rel1', fromTableId: 't_left', fromColumnId: 'l_root', toTableId: 't_root', toColumnId: 'r_id', cardinality: 'N:1', onDelete: 'CASCADE', onUpdate: 'NO ACTION' },
        { id: 'rel2', fromTableId: 't_right', fromColumnId: 'rb_root', toTableId: 't_root', toColumnId: 'r_id', cardinality: 'N:1', onDelete: 'CASCADE', onUpdate: 'NO ACTION' },
        { id: 'rel3', fromTableId: 't_leaf', fromColumnId: 'lf_l', toTableId: 't_left', toColumnId: 'l_id', cardinality: 'N:1', onDelete: 'CASCADE', onUpdate: 'NO ACTION' },
        { id: 'rel4', fromTableId: 't_leaf', fromColumnId: 'lf_r', toTableId: 't_right', toColumnId: 'rb_id', cardinality: 'N:1', onDelete: 'CASCADE', onUpdate: 'NO ACTION' },
        { id: 'rel5', fromTableId: 't_leaf', fromColumnId: 'lf_tag', toTableId: 't_root', toColumnId: 'r_nonuniq', cardinality: 'N:1', onDelete: 'SET NULL', onUpdate: 'NO ACTION' },
      ],
    };

    const tsqlDiags = validateDbSchema(badModel, 'tsql');
    const codes = new Set(tsqlDiags.map(d => d.code));
    expect(codes.has('set-null-not-null')).toBe(true);
    expect(codes.has('multiple-cascade-paths')).toBe(true);
    expect(codes.has('fk-type-mismatch')).toBe(true);
    expect(codes.has('fk-non-unique-target')).toBe(true);
    expect(codes.has('missing-pk')).toBe(true);

    const pgDiags = validateDbSchema(badModel, 'postgres');
    expect(pgDiags.some(d => d.code === 'identifier-too-long')).toBe(true);

    const setNullDiag = tsqlDiags.find(d => d.code === 'set-null-not-null')!;
    const fixed = applyDiagnosticQuickFix(badModel, setNullDiag);
    expect(fixed.tables.find(t => t.id === 't_leaf')!.columns.find(c => c.id === 'lf_tag')!.nullable).toBe(true);
  });

  it('imports real-world Northwind/AdventureWorks/Sakila DDL patterns, reports line numbers on errors, and passes DDL round-trip', async () => {
    const northwindAndSakila = `
      CREATE TABLE [dbo].[Categories] (
        [CategoryID] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [CategoryName] NVARCHAR(30) NOT NULL UNIQUE
      );
      CREATE TABLE [dbo].[Order Details] (
        [OrderID] INT NOT NULL,
        [ProductID] INT NOT NULL,
        [UnitPrice] DECIMAL(10, 2) NOT NULL DEFAULT (0),
        CONSTRAINT [PK_Order_Details] PRIMARY KEY CLUSTERED ([OrderID], [ProductID])
      );
      CREATE TABLE \`sakila\`.\`film_actor\` (
        \`actor_id\` SMALLINT NOT NULL,
        \`film_id\` SMALLINT NOT NULL,
        \`last_update\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`actor_id\`, \`film_id\`)
      );
      CREATE TABLE [Sales].[SalesOrderDetail] (
        [SalesOrderDetailID] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [OrderID] INT NOT NULL,
        [ProductID] INT NOT NULL,
        [CategoryID] INT NULL,
        CONSTRAINT [FK_SOD_Cat] FOREIGN KEY ([CategoryID]) REFERENCES [dbo].[Categories] ([CategoryID]) ON DELETE SET NULL ON UPDATE CASCADE
      );
      ALTER TABLE [Sales].[SalesOrderDetail]
        ADD CONSTRAINT [FK_SOD_OD] FOREIGN KEY ([OrderID], [ProductID]) REFERENCES [dbo].[Order Details] ([OrderID], [ProductID]) ON DELETE CASCADE;
      CREATE UNIQUE INDEX [IX_Categories_Name] ON [dbo].[Categories] ([CategoryName]);
    `;

    const { model } = await parseSqlDdlAsync(northwindAndSakila);
    expect(model.tables).toHaveLength(4);
    expect(model.tables.some(t => t.name === 'Order Details')).toBe(true);
    expect(model.relations).toHaveLength(2);
    const compositeFk = model.relations.find(r => (r.fromColumnIds?.length ?? 0) === 2);
    expect(compositeFk).toBeDefined();

    // Round-trip: DDL -> model -> DDL -> model
    const regeneratedDdl = generateDbSchemaDdl(model, 'postgres');
    const roundTripped = parseSqlDdlToSchema(regeneratedDdl);
    expect(roundTripped.tables).toHaveLength(model.tables.length);
    expect(roundTripped.relations).toHaveLength(model.relations.length);

    expect(() => parseSqlDdlToSchema('\n\nCREATE TABLE broken (\n  id INT\n')).toThrow(/Line 3:/);
  });

  it('exports DBML, Prisma, EF Core, Mermaid, SVG, generates ALTER Schema Diff, and creates M:N junction tables', () => {
    const base = createSampleDbSchema();
    const dbml = generateDbmlSchema(base);
    expect(dbml).toContain('Table customers {');
    expect(dbml).toContain('Ref fk_orders_customer: orders.customer_id > customers.id [delete: cascade]');

    const prisma = generatePrismaSchema(base, 'postgres');
    expect(prisma).toContain('model Customers {');
    expect(prisma).toContain('@relation(fields: [customerId], references: [id], onDelete: Cascade)');

    const ef = generateEfCoreSchema(base, 'Shop.Data');
    expect(ef).toContain('public class AppDbContext : DbContext');
    expect(ef).toContain('DeleteBehavior.Cascade');

    const svg = generateSchemaSvgSnapshot(base);
    expect(svg).toContain('<svg');
    expect(svg).toContain('customers');

    const withM2M = createManyToManyJunction(base, 'tbl_orders', 'tbl_products', 'order_tags', true);
    expect(withM2M.tables.some(t => t.name === 'order_tags')).toBe(true);
    expect(withM2M.relations.length).toBe(base.relations.length + 2);

    const diff = diffDbSchemas(base, withM2M, 'postgres');
    expect(diff.hasChanges).toBe(true);
    expect(diff.summary.tablesAdded).toBe(1);
    expect(diff.alterSql).toContain('CREATE TABLE "order_tags"');
  });

  it('switches JSON Schema Draft 2020-12 vs Draft-07 keywords ($defs/definitions, prefixItems/items, type: [T, null]) and SQL mappings', () => {
    const db = createSampleDbSchema();
    const ordersTbl = db.tables.find(t => t.name === 'orders')!;
    const mapped = dbTableToJsonSchemaDoc(ordersTbl, db);

    const idProp = mapped.root.children.find(c => c.name === 'id')!;
    const numProp = mapped.root.children.find(c => c.name === 'order_number')!;
    const custProp = mapped.root.children.find(c => c.name === 'customer_id')!;
    expect(idProp.readOnly).toBe(true);
    expect(numProp.maxLength).toBe(40);
    expect(custProp.refTarget).toBe('Customers_Id');
    expect(custProp.xForeignKey).toBe('customers.id');

    // Add nullable & tuple array to test Draft 2020-12 vs Draft-07 switching
    mapped.root.children.push({
      id: 'n_opt',
      name: 'notes',
      type: 'string',
      required: false,
      nullable: true,
      children: [],
    });
    mapped.root.children.push({
      id: 'n_tup',
      name: 'geo',
      type: 'array',
      required: false,
      isTuple: true,
      tupleItems: [
        { id: 't0', name: 'item_0', type: 'number', required: true, children: [] },
        { id: 't1', name: 'item_1', type: 'number', required: true, children: [] },
      ],
      children: [],
    });

    const schema2020 = buildJsonSchemaObject(mapped);
    expect(schema2020['$defs']).toBeDefined();
    expect((schema2020['properties'] as any).notes.type).toEqual(['string', 'null']);
    expect((schema2020['properties'] as any).notes.nullable).toBeUndefined();
    expect((schema2020['properties'] as any).geo.prefixItems).toHaveLength(2);
    expect((schema2020['properties'] as any).customer_id.$ref).toBe('#/$defs/Customers_Id');

    mapped.schemaVersion = 'http://json-schema.org/draft-07/schema#';
    const schema07 = buildJsonSchemaObject(mapped);
    expect(schema07['definitions']).toBeDefined();
    expect(schema07['$defs']).toBeUndefined();
    expect(Array.isArray((schema07['properties'] as any).geo.items)).toBe(true);
    expect((schema07['properties'] as any).customer_id.$ref).toBe('#/definitions/Customers_Id');

    const backToDb = jsonSchemaDocToDbModel(createSampleJsonSchemaDoc());
    expect(backToDb.tables.length).toBeGreaterThanOrEqual(3);
  });

  it('supports undo/redo history, compressed fragment sharing, and SchemaDesignerTool UI switching', async () => {
    const history = new DesignerHistory<DbSchemaModel>(10);
    const s1 = createSampleDbSchema();
    const s2 = { ...s1, tables: [...s1.tables.slice(0, 2)] };
    history.push(s1);
    expect(history.canUndo).toBe(true);
    const restored = history.undo(s2);
    expect(restored?.tables).toHaveLength(4);
    expect(history.redo(s1)?.tables).toHaveLength(2);

    const shareRes = await buildCompressedShareUrl('schema-designer', { mode: 'sql', db: s1 }, 8000);
    expect(shareRes.url).toContain('#/schema-designer?');
    const origHash = window.location.hash;
    window.location.hash = '#' + shareRes.url.split('#')[1];
    const readBack = await readShareStateAsync<{ mode: string; db: DbSchemaModel }>();
    window.location.hash = origHash;
    expect(readBack?.mode).toBe('sql');
    expect(readBack?.db.tables).toHaveLength(4);

    const parsedJson = parseJsonSchemaOrDataToDoc(JSON.stringify({ ok: true, count: 2 }));
    expect(parsedJson.sourceKind).toBe('sample-json');
    expect(buildJsonSchemaGraph(createSampleJsonSchemaDoc()).nodes.length).toBe(3);
    expect(computeRelationGeometry(s1.tables[1], 1, s1.tables[0], 0).path).toContain('M ');
    expect(generateMermaidErDiagram(s1)).toContain('erDiagram');
    expect(validateAgainstSchema(generateSamplePayloadFromNode(createSampleJsonSchemaDoc().root), buildJsonSchemaObject(createSampleJsonSchemaDoc()))).toEqual([]);

    expect(routes.some(r => r.path === 'schema-designer')).toBe(true);
    expect(routes.some(r => r.path === 'json-schema-designer')).toBe(true);
    expect(TOOL_CATALOG.some(t => t.path === 'schema-designer' && t.group === 'sql')).toBe(true);

    await TestBed.configureTestingModule({
      imports: [SchemaDesignerTool],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'sql' } } } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SchemaDesignerTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.mode()).toBe('sql');
    expect(fixture.nativeElement.querySelectorAll('.erd-table-card').length).toBe(4);
    expect(fixture.nativeElement.querySelectorAll('.rel-group').length).toBe(3);

    // Right-click a relation link to open body-mounted custom context menu and click "Delete Link"
    const relHit = fixture.nativeElement.querySelector('.rel-hit') as SVGPathElement | null;
    expect(relHit).toBeTruthy();
    relHit?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 180, clientY: 160 }));
    fixture.detectChanges();

    const menuEl = window.document.body.querySelector('.app-ctx-menu') as HTMLElement | null;
    expect(menuEl).toBeTruthy();
    expect(menuEl?.parentElement).toBe(window.document.body);
    expect(menuEl?.style.left).toBe('180px');
    expect(menuEl?.style.top).toBe('160px');
    expect(menuEl?.textContent).toContain('Delete Link');

    const deleteLinkBtn = menuEl?.querySelector('button.app-ctx-item.danger') as HTMLButtonElement | null;
    deleteLinkBtn?.click();
    fixture.detectChanges();
    expect(comp.dbModel().relations.length).toBe(2);
    expect(window.document.body.querySelector('.app-ctx-menu')).toBeNull();

    // Ctrl+Z restores the deleted link
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }));
    fixture.detectChanges();
    expect(comp.dbModel().relations.length).toBe(3);

    // Selecting a link and pressing Delete removes it cleanly
    const relPill = fixture.nativeElement.querySelector('.rel-pill') as HTMLButtonElement | null;
    relPill?.click();
    fixture.detectChanges();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' }));
    fixture.detectChanges();
    expect(comp.dbModel().relations.length).toBe(2);

    comp.onConvertTableToJsonSchema(comp.dbModel().tables[0]);
    fixture.detectChanges();
    expect(comp.mode()).toBe('json');
    expect(fixture.nativeElement.querySelectorAll('.graph-card').length).toBeGreaterThanOrEqual(1);
  }, 15000);

  it('supports trackpad pan, mouse scroll wheel zoom, pinch-zoom, and Schema Designer auto-save toggle', async () => {
    const vpState = createCanvasViewportState();
    const ctrl = new CanvasWheelController();
    const fakeEl = {
      getBoundingClientRect: () => ({ left: 100, top: 50, width: 800, height: 600 } as DOMRect),
    } as HTMLElement;

    // Trackpad 2-finger pan (fine deltas / deltaX)
    ctrl.handleWheel(
      new WheelEvent('wheel', { deltaX: 14, deltaY: 8, deltaMode: 0, clientX: 300, clientY: 200 }),
      fakeEl,
      vpState
    );
    expect(vpState.panX()).toBe(-14);
    expect(vpState.panY()).toBe(-8);
    expect(vpState.zoom()).toBe(1);

    // Trackpad pinch-to-zoom (ctrlKey + wheel) anchored at cursor
    ctrl.handleWheel(
      new WheelEvent('wheel', { deltaX: 0, deltaY: -40, ctrlKey: true, deltaMode: 0, clientX: 500, clientY: 350 }),
      fakeEl,
      vpState
    );
    expect(vpState.zoom()).toBeGreaterThan(1);

    // Explicit zoom reset then discrete mouse scroll wheel zoom in after gesture gap
    vpState.zoom.set(1);
    vpState.panX.set(0);
    vpState.panY.set(0);
    vpState.wheelMode.set('zoom');
    ctrl.handleWheel(
      new WheelEvent('wheel', { deltaX: 0, deltaY: -120, deltaMode: 0, clientX: 500, clientY: 350 }),
      fakeEl,
      vpState
    );
    expect(vpState.zoom()).toBeGreaterThan(1);

    // Cursor anchor test
    zoomCanvasAtPoint(vpState, 400, 300, 1.5);
    expect(vpState.zoom()).toBe(1.5);

    // Auto-save persistence in SchemaDesignerTool (provide in-memory Storage in Node test runner when absent)
    const mem = new Map<string, string>();
    const origDesc = Object.getOwnPropertyDescriptor(window, 'localStorage');
    const hasNativeStorage = typeof window.localStorage?.getItem === 'function';
    if (!hasNativeStorage) {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
          getItem: (k: string) => mem.get(k) ?? null,
          setItem: (k: string, v: string) => { mem.set(k, String(v)); },
          removeItem: (k: string) => { mem.delete(k); },
          clear: () => mem.clear(),
          key: (i: number) => Array.from(mem.keys())[i] ?? null,
          get length() { return mem.size; },
        },
      });
    }
    window.localStorage.removeItem('dev-tools-draft:schema-designer');
    window.localStorage.removeItem('dev-tools-draft:json-schema-designer');
    window.localStorage.removeItem('dev-tools-schema-autosave');

    try {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [SchemaDesignerTool],
        providers: [
          provideRouter([]),
          { provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'sql' } } } },
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent(SchemaDesignerTool);
      const comp = fixture.componentInstance;
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(comp.autoSaveEnabled()).toBe(true);
      comp.toggleAutoSave();
      expect(comp.autoSaveEnabled()).toBe(false);
      expect(window.localStorage.getItem('dev-tools-schema-autosave')).toBe('false');

      comp.dialect.set('postgres');
      fixture.detectChanges();
      expect(comp.hasUnsavedChanges()).toBe(true);
      expect(comp.autoSaveStatus()).toContain('Paused');

      comp.saveNow();
      expect(comp.hasUnsavedChanges()).toBe(false);
      expect(comp.autoSaveStatus()).toContain('Saved ');
      const saved = JSON.parse(window.localStorage.getItem('dev-tools-draft:schema-designer') || '{}');
      expect(saved.dialect).toBe('postgres');

      comp.toggleAutoSave();
      expect(comp.autoSaveEnabled()).toBe(true);
    } finally {
      if (!hasNativeStorage) {
        if (origDesc) Object.defineProperty(window, 'localStorage', origDesc);
        else delete (window as unknown as Record<string, unknown>)['localStorage'];
      }
    }
  }, 15000);
});
