import { jsonToYaml, yamlToJson } from '../../yaml-converter/yaml.util';

export type SpringConfigInputMode = 'yaml' | 'properties';
export type SpringConfigOutputMode = 'properties' | 'yaml' | 'env' | 'record';

function parseScalar(raw: string): unknown {
  const t = raw.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (t === 'null' || t === '~') return null;
  if (/^-?\d+(?:\.\d+)?$/.test(t)) return Number(t);
  return t;
}

function assignNestedPath(root: Record<string, unknown>, keyPath: string, value: unknown): void {
  const segments = keyPath
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .filter(Boolean);
  if (!segments.length) return;
  if (segments.some(s => s === '__proto__' || s === 'constructor' || s === 'prototype')) return;

  let cur: unknown = root;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;
    const nextIsIdx = !isLast && /^\d+$/.test(segments[i + 1]);

    if (Array.isArray(cur)) {
      const idx = Number(seg);
      if (isLast) {
        cur[idx] = value;
      } else {
        if (!cur[idx] || typeof cur[idx] !== 'object') {
          cur[idx] = nextIsIdx ? [] : {};
        }
        cur = cur[idx];
      }
    } else if (cur && typeof cur === 'object') {
      const obj = cur as Record<string, unknown>;
      if (isLast) {
        obj[seg] = value;
      } else {
        if (!obj[seg] || typeof obj[seg] !== 'object') {
          obj[seg] = nextIsIdx ? [] : {};
        }
        cur = obj[seg];
      }
    }
  }
}

export function parseSpringProperties(raw: string): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  const physical = raw.replace(/\r\n?/g, '\n').split('\n');
  const lines: string[] = [];
  let pending = '';

  for (const line of physical) {
    if (line.trimEnd().endsWith('\\')) {
      pending += line.trimEnd().slice(0, -1);
    } else {
      lines.push(pending + line);
      pending = '';
    }
  }
  if (pending) lines.push(pending);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('!')) continue;
    const m = /^([^=:\s][^=:]*?)\s*[=:]\s*(.*)$/.exec(trimmed);
    if (!m) continue;
    assignNestedPath(root, m[1].trim(), parseScalar(m[2]));
  }
  return root;
}

export function flattenConfigEntries(obj: unknown, prefix = ''): Array<{ key: string; value: unknown }> {
  const out: Array<{ key: string; value: unknown }> = [];
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      const nextKey = `${prefix}[${idx}]`;
      if (item !== null && typeof item === 'object') {
        out.push(...flattenConfigEntries(item, nextKey));
      } else {
        out.push({ key: nextKey, value: item });
      }
    });
    return out;
  }
  if (obj !== null && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      if (v !== null && typeof v === 'object') {
        out.push(...flattenConfigEntries(v, nextKey));
      } else {
        out.push({ key: nextKey, value: v });
      }
    }
    return out;
  }
  if (prefix) out.push({ key: prefix, value: obj });
  return out;
}

function toCamel(name: string): string {
  const clean = name.replace(/[-_.\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''));
  const first = clean.charAt(0).toLowerCase() + clean.slice(1);
  return /^\d/.test(first) ? `_${first}` : (first || 'value');
}

function toPascal(name: string): string {
  const c = toCamel(name);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

function javaTypeForConfig(val: unknown): string {
  if (typeof val === 'boolean') return 'boolean';
  if (typeof val === 'number') return Number.isInteger(val) ? 'int' : 'double';
  if (Array.isArray(val)) {
    if (!val.length) return 'List<String>';
    const first = val[0];
    if (typeof first === 'number') return 'List<Integer>';
    if (typeof first === 'boolean') return 'List<Boolean>';
    return 'List<String>';
  }
  return 'String';
}

function buildConfigRecord(
  obj: Record<string, unknown>,
  name: string,
  nestedRecords: string[],
  imports: Set<string>
): string {
  const components: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const fieldName = toCamel(k);
    if (v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0) {
      const nestedName = toPascal(k);
      nestedRecords.push(buildConfigRecord(v as Record<string, unknown>, nestedName, nestedRecords, imports));
      components.push(`        ${nestedName} ${fieldName}`);
    } else if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'object' && v[0] !== null) {
      imports.add('import java.util.List;');
      const itemName = toPascal(k.replace(/s$/, '') || 'Item');
      nestedRecords.push(buildConfigRecord(v[0] as Record<string, unknown>, itemName, nestedRecords, imports));
      components.push(`        List<${itemName}> ${fieldName}`);
    } else {
      const jType = javaTypeForConfig(v);
      if (jType.startsWith('List<')) imports.add('import java.util.List;');
      components.push(`        ${jType} ${fieldName}`);
    }
  }
  return `public record ${name}(\n${components.join(',\n')}\n) {}`;
}

export function convertSpringConfig(
  raw: string,
  inputMode: SpringConfigInputMode,
  outputMode: SpringConfigOutputMode,
  prefix = 'app',
  packageName = 'com.example.config'
): string {
  if (!raw.trim()) return '';
  let rootObj: Record<string, unknown>;
  if (inputMode === 'yaml') {
    const parsed = JSON.parse(yamlToJson(raw));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('YAML root must be a key-value mapping.');
    }
    rootObj = parsed as Record<string, unknown>;
  } else {
    rootObj = parseSpringProperties(raw);
  }

  if (outputMode === 'yaml') {
    return jsonToYaml(JSON.stringify(rootObj));
  }

  if (outputMode === 'properties') {
    return flattenConfigEntries(rootObj)
      .map(({ key, value }) => `${key}=${value === null ? '' : String(value)}`)
      .join('\n');
  }

  if (outputMode === 'env') {
    return flattenConfigEntries(rootObj)
      .map(({ key, value }) => {
        const envKey = key
          .replace(/\[(\d+)\]/g, '_$1')
          .replace(/[.\-]+/g, '_')
          .toUpperCase();
        const strVal = value === null ? '' : String(value);
        const formatted = /[\s#"'$]/.test(strVal) ? JSON.stringify(strVal) : strVal;
        return `${envKey}=${formatted}`;
      })
      .join('\n');
  }

  // Spring Boot @ConfigurationProperties Java 21 record
  let targetObj = rootObj;
  let effectivePrefix = prefix.trim();
  if (!effectivePrefix) {
    const topKeys = Object.keys(rootObj);
    if (topKeys.length === 1 && typeof rootObj[topKeys[0]] === 'object' && rootObj[topKeys[0]] !== null) {
      effectivePrefix = topKeys[0];
      targetObj = rootObj[effectivePrefix] as Record<string, unknown>;
    } else {
      effectivePrefix = 'app';
    }
  } else if (Object.hasOwn(rootObj, effectivePrefix) && typeof rootObj[effectivePrefix] === 'object' && !Array.isArray(rootObj[effectivePrefix])) {
    targetObj = rootObj[effectivePrefix] as Record<string, unknown>;
  }

  const imports = new Set<string>([
    'import org.springframework.boot.context.properties.ConfigurationProperties;',
  ]);
  const nested: string[] = [];
  const className = `${toPascal(effectivePrefix)}Properties`;
  const mainBody = buildConfigRecord(targetObj, className, nested, imports).replace(
    /^public record /,
    `@ConfigurationProperties(prefix = "${effectivePrefix}")\npublic record `
  );

  const importBlock = Array.from(imports).sort().join('\n');
  const nestedBlock = nested.length ? '\n\n' + nested.join('\n\n') : '';
  return `package ${packageName || 'com.example.config'};\n\n${importBlock}\n\n${mainBody}${nestedBlock}`;
}
