export interface SvgOptimizeResult {
  optimized: string;
  beforeBytes: number;
  afterBytes: number;
  savedPercent: number;
  dataUri: string;
}

export const SAMPLE_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generator: Designer Pro 24.0 -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64.0000 64.0000" width="64" height="64">
  <title>Shield Logo</title>
  <desc>Generated icon layer</desc>
  <metadata>Copyright Example</metadata>
  <g id="Layer_1" data-name="Layer 1">
    <path d="M 32.0000 4.0000 L 56.0000 14.0000 V 32.0000 C 56.0000 46.5000 45.2500 57.1250 32.0000 60.0000 C 18.7500 57.1250 8.0000 46.5000 8.0000 32.0000 V 14.0000 Z" fill="#6366f1" />
    <path d="M 24.0000 32.0000 L 30.0000 38.0000 L 42.0000 26.0000" stroke="#ffffff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" />
  </g>
</svg>`;

export function optimizeSvg(
  rawSvg: string,
  opts: { stripMetadata?: boolean; stripComments?: boolean; precision?: number } = {}
): SvgOptimizeResult {
  const beforeBytes = new TextEncoder().encode(rawSvg).length;
  const precision = opts.precision ?? 2;
  let out = rawSvg.trim();
  if (!out || !/<svg\b/i.test(out)) {
    throw new Error('Paste a valid <svg> document first.');
  }

  out = out.replace(/<\?xml[\s\S]*?\?>/gi, '');
  out = out.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
  if (opts.stripComments !== false) {
    out = out.replace(/<!--[\s\S]*?-->/g, '');
  }
  if (opts.stripMetadata !== false) {
    out = out
      .replace(/<metadata\b[\s\S]*?<\/metadata>/gi, '')
      .replace(/<title\b[\s\S]*?<\/title>/gi, '')
      .replace(/<desc\b[\s\S]*?<\/desc>/gi, '')
      .replace(/\s+(?:data-name|xmlns:inkscape|xmlns:sodipodi|inkscape:[a-z0-9-]+|sodipodi:[a-z0-9-]+)="[^"]*"/gi, '');
  }

  // Round verbose decimal coordinates like 32.0000 -> 32 or 45.2567 -> 45.26
  out = out.replace(/(\d+)\.(\d{2,})/g, (_, intPart: string, fracPart: string) => {
    const num = Number(`${intPart}.${fracPart}`);
    if (!Number.isFinite(num)) return `${intPart}.${fracPart}`;
    return Number(num.toFixed(precision)).toString();
  });

  // Remove empty <g></g> wrappers and collapse extra whitespace
  out = out.replace(/<g[^>]*>\s*<\/g>/gi, '');
  out = out.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();

  const afterBytes = new TextEncoder().encode(out).length;
  const savedPercent = beforeBytes > 0 ? Number((((beforeBytes - afterBytes) / beforeBytes) * 100).toFixed(1)) : 0;
  const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(out)}`;
  return { optimized: out, beforeBytes, afterBytes, savedPercent, dataUri };
}
