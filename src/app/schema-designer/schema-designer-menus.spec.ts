import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { ContextMenuService } from '../shared/context-menu.service';
import { buildJsonSchemaObject } from './json-schema-designer.util';
import { SchemaDesignerTool } from './schema-designer';

describe('Schema Designer Context Menus (ERD & JSON Schema)', () => {
  afterEach(() => {
    TestBed.inject(ContextMenuService).close();
  });

  it('supports full ERD table, column, relation & canvas context menu actions and shortcuts', async () => {
    await TestBed.configureTestingModule({
      imports: [SchemaDesignerTool],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'sql' } } } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(SchemaDesignerTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    // 1. Table context menu: duplicate, highlight related, copy for paste
    const tableCard = fixture.nativeElement.querySelector('.erd-table-card') as HTMLElement;
    tableCard.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 120 }));
    fixture.detectChanges();

    const tableMenu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(tableMenu.textContent).toContain('Rename Table');
    expect(tableMenu.textContent).toContain('Duplicate Table');
    expect(tableMenu.textContent).toContain('Change Color');
    expect(tableMenu.textContent).toContain('Copy CREATE TABLE SQL');
    expect(tableMenu.textContent).toContain('Copy as JSON Schema');
    expect(tableMenu.textContent).toContain('Highlight Related Tables');
    expect(tableMenu.textContent).toContain('Send to…');

    const dupBtn = Array.from(tableMenu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Duplicate Table')
    ) as HTMLButtonElement;
    dupBtn.click();
    fixture.detectChanges();
    expect(comp.dbModel().tables.length).toBe(5);

    // 2. Empty canvas context menu: Paste Table enabled now that a table was duplicated
    const viewport = fixture.nativeElement.querySelector('.erd-viewport') as HTMLElement;
    viewport.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 500, clientY: 420 }));
    fixture.detectChanges();
    const canvasMenu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(canvasMenu.textContent).toContain('Add Table Here');
    expect(canvasMenu.textContent).toContain('Fit Diagram to View');
    expect(canvasMenu.textContent).toContain('Export Diagram');

    const pasteBtn = Array.from(canvasMenu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Paste Table')
    ) as HTMLButtonElement;
    expect(pasteBtn.classList.contains('is-disabled')).toBe(false);
    pasteBtn.click();
    fixture.detectChanges();
    expect(comp.dbModel().tables.length).toBe(6);

    // 3. Column context menu: disabled tooltip on first column Move Up + Duplicate Column
    const colRow = fixture.nativeElement.querySelector('.erd-col-row') as HTMLElement;
    colRow.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 140, clientY: 160 }));
    fixture.detectChanges();
    const colMenu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(colMenu.textContent).toContain('Primary Key (PK)');
    expect(colMenu.textContent).toContain('Auto Increment / Identity (AI)');

    const moveUpBtn = Array.from(colMenu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Move Column Up')
    ) as HTMLButtonElement;
    expect(moveUpBtn.getAttribute('aria-disabled')).toBe('true');
    expect(moveUpBtn.title).toContain('first column');

    const dupColBtn = Array.from(colMenu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Duplicate Column')
    ) as HTMLButtonElement;
    const prevColCount = comp.dbModel().tables[0].columns.length;
    dupColBtn.click();
    fixture.detectChanges();
    expect(comp.dbModel().tables[0].columns.length).toBe(prevColCount + 1);

    // 4. Relation context menu: Reverse Direction & ON UPDATE submenu
    const relHit = fixture.nativeElement.querySelector('.rel-hit') as SVGPathElement;
    const beforeFrom = comp.dbModel().relations[0].fromTableId;
    const beforeTo = comp.dbModel().relations[0].toTableId;
    relHit.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 220, clientY: 180 }));
    fixture.detectChanges();
    const relMenu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(relMenu.textContent).toContain('ON DELETE');
    expect(relMenu.textContent).toContain('ON UPDATE');
    const revBtn = Array.from(relMenu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Reverse Direction')
    ) as HTMLButtonElement;
    revBtn.click();
    fixture.detectChanges();
    expect(comp.dbModel().relations[0].fromTableId).toBe(beforeTo);
    expect(comp.dbModel().relations[0].toTableId).toBe(beforeFrom);
  });

  it('supports JSON Schema Designer context menu actions: duplicate, wrap in array, extract $defs & JSON Pointer', async () => {
    await TestBed.configureTestingModule({
      imports: [SchemaDesignerTool],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'json' } } } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(SchemaDesignerTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.mode()).toBe('json');
    const fieldRows = fixture.nativeElement.querySelectorAll('.graph-field-row');
    expect(fieldRows.length).toBeGreaterThan(0);

    const firstField = fieldRows[0] as HTMLElement;
    firstField.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 160, clientY: 160 }));
    fixture.detectChanges();

    const menu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(menu.textContent).toContain('Duplicate Property');
    expect(menu.textContent).toContain('Wrap in Array');
    expect(menu.textContent).toContain('Change Type');
    expect(menu.textContent).toContain('Set Format');
    expect(menu.textContent).toContain('Extract to $defs');
    expect(menu.textContent).toContain('Replace with $ref');
    expect(menu.textContent).toContain('Copy JSON Pointer');
    expect(menu.textContent).toContain('Copy Subschema');

    const prevCount = comp.jsonDoc().root.children.length;
    const dupBtn = Array.from(menu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Duplicate Property')
    ) as HTMLButtonElement;
    dupBtn.click();
    fixture.detectChanges();
    expect(comp.jsonDoc().root.children.length).toBe(prevCount + 1);

    // Extract customer nested object property to $defs and verify generated JSON Schema uses $ref
    const custProp = comp.jsonDoc().root.children.find(c => c.name === 'customer');
    expect(custProp).toBeTruthy();
    const rowEls = fixture.nativeElement.querySelectorAll('.graph-field-row');
    const custField = Array.from(rowEls).find(el => (el as HTMLElement).textContent?.includes('customer')) as HTMLElement;
    custField.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 180, clientY: 200 }));
    fixture.detectChanges();

    const extractBtn = Array.from(window.document.body.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Extract to $defs')
    ) as HTMLButtonElement;
    extractBtn.click();
    fixture.detectChanges();

    const schemaObj = buildJsonSchemaObject(comp.jsonDoc()) as {
      $defs?: Record<string, unknown>;
      properties?: Record<string, { $ref?: string }>;
    };
    expect(schemaObj.$defs?.['Customer']).toBeTruthy();
    expect(schemaObj.properties?.['customer']?.$ref).toBe('#/$defs/Customer');
  });

  it('supports collapsible Inspector, Jump-to-Table, and Full Screen Design mode with F / Esc shortcuts', async () => {
    await TestBed.configureTestingModule({
      imports: [SchemaDesignerTool],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: { mode: 'sql' } } } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(SchemaDesignerTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.querySelector('.erd-shell')).toBeTruthy();
    expect(hostEl.querySelector('.erd-shell.fullscreen')).toBeNull();
    expect(hostEl.querySelector('.inspector-card')).toBeTruthy();

    // Collapse Inspector sidebar
    const hideInspBtn = Array.from(hostEl.querySelectorAll('button')).find(b =>
      b.textContent?.includes('Hide Inspector')
    ) as HTMLButtonElement;
    hideInspBtn.click();
    fixture.detectChanges();
    expect(hostEl.querySelector('.erd-workspace.inspector-collapsed')).toBeTruthy();
    expect(hostEl.querySelector('.inspector-card')).toBeNull();

    // Enter Full Screen via button
    const fsBtn = Array.from(hostEl.querySelectorAll('button')).find(b =>
      b.textContent?.includes('Full Screen')
    ) as HTMLButtonElement;
    fsBtn.click();
    fixture.detectChanges();
    expect(hostEl.querySelector('.erd-shell.fullscreen')).toBeTruthy();
    expect(hostEl.querySelector('.sd-code-out')).toBeNull();

    // Toggle SQL Output drawer while in Full Screen
    const sqlOutBtn = Array.from(hostEl.querySelectorAll('button')).find(b =>
      b.textContent?.includes('SQL Output')
    ) as HTMLButtonElement;
    sqlOutBtn.click();
    fixture.detectChanges();
    expect(hostEl.querySelector('.fullscreen-output-card')).toBeTruthy();

    // Exit Full Screen with Escape key
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(hostEl.querySelector('.erd-shell.fullscreen')).toBeNull();

    // Re-enter Full Screen with F key in JSON Schema mode
    comp.setMode('json');
    fixture.detectChanges();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
    fixture.detectChanges();
    expect(hostEl.querySelector('.jsd-shell.fullscreen')).toBeTruthy();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(hostEl.querySelector('.jsd-shell.fullscreen')).toBeNull();
  });
});
