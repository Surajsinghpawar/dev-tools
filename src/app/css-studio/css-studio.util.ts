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
