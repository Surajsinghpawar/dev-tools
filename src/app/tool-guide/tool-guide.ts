import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ToolActionsService } from '../shared/tool-actions.service';
import type { ToolGuideInfo } from './tool-guides.data';

const STORAGE_KEY = 'dev-tools-guide-open';

function readStoredOpenState(): boolean {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
      return false;
    }
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-tool-guide',
  imports: [MatIconModule],
  standalone: true,
  templateUrl: './tool-guide.html',
  styleUrl: './tool-guide.scss'
})
export class ToolGuideComponent {
  private readonly toolActions = inject(ToolActionsService);
  readonly toolPath = input<string>('');
  readonly expanded = signal<boolean>(readStoredOpenState());
  private readonly guidesMap = signal<Record<string, ToolGuideInfo> | null>(null);
  private loadStarted = false;
  private lastGuideTick = this.toolActions.guideOpenTick();

  readonly guide = computed<ToolGuideInfo | null>(() => {
    const path = this.toolPath().trim();
    const map = this.guidesMap();
    return path && map ? (map[path] ?? null) : null;
  });

  constructor() {
    effect(() => {
      const path = this.toolPath().trim();
      if (path && !this.loadStarted) {
        this.loadStarted = true;
        import('./tool-guides.data')
          .then(m => this.guidesMap.set(m.TOOL_GUIDES))
          .catch(() => {});
      }
    });
    effect(() => {
      const tick = this.toolActions.guideOpenTick();
      if (tick !== this.lastGuideTick) {
        this.lastGuideTick = tick;
        this.expanded.set(true);
      }
    });
  }

  toggleExpanded(): void {
    const next = !this.expanded();
    this.expanded.set(next);
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      }
    } catch {
      // Ignore storage errors in private browsing or restricted contexts.
    }
  }
}
