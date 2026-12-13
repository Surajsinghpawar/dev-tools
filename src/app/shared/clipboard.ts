export interface CopyFeedbackEvent {
  length: number;
  text?: string;
}

type CopyFeedbackListener = (event: CopyFeedbackEvent) => void;

const listeners = new Set<CopyFeedbackListener>();

/** Subscribes to successful copy events and returns an unsubscribe function. */
export function onCopySuccess(listener: CopyFeedbackListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyCopySuccess(length: number, text?: string): void {
  for (const listener of listeners) {
    listener({ length, text });
  }
}

/** Writes text to the clipboard, returning false instead of throwing if blocked. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      notifyCopySuccess(text.length, text);
      return true;
    }
  } catch {
    // Fallback below handles insecure contexts or restricted clipboard permissions.
  }
  try {
    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (ok) {
      notifyCopySuccess(text.length, text);
    }
    return ok;
  } catch {
    return false;
  }
}

/** Reads plain text from the clipboard, returning null if unavailable or denied. */
export async function pasteFromClipboard(): Promise<string | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
      return await navigator.clipboard.readText();
    }
  } catch {
    // Clipboard read permission denied or unsupported.
  }
  return null;
}

/** Safely returns window.localStorage when running in a browser with full Storage APIs. */
export function getSafeStorage(): Storage | null {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.localStorage?.getItem === 'function' &&
      typeof window.localStorage?.setItem === 'function' &&
      typeof window.localStorage?.removeItem === 'function'
    ) {
      return window.localStorage;
    }
  } catch {
    // Restricted storage access (private mode, sandboxed iframe, or SSR).
  }
  return null;
}

/** Encodes a UTF-8 string into standard Base64 safely across browsers, SSR, and tests without Node Buffer. */
export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Inserts plain text into a contenteditable node using the Selection/Range API cleanly. */
export function insertPlainTextAtSelection(el: HTMLElement, text: string): void {
  const sel = typeof window !== 'undefined' ? window.getSelection() : null;
  if (sel && sel.rangeCount > 0) {
    const range = sel.getRangeAt(0);
    if (el.contains(range.commonAncestorContainer)) {
      range.deleteContents();
      const textNode = document.createTextNode(text);
      range.insertNode(textNode);
      range.setStartAfter(textNode);
      range.setEndAfter(textNode);
      sel.removeAllRanges();
      sel.addRange(range);
      return;
    }
  }
  el.textContent = (el.textContent ?? '') + text;
}
