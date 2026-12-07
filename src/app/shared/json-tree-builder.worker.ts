/// <reference lib="webworker" />
import { flattenJsonTree } from './json-tree.util';

addEventListener('message', ({ data }: MessageEvent<{ rawJson: string; collapsed: string[]; searchQuery: string }>) => {
  try {
    const parsed = JSON.parse(data.rawJson);
    const rows = flattenJsonTree(parsed, new Set(data.collapsed), data.searchQuery);
    postMessage({ ok: true, parsed, rows });
  } catch (err) {
    postMessage({ ok: false, error: err instanceof Error ? err.message : 'JSON parse error' });
  }
});
