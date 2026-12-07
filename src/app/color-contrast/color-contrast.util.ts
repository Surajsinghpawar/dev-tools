export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface ColorFormats {
  hex: string;
  rgb: string;
  hsl: string;
}

export interface ContrastResult {
  ratio: number;
  ratioLabel: string;
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
  fg: RgbaColor;
  bg: RgbaColor;
  fgFormats: ColorFormats;
  bgFormats: ColorFormats;
  cssSnippet: string;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs((hn / 60) % 2 - 1));
  const m = ln - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [clampByte((r1 + m) * 255), clampByte((g1 + m) * 255), clampByte((b1 + m) * 255)];
}

/** Parses HEX (#RGB/#RRGGBB/#RRGGBBAA), rgb()/rgba(), and hsl()/hsla() strings. */
export function parseColor(input: string): RgbaColor | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;

  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (/^[0-9a-f]{3}$/.test(hex)) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
        a: 1,
      };
    }
    if (/^[0-9a-f]{6}$/.test(hex) || /^[0-9a-f]{8}$/.test(hex)) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: hex.length === 8 ? Number((parseInt(hex.slice(6, 8), 16) / 255).toFixed(3)) : 1,
      };
    }
    return null;
  }

  const rgbMatch = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(s);
  if (rgbMatch) {
    let alpha = 1;
    if (rgbMatch[4] !== undefined) {
      alpha = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
    }
    return {
      r: clampByte(Number(rgbMatch[1])),
      g: clampByte(Number(rgbMatch[2])),
      b: clampByte(Number(rgbMatch[3])),
      a: Math.max(0, Math.min(1, alpha)),
    };
  }

  const hslMatch = /^hsla?\(\s*(-?[\d.]+)(?:deg)?\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(s);
  if (hslMatch) {
    const [r, g, b] = hslToRgb(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
    let alpha = 1;
    if (hslMatch[4] !== undefined) {
      alpha = hslMatch[4].endsWith('%') ? parseFloat(hslMatch[4]) / 100 : parseFloat(hslMatch[4]);
    }
    return { r, g, b, a: Math.max(0, Math.min(1, alpha)) };
  }

  return null;
}

export function formatColorFormats(c: RgbaColor): ColorFormats {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0');
  const hex = `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`;
  const rgb = c.a < 1 ? `rgba(${c.r}, ${c.g}, ${c.b}, ${Number(c.a.toFixed(2))})` : `rgb(${c.r}, ${c.g}, ${c.b})`;

  const rn = c.r / 255, gn = c.g / 255, bn = c.b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h *= 60;
  }
  const hsl = `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  return { hex, rgb, hsl };
}

function channelLum(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(c: RgbaColor): number {
  return 0.2126 * channelLum(c.r) + 0.7152 * channelLum(c.g) + 0.0722 * channelLum(c.b);
}

function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  if (fg.a >= 1) return fg;
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

/** Computes WCAG 2.1 contrast ratio, pass/fail levels, converted color formats, and CSS snippet. */
export function evaluateContrast(fgInput: string, bgInput: string): ContrastResult {
  const fg = parseColor(fgInput);
  const bg = parseColor(bgInput);
  if (!fg) throw new Error(`Invalid foreground color "${fgInput}". Use HEX, rgb(), or hsl().`);
  if (!bg) throw new Error(`Invalid background color "${bgInput}". Use HEX, rgb(), or hsl().`);

  const effectiveFg = compositeOver(fg, bg);
  const l1 = relativeLuminance(effectiveFg);
  const l2 = relativeLuminance(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const rounded = Number(ratio.toFixed(2));
  const fgFormats = formatColorFormats(fg);
  const bgFormats = formatColorFormats(bg);

  const fgCss = fg.a < 1 ? fgFormats.rgb : fgFormats.hex;
  const bgCss = bg.a < 1 ? bgFormats.rgb : bgFormats.hex;
  const cssSnippet = `:root {\n  --surface-bg: ${bgCss};\n  --surface-fg: ${fgCss};\n  --surface-fg-rgb: ${fgFormats.rgb};\n  --surface-bg-hsl: ${bgFormats.hsl};\n}`;

  return {
    ratio: rounded,
    ratioLabel: `${rounded}:1`,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
    aaaLarge: ratio >= 4.5,
    fg,
    bg,
    fgFormats,
    bgFormats,
    cssSnippet,
  };
}

/** Lightens or darkens the foreground color cleanly toward the closest shade meeting targetRatio against bg. */
export function suggestContrastForeground(fgInput: string, bgInput: string, targetRatio = 4.5): string | null {
  const fg = parseColor(fgInput);
  const bg = parseColor(bgInput);
  if (!fg || !bg) return null;
  const bgLum = relativeLuminance(bg);
  const ratioForRgb = (c: RgbaColor) => {
    const l1 = relativeLuminance(compositeOver(c, bg));
    return (Math.max(l1, bgLum) + 0.05) / (Math.min(l1, bgLum) + 0.05);
  };
  if (ratioForRgb(fg) >= targetRatio) return formatColorFormats(fg).hex;

  const tryDirection = (targetR: number, targetG: number, targetB: number): { hex: string; steps: number } | null => {
    let low = 0;
    let high = 1;
    let bestHex: string | null = null;
    for (let i = 0; i < 16; i++) {
      const t = (low + high) / 2;
      const cand: RgbaColor = {
        r: clampByte(fg.r + (targetR - fg.r) * t),
        g: clampByte(fg.g + (targetG - fg.g) * t),
        b: clampByte(fg.b + (targetB - fg.b) * t),
        a: 1,
      };
      if (ratioForRgb(cand) >= targetRatio) {
        bestHex = formatColorFormats(cand).hex;
        high = t;
      } else {
        low = t;
      }
    }
    return bestHex ? { hex: bestHex, steps: high } : null;
  };

  const lighter = tryDirection(255, 255, 255);
  const darker = tryDirection(0, 0, 0);
  if (lighter && darker) return lighter.steps <= darker.steps ? lighter.hex : darker.hex;
  return (lighter ?? darker)?.hex ?? null;
}
