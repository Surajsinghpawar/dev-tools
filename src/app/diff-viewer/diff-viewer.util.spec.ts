import '@angular/compiler';
import { describe, expect, it } from 'vitest';
import { computeLineDiff } from '../text-diff/text-diff';
import {
  buildUnifiedPatch,
  collapseUnchangedRuns,
  computeIntralineChangeMask,
  computeTextDiffWithOptions,
  diffAstObjects,
  enrichDiffLines,
  formatLosslessNode,
  parseLosslessJson,
  prepareAstPair,
} from './diff-viewer.util';
import { repairRelaxedJson } from '../json-converter/json-converter.util';
import { evaluateContrast } from '../color-contrast/color-contrast.util';

describe('Diff Viewer lossless AST & diff helpers', () => {
  it('preserves exact numeric lexemes like 91.0 vs 91 instead of collapsing via JSON.stringify', () => {
    const astA = parseLosslessJson('{"price": 91.0, "qty": 12.50, "id": 1}');
    const astB = parseLosslessJson('{"price": 91, "qty": 12.5, "id": 1}');

    expect(formatLosslessNode(astA)).toContain('"price": 91.0');
    expect(formatLosslessNode(astA)).toContain('"qty": 12.50');
    expect(formatLosslessNode(astB)).toContain('"price": 91');

    const table = diffAstObjects(astA, astB);
    expect(table).toEqual([
      { type: 'changed', key: 'price', left: '91.0', right: '91' },
      { type: 'changed', key: 'qty', left: '12.50', right: '12.5' },
      { type: 'same', key: 'id', left: '1', right: '1' },
    ]);
  });

  it('supports ignoreKeys, ignoreArrayOrder, numberTolerance, and optional key sorting', () => {
    const astA = parseLosslessJson('{"z": 1, "a": 1.001, "tags": ["b", "a"], "ts": 100}');
    const astB = parseLosslessJson('{"a": 1.002, "z": 1, "tags": ["a", "b"], "ts": 999}');

    const pair = prepareAstPair(astA, astB, {
      sortKeys: false,
      ignoreArrayOrder: true,
      ignoreKeys: ['ts'],
      numberTolerance: 0.01,
    });
    const table = diffAstObjects(pair.left, pair.right);
    expect(table.every(r => r.type === 'same')).toBe(true);
    expect(table.some(r => r.key === 'ts')).toBe(false);

    // Without sortKeys, A preserves key order 'z' first
    expect(formatLosslessNode(pair.left).indexOf('"z"')).toBeLessThan(formatLosslessNode(pair.left).indexOf('"a"'));

    // With sortKeys, 'a' comes before 'z'
    const sortedPair = prepareAstPair(astA, astB, {
      sortKeys: true,
      ignoreArrayOrder: false,
      ignoreKeys: [],
      numberTolerance: null,
    });
    expect(formatLosslessNode(sortedPair.left).indexOf('"a"')).toBeLessThan(formatLosslessNode(sortedPair.left).indexOf('"z"'));
  });

  it('computes intraline character masks, side-by-side rows, syntax spans, collapsible hunks, and unified patches', () => {
    const mask = computeIntralineChangeMask('"version": "1.2.0",', '"version": "1.3.0",');
    expect(mask.leftChanged.some(Boolean)).toBe(true);
    expect(mask.rightChanged.some(Boolean)).toBe(true);

    const diff = computeLineDiff(
      Array.from({ length: 12 }, (_, i) => i === 0 ? '{"a": 1,' : i === 11 ? '"z": 9}' : `"k${i}": ${i},`).join('\n'),
      Array.from({ length: 12 }, (_, i) => i === 0 ? '{"a": 2,' : i === 11 ? '"z": 9}' : `"k${i}": ${i},`).join('\n')
    );

    const enriched = enrichDiffLines(diff, 'json');
    expect(enriched.sideBySide[0].leftType).toBe('removed');
    expect(enriched.sideBySide[0].rightType).toBe('added');
    expect(enriched.sideBySide[0].leftSpans.some(s => s.syntaxClass === 'json-number')).toBe(true);

    const collapsed = collapseUnchangedRuns(enriched.unified, r => r.type === 'same', new Set(), true, 3);
    expect(collapsed.some(r => r.kind === 'collapsed' && r.count > 0)).toBe(true);

    const patch = buildUnifiedPatch(diff, 'a/input.json', 'b/input.json');
    expect(patch).toContain('--- a/input.json');
    expect(patch).toContain('+++ b/input.json');
    expect(patch).toContain('@@ -1,12 +1,12 @@');
  });

  it('maintains WCAG AA contrast (>= 4.5:1) on removed diff line text', () => {
    expect(evaluateContrast('#ffe3e0', '#2b1822').ratio).toBeGreaterThanOrEqual(4.5);
    expect(evaluateContrast('#b91c1c', '#fceeee').ratio).toBeGreaterThanOrEqual(4.5);
  });

  it('repairs relaxed JSON (comments, single quotes, trailing commas, unquoted keys) safely', () => {
    const broken = `{
      // line comment
      unquotedKey: 'hello // keep inside string,', /* block comment */
      list: [1, 2,],
    }`;
    const fixed = repairRelaxedJson(broken);
    const parsed = JSON.parse(fixed);
    expect(parsed).toEqual({
      unquotedKey: 'hello // keep inside string,',
      list: [1, 2],
    });
  });

  it('supports dot-path ignore rules, explicit type changes, and text diff ignore options', () => {
    const astA = parseLosslessJson('{"meta": {"timestamp": 1, "keep": "1"}, "retries": "3"}');
    const astB = parseLosslessJson('{"meta": {"timestamp": 2, "keep": "1"}, "retries": 3}');
    const pair = prepareAstPair(astA, astB, {
      sortKeys: false,
      ignoreArrayOrder: false,
      ignoreKeys: ['meta.timestamp'],
      numberTolerance: null,
    });
    const table = diffAstObjects(pair.left, pair.right, '', true);
    expect(table.some(r => r.key.includes('timestamp'))).toBe(false);
    expect(table.find(r => r.key === 'retries')?.typeChange).toBe('string → number');

    const textDiff = computeTextDiffWithOptions(
      '  Hello   World\n\nFoo=1',
      'hello world\nfoo=1',
      { ignoreCase: true, ignoreWhitespace: true, ignoreBlankLines: true }
    );
    expect(textDiff.every(d => d.type === 'same')).toBe(true);
  });
});
