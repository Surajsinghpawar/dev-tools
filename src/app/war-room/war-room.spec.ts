import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { WarRoomTool } from './war-room';
import {
  buildRoomInviteQr,
  buildSignalQrChunks,
  computeWarRoomDiff,
  createInitialWarRoomState,
  decodeSignalPacket,
  encodeSignalPacket,
  generateRoomCode,
  mergeWarRoomState,
} from './war-room.util';

describe('Zero-Server P2P War Room Sync, Signaling & UI', () => {
  it('generates room codes and converges concurrent edits deterministically via LWW + chat union', () => {
    const code = generateRoomCode();
    expect(code).toMatch(/^WR-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);

    const local = createInitialWarRoomState(code, 'peer-a');
    local.leftText = { value: 'baseline-a', clock: 5, actor: 'peer-a' };
    local.rightText = { value: 'tie-a', clock: 4, actor: 'peer-a' };
    local.chat = [{ id: 'm1', sender: 'Alice', actorId: 'peer-a', text: 'first', ts: 100 }];

    const remote = createInitialWarRoomState(code, 'peer-b');
    remote.leftText = { value: 'stale-b', clock: 2, actor: 'peer-b' };
    remote.rightText = { value: 'tie-b', clock: 4, actor: 'peer-b' }; // peer-b > peer-a on tie
    remote.scratchpad = { value: 'updated notes', clock: 7, actor: 'peer-b' };
    remote.chat = [
      { id: 'm1', sender: 'Alice', actorId: 'peer-a', text: 'first', ts: 100 },
      { id: 'm2', sender: 'Bob', actorId: 'peer-b', text: 'second', ts: 200 },
    ];

    const { merged, changed } = mergeWarRoomState(local, remote);
    expect(changed).toBe(true);
    expect(merged.leftText.value).toBe('baseline-a');
    expect(merged.rightText.value).toBe('tie-b');
    expect(merged.scratchpad.value).toBe('updated notes');
    expect(merged.chat.map(c => c.id)).toEqual(['m1', 'm2']);

    // Idempotence check
    expect(mergeWarRoomState(merged, remote).changed).toBe(false);
  });

  it('computes live unified diff stats between baseline and modified payloads', () => {
    const diff = computeWarRoomDiff('line1\nline2', 'line1\nline2-edited\nline3');
    expect(diff.added).toBe(2);
    expect(diff.removed).toBe(1);
    expect(diff.same).toBe(1);
  });

  it('encodes and decodes compressed WebRTC Offer/Answer tokens cleanly', async () => {
    const token = await encodeSignalPacket({
      v: 1,
      kind: 'offer',
      roomId: 'WR-9K2M4P',
      peerName: 'Ada',
      sdp: 'v=0\r\no=- 12345 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\n',
    });
    expect(token.startsWith('WR1:') || token.startsWith('WR0:')).toBe(true);

    const decoded = await decodeSignalPacket(token);
    expect(decoded.kind).toBe('offer');
    expect(decoded.roomId).toBe('WR-9K2M4P');
    expect(decoded.peerName).toBe('Ada');
    expect(decoded.sdp).toContain('127.0.0.1');
  });

  it('generates offline Room Invite QR SVG and multi-frame signal QR chunks', () => {
    const invite = buildRoomInviteQr('WR-7X3K9P', 'http://localhost:4200/');
    expect(invite.url).toContain('#/war-room?room=WR-7X3K9P');
    expect(invite.svg).toContain('<svg');

    const chunks = buildSignalQrChunks('WR1:' + 'A'.repeat(230), 100);
    expect(chunks.length).toBe(3);
    expect(chunks[0].raw.startsWith('WRC:1/3:')).toBe(true);
    expect(chunks[2].svg).toContain('<svg');
  });

  it('renders WarRoomTool, switches tabs, posts peer chat, and displays QR pairing', async () => {
    await TestBed.configureTestingModule({
      imports: [WarRoomTool],
      providers: [provideRouter([{ path: 'war-room', component: WarRoomTool }])],
    }).compileComponents();

    const fixture = TestBed.createComponent(WarRoomTool);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.wr-diff-row').length).toBeGreaterThan(0);

    // Edit baseline and check diff updates
    comp.updateField('leftText', 'hello\nworld');
    comp.updateField('rightText', 'hello\np2p');
    fixture.detectChanges();
    expect(comp.diffSummary().added).toBe(1);
    expect(comp.diffSummary().removed).toBe(1);

    // Switch to Scratchpad & Chat tab and send a message
    const tabs = Array.from(el.querySelectorAll('[role="tab"]')) as HTMLButtonElement[];
    expect(tabs.length).toBe(3);
    tabs[1].click();
    comp.chatDraft.set('Check traceId=9981');
    comp.sendChatMessage();
    fixture.detectChanges();
    expect(el.textContent).toContain('Check traceId=9981');

    // Switch to QR & WebRTC Pairing tab
    tabs[2].click();
    fixture.detectChanges();
    expect(el.querySelector('.wr-qr-box svg')).toBeTruthy();
  });
});
