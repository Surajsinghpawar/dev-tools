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

  getActiveActions(): ToolActionItem[] {
    const fn = this.provider();
    return fn ? fn() : [];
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
