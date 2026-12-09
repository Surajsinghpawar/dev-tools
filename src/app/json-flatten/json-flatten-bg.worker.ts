import { flattenJson, unflattenJson } from './json-flatten.util';

interface FlattenWorkerReq {
  id: number;
  mode: 'flatten' | 'unflatten';
  raw: string;
  sep: string;
  flattenArrays: boolean;
}

type FlattenWorkerRes =
  | { id: number; ok: true; output: string }
  | { id: number; ok: false; parseError: boolean; error: string };

const workerScope = globalThis as unknown as {
  addEventListener: (type: 'message', listener: (ev: MessageEvent<FlattenWorkerReq>) => void) => void;
  postMessage: (msg: FlattenWorkerRes) => void;
};

workerScope.addEventListener('message', (event: MessageEvent<FlattenWorkerReq>) => {
  const { id, mode, raw, sep, flattenArrays } = event.data;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    workerScope.postMessage({
      id,
      ok: false,
      parseError: true,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    });
    return;
  }

  try {
    const res =
      mode === 'flatten'
        ? flattenJson(parsed, sep, '', flattenArrays)
        : unflattenJson(parsed, sep);
    workerScope.postMessage({ id, ok: true, output: JSON.stringify(res, null, 2) });
  } catch (err) {
    workerScope.postMessage({
      id,
      ok: false,
      parseError: false,
      error: err instanceof Error ? err.message : 'Conversion error',
    });
  }
});
