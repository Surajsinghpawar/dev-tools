export type LinqSqlDirection = 'linq-to-sql' | 'sql-to-linq';
export type LinqSqlDialect = 'tsql' | 'postgres' | 'mysql' | 'sqlite';

export interface LinqSqlResult {
  output: string;
  warnings: string[];
  notes: string[];
}

export const SAMPLE_LINQ = `var orders = await db.Orders
    .Include(o => o.Customer)
    .Where(o => o.IsPaid && o.Total >= 100 && o.Code.StartsWith("VIP"))
    .OrderByDescending(o => o.CreatedAt)
    .Skip(20)
    .Take(10)
    .Select(o => new { o.Id, o.Total, o.Status })
    .ToListAsync();`;

export const SAMPLE_SQL_FOR_LINQ = `SELECT Id, Total, Status
FROM Orders
WHERE IsPaid = 1 AND Total >= 100
ORDER BY CreatedAt DESC
LIMIT 10 OFFSET 20;`;

function toSqlExpr(expr: string, param: string, dialect: LinqSqlDialect): string {
  const esc = param ? new RegExp(`\\b${param}\\.`, 'g') : null;
  let out = esc ? expr.replace(esc, '') : expr;
  out = out.replace(/&&/g, ' AND ').replace(/\|\|/g, ' OR ');
  out = out.replace(/==/g, ' = ').replace(/!=/g, ' <> ');
  out = out.replace(/"([^"]*)"/g, "'$1'");
  out = out.replace(/\btrue\b/gi, dialect === 'postgres' ? 'TRUE' : '1');
  out = out.replace(/\bfalse\b/gi, dialect === 'postgres' ? 'FALSE' : '0');
  out = out.replace(/(\w+)\.StartsWith\('([^']*)'\)/g, "$1 LIKE '$2%'");
  out = out.replace(/(\w+)\.EndsWith\('([^']*)'\)/g, "$1 LIKE '%$2'");
  out = out.replace(/(\w+)\.Contains\('([^']*)'\)/g, "$1 LIKE '%$2%'");
  out = out.replace(/(\w+)\.ToLower\(\)/g, 'LOWER($1)');
  out = out.replace(/(\w+)\.ToUpper\(\)/g, 'UPPER($1)');
  return out.replace(/\s+/g, ' ').trim();
}

/** Translates common EF Core / LINQ chains to SQL or SQL SELECT queries to LINQ with performance hints. */
export function convertLinqSql(
  input: string,
  direction: LinqSqlDirection,
  dialect: LinqSqlDialect
): LinqSqlResult {
  const raw = input.trim();
  if (!raw) return { output: '', warnings: [], notes: [] };
  const warnings: string[] = [];
  const notes: string[] = [];

  if (direction === 'linq-to-sql') {
    const tblMatch = /db\.([A-Za-z_]\w*)|([A-Za-z_]\w*)\.(?:AsNoTracking|Include|Where|OrderBy|Select)/i.exec(raw);
    const table = tblMatch?.[1] ?? tblMatch?.[2] ?? 'Items';
    const alias = table[0]?.toLowerCase() ?? 't';
    let param = 'x';
    const whereMatches: string[] = [];
    const orderParts: string[] = [];
    let selectCols = '*';
    let skip: number | null = null;
    let take: number | null = null;
    let distinct = false;
    const includes: string[] = [];

    // Performance warnings
    const isRead = /ToList|FirstOrDefault|SingleOrDefault|Count|Any/i.test(raw);
    if (isRead && !/AsNoTracking/i.test(raw)) {
      warnings.push('Missing .AsNoTracking() — EF Core tracks returned entities in memory unnecessarily for read-only queries.');
    }
    if (/\.ToList(?:Async)?\s*\(\s*\)\s*\.Where\s*\(/i.test(raw)) {
      warnings.push('Client-side filtering: .ToList() before .Where() loads the entire table into RAM before filtering!');
    }
    if (/\.Contains\s*\([^'"\s][^)]*\)/i.test(raw)) {
      warnings.push('Collection .Contains(ids) generates IN (...) — watch SQL Server 2,100-parameter and Oracle 1,000-item limits.');
    }
    if (/\.ToLower\s*\(|\.ToUpper\s*\(/i.test(raw)) {
      warnings.push('Calling .ToLower() / .ToUpper() in Where() produces non-SARGable SQL preventing index seeks.');
    }

    const incRe = /\.Include\(\s*\w+\s*=>\s*\w+\.([A-Za-z_]\w*)\s*\)/g;
    let im: RegExpExecArray | null;
    while ((im = incRe.exec(raw)) !== null) includes.push(im[1]);
    if (includes.length >= 2 && !/AsSplitQuery/i.test(raw)) {
      warnings.push('Multiple .Include() calls may cause a Cartesian explosion — consider .AsSplitQuery().');
    }

    const whereRe = /\.Where\(\s*(\w+)\s*=>\s*([^)]+(?:\([^)]*\)[^)]*)*)\)/g;
    let wm: RegExpExecArray | null;
    while ((wm = whereRe.exec(raw)) !== null) {
      param = wm[1];
      whereMatches.push(toSqlExpr(wm[2], param, dialect));
    }

    const selMatch = /\.Select\(\s*(\w+)\s*=>\s*(?:new(?:\s+\w+)?\s*\{([^}]+)\}|([^)]+))\)/.exec(raw);
    if (selMatch) {
      const sp = selMatch[1];
      if (selMatch[2]) {
        selectCols = selMatch[2]
          .split(',')
          .map(s => s.trim().replace(new RegExp(`\\b${sp}\\.`, 'g'), ''))
          .filter(Boolean)
          .join(', ');
      } else if (selMatch[3]) {
        selectCols = selMatch[3].trim().replace(new RegExp(`\\b${sp}\\.`, 'g'), '');
      }
    }

    const ordRe = /\.(OrderBy|OrderByDescending|ThenBy|ThenByDescending)\(\s*(\w+)\s*=>\s*\w+\.([A-Za-z_]\w*)\s*\)/g;
    let om: RegExpExecArray | null;
    while ((om = ordRe.exec(raw)) !== null) {
      orderParts.push(`${om[3]}${om[1].includes('Descending') ? ' DESC' : ' ASC'}`);
    }

    if (/\.Distinct\s*\(/.test(raw)) distinct = true;
    const skipM = /\.Skip\(\s*(\d+)\s*\)/.exec(raw);
    if (skipM) skip = Number(skipM[1]);
    const takeM = /\.Take\(\s*(\d+)\s*\)/.exec(raw);
    if (takeM) take = Number(takeM[1]);
    if (/\.First(?:OrDefault)?(?:Async)?\s*\(/.test(raw) && take === null) take = 1;
    if (/\.Count(?:Async)?\s*\(/.test(raw)) selectCols = 'COUNT(*)';
    if (/\.Any(?:Async)?\s*\(/.test(raw)) {
      notes.push('Translated .Any() to EXISTS / SELECT 1 pattern.');
      selectCols = '1';
      take = 1;
    }

    const lines: string[] = [];
    const topClause = dialect === 'tsql' && take !== null && skip === null ? `TOP (${take}) ` : '';
    lines.push(`SELECT ${distinct ? 'DISTINCT ' : ''}${topClause}${selectCols}`);
    lines.push(`FROM ${table} AS ${alias}`);
    for (const inc of includes) {
      lines.push(`LEFT JOIN ${inc}s AS ${inc.toLowerCase()} ON ${alias}.${inc}Id = ${inc.toLowerCase()}.Id`);
      notes.push(`Mapped .Include(${inc}) → LEFT JOIN ${inc}s.`);
    }
    if (whereMatches.length) lines.push(`WHERE ${whereMatches.join(' AND ')}`);
    if (orderParts.length) lines.push(`ORDER BY ${orderParts.join(', ')}`);
    if (dialect === 'tsql' && skip !== null) {
      if (!orderParts.length) lines.push('ORDER BY (SELECT NULL)');
      lines.push(`OFFSET ${skip} ROWS${take !== null ? ` FETCH NEXT ${take} ROWS ONLY` : ''}`);
    } else if (dialect !== 'tsql' && (take !== null || skip !== null)) {
      lines.push(`${take !== null ? `LIMIT ${take}` : ''}${skip !== null ? `${take !== null ? ' ' : ''}OFFSET ${skip}` : ''}`);
    }
    return { output: `${lines.join('\n')};`, warnings, notes };
  }

  // SQL -> LINQ
  const clean = raw.replace(/;\s*$/, '').replace(/\s+/g, ' ');
  const m = /^SELECT\s+(DISTINCT\s+)?(?:TOP\s*\(?\s*(\d+)\s*\)?\s+)?(.+?)\s+FROM\s+([A-Za-z_[\]"`\w.]+)(?:\s+(?:AS\s+)?[A-Za-z_]\w*)?(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+(.+?))?(?:\s+LIMIT\s+(\d+))?(?:\s+OFFSET\s+(\d+))?$/i.exec(clean);
  if (!m) {
    return {
      output: '// Paste a standard SELECT ... FROM ... [WHERE ...] [ORDER BY ...] [LIMIT/TOP/OFFSET] query.',
      warnings: ['Could not parse SELECT statement structure.'],
      notes,
    };
  }
  const isDistinct = Boolean(m[1]);
  const topN = m[2] ? Number(m[2]) : null;
  const cols = m[3].trim();
  const tableRaw = m[4].replace(/[\[\]"`]/g, '').split('.').pop()!;
  const whereRaw = m[5]?.trim() ?? '';
  const orderRaw = m[6]?.trim() ?? '';
  const limitN = m[7] ? Number(m[7]) : topN;
  const offsetN = m[8] ? Number(m[8]) : null;

  const p = tableRaw[0]?.toLowerCase() ?? 'x';
  const chain: string[] = [`var result = await db.${tableRaw}`, '    .AsNoTracking()'];
  if (whereRaw) {
    let w = whereRaw
      .replace(/\bAND\b/gi, '&&')
      .replace(/\bOR\b/gi, '||')
      .replace(/\s*<>\s*/g, ' != ')
      .replace(/(?<![=!<>])=(?![=])/g, ' == ')
      .replace(/'([^']*)'/g, '"$1"');
    w = w.replace(/\b([A-Za-z_]\w*)\b(?=\s*(?:==|!=|>=|<=|>|<))/g, `${p}.$1`);
    chain.push(`    .Where(${p} => ${w})`);
  }
  if (orderRaw) {
    orderRaw.split(',').forEach((part, idx) => {
      const [col, dir] = part.trim().split(/\s+/);
      const isDesc = /^DESC$/i.test(dir ?? '');
      const fn = idx === 0 ? (isDesc ? 'OrderByDescending' : 'OrderBy') : (isDesc ? 'ThenByDescending' : 'ThenBy');
      chain.push(`    .${fn}(${p} => ${p}.${col})`);
    });
  }
  if (isDistinct) chain.push('    .Distinct()');
  if (offsetN !== null) chain.push(`    .Skip(${offsetN})`);
  if (limitN !== null) chain.push(`    .Take(${limitN})`);
  if (cols !== '*' && !/^COUNT\(\*\)$/i.test(cols)) {
    const props = cols.split(',').map(c => `${p}.${c.trim().split(/\s+AS\s+/i)[0].trim()}`);
    chain.push(`    .Select(${p} => new { ${props.join(', ')} })`);
  }
  chain.push(/^COUNT\(\*\)$/i.test(cols) ? '    .CountAsync();' : '    .ToListAsync();');
  notes.push('Included .AsNoTracking() by default for read performance.');
  return { output: chain.join('\n'), warnings, notes };
}
