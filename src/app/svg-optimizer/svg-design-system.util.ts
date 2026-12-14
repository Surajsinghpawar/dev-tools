import {
  optimizeSvg,
  SvgColorToken,
  SvgOptimizeOptions,
  svgToReactTsx,
} from './svg-optimizer.util';

export interface DesignTokenBinding {
  tokenName: string;
  sourceHex: string;
  lightHex: string;
  darkHex: string;
}

export interface DesignSystemFile {
  path: string;
  label: string;
  language: 'css' | 'json' | 'typescript' | 'xml' | 'html';
  content: string;
}

export interface DesignSystemIconEntry {
  id: string;
  pascalName: string;
  viewBox: string;
  tokenizedSvg: string;
  lightDataUri: string;
  darkDataUri: string;
}

export interface DesignSystemPackage {
  libraryName: string;
  tokens: DesignTokenBinding[];
  icons: DesignSystemIconEntry[];
  files: DesignSystemFile[];
}

export interface ImportedTokenSet {
  light: Record<string, string>;
  dark: Record<string, string>;
  gradientCss?: string;
  shadowCss?: string;
}

const DEFAULT_TOKEN_NAMES = ['--icon-primary', '--icon-accent', '--icon-secondary', '--icon-surface', '--icon-muted'];

/** Normalizes 3-digit `#abc` or 6-digit hex to lowercase `#rrggbb`. */
export function expandHex6(raw: string): string {
  const clean = raw.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  if (/^#[0-9a-f]{6}$/.test(clean)) return clean;
  return clean;
}

function relativeLuminance(hex6: string): number {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(expandHex6(hex6));
  if (!m) return 0.5;
  const conv = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * conv(parseInt(m[1], 16)) + 0.7152 * conv(parseInt(m[2], 16)) + 0.0722 * conv(parseInt(m[3], 16));
}

function mixHex(hex6: string, targetHex: string, ratio: number): string {
  const a = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(expandHex6(hex6));
  const b = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(expandHex6(targetHex));
  if (!a || !b) return hex6;
  const r = Math.round(parseInt(a[1], 16) * (1 - ratio) + parseInt(b[1], 16) * ratio);
  const g = Math.round(parseInt(a[2], 16) * (1 - ratio) + parseInt(b[2], 16) * ratio);
  const bl = Math.round(parseInt(a[3], 16) * (1 - ratio) + parseInt(b[3], 16) * ratio);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

/** Suggests an accessible dark-theme counterpart for any source hex color. */
export function suggestDarkCounterpart(sourceHex: string): string {
  const hex6 = expandHex6(sourceHex);
  const lum = relativeLuminance(hex6);
  if (lum < 0.09) return '#e2e8f0'; // Very dark ink flips light on dark surfaces
  if (lum > 0.86) return '#1e293b'; // Crisp white/paper surface adapts to slate card in dark mode
  if (lum < 0.35) return mixHex(hex6, '#ffffff', 0.32); // Lift saturated mid-dark accents for dark AA contrast
  return hex6;
}

/** Detects whether raw input contains CSS custom properties or Design Token JSON (e.g. from CSS Studio). */
export function looksLikeDesignTokenPayload(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('<')) return false;
  if (/--[a-z0-9-]+\s*:\s*#[0-9a-f]{3,8}/i.test(trimmed)) return true;
  if (trimmed.startsWith('{') && /"(?:\$value|light|dark|--[a-z0-9-]+|primary|accent)"/i.test(trimmed)) return true;
  return false;
}

/** Parses CSS variables (`:root` / `.dark-theme`) or JSON token objects into light/dark override maps. */
export function parseIncomingDesignTokens(raw: string): ImportedTokenSet {
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  let gradientCss: string | undefined;
  let shadowCss: string | undefined;

  const trimmed = raw.trim();
  if (!trimmed) return { light, dark };

  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      for (const [k, v] of Object.entries(obj)) {
        const token = k.startsWith('--') ? k : `--${k.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`;
        if (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v.trim())) {
          light[token] = expandHex6(v);
          dark[token] = suggestDarkCounterpart(v);
        } else if (v && typeof v === 'object' && !Array.isArray(v)) {
          const rec = v as Record<string, unknown>;
          const l = rec['light'] ?? rec['$value'] ?? rec['value'];
          const d = rec['dark'];
          if (typeof l === 'string' && /^#[0-9a-f]{3,8}$/i.test(l.trim())) light[token] = expandHex6(l);
          if (typeof d === 'string' && /^#[0-9a-f]{3,8}$/i.test(d.trim())) dark[token] = expandHex6(d);
          else if (light[token]) dark[token] = suggestDarkCounterpart(light[token]);
        }
      }
      return { light, dark };
    } catch {
      // Fall through to CSS parsing
    }
  }

  // Split optional `.dark-theme` / `[data-theme="dark"]` blocks vs light `:root` blocks
  const blockRe = /([^{}]+)\{([^{}]+)\}/g;
  let bm: RegExpExecArray | null;
  let matchedAnyBlock = false;
  while ((bm = blockRe.exec(trimmed)) !== null) {
    matchedAnyBlock = true;
    const selector = bm[1].toLowerCase();
    const isDarkBlock = selector.includes('dark');
    const targetMap = isDarkBlock ? dark : light;
    const varRe = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
    let vm: RegExpExecArray | null;
    while ((vm = varRe.exec(bm[2])) !== null) {
      const name = vm[1].trim();
      const val = vm[2].trim();
      if (/^#[0-9a-f]{3,8}$/i.test(val)) {
        targetMap[name] = expandHex6(val);
      } else if (name.includes('gradient')) {
        gradientCss = val;
      } else if (name.includes('shadow')) {
        shadowCss = val;
      }
    }
  }

  if (!matchedAnyBlock) {
    const varRe = /(--[a-z0-9-]+)\s*:\s*(#[0-9a-f]{3,8})/gi;
    let vm: RegExpExecArray | null;
    while ((vm = varRe.exec(trimmed)) !== null) {
      light[vm[1].trim()] = expandHex6(vm[2]);
    }
  }

  for (const [k, v] of Object.entries(light)) {
    if (!dark[k]) dark[k] = suggestDarkCounterpart(v);
  }
  return { light, dark, gradientCss, shadowCss };
}

/** Synthesizes semantic light/dark CSS token bindings from extracted SVG palette colors + optional imported token overrides. */
export function buildDefaultTokenBindings(
  colorTokens: readonly SvgColorToken[],
  imported?: ImportedTokenSet | null
): DesignTokenBinding[] {
  const uniqueColors: SvgColorToken[] = [];
  const seenHex = new Set<string>();
  for (const tok of colorTokens) {
    const hex = expandHex6(tok.normalized || tok.color);
    if (!/^#[0-9a-f]{6}$/i.test(hex) || seenHex.has(hex)) continue;
    seenHex.add(hex);
    uniqueColors.push(tok);
  }

  if (uniqueColors.length === 0) {
    const fallbackPrimary = imported?.light['--icon-primary'] || '#6366f1';
    const fallbackDark = imported?.dark['--icon-primary'] || suggestDarkCounterpart(fallbackPrimary);
    return [
      {
        tokenName: '--icon-primary',
        sourceHex: fallbackPrimary,
        lightHex: fallbackPrimary,
        darkHex: fallbackDark,
      },
    ];
  }

  const importedNames = imported ? Object.keys(imported.light).filter(k => k.includes('icon') || k.includes('brand') || k.includes('accent') || k.includes('primary')) : [];

  return uniqueColors.map((tok, idx) => {
    const sourceHex = expandHex6(tok.normalized || tok.color);
    const defaultName = DEFAULT_TOKEN_NAMES[idx] ?? `--icon-color-${idx + 1}`;
    const importedMatch = importedNames[idx];
    const tokenName = importedMatch && importedMatch.startsWith('--icon') ? importedMatch : defaultName;
    const lightHex = (importedMatch && imported?.light[importedMatch]) || (imported?.light[defaultName]) || sourceHex;
    const darkHex =
      (importedMatch && imported?.dark[importedMatch]) ||
      imported?.dark[defaultName] ||
      suggestDarkCounterpart(lightHex);

    return {
      tokenName,
      sourceHex,
      lightHex: expandHex6(lightHex),
      darkHex: expandHex6(darkHex),
    };
  });
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Replaces hardcoded SVG hex fills/strokes with CSS variables (`var(--name, #fallback)`) or concrete theme hexes. */
export function applyTokensToSvg(
  optimizedSvg: string,
  bindings: readonly DesignTokenBinding[],
  mode: 'var' | 'light' | 'dark' = 'var'
): string {
  let out = optimizedSvg;
  for (const b of bindings) {
    const source6 = expandHex6(b.sourceHex);
    const short3 =
      source6[1] === source6[2] && source6[3] === source6[4] && source6[5] === source6[6]
        ? `#${source6[1]}${source6[3]}${source6[5]}`
        : null;
    const patterns = short3 ? [source6, short3] : [source6];
    const replacement =
      mode === 'var'
        ? `var(${b.tokenName}, ${b.lightHex})`
        : mode === 'dark'
          ? b.darkHex
          : b.lightHex;

    for (const pat of patterns) {
      const attrRe = new RegExp(`((?:fill|stroke|stop-color|color)\\s*=\\s*["'])${escapeRegExp(pat)}(["'])`, 'gi');
      out = out.replace(attrRe, `$1${replacement}$2`);
      const styleRe = new RegExp(`((?:fill|stroke|stop-color|color)\\s*:\\s*)${escapeRegExp(pat)}(?=[;"'\\s])`, 'gi');
      out = out.replace(styleRe, `$1${replacement}`);
    }
  }
  return out;
}

function toPascalCase(id: string): string {
  const cleaned = id
    .replace(/\.svg$/i, '')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return cleaned ? (/^\d/.test(cleaned) ? `Icon${cleaned}` : cleaned) : 'IconItem';
}

function extractInnerSvgBody(svgXml: string): { viewBox: string; inner: string } {
  const vbMatch = /\bviewBox\s*=\s*["']([^"']+)["']/i.exec(svgXml);
  const viewBox = vbMatch ? vbMatch[1] : '0 0 24 24';
  const start = svgXml.indexOf('>');
  const end = svgXml.lastIndexOf('</svg>');
  const inner = start !== -1 && end > start ? svgXml.slice(start + 1, end).trim() : '';
  return { viewBox, inner };
}

/**
 * Compiles one or more SVGs + Dark/Light CSS Design Tokens into a downloadable multi-file
 * React + Angular + CSS Token + SVG Sprite + HTML Live Preview library bundle.
 */
export function generateDesignSystemPackage(
  inputs: ReadonlyArray<{ id: string; rawSvg: string }>,
  bindings: readonly DesignTokenBinding[],
  optOptions: SvgOptimizeOptions = {},
  meta?: { libraryName?: string; gradientCss?: string; shadowCss?: string }
): DesignSystemPackage {
  const libraryName = (meta?.libraryName?.trim() || 'design-icons').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
  const usedIds = new Set<string>();
  const icons: DesignSystemIconEntry[] = [];
  const spriteSymbols: string[] = [];
  const reactComponents: string[] = [];
  const iconMapEntries: string[] = [];
  const angularCases: string[] = [];

  for (const item of inputs) {
    if (!item.rawSvg.trim()) continue;
    const baseId = item.id
      .replace(/\.svg$/i, '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'icon';
    let id = baseId;
    let seq = 2;
    while (usedIds.has(id)) id = `${baseId}-${seq++}`;
    usedIds.add(id);

    try {
      const opt = optimizeSvg(item.rawSvg, { ...optOptions, prettify: false, responsiveViewBox: true });
      const tokenizedSvg = applyTokensToSvg(opt.optimized, bindings, 'var');
      const lightSvg = applyTokensToSvg(opt.optimized, bindings, 'light');
      const darkSvg = applyTokensToSvg(opt.optimized, bindings, 'dark');
      const pascalName = toPascalCase(id);
      const { viewBox, inner } = extractInnerSvgBody(tokenizedSvg);

      icons.push({
        id,
        pascalName,
        viewBox,
        tokenizedSvg,
        lightDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(lightSvg)}`,
        darkDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(darkSvg)}`,
      });

      spriteSymbols.push(`  <symbol id="icon-${id}" viewBox="${viewBox}">${inner}</symbol>`);

      const tsxFn = svgToReactTsx(tokenizedSvg, `${pascalName}Icon`)
        .replace(/^import type \{ SVGProps \} from 'react';\s*\n*/, '')
        .trim();
      reactComponents.push(tsxFn);
      iconMapEntries.push(`  '${id}': ${pascalName}Icon,`);
      angularCases.push(`  '${id}': { viewBox: '${viewBox}', markup: \`${inner.replace(/`/g, '\\`')}\` },`);
    } catch {
      // Skip invalid SVG entry in bundle gracefully
    }
  }

  // 1. tokens.css
  const lightLines = bindings.map(b => `  ${b.tokenName}: ${b.lightHex};`);
  const darkLines = bindings.map(b => `  ${b.tokenName}: ${b.darkHex};`);
  if (meta?.gradientCss) lightLines.push(`  --ds-surface-gradient: ${meta.gradientCss};`);
  if (meta?.shadowCss) lightLines.push(`  --ds-surface-shadow: ${meta.shadowCss};`);

  const tokensCss = [
    `/* ${libraryName} Design Tokens — Light & Dark Theme CSS Variables */`,
    ':root {',
    ...lightLines,
    '  --icon-size-sm: 1rem;',
    '  --icon-size-md: 1.5rem;',
    '  --icon-size-lg: 2rem;',
    '}',
    '',
    'html.dark-theme,',
    '[data-theme="dark"] {',
    ...darkLines,
    '}',
    '',
    '.ds-icon {',
    '  display: inline-block;',
    '  width: var(--icon-size-md);',
    '  height: var(--icon-size-md);',
    '  vertical-align: middle;',
    '  flex-shrink: 0;',
    '}',
    '.ds-icon--sm { width: var(--icon-size-sm); height: var(--icon-size-sm); }',
    '.ds-icon--lg { width: var(--icon-size-lg); height: var(--icon-size-lg); }',
    '',
  ].join('\n');

  // 2. tokens.json
  const tokenJsonObj: Record<string, unknown> = {
    $schema: 'https://tr.designtokens.org/format/',
    library: libraryName,
    tokens: Object.fromEntries(
      bindings.map(b => [
        b.tokenName.replace(/^--/, ''),
        { $type: 'color', $value: b.lightHex, light: b.lightHex, dark: b.darkHex },
      ])
    ),
    icons: icons.map(i => ({ id: i.id, component: `${i.pascalName}Icon`, viewBox: i.viewBox })),
  };
  const tokensJson = JSON.stringify(tokenJsonObj, null, 2);

  // 3. icons.react.tsx
  const iconNamesUnion = icons.length ? icons.map(i => `'${i.id}'`).join(' | ') : `'icon'`;
  const iconsReactTsx = [
    `import type { SVGProps } from 'react';`,
    `import './tokens.css';`,
    '',
    `export type ${toPascalCase(libraryName)}Name = ${iconNamesUnion};`,
    '',
    ...reactComponents,
    '',
    `export const ICON_REGISTRY = {\n${iconMapEntries.join('\n')}\n} as const;`,
    '',
    `export function AppIcon({ name, size = 24, ...props }: { name: ${toPascalCase(libraryName)}Name; size?: number } & SVGProps<SVGSVGElement>) {`,
    `  const Cmp = ICON_REGISTRY[name];`,
    `  return <Cmp width={size} height={size} {...props} />;`,
    `}`,
    '',
  ].join('\n');

  // 4. icons.angular.ts
  const iconsAngularTs = [
    `import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';`,
    `import { DomSanitizer } from '@angular/platform-browser';`,
    '',
    `export type ${toPascalCase(libraryName)}Name = ${iconNamesUnion};`,
    '',
    `export const ICON_MAP: Record<${toPascalCase(libraryName)}Name, { viewBox: string; markup: string }> = {`,
    ...angularCases,
    `};`,
    '',
    `@Component({`,
    `  selector: 'ds-icon',`,
    `  standalone: true,`,
    `  changeDetection: ChangeDetectionStrategy.OnPush,`,
    `  template: \``,
    `    <svg`,
    `      class="ds-icon"`,
    `      [attr.width]="size()"`,
    `      [attr.height]="size()"`,
    `      [attr.viewBox]="entry().viewBox"`,
    `      aria-hidden="true"`,
    `      [innerHTML]="safeHtml()">`,
    `    </svg>`,
    `  \`,`,
    `})`,
    `export class DsIconComponent {`,
    `  private readonly sanitizer = inject(DomSanitizer);`,
    `  readonly name = input.required<${toPascalCase(libraryName)}Name>();`,
    `  readonly size = input<number>(24);`,
    `  readonly entry = computed(() => ICON_MAP[this.name()]);`,
    `  readonly safeHtml = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.entry().markup));`,
    `}`,
    '',
  ].join('\n');

  // 5. icons-sprite.svg
  const spriteSvg = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n${spriteSymbols.join('\n')}\n</svg>\n`;

  // 6. preview.html
  const previewCards = icons
    .map(i => `<div class="card"><div class="ico">${i.tokenizedSvg}</div><span>${i.id}</span></div>`)
    .join('\n      ');
  const previewHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${libraryName} — Live Token Preview</title>
  <link rel="stylesheet" href="./tokens.css" />
  <style>
    body { margin: 24px; font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; transition: background .2s, color .2s; }
    html.dark-theme body { background: #0b1120; color: #e2e8f0; }
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px; }
    .card { padding: 14px; border-radius: 10px; border: 1px solid rgba(148,163,184,.3); display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .ico svg { width: 32px; height: 32px; }
    button { padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(148,163,184,.4); cursor: pointer; font-weight: 600; }
  </style>
</head>
<body>
  <div class="bar">
    <h2>${libraryName} (${icons.length} icons)</h2>
    <button onclick="document.documentElement.classList.toggle('dark-theme')">Toggle Dark / Light</button>
  </div>
  <div class="grid">
      ${previewCards}
  </div>
</body>
</html>
`;

  return {
    libraryName,
    tokens: [...bindings],
    icons,
    files: [
      { path: 'tokens.css', label: 'tokens.css', language: 'css', content: tokensCss },
      { path: 'icons.react.tsx', label: 'icons.react.tsx', language: 'typescript', content: iconsReactTsx },
      { path: 'icons.angular.ts', label: 'icons.angular.ts', language: 'typescript', content: iconsAngularTs },
      { path: 'tokens.json', label: 'tokens.json', language: 'json', content: tokensJson },
      { path: 'icons-sprite.svg', label: 'icons-sprite.svg', language: 'xml', content: spriteSvg },
      { path: 'preview.html', label: 'preview.html', language: 'html', content: previewHtml },
    ],
  };
}
