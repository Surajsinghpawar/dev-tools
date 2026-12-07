export interface CSharpGenOptions {
  useRecord?: boolean;
  jsonAttr?: 'none' | 'stj' | 'newtonsoft';
}

function toPascalIdent(str: string, fallback = 'Item'): string {
  const cleaned = str
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_$\s\-]/g, ' ')
    .split(/[\s_\-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  if (!cleaned) return fallback;
  return /^[A-Za-z_$]/.test(cleaned) ? cleaned : `_${cleaned}`;
}

function toCSharpIdent(str: string, fallback = 'Property'): string {
  const cleaned = str
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_\s\-]/g, ' ')
    .split(/[\s_\-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  if (!cleaned) return fallback;
  return /^[A-Za-z_]/.test(cleaned) ? cleaned : `_${cleaned}`;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Generates deduplicated TypeScript interfaces with union & optional field inference. */
export function generateTypeScript(json: unknown, rootName = 'Root', useTypeAlias = false): string {
  const interfaces: string[] = [];
  const usedNames = new Set<string>();

  const claimName = (desired: string): string => {
    const candidate = toPascalIdent(desired, 'Model');
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
    let idx = 2;
    while (usedNames.has(`${candidate}${idx}`)) idx++;
    const unique = `${candidate}${idx}`;
    usedNames.add(unique);
    return unique;
  };

  const buildMergedInterface = (objects: Record<string, unknown>[], desiredName: string): string => {
    const name = claimName(desiredName);
    const keyCounts = new Map<string, number>();
    const keyValues = new Map<string, unknown[]>();
    for (const obj of objects) {
      for (const [k, v] of Object.entries(obj)) {
        keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
        const list = keyValues.get(k);
        if (list) list.push(v);
        else keyValues.set(k, [v]);
      }
    }

    const lines: string[] = [useTypeAlias ? `export type ${name} = {` : `export interface ${name} {`];
    for (const [key, values] of keyValues.entries()) {
      const optional = (keyCounts.get(key) ?? 0) < objects.length ? '?' : '';
      const propKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
      const tsType = inferUnionType(values, toPascalIdent(key));
      lines.push(`  ${propKey}${optional}: ${tsType};`);
    }
    lines.push(useTypeAlias ? '};' : '}');
    interfaces.push(lines.join('\n'));
    return name;
  };

  const inferUnionType = (values: unknown[], keyName: string): string => {
    const objectItems: Record<string, unknown>[] = [];
    const primitives = new Set<string>();
    const nestedArrayItems: unknown[] = [];
    let hasArray = false;

    for (const v of values) {
      if (v === null) primitives.add('null');
      else if (Array.isArray(v)) {
        hasArray = true;
        nestedArrayItems.push(...v);
      } else if (isPlainObject(v)) {
        objectItems.push(v);
      } else {
        primitives.add(typeof v);
      }
    }

    const parts: string[] = [...primitives];
    if (objectItems.length > 0) {
      parts.push(buildMergedInterface(objectItems, keyName));
    }
    if (hasArray) {
      if (nestedArrayItems.length === 0) {
        parts.push('unknown[]');
      } else {
        const inner = inferUnionType(nestedArrayItems, `${keyName}Item`);
        parts.push(inner.includes(' | ') ? `(${inner})[]` : `${inner}[]`);
      }
    }
    return parts.length ? parts.join(' | ') : 'unknown';
  };

  const safeRoot = toPascalIdent(rootName || 'Root', 'Root');
  if (isPlainObject(json)) {
    buildMergedInterface([json], safeRoot);
    return interfaces.join('\n\n');
  }

  const rootType = inferUnionType([json], `${safeRoot}Item`);
  interfaces.push(`export type ${safeRoot} = ${rootType};`);
  return interfaces.join('\n\n');
}

/** Generates deduplicated C# POCO/record classes inspecting all array items. */
export function generateCSharp(json: unknown, rootName = 'Root', namespace = '', options: CSharpGenOptions = {}): string {
  const useRecord = Boolean(options.useRecord);
  const jsonAttr = options.jsonAttr ?? 'none';
  const classes: string[] = [];
  const usedNames = new Set<string>();

  const claimName = (desired: string): string => {
    const base = toCSharpIdent(desired, 'Model');
    if (!usedNames.has(base)) {
      usedNames.add(base);
      return base;
    }
    let idx = 2;
    while (usedNames.has(`${base}${idx}`)) idx++;
    const unique = `${base}${idx}`;
    usedNames.add(unique);
    return unique;
  };

  const buildMergedClass = (objects: Record<string, unknown>[], desiredName: string): string => {
    const name = claimName(desiredName);
    const keyCounts = new Map<string, number>();
    const keyValues = new Map<string, unknown[]>();
    for (const obj of objects) {
      for (const [k, v] of Object.entries(obj)) {
        keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
        const list = keyValues.get(k);
        if (list) list.push(v);
        else keyValues.set(k, [v]);
      }
    }

    const decl = useRecord ? `public record ${name}` : `public class ${name}`;
    const lines: string[] = [decl, '{'];
    const usedProps = new Set<string>();
    for (const [key, values] of keyValues.entries()) {
      let propName = toCSharpIdent(key, 'Property');
      if (propName === name || usedProps.has(propName)) {
        let suffix = 2;
        while (propName === name || usedProps.has(`${propName}${suffix}`)) suffix++;
        propName = `${propName}${suffix}`;
      }
      usedProps.add(propName);

      const csType = inferCSharpType(values, propName);
      const missingInSome = (keyCounts.get(key) ?? 0) < objects.length;
      const finalType = missingInSome && !csType.endsWith('?') ? `${csType}?` : csType;
      if (jsonAttr === 'stj') {
        lines.push(`    [JsonPropertyName(${JSON.stringify(key)})]`);
      } else if (jsonAttr === 'newtonsoft') {
        lines.push(`    [JsonProperty(${JSON.stringify(key)})]`);
      }
      lines.push(`    public ${finalType} ${propName} { get; set; }`);
    }
    lines.push('}');
    classes.push(lines.join('\n'));
    return name;
  };

  const inferCSharpType = (values: unknown[], keyName: string): string => {
    const objectItems: Record<string, unknown>[] = [];
    const nestedArrayItems: unknown[] = [];
    let hasNull = false;
    let hasArray = false;
    const primitives = new Set<string>();

    for (const v of values) {
      if (v === null) hasNull = true;
      else if (Array.isArray(v)) {
        hasArray = true;
        nestedArrayItems.push(...v);
      } else if (isPlainObject(v)) {
        objectItems.push(v);
      } else if (typeof v === 'string') primitives.add('string');
      else if (typeof v === 'boolean') primitives.add('bool');
      else if (typeof v === 'number') primitives.add(Number.isInteger(v) ? 'int' : 'double');
      else primitives.add('object');
    }

    if (primitives.has('int') && primitives.has('double')) {
      primitives.delete('int');
    }

    const candidates: string[] = [...primitives];
    if (objectItems.length > 0) candidates.push(buildMergedClass(objectItems, keyName));
    if (hasArray) {
      const inner = nestedArrayItems.length > 0
        ? inferCSharpType(nestedArrayItems, `${keyName}Item`)
        : 'object';
      candidates.push(`List<${inner}>`);
    }

    if (candidates.length === 0) return 'object?';
    const baseType = candidates.length === 1 ? candidates[0] : 'object';
    return hasNull && !baseType.endsWith('?') ? `${baseType}?` : baseType;
  };

  const safeRoot = toCSharpIdent(rootName || 'Root', 'Root');
  if (isPlainObject(json)) {
    buildMergedClass([json], safeRoot);
  } else {
    const rootType = inferCSharpType([json], safeRoot);
    if (!classes.length) {
      classes.push(`// Top-level JSON type: ${rootType}`);
    }
  }

  const body = classes.join('\n\n');
  const usings: string[] = [];
  if (jsonAttr === 'stj') usings.push('using System.Text.Json.Serialization;');
  else if (jsonAttr === 'newtonsoft') usings.push('using Newtonsoft.Json;');
  const header = [usings.join('\n'), namespace ? `namespace ${namespace};` : ''].filter(Boolean).join('\n\n');
  return header ? `${header}\n\n${body}` : body;
}
