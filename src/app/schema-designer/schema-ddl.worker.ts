import { DbSchemaModel, parseSqlDdlToSchema } from './db-schema.util';

export const DDL_WORKER_THRESHOLD_CHARS = 20_000;

export interface AsyncDdlParseResult {
  model: DbSchemaModel;
  usedWorker: boolean;
}

/** Parses SQL DDL into a DbSchemaModel, offloading large inputs (>= 20 KB) to a Web Worker when supported. */
export function parseSqlDdlAsync(ddl: string): Promise<AsyncDdlParseResult> {
  if (ddl.length < DDL_WORKER_THRESHOLD_CHARS || typeof Worker === 'undefined') {
    return Promise.resolve({
      model: parseSqlDdlToSchema(ddl),
      usedWorker: false,
    });
  }

  return new Promise((resolve, reject) => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('./schema-ddl-parser.worker', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<{ ok: boolean; model?: DbSchemaModel; error?: string }>) => {
        worker?.terminate();
        if (event.data?.ok && event.data.model) {
          resolve({ model: event.data.model, usedWorker: true });
        } else {
          reject(new Error(event.data?.error || 'Failed to parse SQL DDL in worker'));
        }
      };
      worker.onerror = () => {
        worker?.terminate();
        try {
          resolve({ model: parseSqlDdlToSchema(ddl), usedWorker: false });
        } catch (err) {
          reject(err);
        }
      };
      worker.postMessage({ ddl });
    } catch {
      worker?.terminate();
      try {
        resolve({ model: parseSqlDdlToSchema(ddl), usedWorker: false });
      } catch (err) {
        reject(err);
      }
    }
  });
}
