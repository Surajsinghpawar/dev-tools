import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { checkInputSizeGuard } from './app-preferences';
import { copyToClipboard } from './clipboard';
import { ContextMenuItem, ContextMenuService } from './context-menu.service';
import {
  deleteNodeAtPointer,
  findMatchingPathsByKey,
  flattenJsonTree,
  formatJsonTreeKeySegment,
  inferTypeScriptTypeFromValue,
  JsonTreeRow,
  sortObjectKeysAtPointer,
  updateValueAtPointer,
} from './json-tree.util';
import { buildJsonTreeAsync, JSON_TREE_WORKER_THRESHOLD_CHARS } from './json-tree.worker';
import { buildSendToSubmenu } from './tool-context-menu';
import { HandoffTarget, ToolHandoffService } from './tool-handoff';

export { flattenJsonTree, type JsonTreeRow, type JsonTreeValueType } from './json-tree.util';

@Component({
  selector: 'app-json-tree',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tree-toolbar">
      <div class="search-wrap">
        <mat-icon>search</mat-icon>
        <input
          type="text"
          class="tree-search"
          [value]="searchQuery()"
          placeholder="Filter keys or values..."
          (input)="onSearch($event)" />
        @if (searchQuery()) {
          <button type="button" class="clear-x" (click)="searchQuery.set('')" title="Clear filter">×</button>
        }
      </div>
      <div class="tree-actions">
        @if (sizeNote()) {
          <span class="tree-status-pill" [class.is-err]="sizeLimitExceeded()">{{ sizeNote() }}</span>
        }
        @if (statusMessage()) {
          <span class="tree-status-pill">{{ statusMessage() }}</span>
        }
        @if (workerBusy()) {
          <span class="tree-status-pill">Parsing in worker…</span>
        }
        <button type="button" class="mini-btn" (click)="expandAll()">Expand All</button>
        <button type="button" class="mini-btn" (click)="collapseAll()">Collapse All</button>
      </div>
    </div>
    <div class="tree-body" role="tree" aria-label="JSON structure tree">
      @if (sizeLimitExceeded()) {
        <div class="tree-empty">{{ sizeNote() }}</div>
      } @else if (rows().length === 0) {
        <div class="tree-empty">{{ workerBusy() ? 'Parsing large JSON in Web Worker...' : 'No matching keys or values.' }}</div>
      } @else {
        @for (row of visibleRows(); track row.path) {
          <div
            class="tree-row"
            role="treeitem"
            tabindex="0"
            [attr.aria-level]="row.depth + 1"
            [attr.aria-expanded]="row.expandable ? row.expanded : null"
            [class.is-match]="row.matched"
            [style.padding-left.px]="12 + row.depth * 18"
            (keydown)="onTreeRowKeyDown($event, row)"
            (contextmenu)="openRowContextMenu($event, row)">
            @if (row.expandable) {
              <button type="button" class="chev-btn" (click)="toggleNode(row.path)" [attr.aria-label]="row.expanded ? 'Collapse node' : 'Expand node'" [title]="row.expanded ? 'Collapse' : 'Expand'">
                <mat-icon>{{ row.expanded ? 'expand_more' : 'chevron_right' }}</mat-icon>
              </button>
            } @else {
              <span class="chev-spacer"></span>
            }

            @if (row.key !== null) {
              <span class="t-key">{{ row.key }}</span>
              <span class="t-colon">:</span>
            }

            @if (editingPointer() === row.pointer) {
              <input
                type="text"
                class="tree-edit-input"
                aria-label="Edit node value"
                [value]="editingText()"
                (input)="editingText.set($any($event.target).value)"
                (keydown.enter)="commitInlineEdit(row)"
                (keydown.escape)="cancelInlineEdit()"
                (blur)="commitInlineEdit(row)"
                (click)="$event.stopPropagation()" />
            } @else {
              <span [class]="'t-val t-' + row.type">{{ row.preview }}</span>
            }

            <button
              type="button"
              class="path-pill"
              (click)="copyPath(row.path)"
              [title]="'Copy path: ' + row.path">
              {{ copiedPath() === row.path ? 'Copied!' : row.path }}
            </button>
          </div>
        }
        @if (rows().length > visibleLimit()) {
          <div class="tree-window-bar">
            <span>Showing {{ visibleRows().length }} of {{ rows().length }} nodes</span>
            <button type="button" class="mini-btn" (click)="showMoreRows()">Show +500</button>
            <button type="button" class="mini-btn" (click)="visibleLimit.set(rows().length)">Show All</button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      background: var(--dt-code-bg);
      color: var(--dt-code-fg);
    }
    .tree-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      border-bottom: 1px solid var(--dt-gutter-border);
      background: var(--dt-gutter-bg);
      flex-wrap: wrap;
    }
    .search-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 1;
      min-width: 180px;
      padding: 4px 10px;
      border-radius: 7px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(0, 0, 0, 0.22);
    }
    .search-wrap mat-icon { font-size: 16px; width: 16px; height: 16px; color: var(--dt-gutter-fg); }
    .tree-search {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--dt-code-fg);
      font-size: var(--dt-font-xs);
      outline: none;
      &::placeholder { color: var(--dt-placeholder-code); }
    }
    .clear-x { border: none; background: transparent; color: var(--dt-gutter-fg); cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px; }
    .tree-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .tree-status-pill {
      padding: 2px 8px;
      border-radius: var(--dt-radius-pill);
      font-size: var(--dt-font-xs);
      font-weight: 600;
      color: var(--dt-code-accent);
      background: var(--dt-code-accent-bg);
      border: 1px solid var(--dt-code-accent-border);
      &.is-err { color: #fca5a5; background: rgba(239, 68, 68, 0.20); border-color: rgba(252, 165, 165, 0.45); }
    }
    .tree-window-bar {
      display: flex; align-items: center; gap: 8px; padding: 8px 14px;
      border-top: 1px solid var(--dt-gutter-border); font-size: var(--dt-font-xs); color: var(--dt-gutter-fg);
    }
    .mini-btn {
      padding: 4px 9px;
      border-radius: var(--dt-radius-xs);
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: transparent;
      color: var(--dt-code-fg);
      font-size: var(--dt-font-xs);
      font-weight: 600;
      cursor: pointer;
    }
    .mini-btn:hover { border-color: var(--dt-code-accent); color: var(--dt-code-accent); }
    .tree-body {
      max-height: 520px;
      overflow: auto;
      padding: 8px 0;
      font-family: var(--dt-code-font);
      font-size: var(--dt-font-sm);
      line-height: 1.6;
    }
    .tree-row {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 2px 12px 2px 8px;
      white-space: nowrap;
    }
    .tree-row:hover { background: rgba(255, 255, 255, 0.05); }
    .tree-row.is-match { background: rgba(100, 181, 255, 0.14); }
    .tree-edit-input {
      min-width: 140px;
      padding: 1px 6px;
      border-radius: 5px;
      border: 1px solid var(--dt-code-accent);
      background: rgba(0, 0, 0, 0.35);
      color: var(--dt-code-fg);
      font: inherit;
      outline: none;
    }
    .chev-btn, .chev-spacer {
      width: 18px;
      height: 18px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .chev-btn { border: none; background: transparent; color: var(--dt-gutter-fg); cursor: pointer; padding: 0; }
    .chev-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .t-key { color: #a8d98b; }
    .t-colon { color: #d3d3df; margin-right: 4px; }
    .t-string { color: #8bd5a8; }
    .t-number { color: #79b8ff; }
    .t-boolean, .t-null { color: #ff9a62; }
    .t-object, .t-array { color: var(--dt-gutter-fg); font-style: italic; }
    .path-pill {
      margin-left: auto;
      padding: 2px 8px;
      border-radius: var(--dt-radius-pill);
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.05);
      color: var(--dt-gutter-fg);
      font-family: inherit;
      font-size: var(--dt-font-xs);
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.12s;
    }
    .tree-row:hover .path-pill,
    .path-pill:focus-visible { opacity: 1; }
    .path-pill:focus-visible { outline: 2px solid var(--dt-code-accent); outline-offset: 1px; }
    .path-pill:hover { color: #fff; border-color: var(--dt-code-accent); }
    .tree-empty { padding: 24px; text-align: center; color: var(--dt-gutter-fg); font-size: var(--dt-font-sm); }
  `],
})
export class JsonTreeComponent {
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly handoff = inject(ToolHandoffService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  readonly json = input<string>('');
  readonly editable = input<boolean>(false);
  readonly jsonChange = output<string>();

  readonly searchQuery = signal('');
  readonly collapsedPaths = signal<Set<string>>(new Set());
  readonly copiedPath = signal('');
  readonly statusMessage = signal('');
  readonly workerBusy = signal(false);

  readonly parsed = signal<unknown>(undefined);
  readonly rows = signal<JsonTreeRow[]>([]);
  readonly visibleLimit = signal(500);
  readonly visibleRows = computed(() => this.rows().slice(0, this.visibleLimit()));
  readonly sizeNote = signal('');
  readonly sizeLimitExceeded = signal(false);

  readonly editingPointer = signal<string | null>(null);
  readonly editingText = signal('');

  private buildSeq = 0;
  private statusTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly treeSendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'clean', label: 'Clean & Format JSON', icon: 'cleaning_services' },
    { path: 'json-models', label: 'JSON → TS / C# / Java', icon: 'code' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.ctxMenu.close();
      if (this.statusTimer) clearTimeout(this.statusTimer);
    });

    effect(() => {
      const raw = this.json();
      const collapsed = this.collapsedPaths();
      const query = this.searchQuery();
      const seq = ++this.buildSeq;

      if (!raw.trim()) {
        this.workerBusy.set(false);
        this.sizeNote.set('');
        this.sizeLimitExceeded.set(false);
        this.parsed.set(undefined);
        this.rows.set([]);
        return;
      }

      const guard = checkInputSizeGuard(raw);
      if (!guard.ok) {
        this.workerBusy.set(false);
        this.sizeNote.set(guard.error ?? 'Input exceeds maximum safe size');
        this.sizeLimitExceeded.set(true);
        this.parsed.set(undefined);
        this.rows.set([]);
        return;
      }
      this.sizeLimitExceeded.set(false);
      this.sizeNote.set(guard.warning ?? '');

      if (raw.length < JSON_TREE_WORKER_THRESHOLD_CHARS || typeof Worker === 'undefined') {
        this.workerBusy.set(false);
        try {
          const val = JSON.parse(raw);
          this.parsed.set(val);
          this.rows.set(flattenJsonTree(val, collapsed, query));
        } catch {
          this.parsed.set(undefined);
          this.rows.set([]);
        }
        return;
      }

      this.workerBusy.set(true);
      void buildJsonTreeAsync(raw, collapsed, query).then(res => {
        if (seq !== this.buildSeq) return;
        this.workerBusy.set(false);
        this.parsed.set(res.parsed);
        this.rows.set(res.rows);
      });
    });
  }

  onSearch(event: Event): void {
    this.visibleLimit.set(500);
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  toggleNode(path: string): void {
    this.collapsedPaths.update(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  expandAll(): void {
    this.collapsedPaths.set(new Set());
  }

  showMoreRows(): void {
    this.visibleLimit.update(v => v + 500);
  }

  onTreeRowKeyDown(event: KeyboardEvent, row: JsonTreeRow): void {
    const target = event.target as HTMLElement | null;
    if (target && target.tagName === 'INPUT') return;

    if ((event.key === 'F10' && event.shiftKey) || event.key === 'ContextMenu') {
      event.preventDefault();
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      this.openRowContextMenu(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: Math.round(rect.left + 40),
          clientY: Math.round(rect.bottom - 2),
        }),
        row
      );
      return;
    }

    if (event.key === 'ArrowRight' && row.expandable && !row.expanded) {
      event.preventDefault();
      this.toggleNode(row.path);
    } else if (event.key === 'ArrowLeft' && row.expandable && row.expanded) {
      event.preventDefault();
      this.toggleNode(row.path);
    } else if ((event.key === 'Enter' || event.key === 'F2') && this.editable()) {
      event.preventDefault();
      this.startEditNode(row);
    }
  }

  collapseAll(): void {
    const allExpandable = new Set<string>();
    const collect = (val: unknown, path: string, depth: number) => {
      if (val && typeof val === 'object') {
        if (depth > 0) allExpandable.add(path);
        if (Array.isArray(val)) {
          val.forEach((v, i) => collect(v, `${path}[${i}]`, depth + 1));
        } else {
          for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
            collect(v, `${path}${formatJsonTreeKeySegment(k)}`, depth + 1);
          }
        }
      }
    };
    const root = this.parsed();
    if (root !== undefined) collect(root, '$', 0);
    this.collapsedPaths.set(allExpandable);
  }

  async copyPath(path: string): Promise<void> {
    await this.copyText(path, path);
  }

  startEditNode(row: JsonTreeRow): void {
    if (!this.editable()) return;
    this.editingPointer.set(row.pointer);
    this.editingText.set(row.type === 'string' ? String(row.value) : JSON.stringify(row.value));
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        const inp = window.document.querySelector('.tree-edit-input') as HTMLInputElement | null;
        inp?.focus();
        inp?.select();
      }, 20);
    }
  }

  commitInlineEdit(row: JsonTreeRow): void {
    if (this.editingPointer() !== row.pointer) return;
    const raw = this.editingText();
    this.editingPointer.set(null);

    let nextVal: unknown;
    try {
      nextVal = JSON.parse(raw);
    } catch {
      nextVal = raw;
    }

    const updatedRoot = updateValueAtPointer(this.parsed(), row.pointer, nextVal);
    this.jsonChange.emit(JSON.stringify(updatedRoot, null, 2));
    this.flashStatus(`Updated ${row.path}`);
  }

  cancelInlineEdit(): void {
    this.editingPointer.set(null);
  }

  openRowContextMenu(event: MouseEvent, row: JsonTreeRow): void {
    const hasKey = row.key !== null && !/^\[\d+\]$/.test(row.key);
    const serializedValue =
      typeof row.value === 'string'
        ? row.value
        : row.type === 'object' || row.type === 'array'
          ? JSON.stringify(row.value, null, 2)
          : String(row.value);
    const nodeJsonForHandoff = () =>
      row.type === 'object' || row.type === 'array' ? JSON.stringify(row.value, null, 2) : this.json();
    const isEditable = this.editable();

    const items: ContextMenuItem[] = [
      {
        label: 'Copy JSONPath',
        icon: 'route',
        action: () => void this.copyPath(row.path),
      },
      {
        label: row.dotPath ? `Copy Dot Path (${row.dotPath})` : 'Copy Dot Path',
        icon: 'commit',
        disabled: !row.dotPath,
        disabledReason: 'Root "$" has no relative property path',
        action: () => void this.copyText(row.dotPath, row.path),
      },
      {
        label: `Copy JSON Pointer (${row.pointer || '/'})`,
        icon: 'link',
        action: () => void this.copyText(row.pointer || '/', row.path),
      },
      {
        label: 'Copy Key',
        icon: 'key',
        disabled: !hasKey,
        disabledReason: row.path === '$' ? 'Root node has no property key' : 'Array elements do not have property keys',
        action: () => { if (row.key) void this.copyText(row.key, row.path); },
      },
      {
        label: row.expandable ? 'Copy JSON Value' : 'Copy Value',
        icon: 'content_copy',
        action: () => void this.copyText(serializedValue, row.path),
      },
      {
        label: 'Copy as TypeScript Type',
        icon: 'code',
        action: () => {
          const tsType = inferTypeScriptTypeFromValue(row.value, row.key ?? 'RootModel');
          void this.copyText(tsType, row.path);
          this.flashStatus('TypeScript type copied');
        },
      },
      { kind: 'separator' },
      {
        label: hasKey ? `Find All Keys Named "${row.key}"` : 'Find All Matching Keys',
        icon: 'manage_search',
        disabled: !hasKey,
        disabledReason: 'Right-click an object property key to search all occurrences',
        action: () => {
          if (!row.key) return;
          const matches = findMatchingPathsByKey(this.parsed(), row.key);
          this.searchQuery.set(row.key);
          this.flashStatus(`Found ${matches.length} key match${matches.length === 1 ? '' : 'es'}`);
        },
      },
      {
        label: 'Send to JSONPath Tester',
        icon: 'filter_alt',
        disabled: !this.handoff || !this.json().trim(),
        disabledReason: 'JSONPath handoff unavailable',
        action: () => this.handoff?.send('jsonpath', this.json(), { expression: row.path }),
      },
      buildSendToSubmenu(this.handoff, this.treeSendTargets, nodeJsonForHandoff),
      { kind: 'separator' },
      {
        label: isEditable ? 'Sort Keys at This Node' : 'Copy Sorted Node JSON',
        icon: 'sort_by_alpha',
        disabled: row.type !== 'object',
        disabledReason: 'Only object nodes have sortable keys',
        action: () => {
          const sortedRoot = sortObjectKeysAtPointer(this.parsed(), row.pointer, true);
          if (isEditable) {
            this.jsonChange.emit(JSON.stringify(sortedRoot, null, 2));
            this.flashStatus(`Sorted keys at ${row.path}`);
          } else {
            const nodeText = JSON.stringify(
              row.type === 'object' ? sortObjectKeysAtPointer(row.value, '', true) : row.value,
              null,
              2
            );
            void this.copyText(nodeText, row.path);
            this.flashStatus('Sorted node JSON copied');
          }
        },
      },
      {
        label: 'Edit Node Value',
        icon: 'edit',
        disabled: !isEditable,
        disabledReason: 'This tree displays read-only output — edit the input editor instead',
        action: () => this.startEditNode(row),
      },
      {
        label: 'Delete Node',
        icon: 'delete_outline',
        shortcut: 'Del',
        danger: true,
        disabled: !isEditable || row.path === '$',
        disabledReason: !isEditable ? 'This tree displays read-only output' : 'Root node "$" cannot be deleted',
        action: () => {
          const nextRoot = deleteNodeAtPointer(this.parsed(), row.pointer);
          this.jsonChange.emit(JSON.stringify(nextRoot, null, 2));
          this.flashStatus(`Deleted ${row.path}`);
        },
      },
    ];

    if (row.expandable) {
      items.push(
        { kind: 'separator' },
        {
          label: row.expanded ? 'Collapse Node' : 'Expand Node',
          icon: row.expanded ? 'unfold_less' : 'unfold_more',
          action: () => this.toggleNode(row.path),
        }
      );
    }

    items.push(
      { kind: 'separator' },
      {
        label: 'Expand All',
        icon: 'unfold_more',
        action: () => this.expandAll(),
      },
      {
        label: 'Collapse All',
        icon: 'unfold_less',
        action: () => this.collapseAll(),
      }
    );

    this.ctxMenu.open(event, {
      title: row.path,
      items,
    });
  }

  private flashStatus(msg: string): void {
    this.statusMessage.set(msg);
    if (this.statusTimer) clearTimeout(this.statusTimer);
    this.statusTimer = setTimeout(() => this.statusMessage.set(''), 2400);
  }

  private async copyText(text: string, highlightPath: string): Promise<void> {
    if (await copyToClipboard(text)) {
      this.copiedPath.set(highlightPath);
      setTimeout(() => {
        if (this.copiedPath() === highlightPath) {
          this.copiedPath.set('');
        }
      }, 1500);
    }
  }
}
