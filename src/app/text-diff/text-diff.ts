import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

interface DiffLine {
  type: 'added' | 'removed' | 'same';
  text: string;
  lineA?: number;
  lineB?: number;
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
    const a = this.leftText().split('\n');
    const b = this.rightText().split('\n');
    const lines = this.lcs(a, b);
    const added = lines.filter(l => l.type === 'added').length;
    const removed = lines.filter(l => l.type === 'removed').length;
    const same = lines.filter(l => l.type === 'same').length;
    this.diff.set(lines);
    this.stats.set({ added, removed, same });
  }

  private lcs(a: string[], b: string[]): DiffLine[] {
    const m = a.length, n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++)
        dp[i][j] = a[i-1] === b[j-1] ? dp[i-1][j-1] + 1 : Math.max(dp[i-1][j], dp[i][j-1]);

    const result: DiffLine[] = [];
    let i = m, j = n;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && a[i-1] === b[j-1]) {
        result.unshift({ type: 'same', text: a[i-1], lineA: i, lineB: j });
        i--; j--;
      } else if (j > 0 && (i === 0 || dp[i][j-1] >= dp[i-1][j])) {
        result.unshift({ type: 'added', text: b[j-1], lineB: j });
        j--;
      } else {
        result.unshift({ type: 'removed', text: a[i-1], lineA: i });
        i--;
      }
    }
    return result;
  }
}
