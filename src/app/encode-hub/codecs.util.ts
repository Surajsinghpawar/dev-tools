export function encodeBase64(text: string, urlSafe = false): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const encoded = btoa(binary);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

export function decodeBase64(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (cleaned.length % 4)) % 4;
  const padded = cleaned + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00A0',
  copy: '\u00A9', reg: '\u00AE', trade: '\u2122', mdash: '\u2014', ndash: '\u2013',
  hellip: '\u2026', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201C', rdquo: '\u201D',
  laquo: '\u00AB', raquo: '\u00BB', bull: '\u2022', middot: '\u00B7', times: '\u00D7',
  divide: '\u00F7', plusmn: '\u00B1', deg: '\u00B0', euro: '\u20AC', pound: '\u00A3',
  yen: '\u00A5', cent: '\u00A2', sect: '\u00A7', para: '\u00B6',
};

const BASIC_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function encodeHtmlEntities(text: string, encodeNonAscii = false): string {
  let out = '';
  for (const ch of text) {
    if (BASIC_ESCAPE[ch]) {
      out += BASIC_ESCAPE[ch];
    } else if (encodeNonAscii) {
      const code = ch.codePointAt(0)!;
      out += code > 127 ? `&#${code};` : ch;
    } else {
      out += ch;
    }
  }
  return out;
}

export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (full, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const code = parseInt(body.slice(2), 16);
      if (Number.isFinite(code) && code >= 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)) {
        return String.fromCodePoint(code);
      }
      return full;
    }
    if (body.startsWith('#')) {
      const code = parseInt(body.slice(1), 10);
      if (Number.isFinite(code) && code >= 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)) {
        return String.fromCodePoint(code);
      }
      return full;
    }
    return NAMED_ENTITIES[body] ?? full;
  });
}

export function encodeHex(text: string, uppercase = false, spaced = false): string {
  const bytes = new TextEncoder().encode(text);
  const hexBytes = Array.from(bytes, b => {
    const h = b.toString(16).padStart(2, '0');
    return uppercase ? h.toUpperCase() : h;
  });
  return spaced ? hexBytes.join(' ') : hexBytes.join('');
}

export function decodeHex(raw: string): string {
  const cleaned = raw.trim().replace(/^0x/i, '').replace(/[\s:\-]+/g, '');
  if (!cleaned) return '';
  if (cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) {
    throw new Error('Invalid hex string (must contain an even number of hex digits)');
  }
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function encodeUnicodeEscapes(text: string, escapeAll = false): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (escapeAll || code > 127) {
      out += '\\u' + code.toString(16).padStart(4, '0');
    } else {
      out += text[i];
    }
  }
  return out;
}

export function decodeUnicodeEscapes(raw: string): string {
  return raw
    .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (full, hex: string) => {
      const code = parseInt(hex, 16);
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : full;
    })
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}
