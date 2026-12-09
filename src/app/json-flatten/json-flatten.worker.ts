import { formatJsonError, parseJsonWithLocation, tryFixRelaxedJson } from '../shared/text-metrics.util';
import { flattenJson, unflattenJson } from './json-flatten.util';

export const FLATTEN_WORKER_CHAR_THRESHOLD = 8_000;

export type FlattenWorkerResult =
  | { ok: true; output: string; cancelled?: boolean }
  | { ok: false; error: string; canFixJson: boolean; cancelled?: boolean };

export interface FlattenWorkerClient {
  run(
    mode: 'flatten' | 'unflatten',
    raw: string,
    sep: string,
    flattenArrays: boolean
  ): Promise<FlattenWorkerResult>;
  destroy(): void;
}

function runSync(
  mode: 'flatten' | 'unflatten',
  raw: string,
  sep: string,
  flattenArrays: boolean
): FlattenWorkerResult {
  if (!raw.trim()) {
    return { ok: true, output: '' };
  }
  const parsed = parseJsonWithLocation(raw);
  if (!parsed.ok) {
    return {
      ok: false,
      error: formatJsonError(parsed),
      canFixJson: tryFixRelaxedJson(raw) !== null,
    };
  }
  try {
    const res =
      mode === 'flatten'
        ? flattenJson(parsed.value, sep, '', flattenArrays)
        : unflattenJson(parsed.value, sep);
    return { ok: true, output: JSON.stringify(res, null, 2) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Conversion error',
      canFixJson: false,
    };
  }
}

/** Creates a cancellable Flatten/Unflatten Web Worker client with synchronous fallback. */
export function createFlattenWorkerClient(): FlattenWorkerClient {
  let worker: Worker | null = null;
  let seq = 0;
  let pending: { id: number; resolve: (r: FlattenWorkerResult) => void } | null = null;

  const cancelPending = () => {
    if (pending) {
      pending.resolve({ ok: true, output: '', cancelled: true });
      pending = null;
    }
  };

  const ensureWorker = (): Worker | null => {
    if (worker) return worker;
    if (typeof Worker === 'undefined') return null;
    try {
      worker = new Worker(new URL('./json-flatten-bg.worker', import.meta.url), { type: 'module' });
      worker.onmessage = (ev: MessageEvent<{ id: number; ok: boolean; output?: string; parseError?: boolean; error?: string }>) => {
        if (!pending || ev.data.id !== pending.id) return;
        const job = pending;
        pending = null;
        if (ev.data.ok) {
          job.resolve({ ok: true, output: ev.data.output ?? '' });
        } else if (ev.data.parseError) {
          job.resolve({ ok: false, error: '__PARSE__', canFixJson: false });
        } else {
          job.resolve({ ok: false, error: ev.data.error ?? 'Conversion error', canFixJson: false });
        }
      };
      worker.onerror = () => {
        const job = pending;
        pending = null;
        worker?.terminate();
        worker = null;
        if (job) job.resolve({ ok: false, error: '__FALLBACK__', canFixJson: false });
      };
      return worker;
    } catch {
      return null;
    }
  };

  return {
    async run(mode, raw, sep, flattenArrays) {
      cancelPending();
      if (!raw.trim() || raw.length < FLATTEN_WORKER_CHAR_THRESHOLD || typeof Worker === 'undefined') {
        return runSync(mode, raw, sep, flattenArrays);
      }

      const w = ensureWorker();
      if (!w) return runSync(mode, raw, sep, flattenArrays);

      const id = ++seq;
      const res = await new Promise<FlattenWorkerResult>(resolve => {
        pending = { id, resolve };
        w.postMessage({ id, mode, raw, sep, flattenArrays });
      });

      if (!res.ok && (res.error === '__PARSE__' || res.error === '__FALLBACK__')) {
        return runSync(mode, raw, sep, flattenArrays);
      }
      return res;
    },

    destroy() {
      cancelPending();
      if (worker) {
        worker.terminate();
        worker = null;
      }
    },
  };
}
