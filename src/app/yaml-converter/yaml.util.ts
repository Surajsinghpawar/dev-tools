const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

interface YamlLine {
  indent: number;
  content: string;
  raw: string;
}

function stripYamlComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'" && !inDouble) {
      if (inSingle && line[i + 1] === "'") { i++; continue; }
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      if (ch === '"' && line[i - 1] !== '\\') inDouble = !inDouble;
    } else if (ch === '#' && !inSingle && !inDouble) {
      if (i === 0 || /\s/.test(line[i - 1])) {
        return line.slice(0, i).trimEnd();
      }
    }
  }
  return line.trimEnd();
}

function splitUnquoted(text: string, sep: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let inSingle = false;
  let inDouble = false;
  let depthBracket = 0;
  let depthBrace = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" && !inDouble) {
      if (inSingle && text[i + 1] === "'") { cur += "''"; i++; continue; }
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && text[i - 1] !== '\\') {
      inDouble = !inDouble;
    } else if (!inSingle && !inDouble) {
      if (ch === '[') depthBracket++;
      else if (ch === ']') depthBracket = Math.max(0, depthBracket - 1);
      else if (ch === '{') depthBrace++;
      else if (ch === '}') depthBrace = Math.max(0, depthBrace - 1);
      else if (ch === sep && depthBracket === 0 && depthBrace === 0) {
        parts.push(cur.trim());
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim() !== '') parts.push(cur.trim());
  return parts;
}

function findMappingColon(text: string): number {
  let inSingle = false;
  let inDouble = false;
  let depthBracket = 0;
  let depthBrace = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" && !inDouble) {
      if (inSingle && text[i + 1] === "'") { i++; continue; }
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && text[i - 1] !== '\\') {
      inDouble = !inDouble;
    } else if (!inSingle && !inDouble) {
      if (ch === '[') depthBracket++;
      else if (ch === ']') depthBracket = Math.max(0, depthBracket - 1);
      else if (ch === '{') depthBrace++;
      else if (ch === '}') depthBrace = Math.max(0, depthBrace - 1);
      else if (ch === ':' && depthBracket === 0 && depthBrace === 0) {
        const next = text[i + 1];
        if (next === undefined || next === ' ' || next === '\t') return i;
      }
    }
  }
  return -1;
}

function unquoteKey(rawKey: string): string {
  const k = rawKey.trim();
  if (k.startsWith('"') && k.endsWith('"') && k.length >= 2) {
    try { return String(JSON.parse(k)); } catch { return k.slice(1, -1); }
  }
  if (k.startsWith("'") && k.endsWith("'") && k.length >= 2) {
    return k.slice(1, -1).replace(/''/g, "'");
  }
  return k;
}

function parseScalar(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === 'null' || trimmed === '~') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;

  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return JSON.parse(trimmed);
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return splitUnquoted(inner, ',').map(item => parseScalar(item));
  }
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return {};
    const obj: Record<string, unknown> = {};
    for (const entry of splitUnquoted(inner, ',')) {
      const colonIdx = findMappingColon(entry);
      if (colonIdx === -1) throw new Error(`Invalid inline YAML mapping: "${entry}"`);
      const key = unquoteKey(entry.slice(0, colonIdx));
      if (UNSAFE_KEYS.has(key)) continue;
      obj[key] = parseScalar(entry.slice(colonIdx + 1));
    }
    return obj;
  }
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) return num;
  }
  return trimmed;
}

function readBlockScalar(
  rawLines: string[],
  startIdx: number,
  parentIndent: number,
  style: '|' | '>'
): { value: string; nextIdx: number } {
  const collected: string[] = [];
  let blockIndent = -1;
  let i = startIdx;

  while (i < rawLines.length) {
    const raw = rawLines[i];
    if (!raw.trim()) {
      collected.push('');
      i++;
      continue;
    }
    const indent = raw.search(/\S/);
    if (indent <= parentIndent) break;
    if (blockIndent === -1) blockIndent = indent;
    collected.push(raw.slice(Math.min(blockIndent, indent)));
    i++;
  }

  while (collected.length && collected[collected.length - 1] === '') {
    collected.pop();
  }

  const value = style === '|'
    ? collected.join('\n')
    : collected.map(l => (l === '' ? '\n' : l)).join(' ').replace(/ \n /g, '\n');
  return { value, nextIdx: i };
}

/** Parses a clean subset of YAML (mappings, sequences, flow collections, block scalars) to JSON. */
export function yamlToJson(yamlStr: string, indentSize = 2, sortKeys = false): string {
  const rawLines = yamlStr.replace(/\r\n?/g, '\n').split('\n');
  const lines: (YamlLine & { origIdx: number })[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const cleaned = stripYamlComment(rawLines[i]);
    const trimmed = cleaned.trim();
    if (!trimmed || trimmed === '---' || trimmed === '...') continue;
    if (trimmed.startsWith('\t') || /^\s*\t/.test(cleaned)) {
      throw new Error(`YAML line ${i + 1}: tabs are not allowed for indentation`);
    }
    const indent = cleaned.search(/\S/);
    lines.push({ indent, content: trimmed, raw: rawLines[i], origIdx: i });
  }

  if (!lines.length) return 'null';

  const parseNode = (idx: number, minIndent: number): { value: unknown; nextIdx: number } => {
    const current = lines[idx];
    if (current.content === '-' || current.content.startsWith('- ')) {
      return parseSequence(idx, current.indent);
    }
    if (findMappingColon(current.content) !== -1) {
      return parseMapping(idx, current.indent);
    }
    return { value: parseScalar(current.content), nextIdx: idx + 1 };
  };

  const parseSequence = (startIdx: number, seqIndent: number): { value: unknown[]; nextIdx: number } => {
    const result: unknown[] = [];
    let i = startIdx;

    while (i < lines.length && lines[i].indent === seqIndent && (lines[i].content === '-' || lines[i].content.startsWith('- '))) {
      const rest = lines[i].content.slice(1).trim();
      if (!rest) {
        if (i + 1 < lines.length && lines[i + 1].indent > seqIndent) {
          const child = parseNode(i + 1, lines[i + 1].indent);
          result.push(child.value);
          i = child.nextIdx;
        } else {
          result.push(null);
          i++;
        }
        continue;
      }

      if (rest === '|' || rest === '>') {
        const block = readBlockScalar(rawLines, lines[i].origIdx + 1, seqIndent, rest);
        result.push(block.value);
        while (i < lines.length && lines[i].origIdx < block.nextIdx) i++;
        continue;
      }

      const colonIdx = findMappingColon(rest);
      if (colonIdx !== -1) {
        // Inline mapping starting inside a list item, e.g. `- name: Alice` followed by indented keys
        const itemIndent = lines[i].indent + 2;
        const synthetic: YamlLine & { origIdx: number } = {
          indent: itemIndent,
          content: rest,
          raw: lines[i].raw,
          origIdx: lines[i].origIdx,
        };
        const saved = lines[i];
        lines[i] = synthetic;
        const parsedObj = parseMapping(i, itemIndent);
        lines[i] = saved;
        result.push(parsedObj.value);
        i = parsedObj.nextIdx;
        continue;
      }

      if (rest === '-' || rest.startsWith('- ')) {
        const subIndent = lines[i].indent + 2;
        const synthetic: YamlLine & { origIdx: number } = {
          indent: subIndent,
          content: rest,
          raw: lines[i].raw,
          origIdx: lines[i].origIdx,
        };
        const saved = lines[i];
        lines[i] = synthetic;
        const parsedArr = parseSequence(i, subIndent);
        lines[i] = saved;
        result.push(parsedArr.value);
        i = parsedArr.nextIdx;
        continue;
      }

      result.push(parseScalar(rest));
      i++;
    }
    return { value: result, nextIdx: i };
  };

  const parseMapping = (startIdx: number, mapIndent: number): { value: Record<string, unknown>; nextIdx: number } => {
    const result: Record<string, unknown> = {};
    let i = startIdx;

    while (i < lines.length && lines[i].indent === mapIndent) {
      const line = lines[i];
      if (line.content === '-' || line.content.startsWith('- ')) break;
      const colonIdx = findMappingColon(line.content);
      if (colonIdx === -1) {
        throw new Error(`Invalid YAML mapping on line ${line.origIdx + 1}: "${line.content}"`);
      }
      const key = unquoteKey(line.content.slice(0, colonIdx));
      const rest = line.content.slice(colonIdx + 1).trim();

      let val: unknown;
      let nextIdx = i + 1;

      if (rest === '|' || rest === '>') {
        const block = readBlockScalar(rawLines, line.origIdx + 1, mapIndent, rest);
        val = block.value;
        nextIdx = i + 1;
        while (nextIdx < lines.length && lines[nextIdx].origIdx < block.nextIdx) nextIdx++;
      } else if (rest === '') {
        if (i + 1 < lines.length && lines[i + 1].indent > mapIndent) {
          const child = parseNode(i + 1, lines[i + 1].indent);
          val = child.value;
          nextIdx = child.nextIdx;
        } else if (
          i + 1 < lines.length &&
          lines[i + 1].indent === mapIndent &&
          (lines[i + 1].content === '-' || lines[i + 1].content.startsWith('- '))
        ) {
          // Support compact YAML lists aligned at the parent key indentation
          const child = parseSequence(i + 1, lines[i + 1].indent);
          val = child.value;
          nextIdx = child.nextIdx;
        } else {
          val = null;
        }
      } else {
        val = parseScalar(rest);
      }

      if (!UNSAFE_KEYS.has(key)) {
        result[key] = val;
      }
      i = nextIdx;
    }

    return { value: result, nextIdx: i };
  };

  const parsed = parseNode(0, lines[0].indent);
  if (parsed.nextIdx < lines.length) {
    throw new Error(`Unexpected YAML content on line ${lines[parsed.nextIdx].origIdx + 1}`);
  }
  const finalVal = sortKeys ? sortObjectKeys(parsed.value) : parsed.value;
  return JSON.stringify(finalVal, null, indentSize);
}

function sortObjectKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortObjectKeys);
  if (value && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort((a, b) => a.localeCompare(b))) {
      sorted[k] = sortObjectKeys((value as Record<string, unknown>)[k]);
    }
    return sorted;
  }
  return value;
}

function formatYamlScalar(value: unknown, indent: number): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') return String(value);
  const str = String(value);
  if (str.includes('\n')) {
    const pad = ' '.repeat(indent + 2);
    return `|\n${str.split('\n').map(l => `${pad}${l}`).join('\n')}`;
  }
  const needsQuotes =
    str === '' ||
    str === 'true' ||
    str === 'false' ||
    str === 'null' ||
    str === '~' ||
    /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(str) ||
    /^\s|\s$/.test(str) ||
    /^[-?:,\[\]{}#&*!|>'"%@`]/.test(str) ||
    /:\s|#/.test(str);
  return needsQuotes ? JSON.stringify(str) : str;
}

function formatYamlKey(key: string): string {
  return /^[A-Za-z_][A-Za-z0-9_-]*$/.test(key) ? key : JSON.stringify(key);
}

function serializeYaml(value: unknown, depth: number, indentSize = 2): string {
  const step = ' '.repeat(indentSize);
  const indent = step.repeat(depth);
  if (Array.isArray(value)) {
    if (!value.length) return `${indent}[]`;
    return value.map(item => {
      if (item !== null && typeof item === 'object' && (!Array.isArray(item) || item.length > 0)) {
        const nested = serializeYaml(item, depth + 1, indentSize);
        const firstNewline = nested.indexOf('\n');
        const strippedFirst = nested.trimStart();
        if (firstNewline === -1) return `${indent}- ${strippedFirst}`;
        return `${indent}- ${strippedFirst}`;
      }
      return `${indent}- ${formatYamlScalar(item, depth * indentSize)}`;
    }).join('\n');
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (!entries.length) return `${indent}{}`;
    return entries.map(([k, v]) => {
      const keyStr = formatYamlKey(k);
      if (Array.isArray(v)) {
        if (!v.length) return `${indent}${keyStr}: []`;
        return `${indent}${keyStr}:\n${serializeYaml(v, depth + 1, indentSize)}`;
      }
      if (v !== null && typeof v === 'object') {
        if (!Object.keys(v).length) return `${indent}${keyStr}: {}`;
        return `${indent}${keyStr}:\n${serializeYaml(v, depth + 1, indentSize)}`;
      }
      return `${indent}${keyStr}: ${formatYamlScalar(v, depth * indentSize)}`;
    }).join('\n');
  }
  return `${indent}${formatYamlScalar(value, depth * indentSize)}`;
}

/** Converts a valid JSON string to clean YAML with configurable indent (2 or 4 spaces). */
export function jsonToYaml(jsonStr: string, indentSize = 2, sortKeys = false): string {
  const parsed = JSON.parse(jsonStr);
  return serializeYaml(sortKeys ? sortObjectKeys(parsed) : parsed, 0, indentSize);
}
