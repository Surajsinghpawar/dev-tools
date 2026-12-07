import { flattenJsonTree, JsonTreeRow } from './json-tree.util';

export const JSON_TREE_WORKER_THRESHOLD_CHARS = 40_000;

export interface AsyncJsonTreeResult {
  parsed: unknown;
  rows: JsonTreeRow[];
  usedWorker: boolean;
}

/** Parses and flattens large JSON payloads off the main thread when Web Workers are available. */
export function buildJsonTreeAsync(
  rawJson: string,
  collapsedPaths: ReadonlySet<string>,
  searchQuery = ''
): Promise<AsyncJsonTreeResult> {
  if (!rawJson.trim()) {
    return Promise.resolve({ parsed: undefined, rows: [], usedWorker: false });
  }

  if (rawJson.length < JSON_TREE_WORKER_THRESHOLD_CHARS || typeof Worker === 'undefined') {
    try {
      const parsed = JSON.parse(rawJson);
      const rows = flattenJsonTree(parsed, collapsedPaths, searchQuery);
      return Promise.resolve({ parsed, rows, usedWorker: false });
    } catch {
      return Promise.resolve({ parsed: undefined, rows: [], usedWorker: false });
    }
  }

  return new Promise(resolve => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('./json-tree-builder.worker', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<{ ok: boolean; parsed?: unknown; rows?: JsonTreeRow[] }>) => {
        worker?.terminate();
        if (event.data?.ok && Array.isArray(event.data.rows)) {
          resolve({ parsed: event.data.parsed, rows: event.data.rows, usedWorker: true });
        } else {
          resolve({ parsed: undefined, rows: [], usedWorker: true });
        }
      };
      worker.onerror = () => {
        worker?.terminate();
        try {
          const parsed = JSON.parse(rawJson);
          resolve({ parsed, rows: flattenJsonTree(parsed, collapsedPaths, searchQuery), usedWorker: false });
        } catch {
          resolve({ parsed: undefined, rows: [], usedWorker: false });
        }
      };
      worker.postMessage({
        rawJson,
        collapsed: Array.from(collapsedPaths),
        searchQuery,
      });
    } catch {
      worker?.terminate();
      try {
        const parsed = JSON.parse(rawJson);
        resolve({ parsed, rows: flattenJsonTree(parsed, collapsedPaths, searchQuery), usedWorker: false });
      } catch {
        resolve({ parsed: undefined, rows: [], usedWorker: false });
      }
    }
  });
}
