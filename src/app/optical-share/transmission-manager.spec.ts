import { afterEach, describe, expect, it, vi } from 'vitest';
import { PreparedTransfer, TransferWorkerService } from './transfer-worker.service';
import { TransmissionManager } from './transmission-manager';
import { OPTICAL_HEIGHT, OPTICAL_WIDTH } from './optical-frame';
import { PROTOCOL_VERSION, SYMBOL_SIZE, TransferManifest, encodeManifest } from './optical-protocol';

describe('TransmissionManager', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts sending source data immediately after the first header frame', async () => {
    const manifest: TransferManifest = {
      version: PROTOCOL_VERSION,
      transmissionId: new Uint8Array(16).fill(1),
      filename: 'sample.txt',
      mimeType: 'text/plain',
      originalSize: 0,
      compressedSize: 0,
      encryptedSize: 16,
      salt: new Uint8Array(16).fill(2),
      iv: new Uint8Array(12).fill(3),
      sha256: new Uint8Array(32).fill(4),
      symbolSize: SYMBOL_SIZE,
      sourcePacketCount: 1,
      pbkdf2Iterations: 310_000,
      compressed: false,
    };
    const prepared: PreparedTransfer = {
      manifest,
      manifestBytes: encodeManifest(manifest),
      encrypted: new Uint8Array(16),
    };
    const callbacks: FrameRequestCallback[] = [];
    let callbackId = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.push(callback);
      return ++callbackId;
    });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);

    const context = { fillStyle: '', fillRect: () => undefined };
    const canvas = {
      width: OPTICAL_WIDTH,
      height: OPTICAL_HEIGHT,
      getContext: () => context,
    } as unknown as HTMLCanvasElement;
    const manager = new TransmissionManager(new StubTransferWorker(prepared));

    await manager.prepare(new Blob([]) as File, 'a sufficiently long passphrase');
    manager.start(canvas);
    callbacks.shift()?.(34);
    callbacks.shift()?.(68);

    expect(manager.sourcePacketsSent()).toBe(1);
    manager.dispose();
  });
});

class StubTransferWorker extends TransferWorkerService {
  constructor(private readonly prepared: PreparedTransfer) {
    super();
  }

  override async prepare(
    _file: File,
    _passphrase: string,
    _onPhase: (phase: string) => void,
  ): Promise<PreparedTransfer> {
    return this.prepared;
  }

  override cancelPending(_kind: 'prepare' | 'decrypt'): void {}
}
