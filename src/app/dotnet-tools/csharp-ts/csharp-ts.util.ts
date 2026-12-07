export interface CSharpToTsOptions {
  camelCaseProps: boolean;
  nullableStyle: 'optional' | 'union-null' | 'both';
  tsKind?: 'interface' | 'type';
  dateAsDate?: boolean;
}

export interface TsToCSharpOptions {
  useRecords: boolean;
  namespace: string;
  numberType?: 'decimal' | 'int' | 'double';
  includeJsonPropertyName?: boolean;
}

function toCamel(name: string): string {
  if (!name) return name;
  return name.charAt(0).toLowerCase() + name.slice(1);
}

function toPascal(name: string): string {
  if (!name) return name;
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_$\s\-]/g, ' ')
    .split(/[\s_\-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('') || 'Property';
}

function splitGenericArgs(inner: string): string[] {
  const args: string[] = [];
  let cur = '';
  let depth = 0;
  for (const ch of inner) {
    if (ch === '<') depth++;
    else if (ch === '>') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      args.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function mapCsTypeToTs(rawType: string, dateAsDate = false): { tsType: string; isNullable: boolean } {
  let t = rawType.trim();
  let isNullable = false;
  if (t.endsWith('?')) {
    isNullable = true;
    t = t.slice(0, -1).trim();
  }
  const nullableMatch = /^(?:System\.)?Nullable<(.+)>$/.exec(t);
  if (nullableMatch) {
    isNullable = true;
    t = nullableMatch[1].trim();
  }
  if (t.endsWith('[]')) {
    const inner = mapCsTypeToTs(t.slice(0, -2), dateAsDate);
    const base = inner.isNullable ? `(${inner.tsType} | null)` : inner.tsType;
    return { tsType: `${base}[]`, isNullable };
  }

  const genMatch = /^([A-Za-z0-9_.]+)<(.+)>$/.exec(t);
  if (genMatch) {
    const outer = genMatch[1].split('.').pop()!;
    const args = splitGenericArgs(genMatch[2]);
    if (['List', 'IList', 'IEnumerable', 'ICollection', 'IReadOnlyList', 'IReadOnlyCollection', 'HashSet', 'ISet', 'Collection', 'ObservableCollection'].includes(outer) && args.length === 1) {
      const inner = mapCsTypeToTs(args[0], dateAsDate);
      const base = inner.isNullable ? `(${inner.tsType} | null)` : inner.tsType;
      return { tsType: `${base}[]`, isNullable };
    }
    if (['Dictionary', 'IDictionary', 'IReadOnlyDictionary', 'ConcurrentDictionary'].includes(outer) && args.length === 2) {
      const k = mapCsTypeToTs(args[0], dateAsDate).tsType;
      const v = mapCsTypeToTs(args[1], dateAsDate);
      return { tsType: `Record<${k === 'number' || k === 'string' ? k : 'string'}, ${v.tsType}${v.isNullable ? ' | null' : ''}>`, isNullable };
    }
    if (outer === 'Task' || outer === 'ValueTask') {
      return mapCsTypeToTs(args[0], dateAsDate);
    }
  }

  const base = t.split('.').pop()!;
  switch (base) {
    case 'int':
    case 'Int32':
    case 'long':
    case 'Int64':
    case 'short':
    case 'Int16':
    case 'byte':
    case 'Byte':
    case 'sbyte':
    case 'SByte':
    case 'uint':
    case 'UInt32':
    case 'ulong':
    case 'UInt64':
    case 'ushort':
    case 'UInt16':
    case 'decimal':
    case 'Decimal':
    case 'double':
    case 'Double':
    case 'float':
    case 'Single':
      return { tsType: 'number', isNullable };
    case 'bool':
    case 'Boolean':
      return { tsType: 'boolean', isNullable };
    case 'string':
    case 'String':
    case 'char':
    case 'Char':
    case 'Guid':
    case 'DateTime':
    case 'DateTimeOffset':
    case 'DateOnly':
      return { tsType: dateAsDate ? 'Date' : 'string', isNullable };
    case 'TimeOnly':
    case 'TimeSpan':
    case 'Uri':
      return { tsType: 'string', isNullable };
    case 'object':
    case 'Object':
    case 'dynamic':
    case 'JsonElement':
    case 'JsonNode':
    case 'JsonObject':
      return { tsType: 'unknown', isNullable };
    default:
      return { tsType: base, isNullable };
  }
}

function splitTopLevelParams(params: string): string[] {
  const res: string[] = [];
  let cur = '';
  let angle = 0;
  let paren = 0;
  for (const ch of params) {
    if (ch === '<') angle++;
    else if (ch === '>') angle = Math.max(0, angle - 1);
    else if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === ',' && angle === 0 && paren === 0) {
      res.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) res.push(cur.trim());
  return res;
}

/** Converts C# classes, structs, and records into Angular-ready TypeScript interfaces. */
export function csharpToTypeScript(source: string, opts: CSharpToTsOptions): string {
  const cleaned = source
    .replace(/\/\/[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  const output: string[] = [];
  const typeRe = /(?:public|internal|private|protected|sealed|abstract|partial|\s)*\b(class|record(?:\s+struct|\s+class)?|struct|interface)\s+([A-Za-z_][A-Za-z0-9_<>,\s]*?)(?:\s*\(([^)]*)\))?(?:\s*:\s*([^{\r\n;]+))?\s*(\{|;)/g;

  let m: RegExpExecArray | null;
  while ((m = typeRe.exec(cleaned)) !== null) {
    const rawName = m[2].trim();
    const recordParams = m[3]?.trim() ?? '';
    const baseClause = m[4]?.trim() ?? '';
    const terminator = m[5];

    const lines: string[] = [];
    let extendsClause = '';
    if (baseClause) {
      const bases = splitGenericArgs(baseClause).filter(b => !b.startsWith('I') || b.length < 3);
      if (bases.length) extendsClause = ` extends ${bases.join(', ')}`;
    }

    const pushProp = (rawPropName: string, rawPropType: string, forceRequired: boolean) => {
      const { tsType, isNullable } = mapCsTypeToTs(rawPropType, Boolean(opts.dateAsDate));
      const name = opts.camelCaseProps ? toCamel(rawPropName) : rawPropName;
      const optional = isNullable && !forceRequired && (opts.nullableStyle === 'optional' || opts.nullableStyle === 'both') ? '?' : '';
      const nullSuffix = isNullable && (opts.nullableStyle === 'union-null' || opts.nullableStyle === 'both') ? ' | null' : '';
      lines.push(`  ${name}${optional}: ${tsType}${nullSuffix};`);
    };

    if (recordParams) {
      for (const param of splitTopLevelParams(recordParams)) {
        const cleanParam = param.replace(/\[[^\]]+\]\s*/g, '').replace(/\s*=\s*[^,]+$/, '').trim();
        const pm = /^(.+?)\s+([A-Za-z_][A-Za-z0-9_]*)$/.exec(cleanParam);
        if (pm) pushProp(pm[2], pm[1], false);
      }
    }

    if (terminator === '{') {
      const openIdx = m.index + m[0].length - 1;
      let depth = 0;
      let closeIdx = openIdx;
      for (let i = openIdx; i < cleaned.length; i++) {
        if (cleaned[i] === '{') depth++;
        else if (cleaned[i] === '}') {
          depth--;
          if (depth === 0) { closeIdx = i; break; }
        }
      }
      const body = cleaned.slice(openIdx + 1, closeIdx);
      const propRe = /((?:\[[^\]]+\]\s*)*)(?:(?:public|private|protected|internal|virtual|override|new|required|readonly)\s+)*([A-Za-z_][A-Za-z0-9_<>,\s\[\]?\.]+?)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{\s*(?:get|set|init)\b/g;
      let pm: RegExpExecArray | null;
      while ((pm = propRe.exec(body)) !== null) {
        const attrs = pm[1] || '';
        const propType = pm[2].trim();
        let propName = pm[3].trim();
        const jsonNameMatch = /\[JsonPropertyName\(\s*"([^"]+)"\s*\)\]/.exec(attrs);
        if (jsonNameMatch) propName = jsonNameMatch[1];
        const hasRequired = /\brequired\b|\[Required\b/.test(pm[0]);
        pushProp(propName, propType, hasRequired);
      }
      typeRe.lastIndex = closeIdx + 1;
    }

    if (opts.tsKind === 'type') {
      const intersect = extendsClause ? `${extendsClause.replace(/^ extends /, '')} & ` : '';
      output.push(`export type ${rawName} = ${intersect}{\n${lines.join('\n')}\n};`);
    } else {
      output.push(`export interface ${rawName}${extendsClause} {\n${lines.join('\n')}\n}`);
    }
  }

  if (!output.length) {
    throw new Error('Could not parse any C# class, record, or interface definitions.');
  }
  return output.join('\n\n');
}

function mapTsTypeToCs(rawType: string, optional: boolean, numberType: 'decimal' | 'int' | 'double' = 'decimal'): string {
  let clean = rawType.trim().replace(/;$/, '').trim();
  const unionParts = clean.split('|').map(p => p.trim()).filter(Boolean);
  const hasNull = unionParts.includes('null') || unionParts.includes('undefined');
  const nonNull = unionParts.filter(p => p !== 'null' && p !== 'undefined');
  const main = nonNull[0] ?? 'unknown';
  const nullable = optional || hasNull;

  let cs = 'object';
  if (main.endsWith('[]')) {
    cs = `List<${mapTsTypeToCs(main.slice(0, -2), false, numberType)}>`;
  } else {
    const arrMatch = /^Array<(.+)>$/.exec(main);
    const recMatch = /^Record<\s*[^,]+\s*,\s*(.+)\s*>$/.exec(main);
    if (arrMatch) cs = `List<${mapTsTypeToCs(arrMatch[1], false, numberType)}>`;
    else if (recMatch) cs = `Dictionary<string, ${mapTsTypeToCs(recMatch[1], false, numberType)}>`;
    else if (main === 'string') cs = 'string';
    else if (main === 'number') cs = numberType;
    else if (main === 'boolean') cs = 'bool';
    else if (main === 'Date') cs = 'DateTime';
    else if (main === 'any' || main === 'unknown' || main === 'object') cs = 'object';
    else if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(main)) cs = main;
  }

  return nullable && !cs.endsWith('?') ? `${cs}?` : cs;
}

/** Converts TypeScript interfaces/types back into C# classes or positional records. */
export function typeScriptToCSharp(source: string, opts: TsToCSharpOptions): string {
  const cleaned = source
    .replace(/\/\/[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  const blocks: string[] = [];
  const ifaceRe = /(?:export\s+)?(?:interface\s+([A-Za-z_][A-Za-z0-9_<>]*)(?:\s+extends\s+([^{\r\n]+))?|type\s+([A-Za-z_][A-Za-z0-9_<>]*)\s*=\s*(?:[^={\r\n]*&\s*)?)\s*\{/g;
  let m: RegExpExecArray | null;
  let anyJsonAttr = false;
  const numType = opts.numberType ?? 'decimal';
  const emitJsonAttr = Boolean(opts.includeJsonPropertyName);

  while ((m = ifaceRe.exec(cleaned)) !== null) {
    const name = m[1] || m[3];
    const openIdx = m.index + m[0].length - 1;
    let depth = 0;
    let closeIdx = openIdx;
    for (let i = openIdx; i < cleaned.length; i++) {
      if (cleaned[i] === '{') depth++;
      else if (cleaned[i] === '}') {
        depth--;
        if (depth === 0) { closeIdx = i; break; }
      }
    }
    const body = cleaned.slice(openIdx + 1, closeIdx);
    const props: Array<{ rawKey: string; csName: string; csType: string }> = [];

    for (const rawLine of body.split(/[\r\n;]+/)) {
      const line = rawLine.replace(/^\s*readonly\s+/, '').trim();
      if (!line) continue;
      const pm = /^([A-Za-z_$][A-Za-z0-9_$]*|"[^"]+")(\?)?\s*:\s*(.+)$/.exec(line);
      if (!pm) continue;
      const rawKey = pm[1].replace(/^"|"$/g, '');
      const optional = Boolean(pm[2]);
      const tsType = pm[3].trim();
      props.push({ rawKey, csName: toPascal(rawKey), csType: mapTsTypeToCs(tsType, optional, numType) });
    }

    if (opts.useRecords) {
      const ctorParams = props.map(p => {
        if (emitJsonAttr) {
          anyJsonAttr = true;
          return `    [property: JsonPropertyName(${JSON.stringify(p.rawKey)})] ${p.csType} ${p.csName}`;
        }
        return `    ${p.csType} ${p.csName}`;
      }).join(',\n');
      blocks.push(`public record ${name}(\n${ctorParams}\n);`);
    } else {
      const lines = props.map(p => {
        if (emitJsonAttr) {
          anyJsonAttr = true;
          return `    [JsonPropertyName(${JSON.stringify(p.rawKey)})]\n    public ${p.csType} ${p.csName} { get; set; }`;
        }
        return `    public ${p.csType} ${p.csName} { get; set; }`;
      });
      blocks.push(`public class ${name}\n{\n${lines.join('\n')}\n}`);
    }
    ifaceRe.lastIndex = closeIdx + 1;
  }

  if (!blocks.length) {
    throw new Error('Could not parse any TypeScript interface or object type definitions.');
  }
  const usingLine = anyJsonAttr ? 'using System.Text.Json.Serialization;\n\n' : '';
  const ns = opts.namespace.trim();
  const joined = blocks.join('\n\n');
  return `${usingLine}${ns ? `namespace ${ns};\n\n${joined}` : joined}`;
}
