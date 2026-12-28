import { computed, Injectable, signal } from '@angular/core';
import { getSafeStorage } from '../shared/clipboard';
import { readStackProfile } from '../shared/stack-preferences';
import { normalizeSqlDialect, SQL_DIALECT_MAP, SqlDialect, SqlDialectMeta } from './sql-dialect.registry';

const SQL_DIALECT_STORAGE_KEY = 'dev-tools-sql-dialect';

function readStoredSqlDialect(): SqlDialect {
  try {
    const storage = getSafeStorage();
    const raw = storage?.getItem(SQL_DIALECT_STORAGE_KEY);
    if (raw) return normalizeSqlDialect(raw);
    const stack = readStackProfile(storage);
    if (stack.sqlDialects.length > 0) return stack.sqlDialects[0];
  } catch {
    // Ignore storage read errors.
  }
  return 'tsql';
}

@Injectable({ providedIn: 'root' })
export class SqlDialectService {
  readonly dialect = signal<SqlDialect>(readStoredSqlDialect());
  readonly meta = computed<SqlDialectMeta>(() => SQL_DIALECT_MAP[this.dialect()]);

  setDialect(dialect: SqlDialect): void {
    const normalized = normalizeSqlDialect(dialect);
    this.dialect.set(normalized);
    try {
      getSafeStorage()?.setItem(SQL_DIALECT_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota / privacy mode errors.
    }
  }
}
