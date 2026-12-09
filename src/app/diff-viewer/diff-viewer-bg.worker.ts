import { computeTextDiffWithOptions, TextDiffOptions } from './diff-core.util';
import { DiffLine } from './line-diff.util';

interface DiffWorkerRequest {
  id: number;
  leftText: string;
  rightText: string;
  opts: TextDiffOptions;
}

type DiffWorkerResponse =
  | {
      id: number;
      ok: true;
      lines: DiffLine[];
    }
  | {
      id: number;
      ok: false;
      error: string;
    };

const workerScope = globalThis as unknown as {
  addEventListener: (type: 'message', listener: (ev: MessageEvent<DiffWorkerRequest>) => void) => void;
  postMessage: (msg: DiffWorkerResponse) => void;
};

workerScope.addEventListener('message', (event: MessageEvent<DiffWorkerRequest>) => {
  const { id, leftText, rightText, opts } = event.data;
  try {
    const lines = computeTextDiffWithOptions(leftText, rightText, opts);
    workerScope.postMessage({ id, ok: true, lines });
  } catch (err) {
    workerScope.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'Diff computation error',
    });
  }
});
