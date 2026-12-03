import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';

interface DiffLine {
  type: 'added' | 'removed' | 'changed' | 'same';
  key: string;
  left?: string;
  right?: string;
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

  readonly diff = computed<DiffLine[]>(() => {
    const l = this.leftRaw();
    const r = this.rightRaw();
    if (!l.trim() || !r.trim()) return [];
    try {
      const left = JSON.parse(l);
      const right = JSON.parse(r);
      return this.diffObjects(left, right, '');
    } catch {
      return [];
    }
  });

  readonly stats = computed(() => {
    const d = this.diff();
    return {
      added:   d.filter(x => x.type === 'added').length,
      removed: d.filter(x => x.type === 'removed').length,
      changed: d.filter(x => x.type === 'changed').length,
      same:    d.filter(x => x.type === 'same').length,
    };
  });

  onInput(side: 'left' | 'right', event: Event): void {
    const val = (event.target as HTMLElement).innerText;
    if (side === 'left') {
      this.leftRaw.set(val);
      try { JSON.parse(val); this.leftError.set(''); } catch { this.leftError.set('Invalid JSON'); }
    } else {
      this.rightRaw.set(val);
      try { JSON.parse(val); this.rightError.set(''); } catch { this.rightError.set('Invalid JSON'); }
    }
  }

  private diffObjects(left: any, right: any, prefix: string): DiffLine[] {
    const lines: DiffLine[] = [];
    const allKeys = new Set([...Object.keys(left ?? {}), ...Object.keys(right ?? {})]);

    for (const key of allKeys) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      const hasLeft = Object.prototype.hasOwnProperty.call(left ?? {}, key);
      const hasRight = Object.prototype.hasOwnProperty.call(right ?? {}, key);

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
