export type EnvOutputFormat = 'dotenv' | 'azure-json' | 'keyvault';

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function flattenForDotnet(obj: unknown, prefix: string, sep: string, entries: Array<[string, string]>): void {
  if (obj === null || obj === undefined) {
    if (prefix) entries.push([prefix, '']);
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      flattenForDotnet(item, prefix ? `${prefix}${sep}${idx}` : String(idx), sep, entries);
    });
    return;
  }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const next = prefix ? `${prefix}${sep}${k}` : k;
      flattenForDotnet(v, next, sep, entries);
    }
    return;
  }
  entries.push([prefix, String(obj)]);
}

/** Converts appsettings.json to .NET __ env vars, Azure App Service JSON, or Key Vault -- keys. */
export function appsettingsToEnv(rawJson: string, format: EnvOutputFormat, quoteValues = false): string {
  const parsed = JSON.parse(rawJson);
  if (parsed === null || typeof parsed !== 'object') {
    throw new Error('Root of appsettings.json must be a JSON object');
  }
  const sep = format === 'keyvault' ? '--' : '__';
  const entries: Array<[string, string]> = [];
  flattenForDotnet(parsed, '', sep, entries);

  if (format === 'azure-json') {
    const arr = entries.map(([name, value]) => ({
      name,
      value,
      slotSetting: false,
    }));
    return JSON.stringify(arr, null, 2);
  }

  return entries
    .map(([k, v]) => {
      const formattedVal = quoteValues || /[\s#="'\r\n]/.test(v) ? JSON.stringify(v) : v;
      return `${k}=${formattedVal}`;
    })
    .join('\n');
}

function coerceEnvValue(raw: string): unknown {
  let val = raw.trim();
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    try {
      if (val.startsWith('"')) val = JSON.parse(val);
      else val = val.slice(1, -1);
    } catch {
      val = val.slice(1, -1);
    }
    return val;
  }
  if (val === 'true' || val === 'false') return val === 'true';
  if (val === 'null') return null;
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(val)) {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return val;
}

/** Rebuilds nested appsettings.json from __ / : / -- env var lines or Azure App Settings JSON array. */
export function envToAppsettings(rawEnv: string): string {
  const trimmed = rawEnv.trim();
  if (!trimmed) return '{}';

  const pairs: Array<[string, unknown]> = [];

  if (trimmed.startsWith('[')) {
    const arr = JSON.parse(trimmed);
    if (!Array.isArray(arr)) throw new Error('Expected JSON array of { name, value }');
    for (const item of arr) {
      if (item && typeof item === 'object' && typeof (item as any).name === 'string') {
        pairs.push([(item as any).name, (item as any).value ?? '']);
      }
    }
  } else {
    for (const rawLine of trimmed.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const clean = line.startsWith('export ') ? line.slice(7).trim() : line;
      const eq = clean.indexOf('=');
      if (eq === -1) continue;
      const key = clean.slice(0, eq).trim();
      const val = clean.slice(eq + 1);
      pairs.push([key, coerceEnvValue(val)]);
    }
  }

  const root: Record<string, unknown> = {};
  for (const [fullKey, val] of pairs) {
    const parts = fullKey.split(/__|::|:|--/).filter(Boolean);
    if (!parts.length || parts.some(p => UNSAFE_KEYS.has(p))) continue;

    let current: any = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      const nextIsIdx = /^\d+$/.test(parts[i + 1]);
      if (!Object.hasOwn(current, part) || current[part] === null || typeof current[part] !== 'object') {
        current[part] = nextIsIdx ? [] : {};
      }
      current = current[part];
    }
    const leaf = parts[parts.length - 1];
    current[leaf] = val;
  }

  return JSON.stringify(root, null, 2);
}
