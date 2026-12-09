import { signal, WritableSignal } from '@angular/core';

export type CanvasWheelMode = 'auto' | 'zoom' | 'pan';

export const CANVAS_MIN_ZOOM = 0.25;
export const CANVAS_MAX_ZOOM = 2.5;

export interface CanvasViewportState {
  zoom: WritableSignal<number>;
  panX: WritableSignal<number>;
  panY: WritableSignal<number>;
  wheelMode: WritableSignal<CanvasWheelMode>;
}

export function clampCanvasZoom(value: number, min = CANVAS_MIN_ZOOM, max = CANVAS_MAX_ZOOM): number {
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped * 1000) / 1000;
}

export function createCanvasViewportState(): CanvasViewportState {
  return {
    zoom: signal(1),
    panX: signal(0),
    panY: signal(0),
    wheelMode: signal<CanvasWheelMode>('auto'),
  };
}

/**
 * Zooms the canvas while keeping the diagram point under `(cursorX, cursorY)` anchored
 * relative to the viewport top-left corner.
 */
export function zoomCanvasAtPoint(
  state: Pick<CanvasViewportState, 'zoom' | 'panX' | 'panY'>,
  cursorX: number,
  cursorY: number,
  nextZoomRaw: number,
  minZoom = CANVAS_MIN_ZOOM,
  maxZoom = CANVAS_MAX_ZOOM
): void {
  const prevZoom = state.zoom();
  const nextZoom = clampCanvasZoom(nextZoomRaw, minZoom, maxZoom);
  if (Math.abs(nextZoom - prevZoom) < 0.0001) return;

  const canvasX = (cursorX - state.panX()) / prevZoom;
  const canvasY = (cursorY - state.panY()) / prevZoom;
  state.zoom.set(nextZoom);
  state.panX.set(Math.round((cursorX - canvasX * nextZoom) * 10) / 10);
  state.panY.set(Math.round((cursorY - canvasY * nextZoom) * 10) / 10);
}

/**
 * Classifies a wheel event as trackpad pan vs pinch/mouse-wheel zoom and applies it
 * smoothly. Supports:
 * - Trackpad pinch (`ctrlKey` / `metaKey` wheel) -> cursor-anchored zoom
 * - Trackpad 2-finger pan (`deltaX !== 0` or fine pixel `deltaY`, latched across momentum) -> smooth pan
 * - Mouse scroll wheel (`deltaX === 0` & discrete line/page/notch deltas) -> cursor-anchored zoom
 * - Explicit `'zoom'` or `'pan'` override when desired by the user
 */
export class CanvasWheelController {
  private latchedAction: 'pan' | 'zoom' | null = null;
  private latchedAt = 0;

  handleWheel(
    event: WheelEvent,
    viewportEl: HTMLElement,
    state: CanvasViewportState,
    minZoom = CANVAS_MIN_ZOOM,
    maxZoom = CANVAS_MAX_ZOOM
  ): void {
    const mode = state.wheelMode();
    const isPinchOrMod = event.ctrlKey || event.metaKey;
    const now = Date.now();
    if (now - this.latchedAt > 180) {
      this.latchedAction = null;
    }

    const dx = this.normalizeDelta(event.deltaX, event.deltaMode);
    const dy = this.normalizeDelta(event.deltaY, event.deltaMode);
    if (dx === 0 && dy === 0) return;

    let action: 'pan' | 'zoom';
    if (isPinchOrMod) {
      action = 'zoom';
    } else if (mode === 'zoom') {
      action = 'zoom';
    } else if (mode === 'pan') {
      action = 'pan';
    } else if (event.shiftKey && event.deltaX === 0) {
      // Shift + mouse wheel scrolls horizontally cleanly
      state.panX.update(x => Math.round((x - dy) * 10) / 10);
      event.preventDefault();
      event.stopPropagation();
      return;
    } else if (this.latchedAction) {
      action = this.latchedAction;
    } else {
      const hasHorizontal = Math.abs(event.deltaX) > 0;
      const isFineTrackpad =
        event.deltaMode === 0 &&
        Math.abs(event.deltaY) < 48 &&
        (!Number.isInteger(event.deltaY) || Math.abs(event.deltaY) % 40 !== 0);
      action = hasHorizontal || isFineTrackpad ? 'pan' : 'zoom';
      this.latchedAction = action;
    }
    this.latchedAt = now;

    event.preventDefault();
    event.stopPropagation();

    if (action === 'pan') {
      state.panX.update(x => Math.round((x - dx) * 10) / 10);
      state.panY.update(y => Math.round((y - dy) * 10) / 10);
      return;
    }

    const rect = viewportEl.getBoundingClientRect();
    const cursorX = rect.width > 0 ? event.clientX - rect.left : 360;
    const cursorY = rect.height > 0 ? event.clientY - rect.top : 260;
    const sensitivity = isPinchOrMod ? 0.005 : 0.0018;
    const factor = Math.min(1.35, Math.max(0.72, Math.exp(-dy * sensitivity)));
    zoomCanvasAtPoint(state, cursorX, cursorY, state.zoom() * factor, minZoom, maxZoom);
  }

  private normalizeDelta(delta: number, deltaMode: number): number {
    if (deltaMode === 1) return delta * 24;
    if (deltaMode === 2) return delta * 120;
    return delta;
  }
}

export function cycleCanvasWheelMode(current: CanvasWheelMode): CanvasWheelMode {
  if (current === 'auto') return 'zoom';
  if (current === 'zoom') return 'pan';
  return 'auto';
}

export function wheelModeLabel(mode: CanvasWheelMode): string {
  if (mode === 'zoom') return 'Wheel: Zoom';
  if (mode === 'pan') return 'Wheel: Pan';
  return 'Wheel: Auto';
}

export function wheelModeTooltip(mode: CanvasWheelMode): string {
  if (mode === 'zoom') return 'Scroll wheel zooms canvas · Hold Ctrl or 2-finger drag to pan (click to switch)';
  if (mode === 'pan') return 'Scroll/trackpad pans canvas · Pinch or Ctrl+Scroll zooms (click to switch)';
  return 'Auto: Trackpad 2-finger swipe pans, Pinch & Mouse wheel zoom (click to override)';
}
