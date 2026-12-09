import type { SqlDialect } from '../sql-tools/sql-dialect.registry';
import { generateMockDataset, MockOutputFormat } from './mock-data.util';

export const MOCK_WORKER_COUNT_THRESHOLD = 40;

export type MockWorkerResult =
  | { ok: true; output: string; rowCount: number; sourceKind: string; cancelled?: boolean }
  | { ok: false; error: string; cancelled?: boolean };

export interface MockDataWorkerClient {
  run(
    source: string,
    count: number,
    format: MockOutputFormat,
    tableName: string,
    className: string,
    seed: number,
    dialect?: SqlDialect
  ): Promise<MockWorkerResult>;
  destroy(): void;
}

function runSync(
  source: string,
  count: number,
  format: MockOutputFormat,
  tableName: string,
  className: string,
  seed: number,
  dialect: SqlDialect = 'tsql'
): MockWorkerResult {
  if (!source.trim()) {
    return { ok: true, output: '', rowCount: 0, sourceKind: 'empty' };
  }
  try {
    const res = generateMockDataset(source, count, format, tableName, className, seed, dialect);
    return { ok: true, ...res };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse schema/template',
    };
  }
}

/** Creates a cancellable Mock Data Web Worker client with automatic synchronous fallback. */
export function createMockDataWorkerClient(): MockDataWorkerClient {
  let worker: Worker | null = null;
  let seq = 0;
  let pending: { id: number; resolve: (r: MockWorkerResult) => void } | null = null;

  const cancelPending = () => {
    if (pending) {
      pending.resolve({ ok: true, output: '', rowCount: 0, sourceKind: '', cancelled: true });
      pending = null;
    }
  };

  const ensureWorker = (): Worker | null => {
    if (worker) return worker;
    if (typeof Worker === 'undefined') return null;
    try {
      worker = new Worker(new URL('./mock-data-bg.worker', import.meta.url), { type: 'module' });
      worker.onmessage = (
        ev: MessageEvent<{ id: number; ok: boolean; output?: string; rowCount?: number; sourceKind?: string; error?: string }>
      ) => {
        if (!pending || ev.data.id !== pending.id) return;
        const job = pending;
        pending = null;
        if (ev.data.ok) {
          job.resolve({
            ok: true,
            output: ev.data.output ?? '',
            rowCount: ev.data.rowCount ?? 0,
            sourceKind: ev.data.sourceKind ?? '',
          });
        } else {
          job.resolve({ ok: false, error: ev.data.error ?? 'Generation error' });
        }
      };
      worker.onerror = () => {
        const job = pending;
        pending = null;
        worker?.terminate();
        worker = null;
        if (job) job.resolve({ ok: false, error: '__FALLBACK__' });
      };
      return worker;
    } catch {
      return null;
    }
  };

  return {
    async run(source, count, format, tableName, className, seed, dialect = 'tsql') {
      cancelPending();
      if (!source.trim() || count < MOCK_WORKER_COUNT_THRESHOLD || typeof Worker === 'undefined') {
        return runSync(source, count, format, tableName, className, seed, dialect);
      }

      const w = ensureWorker();
      if (!w) return runSync(source, count, format, tableName, className, seed, dialect);

      const id = ++seq;
      const res = await new Promise<MockWorkerResult>(resolve => {
        pending = { id, resolve };
        w.postMessage({ id, source, count, format, tableName, className, seed, dialect });
      });

      if (!res.ok && res.error === '__FALLBACK__') {
        return runSync(source, count, format, tableName, className, seed, dialect);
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
