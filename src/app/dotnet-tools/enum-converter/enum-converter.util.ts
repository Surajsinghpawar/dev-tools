export type EnumTargetMode = 'ts-enum-options' | 'ts-union-options' | 'ts-as-const' | 'java-enum' | 'ts-to-cs';

export interface EnumConvertOptions {
  namespace?: string;
  jsonStringEnum?: boolean;
}

interface EnumMemberEntry {
  name: string;
  value: string | number;
  label: string;
}

function splitCamelToLabel(name: string): string {
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
}

function toUpperSnake(name: string): string {
  return name
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/[\s\-]+/g, '_')
    .toUpperCase();
}

function toPascal(name: string): string {
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_\s\-]/g, ' ')
    .split(/[\s_\-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('') || 'Value';
}

export function parseCSharpEnums(raw: string): Array<{ enumName: string; members: EnumMemberEntry[] }> {
  const cleaned = raw
    .replace(/\/\/\/?\s*<summary>\s*([\s\S]*?)<\/summary>/gi, '')
    .replace(/\/\/[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  const re = /\benum\s+([A-Za-z_][A-Za-z0-9_]*)\s*(?::\s*[A-Za-z0-9_]+)?\s*\{([\s\S]*?)\}/g;
  const results: Array<{ enumName: string; members: EnumMemberEntry[] }> = [];
  let match: RegExpExecArray | null;

  while ((match = re.exec(cleaned)) !== null) {
    const enumName = match[1];
    const body = match[2];
    const members: EnumMemberEntry[] = [];
    let nextNum = 0;

    for (const rawEntry of body.split(/,(?![^()]*\))/)) {
      const trimmed = rawEntry.trim();
      if (!trimmed) continue;

      const descMatch = /\[(?:Description\s*\(|Display\s*\(\s*Name\s*=|EnumMember\s*\(\s*Value\s*=)\s*"([^"]+)"/.exec(trimmed);
      const withoutAttrs = trimmed.replace(/\[[^\]]+\]\s*/g, '').trim();
      if (!withoutAttrs) continue;

      const parts = withoutAttrs.split('=');
      const name = parts[0].trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) continue;

      let value: number | string = nextNum;
      if (parts[1] !== undefined) {
        const valRaw = parts[1].trim();
        if (/^(?:-?\d+|0x[0-9a-f]+)$/i.test(valRaw)) {
          const parsed = valRaw.toLowerCase().startsWith('0x') ? parseInt(valRaw, 16) : Number(valRaw);
          value = parsed;
          nextNum = parsed + 1;
        } else {
          value = valRaw.replace(/^["']|["']$/g, '');
        }
      } else {
        nextNum++;
      }

      members.push({
        name,
        value,
        label: descMatch?.[1] ?? splitCamelToLabel(name),
      });
    }

    if (members.length) results.push({ enumName, members });
  }

  if (!results.length) throw new Error('Could not find a valid C# enum { ... } declaration.');
  return results;
}

export function parseCSharpEnum(raw: string): { enumName: string; members: EnumMemberEntry[] } {
  return parseCSharpEnums(raw)[0];
}

export function parseTsEnums(raw: string): Array<{ enumName: string; members: EnumMemberEntry[] }> {
  const cleaned = raw
    .replace(/\/\/[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  const results: Array<{ enumName: string; members: EnumMemberEntry[] }> = [];
  const enumRe = /(?:export\s+)?enum\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\{([\s\S]*?)\}/g;
  let match: RegExpExecArray | null;

  while ((match = enumRe.exec(cleaned)) !== null) {
    const enumName = match[1];
    const body = match[2];
    const members: EnumMemberEntry[] = [];
    let nextNum = 0;

    for (const rawEntry of body.split(',')) {
      const trimmed = rawEntry.trim();
      if (!trimmed) continue;
      const [rawKey, rawVal] = trimmed.split('=', 2);
      const name = rawKey.trim().replace(/^["']|["']$/g, '');
      if (!name) continue;

      let value: number | string = nextNum;
      if (rawVal !== undefined) {
        const v = rawVal.trim();
        if (/^-?\d+$/.test(v)) {
          value = Number(v);
          nextNum = value + 1;
        } else {
          value = v.replace(/^['"]|['"]$/g, '');
        }
      } else {
        nextNum++;
      }

      members.push({ name, value, label: splitCamelToLabel(name) });
    }
    if (members.length) results.push({ enumName, members });
  }

  // Fallback 1: TypeScript `export const X = { Key: 0, ... } as const;`
  if (!results.length) {
    const constRe = /(?:export\s+)?const\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*\{([\s\S]*?)\}\s*as\s+const/g;
    while ((match = constRe.exec(cleaned)) !== null) {
      const enumName = match[1];
      const members: EnumMemberEntry[] = [];
      for (const rawEntry of match[2].split(',')) {
        const trimmed = rawEntry.trim();
        if (!trimmed) continue;
        const [rawKey, rawVal] = trimmed.split(':', 2);
        const name = rawKey?.trim().replace(/^["']|["']$/g, '');
        if (!name || rawVal === undefined) continue;
        const v = rawVal.trim();
        const value = /^-?\d+$/.test(v) ? Number(v) : v.replace(/^['"]|['"]$/g, '');
        members.push({ name, value, label: splitCamelToLabel(name) });
      }
      if (members.length) results.push({ enumName, members });
    }
  }

  // Fallback 2: TypeScript literal union `export type X = 'Pending' | 'Shipped';` or `0 | 1 | 2`
  if (!results.length) {
    const unionRe = /(?:export\s+)?type\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*([^;\r\n]+);?/g;
    while ((match = unionRe.exec(cleaned)) !== null) {
      const enumName = match[1];
      const rhs = match[2].trim();
      if (rhs.includes('typeof ')) continue;
      const literals = rhs.split('|').map(s => s.trim()).filter(Boolean);
      const members: EnumMemberEntry[] = [];
      for (let idx = 0; idx < literals.length; idx++) {
        const lit = literals[idx];
        if (/^-?\d+$/.test(lit)) {
          members.push({ name: `Value${lit.replace('-', 'Neg')}`, value: Number(lit), label: lit });
        } else if (/^['"][^'"]+['"]$/.test(lit)) {
          const cleanVal = lit.slice(1, -1);
          members.push({ name: toPascal(cleanVal), value: cleanVal, label: splitCamelToLabel(cleanVal) });
        }
      }
      if (members.length) results.push({ enumName, members });
    }
  }

  if (!results.length) throw new Error('Could not find a valid TypeScript enum, as const, or union declaration.');
  return results;
}

export function parseTsEnum(raw: string): { enumName: string; members: EnumMemberEntry[] } {
  return parseTsEnums(raw)[0];
}

/** Converts C# enum ↔ TypeScript enum/union/as-const, Java enum, and Angular options arrays. */
export function convertEnumCode(source: string, mode: EnumTargetMode, options?: EnumConvertOptions): string {
  if (mode === 'ts-to-cs') {
    const enums = parseTsEnums(source);
    const useJsonStr = Boolean(options?.jsonStringEnum);
    const blocks = enums.map(({ enumName, members }) => {
      const lines = members.map(m => {
        const csName = toPascal(m.name);
        const valSuffix = typeof m.value === 'number' ? ` = ${m.value}` : '';
        const attr = typeof m.value === 'string' && m.value !== csName
          ? `    [Description(${JSON.stringify(m.value)})]\n`
          : '';
        return `${attr}    ${csName}${valSuffix},`;
      });
      const attrLine = useJsonStr ? '[JsonConverter(typeof(JsonStringEnumConverter))]\n' : '';
      return `${attrLine}public enum ${toPascal(enumName)}\n{\n${lines.join('\n')}\n}`;
    });
    const usingLine = useJsonStr ? 'using System.Text.Json.Serialization;\n\n' : '';
    const ns = options?.namespace?.trim();
    return `${usingLine}${ns ? `namespace ${ns};\n\n` : ''}${blocks.join('\n\n')}`;
  }

  const enums = parseCSharpEnums(source);

  if (mode === 'java-enum') {
    return enums.map(({ enumName, members }) => {
      const hasString = members.some(m => typeof m.value === 'string');
      const valType = hasString ? 'String' : 'int';
      const entries = members.map((m, i) => {
        const rawVal = hasString
          ? JSON.stringify(typeof m.value === 'string' ? m.value : m.name)
          : String(m.value);
        const sep = i === members.length - 1 ? ';' : ',';
        return `    ${toUpperSnake(m.name)}(${rawVal}, ${JSON.stringify(m.label)})${sep}`;
      });
      return [
        `public enum ${enumName} {`,
        ...entries,
        '',
        `    private final ${valType} value;`,
        `    private final String label;`,
        '',
        `    ${enumName}(${valType} value, String label) {`,
        `        this.value = value;`,
        `        this.label = label;`,
        `    }`,
        '',
        `    public ${valType} getValue() { return value; }`,
        `    public String getLabel() { return label; }`,
        `}`,
      ].join('\n');
    }).join('\n\n');
  }

  return enums.map(({ enumName, members }) => {
    const constPrefix = toUpperSnake(enumName);
    const optionLines = members.map(m => {
      const ref = mode === 'ts-enum-options'
        ? `${enumName}.${m.name}`
        : mode === 'ts-as-const'
          ? `${enumName}.${m.name}`
          : (typeof m.value === 'number' ? String(m.value) : JSON.stringify(m.name));
      return `  { value: ${ref}, label: ${JSON.stringify(m.label)} },`;
    });

    if (mode === 'ts-union-options') {
      const unionVals = members.map(m => typeof m.value === 'number' ? String(m.value) : JSON.stringify(m.name)).join(' | ');
      return [
        `export type ${enumName} = ${unionVals};`,
        '',
        `export const ${constPrefix}_OPTIONS: ReadonlyArray<{ value: ${enumName}; label: string }> = [`,
        ...optionLines,
        `];`,
      ].join('\n');
    }

    if (mode === 'ts-as-const') {
      const constEntries = members.map(m =>
        `  ${m.name}: ${typeof m.value === 'number' ? m.value : JSON.stringify(m.value)},`
      );
      return [
        `export const ${enumName} = {`,
        ...constEntries,
        `} as const;`,
        '',
        `export type ${enumName} = (typeof ${enumName})[keyof typeof ${enumName}];`,
        '',
        `export const ${constPrefix}_OPTIONS: ReadonlyArray<{ value: ${enumName}; label: string }> = [`,
        ...optionLines,
        `];`,
      ].join('\n');
    }

    const enumLines = members.map(m =>
      `  ${m.name} = ${typeof m.value === 'number' ? m.value : JSON.stringify(m.value)},`
    );
    return [
      `export enum ${enumName} {`,
      ...enumLines,
      `}`,
      '',
      `export const ${constPrefix}_OPTIONS: ReadonlyArray<{ value: ${enumName}; label: string }> = [`,
      ...optionLines,
      `];`,
      '',
      `export const ${constPrefix}_LABELS: Record<${enumName}, string> = {`,
      ...members.map(m => `  [${enumName}.${m.name}]: ${JSON.stringify(m.label)},`),
      `};`,
    ].join('\n');
  }).join('\n\n');
}
