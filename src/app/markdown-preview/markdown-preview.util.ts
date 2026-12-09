export type MarkdownInlineSpan =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'italic'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'link'; text: string; href: string };

export type MarkdownBlock =
  | { kind: 'heading'; level: number; spans: MarkdownInlineSpan[] }
  | { kind: 'paragraph'; spans: MarkdownInlineSpan[] }
  | { kind: 'quote'; spans: MarkdownInlineSpan[] }
  | { kind: 'list'; ordered: boolean; items: MarkdownInlineSpan[][] }
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'hr' };

export const SAMPLE_MARKDOWN = `# Dev Tools Release Notes

Inspect **client-side** utilities for *Angular*, \`.NET\`, and \`SQL Server\`.

> Every tool runs 100% locally in your browser.

- Multi-dialect SQL formatting & linting
- Offline **RS256** & **TOTP** verification
- Export clean HTML or [Open Docs](https://angular.dev)

\`\`\`sql
SELECT TOP (10) Id, Email FROM dbo.Users ORDER BY CreatedAt DESC;
\`\`\`

| Feature | Status | Notes |
| --- | --- | --- |
| SQL Dialect | Ready | 8 databases |
| Dark Theme | Ready | WCAG AA contrast |`;

function sanitizeHref(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (/^(?:https?:\/\/|mailto:|#)/i.test(trimmed)) return trimmed;
  return '#';
}

export function parseMarkdownInline(text: string): MarkdownInlineSpan[] {
  const spans: MarkdownInlineSpan[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) spans.push({ kind: 'text', text: text.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith('`')) spans.push({ kind: 'code', text: tok.slice(1, -1) });
    else if (tok.startsWith('**')) spans.push({ kind: 'bold', text: tok.slice(2, -2) });
    else if (tok.startsWith('*')) spans.push({ kind: 'italic', text: tok.slice(1, -1) });
    else {
      const lm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok);
      if (lm) spans.push({ kind: 'link', text: lm[1], href: sanitizeHref(lm[2]) });
    }
    last = re.lastIndex;
  }
  if (last < text.length) spans.push({ kind: 'text', text: text.slice(last) });
  return spans;
}

export function parseMarkdownAst(md: string): MarkdownBlock[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fenceM = /^```(\w*)/.exec(line.trim());
    if (fenceM) {
      const lang = fenceM[1] || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i++]);
      }
      if (i < lines.length) i++;
      blocks.push({ kind: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (/^[-*_]{3,}\s*$/.test(line.trim())) {
      blocks.push({ kind: 'hr' });
      i++;
      continue;
    }

    const hm = /^(#{1,6})\s+(.+)$/.exec(line.trim());
    if (hm) {
      blocks.push({ kind: 'heading', level: hm[1].length, spans: parseMarkdownInline(hm[2]) });
      i++;
      continue;
    }

    if (line.trim().startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ kind: 'quote', spans: parseMarkdownInline(qLines.join(' ')) });
      continue;
    }

    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) {
      const parseCells = (rowLine: string) =>
        rowLine.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const headers = parseCells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(parseCells(lines[i++]));
      }
      blocks.push({ kind: 'table', headers, rows });
      continue;
    }

    const ulM = /^[-*+]\s+(.+)$/.exec(line.trim());
    const olM = /^\d+\.\s+(.+)$/.exec(line.trim());
    if (ulM || olM) {
      const ordered = Boolean(olM);
      const items: MarkdownInlineSpan[][] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        const mItem = ordered ? /^\d+\.\s+(.+)$/.exec(cur) : /^[-*+]\s+(.+)$/.exec(cur);
        if (!mItem) break;
        items.push(parseMarkdownInline(mItem[1]));
        i++;
      }
      blocks.push({ kind: 'list', ordered, items });
      continue;
    }

    const pLines: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(?:#{1,6}\s|>|```|[-*+]\s|\d+\.\s|[-*_]{3,}\s*$)/.test(lines[i].trim())) {
      pLines.push(lines[i++].trim());
    }
    blocks.push({ kind: 'paragraph', spans: parseMarkdownInline(pLines.join(' ')) });
  }
  return blocks;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderSpansToHtml(spans: MarkdownInlineSpan[]): string {
  return spans.map(s => {
    switch (s.kind) {
      case 'bold': return `<strong>${escapeHtml(s.text)}</strong>`;
      case 'italic': return `<em>${escapeHtml(s.text)}</em>`;
      case 'code': return `<code>${escapeHtml(s.text)}</code>`;
      case 'link': return `<a href="${escapeHtml(s.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.text)}</a>`;
      default: return escapeHtml(s.text);
    }
  }).join('');
}

export function renderMarkdownToSafeHtml(md: string): string {
  return parseMarkdownAst(md).map(b => {
    switch (b.kind) {
      case 'heading': return `<h${b.level}>${renderSpansToHtml(b.spans)}</h${b.level}>`;
      case 'paragraph': return `<p>${renderSpansToHtml(b.spans)}</p>`;
      case 'quote': return `<blockquote>${renderSpansToHtml(b.spans)}</blockquote>`;
      case 'hr': return '<hr />';
      case 'code': return `<pre><code class="language-${escapeHtml(b.lang)}">${escapeHtml(b.code)}</code></pre>`;
      case 'list': {
        const tag = b.ordered ? 'ol' : 'ul';
        return `<${tag}>\n${b.items.map(it => `  <li>${renderSpansToHtml(it)}</li>`).join('\n')}\n</${tag}>`;
      }
      case 'table':
        return `<table>\n<thead><tr>${b.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>\n<tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>\n</table>`;
    }
  }).join('\n');
}
