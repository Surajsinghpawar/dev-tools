import { Component, computed, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { readFavorites, toggleFavoritePath, writeFavorites } from '../shared/favorites';
import { TOOL_CATALOG, TOOL_CATEGORY_GROUPS, ToolGroupId } from '../shared/tool-catalog';

@Component({
  selector: 'app-tools-hub',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatIconModule],
  templateUrl: './tools-hub.html',
  styleUrl: './tools-hub.scss',
})
export class ToolsHubComponent implements OnInit {
  readonly groups = TOOL_CATEGORY_GROUPS;
  readonly tools = TOOL_CATALOG;

  readonly query = signal('');
  readonly selectedGroup = signal<ToolGroupId | 'all' | 'starred'>('all');
  readonly favoritePaths = signal<string[]>([]);

  readonly filteredSections = computed(() => {
    const q = this.query().trim().toLowerCase();
    const sel = this.selectedGroup();
    const favSet = new Set(this.favoritePaths());

    const matches = (t: (typeof TOOL_CATALOG)[number]) => {
      if (sel === 'starred' && !favSet.has(t.path)) return false;
      if (sel !== 'all' && sel !== 'starred' && t.group !== sel) return false;
      if (!q) return true;
      return (
        t.label.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.keywords.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    };

    return this.groups
      .map(g => ({
        ...g,
        items: this.tools.filter(t => t.group === g.id && matches(t)),
      }))
      .filter(s => s.items.length > 0);
  });

  readonly totalShown = computed(() =>
    this.filteredSections().reduce((acc, s) => acc + s.items.length, 0)
  );

  ngOnInit(): void {
    const valid = new Set(this.tools.map(t => t.path));
    this.favoritePaths.set(readFavorites(valid));
  }

  isFavorite(path: string): boolean {
    return this.favoritePaths().includes(path);
  }

  toggleFavorite(path: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const next = toggleFavoritePath(this.favoritePaths(), path);
    this.favoritePaths.set(next);
    writeFavorites(next);
  }
}
