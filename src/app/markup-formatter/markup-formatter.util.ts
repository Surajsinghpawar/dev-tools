export type MarkupFormatLang = 'xml' | 'html' | 'css';
export type MarkupFormatMode = 'beautify' | 'minify';

const VOID_HTML_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

export const MARKUP_SAMPLES: Record<MarkupFormatLang, string> = {
  xml: `<orders count="2"><order id="101"><customer>Ada Lovelace</customer><total currency="USD">149.95</total></order><order id="102"><customer>Grace Hopper</customer><total currency="USD">89.00</total></order></orders>`,
  html: `<section class="card"><header><h2>Order #101</h2></header><div class="body"><p>Customer: <strong>Ada Lovelace</strong></p><input type="text" value="paid" /><button type="button">Download</button></div></section>`,
  css: `.card{display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid #cbd5e1;border-radius:10px}.card .title{font-size:15px;font-weight:700;color:#0f172a}`,
};

export function formatXmlOrHtml(raw: string, mode: MarkupFormatMode, isHtml = false, indentStr = '  '): string {
  const input = raw.trim();
  if (!input) return '';
  if (mode === 'minify') {
    return input
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/>\s+</g, '><')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  const tokens = input.replace(/>\s+</g, '><').split(/(<[^>]+>)/g).filter(t => t !== '');
  const lines: string[] = [];
  let depth = 0;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i].trim();
    if (!tok) continue;

    if (!tok.startsWith('<')) {
      lines.push(`${indentStr.repeat(depth)}${tok}`);
      continue;
    }

    if (tok.startsWith('</')) {
      depth = Math.max(0, depth - 1);
      lines.push(`${indentStr.repeat(depth)}${tok}`);
      continue;
    }

    if (tok.startsWith('<?') || tok.startsWith('<!') || tok.endsWith('/>')) {
      lines.push(`${indentStr.repeat(depth)}${tok}`);
      continue;
    }

    const tagMatch = /^<([A-Za-z0-9:_-]+)/.exec(tok);
    const tagName = tagMatch ? tagMatch[1].toLowerCase() : '';
    const isVoid = isHtml && VOID_HTML_TAGS.has(tagName);

    // Keep <tag>text</tag> inline when there is a single text node before closing tag
    const next = tokens[i + 1]?.trim();
    const after = tokens[i + 2]?.trim();
    if (!isVoid && next && !next.startsWith('<') && after?.toLowerCase() === `</${tagName}>`) {
      lines.push(`${indentStr.repeat(depth)}${tok}${next}${after}`);
      i += 2;
      continue;
    }

    lines.push(`${indentStr.repeat(depth)}${tok}`);
    if (!isVoid) depth++;
  }
  return lines.join('\n');
}

export function formatCss(raw: string, mode: MarkupFormatMode, indentStr = '  '): string {
  const input = raw.trim();
  if (!input) return '';
  if (mode === 'minify') {
    return input
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{:;,}])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim();
  }

  let out = '';
  let depth = 0;
  let inString: string | null = null;
  let inComment = false;
  let buf = '';

  const flushDecl = () => {
    const t = buf.trim();
    if (t) out += `${indentStr.repeat(depth)}${t}\n`;
    buf = '';
  };

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inComment) {
      buf += ch;
      if (ch === '*' && input[i + 1] === '/') {
        buf += '/';
        i++;
        inComment = false;
        flushDecl();
      }
      continue;
    }
    if (!inString && ch === '/' && input[i + 1] === '*') {
      flushDecl();
      inComment = true;
      buf = '/*';
      i++;
      continue;
    }
    if (inString) {
      buf += ch;
      if (ch === '\\' && i + 1 < input.length) {
        buf += input[++i];
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      buf += ch;
      continue;
    }
    if (ch === '{') {
      const sel = buf.trim().replace(/\s+/g, ' ');
      out += `${indentStr.repeat(depth)}${sel} {\n`;
      buf = '';
      depth++;
      continue;
    }
    if (ch === '}') {
      flushDecl();
      depth = Math.max(0, depth - 1);
      out += `${indentStr.repeat(depth)}}\n\n`;
      continue;
    }
    if (ch === ';' && depth > 0) {
      const decl = (buf.trim().replace(/\s*:\s*/, ': ') + ';');
      out += `${indentStr.repeat(depth)}${decl}\n`;
      buf = '';
      continue;
    }
    buf += ch;
  }
  flushDecl();
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

export function formatMarkupOrCss(raw: string, lang: MarkupFormatLang, mode: MarkupFormatMode): string {
  if (lang === 'css') return formatCss(raw, mode);
  return formatXmlOrHtml(raw, mode, lang === 'html');
}
