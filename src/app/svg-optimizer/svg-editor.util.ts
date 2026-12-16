export type SvgDrawTool =
  | 'select'
  | 'rect'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'polygon'
  | 'star'
  | 'path'
  | 'text';

export type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se';

export interface SvgBBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SvgEditorElement {
  id: string;
  tag: string;
  label: string;
  attrs: Record<string, string>;
  textContent?: string;
  rawInner?: string;
  visible: boolean;
}

export interface SvgEditorDocument {
  viewBox: { x: number; y: number; width: number; height: number };
  rawDefs: string;
  rootAttrs: Record<string, string>;
  elements: SvgEditorElement[];
}

export const EDITOR_ARTBOARD_PRESETS: { label: string; width: number; height: number }[] = [
  { label: '24 × 24 Icon', width: 24, height: 24 },
  { label: '64 × 64 Badge', width: 64, height: 64 },
  { label: '128 × 128 Logo', width: 128, height: 128 },
  { label: '256 × 256 Card', width: 256, height: 256 },
  { label: '400 × 300 Banner', width: 400, height: 300 },
];

export const BLANK_SVG_DOC_TEMPLATE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect x="16" y="16" width="96" height="96" rx="20" fill="#6366f1" />
  <circle cx="64" cy="64" r="26" fill="#ffffff" opacity="0.2" />
  <path d="M46 65 L58 77 L84 51" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none" />
</svg>`;

const INHERITABLE_STYLE_ATTRS = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity'];
const EDITABLE_SHAPE_TAGS = new Set(['rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'path', 'text']);
const IGNORED_META_TAGS = new Set(['metadata', 'title', 'desc']);

function roundCoord(val: number, digits = 2): number {
  const n = Number(val.toFixed(digits));
  return Object.is(n, -0) ? 0 : n;
}

function parseAttrsMap(raw: string): Record<string, string> {
  const map: Record<string, string> = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const name = m[1];
    if (!name || name === '/') continue;
    map[name] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return map;
}

function escapeXmlAttr(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function escapeXmlText(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function findTagClose(src: string, openIdx: number): number {
  let i = openIdx + 1;
  let quote: string | null = null;
  while (i < src.length) {
    const ch = src[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
    i++;
  }
  return -1;
}

interface RawAstEl {
  tag: string;
  attrs: Record<string, string>;
  children: RawAstEl[];
  text: string;
  rawXml: string;
}

function parseRawElements(xml: string): RawAstEl[] {
  const cleaned = xml
    .replace(/^\uFEFF/, '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  const root: RawAstEl = { tag: '__root__', attrs: {}, children: [], text: '', rawXml: '' };
  const stack: { el: RawAstEl; contentStart: number }[] = [{ el: root, contentStart: 0 }];

  let i = 0;
  while (i < cleaned.length) {
    const lt = cleaned.indexOf('<', i);
    if (lt === -1) {
      const tail = cleaned.slice(i).trim();
      if (tail) stack[stack.length - 1].el.text += tail;
      break;
    }
    if (lt > i) {
      const txt = cleaned.slice(i, lt).trim();
      if (txt) stack[stack.length - 1].el.text += txt;
    }
    const gt = findTagClose(cleaned, lt);
    if (gt === -1) break;

    const inner = cleaned.slice(lt + 1, gt).trim();
    i = gt + 1;
    if (!inner) continue;

    if (inner.startsWith('/')) {
      const closeTag = inner.slice(1).trim();
      for (let k = stack.length - 1; k >= 1; k--) {
        if (stack[k].el.tag === closeTag) {
          stack[k].el.rawXml = cleaned.slice(stack[k].contentStart, lt);
          stack.length = k;
          break;
        }
      }
      continue;
    }

    const selfClosing = inner.endsWith('/');
    const body = selfClosing ? inner.slice(0, -1).trim() : inner;
    const match = /^([^\s/]+)([\s\S]*)$/.exec(body);
    if (!match) continue;
    const tag = match[1];
    const attrs = parseAttrsMap(match[2] || '');
    const node: RawAstEl = { tag, attrs, children: [], text: '', rawXml: '' };
    stack[stack.length - 1].el.children.push(node);
    if (!selfClosing) {
      stack.push({ el: node, contentStart: i });
    }
  }
  return root.children;
}

function serializeRawAst(el: RawAstEl): string {
  const attrStr = Object.entries(el.attrs)
    .map(([k, v]) => ` ${k}="${escapeXmlAttr(v)}"`)
    .join('');
  if (el.children.length === 0 && !el.text) {
    return `<${el.tag}${attrStr} />`;
  }
  const inner = el.children.length > 0 ? el.children.map(serializeRawAst).join('') : escapeXmlText(el.text);
  return `<${el.tag}${attrStr}>${inner}</${el.tag}>`;
}

export function parseSvgForEditor(rawSvg: string): SvgEditorDocument {
  const ast = parseRawElements(rawSvg);
  const svg = ast.find(n => n.tag.toLowerCase() === 'svg');
  if (!svg) {
    throw new Error('Paste or load a valid <svg> document to edit.');
  }

  const rootAttrs = { ...svg.attrs };
  if (!rootAttrs['xmlns']) rootAttrs['xmlns'] = 'http://www.w3.org/2000/svg';

  const vbMatch = (rootAttrs['viewBox'] ?? '').trim().match(/[-+]?(?:\d*\.\d+|\d+\.?)/g);
  let viewBox = { x: 0, y: 0, width: 128, height: 128 };
  if (vbMatch && vbMatch.length === 4) {
    viewBox = {
      x: Number(vbMatch[0]) || 0,
      y: Number(vbMatch[1]) || 0,
      width: Math.max(1, Number(vbMatch[2]) || 128),
      height: Math.max(1, Number(vbMatch[3]) || 128),
    };
  } else {
    const w = parseFloat((rootAttrs['width'] ?? '').replace(/px$/i, ''));
    const h = parseFloat((rootAttrs['height'] ?? '').replace(/px$/i, ''));
    if (Number.isFinite(w) && w > 0 && Number.isFinite(h) && h > 0) {
      viewBox = { x: 0, y: 0, width: w, height: h };
    }
  }

  const defsChunks: string[] = [];
  const elements: SvgEditorElement[] = [];
  const usedIds = new Set<string>();
  let seq = 1;

  const allocId = (el: RawAstEl, tag: string) => {
    const rawId = el.attrs['id'];
    if (rawId && !usedIds.has(rawId)) {
      usedIds.add(rawId);
      return rawId;
    }
    let candidate = `${tag}-${seq++}`;
    while (usedIds.has(candidate)) candidate = `${tag}-${seq++}`;
    usedIds.add(candidate);
    return candidate;
  };
  const friendlyLabel = (el: RawAstEl, fallbackIdx: number): string => {
    const custom = el.attrs['data-name'] || el.attrs['id'];
    if (custom && !/^(rect|circle|path|line|polygon|star|ellipse|text|g)-\d+$/.test(custom)) return custom;
    if (el.tag === 'text' && el.text) return `Text "${el.text.slice(0, 14)}"`;
    return `${el.tag.charAt(0).toUpperCase()}${el.tag.slice(1)} ${fallbackIdx}`;
  };

  const collect = (nodes: RawAstEl[], inheritedAttrs: Record<string, string>) => {
    for (const n of nodes) {
      const lower = n.tag.toLowerCase();
      if (IGNORED_META_TAGS.has(lower) || lower === 'script' || lower === 'foreignobject') continue;
      if (lower === 'defs' || lower === 'style') {
        defsChunks.push(serializeRawAst(n));
        continue;
      }
      if (lower === 'g') {
        const hasSpecial = Boolean(n.attrs['transform'] || n.attrs['clip-path'] || n.attrs['mask'] || n.attrs['filter']);
        if (!hasSpecial) {
          const merged = { ...inheritedAttrs };
          for (const k of INHERITABLE_STYLE_ATTRS) {
            if (n.attrs[k] !== undefined) merged[k] = n.attrs[k];
          }
          collect(n.children, merged);
          continue;
        }
        const eid = allocId(n, 'g');
        elements.push({
          id: eid,
          tag: 'g',
          label: friendlyLabel(n, elements.length + 1),
          attrs: { ...inheritedAttrs, ...n.attrs },
          rawInner: n.children.map(serializeRawAst).join(''),
          visible: n.attrs['display'] !== 'none',
        });
        continue;
      }

      const eid = allocId(n, lower);
      if (EDITABLE_SHAPE_TAGS.has(lower) || n.children.length === 0) {
        const attrs = { ...inheritedAttrs, ...n.attrs };
        const visible = attrs['display'] !== 'none';
        delete attrs['display'];
        elements.push({
          id: eid,
          tag: lower,
          label: friendlyLabel(n, elements.length + 1),
          attrs,
          textContent: lower === 'text' ? n.text : undefined,
          visible,
        });
      } else {
        elements.push({
          id: eid,
          tag: lower,
          label: friendlyLabel(n, elements.length + 1),
          attrs: { ...inheritedAttrs, ...n.attrs },
          rawInner: n.children.map(serializeRawAst).join(''),
          visible: n.attrs['display'] !== 'none',
        });
      }
    }
  };

  collect(svg.children, {});

  return {
    viewBox,
    rawDefs: defsChunks.join('\n  '),
    rootAttrs,
    elements,
  };
}

export function serializeEditorDocument(doc: SvgEditorDocument): string {
  const rootEntries: Record<string, string> = {
    ...doc.rootAttrs,
    xmlns: doc.rootAttrs['xmlns'] || 'http://www.w3.org/2000/svg',
    viewBox: `${roundCoord(doc.viewBox.x)} ${roundCoord(doc.viewBox.y)} ${roundCoord(doc.viewBox.width)} ${roundCoord(doc.viewBox.height)}`,
  };
  const rootAttrStr = Object.entries(rootEntries)
    .map(([k, v]) => ` ${k}="${escapeXmlAttr(v)}"`)
    .join('');

  const lines: string[] = [];
  if (doc.rawDefs.trim()) {
    lines.push(`  ${doc.rawDefs.trim()}`);
  }
  for (const el of doc.elements) {
    const attrs = { ...el.attrs };
    if (!el.visible) attrs['display'] = 'none';
    else delete attrs['display'];

    const attrStr = Object.entries(attrs)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => ` ${k}="${escapeXmlAttr(v)}"`)
      .join('');

    if (el.tag === 'text') {
      lines.push(`  <text${attrStr}>${escapeXmlText(el.textContent ?? '')}</text>`);
    } else if (el.rawInner) {
      lines.push(`  <${el.tag}${attrStr}>${el.rawInner}</${el.tag}>`);
    } else {
      lines.push(`  <${el.tag}${attrStr} />`);
    }
  }

  return `<svg${rootAttrStr}>\n${lines.join('\n')}\n</svg>`;
}

interface PathToken {
  cmd: string;
  args: number[];
}

function tokenizePathCommands(d: string): PathToken[] {
  const tokens: PathToken[] = [];
  const re = /([a-zA-Z])([^a-zA-Z]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d)) !== null) {
    const cmd = m[1];
    const numMatches = m[2].match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
    tokens.push({ cmd, args: numMatches.map(Number).filter(Number.isFinite) });
  }
  return tokens;
}

export function computePathBBox(d: string): SvgBBox {
  const cmds = tokenizePathCommands(d);
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const pushPt = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const { cmd, args } of cmds) {
    const upper = cmd.toUpperCase();
    const rel = cmd !== upper;
    if (upper === 'Z') {
      cx = sx;
      cy = sy;
      continue;
    }
    if (upper === 'M' || upper === 'L' || upper === 'T') {
      for (let i = 0; i + 1 < args.length; i += 2) {
        const nx = rel ? cx + args[i] : args[i];
        const ny = rel ? cy + args[i + 1] : args[i + 1];
        pushPt(nx, ny);
        cx = nx;
        cy = ny;
        if (upper === 'M' && i === 0) {
          sx = cx;
          sy = cy;
        }
      }
    } else if (upper === 'H') {
      for (const a of args) {
        cx = rel ? cx + a : a;
        pushPt(cx, cy);
      }
    } else if (upper === 'V') {
      for (const a of args) {
        cy = rel ? cy + a : a;
        pushPt(cx, cy);
      }
    } else if (upper === 'C') {
      for (let i = 0; i + 5 < args.length; i += 6) {
        const x1 = rel ? cx + args[i] : args[i];
        const y1 = rel ? cy + args[i + 1] : args[i + 1];
        const x2 = rel ? cx + args[i + 2] : args[i + 2];
        const y2 = rel ? cy + args[i + 3] : args[i + 3];
        const nx = rel ? cx + args[i + 4] : args[i + 4];
        const ny = rel ? cy + args[i + 5] : args[i + 5];
        pushPt(x1, y1);
        pushPt(x2, y2);
        pushPt(nx, ny);
        cx = nx;
        cy = ny;
      }
    } else if (upper === 'S' || upper === 'Q') {
      for (let i = 0; i + 3 < args.length; i += 4) {
        const x1 = rel ? cx + args[i] : args[i];
        const y1 = rel ? cy + args[i + 1] : args[i + 1];
        const nx = rel ? cx + args[i + 2] : args[i + 2];
        const ny = rel ? cy + args[i + 3] : args[i + 3];
        pushPt(x1, y1);
        pushPt(nx, ny);
        cx = nx;
        cy = ny;
      }
    } else if (upper === 'A') {
      for (let i = 0; i + 6 < args.length; i += 7) {
        const nx = rel ? cx + args[i + 5] : args[i + 5];
        const ny = rel ? cy + args[i + 6] : args[i + 6];
        pushPt(cx, cy);
        pushPt(nx, ny);
        cx = nx;
        cy = ny;
      }
    }
  }

  if (!Number.isFinite(minX)) {
    return { x: 0, y: 0, width: 10, height: 10 };
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(2, maxX - minX),
    height: Math.max(2, maxY - minY),
  };
}

export function translatePathD(d: string, dx: number, dy: number): string {
  const cmds = tokenizePathCommands(d);
  return cmds
    .map(({ cmd, args }, idx) => {
      const next = [...args];
      if (cmd === 'M' || (cmd === 'm' && idx === 0)) {
        const limit = cmd === 'M' ? next.length : Math.min(2, next.length);
        for (let i = 0; i + 1 < limit; i += 2) {
          next[i] = roundCoord(next[i] + dx);
          next[i + 1] = roundCoord(next[i + 1] + dy);
        }
      } else if (cmd === 'L' || cmd === 'T') {
        for (let i = 0; i + 1 < next.length; i += 2) {
          next[i] = roundCoord(next[i] + dx);
          next[i + 1] = roundCoord(next[i + 1] + dy);
        }
      } else if (cmd === 'H') {
        for (let i = 0; i < next.length; i++) next[i] = roundCoord(next[i] + dx);
      } else if (cmd === 'V') {
        for (let i = 0; i < next.length; i++) next[i] = roundCoord(next[i] + dy);
      } else if (cmd === 'C' || cmd === 'S' || cmd === 'Q') {
        for (let i = 0; i + 1 < next.length; i += 2) {
          next[i] = roundCoord(next[i] + dx);
          next[i + 1] = roundCoord(next[i + 1] + dy);
        }
      } else if (cmd === 'A') {
        for (let i = 0; i + 6 < next.length; i += 7) {
          next[i + 5] = roundCoord(next[i + 5] + dx);
          next[i + 6] = roundCoord(next[i + 6] + dy);
        }
      }
      return next.length > 0 ? `${cmd}${next.map(n => roundCoord(n)).join(' ')}` : cmd;
    })
    .join(' ');
}

export function scalePathD(d: string, oldBox: SvgBBox, newBox: SvgBBox): string {
  const sx = newBox.width / Math.max(0.01, oldBox.width);
  const sy = newBox.height / Math.max(0.01, oldBox.height);
  const mapX = (x: number) => roundCoord(newBox.x + (x - oldBox.x) * sx);
  const mapY = (y: number) => roundCoord(newBox.y + (y - oldBox.y) * sy);

  const cmds = tokenizePathCommands(d);
  return cmds
    .map(({ cmd, args }, idx) => {
      const next = [...args];
      const upper = cmd.toUpperCase();
      const rel = cmd !== upper && !(cmd === 'm' && idx === 0);
      if (upper === 'M' || upper === 'L' || upper === 'T') {
        for (let i = 0; i + 1 < next.length; i += 2) {
          if (rel || (cmd === 'm' && idx === 0 && i >= 2)) {
            next[i] = roundCoord(next[i] * sx);
            next[i + 1] = roundCoord(next[i + 1] * sy);
          } else {
            next[i] = mapX(next[i]);
            next[i + 1] = mapY(next[i + 1]);
          }
        }
      } else if (upper === 'H') {
        for (let i = 0; i < next.length; i++) next[i] = rel ? roundCoord(next[i] * sx) : mapX(next[i]);
      } else if (upper === 'V') {
        for (let i = 0; i < next.length; i++) next[i] = rel ? roundCoord(next[i] * sy) : mapY(next[i]);
      } else if (upper === 'C' || upper === 'S' || upper === 'Q') {
        for (let i = 0; i + 1 < next.length; i += 2) {
          next[i] = rel ? roundCoord(next[i] * sx) : mapX(next[i]);
          next[i + 1] = rel ? roundCoord(next[i + 1] * sy) : mapY(next[i + 1]);
        }
      } else if (upper === 'A') {
        for (let i = 0; i + 6 < next.length; i += 7) {
          next[i] = roundCoord(next[i] * sx);
          next[i + 1] = roundCoord(next[i + 1] * sy);
          next[i + 5] = rel ? roundCoord(next[i + 5] * sx) : mapX(next[i + 5]);
          next[i + 6] = rel ? roundCoord(next[i + 6] * sy) : mapY(next[i + 6]);
        }
      }
      return next.length > 0 ? `${cmd}${next.map(n => roundCoord(n)).join(' ')}` : cmd;
    })
    .join(' ');
}

function parseTransformTranslate(attr: string | undefined): { tx: number; ty: number } {
  if (!attr) return { tx: 0, ty: 0 };
  const m = /translate\(\s*([-+]?(?:\d*\.\d+|\d+\.?))(?:\s*[, ]\s*([-+]?(?:\d*\.\d+|\d+\.?)))?\s*\)/.exec(attr);
  if (!m) return { tx: 0, ty: 0 };
  return { tx: Number(m[1]) || 0, ty: Number(m[2]) || 0 };
}

export function computeElementBBox(el: SvgEditorElement): SvgBBox {
  const num = (k: string, fb = 0) => {
    const v = parseFloat((el.attrs[k] ?? '').replace(/px$/i, ''));
    return Number.isFinite(v) ? v : fb;
  };
  const { tx, ty } = parseTransformTranslate(el.attrs['transform']);

  let box: SvgBBox;
  switch (el.tag) {
    case 'rect':
      box = { x: num('x'), y: num('y'), width: Math.max(2, num('width', 20)), height: Math.max(2, num('height', 20)) };
      break;
    case 'circle': {
      const r = Math.max(2, num('r', 10));
      box = { x: num('cx') - r, y: num('cy') - r, width: r * 2, height: r * 2 };
      break;
    }
    case 'ellipse': {
      const rx = Math.max(2, num('rx', 16));
      const ry = Math.max(2, num('ry', 10));
      box = { x: num('cx') - rx, y: num('cy') - ry, width: rx * 2, height: ry * 2 };
      break;
    }
    case 'line': {
      const x1 = num('x1');
      const y1 = num('y1');
      const x2 = num('x2');
      const y2 = num('y2');
      box = {
        x: Math.min(x1, x2),
        y: Math.min(y1, y2),
        width: Math.max(4, Math.abs(x2 - x1)),
        height: Math.max(4, Math.abs(y2 - y1)),
      };
      break;
    }
    case 'polygon':
    case 'polyline': {
      const pts = (el.attrs['points'] ?? '').match(/[-+]?(?:\d*\.\d+|\d+\.?)/g)?.map(Number) ?? [];
      if (pts.length >= 2) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i + 1 < pts.length; i += 2) {
          if (pts[i] < minX) minX = pts[i];
          if (pts[i + 1] < minY) minY = pts[i + 1];
          if (pts[i] > maxX) maxX = pts[i];
          if (pts[i + 1] > maxY) maxY = pts[i + 1];
        }
        box = { x: minX, y: minY, width: Math.max(4, maxX - minX), height: Math.max(4, maxY - minY) };
      } else {
        box = { x: 0, y: 0, width: 20, height: 20 };
      }
      break;
    }
    case 'text': {
      const fs = Math.max(6, num('font-size', 14));
      const txtLen = Math.max(2, (el.textContent ?? 'Text').length);
      box = { x: num('x'), y: num('y') - fs * 0.85, width: txtLen * fs * 0.58, height: fs * 1.15 };
      break;
    }
    case 'g': {
      if (el.rawInner) {
        const parsed = parseSvgForEditor(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${el.rawInner}</svg>`);
        const boxes = parsed.elements.map(computeElementBBox);
        if (boxes.length > 0) {
          const minX = Math.min(...boxes.map(item => item.x));
          const minY = Math.min(...boxes.map(item => item.y));
          const maxX = Math.max(...boxes.map(item => item.x + item.width));
          const maxY = Math.max(...boxes.map(item => item.y + item.height));
          box = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
        } else box = { x: 0, y: 0, width: 20, height: 20 };
      } else box = { x: 0, y: 0, width: 20, height: 20 };
      break;
    }
    case 'path':
      box = computePathBBox(el.attrs['d'] ?? '');
      break;
    default:
      box = { x: 4, y: 4, width: 40, height: 40 };
  }

  const rotate = /rotate\(\s*([-+]?(?:\d*\.\d+|\d+\.?))(?:[ ,]+([-+]?\d*\.?\d+)[ ,]+([-+]?\d*\.?\d+))?\s*\)/.exec(el.attrs['transform'] ?? '');
  if (rotate) {
    const angle = (Number(rotate[1]) * Math.PI) / 180;
    const cx = rotate[2] === undefined ? box.x + box.width / 2 : Number(rotate[2]);
    const cy = rotate[3] === undefined ? box.y + box.height / 2 : Number(rotate[3]);
    const points = [
      [box.x, box.y], [box.x + box.width, box.y],
      [box.x, box.y + box.height], [box.x + box.width, box.y + box.height],
    ].map(([x, y]) => ({
      x: cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle),
      y: cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle),
    }));
    const minX = Math.min(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxX = Math.max(...points.map(p => p.x));
    const maxY = Math.max(...points.map(p => p.y));
    box = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }
  return { x: box.x + tx, y: box.y + ty, width: box.width, height: box.height };
}

export function translateElement(el: SvgEditorElement, dx: number, dy: number): SvgEditorElement {
  if (dx === 0 && dy === 0) return el;
  const attrs = { ...el.attrs };
  const addNum = (k: string, delta: number, fb = 0) => {
    const cur = parseFloat((attrs[k] ?? '').replace(/px$/i, ''));
    const next = roundCoord((Number.isFinite(cur) ? cur : fb) + delta);
    attrs[k] = String(next);
  };

  switch (el.tag) {
    case 'rect':
    case 'text':
      addNum('x', dx);
      addNum('y', dy);
      break;
    case 'circle':
    case 'ellipse':
      addNum('cx', dx);
      addNum('cy', dy);
      break;
    case 'line':
      addNum('x1', dx);
      addNum('y1', dy);
      addNum('x2', dx);
      addNum('y2', dy);
      break;
    case 'polygon':
    case 'polyline': {
      const pts = (attrs['points'] ?? '').match(/[-+]?(?:\d*\.\d+|\d+\.?)/g)?.map(Number) ?? [];
      const shifted: number[] = [];
      for (let i = 0; i + 1 < pts.length; i += 2) {
        shifted.push(roundCoord(pts[i] + dx), roundCoord(pts[i + 1] + dy));
      }
      attrs['points'] = shifted.join(' ');
      break;
    }
    case 'path':
      attrs['d'] = translatePathD(attrs['d'] ?? '', dx, dy);
      break;
    default: {
      const { tx, ty } = parseTransformTranslate(attrs['transform']);
      const nx = roundCoord(tx + dx);
      const ny = roundCoord(ty + dy);
      const rest = (attrs['transform'] ?? '').replace(/translate\([^)]*\)/g, '').trim();
      attrs['transform'] = `translate(${nx}, ${ny})${rest ? ' ' + rest : ''}`;
    }
  }
  return { ...el, attrs };
}

export function rotateElementTo(el: SvgEditorElement, degrees: number): SvgEditorElement {
  const box = computeElementBBox(el);
  const cx = roundCoord(box.x + box.width / 2);
  const cy = roundCoord(box.y + box.height / 2);
  const existing = el.attrs['transform'] ?? '';
  const rest = existing.replace(/rotate\([^)]*\)/g, '').trim();
  const rotation = degrees % 360 === 0 ? '' : `rotate(${roundCoord(degrees)} ${cx} ${cy})`;
  return {
    ...el,
    attrs: { ...el.attrs, transform: [rest, rotation].filter(Boolean).join(' ') },
  };
}

export function resizeElementToBBox(el: SvgEditorElement, newBox: SvgBBox): SvgEditorElement {
  const w = Math.max(2, roundCoord(newBox.width));
  const h = Math.max(2, roundCoord(newBox.height));
  const x = roundCoord(newBox.x);
  const y = roundCoord(newBox.y);
  const attrs = { ...el.attrs };

  switch (el.tag) {
    case 'rect':
      attrs['x'] = String(x);
      attrs['y'] = String(y);
      attrs['width'] = String(w);
      attrs['height'] = String(h);
      break;
    case 'circle': {
      const r = roundCoord(Math.max(2, Math.max(w, h) / 2));
      attrs['cx'] = String(roundCoord(x + r));
      attrs['cy'] = String(roundCoord(y + r));
      attrs['r'] = String(r);
      break;
    }
    case 'ellipse':
      attrs['cx'] = String(roundCoord(x + w / 2));
      attrs['cy'] = String(roundCoord(y + h / 2));
      attrs['rx'] = String(roundCoord(w / 2));
      attrs['ry'] = String(roundCoord(h / 2));
      break;
    case 'line': {
      const oldBox = computeElementBBox(el);
      const x1 = parseFloat(attrs['x1'] ?? '0') || 0;
      const y1 = parseFloat(attrs['y1'] ?? '0') || 0;
      const x2 = parseFloat(attrs['x2'] ?? '0') || 0;
      const y2 = parseFloat(attrs['y2'] ?? '0') || 0;
      const sx = w / Math.max(0.01, oldBox.width);
      const sy = h / Math.max(0.01, oldBox.height);
      attrs['x1'] = String(roundCoord(x + (x1 - oldBox.x) * sx));
      attrs['y1'] = String(roundCoord(y + (y1 - oldBox.y) * sy));
      attrs['x2'] = String(roundCoord(x + (x2 - oldBox.x) * sx));
      attrs['y2'] = String(roundCoord(y + (y2 - oldBox.y) * sy));
      break;
    }
    case 'polygon':
    case 'polyline': {
      const oldBox = computeElementBBox(el);
      const sx = w / Math.max(0.01, oldBox.width);
      const sy = h / Math.max(0.01, oldBox.height);
      const pts = (attrs['points'] ?? '').match(/[-+]?(?:\d*\.\d+|\d+\.?)/g)?.map(Number) ?? [];
      const mapped: number[] = [];
      for (let i = 0; i + 1 < pts.length; i += 2) {
        mapped.push(roundCoord(x + (pts[i] - oldBox.x) * sx), roundCoord(y + (pts[i + 1] - oldBox.y) * sy));
      }
      attrs['points'] = mapped.join(' ');
      break;
    }
    case 'path': {
      const oldBox = computeElementBBox(el);
      attrs['d'] = scalePathD(attrs['d'] ?? '', oldBox, { x, y, width: w, height: h });
      break;
    }
    case 'text': {
      const oldBox = computeElementBBox(el);
      const curFs = parseFloat(attrs['font-size'] ?? '14') || 14;
      const ratio = h / Math.max(4, oldBox.height);
      const nextFs = Math.max(6, roundCoord(curFs * ratio));
      attrs['font-size'] = String(nextFs);
      attrs['x'] = String(x);
      attrs['y'] = String(roundCoord(y + nextFs * 0.85));
      break;
    }
  }
  return { ...el, attrs };
}

export function buildPolygonPoints(
  cx: number,
  cy: number,
  outerR: number,
  sides: number,
  starInnerRatio?: number
): string {
  const pts: number[] = [];
  const total = starInnerRatio ? sides * 2 : sides;
  for (let i = 0; i < total; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / total;
    const r = starInnerRatio && i % 2 === 1 ? outerR * starInnerRatio : outerR;
    pts.push(roundCoord(cx + Math.cos(angle) * r), roundCoord(cy + Math.sin(angle) * r));
  }
  return pts.join(' ');
}

export function createShapeElement(
  tool: Exclude<SvgDrawTool, 'select'>,
  box: SvgBBox,
  style: { fill: string; stroke: string; strokeWidth: number; starPoints?: number },
  idSuffix: number
): SvgEditorElement {
  const x = roundCoord(box.x);
  const y = roundCoord(box.y);
  const w = Math.max(4, roundCoord(box.width));
  const h = Math.max(4, roundCoord(box.height));
  const baseStyle: Record<string, string> = {
    fill: tool === 'line' || tool === 'path' ? 'none' : style.fill,
    stroke: style.stroke,
    'stroke-width': String(style.strokeWidth),
  };

  switch (tool) {
    case 'rect': {
      const id = `rect-${idSuffix}`;
      return {
        id,
        tag: 'rect',
        label: `Rect ${idSuffix}`,
        attrs: { id, x: String(x), y: String(y), width: String(w), height: String(h), rx: '6', ...baseStyle },
        visible: true,
      };
    }
    case 'circle': {
      const id = `circle-${idSuffix}`;
      const r = roundCoord(Math.max(4, Math.min(w, h) / 2));
      return {
        id,
        tag: 'circle',
        label: `Circle ${idSuffix}`,
        attrs: { id, cx: String(roundCoord(x + w / 2)), cy: String(roundCoord(y + h / 2)), r: String(r), ...baseStyle },
        visible: true,
      };
    }
    case 'ellipse': {
      const id = `ellipse-${idSuffix}`;
      return {
        id,
        tag: 'ellipse',
        label: `Ellipse ${idSuffix}`,
        attrs: {
          id,
          cx: String(roundCoord(x + w / 2)),
          cy: String(roundCoord(y + h / 2)),
          rx: String(roundCoord(w / 2)),
          ry: String(roundCoord(h / 2)),
          ...baseStyle,
        },
        visible: true,
      };
    }
    case 'line': {
      const id = `line-${idSuffix}`;
      return {
        id,
        tag: 'line',
        label: `Line ${idSuffix}`,
        attrs: {
          id,
          x1: String(x),
          y1: String(y),
          x2: String(roundCoord(x + w)),
          y2: String(roundCoord(y + h)),
          stroke: style.stroke === 'none' ? style.fill : style.stroke,
          'stroke-width': String(Math.max(1, style.strokeWidth)),
          'stroke-linecap': 'round',
        },
        visible: true,
      };
    }
    case 'polygon': {
      const id = `polygon-${idSuffix}`;
      const r = roundCoord(Math.max(6, Math.min(w, h) / 2));
      return {
        id,
        tag: 'polygon',
        label: `Polygon ${idSuffix}`,
        attrs: {
          id,
          points: buildPolygonPoints(x + w / 2, y + h / 2, r, style.starPoints ?? 6),
          ...baseStyle,
        },
        visible: true,
      };
    }
    case 'star': {
      const id = `star-${idSuffix}`;
      const r = roundCoord(Math.max(6, Math.min(w, h) / 2));
      return {
        id,
        tag: 'polygon',
        label: `Star ${idSuffix}`,
        attrs: {
          id,
          points: buildPolygonPoints(x + w / 2, y + h / 2, r, style.starPoints ?? 5, 0.45),
          ...baseStyle,
          'stroke-linejoin': 'round',
        },
        visible: true,
      };
    }
    case 'path': {
      const id = `path-${idSuffix}`;
      return {
        id,
        tag: 'path',
        label: `Path ${idSuffix}`,
        attrs: {
          id,
          d: `M${x} ${roundCoord(y + h / 2)} L${roundCoord(x + w / 2)} ${y} L${roundCoord(x + w)} ${roundCoord(y + h / 2)}`,
          fill: 'none',
          stroke: style.stroke === 'none' ? style.fill : style.stroke,
          'stroke-width': String(Math.max(1, style.strokeWidth)),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
        visible: true,
      };
    }
    case 'text': {
      const id = `text-${idSuffix}`;
      return {
        id,
        tag: 'text',
        label: `Text ${idSuffix}`,
        attrs: {
          id,
          x: String(x),
          y: String(roundCoord(y + 18)),
          'font-size': '16',
          'font-family': 'system-ui, sans-serif',
          'font-weight': '700',
          fill: style.fill === 'none' ? '#0f172a' : style.fill,
        },
        textContent: 'SVG',
        visible: true,
      };
    }
  }
}
