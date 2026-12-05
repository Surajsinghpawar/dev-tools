export interface CopyFeedbackEvent {
  length: number;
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

function notifyCopySuccess(length: number): void {
  for (const listener of listeners) {
    listener({ length });
  }
}

/** Writes text to the clipboard, returning false instead of throwing if blocked. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      notifyCopySuccess(text.length);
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
      notifyCopySuccess(text.length);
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
