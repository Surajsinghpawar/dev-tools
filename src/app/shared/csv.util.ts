export type CsvDelimiter = ',' | ';' | '\t' | '|';

/** RFC-4180 compliant CSV parser supporting CRLF, escaped quotes, custom delimiters, and quoted newlines. */
export function parseCsvRows(raw: string, delimiter: string = ','): string[][] {
  const input = raw.replace(/\r\n?/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field);
  rows.push(row);

  while (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop();
  }
  return rows;
}

/** Detects the dominant CSV delimiter from the first unquoted line. */
export function detectCsvDelimiter(raw: string): CsvDelimiter {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim().length > 0);
  const sample = lines.slice(0, 3).join('\n');
  const candidates: CsvDelimiter[] = [',', '\t', ';', '|'];
  const counts: Record<CsvDelimiter, number> = { ',': 0, '\t': 0, ';': 0, '|': 0 };

  let inQuotes = false;
  for (let i = 0; i < sample.length; i++) {
    const ch = sample[i];
    if (ch === '"') {
      if (inQuotes && sample[i + 1] === '"') { i++; continue; }
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes && (ch === ',' || ch === '\t' || ch === ';' || ch === '|')) {
      counts[ch]++;
    }
  }

  let best: CsvDelimiter = ',';
  let bestCount = 0;
  for (const delim of candidates) {
    if (counts[delim] > bestCount) {
      best = delim;
      bestCount = counts[delim];
    }
  }
  return best;
}

/** Infers typed SQL-ready scalar values from raw CSV text cells (empty cell -> null). */
export function inferSqlScalarFromCsvCell(rawCell: string): unknown {
  const val = rawCell.trim();
  if (val === '' || val === 'null' || val === 'NULL') return null;
  if (/^(?:true|false)$/i.test(val)) return val.toLowerCase() === 'true';
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(val)) {
    const num = Number(val);
    if (Number.isFinite(num)) return num;
  }
  return val;
}
