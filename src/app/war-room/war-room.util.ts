import { computeTextDiffWithOptions } from '../diff-viewer/diff-core.util';
import { DiffLine } from '../diff-viewer/line-diff.util';
import { generateQrSvg } from '../qr-generator/qr-generator.util';

export interface LwwField {
  value: string;
  clock: number;
  actor: string;
}

export interface WarRoomChatItem {
  id: string;
  sender: string;
  actorId: string;
  text: string;
  ts: number;
  snippetKind?: 'json' | 'sql' | 'text';
}

export interface WarRoomState {
  roomId: string;
  leftText: LwwField;
  rightText: LwwField;
  scratchpad: LwwField;
  chat: WarRoomChatItem[];
}

export type WarRoomWirePacket =
  | { type: 'hello'; peerId: string; peerName: string }
  | { type: 'sync'; state: WarRoomState }
  | { type: 'ping'; ts: number };

export interface SignalOfferAnswer {
  v: 1;
  kind: 'offer' | 'answer';
  roomId: string;
  peerName: string;
  sdp: string;
}

const ROOM_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function generateRoomCode(length = 6): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return `WR-${code}`;
}

export function createInitialWarRoomState(roomId: string, actor = 'local'): WarRoomState {
  return {
    roomId,
    leftText: {
      value: '{\n  "service": "checkout-api",\n  "timeoutMs": 3000,\n  "retries": 2,\n  "featureFlag": false\n}',
      clock: 1,
      actor,
    },
    rightText: {
      value: '{\n  "service": "checkout-api",\n  "timeoutMs": 5000,\n  "retries": 3,\n  "featureFlag": true,\n  "region": "eu-west-1"\n}',
      clock: 1,
      actor,
    },
    scratchpad: {
      value: '# Incident War Room Notes\n- Zero-server P2P sync via WebRTC DataChannel or local BroadcastChannel.\n- Paste JSON, SQL, JWTs, or stack traces to collaborate in real time.',
      clock: 1,
      actor,
    },
    chat: [],
  };
}

function pickNewerLww(a: LwwField, b: LwwField): LwwField {
  if (b.clock > a.clock) return b;
  if (b.clock === a.clock && b.actor.localeCompare(a.actor) > 0) return b;
  return a;
}

/**
 * Deterministic CRDT-style LWW + Set-Union merge so concurrent P2P updates converge cleanly without loops.
 */
export function mergeWarRoomState(local: WarRoomState, incoming: WarRoomState): {
  merged: WarRoomState;
  changed: boolean;
} {
  const leftText = pickNewerLww(local.leftText, incoming.leftText);
  const rightText = pickNewerLww(local.rightText, incoming.rightText);
  const scratchpad = pickNewerLww(local.scratchpad, incoming.scratchpad);

  const chatMap = new Map<string, WarRoomChatItem>();
  for (const item of local.chat) chatMap.set(item.id, item);
  for (const item of incoming.chat) {
    if (!chatMap.has(item.id)) chatMap.set(item.id, item);
  }
  const chat = Array.from(chatMap.values()).sort((a, b) => a.ts - b.ts).slice(-100);

  const changed =
    leftText !== local.leftText ||
    rightText !== local.rightText ||
    scratchpad !== local.scratchpad ||
    chat.length !== local.chat.length;

  return {
    merged: {
      roomId: local.roomId,
      leftText,
      rightText,
      scratchpad,
      chat,
    },
    changed,
  };
}

export function computeWarRoomDiff(leftText: string, rightText: string): {
  lines: DiffLine[];
  added: number;
  removed: number;
  same: number;
} {
  const lines = computeTextDiffWithOptions(leftText.replace(/\r\n?/g, '\n'), rightText.replace(/\r\n?/g, '\n'), {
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

/** Encodes a WebRTC Offer/Answer payload into a compact `WR1:` (deflate) or `WR0:` (raw) token. */
export async function encodeSignalPacket(packet: SignalOfferAnswer): Promise<string> {
  const rawBytes = new TextEncoder().encode(JSON.stringify(packet));
  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const w = cs.writable.getWriter();
      await w.write(new Uint8Array(rawBytes));
      await w.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      return `WR1:${bytesToBase64Url(compressed)}`;
    } catch {
      // Fallback to uncompressed token
    }
  }
  return `WR0:${bytesToBase64Url(rawBytes)}`;
}

/** Decodes a `WR1:` or `WR0:` WebRTC signaling token back into an Offer/Answer payload. */
export async function decodeSignalPacket(token: string): Promise<SignalOfferAnswer> {
  const trimmed = token.trim();
  if (!trimmed) throw new Error('Paste a War Room Offer or Answer token first.');

  let jsonText = '';
  if (trimmed.startsWith('WR1:')) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser DecompressionStream is unavailable for WR1 tokens.');
    }
    const bytes = base64UrlToBytes(trimmed.slice(4));
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter();
    await w.write(new Uint8Array(bytes));
    await w.close();
    const inflated = new Uint8Array(await new Response(ds.readable).arrayBuffer());
    jsonText = new TextDecoder().decode(inflated);
  } else if (trimmed.startsWith('WR0:')) {
    jsonText = new TextDecoder().decode(base64UrlToBytes(trimmed.slice(4)));
  } else {
    throw new Error('Unrecognized signaling token format (expected WR1: or WR0: prefix).');
  }

  const parsed = JSON.parse(jsonText) as Partial<SignalOfferAnswer>;
  if (
    parsed.v !== 1 ||
    (parsed.kind !== 'offer' && parsed.kind !== 'answer') ||
    typeof parsed.sdp !== 'string' ||
    typeof parsed.roomId !== 'string'
  ) {
    throw new Error('Malformed War Room signaling token.');
  }
  return {
    v: 1,
    kind: parsed.kind,
    roomId: parsed.roomId,
    peerName: typeof parsed.peerName === 'string' && parsed.peerName ? parsed.peerName : 'Peer',
    sdp: parsed.sdp,
  };
}

/** Builds a compact Room Invite QR SVG (fits cleanly under 134 bytes for instant offline scan). */
export function buildRoomInviteQr(roomId: string, originHref = ''): { url: string; svg: string } {
  const base = originHref || (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '');
  const url = `${base}#/war-room?room=${encodeURIComponent(roomId)}`;
  // Keep QR payload compact if a long local/hosted origin exceeds 134 bytes
  const qrPayload = new TextEncoder().encode(url).length <= 130 ? url : `#/war-room?room=${encodeURIComponent(roomId)}`;
  const { svg } = generateQrSvg(qrPayload, { modulePx: 6, quietZone: 2 });
  return { url, svg };
}

/** Splits a WebRTC signaling token into offline QR Version 6 chunks (< 115 bytes each). */
export function buildSignalQrChunks(token: string, chunkSize = 100): Array<{ index: number; total: number; svg: string; raw: string }> {
  if (!token) return [];
  const total = Math.ceil(token.length / chunkSize);
  const out: Array<{ index: number; total: number; svg: string; raw: string }> = [];
  for (let i = 0; i < total; i++) {
    const slice = token.slice(i * chunkSize, (i + 1) * chunkSize);
    const frame = `WRC:${i + 1}/${total}:${slice}`;
    const { svg } = generateQrSvg(frame, { modulePx: 5, quietZone: 2 });
    out.push({ index: i + 1, total, svg, raw: frame });
  }
  return out;
}
