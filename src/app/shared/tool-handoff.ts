import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { normalizeToolPath } from './favorites';

export interface HandoffTarget {
  path: string;
  label: string;
  icon: string;
}

const DRAFT_PREFIX = 'dev-tools-draft:';
const DRAFT_MEMORY_KEY = 'dev-tools-remember-drafts';
const MAX_DRAFT_CHARS = 200_000;
const draftSaveListeners = new Set<() => void>();

export function onDraftSaved(listener: () => void): () => void {
  draftSaveListeners.add(listener);
  return () => draftSaveListeners.delete(listener);
}

export function notifyDraftSaved(): void {
  for (const listener of draftSaveListeners) {
    try {
      listener();
    } catch {
      // Ignore listener errors.
    }
  }
}

@Injectable({ providedIn: 'root' })
export class ToolHandoffService {
  private readonly router = inject(Router);
  private readonly pending = new Map<string, string>();
  private recentConsumeAt = new Map<string, number>();

  /** Queues payload for target route and navigates immediately. */
  send(targetPath: string, payload: string): void {
    const canonical = normalizeToolPath(targetPath);
    if (payload) this.pending.set(canonical, payload);
    this.router.navigate(['/' + targetPath]);
  }

  /** Consumes queued payload for a tool if present, otherwise returns null. */
  consume(toolPath: string): string | null {
    const canonical = normalizeToolPath(toolPath);
    const val = this.pending.get(canonical) ?? this.pending.get(toolPath) ?? null;
    this.pending.delete(canonical);
    this.pending.delete(toolPath);
    if (val !== null) {
      this.recentConsumeAt.set(canonical, Date.now());
    }
    return val;
  }

  hasPendingOrRecent(toolPath: string): boolean {
    const canonical = normalizeToolPath(toolPath);
    if (this.pending.has(canonical) || this.pending.has(toolPath)) return true;
    const ts = this.recentConsumeAt.get(canonical);
    return ts !== undefined && Date.now() - ts < 600;
  }
}

export function isDraftMemoryEnabled(): boolean {
  try {
    const storage = typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function'
      ? window.localStorage
      : null;
    return storage ? storage.getItem(DRAFT_MEMORY_KEY) !== 'false' : true;
  } catch {
    return true;
  }
}

export function setDraftMemoryEnabled(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(DRAFT_MEMORY_KEY, String(enabled));
    }
  } catch {
    // Ignore storage errors.
  }
}

export function saveToolDraft(path: string, value: string): void {
  if (!isDraftMemoryEnabled()) return;
  try {
    if (
      typeof window === 'undefined' ||
      typeof window.localStorage?.setItem !== 'function' ||
      typeof window.localStorage?.removeItem !== 'function'
    ) {
      return;
    }
    const key = DRAFT_PREFIX + normalizeToolPath(path);
    if (!value || value.length > MAX_DRAFT_CHARS) {
      if (!value) window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, value);
    notifyDraftSaved();
  } catch {
    // Ignore storage quota / privacy errors.
  }
}

export function readToolDraft(path: string): string | null {
  if (!isDraftMemoryEnabled()) return null;
  try {
    if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
      return null;
    }
    return window.localStorage.getItem(DRAFT_PREFIX + normalizeToolPath(path));
  } catch {
    return null;
  }
}

export function clearToolDraft(path: string): void {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage?.removeItem === 'function') {
      window.localStorage.removeItem(DRAFT_PREFIX + normalizeToolPath(path));
    }
  } catch {
    // Ignore storage errors.
  }
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Encodes compact tool state into a shareable hash-route URL. */
export function buildShareUrl(toolPath: string, state: unknown): string {
  const encoded = toBase64Url(JSON.stringify(state));
  if (typeof window === 'undefined') return `#/${toolPath}?s=${encoded}`;
  return `${window.location.origin}${window.location.pathname}#/${toolPath}?s=${encoded}`;
}

/** Reads shared state from `?s=` in the hash or query string if present. */
export function readShareState<T = Record<string, unknown>>(): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const hash = window.location.hash || '';
    const qIdx = hash.indexOf('?');
    const search = qIdx !== -1 ? hash.slice(qIdx + 1) : window.location.search.slice(1);
    if (!search) return null;
    const raw = new URLSearchParams(search).get('s');
    if (!raw) return null;
    return JSON.parse(fromBase64Url(raw)) as T;
  } catch {
    return null;
  }
}
