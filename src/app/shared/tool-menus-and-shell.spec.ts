import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../app';
import { routes } from '../app.routes';
import { DiffViewerTool } from '../diff-viewer/diff-viewer';
import { applyDiffValueToJson, diffRowToJsonPatchOp } from '../diff-viewer/diff-viewer.util';
import { QueryStringTool } from '../query-string/query-string';
import { buildQueryCurlSnippet, buildQueryFetchSnippet } from '../query-string/query-string.util';
import { UuidGenerator } from '../uuid-generator/uuid-generator';
import { formatBracedToken, formatCsharpGuidParse, formatTokenAsHexBytes } from '../uuid-generator/uuid-generator.util';
import {
  AppPreferencesService,
  exportWorkspaceSettingsBundle,
  HIDDEN_TOOLS_STORAGE_KEY,
  importWorkspaceSettingsBundle,
  PINNED_TOOLS_STORAGE_KEY,
  readToolPathList,
} from './app-preferences';
import { ContextMenuService } from './context-menu.service';
import { FavoritesService } from './favorites';
import { ToolActionsService } from './tool-actions.service';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
    key(i: number) { return Array.from(map.keys())[i] ?? null; },
    removeItem(k: string) { map.delete(k); },
    setItem(k: string, v: string) { map.set(k, v); },
  };
}

describe('Diff, Query String, UUID Context Menus + Shell Features', () => {
  afterEach(() => {
    TestBed.inject(ContextMenuService).close();
  });

  it('Diff Viewer supports ignore key, RFC 6902 JSON Patch conversion, accept/revert change, and undo/redo', async () => {
    expect(
      diffRowToJsonPatchOp({ type: 'changed', key: 'features.darkGlass', left: 'false', right: 'true' })
    ).toEqual({ op: 'replace', path: '/features/darkGlass', value: true });

    const leftJson = '{\n  "version": "1.2.0"\n}';
    const accepted = applyDiffValueToJson(leftJson, 'version', '"1.3.0"');
    expect(JSON.parse(accepted).version).toBe('1.3.0');

    await TestBed.configureTestingModule({
      imports: [DiffViewerTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(DiffViewerTool);
    const comp = fixture.componentInstance;
    comp.loadExample();
    comp.viewMode.set('table');
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('.diff-row');
    expect(rows.length).toBeGreaterThan(0);

    const changedRow = Array.from(rows).find(r => (r as HTMLElement).classList.contains('changed')) as HTMLElement;
    changedRow.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 90, clientY: 90 }));
    fixture.detectChanges();

    const menu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(menu.textContent).toContain('Copy as JSON Patch (RFC 6902)');
    expect(menu.textContent).toContain('Accept Change (B → A)');
    expect(menu.textContent).toContain('Revert Change (A → B)');

    const ignoreBtn = Array.from(menu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Ignore Key')
    ) as HTMLButtonElement;
    ignoreBtn.click();
    fixture.detectChanges();
    expect(comp.ignoreKeysInput().length).toBeGreaterThan(0);
    expect(comp.canUndo()).toBe(true);

    comp.undo();
    fixture.detectChanges();
    expect(comp.ignoreKeysInput()).toBe('');
  });

  it('Query String supports duplicate param, delete param, fetch/curl snippets, and undo', async () => {
    const entries = [{ key: 'q', value: 'hello world' }, { key: 'page', value: '2' }];
    expect(buildQueryFetchSnippet('https://api.example.com/search', entries)).toContain("fetch(\"https://api.example.com/search?q=hello+world&page=2\"");
    expect(buildQueryCurlSnippet('https://api.example.com/search', entries)).toContain("curl -X GET 'https://api.example.com/search?q=hello+world&page=2'");

    await TestBed.configureTestingModule({
      imports: [QueryStringTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(QueryStringTool);
    const comp = fixture.componentInstance;
    comp.loadExample();
    fixture.detectChanges();

    const initialLen = comp.entries().length;
    const row = fixture.nativeElement.querySelector('.params-row') as HTMLElement;
    row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 80, clientY: 120 }));
    fixture.detectChanges();

    const menu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(menu.textContent).toContain('Copy as fetch() Snippet');
    expect(menu.textContent).toContain('Copy as curl Snippet');
    expect(menu.textContent).toContain('Duplicate Param');
    expect(menu.textContent).toContain('Delete Param');

    const dupBtn = Array.from(menu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Duplicate Param')
    ) as HTMLButtonElement;
    dupBtn.click();
    fixture.detectChanges();
    expect(comp.entries().length).toBe(initialLen + 1);

    comp.undo();
    fixture.detectChanges();
    expect(comp.entries().length).toBe(initialLen);
  });

  it('UUID Generator supports regenerate row, toggle case, braces / Guid.Parse / hex bytes, remove row & undo', async () => {
    const sampleId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
    expect(formatBracedToken(sampleId)).toBe(`{${sampleId}}`);
    expect(formatCsharpGuidParse(sampleId)).toBe(`Guid.Parse("${sampleId}")`);
    expect(formatTokenAsHexBytes('9b1d')).toBe('0x9b, 0x1d');

    await TestBed.configureTestingModule({
      imports: [UuidGenerator],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(UuidGenerator);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.items().length).toBe(5);
    const firstBefore = comp.items()[0];
    const row = fixture.nativeElement.querySelector('.item-row') as HTMLElement;
    row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 70, clientY: 140 }));
    fixture.detectChanges();

    const menu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(menu.textContent).toContain('Copy Formats');
    expect(menu.textContent).toContain('Regenerate Row');
    expect(menu.textContent).toContain('Remove Row');

    const caseBtn = Array.from(menu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('UPPERCASE')
    ) as HTMLButtonElement;
    caseBtn.click();
    fixture.detectChanges();
    expect(comp.items()[0]).toBe(firstBefore.toUpperCase());

    comp.removeRow(0);
    expect(comp.items().length).toBe(4);
    comp.undo();
    expect(comp.items().length).toBe(5);
  });

  it('App shell supports sidebar pin/hide menus, Ctrl+K current-tool actions, ? cheat sheet & settings export/import', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();

    const prefs = TestBed.inject(AppPreferencesService);
    const favs = TestBed.inject(FavoritesService);
    const actions = TestBed.inject(ToolActionsService);

    const mem = createMemoryStorage();
    prefs.togglePinTool('jwt');
    prefs.toggleHideTool('lorem');
    expect(prefs.isPinned('jwt')).toBe(true);
    expect(prefs.isHidden('lorem')).toBe(true);

    const jsonBundle = exportWorkspaceSettingsBundle(false, mem, {
      pinnedTools: prefs.pinnedPaths(),
      hiddenTools: prefs.hiddenPaths(),
    });
    const parsedBundle = JSON.parse(jsonBundle);
    expect(parsedBundle.pinnedTools).toContain('jwt');
    expect(parsedBundle.hiddenTools).toContain('lorem');

    prefs.unhideAllTools();
    importWorkspaceSettingsBundle(jsonBundle, mem);
    expect(readToolPathList(PINNED_TOOLS_STORAGE_KEY, undefined, mem)).toContain('jwt');
    expect(readToolPathList(HIDDEN_TOOLS_STORAGE_KEY, undefined, mem)).toContain('lorem');
    if (prefs.isPinned('jwt')) prefs.togglePinTool('jwt');
    favs.reload();

    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    let actionRan = false;
    actions.register(app['destroyRef'], () => [
      { id: 'test-act', label: 'Custom Tool Quick Action', icon: 'bolt', shortcut: 'F9', run: () => { actionRan = true; } },
    ]);
    fixture.detectChanges();

    // Footer local privacy notice
    expect(fixture.nativeElement.querySelector('.sidebar-footer')?.textContent).toContain('Runs locally');

    // Ctrl+K palette surfaces current tool actions
    app.openCommandPalette();
    fixture.detectChanges();
    const cmdItems = Array.from(fixture.nativeElement.querySelectorAll('.cmd-item')) as HTMLButtonElement[];
    const actItem = cmdItems.find(b => b.textContent?.includes('Custom Tool Quick Action'));
    expect(actItem).toBeTruthy();
    actItem?.click();
    expect(actionRan).toBe(true);

    // ? shortcut cheat sheet opens & closes
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.kbd-cheat-modal')).toBeTruthy();
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.kbd-cheat-modal')).toBeNull();

    // Sidebar link context menu shows New Tab, Pin, Hide, Markdown Link & Open Tool Guide
    const navLink = fixture.nativeElement.querySelector('.sidebar .nav-item') as HTMLAnchorElement;
    expect(navLink.getAttribute('href')).toBeTruthy();
    navLink.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 160 }));
    fixture.detectChanges();
    const sideMenu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(sideMenu.textContent).toContain('Open in New Tab');
    expect(sideMenu.textContent).toContain('Pin to Top');
    expect(sideMenu.textContent).toContain('Copy Markdown Link');
    expect(sideMenu.textContent).toContain('Open Tool Guide');
    expect(sideMenu.textContent).toContain('Hide from Sidebar & Hub');

    // Workspace Preferences popover renders all sections including bottom action controls
    app.prefsOpen.set(true);
    fixture.detectChanges();
    const prefsPopover = fixture.nativeElement.querySelector('.prefs-popover') as HTMLElement;
    expect(prefsPopover).toBeTruthy();
    expect(prefsPopover.textContent).toContain('Everyday Essentials');
    expect(prefsPopover.textContent).toContain('Smart tooltips');
    expect(prefsPopover.textContent).toContain('Clear all saved drafts');
    expect(prefsPopover.textContent).toContain('Export Settings');
    expect(prefsPopover.textContent).toContain('Import Settings');
  });
});
