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
    this.disabledToolsState.update(disabledTools => {
      const next = new Set(disabledTools);
      if (next.has(tool)) {
        next.delete(tool);
      } else {
        next.add(tool);
      }
      return next;
    });
  }

  isWrapEnabled(tool: string): boolean {
    return this.wrapToolsState().has(tool);
  }

  toggleWrap(tool: string): void {
    this.wrapToolsState.update(wrapTools => {
      const next = new Set(wrapTools);
      if (next.has(tool)) next.delete(tool);
      else next.add(tool);
      return next;
    });
  }
}
