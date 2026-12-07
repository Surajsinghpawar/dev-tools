/// <reference lib="webworker" />
import { parseSqlDdlToSchema } from './db-schema.util';

addEventListener('message', ({ data }: MessageEvent<{ ddl: string }>) => {
  try {
    const model = parseSqlDdlToSchema(data.ddl);
    postMessage({ ok: true, model });
  } catch (err) {
    postMessage({ ok: false, error: err instanceof Error ? err.message : 'DDL parse error' });
  }
});
