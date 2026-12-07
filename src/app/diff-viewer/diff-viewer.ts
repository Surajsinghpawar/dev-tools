import { AfterViewInit, Component, computed, ElementRef, HostListener, inject, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { SendToMenuComponent } from '../shared/send-to';
import { buildShareUrl, HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { DiffLine } from './line-diff.util';
import {
  computeEditorMetrics,
  formatBytes,
  JsonParseErrorInfo,
  parseIgnoreList,
  parseJsonWithLocation,
  repairRelaxedJson,
} from '../json-converter/json-converter.util';
import {
  buildUnifiedPatch,
  collapseUnchangedRuns,
  computeTextDiffWithOptions,
  diffAstObjects,
  enrichDiffLines,
  formatLosslessNode,
  JsonAstNode,
  parseLosslessJson,
  prepareAstPair,
  TableDiffRow,
} from './diff-viewer.util';

const SAMPLE_JSON_A = `{
  "service": "orders-api",
  "version": "1.2.0",
  "price": 91.0,
  "retries": "3",
  "features": { "darkGlass": false, "cache": false },
  "tags": ["stable", "v1"]
}`;

const SAMPLE_JSON_B = `{
  "service": "orders-api",
  "version": "1.3.0",
  "price": 91,
  "retries": 3,
  "features": { "darkGlass": true, "cache": true },
  "tags": ["stable", "v2"]
}`;

const SAMPLE_TEXT_A = `server=localhost
port=5432
timeout=30
log_level=info`;

const SAMPLE_TEXT_B = `server=prod.db.internal
port=5432
ssl=require
log_level=warn`;

@Component({
  selector: 'app-diff-viewer',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightInputDirective, SendToMenuComponent],
  standalone: true,
  templateUrl: './diff-viewer.html',
  styleUrl: './diff-viewer.scss'
})
export class DiffViewerTool implements OnInit, AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);

  @ViewChild('leftPre') leftPre?: ElementRef<HTMLElement>;
  @ViewChild('rightPre') rightPre?: ElementRef<HTMLElement>;
  @ViewChild('leftText') leftTextEl?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('rightText') rightTextEl?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('diffResultEl') diffResultEl?: ElementRef<HTMLElement>;

  readonly mode = signal<'json' | 'text'>('json');
  readonly leftRaw = signal('');
  readonly rightRaw = signal('');
  readonly leftParseError = signal<JsonParseErrorInfo | null>(null);
  readonly rightParseError = signal<JsonParseErrorInfo | null>(null);

  readonly viewMode = signal<'line' | 'side' | 'table'>('line');
  readonly showSame = signal(true);
  readonly sortKeys = signal(false);
  readonly syncScroll = signal(true);
  readonly showTypeChanges = signal(true);

  readonly ignoreArrayOrder = signal(false);
  readonly ignoreKeysInput = signal('');
  readonly toleranceInput = signal('');
  readonly showCompareOptions = signal(false);

  // Text diff options
  readonly ignoreCase = signal(false);
  readonly ignoreWhitespace = signal(false);
  readonly ignoreBlankLines = signal(false);

  readonly isDraggingLeft = signal(false);
  readonly isDraggingRight = signal(false);
  readonly editorHeight = signal(235);
  readonly pasteNextSide = signal<'left' | 'right'>('left');

  readonly expandedHunks = signal<ReadonlySet<string>>(new Set());
  readonly activeChangeIdx = signal(-1);
  readonly copyMenuOpen = signal(false);
  readonly copied = signal(false);
  readonly shared = signal(false);
  readonly copyLabel = signal('Copy Diff');

  readonly sendTargets: HandoffTarget[] = [
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
    { path: 'encode', label: 'Encode / Decode', icon: 'lock_open' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
  ];

  private isSyncingScroll = false;
  private resizeStartY = 0;
  private resizeStartH = 235;
  private isResizing = false;
  private pasteSeqTimer: ReturnType<typeof setTimeout> | null = null;

  readonly leftStats = computed(() => {
    const m = computeEditorMetrics(this.leftRaw());
    return `${m.lines} ${m.lines === 1 ? 'line' : 'lines'} · ${m.chars.toLocaleString()} chars · ${formatBytes(m.bytes)}`;
  });
  readonly rightStats = computed(() => {
    const m = computeEditorMetrics(this.rightRaw());
    return `${m.lines} ${m.lines === 1 ? 'line' : 'lines'} · ${m.chars.toLocaleString()} chars · ${formatBytes(m.bytes)}`;
  });

  readonly parsedPair = computed<{ left: JsonAstNode; right: JsonAstNode } | null>(() => {
    if (this.mode() !== 'json') return null;
    const l = this.leftRaw();
    const r = this.rightRaw();
    if (!l.trim() || !r.trim()) return null;
    try {
      const leftAst = parseLosslessJson(l);
      const rightAst = parseLosslessJson(r);
      const tolRaw = this.toleranceInput().trim();
      const tol = tolRaw && Number.isFinite(Number(tolRaw)) && Number(tolRaw) >= 0 ? Number(tolRaw) : null;
      return prepareAstPair(leftAst, rightAst, {
        sortKeys: this.sortKeys(),
        ignoreArrayOrder: this.ignoreArrayOrder(),
        ignoreKeys: parseIgnoreList(this.ignoreKeysInput()),
        numberTolerance: tol,
      });
    } catch {
      return null;
    }
  });

  readonly lineDiff = computed<DiffLine[]>(() => {
    if (this.mode() === 'text') {
      return computeTextDiffWithOptions(this.leftRaw(), this.rightRaw(), {
        ignoreCase: this.ignoreCase(),
        ignoreWhitespace: this.ignoreWhitespace(),
        ignoreBlankLines: this.ignoreBlankLines(),
      });
    }
    const pair = this.parsedPair();
    if (!pair) return [];
    return computeTextDiffWithOptions(
      formatLosslessNode(pair.left),
      formatLosslessNode(pair.right),
      { ignoreCase: false, ignoreWhitespace: false, ignoreBlankLines: false }
    );
  });

  readonly enriched = computed(() => enrichDiffLines(this.lineDiff(), this.mode()));

  readonly visibleUnifiedRows = computed(() =>
    collapseUnchangedRuns(
      this.enriched().unified,
      row => row.type === 'same',
      this.expandedHunks(),
      this.showSame()
    )
  );

  readonly visibleSideRows = computed(() =>
    collapseUnchangedRuns(
      this.enriched().sideBySide,
      row => row.leftType === 'same' && row.rightType === 'same',
      this.expandedHunks(),
      this.showSame()
    )
  );

  readonly collapsibleIds = computed(() => {
    const base = this.viewMode() === 'side'
      ? collapseUnchangedRuns(this.enriched().sideBySide, r => r.leftType === 'same' && r.rightType === 'same', new Set(), this.showSame())
      : collapseUnchangedRuns(this.enriched().unified, r => r.type === 'same', new Set(), this.showSame());
    return base.filter(r => r.kind === 'collapsed').map(r => r.id);
  });

  readonly anyHunkCollapsed = computed(() => {
    const ids = this.collapsibleIds();
    const expanded = this.expandedHunks();
    return ids.some(id => !expanded.has(id));
  });

  readonly tableDiff = computed<TableDiffRow[]>(() => {
    const pair = this.parsedPair();
    if (!pair) return [];
    return diffAstObjects(pair.left, pair.right, '', this.showTypeChanges());
  });

  readonly changeAnchorIndices = computed<number[]>(() => {
    if (this.mode() === 'json' && this.viewMode() === 'table') {
      return this.tableDiff()
        .map((r, i) => (r.type !== 'same' ? i : -1))
        .filter(i => i !== -1);
    }
    const rows = this.viewMode() === 'side' ? this.visibleSideRows() : this.visibleUnifiedRows();
    const indices: number[] = [];
    for (const r of rows) {
      if (r.kind === 'line' && r.isChangeStart) indices.push(r.idx);
    }
    return indices;
  });

  readonly activeAnchorPos = computed(() => {
    const idx = this.activeChangeIdx();
    if (idx === -1) return -1;
    return this.changeAnchorIndices().indexOf(idx);
  });

  readonly canPrev = computed(() => {
    const anchors = this.changeAnchorIndices();
    if (!anchors.length) return false;
    return this.activeAnchorPos() > 0;
  });

  readonly canNext = computed(() => {
    const anchors = this.changeAnchorIndices();
    if (!anchors.length) return false;
    const pos = this.activeAnchorPos();
    return pos === -1 || pos < anchors.length - 1;
  });

  readonly navCounterLabel = computed(() => {
    const total = this.changeAnchorIndices().length;
    if (!total) return '';
    const pos = this.activeAnchorPos();
    return pos === -1 ? `0 of ${total}` : `${pos + 1} of ${total}`;
  });

  readonly stats = computed(() => {
    if (this.mode() === 'json' && this.viewMode() === 'table') {
      const d = this.tableDiff();
      return {
        added: d.filter(x => x.type === 'added').length,
        removed: d.filter(x => x.type === 'removed').length,
        changed: d.filter(x => x.type === 'changed').length,
        same: d.filter(x => x.type === 'same').length,
      };
    }
    const lines = this.lineDiff();
    return {
      added: lines.filter(x => x.type === 'added').length,
      removed: lines.filter(x => x.type === 'removed').length,
      changed: 0,
      same: lines.filter(x => x.type === 'same').length,
    };
  });

  readonly hasDifferences = computed(() => {
    const s = this.stats();
    return s.added > 0 || s.removed > 0 || s.changed > 0;
  });

  readonly diffPayloadText = computed(() => this.formatDiffText(this.showSame()));

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.split-copy')) {
      this.copyMenuOpen.set(false);
    }
  }

  @HostListener('window:mousemove', ['$event'])
  onWindowMouseMove(event: MouseEvent): void {
    if (!this.isResizing) return;
    const delta = event.clientY - this.resizeStartY;
    this.editorHeight.set(Math.max(140, Math.min(580, Math.round(this.resizeStartH + delta))));
  }

  @HostListener('window:mouseup')
  onWindowMouseUp(): void {
    this.isResizing = false;
  }

  ngOnInit(): void {
    const modeData = this.route?.snapshot?.data?.['mode'];
    if (modeData === 'text' || modeData === 'json') {
      this.mode.set(modeData);
    }
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('diff');
    const sharedState = readShareState<{
      mode?: 'json' | 'text';
      viewMode?: 'line' | 'side' | 'table';
      left?: string;
      right?: string;
      sortKeys?: boolean;
      ignoreArrayOrder?: boolean;
      showTypeChanges?: boolean;
      ignoreKeys?: string;
      tolerance?: string;
      ignoreCase?: boolean;
      ignoreWhitespace?: boolean;
      ignoreBlankLines?: boolean;
    }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (sharedState?.viewMode) this.viewMode.set(sharedState.viewMode);
    if (typeof sharedState?.sortKeys === 'boolean') this.sortKeys.set(sharedState.sortKeys);
    if (typeof sharedState?.ignoreArrayOrder === 'boolean') this.ignoreArrayOrder.set(sharedState.ignoreArrayOrder);
    if (typeof sharedState?.showTypeChanges === 'boolean') this.showTypeChanges.set(sharedState.showTypeChanges);
    if (typeof sharedState?.ignoreKeys === 'string') this.ignoreKeysInput.set(sharedState.ignoreKeys);
    if (typeof sharedState?.tolerance === 'string') this.toleranceInput.set(sharedState.tolerance);
    if (typeof sharedState?.ignoreCase === 'boolean') this.ignoreCase.set(sharedState.ignoreCase);
    if (typeof sharedState?.ignoreWhitespace === 'boolean') this.ignoreWhitespace.set(sharedState.ignoreWhitespace);
    if (typeof sharedState?.ignoreBlankLines === 'boolean') this.ignoreBlankLines.set(sharedState.ignoreBlankLines);
    if (incoming && !this.leftRaw()) {
      const cleaned = incoming.replace(/\n+$/, '');
      const t = cleaned.trimStart();
      if (!t.startsWith('{') && !t.startsWith('[')) {
        this.mode.set('text');
      }
      this.setSingleSide('left', cleaned);
    } else if ((sharedState?.left || sharedState?.right) && !this.leftRaw() && !this.rightRaw()) {
      this.setBothSides(sharedState.left ?? '', sharedState.right ?? '');
    } else if (!this.leftRaw() && !this.rightRaw() && shouldAutoLoadExample('diff')) {
      this.loadExample();
    }
  }

  async share(): Promise<void> {
    if (!this.leftRaw() && !this.rightRaw()) return;
    const url = buildShareUrl('diff', {
      mode: this.mode(),
      viewMode: this.viewMode(),
      left: this.leftRaw(),
      right: this.rightRaw(),
      sortKeys: this.sortKeys(),
      ignoreArrayOrder: this.ignoreArrayOrder(),
      showTypeChanges: this.showTypeChanges(),
      ignoreKeys: this.ignoreKeysInput(),
      tolerance: this.toleranceInput(),
      ignoreCase: this.ignoreCase(),
      ignoreWhitespace: this.ignoreWhitespace(),
      ignoreBlankLines: this.ignoreBlankLines(),
    });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  ngOnDestroy(): void {
    if (this.pasteSeqTimer) clearTimeout(this.pasteSeqTimer);
  }

  startResize(event: MouseEvent): void {
    event.preventDefault();
    this.isResizing = true;
    this.resizeStartY = event.clientY;
    this.resizeStartH = this.editorHeight();
  }

  onEditorScroll(sourceSide: 'left' | 'right', event: Event): void {
    if (!this.syncScroll() || this.isSyncingScroll) return;
    const src = event.target as HTMLElement;
    const target = this.getEditorEl(sourceSide === 'left' ? 'right' : 'left');
    if (!target) return;
    this.isSyncingScroll = true;
    target.scrollTop = src.scrollTop;
    target.scrollLeft = src.scrollLeft;
    requestAnimationFrame(() => {
      this.isSyncingScroll = false;
    });
  }

  setMode(mode: 'json' | 'text'): void {
    this.mode.set(mode);
    if (mode === 'text') {
      this.leftParseError.set(null);
      this.rightParseError.set(null);
      if (this.viewMode() === 'table') this.viewMode.set('line');
    } else {
      this.validateSide('left', this.leftRaw());
      this.validateSide('right', this.rightRaw());
    }
    this.resetNav();
  }

  onPreInput(side: 'left' | 'right', event: Event): void {
    const el = event.target as HTMLElement;
    setTimeout(() => this.updateSide(side, el.innerText));
  }

  onPrePaste(side: 'left' | 'right', event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const el = event.target as HTMLElement;
    insertPlainTextAtSelection(el, text);
    setTimeout(() => this.updateSide(side, el.innerText));
  }

  onTextAreaInput(side: 'left' | 'right', event: Event): void {
    this.updateSide(side, (event.target as HTMLTextAreaElement).value);
  }

  async pasteSide(side: 'left' | 'right'): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.setSingleSide(side, text);
    this.resetEditorScrolls();
  }

  async pasteSequence(): Promise<void> {
    const side = this.pasteNextSide();
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.setSingleSide(side, text);
    if (this.pasteSeqTimer) clearTimeout(this.pasteSeqTimer);
    if (side === 'left') {
      this.pasteNextSide.set('right');
      this.pasteSeqTimer = setTimeout(() => this.pasteNextSide.set('left'), 10000);
    } else {
      this.pasteNextSide.set('left');
      this.resetEditorScrolls();
    }
  }

  clearSide(side: 'left' | 'right'): void {
    this.setSingleSide(side, '');
  }

  formatSide(side: 'left' | 'right'): void {
    const raw = side === 'left' ? this.leftRaw() : this.rightRaw();
    if (!raw.trim()) return;
    try {
      const ast = parseLosslessJson(raw);
      this.setSingleSide(side, formatLosslessNode(ast));
      this.resetEditorScrolls();
    } catch {
      // Keep invalid JSON untouched
    }
  }

  fixJsonSide(side: 'left' | 'right'): void {
    const raw = side === 'left' ? this.leftRaw() : this.rightRaw();
    if (!raw.trim()) return;
    const repaired = repairRelaxedJson(raw);
    this.setSingleSide(side, repaired);
    this.resetEditorScrolls();
  }

  onSideDragOver(side: 'left' | 'right', event: DragEvent): void {
    if (!event.dataTransfer?.types?.includes('Files')) return;
    event.preventDefault();
    if (side === 'left') this.isDraggingLeft.set(true);
    else this.isDraggingRight.set(true);
  }

  onSideDragLeave(side: 'left' | 'right', event: DragEvent): void {
    const current = event.currentTarget as HTMLElement;
    const related = event.relatedTarget as Node | null;
    if (related && current.contains(related)) return;
    if (side === 'left') this.isDraggingLeft.set(false);
    else this.isDraggingRight.set(false);
  }

  onSideDrop(side: 'left' | 'right', event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (side === 'left') this.isDraggingLeft.set(false);
    else this.isDraggingRight.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.readDroppedFile(side, file);
  }

  onFileSelected(side: 'left' | 'right', event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.readDroppedFile(side, file);
    input.value = '';
  }

  private readDroppedFile(side: 'left' | 'right', file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      this.setSingleSide(side, content);
      this.resetEditorScrolls();
    };
    reader.readAsText(file);
  }

  loadExample(): void {
    const l = this.mode() === 'json' ? SAMPLE_JSON_A : SAMPLE_TEXT_A;
    const r = this.mode() === 'json' ? SAMPLE_JSON_B : SAMPLE_TEXT_B;
    this.setBothSides(l, r);
    this.resetEditorScrolls();
  }

  swap(): void {
    const l = this.leftRaw();
    const r = this.rightRaw();
    if (!l && !r) return;
    this.setBothSides(r, l);
    this.resetEditorScrolls();
  }

  clear(): void {
    this.setBothSides('', '');
  }

  expandHunk(id: string): void {
    this.expandedHunks.update(set => {
      const next = new Set(set);
      next.add(id);
      return next;
    });
  }

  toggleExpandAll(): void {
    if (this.anyHunkCollapsed()) {
      this.expandedHunks.set(new Set(this.collapsibleIds()));
    } else {
      this.expandedHunks.set(new Set());
    }
  }

  stepChange(delta: 1 | -1): void {
    const anchors = this.changeAnchorIndices();
    if (!anchors.length) return;
    const curPos = this.activeAnchorPos();
    const nextPos = curPos === -1
      ? (delta > 0 ? 0 : anchors.length - 1)
      : Math.max(0, Math.min(anchors.length - 1, curPos + delta));

    const targetIdx = anchors[nextPos];
    this.activeChangeIdx.set(targetIdx);
    const host = this.diffResultEl?.nativeElement;
    const el = host?.querySelector<HTMLElement>(`[data-diff-idx="${targetIdx}"]`);
    el?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }

  toggleCopyMenu(event: Event): void {
    event.stopPropagation();
    this.copyMenuOpen.update(v => !v);
  }

  async copyDiff(): Promise<void> {
    this.copyMenuOpen.set(false);
    await this.flashCopied(this.formatDiffText(this.showSame()), 'Copied');
  }

  async copyChangesOnly(): Promise<void> {
    this.copyMenuOpen.set(false);
    await this.flashCopied(this.formatDiffText(false), 'Changes Copied');
  }

  async copyPatch(): Promise<void> {
    this.copyMenuOpen.set(false);
    const labelA = this.mode() === 'json' ? 'a/input.json' : 'a/input.txt';
    const labelB = this.mode() === 'json' ? 'b/input.json' : 'b/input.txt';
    const patch = buildUnifiedPatch(this.lineDiff(), labelA, labelB);
    await this.flashCopied(patch, 'Patch Copied');
  }

  downloadDiff(): void {
    this.copyMenuOpen.set(false);
    const labelA = this.mode() === 'json' ? 'a/input.json' : 'a/input.txt';
    const labelB = this.mode() === 'json' ? 'b/input.json' : 'b/input.txt';
    const patch = buildUnifiedPatch(this.lineDiff(), labelA, labelB);
    if (patch) downloadTextFile('changes.diff', patch, 'text/plain');
  }

  onIgnoreInput(e: Event): void {
    this.ignoreKeysInput.set((e.target as HTMLInputElement).value);
    this.resetNav();
  }

  onToleranceInput(e: Event): void {
    this.toleranceInput.set((e.target as HTMLInputElement).value);
    this.resetNav();
  }

  private formatDiffText(includeSame: boolean): string {
    if (this.mode() === 'json' && this.viewMode() === 'table') {
      return this.tableDiff()
        .filter(row => includeSame || row.type !== 'same')
        .map(row => `[${row.type.toUpperCase()}] ${row.key}: ${row.left ?? '—'} -> ${row.right ?? '—'}`)
        .join('\n');
    }
    return this.lineDiff()
      .filter(line => includeSame || line.type !== 'same')
      .map(line => `${line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '} ${line.text}`)
      .join('\n');
  }

  private getEditorEl(side: 'left' | 'right'): HTMLElement | null {
    if (this.mode() === 'json') {
      return (side === 'left' ? this.leftPre?.nativeElement : this.rightPre?.nativeElement) ?? null;
    }
    return (side === 'left' ? this.leftTextEl?.nativeElement : this.rightTextEl?.nativeElement) ?? null;
  }

  private resetEditorScrolls(): void {
    setTimeout(() => {
      for (const el of [this.getEditorEl('left'), this.getEditorEl('right')]) {
        if (el) {
          el.scrollTop = 0;
          el.scrollLeft = 0;
        }
      }
    });
  }

  private async flashCopied(text: string, label: string): Promise<void> {
    if (!text) return;
    if (await copyToClipboard(text)) {
      this.copyLabel.set(label);
      this.copied.set(true);
      setTimeout(() => {
        this.copied.set(false);
        this.copyLabel.set('Copy Diff');
      }, 2000);
    }
  }

  private setBothSides(left: string, right: string): void {
    this.setSingleSide('left', left);
    this.setSingleSide('right', right);
  }

  private setSingleSide(side: 'left' | 'right', val: string): void {
    const el = this.getEditorEl(side);
    if (el) {
      if (el instanceof HTMLTextAreaElement) el.value = val;
      else el.innerText = val;
    }
    this.updateSide(side, val);
  }

  private updateSide(side: 'left' | 'right', val: string): void {
    if (side === 'left') this.leftRaw.set(val);
    else this.rightRaw.set(val);
    this.validateSide(side, val);
    this.resetNav();
  }

  private validateSide(side: 'left' | 'right', val: string): void {
    const errSig = side === 'left' ? this.leftParseError : this.rightParseError;
    if (this.mode() === 'text' || !val.trim()) {
      errSig.set(null);
      return;
    }
    const parsed = parseJsonWithLocation(val);
    errSig.set(parsed.ok ? null : parsed);
  }

  private resetNav(): void {
    this.expandedHunks.set(new Set());
    this.activeChangeIdx.set(-1);
  }
}
