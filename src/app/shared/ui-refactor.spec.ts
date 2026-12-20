import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { App } from '../app';
import { DiffViewerTool } from '../diff-viewer/diff-viewer';
import { JsonConverter } from '../json-converter/json-converter';
import { SqlFormatterTool } from '../sql-tools/sql-formatter/sql-formatter';
import { EditorPanelComponent } from './editor-panel';
import { ToolShellComponent } from './tool-shell';
import { UuidGenerator } from '../uuid-generator/uuid-generator';

describe('UI Refactor Shared Shell, Tool Upgrades & Navigation', () => {
  it('renders ToolShellComponent with integrated header guide toggle and EditorPanelComponent status bar', async () => {
    await TestBed.configureTestingModule({
      imports: [ToolShellComponent, EditorPanelComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const shellFixture = TestBed.createComponent(ToolShellComponent);
    shellFixture.componentRef.setInput('toolPath', 'converter');
    shellFixture.detectChanges();
    await shellFixture.whenStable();
    for (let i = 0; i < 40 && !shellFixture.nativeElement.querySelector('.guide-toggle'); i++) {
      await new Promise(r => setTimeout(r, 25));
      shellFixture.detectChanges();
    }

    expect(shellFixture.nativeElement.querySelector('.dt-shell-h1')?.textContent).toContain('Key Converter');
    const guideBtn = shellFixture.nativeElement.querySelector('.guide-toggle') as HTMLButtonElement;
    expect(guideBtn).toBeTruthy();
    const initiallyOpen = Boolean(shellFixture.nativeElement.querySelector('.dt-guide-drawer'));
    guideBtn.click();
    shellFixture.detectChanges();
    expect(Boolean(shellFixture.nativeElement.querySelector('.dt-guide-drawer'))).toBe(!initiallyOpen);
    guideBtn.click();
    shellFixture.detectChanges();
    expect(Boolean(shellFixture.nativeElement.querySelector('.dt-guide-drawer'))).toBe(initiallyOpen);

    const panelFixture = TestBed.createComponent(EditorPanelComponent);
    panelFixture.componentRef.setInput('title', 'Test Input');
    panelFixture.componentRef.setInput('mode', 'input');
    panelFixture.componentRef.setInput('text', '{"a": 1}\n{"b": 2}');
    panelFixture.componentRef.setInput('error', 'Ln 2, Col 1: Unexpected token');
    panelFixture.detectChanges();

    expect(panelFixture.nativeElement.querySelector('.status-metrics')?.textContent).toContain('2 lines');
    expect(panelFixture.nativeElement.querySelector('.status-badge.error')?.textContent).toContain('Ln 2, Col 1');
  }, 15000);

  it('hides Beautify-only SQL controls in Minify mode and exposes Functions casing option', async () => {
    await TestBed.configureTestingModule({
      imports: [SqlFormatterTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(SqlFormatterTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.setFunctionCase('lower');
    comp.applySqlText('select count(id) from dbo.orders');
    fixture.detectChanges();

    expect(comp.output()).toContain('count(');
    expect(fixture.nativeElement.textContent).toContain('Functions');

    comp.setMode('minify');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Keywords');
    expect(fixture.nativeElement.textContent).not.toContain('Indent');
    expect(comp.output()).toContain('count(id)');
    expect(comp.output()).not.toContain('\n');
  }, 15000);

  it('shows Diff Viewer counter ("1 of N"), boundary disabled states, and Sort keys line note', async () => {
    await TestBed.configureTestingModule({
      imports: [DiffViewerTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(DiffViewerTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.mode.set('json');
    comp.viewMode.set('line');
    comp.sortKeys.set(true);
    comp.onMonacoSideChange('left', JSON.stringify({ a: 10, m1: 2, m2: 3, z: 1 }, null, 2));
    comp.onMonacoSideChange('right', JSON.stringify({ a: 20, m1: 2, m2: 3, z: 99 }, null, 2));
    fixture.detectChanges();

    expect(comp.navCounterLabel()).toMatch(/^1 of \d+$/);
    expect(comp.canPrev()).toBe(false);
    expect(comp.canNext()).toBe(true);
    expect(fixture.nativeElement.querySelector('.sort-note')?.textContent).toContain('Keys sorted');

    comp.stepChange(1);
    fixture.detectChanges();
    expect(comp.navCounterLabel()).toMatch(/^2 of \d+$/);
    expect(comp.canPrev()).toBe(true);
  }, 15000);

  it('warns on key collisions and reports N keys renamed in JsonConverter', async () => {
    await TestBed.configureTestingModule({
      imports: [JsonConverter],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(JsonConverter);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.onPanelPaste(JSON.stringify({ user_name: 'A', userName: 'B', order_id: 1 }));
    fixture.detectChanges();

    expect(comp.renamedSummaryLabel()).toContain('keys renamed');
    expect(comp.collisions().length).toBeGreaterThan(0);
    expect(comp.collisionWarningLabel()).toContain('collision');
    expect(fixture.nativeElement.textContent).toContain('collision');
  }, 15000);

  it('renders Command Palette fuzzy highlights, quick actions, and no top-level guide banner', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('main.outlet > app-tool-guide')).toBeNull();

    comp.openCommandPalette();
    comp.paletteQuery.set('sql');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.cmd-palette')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.cmd-hl')?.textContent?.toLowerCase()).toBe('sql');
    expect(fixture.nativeElement.querySelector('.cmd-footer')).toBeTruthy();

    comp.paletteQuery.set('');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Quick Actions');
    expect(fixture.nativeElement.textContent).toContain('Switch to Light Theme');
  }, 15000);

  it('places Diff Viewer view-mode and Compare Rules inside the result panel and wraps UUID options', async () => {
    await TestBed.configureTestingModule({
      imports: [DiffViewerTool, UuidGenerator],
      providers: [provideRouter([])],
    }).compileComponents();

    const diffFixture = TestBed.createComponent(DiffViewerTool);
    diffFixture.detectChanges();
    const diffEl = diffFixture.nativeElement as HTMLElement;
    const topToolbar = diffEl.querySelector('.dt-toolbar-row');
    const resultCard = diffEl.querySelector('.result-card');
    expect(topToolbar?.textContent).not.toContain('IDE Diff');
    expect(topToolbar?.textContent).not.toContain('Compare Rules');
    expect(resultCard?.textContent).toContain('Inline');
    expect(resultCard?.textContent).toContain('Split');
    expect(resultCard?.textContent).toContain('IDE Diff');
    expect(resultCard?.textContent).toContain('Compare Rules');
    expect(resultCard?.querySelector('.diff-rules-drawer')).toBeNull();

    (resultCard?.querySelector('.diff-rules-btn') as HTMLButtonElement).click();
    diffFixture.detectChanges();
    expect(resultCard?.querySelector('.diff-rules-drawer')).toBeTruthy();

    const uuidFixture = TestBed.createComponent(UuidGenerator);
    uuidFixture.detectChanges();
    const uuidEl = uuidFixture.nativeElement as HTMLElement;
    expect(uuidEl.querySelector('.dt-toolbar-row .uuid-format-row')).toBeTruthy();
    expect(uuidEl.querySelector('.dt-toolbar-row .dt-toolbar-more')?.textContent).toContain('Inspector & Format');
  });
});
