import {
  convertJsonKeys,
  KeyConversionResult,
  KeyConverterOptions,
} from './json-converter.util';

export const WORKER_THRESHOLD_CHARS = 40_000;

export interface AsyncConversionResult extends KeyConversionResult {
  usedWorker: boolean;
}

const WORKER_SCRIPT = `
const KNOWN_ACRONYMS = new Set([
  'ID','IDS','URL','URLS','URI','URIS','API','APIS',
  'SQL','TSQL','HTML','CSS','SCSS','JSON','XML','YAML','CSV',
  'JWT','UUID','GUID','HTTP','HTTPS','IP','CIDR','SSL','TLS',
  'PEM','JWK','UI','UX','DTO','DB','CPU','RAM','UTC','ISO',
  'OK','OS','IO','PK','FK','SP','VAT','SSN','PIN','PDF','SVG','PNG'
]);

function splitKeyWords(key) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[\\s_\\-./]+/)
    .filter(Boolean);
}

function cap(word) {
  return word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : '';
}

function isAcronymToken(word, hasMixedCase) {
  const upper = word.toUpperCase();
  if (KNOWN_ACRONYMS.has(upper)) return true;
  if (!hasMixedCase) return false;
  return word.length >= 2 && word === upper && /[A-Z]{2,}/.test(word);
}

function transformKey(key, mode, acronymMode) {
  const words = splitKeyWords(key);
  if (words.length === 0) return key;
  const hasMixedCase = /[a-z]/.test(key) && /[A-Z]/.test(key);
  const preserve = (w) => acronymMode === 'preserve' && isAcronymToken(w, hasMixedCase);

  switch (mode) {
    case 'pascal':
      return words.map(w => preserve(w) ? w.toUpperCase() : cap(w)).join('');
    case 'camel':
      return words.map((w, i) => i === 0 ? w.toLowerCase() : (preserve(w) ? w.toUpperCase() : cap(w))).join('');
    case 'snake':
      return words.map(w => w.toLowerCase()).join('_');
    case 'upper_snake':
      return words.map(w => w.toUpperCase()).join('_');
    case 'kebab':
      return words.map(w => w.toLowerCase()).join('-');
    case 'train':
      return words.map(w => preserve(w) ? w.toUpperCase() : cap(w)).join('-');
    case 'dot':
      return words.map(w => w.toLowerCase()).join('.');
    case 'title':
      return words.map(w => preserve(w) ? w.toUpperCase() : cap(w)).join(' ');
    default:
      return key;
  }
}

self.onmessage = function(e) {
  const { rawJson, options } = e.data;
  try {
    const input = JSON.parse(rawJson);
    const ignoreSet = new Set(options.ignoreKeys || []);
    const collisions = [];
    const renamedMaps = new WeakMap();
    let totalKeys = 0;
    let ignoredCount = 0;

    const walk = (node, path, depth) => {
      if (Array.isArray(node)) {
        return node.map((item, idx) => walk(item, path + '[' + idx + ']', depth));
      }
      if (node && typeof node === 'object') {
        const shouldConvertHere = options.deep || depth === 0;
        const result = {};
        const keyRenameMap = new Map();
        const sourcesByTarget = new Map();
        for (const [origKey, val] of Object.entries(node)) {
          const isIgnored = shouldConvertHere && ignoreSet.has(origKey);
          const targetKey = (!shouldConvertHere || isIgnored)
            ? origKey
            : transformKey(origKey, options.caseMode, options.acronymMode);
          if (shouldConvertHere) {
            totalKeys++;
            if (isIgnored) ignoredCount++;
            const list = sourcesByTarget.get(targetKey) || [];
            list.push(origKey);
            sourcesByTarget.set(targetKey, list);
          }
          const childPath = path === '$' ? '$.' + origKey : path + '.' + origKey;
          const childVal = walk(val, childPath, depth + 1);
          Object.defineProperty(result, targetKey, {
            value: childVal,
            enumerable: true,
            configurable: true,
            writable: true,
          });
          keyRenameMap.set(targetKey, targetKey !== origKey);
        }
        if (shouldConvertHere) {
          for (const [targetKey, sourceKeys] of sourcesByTarget.entries()) {
            if (sourceKeys.length > 1) collisions.push({ path, targetKey, sourceKeys });
          }
        }
        renamedMaps.set(result, keyRenameMap);
        return result;
      }
      return node;
    };

    const converted = walk(input, '$', 0);
    const renamedKeyFlags = [];
    let renamedCount = 0;

    const collectFlags = (node) => {
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) collectFlags(node[i]);
        return;
      }
      if (node && typeof node === 'object') {
        const map = renamedMaps.get(node);
        for (const [key, val] of Object.entries(node)) {
          const renamed = map ? Boolean(map.get(key)) : false;
          renamedKeyFlags.push(renamed);
          if (renamed) renamedCount++;
          collectFlags(val);
        }
      }
    };
    collectFlags(converted);

    self.postMessage({
      ok: true,
      result: {
        converted,
        outputJson: JSON.stringify(converted, null, 2),
        totalKeys,
        renamedCount,
        ignoredCount,
        collisions,
        renamedKeyFlags,
      }
    });
  } catch (err) {
    self.postMessage({ ok: false, error: err && err.message ? err.message : 'Worker error' });
  }
};
`;

export function runConversionAsync(
  rawJson: string,
  parsedValue: unknown,
  options: KeyConverterOptions
): Promise<AsyncConversionResult> {
  if (
    rawJson.length < WORKER_THRESHOLD_CHARS ||
    typeof Worker === 'undefined' ||
    typeof Blob === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return Promise.resolve({
      ...convertJsonKeys(parsedValue, options),
      usedWorker: false,
    });
  }

  return new Promise((resolve) => {
    let url = '';
    let worker: Worker | null = null;
    try {
      const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
      url = URL.createObjectURL(blob);
      worker = new Worker(url);

      worker.onmessage = (event: MessageEvent<{ ok: boolean; result?: KeyConversionResult }>) => {
        worker?.terminate();
        URL.revokeObjectURL(url);
        if (event.data?.ok && event.data.result) {
          resolve({ ...event.data.result, usedWorker: true });
        } else {
          resolve({ ...convertJsonKeys(parsedValue, options), usedWorker: false });
        }
      };

      worker.onerror = () => {
        worker?.terminate();
        URL.revokeObjectURL(url);
        resolve({ ...convertJsonKeys(parsedValue, options), usedWorker: false });
      };

      worker.postMessage({ rawJson, options });
    } catch {
      worker?.terminate();
      if (url) URL.revokeObjectURL(url);
      resolve({ ...convertJsonKeys(parsedValue, options), usedWorker: false });
    }
  });
}
