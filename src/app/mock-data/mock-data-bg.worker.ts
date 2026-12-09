import type { SqlDialect } from '../sql-tools/sql-dialect.registry';
import { generateMockDataset, MockOutputFormat } from './mock-data.util';

interface MockWorkerReq {
  id: number;
  source: string;
  count: number;
  format: MockOutputFormat;
  tableName: string;
  className: string;
  seed: number;
  dialect?: SqlDialect;
}

type MockWorkerRes =
  | { id: number; ok: true; output: string; rowCount: number; sourceKind: string }
  | { id: number; ok: false; error: string };

const workerScope = globalThis as unknown as {
  addEventListener: (type: 'message', listener: (ev: MessageEvent<MockWorkerReq>) => void) => void;
  postMessage: (msg: MockWorkerRes) => void;
};

workerScope.addEventListener('message', (event: MessageEvent<MockWorkerReq>) => {
  const { id, source, count, format, tableName, className, seed, dialect } = event.data;
  try {
    const res = generateMockDataset(source, count, format, tableName, className, seed, dialect ?? 'tsql');
    workerScope.postMessage({ id, ok: true, ...res });
  } catch (err) {
    workerScope.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse schema/template',
    });
  }
});
