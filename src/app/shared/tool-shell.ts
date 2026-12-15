import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { AppPreferencesService } from './app-preferences';
import { copyToClipboard, getSafeStorage } from './clipboard';
import { normalizeToolPath } from './favorites';
import { ToolActionsService } from './tool-actions.service';
import { resolveRelatedTools, TOOL_CATALOG } from './tool-catalog';
import { ToolHandoffService } from './tool-handoff';
import type { ToolGuideInfo } from '../tool-guide/tool-guides.data';

const GUIDE_STORAGE_KEY = 'dev-tools-guide-open';
const SEEN_GUIDES_STORAGE_KEY = 'dev-tools-seen-guides-v1';

const memorySeenGuides = new Set<string>();

function hasSeenToolGuide(canonical: string): boolean {
  if (memorySeenGuides.has(canonical)) return true;
  try {
    const raw = getSafeStorage()?.getItem(SEEN_GUIDES_STORAGE_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(canonical);
  } catch {
    return false;
  }
}

function markToolGuideSeen(canonical: string): void {
  memorySeenGuides.add(canonical);
  try {
    const storage = getSafeStorage();
    if (!storage) return;
    const raw = storage.getItem(SEEN_GUIDES_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    const next = Array.isArray(list) ? Array.from(new Set([...list, canonical])) : [canonical];
    storage.setItem(SEEN_GUIDES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
}

function readStoredGuideOpen(): boolean {
  try {
    return getSafeStorage()?.getItem(GUIDE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

@Component({
  selector: 'app-tool-shell',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dt-tool-shell">
      <header class="dt-shell-header">
        <div class="dt-shell-bar">
          <div class="dt-shell-title-wrap">
            <span class="dt-shell-icon" aria-hidden="true">
              <mat-icon>{{ resolvedIcon() }}</mat-icon>
            </span>
            <div class="dt-shell-title-text">
              @if (resolvedCategory()) {
                <span class="dt-shell-cat">{{ resolvedCategory() }}</span>
              }
              <h1 class="dt-shell-h1">{{ resolvedTitle() }}</h1>
              @if (resolvedDescription()) {
                <span class="dt-shell-desc" [title]="resolvedDescription()">{{ resolvedDescription() }}</span>
              }
            </div>
          </div>

          <div class="dt-shell-actions">
            <ng-content select="[shellHeaderActions]" />
            @if (guide()) {
              <button
                type="button"
                class="dt-btn-secondary guide-toggle"
                [class.active]="guideOpen()"
                [attr.aria-expanded]="guideOpen()"
                (click)="toggleGuide()"
                title="Show or hide usage guide and supported formats">
                <mat-icon>{{ guideOpen() ? 'expand_less' : 'help_outline' }}</mat-icon>
                <span>{{ guideOpen() ? 'Hide Guide' : 'Guide' }}</span>
              </button>
            }
          </div>
        </div>

        @if (guideOpen() && guide(); as g) {
          <div class="dt-guide-drawer" role="region" aria-label="Tool guide">
            <div class="dt-guide-col">
              <div class="dt-guide-sub">How to use</div>
              <ol class="dt-guide-steps">
                @for (step of g.howToUse; track $index) {
                  <li>{{ step }}</li>
                }
              </ol>
              <div class="dt-guide-recovery" role="note">
                <mat-icon aria-hidden="true">manage_search</mat-icon>
                <span><strong>When a result fails:</strong> use the reported line, field, or rule to correct the input or options, then retry. Your input stays available for editing.</span>
              </div>
            </div>
            <div class="dt-guide-col">
              <div class="dt-guide-sub">Supported Formats &amp; Features</div>
              <div class="dt-guide-chips">
                @for (item of g.formats; track item) {
                  <span class="dt-guide-chip">{{ item }}</span>
                }
              </div>
              @if (g.tip) {
                <div class="dt-guide-tip">
                  <mat-icon aria-hidden="true">tips_and_updates</mat-icon>
                  <span>{{ g.tip }}</span>
                </div>
              }
            </div>
          </div>
        }
      </header>

      @if (hasOptions()) {
        <section class="dt-toolbar-card" aria-label="Tool options">
          <div class="dt-toolbar-row">
            <ng-content select="[toolOptions]" />
            @if (hasExtraOptions()) {
              <button
                type="button"
                class="dt-btn-secondary dt-toolbar-more"
                [class.active]="extraOptionsOpen()"
                [attr.aria-expanded]="extraOptionsOpen()"
                (click)="toggleExtraOptions()"
                [title]="extraOptionsTitle()">
                <mat-icon>tune</mat-icon>
                <span>{{ extraOptionsLabel() }}</span>
              </button>
            }
          </div>
          @if (hasExtraOptions() && extraOptionsOpen()) {
            <div class="dt-toolbar-drawer">
              <ng-content select="[toolExtraOptions]" />
            </div>
          }
        </section>
      }

      <ng-content />

      @if (relatedTools().length > 0) {
        <footer class="dt-related-footer" aria-label="Related tools">
          <span class="dt-related-label">
            <mat-icon aria-hidden="true">hub</mat-icon>
            <span>Related Tools</span>
          </span>
          <div class="dt-related-links">
            @for (rel of relatedTools(); track rel.path) {
              <a class="dt-related-link" [href]="'#/' + rel.path" (click)="navigateTo($event, rel.path)" [title]="rel.summary">
                <mat-icon aria-hidden="true">{{ rel.icon }}</mat-icon>
                <span>{{ rel.label }}</span>
              </a>
            }
          </div>
        </footer>
      }
    </div>
  `,
  styles: [`
    :host { display: block; font-family: var(--dt-font); }
    .dt-guide-drawer {
      display: grid;
      grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
      gap: 16px;
      padding: 12px 16px 14px;
      border-top: 1px solid var(--dt-border);
      background: var(--dt-surface-2);
    }
    @media (max-width: 820px) {
      .dt-guide-drawer { grid-template-columns: minmax(0, 1fr); gap: 12px; }
    }
    .dt-guide-sub {
      font-size: var(--dt-font-xs);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: var(--dt-text-muted);
      margin-bottom: 6px;
    }
    .dt-guide-steps {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      li { font-size: var(--dt-font-sm); line-height: 1.45; color: var(--dt-text); }
    }
    .dt-guide-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .dt-guide-recovery {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      margin-top: 10px;
      color: var(--dt-text-muted);
      font-size: var(--dt-font-xs);
      line-height: 1.45;
      mat-icon { width: 16px; height: 16px; font-size: 16px; flex: 0 0 auto; }
      strong { color: var(--dt-text); }
    }
    .dt-guide-chip {
      padding: 2px 9px;
      border-radius: var(--dt-radius-pill);
      border: 1px solid var(--dt-border);
      background: var(--dt-surface);
      color: var(--dt-text);
      font-size: var(--dt-font-xs);
      font-weight: 500;
    }
    .dt-guide-tip {
      margin-top: 8px;
      display: flex;
      align-items: flex-start;
      gap: 6px;
      padding: 8px 10px;
      border-radius: var(--dt-radius-sm);
      background: var(--dt-accent-soft);
      color: var(--dt-text);
      font-size: var(--dt-font-xs);
      line-height: 1.45;
      mat-icon { font-size: 16px; width: 16px; height: 16px; color: var(--dt-accent-text); flex-shrink: 0; margin-top: 1px; }
    }
    .dt-toolbar-more { margin-left: auto; }
  `],
})
export class ToolShellComponent {
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router, { optional: true });
  private readonly handoff = inject(ToolHandoffService, { optional: true });
  private readonly prefs = inject(AppPreferencesService, { optional: true });

  readonly toolPath = input<string>('');
  readonly title = input<string>('');
  readonly description = input<string>('');
  readonly icon = input<string>('');
  readonly category = input<string>('');
  readonly hasOptions = input<boolean>(true);
  readonly hasExtraOptions = input<boolean>(false);
  readonly extraOptionsLabel = input<string>('Options');
  readonly extraOptionsTitle = input<string>('Configure additional options');
  readonly extraOptionsDefaultOpen = input<boolean>(false);

  readonly guideOpen = signal<boolean>(readStoredGuideOpen());
  readonly extraOptionsOpen = signal<boolean>(false);
  private readonly guidesMap = signal<Record<string, ToolGuideInfo> | null>(null);
  private loadStarted = false;
  private lastGuideTick = this.toolActions.guideOpenTick();
  private extraInitialized = false;

  readonly canonicalPath = computed(() => normalizeToolPath(this.toolPath().trim()));

  readonly catalogEntry = computed(() => {
    const p = this.canonicalPath();
    return p ? TOOL_CATALOG.find(t => t.path === p) ?? null : null;
  });

  readonly guide = computed<ToolGuideInfo | null>(() => {
    const p = this.toolPath().trim();
    const map = this.guidesMap();
    if (!map) return null;
    return map[p] ?? map[this.canonicalPath()] ?? null;
  });

  readonly relatedTools = computed(() => {
    const p = this.canonicalPath();
    return p ? resolveRelatedTools(p, 4) : [];
  });

  readonly resolvedTitle = computed(() =>
    this.title() || this.catalogEntry()?.label || this.guide()?.title || 'Developer Tool'
  );

  readonly resolvedDescription = computed(() =>
    this.description() || this.catalogEntry()?.summary || this.guide()?.summary || ''
  );

  readonly resolvedIcon = computed(() =>
    this.icon() || this.catalogEntry()?.icon || this.guide()?.icon || 'build'
  );

  readonly resolvedCategory = computed(() =>
    this.category() || this.catalogEntry()?.category || this.guide()?.category || ''
  );

  constructor() {
    effect(() => {
      const p = this.toolPath().trim();
      const canonical = this.canonicalPath();
      if (p && !this.loadStarted) {
        this.loadStarted = true;
        if (
          canonical &&
          TOOL_CATALOG.some(tool => tool.path === canonical) &&
          this.prefs?.firstVisitGuide() !== false &&
          !hasSeenToolGuide(canonical)
        ) {
          markToolGuideSeen(canonical);
          this.guideOpen.set(true);
        }
        import('../tool-guide/tool-guides.data')
          .then(m => this.guidesMap.set(m.TOOL_GUIDES))
          .catch(() => {});
      }
    });

    effect(() => {
      const tick = this.toolActions.guideOpenTick();
      if (tick !== this.lastGuideTick) {
        this.lastGuideTick = tick;
        this.guideOpen.set(true);
      }
    });

    effect(() => {
      const def = this.extraOptionsDefaultOpen();
      if (!this.extraInitialized && def) {
        this.extraInitialized = true;
        this.extraOptionsOpen.set(true);
      }
    });

    this.toolActions.registerBase(this.destroyRef, () => {
      const canonical = this.canonicalPath();
      const label = this.resolvedTitle();
      const items = [];
      if (this.guide()) {
        items.push({
          id: 'shell-toggle-guide',
          label: this.guideOpen() ? `Hide ${label} Guide` : `Show ${label} Guide`,
          icon: 'help_outline',
          category: 'Ecosystem',
          run: () => this.toggleGuide(),
        });
      }
      if (canonical && canonical !== 'time-travel' && this.handoff) {
        items.push({
          id: 'shell-time-travel',
          label: `View ${label} History in Time-Travel`,
          icon: 'history',
          category: 'Ecosystem',
          run: () => this.handoff?.send('time-travel', '', { toolFilter: canonical, skipTimeTravel: true }),
        });
      }
      if (canonical && canonical !== 'sidecar' && this.handoff) {
        items.push({
          id: 'shell-sidecar',
          label: `Preview ${label} in Sidecar Studio`,
          icon: 'picture_in_picture',
          category: 'Ecosystem',
          run: () => this.handoff?.send('sidecar', '', { tool: canonical, skipTimeTravel: true }),
        });
      }
      if (canonical) {
        items.push({
          id: 'shell-copy-link',
          label: `Copy Direct Link to ${label}`,
          icon: 'link',
          category: 'Ecosystem',
          run: () => {
            const url =
              typeof window !== 'undefined'
                ? `${window.location.origin}${window.location.pathname}#/${canonical}`
                : `#/${canonical}`;
            void copyToClipboard(url);
          },
        });
      }
      return items;
    });
  }

  toggleGuide(): void {
    const next = !this.guideOpen();
    this.guideOpen.set(next);
    try {
      getSafeStorage()?.setItem(GUIDE_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors.
    }
  }

  toggleExtraOptions(): void {
    this.extraOptionsOpen.update(v => !v);
  }

  navigateTo(event: MouseEvent, path: string): void {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (!this.router) return;
    event.preventDefault();
    this.router.navigateByUrl('/' + path);
  }
}
