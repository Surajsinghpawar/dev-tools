import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LineNumberSettings {
  private readonly activeToolState = signal('');
  private readonly disabledToolsState = signal<ReadonlySet<string>>(new Set());
  private readonly wrapToolsState = signal<ReadonlySet<string>>(new Set());

  readonly activeTool = this.activeToolState.asReadonly();

  setActiveTool(tool: string): void {
    this.activeToolState.set(tool);
  }

  isEnabled(tool: string): boolean {
    return tool !== '' && !this.disabledToolsState().has(tool);
  }

  toggle(tool: string): void {
    const wasDisabled = this.disabledToolsState().has(tool);
    this.disabledToolsState.update(disabledTools => {
      const next = new Set(disabledTools);
      if (wasDisabled) {
        next.delete(tool);
      } else {
        next.add(tool);
      }
      return next;
    });
    if (wasDisabled) {
      this.wrapToolsState.update(wrapTools => {
        if (!wrapTools.has(tool)) return wrapTools;
        const next = new Set(wrapTools);
        next.delete(tool);
        return next;
      });
    }
  }

  isWrapEnabled(tool: string): boolean {
    return this.wrapToolsState().has(tool);
  }

  toggleWrap(tool: string): void {
    const willEnableWrap = !this.wrapToolsState().has(tool);
    this.wrapToolsState.update(wrapTools => {
      const next = new Set(wrapTools);
      if (willEnableWrap) next.add(tool);
      else next.delete(tool);
      return next;
    });
    if (willEnableWrap) {
      this.disabledToolsState.update(disabledTools => {
        if (disabledTools.has(tool)) return disabledTools;
        const next = new Set(disabledTools);
        next.add(tool);
        return next;
      });
    }
  }
}
