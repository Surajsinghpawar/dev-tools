import { Injectable, signal } from '@angular/core';
import { SIDECAR_CHANNEL, SidecarHostId, SidecarMessageEnvelope } from './sidecar-protocol';

export type SidecarApplyMode = 'replace-selection' | 'copy-clipboard' | 'insert-below';

/**
 * Tracks active `?embed=1` Sidecar host state and emits `dev-tools:apply-payload`
 * envelopes back to the embedding parent (VS Code Webview, Chrome DevTools, Teams, or iframe host).
 */
@Injectable({ providedIn: 'root' })
export class SidecarBridgeService {
  readonly embedMode = signal(false);
  readonly embedHost = signal<SidecarHostId>('widget');
  readonly activeTool = signal('');
  readonly lastAppliedAt = signal<number | null>(null);

  setEmbedState(embedMode: boolean, host?: SidecarHostId, tool?: string): void {
    this.embedMode.set(embedMode);
    if (host) this.embedHost.set(host);
    if (tool !== undefined) this.activeTool.set(tool);
  }

  applyToHost(payload: string, applyMode: SidecarApplyMode = 'replace-selection'): boolean {
    if (!payload) return false;
    const envelope: SidecarMessageEnvelope = {
      channel: SIDECAR_CHANNEL,
      version: 1,
      type: 'dev-tools:apply-payload',
      host: this.embedHost(),
      tool: this.activeTool() || undefined,
      payload,
      applyMode,
      timestamp: new Date().toISOString(),
    };
    try {
      if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
        window.parent.postMessage(envelope, '*');
        this.lastAppliedAt.set(Date.now());
        return true;
      }
      if (typeof window !== 'undefined') {
        window.postMessage(envelope, '*');
        this.lastAppliedAt.set(Date.now());
        return true;
      }
    } catch {
      // Ignore postMessage security errors in restricted frames
    }
    return false;
  }
}
