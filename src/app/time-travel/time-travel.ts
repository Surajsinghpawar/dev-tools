import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { HandoffTarget, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  clearUnpinnedTimeTravelSnapshots,
  computeSnapshotDiff,
  deleteTimeTravelSnapshot,
  isTimeTravelEnabled,
  onTimeTravelUpdated,
  readTimeTravelSnapshots,
  recordTimeTravelSnapshot,
  setTimeTravelEnabled,
  TimeTravelSnapshot,
  togglePinTimeTravelSnapshot,
} from './time-travel.util';

type TimeTravelTab = 'payload' | 'diff';

@Component({
  selector: 'app-time-travel',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './time-travel.html',
  styleUrl: './time-travel.scss',
})
export class TimeTravelTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly destroyRef = inject(DestroyRef);

  readonly snapshots = signal<TimeTravelSnapshot[]>(readTimeTravelSnapshots());
  readonly enabled = signal<boolean>(isTimeTravelEnabled());
  readonly searchQuery = signal('');
  readonly toolFilter = signal<string>('all');
  readonly pinnedOnly = signal(false);
  readonly selectedId = signal<string>('');
  readonly compareId = signal<string>('');
  readonly activeTab = signal<TimeTravelTab>('payload');

  readonly distinctTools = computed(() => {
    const map = new Map<string, string>();
    for (const s of this.snapshots()) {
      if (!map.has(s.toolPath)) map.set(s.toolPath, s.toolLabel);
    }
    return Array.from(map.entries()).map(([path, label]) => ({ path, label }));
  });

  readonly filteredSnapshots = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tf = this.toolFilter();
    const pinOnly = this.pinnedOnly();
    return this.snapshots().filter(s => {
      if (tf !== 'all' && s.toolPath !== tf) return false;
      if (pinOnly && !s.pinned) return false;
      if (q && !s.payload.toLowerCase().includes(q) && !s.toolLabel.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  readonly selectedIndex = computed(() => {
    const list = this.filteredSnapshots();
    if (!list.length) return 0;
    const idx = list.findIndex(s => s.id === this.selectedId());
    return idx >= 0 ? idx : 0;
  });

  readonly selectedSnapshot = computed<TimeTravelSnapshot | null>(() => {
    const list = this.filteredSnapshots();
    if (!list.length) return null;
    return list[this.selectedIndex()] ?? list[0];
  });

  readonly baselineSnapshot = computed<TimeTravelSnapshot | null>(() => {
    const sel = this.selectedSnapshot();
    const list = this.filteredSnapshots();
    if (!sel || list.length < 2) return null;
    const explicit = this.compareId() ? list.find(s => s.id === this.compareId()) : null;
    if (explicit && explicit.id !== sel.id) return explicit;
    // Default baseline: next older snapshot in the same tool, or next older overall
    const idx = this.selectedIndex();
    const sameToolOlder = list.slice(idx + 1).find(s => s.toolPath === sel.toolPath);
    return sameToolOlder ?? list[idx + 1] ?? list[0];
  });

  readonly diffSummary = computed(() => {
    const sel = this.selectedSnapshot();
    const base = this.baselineSnapshot();
    if (!sel || !base) return { lines: [], added: 0, removed: 0, same: 0 };
    return computeSnapshotDiff(base.payload, sel.payload);
  });

  ngOnInit(): void {
    const meta = this.handoff.consumeMeta<{ toolFilter?: string }>('time-travel');
    if (meta?.toolFilter) {
      this.toolFilter.set(meta.toolFilter);
    }

    this.toolActions.register(this.destroyRef, () => [
      {
        id: 'tt-seed-demo',
        label: 'Seed Demo Timeline Snapshots',
        icon: 'auto_fix_high',
        category: 'Time-Travel History',
        run: () => this.seedDemoTimeline(),
      },
      {
        id: 'tt-restore',
        label: 'Restore Selected Snapshot into Tool',
        icon: 'restore',
        category: 'Time-Travel History',
        disabled: !this.selectedSnapshot(),
        run: () => this.restoreSelected(),
      },
    ]);

    const unsub = onTimeTravelUpdated(() => {
      this.snapshots.set(readTimeTravelSnapshots());
    });
    this.destroyRef.onDestroy(() => {
      unsub();
      this.ctxMenu.close();
    });
  }

  toggleEnabled(): void {
    const next = !this.enabled();
    this.enabled.set(next);
    setTimeTravelEnabled(next);
  }

  scrubToIndex(rawIdx: string): void {
    const list = this.filteredSnapshots();
    const idx = Math.max(0, Math.min(Number(rawIdx), list.length - 1));
    const target = list[idx];
    if (target) this.selectedId.set(target.id);
  }

  togglePin(id: string, event: Event): void {
    event.stopPropagation();
    this.snapshots.set(togglePinTimeTravelSnapshot(id));
  }

  removeSnapshot(id: string, event: Event): void {
    event.stopPropagation();
    this.snapshots.set(deleteTimeTravelSnapshot(id));
  }

  clearUnpinned(): void {
    this.snapshots.set(clearUnpinnedTimeTravelSnapshots());
  }

  restoreSelected(): void {
    const sel = this.selectedSnapshot();
    if (!sel) return;
    this.handoff.send(sel.toolPath, sel.payload, { skipTimeTravel: true });
  }

  sendToXray(): void {
    const sel = this.selectedSnapshot();
    if (!sel) return;
    this.handoff.send('xray', sel.payload);
  }

  seedDemoTimeline(): void {
    const baseTime = Date.now() - 180_000;
    recordTimeTravelSnapshot({
      toolPath: 'converter',
      kind: 'draft',
      payload: '{\n  "user_id": 42,\n  "full_name": "Ada Lovelace",\n  "is_active": true\n}',
      nowMs: baseTime,
    });
    recordTimeTravelSnapshot({
      toolPath: 'converter',
      kind: 'copy',
      payload: '{\n  "userId": 42,\n  "fullName": "Ada Lovelace",\n  "isActive": true,\n  "role": "admin"\n}',
      nowMs: baseTime + 60_000,
    });
    recordTimeTravelSnapshot({
      toolPath: 'sql-formatter',
      kind: 'copy',
      payload: 'SELECT id, full_name, role\nFROM users\nWHERE is_active = TRUE\nORDER BY id DESC;',
      nowMs: baseTime + 120_000,
    });
    this.snapshots.set(readTimeTravelSnapshots());
    const first = this.snapshots()[0];
    if (first) this.selectedId.set(first.id);
  }

  formatTime(ts: number): string {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  async copyPayload(text: string): Promise<void> {
    if (text) await copyToClipboard(text);
  }

  downloadSnapshot(): void {
    const sel = this.selectedSnapshot();
    if (!sel) return;
    downloadTextFile(`${sel.toolPath}-snapshot.txt`, sel.payload, 'text/plain;charset=utf-8');
  }

  openSnapshotMenu(event: MouseEvent, snap: TimeTravelSnapshot): void {
    const targets: HandoffTarget[] = [
      { path: 'xray', label: 'X-Ray Omni-Paste', icon: 'biotech' },
      { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
      { path: 'node-pipeline', label: 'Visual Node Pipeline', icon: 'device_hub' },
      { path: 'data-shield', label: 'PII Scrubber', icon: 'enhanced_encryption' },
      { path: 'war-room', label: 'P2P War Room', icon: 'podcasts' },
    ];

    this.ctxMenu.open(event, {
      title: `${snap.toolLabel} (${snap.kind})`,
      items: [
        {
          label: `Restore into ${snap.toolLabel}`,
          icon: 'restore',
          action: () => this.handoff.send(snap.toolPath, snap.payload, { skipTimeTravel: true }),
        },
        {
          label: 'Compare Against Selected',
          icon: 'difference',
          disabled: this.selectedSnapshot()?.id === snap.id,
          action: () => {
            this.compareId.set(snap.id);
            this.activeTab.set('diff');
          },
        },
        {
          label: snap.pinned ? 'Unpin Snapshot' : 'Pin Snapshot',
          icon: 'push_pin',
          checked: !!snap.pinned,
          action: () => {
            this.snapshots.set(togglePinTimeTravelSnapshot(snap.id));
          },
        },
        { kind: 'separator' },
        {
          label: 'Copy Snapshot Payload',
          icon: 'content_copy',
          action: () => void this.copyPayload(snap.payload),
        },
        buildSendToSubmenu(this.handoff, targets, () => snap.payload),
        { kind: 'separator' },
        {
          label: 'Delete Snapshot',
          icon: 'delete',
          danger: true,
          action: () => {
            this.snapshots.set(deleteTimeTravelSnapshot(snap.id));
          },
        },
      ],
    });
  }
}
