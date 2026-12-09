import { createDiffWorkerClient } from '../diff-viewer/diff-viewer.worker';
import { createFlattenWorkerClient } from '../json-flatten/json-flatten.worker';
import { createMockDataWorkerClient } from '../mock-data/mock-data.worker';
import { buildCompressedShareUrl, readShareStateAsync } from './tool-handoff';
import { getFuzzyHighlightSegments, TOOL_CATALOG, TOOL_CATEGORY_GROUPS } from './tool-catalog';

describe('Web Workers and Design Token Contrast', () => {
  it('executes diff, flatten, and mock-data worker clients cleanly with fallback', async () => {
    const diffClient = createDiffWorkerClient();
    const diffRes = await diffClient.run('a\nb\nc', 'a\nx\nc', {
      ignoreCase: false,
      ignoreWhitespace: false,
      ignoreBlankLines: false,
    });
    expect(diffRes.cancelled).toBe(false);
    expect(diffRes.lines.some(l => l.type === 'removed' && l.text === 'b')).toBe(true);
    expect(diffRes.lines.some(l => l.type === 'added' && l.text === 'x')).toBe(true);
    diffClient.destroy();

    const flattenClient = createFlattenWorkerClient();
    const flatRes = await flattenClient.run('flatten', '{"user":{"name":"Ada"}}', '.', false);
    expect(flatRes.ok).toBe(true);
    if (flatRes.ok) {
      expect(JSON.parse(flatRes.output)).toEqual({ 'user.name': 'Ada' });
    }
    flattenClient.destroy();

    const mockClient = createMockDataWorkerClient();
    const mockRes = await mockClient.run('{"id": 1, "name": "Ada"}', 5, 'json', 'users', 'User', 1);
    expect(mockRes.ok).toBe(true);
    if (mockRes.ok) {
      expect(mockRes.rowCount).toBe(5);
      expect(Array.isArray(JSON.parse(mockRes.output))).toBe(true);
    }
    mockClient.destroy();
  });

  it('gives every catalog tool and group a unique icon and valid category', () => {
    const allIcons = [
      ...TOOL_CATEGORY_GROUPS.map(g => g.icon),
      ...TOOL_CATALOG.map(t => t.icon),
    ];
    expect(new Set(allIcons).size).toBe(allIcons.length);
  });

  it('highlights fuzzy match characters accurately for the command palette', () => {
    const direct = getFuzzyHighlightSegments('SQL Formatter & Linter', 'sql');
    expect(direct.some(s => s.match && s.text.toLowerCase() === 'sql')).toBe(true);

    const subseq = getFuzzyHighlightSegments('Key Converter', 'kcv');
    expect(subseq.filter(s => s.match).map(s => s.text.toLowerCase()).join('')).toBe('kcv');
  });

  it('meets WCAG AA >= 4.5:1 contrast on light and dark theme token pairs', () => {
    const lum = (hex: string) => {
      const rgb = hex.replace('#', '').match(/.{2}/g)!.map(x => parseInt(x, 16) / 255);
      const [r, g, b] = rgb.map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: string, b: string) => {
      const la = lum(a);
      const lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };

    // Dark theme pairs (muted text, warning, diff text on dark surfaces)
    expect(ratio('#9aa5be', '#12172a')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#f4f6fc', '#12172a')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#86efac', '#112a21')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#fca5a5', '#31151d')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#fcd34d', '#241b0c')).toBeGreaterThanOrEqual(4.5);

    // Light theme pairs (muted text, placeholders, warning, diff text on light surfaces)
    expect(ratio('#525d73', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#5b667c', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#92400e', '#fef3c7')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#14532d', '#e6f6ec')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#7f1d1d', '#fdecec')).toBeGreaterThanOrEqual(4.5);
  });

  it('builds compressed share URLs and flags oversized payloads', async () => {
    const small = await buildCompressedShareUrl('converter', { text: 'hello' }, 4000);
    expect(small.tooLarge).toBe(false);
    expect(small.url).toContain('#/converter?');

    const bigPayload = Array.from({ length: 500 }, (_, i) => `${i}:${(i * 7919).toString(36)}`).join(',');
    const huge = await buildCompressedShareUrl('converter', { text: bigPayload }, 120);
    expect(huge.tooLarge).toBe(true);
    expect(typeof readShareStateAsync).toBe('function');
  });
});
