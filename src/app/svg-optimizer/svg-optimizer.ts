import { ChangeDetectionStrategy, Component, computed, ElementRef, HostListener, inject, OnInit, signal, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { ContextMenuItem, ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { OutputCopyVariant } from '../shared/output-actions';
import { ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { downloadZipBundle } from '../shared/zip.util';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import {
  buildDefaultTokenBindings,
  DesignTokenBinding,
  expandHex6,
  generateDesignSystemPackage,
  ImportedTokenSet,
  looksLikeDesignTokenPayload,
  parseIncomingDesignTokens,
} from './svg-design-system.util';
import {
  BLANK_SVG_DOC_TEMPLATE,
  computeElementBBox,
  createShapeElement,
  EDITOR_ARTBOARD_PRESETS,
  parseSvgForEditor,
  ResizeHandle,
  rotateElementTo,
  resizeElementToBBox,
  serializeEditorDocument,
  SvgBBox,
  SvgDrawTool,
  SvgEditorDocument,
  SvgEditorElement,
  translateElement,
} from './svg-editor.util';
import {
  BLOATED_FIGMA_SVG,
  buildSvgCssSnippets,
  buildSvgSprite,
  optimizeSvg,
  SAMPLE_SVG,
  SVG_OPTIMIZE_PRESETS,
  SvgOptimizeOptions,
  SvgColorToken,
  SvgPresetId,
  SvgSpriteItemInput,
  svgToAngularComponent,
  svgToReactTsx,
  svgToVueSfc,
  UNSAFE_XSS_SVG,
} from './svg-optimizer.util';

const NAMED_TO_HEX: Record<string, string> = {
  red: '#ff0000',
  blue: '#0000ff',
  green: '#008000',
  gray: '#808080',
  navy: '#000080',
  teal: '#008080',
  maroon: '#800000',
  purple: '#800080',
  silver: '#c0c0c0',
  orange: '#ffa500',
  gold: '#ffd700',
  pink: '#ffc0cb',
  white: '#ffffff',
  black: '#000000',
  indigo: '#4b0082',
  cyan: '#00ffff',
  lime: '#00ff00',
};

interface DragSession {
  kind: 'move' | 'resize' | 'draw' | 'freehand';
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  origEl?: SvgEditorElement;
  origEls?: SvgEditorElement[];
  origBox?: SvgBBox;
  handle?: ResizeHandle;
  freePoints?: { x: number; y: number }[];
}

@Component({
  selector: 'app-svg-optimizer',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  templateUrl: './svg-optimizer.html',
  styleUrl: './svg-optimizer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SvgOptimizerTool implements OnInit {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly handoff = inject(ToolHandoffService);

  @ViewChild('editorOverlay') editorOverlayRef?: ElementRef<SVGSVGElement>;

  readonly mode = signal<'single' | 'editor' | 'batch' | 'library'>('single');
  readonly rightTab = signal<'visual' | 'code' | 'codegen'>('visual');
  readonly codegenTarget = signal<'css' | 'react' | 'angular' | 'vue'>('css');
  readonly compareMode = signal<'side' | 'split' | 'after'>('side');
  readonly canvasBg = signal<'checker' | 'dark' | 'light'>('checker');
  readonly zoom = signal<1 | 2 | 4>(1);
  readonly showBounds = signal(false);
  readonly splitPercent = signal(50);
  readonly componentName = signal('SvgIcon');

  readonly svgInput = signal('');
  readonly activePreset = signal<SvgPresetId | 'custom'>('strict-minify');
  readonly opts = signal<SvgOptimizeOptions>({ ...SVG_OPTIMIZE_PRESETS['strict-minify'].options });
  readonly colorMap = signal<Record<string, string>>({});

  readonly batchItems = signal<SvgSpriteItemInput[]>([]);
  readonly spriteOutputTab = signal<'sprite' | 'usage'>('sprite');

  // Design Token & Icon Library Studio state
  readonly libraryName = signal('design-icons');
  readonly libraryFileTab = signal<'tokens.css' | 'icons.react.tsx' | 'icons.angular.ts' | 'tokens.json' | 'icons-sprite.svg' | 'preview.html'>('tokens.css');
  readonly libraryPreviewSize = signal<16 | 24 | 36>(24);
  readonly importedTokens = signal<ImportedTokenSet | null>(null);
  readonly tokenOverrides = signal<Record<string, Partial<DesignTokenBinding>>>({});
  readonly tokenImportOpen = signal(false);
  readonly tokenImportRaw = signal('');

  // Visual SVG Editor state
  readonly drawTool = signal<SvgDrawTool>('select');
  readonly selectedElId = signal<string | null>(null);
  readonly selectedElIds = signal<string[]>([]);
  readonly editorSnap = signal<number>(2);
  readonly showEditorGrid = signal<boolean>(true);
  readonly editorZoom = signal<number>(1);
  readonly editorImportError = signal('');
  readonly editorDraftAvailable = signal(false);
  readonly editorLayerSearch = signal('');
  readonly renamingLayerId = signal<string | null>(null);
  readonly defaultFill = signal<string>('#6366f1');
  readonly defaultStroke = signal<string>('#0f172a');
  readonly defaultStrokeWidth = signal<number>(2);
  readonly starPoints = signal<number>(5);
  readonly editorCopied = signal<boolean>(false);

  private readonly undoStack = signal<string[]>([]);
  private readonly redoStack = signal<string[]>([]);
  readonly dragPreviewBox = signal<SvgBBox | null>(null);
  readonly freehandPreviewD = signal<string>('');
  private dragSession: DragSession | null = null;
  private editorDraftTimer: ReturnType<typeof setTimeout> | null = null;
  private nextShapeSeq = 100;

  readonly pngSizes = [16, 32, 64, 128, 512];
  readonly quickSwatches = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#ffffff', '#0f172a'];
  readonly artboardPresets = EDITOR_ARTBOARD_PRESETS;
  readonly presetList = (Object.keys(SVG_OPTIMIZE_PRESETS) as SvgPresetId[]).map(id => ({
    id,
    ...SVG_OPTIMIZE_PRESETS[id],
  }));
  readonly activePresetSummary = computed(() => {
    const id = this.activePreset();
    return id === 'custom'
      ? 'Custom combination of AST passes enabled in Options.'
      : SVG_OPTIMIZE_PRESETS[id].summary;
  });
  readonly editorTools: { id: SvgDrawTool; label: string; icon: string; shortcut: string }[] = [
    { id: 'select', label: 'Select / Move', icon: 'near_me', shortcut: 'V' },
    { id: 'rect', label: 'Rectangle', icon: 'crop_square', shortcut: 'R' },
    { id: 'circle', label: 'Circle', icon: 'radio_button_unchecked', shortcut: 'C' },
    { id: 'ellipse', label: 'Ellipse', icon: 'panorama_fish_eye', shortcut: 'E' },
    { id: 'line', label: 'Line', icon: 'horizontal_rule', shortcut: 'L' },
    { id: 'polygon', label: 'Polygon', icon: 'hexagon', shortcut: 'G' },
    { id: 'star', label: 'Star', icon: 'star_border', shortcut: 'S' },
    { id: 'path', label: 'Freehand Pen', icon: 'gesture', shortcut: 'P' },
    { id: 'text', label: 'Text', icon: 'title', shortcut: 'T' },
  ];

  readonly res = computed(() => {
    const raw = this.svgInput().trim();
    if (!raw) return { data: null, error: '' };
    try {
      return {
        data: optimizeSvg(raw, {
          ...this.opts(),
          colorMap: this.colorMap(),
        }),
        error: '',
      };
    } catch (e: unknown) {
      return { data: null, error: e instanceof Error ? e.message : 'Invalid SVG input' };
    }
  });

  readonly optimized = computed(() => this.res().data?.optimized ?? '');
  readonly rawDataUri = computed(() => {
    const raw = this.svgInput().trim();
    return raw ? `data:image/svg+xml;utf8,${encodeURIComponent(raw)}` : '';
  });
  readonly hasColorOverrides = computed(() => Object.keys(this.colorMap()).length > 0);

  readonly editorDoc = computed<SvgEditorDocument>(() => {
    const raw = this.svgInput().trim() || BLANK_SVG_DOC_TEMPLATE;
    try {
      return parseSvgForEditor(raw);
    } catch {
      return parseSvgForEditor(BLANK_SVG_DOC_TEMPLATE);
    }
  });

  readonly editorViewBoxStr = computed(() => {
    const vb = this.editorDoc().viewBox;
    return `${vb.x} ${vb.y} ${vb.width} ${vb.height}`;
  });

  readonly editorPreviewDataUri = computed(() => {
    const xml = serializeEditorDocument(this.editorDoc());
    return `data:image/svg+xml;utf8,${encodeURIComponent(xml)}`;
  });

  readonly editorBoxes = computed(() =>
    this.editorDoc().elements.map(el => ({
      el,
      box: computeElementBBox(el),
    }))
  );

  readonly selectedElement = computed(() => {
    const id = this.selectedElId();
    if (!id) return null;
    return this.editorDoc().elements.find(el => el.id === id) ?? null;
  });
  readonly selectedElements = computed(() => {
    const ids = new Set(this.selectedElIds());
    return this.editorDoc().elements.filter(el => ids.has(el.id));
  });

  readonly selectedBox = computed(() => {
    const boxes = this.editorDoc().elements.filter(el => this.selectedElIds().includes(el.id)).map(computeElementBBox);
    if (boxes.length === 0) {
      const el = this.selectedElement();
      return el ? computeElementBBox(el) : null;
    }
    const x = Math.min(...boxes.map(box => box.x));
    const y = Math.min(...boxes.map(box => box.y));
    const right = Math.max(...boxes.map(box => box.x + box.width));
    const bottom = Math.max(...boxes.map(box => box.y + box.height));
    return { x, y, width: right - x, height: bottom - y };
  });
  readonly selectedRotation = computed(() => {
    const transform = this.selectedElement()?.attrs['transform'] ?? '';
    const match = /rotate\(\s*([-+]?\d*\.?\d+)/.exec(transform);
    return match ? Number(match[1]) : 0;
  });

  readonly canUndo = computed(() => this.undoStack().length > 0);
  readonly canRedo = computed(() => this.redoStack().length > 0);

  isEditorSelected(id: string): boolean {
    return this.selectedElIds().includes(id) || this.selectedElId() === id;
  }

  selectEditorElement(id: string | null, additive = false): void {
    if (id === null) {
      this.selectEditorElement(null);
      this.selectedElIds.set([]);
      return;
    }
    const current = this.selectedElIds();
    const next = additive
      ? current.includes(id) ? current.filter(item => item !== id) : [...current, id]
      : [id];
    this.selectedElIds.set(next);
    this.selectedElId.set(next.at(-1) ?? null);
  }

  groupSelected(): void {
    const chosen = this.selectedElements();
    if (chosen.length < 2) return;
    const doc = this.editorDoc();
    const ordered = doc.elements.filter(el => chosen.some(item => item.id === el.id));
    const wrapper = serializeEditorDocument({ ...doc, rawDefs: '', elements: ordered });
    const rawInner = wrapper.replace(/^<svg\b[^>]*>\s*/, '').replace(/\s*<\/svg>\s*$/, '');
    const id = `g-${this.nextShapeSeq++}`;
    const group: SvgEditorElement = {
      id, tag: 'g', label: `Group ${this.nextShapeSeq - 1}`,
      attrs: { id, 'data-name': `Group ${this.nextShapeSeq - 1}`, transform: 'translate(0, 0)' },
      rawInner, visible: ordered.some(el => el.visible),
    };
    const first = Math.min(...ordered.map(el => doc.elements.findIndex(item => item.id === el.id)));
    const insertion = doc.elements.slice(0, first).filter(el => !chosen.some(item => item.id === el.id)).length;
    const elements = doc.elements.filter(el => !chosen.some(item => item.id === el.id));
    elements.splice(insertion, 0, group);
    this.commitEditorDoc({ ...doc, elements }, true);
    this.selectEditorElement(group.id);
  }

  ungroupSelected(): void {
    const group = this.selectedElement();
    if (!group || group.tag !== 'g' || !group.rawInner) return;
    const doc = this.editorDoc();
    const parsed = parseSvgForEditor(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${doc.viewBox.x} ${doc.viewBox.y} ${doc.viewBox.width} ${doc.viewBox.height}">${group.rawInner}</svg>`);
    const match = /translate\(\s*([-+]?\d*\.?\d+)(?:[ ,]+([-+]?\d*\.?\d+))?\s*\)/.exec(group.attrs['transform'] ?? '');
    const dx = match ? Number(match[1]) : 0;
    const dy = match ? Number(match[2] ?? 0) : 0;
    const children = parsed.elements.map(el => translateElement(el, dx, dy));
    const index = doc.elements.findIndex(el => el.id === group.id);
    const elements = doc.elements.filter(el => el.id !== group.id);
    elements.splice(Math.max(0, index), 0, ...children);
    this.commitEditorDoc({ ...doc, elements }, true);
    this.selectedElIds.set(children.map(el => el.id));
    this.selectedElId.set(children.at(-1)?.id ?? null);
  }

  readonly codegenSnippet = computed(() => {
    const opt = this.res().data;
    if (!opt) return '';
    const cleanName = (this.componentName().trim().replace(/[^a-zA-Z0-9]/g, '') || 'SvgIcon').replace(/^[^a-zA-Z]+/, 'SvgIcon');
    const kebab = cleanName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    switch (this.codegenTarget()) {
      case 'css': {
        const css = buildSvgCssSnippets(opt);
        return `/* Smaller URI format: ${css.smallerVariant.toUpperCase()} */\n${css.cssBackground}\n\n${css.cssMask}`;
      }
      case 'react':
        return svgToReactTsx(opt.optimized, cleanName);
      case 'angular':
        return svgToAngularComponent(opt.optimized, `app-${kebab}`, `${cleanName}Component`);
      case 'vue':
        return svgToVueSfc(opt.optimized);
    }
  });

  readonly activeTabOutput = computed(() => {
    if (this.rightTab() === 'codegen') return this.codegenSnippet();
    return this.optimized();
  });

  readonly activeTabDownloadFilename = computed(() => {
    if (this.rightTab() === 'codegen') {
      const t = this.codegenTarget();
      if (t === 'css') return 'svg-icon.css';
      if (t === 'react') return `${this.componentName() || 'SvgIcon'}.tsx`;
      if (t === 'angular') return `${this.componentName() || 'svg-icon'}.component.ts`;
      return `${this.componentName() || 'SvgIcon'}.vue`;
    }
    return 'optimized.svg';
  });

  readonly copyVariants: OutputCopyVariant[] = [
    { id: 'utf8-uri', label: 'Copy UTF-8 Data URI', icon: 'link', action: () => void copyToClipboard(this.res().data?.dataUri ?? '') },
    { id: 'b64-uri', label: 'Copy Base64 Data URI', icon: 'data_object', action: () => void copyToClipboard(this.res().data?.base64DataUri ?? '') },
    { id: 'react-tsx', label: 'Copy React TSX', icon: 'code', action: () => void copyToClipboard(this.optimized() ? svgToReactTsx(this.optimized(), this.componentName() || 'SvgIcon') : '') },
  ];

  readonly spriteResult = computed(() => {
    const items = this.batchItems();
    if (items.length === 0) return null;
    return buildSvgSprite(items, { ...this.opts(), prettify: false });
  });

  readonly libraryInputList = computed<ReadonlyArray<{ id: string; rawSvg: string }>>(() => {
    const batch = this.batchItems();
    if (batch.length > 0) {
      return batch.map(b => ({ id: b.id || b.name, rawSvg: b.rawSvg }));
    }
    const raw = this.svgInput().trim();
    if (!raw) return [];
    const slug = (this.componentName() || 'svg-icon')
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-') || 'svg-icon';
    return [{ id: slug, rawSvg: raw }];
  });

  readonly discoveredLibraryColors = computed<SvgColorToken[]>(() => {
    const map = new Map<string, SvgColorToken>();
    const collect = (svg: string) => {
      try {
        const res = optimizeSvg(svg, { ...this.opts(), prettify: false });
        for (const c of res.colors) {
          const hex = expandHex6(c.normalized || c.color);
          if (!/^#[0-9a-f]{6}$/i.test(hex)) continue;
          const prev = map.get(hex);
          if (prev) {
            prev.count += c.count;
          } else {
            map.set(hex, { ...c, normalized: hex });
          }
        }
      } catch {
        // Ignore invalid SVG
      }
    };
    for (const item of this.libraryInputList()) {
      collect(item.rawSvg);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  });

  readonly resolvedTokenBindings = computed<DesignTokenBinding[]>(() => {
    const base = buildDefaultTokenBindings(this.discoveredLibraryColors(), this.importedTokens());
    const overrides = this.tokenOverrides();
    return base.map(tok => {
      const ov = overrides[tok.sourceHex];
      return ov ? { ...tok, ...ov } : tok;
    });
  });

  readonly designSystemPkg = computed(() =>
    generateDesignSystemPackage(
      this.libraryInputList(),
      this.resolvedTokenBindings(),
      this.opts(),
      {
        libraryName: this.libraryName(),
        gradientCss: this.importedTokens()?.gradientCss,
        shadowCss: this.importedTokens()?.shadowCss,
      }
    )
  );

  readonly activeLibraryFile = computed(() =>
    this.designSystemPkg().files.find(f => f.path === this.libraryFileTab()) ??
    this.designSystemPkg().files[0]
  );

  ngOnInit(): void {
    if (typeof localStorage !== 'undefined') {
      this.editorDraftAvailable.set(Boolean(localStorage.getItem('dev-tools.svg-editor.draft.v1')));
    }
    const initMode = this.route?.snapshot.data?.['initialMode'] ?? this.route?.snapshot.queryParamMap?.get('mode');
    const handed = this.handoff.consume('svg-optimizer') ?? this.handoff.consume('svg-editor');
    if (initMode === 'editor') {
      this.mode.set('editor');
      this.svgInput.set(handed && handed.trim() ? handed : BLANK_SVG_DOC_TEMPLATE);
    } else if (initMode === 'library') {
      this.mode.set('library');
      if (handed && looksLikeDesignTokenPayload(handed)) {
        this.importedTokens.set(parseIncomingDesignTokens(handed));
      } else if (handed && handed.trim()) {
        this.svgInput.set(handed);
      }
      if (!this.svgInput().trim() && this.batchItems().length === 0) {
        this.loadBatchDemo();
      }
    } else if (handed !== null && handed.trim()) {
      if (looksLikeDesignTokenPayload(handed)) {
        this.importedTokens.set(parseIncomingDesignTokens(handed));
        if (!this.svgInput().trim()) this.loadSample('figma');
        if (this.batchItems().length === 0) this.loadBatchDemo();
        this.mode.set('library');
      } else {
        this.svgInput.set(handed);
      }
    } else if (shouldAutoLoadExample('svg-optimizer')) {
      this.loadSample('figma');
    }
  }

  switchMode(next: 'single' | 'editor' | 'batch' | 'library'): void {
    if (next === 'editor' && !this.svgInput().trim()) {
      this.svgInput.set(BLANK_SVG_DOC_TEMPLATE);
    }
    this.mode.set(next);
  }

  loadSample(kind: 'shield' | 'figma' | 'xss' | 'blank' = 'shield'): void {
    this.colorMap.set({});
    this.selectEditorElement(null);
    if (kind === 'figma') this.svgInput.set(BLOATED_FIGMA_SVG);
    else if (kind === 'xss') this.svgInput.set(UNSAFE_XSS_SVG);
    else if (kind === 'blank') this.svgInput.set(BLANK_SVG_DOC_TEMPLATE);
    else this.svgInput.set(SAMPLE_SVG);
  }

  applyPreset(id: SvgPresetId): void {
    this.activePreset.set(id);
    this.opts.set({ ...SVG_OPTIMIZE_PRESETS[id].options });
  }

  toggleOpt(key: keyof SvgOptimizeOptions): void {
    this.activePreset.set('custom');
    this.opts.update(cur => {
      const currentVal = key === 'preserveTitleDesc' || key === 'convertShapesToPath' || key === 'convertToCurrentColor' || key === 'responsiveViewBox' || key === 'prettify'
        ? cur[key] === true
        : cur[key] !== false;
      const next = { ...cur, [key]: !currentVal };
      if (key === 'stripComments') {
        next.stripXmlDeclaration = !currentVal;
      }
      return next;
    });
  }

  setPrecision(val: number): void {
    this.activePreset.set('custom');
    const clamped = Number.isFinite(val) ? Math.min(5, Math.max(0, Math.round(val))) : 2;
    this.opts.update(cur => ({ ...cur, precision: clamped }));
  }

  resolvePickerHex(color: string): string {
    const c = (color || '').trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(c)) return c;
    if (/^#[0-9a-f]{3}$/.test(c)) return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`;
    return NAMED_TO_HEX[c] ?? '#6366f1';
  }

  remapColor(originalNormalized: string, nextColor: string): void {
    this.colorMap.update(cur => ({ ...cur, [originalNormalized]: nextColor }));
  }

  resetColors(): void {
    this.colorMap.set({});
  }

  downloadPng(size: number): void {
    const d = this.res().data;
    if (!d || typeof document === 'undefined') return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, size, size);
      canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `icon-${size}px.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, 'image/png');
    };
    img.src = d.dataUri;
  }

  // ==================== VISUAL SVG EDITOR ====================

  private pushUndoSnapshot(): void {
    const current = this.svgInput().trim() || BLANK_SVG_DOC_TEMPLATE;
    this.undoStack.update(stack => [...stack.slice(-29), current]);
    this.redoStack.set([]);
  }

  private commitEditorDoc(doc: SvgEditorDocument, pushHistory = true): void {
    if (pushHistory) this.pushUndoSnapshot();
    this.svgInput.set(serializeEditorDocument(doc));
    this.scheduleEditorDraftSave();
  }

  private scheduleEditorDraftSave(): void {
    if (typeof localStorage === 'undefined') return;
    if (this.editorDraftTimer) clearTimeout(this.editorDraftTimer);
    this.editorDraftTimer = setTimeout(() => {
      try {
        localStorage.setItem('dev-tools.svg-editor.draft.v1', this.svgInput());
        this.editorDraftAvailable.set(true);
      } catch {
        // Keep editing available if browser storage is blocked or full.
      }
    }, 350);
  }

  restoreEditorDraft(): void {
    if (typeof localStorage === 'undefined') return;
    let draft: string | null = null;
    try { draft = localStorage.getItem('dev-tools.svg-editor.draft.v1'); } catch { return; }
    if (!draft) return;
    try {
      parseSvgForEditor(draft);
      this.pushUndoSnapshot();
      this.svgInput.set(draft);
      this.selectEditorElement(null);
      this.mode.set('editor');
      this.editorImportError.set('');
    } catch {
      this.editorImportError.set('The saved SVG draft is invalid and could not be restored.');
    }
  }

  discardEditorDraft(): void {
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem('dev-tools.svg-editor.draft.v1'); } catch { /* Storage may be unavailable. */ }
    this.editorDraftAvailable.set(false);
  }

  filteredEditorLayers(): SvgEditorElement[] {
    const query = this.editorLayerSearch().trim().toLowerCase();
    return this.editorDoc().elements.filter(el => !query || el.label.toLowerCase().includes(query) || el.tag.toLowerCase().includes(query));
  }

  renameLayer(id: string, label: string): void {
    const trimmed = label.trim();
    this.renamingLayerId.set(null);
    if (!trimmed) return;
    const doc = this.editorDoc();
    this.commitEditorDoc({
      ...doc,
      elements: doc.elements.map(el => el.id === id ? { ...el, label: trimmed, attrs: { ...el.attrs, 'data-name': trimmed } } : el),
    }, true);
  }

  undoEditor(): void {
    const stack = this.undoStack();
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1];
    this.redoStack.update(r => [...r, this.svgInput()]);
    this.undoStack.set(stack.slice(0, -1));
    this.svgInput.set(prev);
    this.scheduleEditorDraftSave();
  }

  redoEditor(): void {
    const stack = this.redoStack();
    if (stack.length === 0) return;
    const next = stack[stack.length - 1];
    this.undoStack.update(u => [...u, this.svgInput()]);
    this.redoStack.set(stack.slice(0, -1));
    this.svgInput.set(next);
    this.scheduleEditorDraftSave();
  }

  private toSvgCoords(ev: PointerEvent): { x: number; y: number } {
    const svgEl = this.editorOverlayRef?.nativeElement;
    const vb = this.editorDoc().viewBox;
    if (!svgEl) return { x: 0, y: 0 };
    const rect = svgEl.getBoundingClientRect();
    const rawX = vb.x + ((ev.clientX - rect.left) / Math.max(1, rect.width)) * vb.width;
    const rawY = vb.y + ((ev.clientY - rect.top) / Math.max(1, rect.height)) * vb.height;
    const snap = this.editorSnap();
    if (snap > 0) {
      return {
        x: Math.round(rawX / snap) * snap,
        y: Math.round(rawY / snap) * snap,
      };
    }
    return { x: Number(rawX.toFixed(1)), y: Number(rawY.toFixed(1)) };
  }

  onStagePointerDown(ev: PointerEvent): void {
    if (ev.button !== 0) return;
    const pt = this.toSvgCoords(ev);
    const tool = this.drawTool();
    if (tool === 'select') {
      this.selectEditorElement(null);
      return;
    }
    if (tool === 'path') {
      this.dragSession = { kind: 'freehand', startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y, freePoints: [pt] };
      this.freehandPreviewD.set(`M${pt.x} ${pt.y}`);
      return;
    }
    this.dragSession = { kind: 'draw', startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y };
    this.dragPreviewBox.set({ x: pt.x, y: pt.y, width: 1, height: 1 });
  }

  onElementPointerDown(ev: PointerEvent, el: SvgEditorElement): void {
    if (this.drawTool() !== 'select' || ev.button !== 0) return;
    ev.stopPropagation();
    if (ev.shiftKey) this.selectEditorElement(el.id, true);
    else if (!this.isEditorSelected(el.id)) this.selectEditorElement(el.id);
    if (!this.isEditorSelected(el.id)) return;
    const pt = this.toSvgCoords(ev);
    this.pushUndoSnapshot();
    const moving = this.selectedElements();
    this.dragSession = {
      kind: 'move',
      startX: pt.x,
      startY: pt.y,
      curX: pt.x,
      curY: pt.y,
      origEl: { ...el, attrs: { ...el.attrs } },
      origEls: moving.map(item => ({ ...item, attrs: { ...item.attrs } })),
    };
  }

  onHandlePointerDown(ev: PointerEvent, handle: ResizeHandle): void {
    ev.stopPropagation();
    const el = this.selectedElement();
    const box = this.selectedBox();
    if (!el || !box || ev.button !== 0) return;
    const pt = this.toSvgCoords(ev);
    this.pushUndoSnapshot();
    this.dragSession = {
      kind: 'resize',
      startX: pt.x,
      startY: pt.y,
      curX: pt.x,
      curY: pt.y,
      origEl: { ...el, attrs: { ...el.attrs } },
      origBox: { ...box },
      handle,
    };
  }

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(ev: PointerEvent): void {
    const sess = this.dragSession;
    if (!sess) return;
    const pt = this.toSvgCoords(ev);
    sess.curX = pt.x;
    sess.curY = pt.y;

    if (sess.kind === 'move' && sess.origEl) {
      const dx = pt.x - sess.startX;
      const dy = pt.y - sess.startY;
      const originals = sess.origEls?.length ? sess.origEls : [sess.origEl];
      const moved = originals.map(item => translateElement(item, dx, dy));
      const doc = this.editorDoc();
      this.commitEditorDoc(
        { ...doc, elements: doc.elements.map(e => moved.find(item => item.id === e.id) ?? e) },
        false
      );
    } else if (sess.kind === 'resize' && sess.origEl && sess.origBox && sess.handle) {
      const b = sess.origBox;
      let x = b.x;
      let y = b.y;
      let x2 = b.x + b.width;
      let y2 = b.y + b.height;
      if (sess.handle === 'nw' || sess.handle === 'sw') x = Math.min(pt.x, x2 - 4);
      if (sess.handle === 'ne' || sess.handle === 'se') x2 = Math.max(pt.x, x + 4);
      if (sess.handle === 'nw' || sess.handle === 'ne') y = Math.min(pt.y, y2 - 4);
      if (sess.handle === 'sw' || sess.handle === 'se') y2 = Math.max(pt.y, y + 4);
      const resized = resizeElementToBBox(sess.origEl, { x, y, width: x2 - x, height: y2 - y });
      const doc = this.editorDoc();
      this.commitEditorDoc(
        { ...doc, elements: doc.elements.map(e => (e.id === resized.id ? resized : e)) },
        false
      );
    } else if (sess.kind === 'draw') {
      const x = Math.min(sess.startX, pt.x);
      const y = Math.min(sess.startY, pt.y);
      const w = Math.max(2, Math.abs(pt.x - sess.startX));
      const h = Math.max(2, Math.abs(pt.y - sess.startY));
      this.dragPreviewBox.set({ x, y, width: w, height: h });
    } else if (sess.kind === 'freehand' && sess.freePoints) {
      const last = sess.freePoints[sess.freePoints.length - 1];
      if (Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
        sess.freePoints.push(pt);
        this.freehandPreviewD.set(
          sess.freePoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ')
        );
      }
    }
  }

  @HostListener('window:pointerup')
  onWindowPointerUp(): void {
    const sess = this.dragSession;
    if (!sess) return;
    this.dragSession = null;

    if (sess.kind === 'draw') {
      const preview = this.dragPreviewBox();
      this.dragPreviewBox.set(null);
      const tool = this.drawTool();
      if (tool === 'select' || !preview) return;
      const box =
        preview.width < 6 && preview.height < 6
          ? { x: preview.x - 16, y: preview.y - 16, width: 32, height: 32 }
          : preview;
      const created = createShapeElement(
        tool,
        box,
        {
          fill: this.defaultFill(),
          stroke: this.defaultStroke(),
          strokeWidth: this.defaultStrokeWidth(),
          starPoints: this.starPoints(),
        },
        this.nextShapeSeq++
      );
      const doc = this.editorDoc();
      this.commitEditorDoc({ ...doc, elements: [...doc.elements, created] }, true);
      this.selectEditorElement(created.id);
      this.drawTool.set('select');
    } else if (sess.kind === 'freehand') {
      const d = this.freehandPreviewD();
      this.freehandPreviewD.set('');
      if (sess.freePoints && sess.freePoints.length >= 2) {
        const pathEl: SvgEditorElement = {
          id: `path-${this.nextShapeSeq++}`,
          tag: 'path',
          label: `Stroke ${this.nextShapeSeq - 1}`,
          attrs: {
            d,
            fill: 'none',
            stroke: this.defaultStroke() === 'none' ? this.defaultFill() : this.defaultStroke(),
            'stroke-width': String(Math.max(1, this.defaultStrokeWidth())),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          },
          visible: true,
        };
        const doc = this.editorDoc();
        this.commitEditorDoc({ ...doc, elements: [...doc.elements, pathEl] }, true);
        this.selectEditorElement(pathEl.id);
      }
      this.drawTool.set('select');
    }
  }

  @HostListener('window:keydown', ['$event'])
  onEditorKeyDown(ev: KeyboardEvent): void {
    if (this.mode() !== 'editor') return;
    const tag = (ev.target as HTMLElement | null)?.tagName ?? '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;

    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
      ev.preventDefault();
      if (ev.shiftKey) this.redoEditor();
      else this.undoEditor();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') {
      ev.preventDefault();
      this.redoEditor();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'd') {
      ev.preventDefault();
      this.duplicateSelected();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'g') {
      ev.preventDefault();
      if (ev.shiftKey) this.ungroupSelected();
      else this.groupSelected();
      return;
    }

    if (ev.key === 'Delete' || ev.key === 'Backspace') {
      if (this.selectedElId()) {
        ev.preventDefault();
        this.deleteSelected();
      }
      return;
    }

    const step = ev.shiftKey ? 8 : 1;
    if (ev.key === 'ArrowUp') { ev.preventDefault(); this.nudgeSelected(0, -step); return; }
    if (ev.key === 'ArrowDown') { ev.preventDefault(); this.nudgeSelected(0, step); return; }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); this.nudgeSelected(-step, 0); return; }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); this.nudgeSelected(step, 0); return; }

    const toolKey = ev.key.toLowerCase();
    const match = this.editorTools.find(t => t.shortcut.toLowerCase() === toolKey);
    if (match) this.drawTool.set(match.id);
  }

  addQuickShape(tool: Exclude<SvgDrawTool, 'select'>): void {
    const vb = this.editorDoc().viewBox;
    const w = Math.max(16, Math.round(vb.width * 0.35));
    const h = Math.max(16, Math.round(vb.height * 0.35));
    const created = createShapeElement(
      tool,
      {
        x: Math.round(vb.x + (vb.width - w) / 2),
        y: Math.round(vb.y + (vb.height - h) / 2),
        width: w,
        height: h,
      },
      {
        fill: this.defaultFill(),
        stroke: this.defaultStroke(),
        strokeWidth: this.defaultStrokeWidth(),
        starPoints: this.starPoints(),
      },
      this.nextShapeSeq++
    );
    const doc = this.editorDoc();
    this.commitEditorDoc({ ...doc, elements: [...doc.elements, created] }, true);
    this.selectEditorElement(created.id);
    this.drawTool.set('select');
  }

  nudgeSelected(dx: number, dy: number): void {
    const selected = this.selectedElements();
    const originals = selected.length > 0 ? selected : [this.selectedElement()].filter(Boolean) as SvgEditorElement[];
    if (originals.length === 0) return;
    const moved = originals.map(el => translateElement(el, dx, dy));
    const doc = this.editorDoc();
    this.commitEditorDoc(
      { ...doc, elements: doc.elements.map(e => moved.find(item => item.id === e.id) ?? e) },
      true
    );
  }

  updateSelectedAttr(attr: string, value: string): void {
    const el = this.selectedElement();
    if (!el) return;
    const nextAttrs = { ...el.attrs };
    if (value === '' && !['d', 'points', 'x', 'y', 'cx', 'cy', 'r'].includes(attr)) {
      delete nextAttrs[attr];
    } else {
      nextAttrs[attr] = value;
    }
    const doc = this.editorDoc();
    this.commitEditorDoc(
      { ...doc, elements: doc.elements.map(e => (e.id === el.id ? { ...e, attrs: nextAttrs } : e)) },
      true
    );
  }

  updateSelectedText(value: string): void {
    const el = this.selectedElement();
    if (!el) return;
    const doc = this.editorDoc();
    this.commitEditorDoc(
      { ...doc, elements: doc.elements.map(e => (e.id === el.id ? { ...e, textContent: value } : e)) },
      true
    );
  }

  setSelectedRotation(degrees: number): void {
    const el = this.selectedElement();
    if (!el || !Number.isFinite(degrees)) return;
    const rotated = rotateElementTo(el, degrees);
    const doc = this.editorDoc();
    this.commitEditorDoc({ ...doc, elements: doc.elements.map(item => item.id === el.id ? rotated : item) }, true);
  }

  rotateSelectionBy(delta: number): void {
    const selected = this.selectedElements();
    if (selected.length === 0) {
      const el = this.selectedElement();
      if (el) this.setSelectedRotation(this.selectedRotation() + delta);
      return;
    }
    const doc = this.editorDoc();
    const updated = selected.map(el => {
      const match = /rotate\(\s*([-+]?\d*\.?\d+)/.exec(el.attrs['transform'] ?? '');
      return rotateElementTo(el, (match ? Number(match[1]) : 0) + delta);
    });
    this.commitEditorDoc({ ...doc, elements: doc.elements.map(el => updated.find(item => item.id === el.id) ?? el) }, true);
  }

  updateArtboardViewBox(width: number, height: number): void {
    const doc = this.editorDoc();
    const w = Math.max(8, Math.round(width || doc.viewBox.width));
    const h = Math.max(8, Math.round(height || doc.viewBox.height));
    this.commitEditorDoc({ ...doc, viewBox: { ...doc.viewBox, width: w, height: h } }, true);
  }

  async importEditorFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    await this.openEditorFile(file);
  }

  async onEditorDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    await this.openEditorFile(file);
  }

  private async openEditorFile(file: File): Promise<void> {
    try {
      const svg = await file.text();
      parseSvgForEditor(svg);
      this.pushUndoSnapshot();
      this.svgInput.set(svg);
      this.scheduleEditorDraftSave();
      this.selectedElId.set(null);
      this.editorImportError.set('');
    } catch (error) {
      this.editorImportError.set(error instanceof Error ? error.message : 'Could not read this SVG file.');
    }
  }

  fitArtboardToArtwork(): void {
    const doc = this.editorDoc();
    const boxes = doc.elements.filter(el => el.visible).map(computeElementBBox);
    if (boxes.length === 0) return;
    const minX = Math.min(...boxes.map(box => box.x));
    const minY = Math.min(...boxes.map(box => box.y));
    const maxX = Math.max(...boxes.map(box => box.x + box.width));
    const maxY = Math.max(...boxes.map(box => box.y + box.height));
    const margin = Math.max(2, Math.max(maxX - minX, maxY - minY) * 0.08);
    const x = Number((minX - margin).toFixed(2));
    const y = Number((minY - margin).toFixed(2));
    const width = Math.max(8, Number((maxX - minX + margin * 2).toFixed(2)));
    const height = Math.max(8, Number((maxY - minY + margin * 2).toFixed(2)));
    this.commitEditorDoc({ ...doc, viewBox: { x, y, width, height } }, true);
  }

  adjustEditorZoom(delta: -0.25 | 0.25): void {
    this.editorZoom.update(zoom => Math.min(2.5, Math.max(0.5, Number((zoom + delta).toFixed(2)))));
  }

  toggleLayerVisibility(id: string): void {
    const doc = this.editorDoc();
    this.commitEditorDoc(
      { ...doc, elements: doc.elements.map(e => (e.id === id ? { ...e, visible: !e.visible } : e)) },
      true
    );
  }

  moveLayer(index: number, delta: -1 | 1): void {
    const doc = this.editorDoc();
    const target = index + delta;
    if (target < 0 || target >= doc.elements.length) return;
    const next = [...doc.elements];
    const [moved] = next.splice(index, 1);
    const tagged = { ...moved, attrs: { ...moved.attrs, id: moved.id } };
    next.splice(target, 0, tagged);
    this.commitEditorDoc({ ...doc, elements: next }, true);
  }

  duplicateSelected(): void {
    const selected = this.selectedElements();
    const originals = selected.length > 0 ? selected : [this.selectedElement()].filter(Boolean) as SvgEditorElement[];
    if (originals.length === 0) return;
    const clones = originals.map(el => {
      const shifted = translateElement(el, 6, 6);
      const newId = `${el.tag}-${this.nextShapeSeq++}`;
      return { ...shifted, id: newId, label: `${el.label} copy`, attrs: { ...shifted.attrs, id: newId } };
    });
    const doc = this.editorDoc();
    this.commitEditorDoc({ ...doc, elements: [...doc.elements, ...clones] }, true);
    this.selectedElIds.set(clones.map(el => el.id));
    this.selectedElId.set(clones.at(-1)?.id ?? null);
  }

  deleteSelected(idOverride?: string): void {
    const targets = idOverride ? [idOverride] : this.selectedElIds().length > 0 ? this.selectedElIds() : [this.selectedElId()].filter(Boolean) as string[];
    if (targets.length === 0) return;
    const currentPrimary = this.selectedElId();
    const keepSelectedId = currentPrimary && !targets.includes(currentPrimary) ? currentPrimary : null;
    const doc = this.editorDoc();
    this.commitEditorDoc(
      {
        ...doc,
        elements: doc.elements
          .filter(e => !targets.includes(e.id))
          .map(e => (keepSelectedId && e.id === keepSelectedId ? { ...e, attrs: { ...e.attrs, id: e.id } } : e)),
      },
      true
    );
    const remaining = this.selectedElIds().filter(id => !targets.includes(id));
    this.selectedElIds.set(remaining);
    if (!keepSelectedId) this.selectedElId.set(remaining.at(-1) ?? null);
  }

  optimizeAndOpenStudio(): void {
    const opt = this.res().data;
    if (opt) {
      this.pushUndoSnapshot();
      this.svgInput.set(opt.optimized);
    }
    this.mode.set('single');
  }

  copyEditorSvg(): void {
    const xml = this.res().data?.optimized ?? serializeEditorDocument(this.editorDoc());
    void copyToClipboard(xml);
    this.editorCopied.set(true);
    setTimeout(() => this.editorCopied.set(false), 1500);
  }

  downloadEditorSvg(): void {
    const xml = this.res().data?.optimized ?? serializeEditorDocument(this.editorDoc());
    downloadTextFile('edited.svg', xml, 'image/svg+xml;charset=utf-8');
  }

  downloadSelectedSvg(): void {
    const selected = this.selectedElements();
    const elements = selected.length > 0 ? selected : [this.selectedElement()].filter(Boolean) as SvgEditorElement[];
    if (elements.length === 0) return;
    const doc = this.editorDoc();
    const xml = serializeEditorDocument({ ...doc, elements });
    downloadTextFile('svg-selection.svg', xml, 'image/svg+xml;charset=utf-8');
  }

  alignSelected(action: 'center-x' | 'center-y' | 'front' | 'back'): void {
    const el = this.selectedElement();
    const box = this.selectedBox();
    if (!el || !box) return;
    const doc = this.editorDoc();
    const vb = doc.viewBox;
    if (action === 'center-x') {
      const dx = vb.x + vb.width / 2 - (box.x + box.width / 2);
      const moved = translateElement(el, Number(dx.toFixed(2)), 0);
      this.commitEditorDoc({ ...doc, elements: doc.elements.map(e => (e.id === el.id ? moved : e)) }, true);
      return;
    }
    if (action === 'center-y') {
      const dy = vb.y + vb.height / 2 - (box.y + box.height / 2);
      const moved = translateElement(el, 0, Number(dy.toFixed(2)));
      this.commitEditorDoc({ ...doc, elements: doc.elements.map(e => (e.id === el.id ? moved : e)) }, true);
      return;
    }
    const idx = doc.elements.findIndex(e => e.id === el.id);
    if (idx < 0) return;
    const next = [...doc.elements];
    const [picked] = next.splice(idx, 1);
    const tagged = { ...picked, attrs: { ...picked.attrs, id: picked.id } };
    if (action === 'front') next.push(tagged);
    else next.unshift(tagged);
    this.commitEditorDoc({ ...doc, elements: next }, true);
  }

  private insertShapeAt(tool: Exclude<SvgDrawTool, 'select'>, cx: number, cy: number): void {
    const vb = this.editorDoc().viewBox;
    const size = Math.max(14, Math.round(Math.min(vb.width, vb.height) * 0.28));
    const created = createShapeElement(
      tool,
      { x: Math.round(cx - size / 2), y: Math.round(cy - size / 2), width: size, height: size },
      {
        fill: this.defaultFill(),
        stroke: this.defaultStroke(),
        strokeWidth: this.defaultStrokeWidth(),
        starPoints: this.starPoints(),
      },
      this.nextShapeSeq++
    );
    const doc = this.editorDoc();
    this.commitEditorDoc({ ...doc, elements: [...doc.elements, created] }, true);
    this.selectEditorElement(created.id);
    this.drawTool.set('select');
  }

  openElementContextMenu(ev: MouseEvent, el: SvgEditorElement): void {
    this.selectEditorElement(el.id);
    const doc = this.editorDoc();
    const idx = doc.elements.findIndex(e => e.id === el.id);
    const swatchItems: ContextMenuItem[] = [
      ...this.quickSwatches.map(hex => ({
        label: hex,
        swatchColor: hex,
        checked: (el.attrs['fill'] ?? '').toLowerCase() === hex,
        action: () => this.updateSelectedAttr('fill', hex),
      })),
      { kind: 'separator' },
      { label: 'currentColor', icon: 'invert_colors', action: () => this.updateSelectedAttr('fill', 'currentColor') },
      { label: 'None (Transparent)', icon: 'block', action: () => this.updateSelectedAttr('fill', 'none') },
    ];
    this.ctxMenu.open(ev, {
      title: `${el.label} (<${el.tag}>)`,
      items: [
        { label: 'Duplicate Shape', icon: 'content_copy', shortcut: 'Ctrl+D', action: () => this.duplicateSelected() },
        { label: 'Center Horizontally', icon: 'align_horizontal_center', action: () => this.alignSelected('center-x') },
        { label: 'Center Vertically', icon: 'align_vertical_center', action: () => this.alignSelected('center-y') },
        { kind: 'separator' },
        {
          label: 'Arrange Layer',
          icon: 'layers',
          children: [
            { label: 'Bring to Front', icon: 'flip_to_front', disabled: idx === doc.elements.length - 1, action: () => this.alignSelected('front') },
            { label: 'Bring Forward', icon: 'arrow_downward', disabled: idx === doc.elements.length - 1, action: () => this.moveLayer(idx, 1) },
            { label: 'Send Backward', icon: 'arrow_upward', disabled: idx <= 0, action: () => this.moveLayer(idx, -1) },
            { label: 'Send to Back', icon: 'flip_to_back', disabled: idx <= 0, action: () => this.alignSelected('back') },
          ],
        },
        { label: 'Quick Fill Color', icon: 'palette', children: swatchItems },
        { label: el.visible ? 'Hide Layer' : 'Show Layer', icon: el.visible ? 'visibility_off' : 'visibility', checked: el.visible, action: () => this.toggleLayerVisibility(el.id) },
        { kind: 'separator' },
        { label: 'Delete Layer', icon: 'delete_outline', shortcut: 'Del', danger: true, action: () => this.deleteSelected(el.id) },
      ],
    });
  }

  openArtboardContextMenu(ev: MouseEvent): void {
    const svgEl = this.editorOverlayRef?.nativeElement;
    const vb = this.editorDoc().viewBox;
    let cx = vb.x + vb.width / 2;
    let cy = vb.y + vb.height / 2;
    if (svgEl) {
      const rect = svgEl.getBoundingClientRect();
      cx = Math.round(vb.x + ((ev.clientX - rect.left) / Math.max(1, rect.width)) * vb.width);
      cy = Math.round(vb.y + ((ev.clientY - rect.top) / Math.max(1, rect.height)) * vb.height);
    }
    this.ctxMenu.open(ev, {
      title: `Artboard (${vb.width} × ${vb.height})`,
      items: [
        {
          label: 'Insert Shape Here',
          icon: 'add_circle_outline',
          children: [
            { label: 'Rectangle', icon: 'crop_square', action: () => this.insertShapeAt('rect', cx, cy) },
            { label: 'Circle', icon: 'radio_button_unchecked', action: () => this.insertShapeAt('circle', cx, cy) },
            { label: 'Star', icon: 'star_border', action: () => this.insertShapeAt('star', cx, cy) },
            { label: 'Hexagon', icon: 'hexagon', action: () => this.insertShapeAt('polygon', cx, cy) },
            { label: 'Line', icon: 'horizontal_rule', action: () => this.insertShapeAt('line', cx, cy) },
            { label: 'Text Label', icon: 'title', action: () => this.insertShapeAt('text', cx, cy) },
          ],
        },
        { kind: 'separator' },
        { label: 'Undo', icon: 'undo', shortcut: 'Ctrl+Z', disabled: !this.canUndo(), disabledReason: 'Nothing to undo', action: () => this.undoEditor() },
        { label: 'Redo', icon: 'redo', shortcut: 'Ctrl+Y', disabled: !this.canRedo(), disabledReason: 'Nothing to redo', action: () => this.redoEditor() },
        { label: 'Show Snap Grid', icon: 'grid_on', checked: this.showEditorGrid(), action: () => this.showEditorGrid.set(!this.showEditorGrid()) },
        { kind: 'separator' },
        { label: 'Copy SVG Markup', icon: 'content_copy', action: () => this.copyEditorSvg() },
        { label: 'Optimize & Export in Studio', icon: 'auto_fix_high', action: () => this.optimizeAndOpenStudio() },
      ],
    });
  }

  openPreviewContextMenu(ev: MouseEvent): void {
    const data = this.res().data;
    if (!data) return;
    this.ctxMenu.open(ev, {
      title: `SVG Studio (${data.afterBytes} B)`,
      items: [
        { label: 'Edit Visually in SVG Editor', icon: 'brush', action: () => this.switchMode('editor') },
        {
          label: 'Apply Optimization Preset',
          icon: 'tune',
          children: this.presetList.map(p => ({
            label: p.label,
            checked: this.activePreset() === p.id,
            action: () => this.applyPreset(p.id),
          })),
        },
        { kind: 'separator' },
        { label: 'Copy Optimized SVG', icon: 'content_copy', action: () => void copyToClipboard(data.optimized) },
        { label: 'Copy UTF-8 Data URI', icon: 'link', action: () => void copyToClipboard(data.dataUri) },
        { label: 'Copy Base64 Data URI', icon: 'data_object', action: () => void copyToClipboard(data.base64DataUri) },
        {
          label: 'Copy Framework Snippet',
          icon: 'integration_instructions',
          children: [
            { label: 'React TSX Component', icon: 'code', action: () => void copyToClipboard(svgToReactTsx(data.optimized, this.componentName() || 'SvgIcon')) },
            { label: 'Angular Standalone', icon: 'code', action: () => void copyToClipboard(svgToAngularComponent(data.optimized)) },
            { label: 'Vue 3 SFC', icon: 'code', action: () => void copyToClipboard(svgToVueSfc(data.optimized)) },
            { label: 'CSS Background & Mask', icon: 'style', action: () => void copyToClipboard(buildSvgCssSnippets(data).cssMask) },
          ],
        },
        {
          label: 'Download Raster PNG',
          icon: 'image',
          children: this.pngSizes.map(sz => ({
            label: `${sz} × ${sz} px PNG`,
            icon: 'download',
            action: () => this.downloadPng(sz),
          })),
        },
        { label: 'Download optimized.svg', icon: 'download', action: () => downloadTextFile('optimized.svg', data.optimized, 'image/svg+xml;charset=utf-8') },
      ],
    });
  }

  openBatchContextMenu(ev: MouseEvent, index: number): void {
    const sp = this.spriteResult();
    const item = sp?.items[index];
    const raw = this.batchItems()[index];
    if (!item || !raw) return;
    this.ctxMenu.open(ev, {
      title: `#${item.id}`,
      items: [
        { label: 'Edit Visually on Canvas', icon: 'brush', action: () => { this.svgInput.set(raw.rawSvg); this.mode.set('editor'); } },
        { label: 'Inspect in Optimizer Studio', icon: 'tune', action: () => this.inspectBatchItem(index) },
        { kind: 'separator' },
        { label: 'Copy <use> Snippet', icon: 'code', action: () => void copyToClipboard(`<svg width="24" height="24" aria-hidden="true"><use href="#${item.id}" /></svg>`) },
        { label: 'Copy Optimized SVG', icon: 'content_copy', disabled: !item.optimizedSvg, action: () => void copyToClipboard(item.optimizedSvg) },
        { kind: 'separator' },
        { label: 'Remove from Batch', icon: 'delete_outline', danger: true, action: () => this.removeBatchItem(index) },
      ],
    });
  }

  // ==================== BATCH & SPRITE ====================

  async onBatchFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return;
    const loaded: SvgSpriteItemInput[] = await Promise.all(
      files.map(async file => ({
        id: file.name.replace(/\.svg$/i, ''),
        name: file.name,
        rawSvg: await file.text(),
      }))
    );
    this.batchItems.update(cur => [...cur, ...loaded]);
    input.value = '';
  }

  loadBatchDemo(): void {
    this.batchItems.set([
      { id: 'shield-logo', name: 'shield-logo.svg', rawSvg: SAMPLE_SVG },
      { id: 'analytics-spark', name: 'analytics-spark.svg', rawSvg: BLOATED_FIGMA_SVG },
      { id: 'alert-badge', name: 'alert-badge.svg', rawSvg: UNSAFE_XSS_SVG },
    ]);
  }

  addCurrentToBatch(): void {
    const raw = this.svgInput().trim();
    if (!raw) return;
    const idx = this.batchItems().length + 1;
    this.batchItems.update(cur => [...cur, { id: `custom-icon-${idx}`, name: `custom-icon-${idx}.svg`, rawSvg: raw }]);
  }

  updateBatchId(index: number, nextId: string): void {
    this.batchItems.update(cur => cur.map((item, i) => (i === index ? { ...item, id: nextId } : item)));
  }

  removeBatchItem(index: number): void {
    this.batchItems.update(cur => cur.filter((_, i) => i !== index));
  }

  inspectBatchItem(index: number): void {
    const item = this.batchItems()[index];
    if (!item) return;
    this.svgInput.set(item.rawSvg);
    this.mode.set('single');
  }

  clearBatch(): void {
    this.batchItems.set([]);
  }

  // ==================== DESIGN TOKENS & LIBRARY ====================

  updateTokenBinding(sourceHex: string, patch: Partial<DesignTokenBinding>): void {
    this.tokenOverrides.update(cur => ({
      ...cur,
      [sourceHex]: { ...(cur[sourceHex] ?? {}), ...patch },
    }));
  }

  resetTokenBindings(): void {
    this.tokenOverrides.set({});
    this.importedTokens.set(null);
  }

  applyImportedTokensText(): void {
    const raw = this.tokenImportRaw().trim();
    if (!raw) return;
    this.importedTokens.set(parseIncomingDesignTokens(raw));
    this.tokenOverrides.set({});
    this.tokenImportOpen.set(false);
  }

  downloadLibraryZip(): void {
    const pkg = this.designSystemPkg();
    downloadZipBundle(`${pkg.libraryName}.zip`, pkg.files);
  }

  sendTokensToCssStudio(): void {
    const css = this.designSystemPkg().files.find(f => f.path === 'tokens.css')?.content ?? '';
    if (css) this.handoff.send('css-studio', css);
  }
}
