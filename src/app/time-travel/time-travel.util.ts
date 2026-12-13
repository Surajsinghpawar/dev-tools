import { computeTextDiffWithOptions } from '../diff-viewer/diff-core.util';
import { DiffLine } from '../diff-viewer/line-diff.util';
import { getSafeStorage } from '../shared/clipboard';
import { normalizeToolPath } from '../shared/favorites';
import { TOOL_CATALOG } from '../shared/tool-catalog';

export type SnapshotKind = 'draft' | 'copy' | 'manual' | 'handoff';

export interface TimeTravelSnapshot {
  id: string;
  toolPath: string;
  toolLabel: string;
  kind: SnapshotKind;
  payload: string;
  preview: string;
  chars: number;
  lines: number;
  createdAt: number;
  pinned?: boolean;
}

const STORAGE_KEY = 'dev-tools-time-travel-v1';
const ENABLED_KEY = 'dev-tools-time-travel-enabled-v1';
const MAX_SNAPSHOTS = 120;
const MAX_PAYLOAD_CHARS = 40_000;

const listeners = new Set<() => void>();
const memoryFallback = new Map<string, string>();
const FALLBACK_STORAGE: Storage = {
  get length() { return memoryFallback.size; },
  clear: () => memoryFallback.clear(),
  getItem: (k: string) => memoryFallback.get(k) ?? null,
  key: (i: number) => Array.from(memoryFallback.keys())[i] ?? null,
  removeItem: (k: string) => { memoryFallback.delete(k); },
  setItem: (k: string, v: string) => { memoryFallback.set(k, v); },
};

function resolveStorage(explicit?: Storage | null): Storage {
  return explicit ?? getSafeStorage() ?? FALLBACK_STORAGE;
}

export function onTimeTravelUpdated(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyUpdated(): void {
  for (const fn of listeners) {
    try { fn(); } catch {}
  }
}

export function isTimeTravelEnabled(storage: Pick<Storage, 'getItem'> | null = getSafeStorage() ?? FALLBACK_STORAGE): boolean {
  try {
    return storage ? storage.getItem(ENABLED_KEY) !== 'false' : true;
  } catch {
    return true;
  }
}

export function setTimeTravelEnabled(
  enabled: boolean,
  storage: Pick<Storage, 'setItem'> | null = getSafeStorage() ?? FALLBACK_STORAGE
): void {
  try {
    storage?.setItem(ENABLED_KEY, String(enabled));
    notifyUpdated();
  } catch {
    // Ignore storage error
  }
}

export function resolveToolLabel(toolPath: string): string {
  const canonical = normalizeToolPath(toolPath);
  return TOOL_CATALOG.find(t => t.path === canonical)?.label ?? (canonical || 'Workspace');
}

function makePreview(payload: string): string {
  const single = payload.replace(/\s+/g, ' ').trim();
  return single.length > 96 ? `${single.slice(0, 93)}...` : single;
}

export function readTimeTravelSnapshots(
  storage: Pick<Storage, 'getItem'> | null = getSafeStorage() ?? FALLBACK_STORAGE
): TimeTravelSnapshot[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is TimeTravelSnapshot =>
        Boolean(s && typeof s.id === 'string' && typeof s.toolPath === 'string' && typeof s.payload === 'string')
    );
  } catch {
    return [];
  }
}

export function writeTimeTravelSnapshots(
  items: TimeTravelSnapshot[],
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null = getSafeStorage() ?? FALLBACK_STORAGE
): void {
  if (!storage) return;
  let list = items.slice(0, MAX_SNAPSHOTS);
  while (list.length >= 0) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(list));
      notifyUpdated();
      return;
    } catch {
      // Trim oldest unpinned entry if quota exceeded
      const unpinnedRevIdx = [...list].reverse().findIndex(s => !s.pinned);
      if (unpinnedRevIdx === -1) break;
      const dropIdx = list.length - 1 - unpinnedRevIdx;
      list = [...list.slice(0, dropIdx), ...list.slice(dropIdx + 1)];
    }
  }
}

export function recordTimeTravelSnapshot(
  input: { toolPath: string; kind: SnapshotKind; payload: string; nowMs?: number },
  storage: Storage | null = resolveStorage()
): TimeTravelSnapshot | null {
  if (!isTimeTravelEnabled(storage)) return null;
  const raw = input.payload ?? '';
  if (!raw.trim()) return null;

  const canonical = normalizeToolPath(input.toolPath);
  if (!canonical || canonical === 'time-travel' || canonical === 'tools') return null;

  const bounded = raw.length > MAX_PAYLOAD_CHARS ? raw.slice(0, MAX_PAYLOAD_CHARS) : raw;
  const existing = readTimeTravelSnapshots(storage);

  // Deduplicate if the latest snapshot for this tool has identical content
  const latestForTool = existing.find(s => s.toolPath === canonical);
  if (latestForTool && latestForTool.payload === bounded && latestForTool.kind === input.kind) {
    return latestForTool;
  }
  // Also skip if identical payload was just recorded < 4 seconds ago regardless of kind
  const nowMs = input.nowMs ?? Date.now();
  if (latestForTool && latestForTool.payload === bounded && nowMs - latestForTool.createdAt < 4000) {
    return latestForTool;
  }

  const snap: TimeTravelSnapshot = {
    id: `tt-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
    toolPath: canonical,
    toolLabel: resolveToolLabel(canonical),
    kind: input.kind,
    payload: bounded,
    preview: makePreview(bounded),
    chars: bounded.length,
    lines: bounded.split(/\r?\n/).length,
    createdAt: nowMs,
    pinned: false,
  };

  // Keep pinned snapshots even when capping length
  const nextAll = [snap, ...existing];
  const pinned = nextAll.filter(s => s.pinned);
  const unpinned = nextAll.filter(s => !s.pinned).slice(0, Math.max(0, MAX_SNAPSHOTS - pinned.length));
  const merged = [...pinned, ...unpinned].sort((a, b) => b.createdAt - a.createdAt);

  writeTimeTravelSnapshots(merged, storage);
  return snap;
}

export function togglePinTimeTravelSnapshot(id: string, storage: Storage | null = resolveStorage()): TimeTravelSnapshot[] {
  const next = readTimeTravelSnapshots(storage).map(s => (s.id === id ? { ...s, pinned: !s.pinned } : s));
  writeTimeTravelSnapshots(next, storage);
  return next;
}

export function deleteTimeTravelSnapshot(id: string, storage: Storage | null = resolveStorage()): TimeTravelSnapshot[] {
  const next = readTimeTravelSnapshots(storage).filter(s => s.id !== id);
  writeTimeTravelSnapshots(next, storage);
  return next;
}

export function clearUnpinnedTimeTravelSnapshots(storage: Storage | null = resolveStorage()): TimeTravelSnapshot[] {
  const next = readTimeTravelSnapshots(storage).filter(s => s.pinned);
  writeTimeTravelSnapshots(next, storage);
  return next;
}

export function computeSnapshotDiff(olderText: string, newerText: string): {
  lines: DiffLine[];
  added: number;
  removed: number;
  same: number;
} {
  const lines = computeTextDiffWithOptions(olderText.replace(/\r\n?/g, '\n'), newerText.replace(/\r\n?/g, '\n'), {
    ignoreCase: false,
    ignoreWhitespace: false,
    ignoreBlankLines: false,
  });
  let added = 0;
  let removed = 0;
  let same = 0;
  for (const l of lines) {
    if (l.type === 'added') added++;
    else if (l.type === 'removed') removed++;
    else same++;
  }
  return { lines, added, removed, same };
}
