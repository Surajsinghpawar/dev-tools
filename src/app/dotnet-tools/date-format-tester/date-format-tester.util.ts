export interface DateFormatMapping {
  meaning: string;
  dotnet: string;
  angular: string;
}

export const DATE_TOKEN_REFERENCE: readonly DateFormatMapping[] = [
  { meaning: '4-digit year', dotnet: 'yyyy', angular: 'yyyy' },
  { meaning: 'Month (01–12)', dotnet: 'MM', angular: 'MM' },
  { meaning: 'Month abbr / full', dotnet: 'MMM / MMMM', angular: 'MMM / MMMM' },
  { meaning: 'Day of month (01–31)', dotnet: 'dd', angular: 'dd' },
  { meaning: 'Weekday abbr / full', dotnet: 'ddd / dddd', angular: 'EEE / EEEE' },
  { meaning: 'Hour 24h (00–23)', dotnet: 'HH', angular: 'HH' },
  { meaning: 'Hour 12h (01–12)', dotnet: 'hh', angular: 'hh' },
  { meaning: 'Minutes / Seconds', dotnet: 'mm:ss', angular: 'mm:ss' },
  { meaning: 'Milliseconds (3 digits)', dotnet: 'fff', angular: 'SSS' },
  { meaning: 'AM/PM designator', dotnet: 'tt', angular: 'a' },
  { meaning: 'Time zone offset', dotnet: 'zzz / K', angular: 'zzzz / Z' },
];

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function translateDotnetToAngularDateFormat(dotnetFmt: string): string {
  return dotnetFmt.replace(/('[^']*'|dddd|ddd|tt|fffffff|ffffff|fffff|ffff|fff|ff|f|zzz|zz|z|K)/g, tok => {
    if (tok.startsWith("'")) return tok;
    if (tok === 'dddd') return 'EEEE';
    if (tok === 'ddd') return 'EEE';
    if (tok === 'tt') return 'a';
    if (tok.startsWith('f')) return 'S'.repeat(Math.min(3, tok.length));
    if (tok === 'zzz') return 'ZZZZZ';
    if (tok === 'zz' || tok === 'z' || tok === 'K') return 'Z';
    return tok;
  });
}

export function formatSampleDateByPattern(date: Date, pattern: string, flavor: 'dotnet' | 'angular'): string {
  const pad = (n: number, w = 2) => String(n).padStart(w, '0');
  const yr = date.getFullYear();
  const mo = date.getMonth();
  const da = date.getDate();
  const wd = date.getDay();
  const h24 = date.getHours();
  const h12 = h24 % 12 || 12;
  const mi = date.getMinutes();
  const sc = date.getSeconds();
  const ms = date.getMilliseconds();
  const offMin = -date.getTimezoneOffset();
  const offSign = offMin >= 0 ? '+' : '-';
  const offAbs = Math.abs(offMin);
  const offStr = `${offSign}${pad(Math.floor(offAbs / 60))}:${pad(offAbs % 60)}`;

  const re = flavor === 'dotnet'
    ? /('[^']*'|"[^"]*"|yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|fff|ff|f|tt|zzz|zz|K)/g
    : /('[^']*'|yyyy|yy|MMMM|MMM|MM|M|EEEE|EEE|dd|d|HH|H|hh|h|mm|m|ss|s|SSS|SS|S|a|zzzz|ZZZZZ|ZZZZ|Z)/g;

  return pattern.replace(re, tok => {
    if ((tok.startsWith("'") && tok.endsWith("'")) || (tok.startsWith('"') && tok.endsWith('"'))) {
      return tok.slice(1, -1);
    }
    switch (tok) {
      case 'yyyy': return pad(yr, 4);
      case 'yy': return pad(yr % 100);
      case 'MMMM': return MONTHS_FULL[mo];
      case 'MMM': return MONTHS_SHORT[mo];
      case 'MM': return pad(mo + 1);
      case 'M': return String(mo + 1);
      case 'dddd': case 'EEEE': return DAYS_FULL[wd];
      case 'ddd': case 'EEE': return DAYS_SHORT[wd];
      case 'dd': return pad(da);
      case 'd': return String(da);
      case 'HH': return pad(h24);
      case 'H': return String(h24);
      case 'hh': return pad(h12);
      case 'h': return String(h12);
      case 'mm': return pad(mi);
      case 'm': return String(mi);
      case 'ss': return pad(sc);
      case 's': return String(sc);
      case 'fff': case 'SSS': return pad(ms, 3);
      case 'ff': case 'SS': return pad(Math.floor(ms / 10));
      case 'f': case 'S': return String(Math.floor(ms / 100));
      case 'tt': case 'a': return h24 < 12 ? 'AM' : 'PM';
      case 'zzz': case 'zzzz': case 'ZZZZZ': case 'ZZZZ': case 'K': case 'Z': return offStr;
      case 'zz': return `${offSign}${pad(Math.floor(offAbs / 60))}`;
      default: return tok;
    }
  });
}
