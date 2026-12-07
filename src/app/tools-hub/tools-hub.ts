import { Component, computed, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AppPreferencesService } from '../shared/app-preferences';
import { FavoritesService } from '../shared/favorites';
import { TOOL_CATALOG, TOOL_CATEGORY_GROUPS, ToolCatalogEntry, ToolGroupId } from '../shared/tool-catalog';

interface WorkflowShortcut {
  id: string;
  label: string;
  desc: string;
  path: string;
  icon: string;
}

const FEATURED_WORKFLOWS: WorkflowShortcut[] = [
  { id: 'json', label: 'Format & Rename JSON', desc: 'Case keys, repair JSON & tree inspect', path: '/converter', icon: 'data_object' },
  { id: 'diff', label: 'Compare Payloads', desc: 'Structural JSON & line diff viewer', path: '/diff', icon: 'difference' },
  { id: 'jwt', label: 'Decode JWT / Certs', desc: 'Inspect claims, verify & PEM X.509', path: '/jwt', icon: 'verified_user' },
  { id: 'spring', label: 'Spring Boot & Config', desc: 'YAML ↔ .properties, RestClient & POM', path: '/config-env', icon: 'settings' },
  { id: 'sql', label: 'SQL Format & DDL', desc: 'Beautify SQL, IN lists, Dapper & JPA', path: '/sql-formatter', icon: 'storage' },
];

@Component({
  selector: 'app-tools-hub',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatIconModule],
  templateUrl: './tools-hub.html',
  styleUrl: './tools-hub.scss',
})
export class ToolsHubComponent {
  private readonly favoritesService = inject(FavoritesService);
  private readonly prefs = inject(AppPreferencesService);

  @ViewChild('hubSearchInput') hubSearchInput?: ElementRef<HTMLInputElement>;

  readonly groups = TOOL_CATEGORY_GROUPS;
  readonly tools = TOOL_CATALOG;
  readonly workflows = FEATURED_WORKFLOWS;

  readonly query = signal('');
  readonly selectedGroup = signal<ToolGroupId | 'all' | 'starred'>('all');
  readonly favoritePaths = this.favoritesService.favoritePaths;
  readonly recentPaths = this.prefs.recentPaths;

  private readonly toolsByPath = new Map(this.tools.map(t => [t.path, t]));
  private readonly groupCountsMap = this.groups.reduce<Record<ToolGroupId, number>>(
    (acc, g) => {
      acc[g.id] = this.tools.filter(t => t.group === g.id).length;
      return acc;
    },
    { json: 0, text: 0, sql: 0, security: 0, devops: 0, frameworks: 0 }
  );

  readonly favoriteTools = computed<ToolCatalogEntry[]>(() =>
    this.favoritePaths()
      .map(p => this.toolsByPath.get(p))
      .filter((t): t is ToolCatalogEntry => Boolean(t))
  );

  readonly recentTools = computed<ToolCatalogEntry[]>(() =>
    this.recentPaths()
      .map(p => this.toolsByPath.get(p))
      .filter((t): t is ToolCatalogEntry => Boolean(t))
      .slice(0, 4)
  );

  readonly latestTool = computed<ToolCatalogEntry | null>(() => this.recentTools()[0] ?? null);

  readonly quickJumpTools = computed<Array<{ entry: ToolCatalogEntry; kind: 'starred' | 'recent' }>>(() => {
    const out: Array<{ entry: ToolCatalogEntry; kind: 'starred' | 'recent' }> = [];
    const seen = new Set<string>();
    for (const t of this.recentTools()) {
      if (seen.has(t.path)) continue;
      seen.add(t.path);
      out.push({ entry: t, kind: this.isFavorite(t.path) ? 'starred' : 'recent' });
    }
    for (const t of this.favoriteTools()) {
      if (out.length >= 6) break;
      if (seen.has(t.path)) continue;
      seen.add(t.path);
      out.push({ entry: t, kind: 'starred' });
    }
    return out;
  });

  readonly filteredSections = computed(() => {
    const q = this.query().trim().toLowerCase();
    const sel = this.selectedGroup();
    const favSet = new Set(this.favoritePaths());

    const matches = (t: ToolCatalogEntry) => {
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

  @HostListener('window:keydown', ['$event'])
  onWindowKeydown(event: KeyboardEvent): void {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    event.preventDefault();
    this.hubSearchInput?.nativeElement.focus();
  }

  groupCount(id: ToolGroupId): number {
    return this.groupCountsMap[id] ?? 0;
  }

  isFavorite(path: string): boolean {
    return this.favoritesService.isFavorite(path);
  }

  isRecent(path: string): boolean {
    return this.recentPaths().includes(path);
  }

  toggleFavorite(path: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const next = this.favoritesService.toggle(path);
    if (next.length === 0 && this.selectedGroup() === 'starred') {
      this.selectedGroup.set('all');
    }
  }
}
