export interface CssStudioState {
  gradType: 'linear' | 'radial';
  angle: number;
  color1: string;
  color2: string;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;
  shadowSpread: number;
  shadowOpacity: number;
  lightSurface?: string;
  lightInk?: string;
  darkSurface?: string;
  darkInk?: string;
}

export function buildCssGradient(state: Pick<CssStudioState, 'gradType' | 'angle' | 'color1' | 'color2'>): string {
  return state.gradType === 'linear'
    ? `linear-gradient(${state.angle}deg, ${state.color1} 0%, ${state.color2} 100%)`
    : `radial-gradient(circle at center, ${state.color1} 0%, ${state.color2} 100%)`;
}

export function buildCssBoxShadow(state: Pick<CssStudioState, 'shadowX' | 'shadowY' | 'shadowBlur' | 'shadowSpread' | 'shadowOpacity'>): string {
  const alpha = Math.max(0, Math.min(1, state.shadowOpacity)).toFixed(2);
  return `${state.shadowX}px ${state.shadowY}px ${state.shadowBlur}px ${state.shadowSpread}px rgba(15, 23, 42, ${alpha})`;
}

export function pxToRem(px: number, rootPx = 16): number {
  if (!Number.isFinite(rootPx) || rootPx <= 0) return 0;
  return Number((px / rootPx).toFixed(4));
}

export function remToPx(rem: number, rootPx = 16): number {
  if (!Number.isFinite(rootPx) || rootPx <= 0) return 0;
  return Number((rem * rootPx).toFixed(2));
}

/** Lightens/brightens a hex color toward white for dark-theme contrast parity. */
export function tintHexForDark(hex: string, amount = 0.28): string {
  const clean = hex.trim().toLowerCase();
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(clean);
  if (!m) return hex;
  const ch = (idx: number) => Math.round(parseInt(m[idx], 16) * (1 - amount) + 255 * amount).toString(16).padStart(2, '0');
  return `#${ch(1)}${ch(2)}${ch(3)}`;
}

/** Builds complete light `:root` and `.dark-theme` CSS variables + utility tokens for export & SVG handoff. */
export function buildCssStudioTokenBundle(state: CssStudioState & { rootPx: number; pxVal: number; remVal: number }): {
  tokensCss: string;
  tokensJson: string;
} {
  const lightSurface = state.lightSurface || '#ffffff';
  const lightInk = state.lightInk || '#0f172a';
  const darkSurface = state.darkSurface || '#0f172a';
  const darkInk = state.darkInk || '#e2e8f0';
  const darkPrimary = tintHexForDark(state.color1, 0.28);
  const darkAccent = tintHexForDark(state.color2, 0.24);
  const gradientCss = buildCssGradient(state);
  const shadowCss = buildCssBoxShadow(state);
  const scale = [12, 14, 16, 18, 20, 24, 32].map(
    p => `  --space-${p}: ${pxToRem(p, state.rootPx)}rem; /* ${p}px */`
  );

  const tokensCss = [
    ':root {',
    `  --icon-primary: ${state.color1};`,
    `  --icon-accent: ${state.color2};`,
    `  --surface-bg: ${lightSurface};`,
    `  --surface-ink: ${lightInk};`,
    `  --surface-gradient: ${gradientCss};`,
    `  --surface-shadow: ${shadowCss};`,
    `  --font-size-base: ${state.remVal}rem; /* ${state.pxVal}px @ ${state.rootPx}px root */`,
    ...scale,
    '}',
    '',
    'html.dark-theme,',
    '[data-theme="dark"] {',
    `  --icon-primary: ${darkPrimary};`,
    `  --icon-accent: ${darkAccent};`,
    `  --surface-bg: ${darkSurface};`,
    `  --surface-ink: ${darkInk};`,
    '}',
    '',
    '.surface-accent {',
    '  background: var(--surface-gradient);',
    '  box-shadow: var(--surface-shadow);',
    '  font-size: var(--font-size-base);',
    '}',
  ].join('\n');

  const tokensJson = JSON.stringify(
    {
      $schema: 'https://tr.designtokens.org/format/',
      'icon-primary': { $type: 'color', light: state.color1, dark: darkPrimary },
      'icon-accent': { $type: 'color', light: state.color2, dark: darkAccent },
      'surface-bg': { $type: 'color', light: lightSurface, dark: darkSurface },
      'surface-ink': { $type: 'color', light: lightInk, dark: darkInk },
      'surface-gradient': { $type: 'gradient', $value: gradientCss },
      'surface-shadow': { $type: 'shadow', $value: shadowCss },
    },
    null,
    2
  );

  return { tokensCss, tokensJson };
}
