import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

export interface DiffLine {
  type: 'added' | 'removed' | 'same';
  text: string;
  lineA?: number;
  lineB?: number;
}

const MAX_DP_CELLS = 2_000_000;

/** Computes line-by-line diff with common prefix/suffix trimming and bounded LCS DP. */
export function computeLineDiff(leftText: string, rightText: string): DiffLine[] {
  if (!leftText && !rightText) return [];
  const a = leftText.split('\n');
  const b = rightText.split('\n');

  let prefix = 0;
  const minLen = Math.min(a.length, b.length);
  while (prefix < minLen && a[prefix] === b[prefix]) prefix++;

  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix++;
  }

  const result: DiffLine[] = [];
  for (let i = 0; i < prefix; i++) {
    result.push({ type: 'same', text: a[i], lineA: i + 1, lineB: i + 1 });
  }

  const midA = a.slice(prefix, a.length - suffix);
  const midB = b.slice(prefix, b.length - suffix);
  const m = midA.length;
  const n = midB.length;

  if (m === 0) {
    for (let j = 0; j < n; j++) {
      result.push({ type: 'added', text: midB[j], lineB: prefix + j + 1 });
    }
  } else if (n === 0) {
    for (let i = 0; i < m; i++) {
      result.push({ type: 'removed', text: midA[i], lineA: prefix + i + 1 });
    }
  } else if (m * n <= MAX_DP_CELLS) {
    const cols = n + 1;
    const dp = new Int32Array((m + 1) * cols);
    for (let i = 1; i <= m; i++) {
      const row = i * cols;
      const prevRow = (i - 1) * cols;
      const lineA = midA[i - 1];
      for (let j = 1; j <= n; j++) {
        dp[row + j] = lineA === midB[j - 1]
          ? dp[prevRow + j - 1] + 1
          : Math.max(dp[prevRow + j], dp[row + j - 1]);
      }
    }

    const midDiff: DiffLine[] = [];
    let i = m;
    let j = n;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && midA[i - 1] === midB[j - 1]) {
        midDiff.push({ type: 'same', text: midA[i - 1], lineA: prefix + i, lineB: prefix + j });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i * cols + (j - 1)] >= dp[(i - 1) * cols + j])) {
        midDiff.push({ type: 'added', text: midB[j - 1], lineB: prefix + j });
        j--;
      } else {
        midDiff.push({ type: 'removed', text: midA[i - 1], lineA: prefix + i });
        i--;
      }
    }
    midDiff.reverse();
    result.push(...midDiff);
  } else {
    // Fast bounded fallback for very large inputs to avoid excessive memory allocation.
    const window = 64;
    let i = 0;
    let j = 0;
    while (i < m || j < n) {
      if (i < m && j < n && midA[i] === midB[j]) {
        result.push({ type: 'same', text: midA[i], lineA: prefix + i + 1, lineB: prefix + j + 1 });
        i++;
        j++;
        continue;
      }
      let nextB = -1;
      for (let k = j + 1; k < Math.min(n, j + window); k++) {
        if (i < m && midA[i] === midB[k]) { nextB = k; break; }
      }
      let nextA = -1;
      for (let k = i + 1; k < Math.min(m, i + window); k++) {
        if (j < n && midA[k] === midB[j]) { nextA = k; break; }
      }
      if (nextB !== -1 && (nextA === -1 || nextB - j <= nextA - i)) {
        while (j < nextB) {
          result.push({ type: 'added', text: midB[j], lineB: prefix + j + 1 });
          j++;
        }
      } else if (nextA !== -1) {
        while (i < nextA) {
          result.push({ type: 'removed', text: midA[i], lineA: prefix + i + 1 });
          i++;
        }
      } else {
        if (i < m) {
          result.push({ type: 'removed', text: midA[i], lineA: prefix + i + 1 });
          i++;
        }
        if (j < n) {
          result.push({ type: 'added', text: midB[j], lineB: prefix + j + 1 });
          j++;
        }
      }
    }
  }

  for (let s = 0; s < suffix; s++) {
    const idxA = a.length - suffix + s;
    const idxB = b.length - suffix + s;
    result.push({ type: 'same', text: a[idxA], lineA: idxA + 1, lineB: idxB + 1 });
  }

  return result;
}

@Component({
  selector: 'app-text-diff',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './text-diff.html',
  styleUrl: './text-diff.scss'
})
export class TextDiff {
  readonly leftText = signal('');
  readonly rightText = signal('');
  readonly diff = signal<DiffLine[]>([]);
  readonly stats = signal({ added: 0, removed: 0, same: 0 });
  readonly showSame = signal(true);

  onLeft(e: Event): void { this.leftText.set((e.target as HTMLTextAreaElement).value); this.compute(); }
  onRight(e: Event): void { this.rightText.set((e.target as HTMLTextAreaElement).value); this.compute(); }

  private compute(): void {
    const lines = computeLineDiff(this.leftText(), this.rightText());
    let added = 0;
    let removed = 0;
    let same = 0;
    for (const line of lines) {
      if (line.type === 'added') added++;
      else if (line.type === 'removed') removed++;
      else same++;
    }
    this.diff.set(lines);
    this.stats.set({ added, removed, same });
  }
}
