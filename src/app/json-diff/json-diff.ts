import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { computeLineDiff, DiffLine as TextDiffLine } from '../text-diff/text-diff';

interface TableDiffRow {
  type: 'added' | 'removed' | 'changed' | 'same';
  key: string;
  left?: string;
  right?: string;
}

function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonKeysDeep);
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortJsonKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

@Component({
  selector: 'app-json-diff',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './json-diff.html',
  styleUrl: './json-diff.scss'
})
export class JsonDiff {
  readonly leftRaw = signal('');
  readonly rightRaw = signal('');
  readonly leftError = signal('');
  readonly rightError = signal('');
  readonly viewMode = signal<'line' | 'table'>('line');
  readonly showSame = signal(true);
  readonly sortKeys = signal(true);

  private readonly parsedPair = computed<{ left: unknown; right: unknown } | null>(() => {
    const l = this.leftRaw();
    const r = this.rightRaw();
    if (!l.trim() || !r.trim()) return null;
    try {
      return { left: JSON.parse(l), right: JSON.parse(r) };
    } catch {
      return null;
    }
  });

  readonly lineDiff = computed<TextDiffLine[]>(() => {
    const pair = this.parsedPair();
    if (!pair) return [];
    const lObj = this.sortKeys() ? sortJsonKeysDeep(pair.left) : pair.left;
    const rObj = this.sortKeys() ? sortJsonKeysDeep(pair.right) : pair.right;
    return computeLineDiff(JSON.stringify(lObj, null, 2), JSON.stringify(rObj, null, 2));
  });

  readonly diff = computed<TableDiffRow[]>(() => {
    const pair = this.parsedPair();
    if (!pair) return [];
    return this.diffObjects(pair.left, pair.right, '');
  });

  readonly stats = computed(() => {
    if (this.viewMode() === 'line') {
      const lines = this.lineDiff();
      return {
        added: lines.filter(x => x.type === 'added').length,
        removed: lines.filter(x => x.type === 'removed').length,
        changed: 0,
        same: lines.filter(x => x.type === 'same').length,
      };
    }
    const d = this.diff();
    return {
      added:   d.filter(x => x.type === 'added').length,
      removed: d.filter(x => x.type === 'removed').length,
      changed: d.filter(x => x.type === 'changed').length,
      same:    d.filter(x => x.type === 'same').length,
    };
  });

  readonly hasDifferences = computed(() => {
    const s = this.stats();
    return s.added > 0 || s.removed > 0 || s.changed > 0;
  });

  onInput(side: 'left' | 'right', event: Event): void {
    const el = event.target as HTMLElement;
    setTimeout(() => this.updateSide(side, el.innerText));
  }

  onPaste(side: 'left' | 'right', event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    const el = event.target as HTMLElement;
    setTimeout(() => this.updateSide(side, el.innerText));
  }

  private updateSide(side: 'left' | 'right', val: string): void {
    if (side === 'left') {
      this.leftRaw.set(val);
      if (!val.trim()) { this.leftError.set(''); return; }
      try { JSON.parse(val); this.leftError.set(''); } catch { this.leftError.set('Invalid JSON'); }
    } else {
      this.rightRaw.set(val);
      if (!val.trim()) { this.rightError.set(''); return; }
      try { JSON.parse(val); this.rightError.set(''); } catch { this.rightError.set('Invalid JSON'); }
    }
  }

  private diffObjects(left: any, right: any, prefix: string): TableDiffRow[] {
    if (
      left === null || right === null ||
      typeof left !== 'object' || typeof right !== 'object' ||
      Array.isArray(left) !== Array.isArray(right)
    ) {
      const lv = JSON.stringify(left);
      const rv = JSON.stringify(right);
      return [{ type: lv === rv ? 'same' : 'changed', key: prefix || '$', left: lv, right: rv }];
    }

    const lines: TableDiffRow[] = [];
    const allKeys = new Set([...Object.keys(left), ...Object.keys(right)]);

    for (const key of allKeys) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      const hasLeft = Object.hasOwn(left, key);
      const hasRight = Object.hasOwn(right, key);

      if (!hasLeft) {
        lines.push({ type: 'added', key: fullKey, right: JSON.stringify(right[key]) });
      } else if (!hasRight) {
        lines.push({ type: 'removed', key: fullKey, left: JSON.stringify(left[key]) });
      } else if (
        typeof left[key] === 'object' && left[key] !== null &&
        typeof right[key] === 'object' && right[key] !== null &&
        !Array.isArray(left[key]) && !Array.isArray(right[key])
      ) {
        lines.push(...this.diffObjects(left[key], right[key], fullKey));
      } else {
        const lv = JSON.stringify(left[key]);
        const rv = JSON.stringify(right[key]);
        lines.push({ type: lv === rv ? 'same' : 'changed', key: fullKey, left: lv, right: rv });
      }
    }
    return lines;
  }
}
