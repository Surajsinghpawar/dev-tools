export type SidecarHostId = 'vscode' | 'chrome' | 'teams' | 'widget';
export type SidecarTheme = 'dark' | 'light';

export type SidecarMessageType =
  | 'dev-tools:ready'
  | 'dev-tools:set-payload'
  | 'dev-tools:apply-payload'
  | 'dev-tools:navigate'
  | 'dev-tools:theme';

export interface SidecarMessageEnvelope {
  channel: 'dev-tools-sidecar';
  version: 1;
  type: SidecarMessageType;
  host?: SidecarHostId;
  tool?: string;
  payload?: string;
  theme?: SidecarTheme;
  applyMode?: 'replace-selection' | 'copy-clipboard' | 'insert-below';
  timestamp: string;
}

export const SIDECAR_CHANNEL = 'dev-tools-sidecar';

/** Validates an incoming postMessage payload belonging to the Dev Tools Sidecar channel. */
export function isValidSidecarMessage(raw: unknown): raw is SidecarMessageEnvelope {
  if (typeof raw !== 'object' || raw === null) return false;
  const obj = raw as Record<string, unknown>;
  return (
    obj['channel'] === SIDECAR_CHANNEL &&
    obj['version'] === 1 &&
    typeof obj['type'] === 'string' &&
    obj['type'].startsWith('dev-tools:')
  );
}
