import { Component, computed, DestroyRef, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AppPreferencesService } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { ContextMenuService } from '../shared/context-menu.service';
import { FavoritesService } from '../shared/favorites';
import {
  BUILTIN_PIPELINE_RECIPES,
  PIPELINE_STEP_DEFS,
  PipelineRecipe,
  PipelineStepKind,
  readCustomRecipes,
  runPipelineSteps,
  writeCustomRecipes,
} from '../shared/pipeline.util';
import { ToolActionsService } from '../shared/tool-actions.service';
import {
  DetectedInputSuggestion,
  detectPayloadToolSuggestions,
  scoreFuzzyToolMatch,
  TOOL_CATALOG,
  TOOL_CATEGORY_GROUPS,
  ToolCatalogEntry,
  ToolGroupId,
} from '../shared/tool-catalog';
import { ToolHandoffService } from '../shared/tool-handoff';
import { openToolNavContextMenu } from '../shared/tool-context-menu';

interface WorkflowShortcut {
  id: string;
  label: string;
  desc: string;
  path: string;
  icon: string;
}

const FEATURED_WORKFLOWS: WorkflowShortcut[] = [
  { id: 'xray', label: 'X-Ray Omni-Paste', desc: 'Peel nested logs, JWT, Base64, cURL & redact secrets', path: '/xray', icon: 'biotech' },
  { id: 'node-pipeline', label: 'Visual Node Pipeline', desc: 'Branching node graph chaining JSON, SQL, Regex & Codegen', path: '/node-pipeline', icon: 'device_hub' },
  { id: 'fullstack-slice', label: 'Full-Stack .zip Slice', desc: 'One DDL or JSON → SQL + .NET + Angular .zip bundle', path: '/fullstack-slice', icon: 'folder_zip' },
  { id: 'sql-playground', label: 'In-Browser SQL Playground', desc: 'Query JSON & CSV live with JOIN, GROUP BY & DDL', path: '/sql-playground', icon: 'query_stats' },
  { id: 'war-room', label: 'P2P War Room', desc: 'Zero-server WebRTC + QR synced diff & scratchpad', path: '/war-room', icon: 'podcasts' },
  { id: 'webmcp', label: 'WebMCP Agent Bridge', desc: 'Expose deterministic tools via navigator.modelContext', path: '/webmcp', icon: 'smart_toy' },
  { id: 'time-travel', label: 'Time-Travel History', desc: 'Scrub snapshots, diff revisions & roll back 1-click', path: '/time-travel', icon: 'history' },
  { id: 'validation-rules', label: 'Validation Rule Designer', desc: 'Visual AND/OR rules, live test & conflict/cycle audit', path: '/validation-rules', icon: 'rule_folder' },
  { id: 'mock-api', label: 'HAR & Mock API Studio', desc: 'Inspect .har waterfalls, infer contracts & simulate mocks', path: '/mock-api', icon: 'waterfall_chart' },
  { id: 'contract-diff', label: 'Contract Diff Auditor', desc: 'Detect v1->v2 breaking changes, SemVer bumps & migrations', path: '/contract-diff', icon: 'published_with_changes' },
  { id: 'data-shield', label: 'PII Scrubber & Seed Factory', desc: 'Pseudonymize PII across JSON/SQL/CSV & synthesize FK seeds', path: '/data-shield', icon: 'enhanced_encryption' },
  { id: 'sidecar', label: 'Swiss-Army Sidecar', desc: 'Embed in VS Code, Chrome DevTools & Teams with host SDKs', path: '/sidecar', icon: 'picture_in_picture' },
  { id: 'sql-advisor', label: 'SQL Index Advisor', desc: 'Audit queries & procs for SARGability, FKs & CREATE INDEX', path: '/sql-advisor', icon: 'speed' },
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
  private readonly router = inject(Router);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly handoff = inject(ToolHandoffService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.destroyRef.onDestroy(() => this.ctxMenu.close());
  }

  @ViewChild('hubSearchInput') hubSearchInput?: ElementRef<HTMLInputElement>;

  readonly groups = TOOL_CATEGORY_GROUPS;
  readonly tools = TOOL_CATALOG;
  readonly workflows = FEATURED_WORKFLOWS;

  readonly query = signal('');
  readonly pastedSample = signal('');
  readonly detectedSuggestion = computed<DetectedInputSuggestion | null>(() => {
    const raw = this.pastedSample().trim() || this.query().trim();
    return detectPayloadToolSuggestions(raw);
  });
  readonly selectedGroup = signal<ToolGroupId | 'all' | 'starred'>('all');
  readonly favoritePaths = this.favoritesService.favoritePaths;
  readonly recentPaths = this.prefs.recentPaths;
  readonly pinnedPaths = this.prefs.pinnedPaths;
  readonly hiddenPaths = this.prefs.hiddenPaths;

  // Tool Pipelines / Saved Recipes workbench
  readonly pipelineOpen = signal(false);
  readonly pipelineStepDefs = PIPELINE_STEP_DEFS;
  readonly builtinRecipes = BUILTIN_PIPELINE_RECIPES;
  readonly customRecipes = signal<PipelineRecipe[]>(readCustomRecipes());
  readonly pipelineInput = signal('[\n  { "user_id": 1, "first_name": "Ada", "notes": null, "meta": { "role": "admin" } }\n]');
  readonly pipelineSteps = signal<PipelineStepKind[]>(['clean-json', 'flatten-json', 'json-to-csv']);
  readonly pipelineRecipeName = signal('');
  readonly pipelineCopied = signal(false);

  readonly allRecipes = computed(() => [...this.builtinRecipes, ...this.customRecipes()]);
  readonly pipelineResult = computed(() => {
    try {
      return { ok: true as const, ...runPipelineSteps(this.pipelineInput(), this.pipelineSteps()) };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Pipeline error', output: '', outputKind: 'json' as const, trace: [] };
    }
  });

  private readonly toolsByPath = new Map(this.tools.map(t => [t.path, t]));
  private readonly groupCountsMap = this.groups.reduce<Record<ToolGroupId, number>>(
    (acc, g) => {
      acc[g.id] = this.tools.filter(t => t.group === g.id).length;
      return acc;
    },
    { json: 0, text: 0, security: 0, utilities: 0, sql: 0, dotnet: 0 }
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
    const hiddenSet = new Set(this.hiddenPaths());
    const pinRank = new Map(this.pinnedPaths().map((p, idx) => [p, idx]));

    const matches = (t: ToolCatalogEntry) => {
      if (!q && sel !== 'starred' && hiddenSet.has(t.path)) return false;
      if (sel === 'starred' && !favSet.has(t.path)) return false;
      if (sel !== 'all' && sel !== 'starred' && t.group !== sel) return false;
      if (!q) return true;
      return scoreFuzzyToolMatch(t, q) > 0;
    };

    return this.groups
      .map(g => ({
        ...g,
        items: this.tools
          .filter(t => t.group === g.id && matches(t))
          .sort((a, b) => {
            const ra = pinRank.get(a.path);
            const rb = pinRank.get(b.path);
            if (ra !== undefined && rb !== undefined) return ra - rb;
            if (ra !== undefined) return -1;
            if (rb !== undefined) return 1;
            return 0;
          }),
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

  toggleFavorite(path: string, event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    const next = this.favoritesService.toggle(path);
    if (next.length === 0 && this.selectedGroup() === 'starred') {
      this.selectedGroup.set('all');
    }
  }

  isPinned(path: string): boolean {
    return this.prefs.isPinned(path);
  }

  unhideAll(): void {
    this.prefs.unhideAllTools();
  }

  onHubSearchPaste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (text.trim().length >= 3) {
      this.pastedSample.set(text);
    }
  }

  openDetectedTool(path: string): void {
    const payload = this.pastedSample().trim() || this.query().trim();
    this.pastedSample.set('');
    this.query.set('');
    this.handoff.send(path, payload);
  }

  applyPipelineRecipe(recipe: PipelineRecipe): void {
    this.pipelineSteps.set([...recipe.steps]);
    this.pipelineOpen.set(true);
  }

  addPipelineStep(step: PipelineStepKind): void {
    this.pipelineSteps.update(s => [...s, step]);
  }

  removePipelineStep(idx: number): void {
    this.pipelineSteps.update(s => s.filter((_, i) => i !== idx));
  }

  saveCurrentRecipe(): void {
    const steps = this.pipelineSteps();
    if (!steps.length) return;
    const name = this.pipelineRecipeName().trim() || `Recipe #${this.customRecipes().length + 1}`;
    const next: PipelineRecipe = { id: `cust_${Date.now()}`, name, steps: [...steps] };
    const updated = [next, ...this.customRecipes()];
    this.customRecipes.set(updated);
    writeCustomRecipes(updated);
    this.pipelineRecipeName.set('');
  }

  deleteCustomRecipe(id: string): void {
    const updated = this.customRecipes().filter(r => r.id !== id);
    this.customRecipes.set(updated);
    writeCustomRecipes(updated);
  }

  copyPipelineOutput(): void {
    const res = this.pipelineResult();
    if (!res.ok || !res.output) return;
    void copyToClipboard(res.output).then(ok => {
      if (ok) {
        this.pipelineCopied.set(true);
        setTimeout(() => this.pipelineCopied.set(false), 1600);
      }
    });
  }

  sendPipelineOutput(): void {
    const res = this.pipelineResult();
    if (!res.ok || !res.output) return;
    const target = res.outputKind === 'csv' ? 'csv-xml' : res.outputKind === 'typescript' ? 'diff' : 'converter';
    this.handoff.send(target, res.output);
  }

  openHubCardContextMenu(event: MouseEvent, item: Pick<ToolCatalogEntry, 'label' | 'path' | 'icon'>): void {
    openToolNavContextMenu({
      event,
      ctxMenu: this.ctxMenu,
      router: this.router,
      tool: item,
      isFavorite: this.isFavorite(item.path),
      onToggleFavorite: () => this.toggleFavorite(item.path),
      isPinned: this.isPinned(item.path),
      onTogglePin: () => this.prefs.togglePinTool(item.path),
      onHideTool: () => this.prefs.toggleHideTool(item.path),
      onOpenGuide: () => this.toolActions.requestOpenGuide(),
    });
  }
}
