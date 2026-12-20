import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CssStudioTool } from '../css-studio/css-studio';
import { buildZipArchive } from '../shared/zip.util';
import {
  applyTokensToSvg,
  buildDefaultTokenBindings,
  generateDesignSystemPackage,
  looksLikeDesignTokenPayload,
  parseIncomingDesignTokens,
} from './svg-design-system.util';
import { SvgOptimizerTool } from './svg-optimizer';
import {
  BLANK_SVG_DOC_TEMPLATE,
  computeElementBBox,
  createShapeElement,
  parseSvgForEditor,
  resizeElementToBBox,
  serializeEditorDocument,
  translateElement,
  translatePathD,
} from './svg-editor.util';
import {
  BLOATED_FIGMA_SVG,
  buildSvgCssSnippets,
  buildSvgSprite,
  compactPathData,
  normalizeHexColor,
  optimizeSvg,
  SAMPLE_SVG,
  svgToAngularComponent,
  svgToReactTsx,
  svgToVueSfc,
  UNSAFE_XSS_SVG,
} from './svg-optimizer.util';

describe('SVG Optimizer & Studio Engine', () => {
  it('optimizes bloated Figma/Inkscape SVGs by stripping unused defs, hidden nodes, vendor attrs, and empty groups', () => {
    const res = optimizeSvg(BLOATED_FIGMA_SVG);
    expect(res.afterBytes).toBeLessThan(res.beforeBytes);
    expect(res.savedPercent).toBeGreaterThan(25);
    expect(res.optimized).not.toContain('unusedGrad');
    expect(res.optimized).toContain('bgGrad');
    expect(res.optimized).not.toContain('empty-layer');
    expect(res.optimized).not.toContain('display="none"');
    expect(res.optimized).not.toContain('inkscape:');
    expect(res.optimized).not.toContain('xmlns:xlink');
    expect(res.optimized).not.toContain('<metadata>');
    expect(res.optimized).toContain('#fff');
    expect(res.stats.defsRemoved).toBe(1);
    expect(res.stats.hiddenRemoved).toBe(1);
    expect(res.stats.groupsCollapsed).toBeGreaterThanOrEqual(2);
    expect(res.gzipEstimatedBytes).toBeGreaterThan(0);
    expect(res.gzipEstimatedBytes).toBeLessThanOrEqual(res.afterBytes);
  });

  it('compacts path data, converts basic shapes to paths, and preserves decimal rounding', () => {
    const pathRes = compactPathData('M 10.0000 20.0000 L 30.0000 40.0000 L 50.0000 -10.5000 Z', 2, true);
    expect(pathRes.d).toBe('M10 20 30 40 50-10.5Z');
    expect(pathRes.commandCount).toBe(4);

    const shapeSvg = `<svg viewBox="0 0 24 24"><rect x="2" y="3" width="10" height="8" fill="#ffffff"/><line x1="0" y1="0" x2="24" y2="24" stroke="#ff0000"/></svg>`;
    const res = optimizeSvg(shapeSvg, { convertShapesToPath: true });
    expect(res.stats.shapesConverted).toBe(2);
    expect(res.optimized).not.toContain('<rect');
    expect(res.optimized).not.toContain('<line');
    expect(res.optimized).toContain('fill="#fff"');
    expect(res.optimized).toContain('stroke="red"');
  });

  it('supports color shortening, color remapping, currentColor, responsive viewBox, and prettify mode', () => {
    expect(normalizeHexColor('#ffffff', true)).toEqual({ color: '#fff', changed: true });
    expect(normalizeHexColor('#ff0000', true)).toEqual({ color: 'red', changed: true });

    const iconRes = optimizeSvg(SAMPLE_SVG, {
      convertToCurrentColor: true,
      responsiveViewBox: true,
    });
    expect(iconRes.optimized).toContain('fill="currentColor"');
    expect(iconRes.optimized).toContain('stroke="currentColor"');
    expect(iconRes.optimized).not.toContain('width="64"');
    expect(iconRes.optimized).not.toContain('height="64"');
    expect(iconRes.optimized).toContain('viewBox="0 0 64 64"');

    const remapped = optimizeSvg(SAMPLE_SVG, {
      colorMap: { '#6366f1': '#10b981' },
    });
    expect(remapped.optimized).toContain('#10b981');

    const pretty = optimizeSvg(SAMPLE_SVG, { prettify: true, preserveTitleDesc: true });
    expect(pretty.optimized).toContain('\n  <title>Shield Logo</title>');
  });

  it('derives viewBox from numeric width/height when responsiveViewBox is enabled and strips unsafe XSS vectors', () => {
    const noVb = `<svg width="48px" height="48px"><circle cx="24" cy="24" r="12" fill="#0000ff"/></svg>`;
    const resp = optimizeSvg(noVb, { responsiveViewBox: true });
    expect(resp.optimized).toContain('viewBox="0 0 48 48"');
    expect(resp.optimized).not.toContain('width=');
    expect(resp.optimized).toContain('fill="blue"');

    const xss = optimizeSvg(UNSAFE_XSS_SVG, { sanitizeXss: true });
    expect(xss.optimized).not.toContain('<script');
    expect(xss.optimized).not.toContain('<foreignObject');
    expect(xss.optimized).not.toContain('onload=');
    expect(xss.optimized).not.toContain('javascript:');
    expect(xss.stats.securityIssuesFixed).toBeGreaterThanOrEqual(4);
    expect(xss.warnings.some(w => w.level === 'security')).toBe(true);
  });

  it('generates CSS, React TSX, Angular, Vue 3 snippets and bundles multi-icon SVG sprites cleanly', () => {
    const res = optimizeSvg(SAMPLE_SVG);
    const css = buildSvgCssSnippets(res);
    expect(css.cssBackground).toContain('background-image: url("data:image/svg+xml');
    expect(css.cssMask).toContain('mask: url("data:image/svg+xml');

    const tsx = svgToReactTsx(res.optimized, 'ShieldLogo');
    expect(tsx).toContain('export function ShieldLogo(props: SVGProps<SVGSVGElement>)');
    expect(tsx).toContain('strokeWidth="4"');
    expect(tsx).toContain('{...props}');

    const ng = svgToAngularComponent(res.optimized, 'app-shield-logo', 'ShieldLogoComponent');
    expect(ng).toContain("selector: 'app-shield-logo'");
    expect(ng).toContain('export class ShieldLogoComponent');

    const vue = svgToVueSfc(res.optimized);
    expect(vue).toContain('<template>');
    expect(vue).toContain('<script setup lang="ts">');

    const sprite = buildSvgSprite([
      { id: 'shield', name: 'shield.svg', rawSvg: SAMPLE_SVG },
      { id: 'shield', name: 'shield-copy.svg', rawSvg: BLOATED_FIGMA_SVG },
    ]);
    expect(sprite.items.length).toBe(2);
    expect(sprite.spriteSvg).toContain('<symbol id="shield"');
    expect(sprite.spriteSvg).toContain('<symbol id="shield-2"');
    expect(sprite.usageSnippet).toContain('<use href="#shield" />');
  });

  it('parses, translates, resizes, creates, and serializes SVG elements for Visual SVG Editor', () => {
    const doc = parseSvgForEditor(BLANK_SVG_DOC_TEMPLATE);
    expect(doc.viewBox).toEqual({ x: 0, y: 0, width: 128, height: 128 });
    expect(doc.elements.length).toBe(3);

    const rect = doc.elements[0];
    expect(rect.tag).toBe('rect');
    expect(computeElementBBox(rect)).toEqual({ x: 16, y: 16, width: 96, height: 96 });

    const movedRect = translateElement(rect, 10, -4);
    expect(movedRect.attrs['x']).toBe('26');
    expect(movedRect.attrs['y']).toBe('12');

    const resizedRect = resizeElementToBBox(movedRect, { x: 20, y: 20, width: 60, height: 50 });
    expect(resizedRect.attrs['width']).toBe('60');
    expect(resizedRect.attrs['height']).toBe('50');

    expect(translatePathD('M10 20 L30 40 Z', 5, -5)).toBe('M15 15 L35 35 Z');

    const star = createShapeElement(
      'star',
      { x: 10, y: 10, width: 40, height: 40 },
      { fill: '#f59e0b', stroke: '#000', strokeWidth: 2, starPoints: 5 },
      99
    );
    expect(star.tag).toBe('polygon');
    expect(star.attrs['fill']).toBe('#f59e0b');

    const serialized = serializeEditorDocument({ ...doc, elements: [resizedRect, star] });
    expect(serialized).toContain('viewBox="0 0 128 128"');
    expect(serialized).toContain('<polygon');
  });

  it('renders SvgOptimizerTool editor mode with shape insertion, undo/redo, duplicate, and optimize handoff', async () => {
    await TestBed.configureTestingModule({
      imports: [SvgOptimizerTool],
    }).compileComponents();

    const fixture = TestBed.createComponent(SvgOptimizerTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.switchMode('editor');
    fixture.detectChanges();

    const initialCount = comp.editorDoc().elements.length;
    comp.addQuickShape('star');
    fixture.detectChanges();
    expect(comp.editorDoc().elements.length).toBe(initialCount + 1);
    expect(comp.selectedElement()?.tag).toBe('polygon');

    comp.duplicateSelected();
    expect(comp.editorDoc().elements.length).toBe(initialCount + 2);

    comp.undoEditor();
    expect(comp.editorDoc().elements.length).toBe(initialCount + 1);

    comp.redoEditor();
    expect(comp.editorDoc().elements.length).toBe(initialCount + 2);

    comp.optimizeAndOpenStudio();
    expect(comp.mode()).toBe('single');
    expect(comp.optimized()).toContain('<polygon');
  });

  it('supports alignment actions and right-click context menus across editor, preview, and batch rows', async () => {
    await TestBed.configureTestingModule({
      imports: [SvgOptimizerTool],
    }).compileComponents();

    const fixture = TestBed.createComponent(SvgOptimizerTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.switchMode('editor');
    comp.addQuickShape('rect');
    const firstEl = comp.selectedElement()!;
    comp.alignSelected('center-x');
    comp.alignSelected('center-y');
    expect(comp.selectedBox()!.x).toBeGreaterThan(0);

    // Element context menu
    const mouseEv = new MouseEvent('contextmenu', { clientX: 120, clientY: 140, cancelable: true });
    comp.openElementContextMenu(mouseEv, firstEl);
    expect(mouseEv.defaultPrevented).toBe(true);
    expect(document.body.textContent).toContain('Duplicate Shape');
    expect(document.body.textContent).toContain('Quick Fill Color');

    // Artboard context menu
    comp.openArtboardContextMenu(new MouseEvent('contextmenu', { clientX: 80, clientY: 90, cancelable: true }));
    expect(document.body.textContent).toContain('Insert Shape Here');

    // Optimizer Preview context menu
    comp.loadSample('shield');
    fixture.detectChanges();
    comp.openPreviewContextMenu(new MouseEvent('contextmenu', { clientX: 200, clientY: 120, cancelable: true }));
    expect(document.body.textContent).toContain('Copy Framework Snippet');
    expect(document.body.textContent).toContain('Download Raster PNG');

    // Batch context menu
    comp.loadBatchDemo();
    fixture.detectChanges();
    comp.openBatchContextMenu(new MouseEvent('contextmenu', { clientX: 60, clientY: 60, cancelable: true }), 0);
    expect(document.body.textContent).toContain('Copy <use> Snippet');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  });

  it('builds themeable Dark/Light CSS token libraries, React/Angular exports, ZIPs, and accepts CSS Studio token handoff', async () => {
    const cssTokens = `:root {\n  --icon-primary: #4f46e5;\n  --icon-accent: #06b6d4;\n}\nhtml.dark-theme {\n  --icon-primary: #a5b4fc;\n  --icon-accent: #67e8f9;\n}`;
    expect(looksLikeDesignTokenPayload(cssTokens)).toBe(true);
    const parsed = parseIncomingDesignTokens(cssTokens);
    expect(parsed.light['--icon-primary']).toBe('#4f46e5');
    expect(parsed.dark['--icon-primary']).toBe('#a5b4fc');

    const opt = optimizeSvg(SAMPLE_SVG);
    const bindings = buildDefaultTokenBindings(opt.colors, parsed);
    expect(bindings.length).toBeGreaterThan(0);
    expect(bindings[0].tokenName).toBe('--icon-primary');

    const tokenized = applyTokensToSvg(opt.optimized, bindings, 'var');
    expect(tokenized).toContain('var(--icon-primary');

    const pkg = generateDesignSystemPackage(
      [
        { id: 'shield-logo', rawSvg: SAMPLE_SVG },
        { id: 'analytics-spark', rawSvg: BLOATED_FIGMA_SVG },
      ],
      bindings,
      {},
      { libraryName: 'acme-icons' }
    );
    expect(pkg.icons.length).toBe(2);
    expect(pkg.files.map(f => f.path)).toEqual([
      'tokens.css',
      'icons.react.tsx',
      'icons.angular.ts',
      'tokens.json',
      'icons-sprite.svg',
      'preview.html',
    ]);
    const reactCode = pkg.files.find(f => f.path === 'icons.react.tsx')!.content;
    const ngCode = pkg.files.find(f => f.path === 'icons.angular.ts')!.content;
    expect(reactCode).toContain('export type AcmeIconsName');
    expect(ngCode).toContain('export class DsIconComponent');
    const zipBytes = buildZipArchive(pkg.files);
    expect(zipBytes[0]).toBe(0x50); // 'P'
    expect(zipBytes[1]).toBe(0x4b); // 'K'

    await TestBed.configureTestingModule({
      imports: [CssStudioTool, SvgOptimizerTool],
      providers: [provideRouter([{ path: 'svg-optimizer', component: SvgOptimizerTool }])],
    }).compileComponents();

    const cssFixture = TestBed.createComponent(CssStudioTool);
    const cssComp = cssFixture.componentInstance;
    cssFixture.detectChanges();
    expect(cssComp.activeOutput()).toContain(':root');
    expect(cssComp.activeOutput()).toContain('html.dark-theme');
    cssComp.sendTokensToSvgStudio();

    const svgFixture = TestBed.createComponent(SvgOptimizerTool);
    const svgComp = svgFixture.componentInstance;
    svgFixture.detectChanges();
    expect(svgComp.mode()).toBe('library');
    expect(svgComp.importedTokens()?.light['--icon-primary']).toBe('#6366f1');
    expect(svgComp.designSystemPkg().icons.length).toBeGreaterThanOrEqual(2);
    expect(svgComp.resolvedTokenBindings()[0].lightHex).toBe('#6366f1');

    // Regression: deselecting editor element must not recurse infinitely
    svgComp.selectEditorElement('el-1');
    expect(svgComp.selectedElId()).toBe('el-1');
    svgComp.selectEditorElement(null);
    expect(svgComp.selectedElId()).toBeNull();
    expect(svgComp.selectedElIds()).toEqual([]);
  });
});
