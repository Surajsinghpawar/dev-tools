import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { copyToClipboard } from '../shared/clipboard';
import { ToolActionsService } from '../shared/tool-actions.service';
import { ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  buildRoomInviteQr,
  buildSignalQrChunks,
  computeWarRoomDiff,
  createInitialWarRoomState,
  decodeSignalPacket,
  encodeSignalPacket,
  generateRoomCode,
  mergeWarRoomState,
  WarRoomState,
  WarRoomWirePacket,
} from './war-room.util';

type WarRoomTab = 'diff' | 'scratchpad' | 'pairing';

interface ConnectedPeer {
  id: string;
  name: string;
  transport: 'broadcast' | 'webrtc';
  lastSeen: number;
}

@Component({
  selector: 'app-war-room',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './war-room.html',
  styleUrl: './war-room.scss',
})
export class WarRoomTool implements OnInit {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly actorId = `peer-${Math.random().toString(36).slice(2, 8)}`;
  readonly peerName = signal(`Dev-${this.actorId.slice(-4).toUpperCase()}`);
  readonly roomId = signal(generateRoomCode());
  readonly joinCodeInput = signal('');
  readonly activeTab = signal<WarRoomTab>('diff');

  readonly state = signal<WarRoomState>(createInitialWarRoomState(this.roomId(), this.actorId));
  readonly peers = signal<ConnectedPeer[]>([]);
  readonly chatDraft = signal('');

  // WebRTC manual/QR signaling state
  readonly usePublicStun = signal(false);
  readonly rtcStatus = signal<'idle' | 'gathering' | 'waiting-answer' | 'connected' | 'error'>('idle');
  readonly rtcError = signal('');
  readonly localSignalToken = signal('');
  readonly remoteSignalInput = signal('');
  readonly qrChunkIndex = signal(0);

  private lamportClock = 2;
  private bc: BroadcastChannel | null = null;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;

  readonly diffSummary = computed(() =>
    computeWarRoomDiff(this.state().leftText.value, this.state().rightText.value)
  );

  readonly roomInvite = computed(() => {
    try {
      const { url, svg } = buildRoomInviteQr(this.roomId());
      return { url, svgSafe: this.sanitizer.bypassSecurityTrustHtml(svg) as SafeHtml };
    } catch {
      return { url: '', svgSafe: null };
    }
  });

  readonly signalQrChunks = computed(() => {
    const tok = this.localSignalToken();
    if (!tok) return [];
    return buildSignalQrChunks(tok).map(c => ({
      ...c,
      svgSafe: this.sanitizer.bypassSecurityTrustHtml(c.svg) as SafeHtml,
    }));
  });

  readonly activeQrChunk = computed(() => {
    const chunks = this.signalQrChunks();
    if (!chunks.length) return null;
    const idx = Math.max(0, Math.min(this.qrChunkIndex(), chunks.length - 1));
    return chunks[idx];
  });

  readonly connectionBadge = computed(() => {
    if (this.rtcStatus() === 'connected') return 'WebRTC P2P Connected';
    const count = this.peers().length;
    if (count > 0) return `${count} Local Tab Peer${count === 1 ? '' : 's'} Synced`;
    return 'Room Ready (Zero Server)';
  });

  ngOnInit(): void {
    this.toolActions.register(this.destroyRef, () => [
      {
        id: 'wr-new-room',
        label: 'Generate Fresh War Room Code',
        icon: 'refresh',
        category: 'P2P War Room',
        run: () => this.createNewRoom(),
      },
      {
        id: 'wr-copy-invite',
        label: 'Copy Room Invite URL',
        icon: 'link',
        category: 'P2P War Room',
        run: () => void this.copyText(this.roomInvite().url),
      },
      {
        id: 'wr-pairing-tab',
        label: 'Open QR & WebRTC Pairing',
        icon: 'qr_code_2',
        category: 'P2P War Room',
        run: () => this.activeTab.set('pairing'),
      },
    ]);

    const handed = this.handoff.consume('war-room');
    if (handed !== null) {
      this.updateField('rightText', handed);
    }

    // Check URL hash ?room=WR-XXXXXX
    if (typeof window !== 'undefined') {
      const hash = window.location.hash || '';
      const qIdx = hash.indexOf('?');
      if (qIdx !== -1) {
        const roomParam = new URLSearchParams(hash.slice(qIdx + 1)).get('room');
        if (roomParam && /^WR-[A-Z0-9]{4,10}$/i.test(roomParam.trim())) {
          this.switchRoom(roomParam.trim().toUpperCase());
          this.destroyRef.onDestroy(() => this.teardownTransports());
          return;
        }
      }
    }

    this.connectBroadcastChannel(this.roomId());
    this.destroyRef.onDestroy(() => this.teardownTransports());
  }

  createNewRoom(): void {
    const code = generateRoomCode();
    this.switchRoom(code);
  }

  joinByCode(): void {
    const raw = this.joinCodeInput().trim().toUpperCase();
    if (!raw) return;
    const normalized = raw.startsWith('WR-') ? raw : `WR-${raw}`;
    this.switchRoom(normalized);
    this.joinCodeInput.set('');
  }

  switchRoom(nextRoomId: string): void {
    this.teardownTransports();
    this.roomId.set(nextRoomId);
    this.peers.set([]);
    this.localSignalToken.set('');
    this.remoteSignalInput.set('');
    this.rtcStatus.set('idle');
    this.rtcError.set('');
    this.state.set(createInitialWarRoomState(nextRoomId, this.actorId));
    this.connectBroadcastChannel(nextRoomId);
  }

  updateField(field: 'leftText' | 'rightText' | 'scratchpad', value: string): void {
    const clock = ++this.lamportClock;
    this.state.update(cur => ({
      ...cur,
      [field]: { value, clock, actor: this.actorId },
    }));
    this.broadcastSync();
  }

  sendChatMessage(): void {
    const text = this.chatDraft().trim();
    if (!text) return;
    const id = `${this.actorId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.state.update(cur => ({
      ...cur,
      chat: [
        ...cur.chat,
        {
          id,
          sender: this.peerName() || 'Peer',
          actorId: this.actorId,
          text,
          ts: Date.now(),
        },
      ].slice(-100),
    }));
    this.chatDraft.set('');
    this.broadcastSync();
  }

  async createWebRtcOffer(): Promise<void> {
    if (typeof RTCPeerConnection === 'undefined') {
      this.rtcStatus.set('error');
      this.rtcError.set('WebRTC RTCPeerConnection is unavailable in this browser.');
      return;
    }
    this.closeRtcOnly();
    this.rtcError.set('');
    this.rtcStatus.set('gathering');

    try {
      const pc = this.createPeerConnection();
      const dc = pc.createDataChannel('war-room-sync', { ordered: true });
      this.bindDataChannel(dc);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await this.waitForIceComplete(pc);

      const sdp = pc.localDescription?.sdp ?? offer.sdp ?? '';
      const token = await encodeSignalPacket({
        v: 1,
        kind: 'offer',
        roomId: this.roomId(),
        peerName: this.peerName(),
        sdp,
      });
      this.localSignalToken.set(token);
      this.qrChunkIndex.set(0);
      this.rtcStatus.set('waiting-answer');
    } catch (e) {
      this.rtcStatus.set('error');
      this.rtcError.set(e instanceof Error ? e.message : 'Failed to create WebRTC offer.');
    }
  }

  async acceptRemoteSignal(): Promise<void> {
    if (typeof RTCPeerConnection === 'undefined') {
      this.rtcStatus.set('error');
      this.rtcError.set('WebRTC RTCPeerConnection is unavailable in this browser.');
      return;
    }
    this.rtcError.set('');
    try {
      const packet = await decodeSignalPacket(this.remoteSignalInput());
      if (packet.kind === 'offer') {
        this.closeRtcOnly();
        if (packet.roomId && packet.roomId !== this.roomId()) {
          this.roomId.set(packet.roomId);
          this.state.set(createInitialWarRoomState(packet.roomId, this.actorId));
          this.connectBroadcastChannel(packet.roomId);
        }
        this.rtcStatus.set('gathering');
        const pc = this.createPeerConnection();
        pc.ondatachannel = ev => this.bindDataChannel(ev.channel);

        await pc.setRemoteDescription({ type: 'offer', sdp: packet.sdp });
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await this.waitForIceComplete(pc);

        const sdp = pc.localDescription?.sdp ?? answer.sdp ?? '';
        const token = await encodeSignalPacket({
          v: 1,
          kind: 'answer',
          roomId: this.roomId(),
          peerName: this.peerName(),
          sdp,
        });
        this.localSignalToken.set(token);
        this.qrChunkIndex.set(0);
        this.rtcStatus.set('waiting-answer');
        this.registerPeer(packet.peerName, packet.peerName, 'webrtc');
      } else {
        if (!this.pc) {
          throw new Error('Create a WebRTC Offer first before applying an Answer token.');
        }
        await this.pc.setRemoteDescription({ type: 'answer', sdp: packet.sdp });
        this.registerPeer(packet.peerName, packet.peerName, 'webrtc');
      }
    } catch (e) {
      this.rtcStatus.set('error');
      this.rtcError.set(e instanceof Error ? e.message : 'Invalid signaling token.');
    }
  }

  sendDiffToTool(path: string, side: 'left' | 'right'): void {
    const val = side === 'left' ? this.state().leftText.value : this.state().rightText.value;
    this.handoff.send(path, val);
  }

  async copyText(text: string): Promise<void> {
    if (text) await copyToClipboard(text);
  }

  private createPeerConnection(): RTCPeerConnection {
    const iceServers: RTCIceServer[] = this.usePublicStun()
      ? [{ urls: 'stun:stun.l.google.com:19302' }]
      : [];
    const pc = new RTCPeerConnection({ iceServers });
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        this.rtcStatus.set('connected');
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        if (this.rtcStatus() === 'connected') this.rtcStatus.set('idle');
      }
    };
    this.pc = pc;
    return pc;
  }

  private bindDataChannel(dc: RTCDataChannel): void {
    this.dc = dc;
    dc.onopen = () => {
      this.rtcStatus.set('connected');
      this.sendWirePacket({ type: 'hello', peerId: this.actorId, peerName: this.peerName() });
      this.sendWirePacket({ type: 'sync', state: this.state() });
    };
    dc.onmessage = ev => {
      try {
        const pkt = JSON.parse(String(ev.data)) as WarRoomWirePacket;
        this.handleIncomingPacket(pkt, 'webrtc');
      } catch {
        // Ignore malformed packets
      }
    };
    dc.onclose = () => {
      if (this.rtcStatus() === 'connected') this.rtcStatus.set('idle');
    };
  }

  private waitForIceComplete(pc: RTCPeerConnection): Promise<void> {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise<void>(resolve => {
      const timer = setTimeout(() => resolve(), 2200);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timer);
          resolve();
        }
      };
    });
  }

  private connectBroadcastChannel(roomId: string): void {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      const bc = new BroadcastChannel(`dev-tools-war-room:${roomId}`);
      bc.onmessage = ev => {
        this.handleIncomingPacket(ev.data as WarRoomWirePacket, 'broadcast');
      };
      this.bc = bc;
      this.sendWirePacket({ type: 'hello', peerId: this.actorId, peerName: this.peerName() });
      this.sendWirePacket({ type: 'sync', state: this.state() });
    } catch {
      // BroadcastChannel may be unavailable in restricted contexts
    }
  }

  private handleIncomingPacket(pkt: WarRoomWirePacket, transport: 'broadcast' | 'webrtc'): void {
    if (!pkt || typeof pkt !== 'object') return;
    if (pkt.type === 'hello') {
      if (pkt.peerId === this.actorId) return;
      const alreadyKnown = this.peers().some(p => p.id === pkt.peerId);
      this.registerPeer(pkt.peerId, pkt.peerName, transport);
      if (!alreadyKnown) {
        this.sendWirePacket({ type: 'hello', peerId: this.actorId, peerName: this.peerName() });
        this.sendWirePacket({ type: 'sync', state: this.state() });
      }
      return;
    }
    if (pkt.type === 'sync' && pkt.state?.roomId === this.roomId()) {
      const res = mergeWarRoomState(this.state(), pkt.state);
      const maxRemote = Math.max(
        pkt.state.leftText.clock,
        pkt.state.rightText.clock,
        pkt.state.scratchpad.clock
      );
      if (maxRemote >= this.lamportClock) this.lamportClock = maxRemote + 1;
      if (res.changed) {
        this.state.set(res.merged);
      }
    }
  }

  private registerPeer(id: string, name: string, transport: 'broadcast' | 'webrtc'): void {
    this.peers.update(list => {
      const rest = list.filter(p => p.id !== id);
      return [...rest, { id, name, transport, lastSeen: Date.now() }];
    });
  }

  private broadcastSync(): void {
    this.sendWirePacket({ type: 'sync', state: this.state() });
  }

  private sendWirePacket(pkt: WarRoomWirePacket): void {
    try {
      this.bc?.postMessage(pkt);
    } catch {
      // Ignore closed channel
    }
    try {
      if (this.dc && this.dc.readyState === 'open') {
        this.dc.send(JSON.stringify(pkt));
      }
    } catch {
      // Ignore send errors
    }
  }

  private closeRtcOnly(): void {
    try { this.dc?.close(); } catch {}
    try { this.pc?.close(); } catch {}
    this.dc = null;
    this.pc = null;
  }

  private teardownTransports(): void {
    this.closeRtcOnly();
    try { this.bc?.close(); } catch {}
    this.bc = null;
  }
}
