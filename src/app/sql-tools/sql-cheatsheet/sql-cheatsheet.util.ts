import { quoteIdentifierByDialect, SQL_DIALECT_MAP, SqlDialect } from '../sql-dialect.registry';

export interface SqlPatternCard {
  id: string;
  title: string;
  summary: string;
  snippet: string;
}

export function buildSqlCheatsheetCards(dialect: SqlDialect): SqlPatternCard[] {
  const meta = SQL_DIALECT_MAP[dialect] ?? SQL_DIALECT_MAP.tsql;
  const qCol = quoteIdentifierByDialect('id', dialect);
  const qCust = quoteIdentifierByDialect('customer_id', dialect);
  const qCreated = quoteIdentifierByDialect('created_at', dialect);
  const qName = quoteIdentifierByDialect('name', dialect);
  const qTbl = quoteIdentifierByDialect('orders', dialect);

  const top10 = dialect === 'tsql'
    ? `SELECT TOP (10) ${qCol}, ${qName}\nFROM ${qTbl}\nORDER BY ${qCreated} DESC;`
    : dialect === 'oracle'
      ? `SELECT ${qCol}, ${qName}\nFROM ${qTbl}\nORDER BY ${qCreated} DESC\nFETCH FIRST 10 ROWS ONLY;\n-- Legacy Oracle <= 11g: WHERE ROWNUM <= 10`
      : `SELECT ${qCol}, ${qName}\nFROM ${qTbl}\nORDER BY ${qCreated} DESC\nLIMIT 10;`;

  const offsetFetch = dialect === 'tsql' || dialect === 'oracle'
    ? `SELECT ${qCol}, ${qName}\nFROM ${qTbl}\nORDER BY ${qCreated} DESC\nOFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;`
    : `SELECT ${qCol}, ${qName}\nFROM ${qTbl}\nORDER BY ${qCreated} DESC\nLIMIT 10 OFFSET 20;`;

  const upsert = dialect === 'tsql'
    ? `MERGE INTO ${qTbl} AS target\nUSING (VALUES (@id, @name)) AS src (${qCol}, ${qName})\nON target.${qCol} = src.${qCol}\nWHEN MATCHED THEN UPDATE SET ${qName} = src.${qName}\nWHEN NOT MATCHED THEN INSERT (${qCol}, ${qName}) VALUES (src.${qCol}, src.${qName});`
    : dialect === 'postgres' || dialect === 'sqlite'
      ? `INSERT INTO ${qTbl} (${qCol}, ${qName})\nVALUES (${meta.paramPrefix.startsWith('$') ? '$1, $2' : '?1, ?2'})\nON CONFLICT (${qCol}) DO UPDATE\nSET ${qName} = EXCLUDED.${qName};`
      : dialect === 'mysql' || dialect === 'mariadb'
        ? `INSERT INTO ${qTbl} (${qCol}, ${qName}) VALUES (?, ?)\nON DUPLICATE KEY UPDATE ${qName} = VALUES(${qName});`
        : `MERGE INTO ${qTbl} target\nUSING (SELECT ${meta.paramPrefix.startsWith(':') ? ':id' : '?'} AS id, ${meta.paramPrefix.startsWith(':') ? ':name' : '?'} AS name${dialect === 'oracle' ? ' FROM dual' : ''}) src\nON (target.${qCol} = src.id)\nWHEN MATCHED THEN UPDATE SET target.${qName} = src.name\nWHEN NOT MATCHED THEN INSERT (${qCol}, ${qName}) VALUES (src.id, src.name);`;

  const stringAgg = dialect === 'tsql' || dialect === 'postgres' || dialect === 'bigquery'
    ? `SELECT ${qCust}, STRING_AGG(${qName}, ', ') AS items\nFROM ${qTbl}\nGROUP BY ${qCust};`
    : dialect === 'mysql' || dialect === 'mariadb' || dialect === 'sqlite'
      ? `SELECT ${qCust}, GROUP_CONCAT(${qName} SEPARATOR ', ') AS items\nFROM ${qTbl}\nGROUP BY ${qCust};`
      : `SELECT ${qCust}, LISTAGG(${qName}, ', ') WITHIN GROUP (ORDER BY ${qName}) AS items\nFROM ${qTbl}\nGROUP BY ${qCust};`;

  const dateMath = dialect === 'tsql'
    ? `SELECT ${meta.currentTimestamp}, DATEADD(DAY, -7, ${meta.currentTimestamp}) AS seven_days_ago,\n  DATEDIFF(DAY, ${qCreated}, ${meta.currentTimestamp}) AS age_days\nFROM ${qTbl};`
    : dialect === 'postgres'
      ? `SELECT ${meta.currentTimestamp}, (${meta.currentTimestamp} - INTERVAL '7 days') AS seven_days_ago,\n  EXTRACT(DAY FROM (${meta.currentTimestamp} - ${qCreated})) AS age_days\nFROM ${qTbl};`
      : dialect === 'mysql' || dialect === 'mariadb'
        ? `SELECT ${meta.currentTimestamp}, DATE_SUB(${meta.currentTimestamp}, INTERVAL 7 DAY) AS seven_days_ago,\n  DATEDIFF(${meta.currentTimestamp}, ${qCreated}) AS age_days\nFROM ${qTbl};`
        : dialect === 'oracle'
          ? `SELECT ${meta.currentTimestamp}, (${meta.currentTimestamp} - INTERVAL '7' DAY) AS seven_days_ago\nFROM ${qTbl};`
          : `SELECT ${meta.currentTimestamp}, DATE('now', '-7 days') AS seven_days_ago\nFROM ${qTbl};`;

  const metadata = [
    `-- Identifier Quoting: ${meta.quoteStyle} (${meta.quoteOpen}col${meta.quoteClose})`,
    `-- Parameter Style:    ${meta.paramPrefix}`,
    `-- Auto-Increment:     ${meta.autoIncrementSyntax}`,
    `-- Pagination:         ${meta.paginationSyntax}`,
    `-- String Concat:      ${meta.concatOperator}`,
    `-- Boolean Literals:   ${meta.boolTrue} / ${meta.boolFalse}`,
    `-- .NET Provider:      ${meta.dotnetProvider}`,
  ].join('\n');

  return [
    { id: 'meta', title: `${meta.label} Quick Syntax`, summary: 'Identifiers, params, identity, concat & .NET provider', snippet: metadata },
    { id: 'topn', title: 'Top N Rows', summary: `Preferred ${meta.label} row limiting`, snippet: top10 },
    { id: 'page', title: 'Keyset / Offset Pagination', summary: 'Page 3 (skip 20, take 10)', snippet: offsetFetch },
    { id: 'upsert', title: 'UPSERT (Insert or Update)', summary: 'Single-statement atomic upsert pattern', snippet: upsert },
    { id: 'agg', title: 'String Aggregation', summary: 'Join grouped rows into comma-separated text', snippet: stringAgg },
    { id: 'date', title: 'Current UTC & Date Math', summary: 'Subtract days & compute date diff', snippet: dateMath },
  ];
}
