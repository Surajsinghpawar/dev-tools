import { computeTextDiffWithOptions, TextDiffOptions } from './diff-core.util';
import { DiffLine } from './line-diff.util';

export const DIFF_WORKER_CHAR_THRESHOLD = 10_000;

interface PendingDiffJob {
  id: number;
  resolve: (value: { lines: DiffLine[]; cancelled: boolean; viaWorker: boolean }) => void;
}

export interface DiffWorkerClient {
  run(
    leftText: string,
    rightText: string,
    opts: TextDiffOptions
  ): Promise<{ lines: DiffLine[]; cancelled: boolean; viaWorker: boolean }>;
  destroy(): void;
}

/** Creates a cancellable diff Web Worker client with automatic synchronous fallback in SSR/tests. */
export function createDiffWorkerClient(): DiffWorkerClient {
  let worker: Worker | null = null;
  let seq = 0;
  let pending: PendingDiffJob | null = null;

  const cancelPending = () => {
    if (pending) {
      pending.resolve({ lines: [], cancelled: true, viaWorker: true });
      pending = null;
    }
  };

  const ensureWorker = (): Worker | null => {
    if (worker) return worker;
    if (typeof Worker === 'undefined') return null;
    try {
      worker = new Worker(new URL('./diff-viewer-bg.worker', import.meta.url), { type: 'module' });
      worker.onmessage = (ev: MessageEvent<{ id: number; ok: boolean; lines?: DiffLine[] }>) => {
        if (!pending || ev.data.id !== pending.id) return;
        const job = pending;
        pending = null;
        if (ev.data.ok && Array.isArray(ev.data.lines)) {
          job.resolve({ lines: ev.data.lines, cancelled: false, viaWorker: true });
        } else {
          job.resolve({ lines: [], cancelled: false, viaWorker: false });
        }
      };
      worker.onerror = () => {
        const job = pending;
        pending = null;
        worker?.terminate();
        worker = null;
        if (job) job.resolve({ lines: [], cancelled: false, viaWorker: false });
      };
      return worker;
    } catch {
      return null;
    }
  };

  return {
    async run(leftText: string, rightText: string, opts: TextDiffOptions) {
      cancelPending();
      const totalChars = leftText.length + rightText.length;
      if (totalChars < DIFF_WORKER_CHAR_THRESHOLD || typeof Worker === 'undefined') {
        return {
          lines: computeTextDiffWithOptions(leftText, rightText, opts),
          cancelled: false,
          viaWorker: false,
        };
      }

      const w = ensureWorker();
      if (!w) {
        return {
          lines: computeTextDiffWithOptions(leftText, rightText, opts),
          cancelled: false,
          viaWorker: false,
        };
      }

      const id = ++seq;
      const result = await new Promise<{ lines: DiffLine[]; cancelled: boolean; viaWorker: boolean }>(resolve => {
        pending = { id, resolve };
        w.postMessage({ id, leftText, rightText, opts });
      });

      if (!result.cancelled && !result.viaWorker) {
        return {
          lines: computeTextDiffWithOptions(leftText, rightText, opts),
          cancelled: false,
          viaWorker: false,
        };
      }
      return result;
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
