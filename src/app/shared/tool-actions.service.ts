import { DestroyRef, Injectable, signal } from '@angular/core';

export interface ToolActionItem {
  id: string;
  label: string;
  icon: string;
  shortcut?: string;
  category?: string;
  disabled?: boolean;
  run: () => void;
}

/**
 * Coordinates current-tool command palette actions, tool-guide expansion requests,
 * and the global keyboard shortcut & context-menu cheat sheet dialog.
 */
@Injectable({ providedIn: 'root' })
export class ToolActionsService {
  private readonly provider = signal<(() => ToolActionItem[]) | null>(null);
  private readonly baseProvider = signal<(() => ToolActionItem[]) | null>(null);
  private readonly openGuideCounter = signal(0);
  readonly shortcutSheetOpen = signal(false);

  readonly guideOpenTick = this.openGuideCounter.asReadonly();

  register(destroyRef: DestroyRef, providerFn: () => ToolActionItem[]): void {
    this.provider.set(providerFn);
    destroyRef.onDestroy(() => {
      if (this.provider() === providerFn) {
        this.provider.set(null);
      }
    });
  }

  /** Registers fallback/ecosystem actions provided by ToolShellComponent without replacing tool-specific actions. */
  registerBase(destroyRef: DestroyRef, providerFn: () => ToolActionItem[]): void {
    this.baseProvider.set(providerFn);
    destroyRef.onDestroy(() => {
      if (this.baseProvider() === providerFn) {
        this.baseProvider.set(null);
      }
    });
  }

  getActiveActions(): ToolActionItem[] {
    const specific = this.provider()?.() ?? [];
    const base = this.baseProvider()?.() ?? [];
    if (!base.length) return specific;
    const seen = new Set(specific.map(a => a.id));
    return [...specific, ...base.filter(a => !seen.has(a.id))];
  }

  requestOpenGuide(): void {
    this.openGuideCounter.update(v => v + 1);
  }

  openShortcutSheet(): void {
    this.shortcutSheetOpen.set(true);
  }

  closeShortcutSheet(): void {
    this.shortcutSheetOpen.set(false);
  }

  toggleShortcutSheet(): void {
    this.shortcutSheetOpen.update(v => !v);
  }
}
