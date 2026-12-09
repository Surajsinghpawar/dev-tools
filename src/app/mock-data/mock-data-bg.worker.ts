import { generateMockDataset, MockOutputFormat } from './mock-data.util';

interface MockWorkerReq {
  id: number;
  source: string;
  count: number;
  format: MockOutputFormat;
  tableName: string;
  className: string;
  seed: number;
}

type MockWorkerRes =
  | { id: number; ok: true; output: string; rowCount: number; sourceKind: string }
  | { id: number; ok: false; error: string };

const workerScope = globalThis as unknown as {
  addEventListener: (type: 'message', listener: (ev: MessageEvent<MockWorkerReq>) => void) => void;
  postMessage: (msg: MockWorkerRes) => void;
};

workerScope.addEventListener('message', (event: MessageEvent<MockWorkerReq>) => {
  const { id, source, count, format, tableName, className, seed } = event.data;
  try {
    const res = generateMockDataset(source, count, format, tableName, className, seed);
    workerScope.postMessage({ id, ok: true, ...res });
  } catch (err) {
    workerScope.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse schema/template',
    });
  }
});
