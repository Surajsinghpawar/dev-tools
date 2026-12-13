import {
  DbColumn,
  DbSqlDialect,
  DbTable,
  getRelationColumnPairs,
  parseSqlDdlToSchema,
  sortTablesTopologically,
} from '../schema-designer/db-schema.util';
import { quoteSqlIdent } from '../sql-tools/sql-tools.util';

export type DataShieldMode = 'scrub' | 'seed';
export type ScrubInputFormat = 'auto' | 'json' | 'csv' | 'sql-insert' | 'text';
export type DetectedScrubFormat = Exclude<ScrubInputFormat, 'auto'>;
export type MaskingStrategy = 'pseudonymize' | 'partial' | 'synthetic' | 'redact' | 'keep';
export type SeedExportFormat = 'sql-insert' | 'json' | 'ef-core' | 'typescript';

export type PiiCategory =
  | 'email'
  | 'phone'
  | 'ssn'
  | 'card'
  | 'jwt'
  | 'apiKey'
  | 'ip'
  | 'password'
  | 'name'
  | 'address'
  | 'iban'
  | 'dob';

export interface DetectedPiiField {
  key: string;
  category: PiiCategory;
  occurrences: number;
  sampleMasked: string;
  strategy: MaskingStrategy;
  frameworks: string[];
}

export interface ScrubAuditReport {
  detectedFormat: DetectedScrubFormat;
  sanitizedOutput: string;
  totalHits: number;
  maskedHits: number;
  unmaskedHits: number;
  privacyScore: number;
  fields: DetectedPiiField[];
  categoryCounts: Record<string, number>;
  parseError?: string;
}

export interface SeedTableSummary {
  name: string;
  rowCount: number;
  columnCount: number;
  fkLinks: string[];
}

export interface RelationalSeedReport {
  tableOrder: SeedTableSummary[];
  totalRows: number;
  totalFkLinks: number;
  outputCode: string;
  jsonPreview: string;
  parseError?: string;
}

export interface DataShieldPreset {
  id: string;
  label: string;
  mode: DataShieldMode;
  description: string;
  dialect: DbSqlDialect;
  input: string;
}

const CATEGORY_FRAMEWORKS: Record<PiiCategory, string[]> = {
  email: ['GDPR', 'CCPA'],
  phone: ['GDPR', 'CCPA', 'HIPAA'],
  ssn: ['HIPAA', 'SOX', 'CCPA'],
  card: ['PCI-DSS', 'GDPR'],
  jwt: ['SOC2', 'OWASP'],
  apiKey: ['SOC2', 'OWASP'],
  ip: ['GDPR', 'SOC2'],
  password: ['SOC2', 'PCI-DSS', 'OWASP'],
  name: ['GDPR', 'HIPAA'],
  address: ['GDPR', 'HIPAA'],
  iban: ['PCI-DSS', 'GDPR'],
  dob: ['HIPAA', 'GDPR'],
};

const SYNTH_FIRST_NAMES = ['Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Avery', 'Quinn', 'Parker', 'Rowan', 'Skyler'];
const SYNTH_LAST_NAMES = ['Mercer', 'Vance', 'Sato', 'Keller', 'Navarro', 'Patel', 'Lindholm', 'Okafor', 'Bauer', 'Chen'];
const SYNTH_CITIES = ['Austin, TX', 'Seattle, WA', 'Denver, CO', 'Portland, OR', 'Boston, MA', 'Chicago, IL', 'Toronto, ON', 'Dublin, IE'];
const SYNTH_STATUSES = ['active', 'pending', 'verified', 'completed', 'processing', 'archived'];
const SYNTH_CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD'];

function fnv1a32(str: string, salt = 'shield'): number {
  let h = 2166136261 >>> 0;
  const full = `${salt}:${str}`;
  for (let i = 0; i < full.length; i++) {
    h ^= full.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function hashHex(str: string, salt: string, len = 6): string {
  const n1 = fnv1a32(str, salt).toString(16).padStart(8, '0');
  const n2 = fnv1a32(str.split('').reverse().join(''), `${salt}-2`).toString(16).padStart(8, '0');
  return (n1 + n2).slice(0, len);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function classifyFieldName(name: string): PiiCategory | null {
  const k = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!k) return null;
  if (/email|mail/.test(k)) return 'email';
  if (/phone|mobile|tel|whatsapp|fax/.test(k)) return 'phone';
  if (/^(ssn|taxid|nationalid|tin)$/.test(k) || k.includes('socialsecurity')) return 'ssn';
  if (/cardnum|creditcard|debitcard|pan$|ccnumber/.test(k)) return 'card';
  if (/iban|bankaccount|routingnum|acctnum|accountnumber/.test(k)) return 'iban';
  if (/password|passwd|pwd|passhash/.test(k)) return 'password';
  if (/apikey|clientsecret|secretkey|privatekey|accesskey/.test(k)) return 'apiKey';
  if (/^(jwt|token|accesstoken|refreshtoken|idtoken|bearer)$/.test(k)) return 'jwt';
  if (/ipaddr|clientip|remoteip|ipv4|^ip$/.test(k)) return 'ip';
  if (/firstname|lastname|fullname|customername|username|displayname|contactname/.test(k)) return 'name';
  if (/address|street|zipcode|postal/.test(k)) return 'address';
  if (/dob|birthdate|dateofbirth/.test(k)) return 'dob';
  return null;
}

const VALUE_PATTERNS: Array<{ category: PiiCategory; regex: RegExp }> = [
  { category: 'jwt', regex: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{6,}\b/g },
  { category: 'apiKey', regex: /\b(?:sk_live_|sk_test_|pk_live_|ghp_|AIza|xoxb-)[A-Za-z0-9_-]{8,}\b/g },
  { category: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { category: 'ssn', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  { category: 'card', regex: /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2}|6011)(?:[ -]?\d{4}){2,3}\b/g },
  { category: 'ip', regex: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|1?\d\d?)\b/g },
  { category: 'phone', regex: /(?:(?:\+\d{1,3}[-.\s]?)|(?:\(\d{3}\)[-.\s]?))\d{3}[-.\s]?\d{4}\b/g },
  { category: 'iban', regex: /\b[A-Z]{2}\d{2}[A-Z0-9]{10,26}\b/g },
];

function classifyScalarValue(val: string): PiiCategory | null {
  for (const p of VALUE_PATTERNS) {
    p.regex.lastIndex = 0;
    if (p.regex.test(val)) return p.category;
  }
  return null;
}

export function maskPiiValue(
  raw: string,
  category: PiiCategory,
  strategy: MaskingStrategy,
  salt: string
): string {
  if (strategy === 'keep') return raw;
  const hNum = fnv1a32(raw, salt);
  const hHex = hashHex(raw, salt, 6);

  if (strategy === 'redact') {
    return `[REDACTED_${category.toUpperCase()}]`;
  }

  if (strategy === 'partial') {
    switch (category) {
      case 'email': {
        const at = raw.indexOf('@');
        if (at > 0) {
          const user = raw.slice(0, at);
          const domain = raw.slice(at + 1);
          const dot = domain.lastIndexOf('.');
          const tld = dot > 0 ? domain.slice(dot) : '';
          return `${user[0]}***@${domain[0] ?? '*'}***${tld}`;
        }
        return '***@***.***';
      }
      case 'phone': {
        const digits = raw.replace(/\D/g, '');
        const last4 = digits.slice(-4).padStart(4, '*');
        return `***-***-${last4}`;
      }
      case 'ssn': {
        const last4 = raw.replace(/\D/g, '').slice(-4).padStart(4, '*');
        return `***-**-${last4}`;
      }
      case 'card': {
        const digits = raw.replace(/\D/g, '');
        return `****-****-****-${digits.slice(-4).padStart(4, '*')}`;
      }
      case 'ip': {
        const parts = raw.split('.');
        return parts.length === 4 ? `${parts[0]}.${parts[1]}.***.***` : '***.***.***.***';
      }
      case 'name':
        return raw
          .split(/\s+/)
          .filter(Boolean)
          .map(w => `${w[0]}***`)
          .join(' ');
      default:
        return raw.length > 6 ? `${raw.slice(0, 3)}***${raw.slice(-2)}` : '******';
    }
  }

  if (strategy === 'synthetic') {
    const first = SYNTH_FIRST_NAMES[hNum % SYNTH_FIRST_NAMES.length];
    const last = SYNTH_LAST_NAMES[(hNum >>> 4) % SYNTH_LAST_NAMES.length];
    switch (category) {
      case 'email':
        return `${first.toLowerCase()}.${last.toLowerCase()}.${hHex.slice(0, 3)}@example.invalid`;
      case 'phone':
        return `+1-555-${String((hNum % 900) + 100)}-${String(((hNum >>> 8) % 9000) + 1000)}`;
      case 'ssn':
        return `000-${String((hNum % 89) + 10)}-${String(((hNum >>> 6) % 9000) + 1000)}`;
      case 'card':
        return `4000-00${String((hNum % 89) + 10)}-0000-${String(((hNum >>> 8) % 9000) + 1000)}`;
      case 'ip':
        return `198.51.100.${(hNum % 250) + 1}`;
      case 'name':
        return `${first} ${last}`;
      case 'address':
        return `${(hNum % 890) + 100} Oak St, ${SYNTH_CITIES[hNum % SYNTH_CITIES.length]}`;
      case 'dob':
        return `${1965 + (hNum % 38)}-${String((hNum % 12) + 1).padStart(2, '0')}-${String(((hNum >>> 5) % 28) + 1).padStart(2, '0')}`;
      case 'iban':
        return `ZZ00SHIELD${hHex.toUpperCase()}0001`;
      case 'jwt':
        return `jwt_synth_${hHex}`;
      case 'apiKey':
        return `key_synth_${hHex}`;
      case 'password':
        return `SynthPass#${hHex}`;
    }
  }

  // pseudonymize (consistent referential token)
  switch (category) {
    case 'email':
      return `usr_${hHex}@masked.invalid`;
    case 'phone':
      return `+1-555-010-${String(hNum % 10000).padStart(4, '0')}`;
    case 'ssn':
      return `999-${String((hNum % 89) + 10)}-${String(hNum % 10000).padStart(4, '0')}`;
    case 'card':
      return `4111-11${hHex.slice(0, 2)}-XXXX-${hHex.slice(2, 6).toUpperCase()}`;
    case 'ip':
      return `10.${(hNum >>> 16) & 255}.${(hNum >>> 8) & 255}.${hNum & 255}`;
    case 'name':
      return `Person_${hHex}`;
    case 'address':
      return `Addr_${hHex}, Redacted City`;
    case 'iban':
      return `XX00MASK${hHex.toUpperCase()}`;
    case 'dob':
      return `${1970 + (hNum % 35)}-01-01`;
    case 'jwt':
      return `tok_${hHex}`;
    case 'apiKey':
      return `sec_${hHex}`;
    case 'password':
      return `hash_${hHex}`;
  }
}

export function detectScrubFormat(raw: string): DetectedScrubFormat {
  const t = raw.trim();
  if (!t) return 'text';
  try {
    JSON.parse(t);
    return 'json';
  } catch {
    // not valid JSON
  }
  if (/\bINSERT\s+INTO\s+/i.test(t) && /\bVALUES\s*\(/i.test(t)) {
    return 'sql-insert';
  }
  const lines = t.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length >= 2 && lines[0].includes(',') && lines[1].includes(',')) {
    const c0 = lines[0].split(',').length;
    const c1 = lines[1].split(',').length;
    if (c0 >= 2 && Math.abs(c0 - c1) <= 1) return 'csv';
  }
  return 'text';
}

interface HitTracker {
  fields: Map<string, DetectedPiiField>;
  totalHits: number;
  maskedHits: number;
  unmaskedHits: number;
  categoryCounts: Record<string, number>;
}

function recordPiiHit(
  tracker: HitTracker,
  fieldKey: string,
  category: PiiCategory,
  maskedSample: string,
  strategy: MaskingStrategy
): void {
  tracker.totalHits += 1;
  if (strategy === 'keep') tracker.unmaskedHits += 1;
  else tracker.maskedHits += 1;

  tracker.categoryCounts[category] = (tracker.categoryCounts[category] ?? 0) + 1;
  const existing = tracker.fields.get(fieldKey);
  if (existing) {
    existing.occurrences += 1;
  } else {
    tracker.fields.set(fieldKey, {
      key: fieldKey,
      category,
      occurrences: 1,
      sampleMasked: maskedSample,
      strategy,
      frameworks: CATEGORY_FRAMEWORKS[category] ?? ['GDPR'],
    });
  }
}

function scrubFreeTextLine(
  text: string,
  fieldKeyPrefix: string,
  defaultStrategy: MaskingStrategy,
  salt: string,
  overrides: Record<string, MaskingStrategy>,
  tracker: HitTracker
): string {
  let out = text;
  // Bearer tokens in logs
  out = out.replace(/(Authorization:\s*Bearer\s+)([A-Za-z0-9._-]{8,})/gi, (_m, prefix: string, tok: string) => {
    const key = `${fieldKeyPrefix}:bearer`;
    const strat = overrides[key] ?? defaultStrategy;
    const repl = maskPiiValue(tok, 'jwt', strat, salt);
    recordPiiHit(tracker, key, 'jwt', repl, strat);
    return `${prefix}${repl}`;
  });

  // Inline password= or api_key= pairs
  out = out.replace(/\b(password|passwd|secret|api_key|token)\s*=\s*([^\s,;]+)/gi, (full, kName: string, val: string) => {
    const cat: PiiCategory = /pass/i.test(kName) ? 'password' : 'apiKey';
    const key = kName.toLowerCase();
    const strat = overrides[key] ?? defaultStrategy;
    const repl = maskPiiValue(val, cat, strat, salt);
    recordPiiHit(tracker, key, cat, repl, strat);
    return `${kName}=${repl}`;
  });

  for (const pat of VALUE_PATTERNS) {
    pat.regex.lastIndex = 0;
    out = out.replace(pat.regex, match => {
      const key = `${fieldKeyPrefix}:${pat.category}`;
      const strat = overrides[key] ?? defaultStrategy;
      const repl = maskPiiValue(match, pat.category, strat, salt);
      recordPiiHit(tracker, key, pat.category, repl, strat);
      return repl;
    });
  }
  return out;
}

function scrubJsonValue(
  node: unknown,
  path: string,
  keyName: string,
  defaultStrategy: MaskingStrategy,
  salt: string,
  overrides: Record<string, MaskingStrategy>,
  tracker: HitTracker
): unknown {
  if (Array.isArray(node)) {
    return node.map(item => scrubJsonValue(item, `${path}[]`, keyName, defaultStrategy, salt, overrides, tracker));
  }
  if (typeof node === 'object' && node !== null) {
    const copy: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      const childPath = path ? `${path}.${k}` : k;
      copy[k] = scrubJsonValue(v, childPath, k, defaultStrategy, salt, overrides, tracker);
    }
    return copy;
  }
  if (typeof node === 'string' && node.length > 0) {
    const normalizedKey = path.replace(/\[\]/g, '');
    const catByKey = classifyFieldName(keyName);
    const catByVal = classifyScalarValue(node);
    const cat = catByKey ?? catByVal;
    if (cat) {
      const strat = overrides[normalizedKey] ?? overrides[keyName] ?? defaultStrategy;
      const masked = maskPiiValue(node, cat, strat, salt);
      recordPiiHit(tracker, normalizedKey || keyName || cat, cat, masked, strat);
      return masked;
    }
    // Check embedded PII inside log messages / notes
    return scrubFreeTextLine(node, normalizedKey || 'text', defaultStrategy, salt, overrides, tracker);
  }
  return node;
}

function parseCsvRows(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function escapeCsvCell(val: string): string {
  if (/[",\r\n]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

function splitSqlValuesList(tupleBody: string): string[] {
  const items: string[] = [];
  let cur = '';
  let inQuote = false;
  let parenDepth = 0;
  for (let i = 0; i < tupleBody.length; i++) {
    const ch = tupleBody[i];
    const next = tupleBody[i + 1];
    if (inQuote) {
      cur += ch;
      if (ch === "'" && next === "'") {
        cur += next;
        i++;
      } else if (ch === "'") {
        inQuote = false;
      }
    } else {
      if (ch === "'") {
        inQuote = true;
        cur += ch;
      } else if (ch === '(') {
        parenDepth++;
        cur += ch;
      } else if (ch === ')') {
        parenDepth--;
        cur += ch;
      } else if (ch === ',' && parenDepth === 0) {
        items.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

function scrubSqlInserts(
  raw: string,
  defaultStrategy: MaskingStrategy,
  salt: string,
  overrides: Record<string, MaskingStrategy>,
  tracker: HitTracker
): string {
  const insertRe = /(INSERT\s+INTO\s+[^\s(]+\s*\(([^)]+)\)\s*VALUES\s*)([\s\S]*?)(?=;|$)/gi;
  return raw.replace(insertRe, (_full, head: string, colsRaw: string, body: string) => {
    const cols = colsRaw.split(',').map(c => c.replace(/["`[\]]/g, '').trim());
    // Scrub each tuple `(...)`
    let out = '';
    let i = 0;
    while (i < body.length) {
      if (body[i] === '(') {
        let depth = 1;
        let inQ = false;
        let j = i + 1;
        while (j < body.length && depth > 0) {
          const c = body[j];
          if (inQ) {
            if (c === "'" && body[j + 1] === "'") j++;
            else if (c === "'") inQ = false;
          } else {
            if (c === "'") inQ = true;
            else if (c === '(') depth++;
            else if (c === ')') depth--;
          }
          j++;
        }
        const inner = body.slice(i + 1, j - 1);
        const vals = splitSqlValuesList(inner);
        const newVals = vals.map((token, idx) => {
          const colName = cols[idx] ?? `col_${idx}`;
          const mStr = token.match(/^N?'([\s\S]*)'$/i);
          if (!mStr) return token;
          const unescaped = mStr[1].replace(/''/g, "'");
          const cat = classifyFieldName(colName) ?? classifyScalarValue(unescaped);
          if (!cat || !unescaped) return token;
          const strat = overrides[colName] ?? defaultStrategy;
          const masked = maskPiiValue(unescaped, cat, strat, salt);
          recordPiiHit(tracker, colName, cat, masked, strat);
          const prefix = token.startsWith('N') || token.startsWith('n') ? "N'" : "'";
          return `${prefix}${masked.replace(/'/g, "''")}'`;
        });
        out += `(${newVals.join(', ')})`;
        i = j;
      } else {
        out += body[i];
        i++;
      }
    }
    return `${head}${out}`;
  });
}

export function scrubPayload(options: {
  input: string;
  format?: ScrubInputFormat;
  defaultStrategy?: MaskingStrategy;
  salt?: string;
  fieldOverrides?: Record<string, MaskingStrategy>;
}): ScrubAuditReport {
  const input = options.input ?? '';
  const detectedFormat: DetectedScrubFormat =
    options.format && options.format !== 'auto' ? options.format : detectScrubFormat(input);
  const defaultStrategy: MaskingStrategy = options.defaultStrategy ?? 'pseudonymize';
  const salt = options.salt?.trim() || 'dev-shield-2026';
  const overrides = options.fieldOverrides ?? {};

  const tracker: HitTracker = {
    fields: new Map(),
    totalHits: 0,
    maskedHits: 0,
    unmaskedHits: 0,
    categoryCounts: {},
  };

  let sanitizedOutput = input;
  let parseError: string | undefined;

  if (!input.trim()) {
    return {
      detectedFormat,
      sanitizedOutput: '',
      totalHits: 0,
      maskedHits: 0,
      unmaskedHits: 0,
      privacyScore: 100,
      fields: [],
      categoryCounts: {},
    };
  }

  if (detectedFormat === 'json') {
    try {
      const parsed = JSON.parse(input);
      const clean = scrubJsonValue(parsed, '', '', defaultStrategy, salt, overrides, tracker);
      sanitizedOutput = JSON.stringify(clean, null, 2);
    } catch (e) {
      parseError = e instanceof Error ? e.message : 'Invalid JSON input.';
      sanitizedOutput = scrubFreeTextLine(input, 'inline', defaultStrategy, salt, overrides, tracker);
    }
  } else if (detectedFormat === 'csv') {
    const rows = parseCsvRows(input.trim());
    if (rows.length > 0) {
      const headers = rows[0];
      const outRows = [headers.map(escapeCsvCell).join(',')];
      for (let r = 1; r < rows.length; r++) {
        const row = rows[r];
        const cleanCells = row.map((cell, ci) => {
          const col = headers[ci]?.trim() || `col_${ci}`;
          if (!cell.trim()) return '';
          const cat = classifyFieldName(col) ?? classifyScalarValue(cell);
          if (!cat) return escapeCsvCell(cell);
          const strat = overrides[col] ?? defaultStrategy;
          const masked = maskPiiValue(cell, cat, strat, salt);
          recordPiiHit(tracker, col, cat, masked, strat);
          return escapeCsvCell(masked);
        });
        outRows.push(cleanCells.join(','));
      }
      sanitizedOutput = outRows.join('\n');
    }
  } else if (detectedFormat === 'sql-insert') {
    sanitizedOutput = scrubSqlInserts(input, defaultStrategy, salt, overrides, tracker);
  } else {
    sanitizedOutput = input
      .split(/\r?\n/)
      .map(line => scrubFreeTextLine(line, 'log', defaultStrategy, salt, overrides, tracker))
      .join('\n');
  }

  const fields = Array.from(tracker.fields.values()).sort((a, b) => b.occurrences - a.occurrences);
  const privacyScore =
    tracker.totalHits === 0 ? 100 : Math.round((tracker.maskedHits / tracker.totalHits) * 100);

  return {
    detectedFormat,
    sanitizedOutput,
    totalHits: tracker.totalHits,
    maskedHits: tracker.maskedHits,
    unmaskedHits: tracker.unmaskedHits,
    privacyScore,
    fields,
    categoryCounts: tracker.categoryCounts,
    parseError,
  };
}

function synthesizeColumnValue(
  col: DbColumn,
  rowIndex: number,
  rand: () => number,
  nullRatePercent: number
): string | number | boolean | null {
  const n = col.name.toLowerCase();
  if (!col.primaryKey && col.nullable && rand() * 100 < nullRatePercent) {
    return null;
  }
  if (col.enumValues && col.enumValues.length > 0) {
    return col.enumValues[rowIndex % col.enumValues.length];
  }
  if (col.primaryKey && !/uuid|uniqueidentifier|varchar|char|text/i.test(col.type)) {
    return rowIndex + 1;
  }

  const t = col.type.toUpperCase();
  if (t.includes('UUID') || t.includes('UNIQUEIDENTIFIER') || n === 'uuid') {
    const a = Math.floor(rand() * 0xffffffff).toString(16).padStart(8, '0');
    const b = String(1000 + rowIndex).slice(-4);
    return `${a}-4000-8000-0000-00000000${b}`;
  }
  if (t.includes('BOOL') || t === 'BIT' || /^(is_|has_|can_)/.test(n)) {
    return rand() > 0.35;
  }
  if (n.includes('email')) {
    const f = SYNTH_FIRST_NAMES[rowIndex % SYNTH_FIRST_NAMES.length].toLowerCase();
    const l = SYNTH_LAST_NAMES[(rowIndex + Math.floor(rand() * 10)) % SYNTH_LAST_NAMES.length].toLowerCase();
    return `${f}.${l}${rowIndex + 1}@example.test`;
  }
  if (n.includes('phone')) {
    return `+1-555-01${String((rowIndex + 10) % 90).padStart(2, '0')}-${String(1000 + ((rowIndex * 137) % 9000))}`;
  }
  if (n.includes('first_name') || n === 'firstname') {
    return SYNTH_FIRST_NAMES[rowIndex % SYNTH_FIRST_NAMES.length];
  }
  if (n.includes('last_name') || n === 'lastname') {
    return SYNTH_LAST_NAMES[rowIndex % SYNTH_LAST_NAMES.length];
  }
  if (n.includes('name') || n.includes('title')) {
    return `${SYNTH_FIRST_NAMES[rowIndex % SYNTH_FIRST_NAMES.length]} ${SYNTH_LAST_NAMES[rowIndex % SYNTH_LAST_NAMES.length]}`;
  }
  if (n.includes('status') || n.includes('state')) {
    return SYNTH_STATUSES[rowIndex % SYNTH_STATUSES.length];
  }
  if (n.includes('currency')) {
    return SYNTH_CURRENCIES[rowIndex % SYNTH_CURRENCIES.length];
  }
  if (t.includes('DATE') || t.includes('TIME') || n.endsWith('_at')) {
    const day = String((rowIndex % 27) + 1).padStart(2, '0');
    return `2026-11-${day}T10:${String((rowIndex * 7) % 60).padStart(2, '0')}:00Z`;
  }
  if (t.includes('INT') || t.includes('SERIAL')) {
    if (n.includes('qty') || n.includes('quantity')) return 1 + Math.floor(rand() * 5);
    if (n.includes('cents')) return 500 + Math.floor(rand() * 25000);
    return rowIndex + 101;
  }
  if (t.includes('DECIMAL') || t.includes('NUMERIC') || t.includes('FLOAT') || t.includes('MONEY')) {
    return Number((12.5 + rand() * 480).toFixed(2));
  }
  const lenCap = col.length ? Number(col.length.split(',')[0]) : 32;
  const val = `${col.name}_${rowIndex + 1}`;
  return Number.isFinite(lenCap) && lenCap > 0 ? val.slice(0, lenCap) : val;
}

function sqlLiteral(val: string | number | boolean | null, dialect: DbSqlDialect): string {
  if (val === null) return 'NULL';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') {
    return dialect === 'tsql' ? (val ? '1' : '0') : val ? 'TRUE' : 'FALSE';
  }
  return `'${val.replace(/'/g, "''")}'`;
}

function toPascalName(name: string): string {
  return (
    name
      .split(/[_\s-]+/)
      .filter(Boolean)
      .map(p => p.charAt(0).toUpperCase() + p.slice(1))
      .join('') || 'Entity'
  );
}

export function generateRelationalSeed(options: {
  ddl: string;
  rowsPerTable?: number;
  seed?: number;
  nullRatePercent?: number;
  dialect?: DbSqlDialect;
  outputFormat?: SeedExportFormat;
}): RelationalSeedReport {
  const ddl = options.ddl ?? '';
  const rowsPerTable = Math.max(1, Math.min(50, Math.floor(options.rowsPerTable ?? 5)));
  const seed = Math.floor(options.seed ?? 42);
  const nullRatePercent = Math.max(0, Math.min(60, options.nullRatePercent ?? 10));
  const dialect: DbSqlDialect = options.dialect ?? 'postgres';
  const outputFormat: SeedExportFormat = options.outputFormat ?? 'sql-insert';

  let model;
  try {
    model = parseSqlDdlToSchema(ddl);
  } catch (e) {
    return {
      tableOrder: [],
      totalRows: 0,
      totalFkLinks: 0,
      outputCode: '-- Unable to parse SQL DDL.',
      jsonPreview: '{}',
      parseError: e instanceof Error ? e.message : 'DDL parse failed.',
    };
  }

  if (model.tables.length === 0) {
    return {
      tableOrder: [],
      totalRows: 0,
      totalFkLinks: 0,
      outputCode: '-- Provide one or more CREATE TABLE statements to synthesize FK-linked seed rows.',
      jsonPreview: '{}',
      parseError: 'No CREATE TABLE statements recognized in input.',
    };
  }

  const orderedTables = sortTablesTopologically(model);
  const tableById = new Map(model.tables.map(t => [t.id, t]));
  const rand = mulberry32(seed);

  // Map (fromTableId + ':' + fromColId) -> { toTableId, toColName }
  const fkLookup = new Map<string, { toTableId: string; toColName: string }>();
  const fkLinksByTable = new Map<string, string[]>();
  for (const rel of model.relations) {
    const parent = tableById.get(rel.toTableId);
    const child = tableById.get(rel.fromTableId);
    if (!parent || !child) continue;
    const { fromIds, toIds } = getRelationColumnPairs(rel);
    for (let idx = 0; idx < fromIds.length; idx++) {
      const fCol = child.columns.find(c => c.id === fromIds[idx]);
      const pCol = parent.columns.find(c => c.id === (toIds[idx] ?? toIds[0]));
      if (fCol && pCol) {
        fkLookup.set(`${child.id}:${fCol.id}`, { toTableId: parent.id, toColName: pCol.name });
        const list = fkLinksByTable.get(child.id) ?? [];
        list.push(`${child.name}.${fCol.name} -> ${parent.name}.${pCol.name}`);
        fkLinksByTable.set(child.id, list);
      }
    }
  }

  const generatedData: Record<string, Array<Record<string, string | number | boolean | null>>> = {};
  const pkValuePool = new Map<string, Array<string | number>>(); // tableId:colName -> values

  const tableOrder: SeedTableSummary[] = [];

  for (const tbl of orderedTables) {
    const rows: Array<Record<string, string | number | boolean | null>> = [];
    for (let r = 0; r < rowsPerTable; r++) {
      const row: Record<string, string | number | boolean | null> = {};
      for (const col of tbl.columns) {
        const fkTarget = fkLookup.get(`${tbl.id}:${col.id}`);
        let val: string | number | boolean | null;
        if (fkTarget) {
          const parentPool = pkValuePool.get(`${fkTarget.toTableId}:${fkTarget.toColName}`) ?? [];
          if (parentPool.length > 0) {
            val = parentPool[Math.floor(rand() * parentPool.length)];
          } else {
            val = synthesizeColumnValue(col, r, rand, nullRatePercent);
          }
        } else {
          val = synthesizeColumnValue(col, r, rand, nullRatePercent);
        }
        row[col.name] = val;
        if (val !== null && (typeof val === 'string' || typeof val === 'number')) {
          const poolKey = `${tbl.id}:${col.name}`;
          const arr = pkValuePool.get(poolKey) ?? [];
          arr.push(val);
          pkValuePool.set(poolKey, arr);
        }
      }
      rows.push(row);
    }
    generatedData[tbl.name] = rows;
    tableOrder.push({
      name: tbl.name,
      rowCount: rows.length,
      columnCount: tbl.columns.length,
      fkLinks: fkLinksByTable.get(tbl.id) ?? [],
    });
  }

  const totalRows = tableOrder.reduce((s, t) => s + t.rowCount, 0);
  const totalFkLinks = model.relations.length;
  const jsonPreview = JSON.stringify(generatedData, null, 2);

  let outputCode = jsonPreview;
  if (outputFormat === 'sql-insert') {
    const stmts: string[] = [
      `-- Relational Seed Factory (${dialect.toUpperCase()}, seed=${seed}, ${rowsPerTable} rows/table)`,
    ];
    for (const tbl of orderedTables) {
      const rows = generatedData[tbl.name] ?? [];
      if (rows.length === 0 || tbl.columns.length === 0) continue;
      const qTbl = quoteSqlIdent(tbl.name, dialect);
      const qCols = tbl.columns.map(c => quoteSqlIdent(c.name, dialect)).join(', ');
      stmts.push(`\n-- Table: ${tbl.name}`);
      const tuples = rows.map(row => {
        const vals = tbl.columns.map(c => sqlLiteral(row[c.name] ?? null, dialect));
        return `  (${vals.join(', ')})`;
      });
      stmts.push(`INSERT INTO ${qTbl} (${qCols}) VALUES\n${tuples.join(',\n')};`);
    }
    outputCode = stmts.join('\n');
  } else if (outputFormat === 'ef-core') {
    const blocks: string[] = [
      `// EF Core HasData Seeder (seed=${seed})`,
      `protected override void OnModelCreating(ModelBuilder modelBuilder)`,
      `{`,
    ];
    for (const tbl of orderedTables) {
      const entity = toPascalName(tbl.name);
      const rows = generatedData[tbl.name] ?? [];
      blocks.push(`    modelBuilder.Entity<${entity}>().HasData(`);
      rows.forEach((row, idx) => {
        const props = Object.entries(row)
          .map(([k, v]) => {
            const lit =
              v === null
                ? 'null'
                : typeof v === 'string'
                  ? `"${v.replace(/"/g, '\\"')}"`
                  : String(v);
            return `${toPascalName(k)} = ${lit}`;
          })
          .join(', ');
        blocks.push(`        new ${entity} { ${props} }${idx < rows.length - 1 ? ',' : ''}`);
      });
      blocks.push(`    );`);
    }
    blocks.push(`}`);
    outputCode = blocks.join('\n');
  } else if (outputFormat === 'typescript') {
    outputCode = `// Synthetic FK-Consistent Fixtures (seed=${seed})\nexport const seedFixtures = ${jsonPreview} as const;\n`;
  }

  return {
    tableOrder,
    totalRows,
    totalFkLinks,
    outputCode,
    jsonPreview,
  };
}

export const DATA_SHIELD_PRESETS: DataShieldPreset[] = [
  {
    id: 'prod-checkout-scrub',
    label: 'Prod Checkout JSON (PII Scrub)',
    mode: 'scrub',
    dialect: 'postgres',
    description: 'Nested API order dump containing emails, phones, cards, SSNs, IPs, and inline JWT logs.',
    input: `{
  "eventId": "evt_99182",
  "customer": {
    "id": "usr_814",
    "fullName": "Elena Rostova",
    "email": "elena.rostova@acmecorp.com",
    "phone": "+1-415-890-4412",
    "ssn": "123-45-6789",
    "ipAddress": "203.0.113.42"
  },
  "payment": {
    "cardNumber": "4532-0199-8841-9910",
    "billingEmail": "elena.rostova@acmecorp.com"
  },
  "traceLog": "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c3JfODE0In0.sig998877; api_key=sk_live_998877665544"
}`,
  },
  {
    id: 'sql-customer-dump-scrub',
    label: 'SQL INSERT Dump (GDPR Mask)',
    mode: 'scrub',
    dialect: 'postgres',
    description: 'Production SQL INSERT dump with cross-table consistent email & phone pseudonymization.',
    input: `INSERT INTO users (id, full_name, email, phone, client_ip) VALUES
  (101, 'Marcus Vance', 'm.vance@enterprise.io', '(212) 555-0194', '198.51.100.14'),
  (102, 'Priya Nair', 'priya.nair@cloudmail.org', '(408) 555-0172', '192.0.2.88');

INSERT INTO audit_events (id, actor_email, ip_address) VALUES
  (9001, 'm.vance@enterprise.io', '198.51.100.14');`,
  },
  {
    id: 'ecommerce-ddl-seed',
    label: 'Multi-Table DDL (FK Seed Factory)',
    mode: 'seed',
    dialect: 'postgres',
    description: 'Topological FK seed synthesis generating customers -> orders -> order_items with valid foreign keys.',
    input: `CREATE TABLE customers (
  id INT PRIMARY KEY,
  email VARCHAR(120) NOT NULL,
  first_name VARCHAR(60) NOT NULL,
  last_name VARCHAR(60) NOT NULL,
  is_active BOOLEAN NOT NULL
);

CREATE TABLE orders (
  id INT PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(id),
  status VARCHAR(24) NOT NULL,
  total_cents INT NOT NULL,
  created_at TIMESTAMP NOT NULL
);

CREATE TABLE order_items (
  id INT PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id),
  sku VARCHAR(40) NOT NULL,
  qty INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL
);`,
  },
];
