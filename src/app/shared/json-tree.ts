import { Component, computed, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from './clipboard';
import { flattenJsonTree, formatJsonTreeKeySegment, JsonTreeRow } from './json-tree.util';

export { flattenJsonTree, type JsonTreeRow, type JsonTreeValueType } from './json-tree.util';

@Component({
  selector: 'app-json-tree',
  standalone: true,
  imports: [MatIconModule],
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
        <button type="button" class="mini-btn" (click)="expandAll()">Expand All</button>
        <button type="button" class="mini-btn" (click)="collapseAll()">Collapse All</button>
      </div>
    </div>
    <div class="tree-body">
      @if (rows().length === 0) {
        <div class="tree-empty">No matching keys or values.</div>
      } @else {
        @for (row of rows(); track row.path) {
          <div class="tree-row" [class.is-match]="row.matched" [style.padding-left.px]="12 + row.depth * 18">
            @if (row.expandable) {
              <button type="button" class="chev-btn" (click)="toggleNode(row.path)" [title]="row.expanded ? 'Collapse' : 'Expand'">
                <mat-icon>{{ row.expanded ? 'expand_more' : 'chevron_right' }}</mat-icon>
              </button>
            } @else {
              <span class="chev-spacer"></span>
            }

            @if (row.key !== null) {
              <span class="t-key">{{ row.key }}</span>
              <span class="t-colon">:</span>
            }

            <span [class]="'t-val t-' + row.type">{{ row.preview }}</span>

            <button
              type="button"
              class="path-pill"
              (click)="copyPath(row.path)"
              [title]="'Copy path: ' + row.path">
              {{ copiedPath() === row.path ? 'Copied!' : row.path }}
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; background: var(--app-code-bg); color: var(--app-code-fg); min-height: 220px; }
    .tree-toolbar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 8px 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.02);
    }
    .search-wrap {
      flex: 1 1 180px;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(0, 0, 0, 0.25);
    }
    .search-wrap mat-icon { font-size: 15px; width: 15px; height: 15px; color: #858ba0; }
    .tree-search {
      flex: 1;
      border: none;
      outline: none;
      background: transparent;
      color: var(--app-code-fg);
      font-size: 12px;
      font-family: inherit;
    }
    .clear-x { border: none; background: transparent; color: #858ba0; cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px; }
    .tree-actions { display: flex; gap: 6px; }
    .mini-btn {
      padding: 4px 9px;
      border-radius: 6px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: transparent;
      color: #c2c7d6;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
    .mini-btn:hover { border-color: var(--app-purple); color: var(--app-purple); }
    .tree-body {
      max-height: 520px;
      overflow: auto;
      padding: 8px 0;
      font-family: 'Cascadia Code', 'Fira Code', monospace;
      font-size: 12.5px;
      line-height: 1.6;
    }
    .tree-row {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 2px 12px 2px 8px;
      white-space: nowrap;
    }
    .tree-row:hover { background: rgba(255, 255, 255, 0.04); }
    .tree-row.is-match { background: rgba(100, 181, 255, 0.12); }
    .chev-btn, .chev-spacer {
      width: 18px;
      height: 18px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .chev-btn { border: none; background: transparent; color: #858ba0; cursor: pointer; padding: 0; }
    .chev-btn mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .t-key { color: #a8d98b; }
    .t-colon { color: #d3d3df; margin-right: 4px; }
    .t-string { color: #8bd5a8; }
    .t-number { color: #79b8ff; }
    .t-boolean, .t-null { color: #ff9a62; }
    .t-object, .t-array { color: #858ba0; font-style: italic; }
    .path-pill {
      margin-left: auto;
      padding: 1px 7px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(255, 255, 255, 0.04);
      color: #858ba0;
      font-family: inherit;
      font-size: 10.5px;
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.12s;
    }
    .tree-row:hover .path-pill,
    .path-pill:focus-visible { opacity: 1; }
    .path-pill:focus-visible { outline: 2px solid var(--app-purple); outline-offset: 1px; }
    .path-pill:hover { color: #fff; border-color: var(--app-purple); }
    .tree-empty { padding: 24px; text-align: center; color: #858ba0; font-size: 12.5px; }
  `],
})
export class JsonTreeComponent {
  readonly json = input<string>('');
  readonly searchQuery = signal('');
  readonly collapsedPaths = signal<Set<string>>(new Set());
  readonly copiedPath = signal('');

  readonly parsed = computed<unknown>(() => {
    const raw = this.json();
    if (!raw.trim()) return undefined;
    try {
      return JSON.parse(raw);
    } catch {
      return undefined;
    }
  });

  readonly rows = computed<JsonTreeRow[]>(() => {
    const val = this.parsed();
    if (val === undefined) return [];
    return flattenJsonTree(val, this.collapsedPaths(), this.searchQuery());
  });

  onSearch(event: Event): void {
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
    if (await copyToClipboard(path)) {
      this.copiedPath.set(path);
      setTimeout(() => this.copiedPath.set(''), 1500);
    }
  }
}
