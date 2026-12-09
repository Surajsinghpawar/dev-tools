const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Flattens a nested JSON structure into single-level dot/custom-separator key pairs. */
export function flattenJson(obj: unknown, sep: string, prefix = '', flattenArrays = false): unknown {
  if (obj === null || typeof obj !== 'object') {
    return prefix ? { [prefix]: obj } : obj;
  }
  if (Array.isArray(obj)) {
    if (!flattenArrays) {
      return prefix ? { [prefix]: obj } : obj;
    }
    if (obj.length === 0) return prefix ? { [prefix]: [] } : [];
    const arrResult: Record<string, unknown> = {};
    obj.forEach((item, idx) => {
      const nextPrefix = prefix ? `${prefix}${sep}${idx}` : String(idx);
      if (item !== null && typeof item === 'object' && (!Array.isArray(item) || flattenArrays)) {
        Object.assign(arrResult, flattenJson(item, sep, nextPrefix, flattenArrays));
      } else {
        Object.defineProperty(arrResult, nextPrefix, {
          value: item,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
    });
    return arrResult;
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}${sep}${key}` : key;
    if (value && typeof value === 'object' && (!Array.isArray(value) || flattenArrays)) {
      Object.assign(result, flattenJson(value, sep, newKey, flattenArrays));
    } else {
      Object.defineProperty(result, newKey, {
        value,
        enumerable: true,
        configurable: true,
        writable: true,
      });
    }
  }
  return result;
}

/** Rebuilds a nested JSON object from flat separated key pairs while guarding prototype keys. */
export function unflattenJson(obj: unknown, sep: string): unknown {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    return obj;
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const parts = sep ? key.split(sep) : [key];
    if (parts.some(p => UNSAFE_KEYS.has(p))) continue;
    let current = result;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (
        !Object.hasOwn(current, part) ||
        current[part] === null ||
        typeof current[part] !== 'object' ||
        Array.isArray(current[part])
      ) {
        current[part] = {};
      }
      current = current[part] as Record<string, unknown>;
    }
    current[parts[parts.length - 1]] = value;
  }
  return result;
}
