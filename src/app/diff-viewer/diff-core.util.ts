import { computeLineDiff, DiffLine } from './line-diff.util';

export interface TextDiffOptions {
  ignoreCase: boolean;
  ignoreWhitespace: boolean;
  ignoreBlankLines: boolean;
}

/** Computes line diff while optionally ignoring case, extra whitespace, or blank lines cleanly. */
export function computeTextDiffWithOptions(
  leftText: string,
  rightText: string,
  opts: TextDiffOptions
): DiffLine[] {
  if (!leftText && !rightText) return [];
  const normalize = (line: string) => {
    let s = line;
    if (opts.ignoreWhitespace) s = s.trim().replace(/[ \t]+/g, ' ');
    if (opts.ignoreCase) s = s.toLowerCase();
    return s;
  };

  const prep = (raw: string) => {
    const lines = raw.split('\n').map((text, idx) => ({ lineNo: idx + 1, text, key: normalize(text) }));
    return opts.ignoreBlankLines ? lines.filter(l => l.text.trim().length > 0) : lines;
  };

  const a = prep(leftText);
  const b = prep(rightText);
  const m = a.length;
  const n = b.length;

  if (m * n > 2_000_000) {
    return computeLineDiff(a.map(x => x.key).join('\n'), b.map(x => x.key).join('\n'));
  }

  const dp = new Int32Array((m + 1) * (n + 1));
  const cols = n + 1;
  for (let i = 1; i <= m; i++) {
    const keyA = a[i - 1].key;
    for (let j = 1; j <= n; j++) {
      dp[i * cols + j] = keyA === b[j - 1].key
        ? dp[(i - 1) * cols + (j - 1)] + 1
        : Math.max(dp[(i - 1) * cols + j], dp[i * cols + (j - 1)]);
    }
  }

  const out: DiffLine[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1].key === b[j - 1].key) {
      out.push({ type: 'same', text: a[i - 1].text, lineA: a[i - 1].lineNo, lineB: b[j - 1].lineNo });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i * cols + (j - 1)] >= dp[(i - 1) * cols + j])) {
      out.push({ type: 'added', text: b[j - 1].text, lineB: b[j - 1].lineNo });
      j--;
    } else {
      out.push({ type: 'removed', text: a[i - 1].text, lineA: a[i - 1].lineNo });
      i--;
    }
  }
  out.reverse();
  return out;
}
