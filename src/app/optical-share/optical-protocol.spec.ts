import { describe, expect, it } from 'vitest';
import { FountainDecoder, FountainEncoder } from './fountain-code';
import { TransferCryptoService } from './crypto.service';
import {
  OPTICAL_COLUMNS,
  OPTICAL_ROWS,
  OpticalFrameDecoder,
  decodeOpticalFrame,
  encodeOpticalGrid,
} from './optical-frame';
import {
  PACKET_TYPE_SYMBOL,
  PROTOCOL_VERSION,
  SYMBOL_SIZE,
  TransferManifest,
  crc32,
  decodeManifest,
  decodePacket,
  encodeManifest,
  encodePacket,
} from './optical-protocol';

describe('optical transfer protocol', () => {
  it('uses the standard CRC-32 check value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('round-trips the binary manifest and rejects modified metadata', () => {
    const manifest = createManifest();
    const encoded = encodeManifest(manifest);
    expect(decodeManifest(encoded)).toEqual(manifest);

    encoded[encoded.length - 5] ^= 0x40;
    expect(() => decodeManifest(encoded)).toThrow('Manifest checksum mismatch');
  });

  it('round-trips a packet and rejects payload corruption', () => {
    const packet = {
      version: PROTOCOL_VERSION,
      type: PACKET_TYPE_SYMBOL,
      transmissionId: new Uint8Array(16).fill(7),
      sequence: 12,
      totalPackets: 24,
      payload: new Uint8Array(SYMBOL_SIZE).fill(0xa5),
    };
    const encoded = encodePacket(packet);
    expect(decodePacket(encoded)).toEqual(packet);

    encoded[encoded.length - 5] ^= 1;
    expect(() => decodePacket(encoded)).toThrow('checksum mismatch');
  });

  it('recovers erased source symbols from systematic and repair packets', () => {
    const transmissionId = new Uint8Array(16).map((_, index) => index * 13);
    const data = Uint8Array.from({ length: 64 * 32 }, (_, index) => (index * 37 + 19) & 0xff);
    const encoder = new FountainEncoder(data, 32, transmissionId);
    const decoder = new FountainDecoder(encoder.sourceCount, 32, transmissionId);

    for (let sequence = 0; sequence < encoder.sourceCount; sequence++) {
      if (sequence % 7 !== 0) {
        decoder.accept(sequence, encoder.encode(sequence).payload);
      }
    }
    for (let sequence = encoder.sourceCount; sequence < encoder.sourceCount * 3; sequence++) {
      decoder.accept(sequence, encoder.encode(sequence).payload);
      if (decoder.isComplete) {
        break;
      }
    }

    expect(decoder.isComplete).toBe(true);
    expect(decoder.assemble(data.length)).toEqual(data);
  });

  it('authenticates AES-GCM data and binds additional metadata', async () => {
    const service = new TransferCryptoService();
    const salt = new Uint8Array(16).fill(3);
    const iv = new Uint8Array(12).fill(4);
    const data = new TextEncoder().encode('offline optical transfer');
    const aad = new TextEncoder().encode('manifest metadata');
    const key = await service.deriveKey('a passphrase with enough length', salt, 100_000);
    const encrypted = await service.encrypt(data, key, iv, aad);

    expect(await service.decrypt(encrypted, key, iv, aad)).toEqual(data);
    await expect(service.decrypt(encrypted, key, iv, new Uint8Array([0]))).rejects.toThrow('Decryption failed');
  });

  it('fills unused optical cells with balanced frame-specific padding', () => {
    const grid = encodeOpticalGrid(new Uint8Array([0]), 7);
    const lowerGrid = grid.slice(40 * OPTICAL_COLUMNS, 50 * OPTICAL_COLUMNS);
    const nextFrame = encodeOpticalGrid(new Uint8Array([0]), 8);
    const whiteCells = lowerGrid.reduce((count, cell) => count + cell, 0);

    expect(whiteCells).toBeGreaterThan(lowerGrid.length * 0.35);
    expect(whiteCells).toBeLessThan(lowerGrid.length * 0.65);
    expect(lowerGrid).not.toEqual(nextFrame.slice(40 * OPTICAL_COLUMNS, 50 * OPTICAL_COLUMNS));
  });

  it('decodes an optical frame under perspective skew and changed brightness', () => {
    const payload = Uint8Array.from({ length: 240 }, (_, index) => (index * 29 + 11) & 0xff);
    const frameId = 0x1234abcd;
    const grid = encodeOpticalGrid(payload, frameId);
    const image = makeSkewedImage(grid);

    expect(decodeOpticalFrame(image)).toEqual({ frameId, payload });
  }, 15_000);

  it('decodes an optical frame at the receiver camera processing size', () => {
    const payload = Uint8Array.from({ length: 240 }, (_, index) => (index * 29 + 11) & 0xff);
    const frameId = 0x1234abcd;
    const grid = encodeOpticalGrid(payload, frameId);
    const image = makeSkewedImage(grid, 480, 270, [
      { sourceX: 59, sourceY: 8, targetX: 0, targetY: 0 },
      { sourceX: 420, sourceY: 5, targetX: OPTICAL_COLUMNS, targetY: 0 },
      { sourceX: 414, sourceY: 263, targetX: OPTICAL_COLUMNS, targetY: OPTICAL_ROWS },
      { sourceX: 62, sourceY: 261, targetX: 0, targetY: OPTICAL_ROWS },
    ]);

    expect(decodeOpticalFrame(image)).toEqual({ frameId, payload });
  }, 15_000);

  it('reuses calibrated geometry for successive frames from a steady camera', () => {
    const decoder = new OpticalFrameDecoder();
    const firstPayload = Uint8Array.from({ length: 240 }, (_, index) => (index * 29 + 11) & 0xff);
    const secondPayload = Uint8Array.from({ length: 240 }, (_, index) => (index * 17 + 3) & 0xff);
    const firstFrameId = 0x1234abcd;
    const secondFrameId = 0x1234abce;
    const firstImage = makeSkewedImage(encodeOpticalGrid(firstPayload, firstFrameId));
    const secondImage = makeSkewedImage(encodeOpticalGrid(secondPayload, secondFrameId));

    expect(decoder.decode(firstImage)).toEqual({ frameId: firstFrameId, payload: firstPayload });
    expect(decoder.decode(secondImage)).toEqual({ frameId: secondFrameId, payload: secondPayload });
  }, 15_000);

  it('decodes an optical frame from a higher-resolution camera capture', () => {
    const payload = Uint8Array.from({ length: 240 }, (_, index) => (index * 29 + 11) & 0xff);
    const frameId = 0x1234abcd;
    const grid = encodeOpticalGrid(payload, frameId);
    const image = makeSkewedImage(grid, 640, 360, [
      { sourceX: 80, sourceY: 10, targetX: 0, targetY: 0 },
      { sourceX: 560, sourceY: 8, targetX: OPTICAL_COLUMNS, targetY: 0 },
      { sourceX: 554, sourceY: 352, targetX: OPTICAL_COLUMNS, targetY: OPTICAL_ROWS },
      { sourceX: 82, sourceY: 350, targetX: 0, targetY: OPTICAL_ROWS },
    ]);

    expect(decodeOpticalFrame(image)).toEqual({ frameId, payload });
  }, 15_000);

  it('decodes a portrait camera view of a rotated sender screen', () => {
    const payload = Uint8Array.from({ length: 240 }, (_, index) => (index * 29 + 11) & 0xff);
    const frameId = 0x1234abcd;
    const grid = encodeOpticalGrid(payload, frameId);
    const image = makeSkewedImage(grid, 270, 480, [
      { sourceX: 265, sourceY: 60, targetX: 0, targetY: 0 },
      { sourceX: 265, sourceY: 420, targetX: OPTICAL_COLUMNS, targetY: 0 },
      { sourceX: 5, sourceY: 420, targetX: OPTICAL_COLUMNS, targetY: OPTICAL_ROWS },
      { sourceX: 5, sourceY: 60, targetX: 0, targetY: OPTICAL_ROWS },
    ]);

    expect(decodeOpticalFrame(image)).toEqual({ frameId, payload });
  }, 15_000);

  it('decodes full-size SYMBOL_SIZE packets at 1280x720 with tilt, camera blur, uneven lighting, and cell errors', () => {
    const payload = Uint8Array.from({ length: SYMBOL_SIZE + 34 }, (_, index) => (index * 41 + 9) & 0xff);
    const frameId = 0x55aa1234;
    const grid = encodeOpticalGrid(payload, frameId);
    // Corrupt 20 interior data cells to simulate glare/dust/noise
    for (let index = 0; index < 20; index++) {
      const cellIdx = (15 + index * 3) * OPTICAL_COLUMNS + (20 + index * 4);
      grid[cellIdx] = grid[cellIdx] ? 0 : 1;
    }
    const sharp = makeSkewedImage(
      grid,
      1280,
      720,
      [
        { sourceX: 190, sourceY: 45, targetX: 0, targetY: 0 },
        { sourceX: 1110, sourceY: 90, targetX: OPTICAL_COLUMNS, targetY: 0 },
        { sourceX: 1060, sourceY: 685, targetX: OPTICAL_COLUMNS, targetY: OPTICAL_ROWS },
        { sourceX: 145, sourceY: 635, targetX: 0, targetY: OPTICAL_ROWS },
      ],
      (x, y, white) => {
        const factor = 0.55 + 0.45 * ((x / 1280 + y / 720) * 0.5);
        const base = white ? 225 : 28;
        return Math.round(base * factor + (x / 1280) * 45);
      },
    );
    const blurred = boxBlurImage(sharp);

    const start = performance.now();
    const decoded = decodeOpticalFrame(blurred);
    const elapsed = performance.now() - start;

    expect(decoded).toEqual({ frameId, payload });
    expect(elapsed).toBeLessThan(150);
  });

  it('tracks jittering hand motion across consecutive frames in OpticalFrameDecoder', () => {
    const decoder = new OpticalFrameDecoder();
    const payload1 = Uint8Array.from({ length: 300 }, (_, index) => (index * 19 + 5) & 0xff);
    const payload2 = Uint8Array.from({ length: 300 }, (_, index) => (index * 31 + 17) & 0xff);

    const image1 = makeSkewedImage(encodeOpticalGrid(payload1, 10), 640, 360, [
      { sourceX: 80, sourceY: 16, targetX: 0, targetY: 0 },
      { sourceX: 560, sourceY: 14, targetX: OPTICAL_COLUMNS, targetY: 0 },
      { sourceX: 554, sourceY: 348, targetX: OPTICAL_COLUMNS, targetY: OPTICAL_ROWS },
      { sourceX: 82, sourceY: 344, targetX: 0, targetY: OPTICAL_ROWS },
    ]);
    const image2 = makeSkewedImage(encodeOpticalGrid(payload2, 11), 640, 360, [
      { sourceX: 84, sourceY: 19, targetX: 0, targetY: 0 },
      { sourceX: 564, sourceY: 18, targetX: OPTICAL_COLUMNS, targetY: 0 },
      { sourceX: 557, sourceY: 352, targetX: OPTICAL_COLUMNS, targetY: OPTICAL_ROWS },
      { sourceX: 85, sourceY: 347, targetX: 0, targetY: OPTICAL_ROWS },
    ]);

    expect(decoder.decode(image1)).toEqual({ frameId: 10, payload: payload1 });
    expect(decoder.decode(image2)).toEqual({ frameId: 11, payload: payload2 });
  });
});

function createManifest(): TransferManifest {
  return {
    version: PROTOCOL_VERSION,
    transmissionId: new Uint8Array(16).fill(9),
    filename: 'archive.tar.zst',
    mimeType: 'application/zstd',
    originalSize: 24,
    compressedSize: 24,
    encryptedSize: 40,
    salt: new Uint8Array(16).fill(1),
    iv: new Uint8Array(12).fill(2),
    sha256: new Uint8Array(32).fill(3),
    symbolSize: SYMBOL_SIZE,
    sourcePacketCount: 1,
    pbkdf2Iterations: 310_000,
    compressed: false,
  };
}

function makeSkewedImage(
  grid: Uint8Array,
  width = 480,
  height = 360,
  corners: ReadonlyArray<{ sourceX: number; sourceY: number; targetX: number; targetY: number }> = [
    { sourceX: 28, sourceY: 24, targetX: 0, targetY: 0 },
    { sourceX: 450, sourceY: 38, targetX: OPTICAL_COLUMNS, targetY: 0 },
    { sourceX: 415, sourceY: 335, targetX: OPTICAL_COLUMNS, targetY: OPTICAL_ROWS },
    { sourceX: 58, sourceY: 315, targetX: 0, targetY: OPTICAL_ROWS },
  ],
  brightnessAt?: (x: number, y: number, white: boolean) => number,
): { width: number; height: number; data: Uint8ClampedArray } {
  const transform = solveProjective(corners);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const denominator = transform[6] * x + transform[7] * y + 1;
      const gridX = Math.floor((transform[0] * x + transform[1] * y + transform[2]) / denominator);
      const gridY = Math.floor((transform[3] * x + transform[4] * y + transform[5]) / denominator);
      const inside = gridX >= 0 && gridX < OPTICAL_COLUMNS && gridY >= 0 && gridY < OPTICAL_ROWS;
      const white = inside && grid[gridY * OPTICAL_COLUMNS + gridX] === 1;
      const brightness = inside
        ? (brightnessAt ? brightnessAt(x, y, white) : (white ? 208 : 34))
        : 18;
      const offset = (y * width + x) * 4;
      data[offset] = brightness;
      data[offset + 1] = brightness;
      data[offset + 2] = brightness;
      data[offset + 3] = 255;
    }
  }
  return { width, height, data };
}

function boxBlurImage(image: { width: number; height: number; data: Uint8ClampedArray }): {
  width: number;
  height: number;
  data: Uint8ClampedArray;
} {
  const { width, height, data } = image;
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const py = Math.min(height - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const px = Math.min(width - 1, Math.max(0, x + dx));
          const srcOffset = (py * width + px) * 4;
          sumR += data[srcOffset];
          sumG += data[srcOffset + 1];
          sumB += data[srcOffset + 2];
          count++;
        }
      }
      const offset = (y * width + x) * 4;
      out[offset] = Math.round(sumR / count);
      out[offset + 1] = Math.round(sumG / count);
      out[offset + 2] = Math.round(sumB / count);
      out[offset + 3] = 255;
    }
  }
  return { width, height, data: out };
}

function solveProjective(
  points: ReadonlyArray<{ sourceX: number; sourceY: number; targetX: number; targetY: number }>,
): number[] {
  const matrix: number[][] = [];
  for (const { sourceX: x, sourceY: y, targetX: u, targetY: v } of points) {
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let pivot = 0; pivot < 8; pivot++) {
    let best = pivot;
    for (let row = pivot + 1; row < 8; row++) {
      if (Math.abs(matrix[row][pivot]) > Math.abs(matrix[best][pivot])) {
        best = row;
      }
    }
    [matrix[pivot], matrix[best]] = [matrix[best], matrix[pivot]];
    const divisor = matrix[pivot][pivot];
    for (let column = pivot; column <= 8; column++) {
      matrix[pivot][column] /= divisor;
    }
    for (let row = 0; row < 8; row++) {
      if (row === pivot) {
        continue;
      }
      const factor = matrix[row][pivot];
      for (let column = pivot; column <= 8; column++) {
        matrix[row][column] -= factor * matrix[pivot][column];
      }
    }
  }
  return matrix.map(row => row[8]);
}
