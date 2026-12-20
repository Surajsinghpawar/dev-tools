import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { computeSqlSuggestions } from '../shared/sql-intellisense.util';
import {
  executeSqlBatch,
  mountDataAsTable,
  serializeResultRowsToCsv,
  SQL_PLAYGROUND_SAMPLES,
} from './sql-engine.util';
import { SqlPlaygroundTool } from './sql-playground';

describe('In-Browser SQL Playground Engine & UI', () => {
  it('mounts JSON and CSV datasets and executes JOIN + GROUP BY + ORDER BY analytics', () => {
    const sample = SQL_PLAYGROUND_SAMPLES.find(s => s.id === 'orders-join')!;
    const tables = sample.tables.map(t => mountDataAsTable(t.name, t.rawData));
    const res = executeSqlBatch(sample.query, tables);

    expect(res.error).toBeUndefined();
    expect(res.lastResult?.rows.length).toBe(2);
    expect(res.lastResult?.rows[0]).toEqual({
      name: 'Grace Hopper',
      tier: 'enterprise',
      order_count: 2,
      total_spent: 850,
    });
    expect(res.lastResult?.rows[1]).toEqual({
      name: 'Ada Lovelace',
      tier: 'pro',
      order_count: 2,
      total_spent: 209.5,
    });
    expect(res.lastResult?.planSteps.some(s => s.includes('JOIN'))).toBe(true);
  });

  it('executes CREATE TABLE, INSERT, UPDATE, DELETE, HAVING, and DDL/DML batches', () => {
    const script = `
      CREATE TABLE items (id INT PRIMARY KEY, grp VARCHAR(20), price DECIMAL(10, 2));
      INSERT INTO items (id, grp, price) VALUES (1, 'A', 10), (2, 'A', 30), (3, 'B', 5), (4, 'C', 100);
      UPDATE items SET price = price + 5 WHERE id = 1;
      DELETE FROM items WHERE grp = 'C';
      SELECT grp, COUNT(*) AS cnt, AVG(price) AS avg_p FROM items GROUP BY grp HAVING COUNT(*) > 1;
    `;
    const res = executeSqlBatch(script);

    expect(res.error).toBeUndefined();
    expect(res.results.length).toBe(5);
    expect(res.lastResult?.rows).toEqual([{ grp: 'A', cnt: 2, avg_p: 22.5 }]);
  });

  it('supports LEFT JOIN, LIKE, IN, BETWEEN, CASE WHEN, DISTINCT, LIMIT/OFFSET, and SHOW TABLES', () => {
    const users = mountDataAsTable('users', 'id,name,role\n1,Alice,admin\n2,Bob,user\n3,Charlie,guest');
    const logs = mountDataAsTable('logs', JSON.stringify([
      { id: 10, user_id: 1, action: 'login_ok' },
      { id: 11, user_id: 1, action: 'login_ok' },
    ]));

    const res = executeSqlBatch(`
      SHOW TABLES;
      SELECT u.name,
             CASE WHEN l.action IS NULL THEN 'inactive' ELSE UPPER(l.action) END AS state
      FROM users u
      LEFT JOIN logs l ON u.id = l.user_id
      WHERE u.role IN ('admin', 'guest') AND u.id BETWEEN 1 AND 3 AND u.name LIKE '%li%'
      ORDER BY u.name ASC
      LIMIT 3;
    `, [users, logs]);

    expect(res.error).toBeUndefined();
    expect(res.results[0].rows.length).toBe(2);
    expect(res.lastResult?.rows.length).toBe(3); // Alice matched twice + Charlie null-padded once
    expect(res.lastResult?.rows[2]).toEqual({ name: 'Charlie', state: 'inactive' });

    const distinctRes = executeSqlBatch(
      'SELECT DISTINCT action FROM logs;',
      [logs]
    );
    expect(distinctRes.lastResult?.rows).toEqual([{ action: 'login_ok' }]);
  });

  it('serializes query rows to RFC 4180 CSV cleanly', () => {
    const csv = serializeResultRowsToCsv(['name', 'note'], [{ name: 'Ada', note: 'hello, "world"' }]);
    expect(csv).toBe('name,note\nAda,"hello, ""world"""');
  });

  it('renders SqlPlaygroundTool, runs queries, mounts CSV tables, and switches result tabs', async () => {
    await TestBed.configureTestingModule({
      imports: [SqlPlaygroundTool],
      providers: [provideRouter([{ path: 'sql-playground', component: SqlPlaygroundTool }])],
    }).compileComponents();

    const fixture = TestBed.createComponent(SqlPlaygroundTool);
    const comp = fixture.componentInstance;
    comp.loadSample('orders-join');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.sp-table-chip').length).toBe(2);
    expect(el.querySelectorAll('.sp-table tbody tr').length).toBe(2);

    // Mount a custom CSV table
    comp.mountTableName.set('regions');
    comp.mountRawData.set('code,label\nUK,United Kingdom\nUS,United States');
    comp.mountCustomTable();
    fixture.detectChanges();
    expect(comp.mountedTables().some(t => t.name === 'regions')).toBe(true);

    // Switch to JSON tab
    const tabs = Array.from(el.querySelectorAll('.sp-tabs [role="tab"]')) as HTMLButtonElement[];
    expect(tabs.length).toBe(4);
    tabs[1].click();
    fixture.detectChanges();
    expect(el.querySelector('.sp-code-pre')?.textContent).toContain('Grace Hopper');

    // Switch to Trace tab
    tabs[3].click();
    fixture.detectChanges();
    expect(el.querySelector('.sp-plan-steps')?.textContent).toContain('Seq Scan');

    // IntelliSense bar shows mounted tables/columns & inserts snippets
    expect(el.querySelectorAll('.sp-intel-tbl').length).toBeGreaterThanOrEqual(2);
    const colBtn = el.querySelector('.sp-intel-col') as HTMLButtonElement;
    expect(colBtn).toBeTruthy();
    const beforeSql = comp.sqlInput();
    colBtn.click();
    fixture.detectChanges();
    expect(comp.sqlInput().length).toBeGreaterThan(beforeSql.length);
  });

  it('computes context-aware SQL IntelliSense completions for aliases, FROM clauses, and inline CREATE TABLE', () => {
    const tables = [
      {
        name: 'users',
        columns: [
          { name: 'id', type: 'INT', primaryKey: true },
          { name: 'name', type: 'TEXT' },
          { name: 'tier', type: 'TEXT' },
        ],
      },
      {
        name: 'orders',
        columns: [
          { name: 'id', type: 'INT', primaryKey: true },
          { name: 'user_id', type: 'INT' },
          { name: 'total', type: 'DECIMAL' },
        ],
      },
    ];

    const dotSql = 'SELECT u. FROM users u JOIN orders o ON u.id = o.user_id';
    const dotCtx = computeSqlSuggestions(dotSql, dotSql.indexOf('u.') + 2, tables);
    expect(dotCtx.clause).toBe('dot');
    expect(dotCtx.suggestions.map(s => s.label)).toEqual(['id', 'name', 'tier']);

    const fromSql = 'SELECT * FROM us';
    const fromCtx = computeSqlSuggestions(fromSql, fromSql.length, tables);
    expect(fromCtx.clause).toBe('table');
    expect(fromCtx.suggestions.map(s => s.label)).toEqual(['users']);

    const inlineSql = 'CREATE TABLE invoices (inv_id INT PRIMARY KEY, amount DECIMAL);\nSELECT i. FROM invoices i';
    const inlineCtx = computeSqlSuggestions(inlineSql, inlineSql.indexOf('i.') + 2, tables);
    expect(inlineCtx.suggestions.map(s => s.label)).toEqual(['inv_id', 'amount']);
  });

  it('preserves unmatched right-side rows in RIGHT OUTER JOIN', () => {
    const res = executeSqlBatch(
      `CREATE TABLE users (id INT, name TEXT);
       INSERT INTO users VALUES (1, 'Ada');
       CREATE TABLE orders (oid INT, user_id INT);
       INSERT INTO orders VALUES (10, 1), (20, 99);
       SELECT u.name, o.oid FROM users u RIGHT JOIN orders o ON u.id = o.user_id ORDER BY o.oid;`,
      []
    );
    expect(res.error).toBeUndefined();
    expect(res.lastResult?.rows).toEqual([
      { name: 'Ada', oid: 10 },
      { name: null, oid: 20 },
    ]);
  });
});
