import { Component, computed, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TOOL_GUIDES, ToolGuideInfo } from './tool-guides.data';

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
  selector: 'app-tool-guide',
  imports: [MatIconModule],
  standalone: true,
  templateUrl: './tool-guide.html',
  styleUrl: './tool-guide.scss'
})
export class ToolGuideComponent {
  readonly toolPath = input<string>('');
  readonly expanded = signal<boolean>(readStoredOpenState());

  readonly guide = computed<ToolGuideInfo | null>(() => {
    const path = this.toolPath().trim();
    return path ? (TOOL_GUIDES[path] ?? null) : null;
  });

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
