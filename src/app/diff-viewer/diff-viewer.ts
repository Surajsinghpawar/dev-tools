import { AfterViewInit, Component, computed, DestroyRef, effect, ElementRef, HostListener, inject, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DesignerHistory } from '../schema-designer/history.util';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../shared/clipboard';
import { CodeEditorComponent } from '../shared/code-editor';
import { ContextMenuItem, ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { MonacoDiffEditorComponent } from '../shared/monaco-diff-editor';
import { CodeEditorMarker } from '../shared/monaco-loader.service';
import { OutputActionsComponent, OutputCopyVariant } from '../shared/output-actions';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { buildShareUrl, HandoffTarget, readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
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
  applyDiffValueToJson,
  buildJsonPatchOperations,
  buildUnifiedPatch,
  collapseUnchangedRuns,
  computeTextDiffWithOptions,
  detectDiffSyntaxLanguage,
  diffAstObjects,
  diffRowToJsonPatchOp,
  enrichDiffLines,
  formatLosslessNode,
  JsonAstNode,
  parseLosslessJson,
  prepareAstPair,
  TableDiffRow,
} from './diff-viewer.util';
import { createDiffWorkerClient, DIFF_WORKER_CHAR_THRESHOLD } from './diff-viewer.worker';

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
  imports: [
    MatCardModule,
    MatIconModule,
    SyntaxHighlightInputDirective,
    CodeEditorComponent,
    MonacoDiffEditorComponent,
    OutputActionsComponent,
    ToolShellComponent,
    EditorPanelComponent,
  ],
  standalone: true,
  templateUrl: './diff-viewer.html',
  styleUrl: './diff-viewer.scss'
})
export class DiffViewerTool implements OnInit, AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly diffHistory = new DesignerHistory<{ left: string; right: string; ignoreKeys: string }>(40);
  readonly historyTick = signal(0);
  readonly canUndo = computed(() => {
    this.historyTick();
    return this.diffHistory.canUndo;
  });
  readonly canRedo = computed(() => {
    this.historyTick();
    return this.diffHistory.canRedo;
  });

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

  readonly viewMode = signal<'line' | 'side' | 'table' | 'monaco'>('line');
  readonly useMonacoInputs = signal(false);
  readonly monacoSideBySide = signal(true);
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
  readonly editorHeight = signal<number | null>(235);
  readonly pasteNextSide = signal<'left' | 'right'>('left');

  readonly diffBusy = signal(false);
  private readonly asyncDiffLines = signal<DiffLine[] | null>(null);
  private readonly diffWorkerClient = createDiffWorkerClient();

  readonly expandedHunks = signal<ReadonlySet<string>>(new Set());
  readonly activeChangeIdx = signal(-1);
  readonly copyMenuOpen = signal(false);
  readonly copied = signal(false);
  readonly shared = signal(false);
  readonly copyLabel = signal('Copy Diff');

  readonly diffCopyVariants = computed<OutputCopyVariant[]>(() => [
    { id: 'changes', label: 'Copy changes only', icon: 'filter_list', action: () => void this.copyChangesOnly() },
    { id: 'patch', label: 'Copy unified diff patch', icon: 'difference', action: () => void this.copyPatch() },
    ...(this.parsedPair()
      ? [{ id: 'json-patch', label: 'Copy RFC 6902 JSON Patch', icon: 'data_object', action: () => void this.copyJsonPatch() }]
      : []),
    { id: 'download', label: 'Download .diff', icon: 'download', action: () => this.downloadDiff() },
  ]);

  readonly leftErrorText = computed(() => {
    const err = this.leftParseError();
    return err ? `Ln ${err.line}, Col ${err.column}: ${err.message}` : '';
  });
  readonly rightErrorText = computed(() => {
    const err = this.rightParseError();
    return err ? `Ln ${err.line}, Col ${err.column}: ${err.message}` : '';
  });

  readonly diffSyntaxLang = computed(() =>
    detectDiffSyntaxLanguage(`${this.leftRaw()}\n${this.rightRaw()}`, this.mode())
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.diffWorkerClient.destroy());

    effect(() => {
      const m = this.mode();
      const l = this.leftRaw();
      const r = this.rightRaw();
      const ic = this.ignoreCase();
      const iw = this.ignoreWhitespace();
      const ib = this.ignoreBlankLines();
      const pair = this.parsedPair();

      let srcA = '';
      let srcB = '';
      let opts = { ignoreCase: ic, ignoreWhitespace: iw, ignoreBlankLines: ib };
      if (m === 'text') {
        srcA = l;
        srcB = r;
      } else {
        if (!pair) {
          this.diffBusy.set(false);
          this.asyncDiffLines.set(null);
          return;
        }
        srcA = formatLosslessNode(pair.left);
        srcB = formatLosslessNode(pair.right);
        opts = { ignoreCase: false, ignoreWhitespace: false, ignoreBlankLines: false };
      }

      if (srcA.length + srcB.length < DIFF_WORKER_CHAR_THRESHOLD || typeof Worker === 'undefined') {
        this.diffBusy.set(false);
        this.asyncDiffLines.set(null);
        return;
      }

      this.diffBusy.set(true);
      void this.diffWorkerClient.run(srcA, srcB, opts).then(res => {
        if (res.cancelled) return;
        this.diffBusy.set(false);
        this.asyncDiffLines.set(res.lines);
      });
    });
  }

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

  readonly syncLineDiff = computed<DiffLine[]>(() => {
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

  readonly lineDiff = computed<DiffLine[]>(() => this.asyncDiffLines() ?? this.syncLineDiff());

  readonly enriched = computed(() => enrichDiffLines(this.lineDiff(), this.diffSyntaxLang()));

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

  readonly sbsColMinPx = computed(() => {
    let maxLen = 0;
    for (const row of this.visibleSideRows()) {
      if (row.kind !== 'line') continue;
      let leftLen = 0;
      for (const s of row.leftSpans) leftLen += s.text.length;
      let rightLen = 0;
      for (const s of row.rightSpans) rightLen += s.text.length;
      if (leftLen > maxLen) maxLen = leftLen;
      if (rightLen > maxLen) maxLen = rightLen;
    }
    return maxLen > 48 ? Math.ceil(maxLen * 8.2 + 96) : 0;
  });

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

  readonly effectiveAnchorPos = computed(() => {
    const anchors = this.changeAnchorIndices();
    if (!anchors.length) return -1;
    const pos = this.activeAnchorPos();
    return pos === -1 ? 0 : pos;
  });

  readonly effectiveActiveIdx = computed(() => {
    const anchors = this.changeAnchorIndices();
    const pos = this.effectiveAnchorPos();
    return pos >= 0 && pos < anchors.length ? anchors[pos] : -1;
  });

  readonly canPrev = computed(() => {
    const anchors = this.changeAnchorIndices();
    if (!anchors.length) return false;
    return this.effectiveAnchorPos() > 0;
  });

  readonly canNext = computed(() => {
    const anchors = this.changeAnchorIndices();
    if (!anchors.length) return false;
    return this.effectiveAnchorPos() < anchors.length - 1;
  });

  readonly navCounterLabel = computed(() => {
    const total = this.changeAnchorIndices().length;
    if (!total) return '';
    return `${this.effectiveAnchorPos() + 1} of ${total}`;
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
    this.toolActions.register(this.destroyRef, () => [
      { id: 'diff-mode-json', label: 'Diff Viewer: Switch to JSON Diff', icon: 'data_object', category: 'Diff Viewer', run: () => this.setMode('json') },
      { id: 'diff-mode-text', label: 'Diff Viewer: Switch to Text Diff', icon: 'notes', category: 'Diff Viewer', run: () => this.setMode('text') },
      { id: 'diff-view-table', label: 'Diff Viewer: Key Table View', icon: 'table_chart', category: 'Diff Viewer', disabled: this.mode() !== 'json', run: () => this.viewMode.set('table') },
      { id: 'diff-view-monaco', label: 'Diff Viewer: Monaco IDE Diff View', icon: 'difference', category: 'Diff Viewer', run: () => this.viewMode.set('monaco') },
      { id: 'diff-toggle-monaco-inputs', label: 'Diff Viewer: Toggle Monaco Input Editors', icon: 'code', category: 'Diff Viewer', run: () => this.useMonacoInputs.update(v => !v) },
      { id: 'diff-swap', label: 'Diff Viewer: Swap A & B', icon: 'swap_horiz', category: 'Diff Viewer', disabled: !this.leftRaw() && !this.rightRaw(), run: () => this.swap() },
      { id: 'diff-undo', label: 'Diff Viewer: Undo', icon: 'undo', shortcut: 'Ctrl+Z', category: 'Diff Viewer', disabled: !this.canUndo(), run: () => this.undo() },
      { id: 'diff-redo', label: 'Diff Viewer: Redo', icon: 'redo', shortcut: 'Ctrl+Y', category: 'Diff Viewer', disabled: !this.canRedo(), run: () => this.redo() },
    ]);
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('diff');
    const sharedState = readShareState<{
      mode?: 'json' | 'text';
      viewMode?: 'line' | 'side' | 'table' | 'monaco';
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
    } else {
      let restoredDraft = false;
      const draftRaw = readToolDraft('diff');
      if (draftRaw && !this.leftRaw() && !this.rightRaw()) {
        try {
          const parsed = JSON.parse(draftRaw) as {
            mode?: 'json' | 'text';
            left?: string;
            right?: string;
            ignoreKeys?: string;
          };
          if (parsed && (parsed.left || parsed.right)) {
            if (parsed.mode === 'text' || parsed.mode === 'json') this.mode.set(parsed.mode);
            if (typeof parsed.ignoreKeys === 'string') this.ignoreKeysInput.set(parsed.ignoreKeys);
            this.setBothSides(parsed.left ?? '', parsed.right ?? '', false);
            restoredDraft = true;
          }
        } catch {
          // Ignore invalid draft JSON.
        }
      }
      if (!restoredDraft && !this.leftRaw() && !this.rightRaw() && shouldAutoLoadExample('diff')) {
        this.loadExample();
      }
    }
  }

  @HostListener('window:keydown', ['$event'])
  onDiffWindowKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.redo();
    }
  }

  undo(): void {
    const prev = this.diffHistory.undo({
      left: this.leftRaw(),
      right: this.rightRaw(),
      ignoreKeys: this.ignoreKeysInput(),
    });
    if (prev) {
      this.ignoreKeysInput.set(prev.ignoreKeys);
      this.setBothSides(prev.left, prev.right, false);
      this.historyTick.update(v => v + 1);
    }
  }

  redo(): void {
    const next = this.diffHistory.redo({
      left: this.leftRaw(),
      right: this.rightRaw(),
      ignoreKeys: this.ignoreKeysInput(),
    });
    if (next) {
      this.ignoreKeysInput.set(next.ignoreKeys);
      this.setBothSides(next.left, next.right, false);
      this.historyTick.update(v => v + 1);
    }
  }

  private pushHistorySnapshot(): void {
    this.diffHistory.push({
      left: this.leftRaw(),
      right: this.rightRaw(),
      ignoreKeys: this.ignoreKeysInput(),
    });
    this.historyTick.update(v => v + 1);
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
    this.ctxMenu.close();
    if (this.pasteSeqTimer) clearTimeout(this.pasteSeqTimer);
  }

  openTableRowContextMenu(event: MouseEvent, row: TableDiffRow): void {
    const patchOp = diffRowToJsonPatchOp(row);
    const patchJson = patchOp ? JSON.stringify([patchOp], null, 2) : '';
    const isSame = row.type === 'same';

    const items: ContextMenuItem[] = [
      {
        label: 'Copy Key Path',
        icon: 'key',
        action: () => void this.flashCopied(row.key, 'Key copied'),
      },
      {
        label: 'Copy Original Value',
        icon: 'content_copy',
        disabled: row.left === undefined,
        disabledReason: 'Key did not exist in Original (JSON A)',
        action: () => { if (row.left !== undefined) void this.flashCopied(String(row.left), 'Original copied'); },
      },
      {
        label: 'Copy Modified Value',
        icon: 'content_copy',
        disabled: row.right === undefined,
        disabledReason: 'Key was removed in Modified (JSON B)',
        action: () => { if (row.right !== undefined) void this.flashCopied(String(row.right), 'Modified copied'); },
      },
      {
        label: 'Copy as JSON Patch (RFC 6902)',
        icon: 'code',
        disabled: !patchOp,
        disabledReason: 'Unchanged rows do not generate a JSON Patch op',
        action: () => void this.flashCopied(patchJson, 'JSON Patch copied'),
      },
      {
        label: 'Copy Row Summary',
        icon: 'difference',
        action: () =>
          void this.flashCopied(
            `[${row.type.toUpperCase()}] ${row.key}: ${row.left ?? '—'} -> ${row.right ?? '—'}`,
            'Row diff copied'
          ),
      },
      { kind: 'separator' },
      {
        label: `Ignore Key "${row.key}"`,
        icon: 'visibility_off',
        action: () => this.ignoreDiffKey(row.key),
      },
      {
        label: 'Accept Change (B → A)',
        icon: 'done',
        disabled: isSame,
        disabledReason: 'Original and Modified already match',
        action: () => this.acceptOrRevertRow(row, 'accept'),
      },
      {
        label: 'Revert Change (A → B)',
        icon: 'undo',
        disabled: isSame,
        disabledReason: 'Original and Modified already match',
        action: () => this.acceptOrRevertRow(row, 'revert'),
      },
      buildSendToSubmenu(this.handoff, this.sendTargets, () => this.diffPayloadText(), 'Load inputs first to send diff'),
      ...(this.canUndo()
        ? [
            { kind: 'separator' as const },
            {
              label: 'Undo Last Diff Edit',
              icon: 'undo',
              shortcut: 'Ctrl+Z',
              action: () => this.undo(),
            },
          ]
        : []),
    ];

    this.ctxMenu.open(event, {
      title: `${row.key} (${row.type})`,
      items,
    });
  }

  ignoreDiffKey(keyPath: string): void {
    this.pushHistorySnapshot();
    const existing = parseIgnoreList(this.ignoreKeysInput());
    if (!existing.includes(keyPath)) {
      this.ignoreKeysInput.set([...existing, keyPath].join(', '));
      this.resetNav();
      this.persistDraft();
    }
  }

  acceptOrRevertRow(row: TableDiffRow, dir: 'accept' | 'revert'): void {
    if (row.type === 'same' || this.mode() !== 'json') return;
    this.pushHistorySnapshot();
    try {
      if (dir === 'accept') {
        const nextLeft = applyDiffValueToJson(this.leftRaw(), row.key, row.right);
        this.setSingleSide('left', nextLeft, false);
      } else {
        const nextRight = applyDiffValueToJson(this.rightRaw(), row.key, row.left);
        this.setSingleSide('right', nextRight, false);
      }
      this.persistDraft();
    } catch {
      // Preserve existing text if structural update cannot parse.
    }
  }

  startResize(event: MouseEvent): void {
    event.preventDefault();
    this.isResizing = true;
    this.resizeStartY = event.clientY;
    this.resizeStartH = this.editorHeight() ?? 235;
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

  readonly leftMarkers = computed<CodeEditorMarker[]>(() => {
    const err = this.leftParseError();
    return err ? [{ line: err.line, column: err.column, message: err.message, severity: 'error' }] : [];
  });

  readonly rightMarkers = computed<CodeEditorMarker[]>(() => {
    const err = this.rightParseError();
    return err ? [{ line: err.line, column: err.column, message: err.message, severity: 'error' }] : [];
  });

  onMonacoSideChange(side: 'left' | 'right', val: string): void {
    const current = side === 'left' ? this.leftRaw() : this.rightRaw();
    if (current !== val) {
      this.updateSide(side, val);
    }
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

  onSidePasteText(side: 'left' | 'right', text: string): void {
    this.setSingleSide(side, text);
    this.resetEditorScrolls();
  }

  onSideFileLoad(side: 'left' | 'right', payload: { filename: string; content: string }): void {
    this.setSingleSide(side, payload.content);
    this.resetEditorScrolls();
  }

  stepChange(delta: 1 | -1): void {
    const anchors = this.changeAnchorIndices();
    if (!anchors.length) return;
    const curPos = this.effectiveAnchorPos();
    const nextPos = Math.max(0, Math.min(anchors.length - 1, curPos + delta));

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

  async copyJsonPatch(): Promise<void> {
    if (this.mode() !== 'json' || !this.parsedPair()) return;
    try {
      const operations = buildJsonPatchOperations(this.leftRaw(), this.rightRaw());
      await this.flashCopied(JSON.stringify(operations, null, 2), 'JSON Patch Copied');
    } catch {
      // Invalid JSON is already explained in the corresponding input editor.
    }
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

  private setBothSides(left: string, right: string, recordHist = true): void {
    if (recordHist && (this.leftRaw() || this.rightRaw())) {
      this.pushHistorySnapshot();
    }
    this.setSingleSide('left', left, false);
    this.setSingleSide('right', right, false);
    this.persistDraft();
  }

  private setSingleSide(side: 'left' | 'right', val: string, recordHist = true): void {
    if (recordHist) this.pushHistorySnapshot();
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
    this.persistDraft();
  }

  private persistDraft(): void {
    saveToolDraft(
      'diff',
      JSON.stringify({
        mode: this.mode(),
        left: this.leftRaw(),
        right: this.rightRaw(),
        ignoreKeys: this.ignoreKeysInput(),
      })
    );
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
