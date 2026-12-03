export type EnumTargetMode = 'ts-enum-options' | 'ts-union-options' | 'ts-to-cs';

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

export function parseCSharpEnum(raw: string): { enumName: string; members: EnumMemberEntry[] } {
  const cleaned = raw
    .replace(/\/\/\/?\s*<summary>\s*([\s\S]*?)<\/summary>/gi, '')
    .replace(/\/\/[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  const match = /\benum\s+([A-Za-z_][A-Za-z0-9_]*)\s*(?::\s*[A-Za-z0-9_]+)?\s*\{([\s\S]*?)\}/.exec(cleaned);
  if (!match) throw new Error('Could not find a valid C# enum { ... } declaration.');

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

  if (!members.length) throw new Error('No enum members found inside enum { ... }.');
  return { enumName, members };
}

export function parseTsEnum(raw: string): { enumName: string; members: EnumMemberEntry[] } {
  const cleaned = raw
    .replace(/\/\/[^\r\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  const match = /(?:export\s+)?enum\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\{([\s\S]*?)\}/.exec(cleaned);
  if (!match) throw new Error('Could not find a valid TypeScript enum { ... } declaration.');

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

  if (!members.length) throw new Error('No enum members found.');
  return { enumName, members };
}

/** Converts C# enum ↔ TypeScript enum/union + Angular select options array. */
export function convertEnumCode(source: string, mode: EnumTargetMode): string {
  if (mode === 'ts-to-cs') {
    const { enumName, members } = parseTsEnum(source);
    const lines = members.map(m => {
      const csName = toPascal(m.name);
      const valSuffix = typeof m.value === 'number' ? ` = ${m.value}` : '';
      const attr = typeof m.value === 'string' && m.value !== csName
        ? `    [Description(${JSON.stringify(m.value)})]\n`
        : '';
      return `${attr}    ${csName}${valSuffix},`;
    });
    return `public enum ${toPascal(enumName)}\n{\n${lines.join('\n')}\n}`;
  }

  const { enumName, members } = parseCSharpEnum(source);
  const constPrefix = toUpperSnake(enumName);

  const optionLines = members.map(m => {
    const ref = mode === 'ts-enum-options'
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
}
