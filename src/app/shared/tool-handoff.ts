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
export interface DraftSavedEvent {
  path: string;
  value: string;
}

const draftSaveListeners = new Set<(ev?: DraftSavedEvent) => void>();

export function onDraftSaved(listener: (ev?: DraftSavedEvent) => void): () => void {
  draftSaveListeners.add(listener);
  return () => draftSaveListeners.delete(listener);
}

export function notifyDraftSaved(ev?: DraftSavedEvent): void {
  for (const listener of draftSaveListeners) {
    try {
      listener(ev);
    } catch {
      // Ignore listener errors.
    }
  }
}

@Injectable({ providedIn: 'root' })
export class ToolHandoffService {
  private readonly router = inject(Router);
  private readonly pending = new Map<string, string>();
  private readonly pendingMeta = new Map<string, Record<string, unknown>>();
  private recentConsumeAt = new Map<string, number>();

  /** Queues payload (and optional structured metadata) for target route and navigates immediately. */
  send(targetPath: string, payload: string, meta?: Record<string, unknown>): void {
    const canonical = normalizeToolPath(targetPath);
    if (payload) {
      this.pending.set(canonical, payload);
      if (payload.trim() && meta?.['skipTimeTravel'] !== true) {
        void import('../time-travel/time-travel.util')
          .then(m => m.recordTimeTravelSnapshot({ toolPath: canonical, kind: 'handoff', payload }))
          .catch(() => {});
      }
    }
    if (meta) this.pendingMeta.set(canonical, meta);
    else this.pendingMeta.delete(canonical);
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

  /** Consumes optional structured handoff metadata (e.g. initial JSONPath expression). */
  consumeMeta<T = Record<string, unknown>>(toolPath: string): T | null {
    const canonical = normalizeToolPath(toolPath);
    const val = (this.pendingMeta.get(canonical) ?? this.pendingMeta.get(toolPath) ?? null) as T | null;
    this.pendingMeta.delete(canonical);
    this.pendingMeta.delete(toolPath);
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
    const canonical = normalizeToolPath(path);
    const key = DRAFT_PREFIX + canonical;
    if (!value || value.length > MAX_DRAFT_CHARS) {
      if (!value) window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, value);
    notifyDraftSaved({ path: canonical, value });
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

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const bin = atob(padded);
  return Uint8Array.from(bin, ch => ch.charCodeAt(0));
}

function toBase64Url(text: string): string {
  return bytesToBase64Url(new TextEncoder().encode(text));
}

function fromBase64Url(encoded: string): string {
  return new TextDecoder().decode(base64UrlToBytes(encoded));
}

async function deflateBytes(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    await writer.write(new Uint8Array(input));
    await writer.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

async function inflateBytes(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    await writer.write(new Uint8Array(input));
    await writer.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

/** Encodes compact tool state into a shareable hash-route URL. */
export function buildShareUrl(toolPath: string, state: unknown): string {
  const encoded = toBase64Url(JSON.stringify(state));
  if (typeof window === 'undefined') return `#/${toolPath}?s=${encoded}`;
  return `${window.location.origin}${window.location.pathname}#/${toolPath}?s=${encoded}`;
}

/** Compresses state with deflate-raw into the URL fragment so payloads never hit a server, signaling when too large. */
export async function buildCompressedShareUrl(
  toolPath: string,
  state: unknown,
  maxUrlChars = 4000
): Promise<{ url: string; tooLarge: boolean; compressed: boolean }> {
  const json = JSON.stringify(state);
  const rawBytes = new TextEncoder().encode(json);
  const deflated = await deflateBytes(rawBytes);
  const param = deflated ? `z=${bytesToBase64Url(deflated)}` : `s=${bytesToBase64Url(rawBytes)}`;
  const prefix = typeof window === 'undefined' ? '' : `${window.location.origin}${window.location.pathname}`;
  const url = `${prefix}#/${toolPath}?${param}`;
  return { url, tooLarge: url.length > maxUrlChars, compressed: Boolean(deflated) };
}

function extractShareSearch(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  const qIdx = hash.indexOf('?');
  const search = qIdx !== -1 ? hash.slice(qIdx + 1) : window.location.search.slice(1);
  return search || null;
}

const hydratedZStates = new Map<string, string>();
let shareListenerAttached = false;

/** Pre-inflates any compressed `?z=` share state in the URL so synchronous `readShareState()` callers work immediately. */
export async function hydrateShareStateFromLocation(): Promise<void> {
  if (typeof window !== 'undefined' && !shareListenerAttached) {
    shareListenerAttached = true;
    window.addEventListener('hashchange', () => {
      void hydrateShareStateFromLocation();
    });
  }
  try {
    const search = extractShareSearch();
    if (!search) return;
    const z = new URLSearchParams(search).get('z');
    if (!z || hydratedZStates.has(z)) return;
    const inflated = await inflateBytes(base64UrlToBytes(z));
    if (inflated) {
      hydratedZStates.set(z, new TextDecoder().decode(inflated));
    }
  } catch {
    // Ignore malformed compressed URL state.
  }
}

/** Reads shared state from `?z=` (when pre-hydrated) or `?s=` in the hash or query string if present. */
export function readShareState<T = Record<string, unknown>>(): T | null {
  try {
    const search = extractShareSearch();
    if (!search) return null;
    const params = new URLSearchParams(search);
    const z = params.get('z');
    if (z && hydratedZStates.has(z)) {
      return JSON.parse(hydratedZStates.get(z)!) as T;
    }
    const raw = params.get('s');
    if (!raw) return null;
    return JSON.parse(fromBase64Url(raw)) as T;
  } catch {
    return null;
  }
}

/** Reads either compressed (`?z=`) or plain (`?s=`) state from the URL fragment. */
export async function readShareStateAsync<T = Record<string, unknown>>(): Promise<T | null> {
  try {
    const search = extractShareSearch();
    if (!search) return null;
    const params = new URLSearchParams(search);
    const z = params.get('z');
    if (z) {
      const inflated = await inflateBytes(base64UrlToBytes(z));
      if (inflated) {
        return JSON.parse(new TextDecoder().decode(inflated)) as T;
      }
    }
    const s = params.get('s');
    if (s) return JSON.parse(fromBase64Url(s)) as T;
    return null;
  } catch {
    return null;
  }
}
