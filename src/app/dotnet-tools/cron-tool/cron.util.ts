export type CronDialect = 'standard5' | 'ncrontab6';

export interface CronFieldBreakdown {
  name: string;
  expr: string;
  description: string;
}

export interface ParsedCronResult {
  dialect: CronDialect;
  summary: string;
  fields: CronFieldBreakdown[];
  nextRuns: Array<{ local: string; utc: string }>;
}

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function expandCronField(
  expr: string,
  min: number,
  max: number,
  name: string,
  namesMap?: Record<string, number>
): Set<number> {
  const result = new Set<number>();
  const normalized = expr.trim().toUpperCase();
  if (!normalized) throw new Error(`Empty ${name} field`);

  const resolveVal = (raw: string): number => {
    if (namesMap && Object.hasOwn(namesMap, raw)) return namesMap[raw];
    if (!/^\d+$/.test(raw)) throw new Error(`Invalid ${name} token "${raw}"`);
    let n = Number(raw);
    if (name === 'Day of Week' && n === 7) n = 0;
    if (n < min || n > max) throw new Error(`${name} value ${n} out of range (${min}–${max})`);
    return n;
  };

  for (const part of normalized.split(',')) {
    const stepSplit = part.split('/');
    if (stepSplit.length > 2) throw new Error(`Invalid ${name} step syntax "${part}"`);
    const rangeExpr = stepSplit[0];
    const step = stepSplit[1] !== undefined ? Number(stepSplit[1]) : 1;
    if (!Number.isInteger(step) || step < 1) throw new Error(`Invalid ${name} step "${stepSplit[1]}"`);

    let start = min;
    let end = max;
    if (rangeExpr !== '*') {
      if (rangeExpr.includes('-')) {
        const [a, b] = rangeExpr.split('-');
        start = resolveVal(a);
        end = resolveVal(b);
        if (start > end) throw new Error(`${name} range ${start}-${end} is inverted`);
      } else {
        start = resolveVal(rangeExpr);
        end = stepSplit[1] !== undefined ? max : start;
      }
    }

    for (let v = start; v <= end; v += step) {
      result.add(v);
    }
  }
  return result;
}

function describeField(name: string, expr: string, labels?: string[]): string {
  if (expr === '*') return `Every ${name.toLowerCase()}`;
  if (expr.startsWith('*/')) return `Every ${expr.slice(2)} ${name.toLowerCase()}(s)`;
  if (labels && /^\d+$/.test(expr)) {
    const n = Number(expr);
    if (labels[n]) return labels[n];
  }
  return expr;
}

const SPRING_MACROS: Record<string, string> = {
  '@yearly': '0 0 0 1 1 *',
  '@annually': '0 0 0 1 1 *',
  '@monthly': '0 0 0 1 * *',
  '@weekly': '0 0 0 * * 0',
  '@daily': '0 0 0 * * *',
  '@midnight': '0 0 0 * * *',
  '@hourly': '0 0 * * * *',
};

/** Parses 5-field (Linux/GitHub) or 6-field (.NET NCrontab/Azure/Hangfire & Spring @Scheduled) CRON strings and computes next runs. */
export function parseCronExpression(raw: string, now = new Date(), count = 8): ParsedCronResult {
  const expandedMacro = SPRING_MACROS[raw.trim().toLowerCase()] ?? raw;
  const parts = expandedMacro.trim().split(/\s+/).filter(Boolean);
  if (parts.length !== 5 && parts.length !== 6) {
    throw new Error('CRON expression must have 5 fields (standard), 6 fields (.NET/Spring seconds), or a macro (@daily, @hourly...)');
  }

  const isSix = parts.length === 6;
  const secExpr = isSix ? parts[0] : '0';
  const minExpr = isSix ? parts[1] : parts[0];
  const hourExpr = isSix ? parts[2] : parts[1];
  const domExpr = (isSix ? parts[3] : parts[2]) === '?' ? '*' : (isSix ? parts[3] : parts[2]);
  const monExpr = isSix ? parts[4] : parts[3];
  const dowExpr = (isSix ? parts[5] : parts[4]) === '?' ? '*' : (isSix ? parts[5] : parts[4]);

  const monthMap: Record<string, number> = {
    JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
    JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
  };
  const dowMap: Record<string, number> = {
    SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6,
  };

  const secSet = expandCronField(secExpr, 0, 59, 'Second');
  const minSet = expandCronField(minExpr, 0, 59, 'Minute');
  const hourSet = expandCronField(hourExpr, 0, 23, 'Hour');
  const domSet = expandCronField(domExpr, 1, 31, 'Day of Month');
  const monSet = expandCronField(monExpr, 1, 12, 'Month', monthMap);
  const dowSet = expandCronField(dowExpr, 0, 6, 'Day of Week', dowMap);

  const fields: CronFieldBreakdown[] = [];
  if (isSix) fields.push({ name: 'Second', expr: secExpr, description: describeField('Second', secExpr) });
  fields.push(
    { name: 'Minute', expr: minExpr, description: describeField('Minute', minExpr) },
    { name: 'Hour', expr: hourExpr, description: describeField('Hour', hourExpr) },
    { name: 'Day (Month)', expr: domExpr, description: describeField('Day', domExpr) },
    { name: 'Month', expr: monExpr, description: describeField('Month', monExpr, MONTHS) },
    { name: 'Day (Week)', expr: dowExpr, description: describeField('Weekday', dowExpr, DAYS) },
  );

  // Build readable summary
  const summaryParts: string[] = [];
  if (isSix && secExpr !== '0' && secExpr !== '*') summaryParts.push(`at second ${secExpr}`);
  if (minExpr.startsWith('*/')) summaryParts.push(`Every ${minExpr.slice(2)} minutes`);
  else if (hourExpr === '*' && minExpr === '*') summaryParts.push('Every minute');
  else if (hourExpr === '*') summaryParts.push(`At minute ${minExpr} past every hour`);
  else summaryParts.push(`At ${hourExpr.padStart(2, '0')}:${minExpr.padStart(2, '0')}`);

  if (domExpr !== '*') summaryParts.push(`on day ${domExpr} of the month`);
  if (monExpr !== '*') summaryParts.push(`in ${describeField('Month', monExpr, MONTHS)}`);
  if (dowExpr !== '*') summaryParts.push(`on ${dowExpr === '1-5' ? 'Mon–Fri' : describeField('Weekday', dowExpr, DAYS)}`);

  // Compute upcoming timestamps safely with bounded search iterations
  const nextRuns: Array<{ local: string; utc: string }> = [];
  const cursor = new Date(now.getTime());
  cursor.setUTCMilliseconds(0);
  if (isSix) {
    cursor.setUTCSeconds(cursor.getUTCSeconds() + 1);
  } else {
    cursor.setUTCSeconds(0, 0);
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
  }

  const maxStepMs = 366 * 24 * 3600 * 1000;
  const endTime = cursor.getTime() + maxStepMs;
  const domAny = domExpr.trim() === '*';
  const dowAny = dowExpr.trim() === '*';

  let guard = 0;
  while (nextRuns.length < count && cursor.getTime() <= endTime && guard++ < 600_000) {
    if (!monSet.has(cursor.getUTCMonth() + 1)) {
      cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1);
      cursor.setUTCHours(0, 0, 0, 0);
      continue;
    }
    const dayOk = domAny && dowAny
      ? true
      : domAny
        ? dowSet.has(cursor.getUTCDay())
        : dowAny
          ? domSet.has(cursor.getUTCDate())
          : (domSet.has(cursor.getUTCDate()) || dowSet.has(cursor.getUTCDay()));

    if (!dayOk) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      cursor.setUTCHours(0, 0, 0, 0);
      continue;
    }
    if (!hourSet.has(cursor.getUTCHours())) {
      cursor.setUTCHours(cursor.getUTCHours() + 1, 0, 0, 0);
      continue;
    }
    if (!minSet.has(cursor.getUTCMinutes())) {
      cursor.setUTCMinutes(cursor.getUTCMinutes() + 1, 0, 0);
      continue;
    }
    if (!secSet.has(cursor.getUTCSeconds())) {
      cursor.setUTCSeconds(cursor.getUTCSeconds() + 1, 0);
      continue;
    }

    nextRuns.push({
      utc: cursor.toISOString(),
      local: cursor.toLocaleString(),
    });
    if (isSix) cursor.setUTCSeconds(cursor.getUTCSeconds() + 1);
    else cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);
  }

  return {
    dialect: isSix ? 'ncrontab6' : 'standard5',
    summary: summaryParts.join(' '),
    fields,
    nextRuns,
  };
}
