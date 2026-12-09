// Pure client-side QR Code encoder (ISO/IEC 18004 Byte mode, ECC Level L, Versions 1..6 up to 134 UTF-8 bytes).

interface QrVersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: number;
  alignCenters: number[];
}

const QR_VERSIONS_L: readonly QrVersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19,  ecPerBlock: 7,  blocks: 1, alignCenters: [] },
  { version: 2, size: 25, dataCodewords: 34,  ecPerBlock: 10, blocks: 1, alignCenters: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55,  ecPerBlock: 15, blocks: 1, alignCenters: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80,  ecPerBlock: 20, blocks: 1, alignCenters: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecPerBlock: 26, blocks: 1, alignCenters: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecPerBlock: 18, blocks: 2, alignCenters: [6, 34] },
];

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.subarray(data.length);
}

function computeFormatBitsL(mask: number): number {
  const data = (0b01 << 3) | (mask & 0b111); // 01 = ECC Level L
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function encodeCodewords(bytes: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8); // Char count (8 bits for Versions 1..9)
  for (const b of bytes) pushBits(b, 8);

  const maxBits = spec.dataCodewords * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const padBytes = [0xec, 0x11];
  let p = 0;
  while (bits.length < maxBits) {
    pushBits(padBytes[p % 2], 8);
    p++;
  }

  const data = new Uint8Array(spec.dataCodewords);
  for (let i = 0; i < spec.dataCodewords; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | bits[i * 8 + b];
    data[i] = val;
  }

  const blockSize = Math.floor(spec.dataCodewords / spec.blocks);
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = data.subarray(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, spec.ecPerBlock));
  }

  const finalBytes: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(ecBlocks[b][i]);
  }
  return new Uint8Array(finalBytes);
}

function buildQrMatrixForSpec(codewords: Uint8Array, spec: QrVersionSpec): boolean[][] {
  const n = spec.size;
  const grid: Array<Array<boolean | null>> = Array.from({ length: n }, () => Array<boolean | null>(n).fill(null));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));

  const setModule = (r: number, c: number, dark: boolean, lock = true) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = dark;
    if (lock) reserved[r][c] = true;
  };

  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark = inOuter && (
          dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
        );
        setModule(r, c, dark, true);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  for (let i = 8; i < n - 8; i++) {
    const dark = i % 2 === 0;
    setModule(6, i, dark, true);
    setModule(i, 6, dark, true);
  }
  setModule(n - 8, 8, true, true); // Dark module

  // Reserve format info cells
  for (let i = 0; i <= 8; i++) {
    if (!reserved[8][i]) setModule(8, i, false, true);
    if (!reserved[i][8]) setModule(i, 8, false, true);
  }
  for (let i = n - 8; i < n; i++) {
    if (!reserved[8][i]) setModule(8, i, false, true);
    if (!reserved[i][8]) setModule(i, 8, false, true);
  }

  for (const cr of spec.alignCenters) {
    for (const cc of spec.alignCenters) {
      if ((cr === 6 && cc === 6) || (cr === 6 && cc === n - 7) || (cr === n - 7 && cc === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setModule(cr + dr, cc + dc, dark, true);
        }
      }
    }
  }

  // Place data bits in upward/downward zigzag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let rowOff = 0; rowOff < n; rowOff++) {
      const r = upward ? n - 1 - rowOff : rowOff;
      for (const c of [col, col - 1]) {
        if (!reserved[r][c]) {
          let dark = false;
          if (bitIdx < totalBits) {
            dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          grid[r][c] = dark;
        }
      }
    }
    upward = !upward;
  }

  const maskFn = (mask: number, r: number, c: number): boolean => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  let bestMask = 0;
  let bestScore = Infinity;
  let bestMatrix: boolean[][] = [];

  for (let m = 0; m < 8; m++) {
    const mat: boolean[][] = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (__, c) => {
        const base = Boolean(grid[r][c]);
        return reserved[r][c] ? base : (maskFn(m, r, c) ? !base : base);
      })
    );
    const fmt = computeFormatBitsL(m);
    for (let i = 0; i < 15; i++) {
      const bit = ((fmt >>> i) & 1) === 1;
      if (i < 6) mat[i][8] = bit;
      else if (i < 8) mat[i + 1][8] = bit;
      else mat[n - 15 + i][8] = bit;

      if (i < 8) mat[8][n - 1 - i] = bit;
      else if (i < 9) mat[8][15 - i] = bit;
      else mat[8][14 - i] = bit;
    }

    let penalty = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty++;
        } else run = 1;
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty++;
        } else run = 1;
      }
    }
    if (penalty < bestScore) {
      bestScore = penalty;
      bestMask = m;
      bestMatrix = mat;
    }
  }
  void bestMask;
  return bestMatrix;
}

export function generateQrSvg(
  payload: string,
  options: { darkColor?: string; lightColor?: string; modulePx?: number; quietZone?: number } = {}
): { svg: string; size: number; version: number; dataUri: string } {
  const bytes = new TextEncoder().encode(payload);
  if (!bytes.length) throw new Error('Enter text or URL to encode into a QR code');
  const spec = QR_VERSIONS_L.find(v => bytes.length <= v.dataCodewords - 2);
  if (!spec) {
    throw new Error(`Payload (${bytes.length} bytes) exceeds max 134-byte offline QR Version 6 capacity`);
  }

  const codewords = encodeCodewords(bytes, spec);
  const matrix = buildQrMatrixForSpec(codewords, spec);
  const modPx = Math.max(4, Math.min(14, options.modulePx ?? 8));
  const quiet = options.quietZone ?? 4;
  const totalPx = (spec.size + quiet * 2) * modPx;
  const darkColor = options.darkColor || '#0f172a';
  const lightColor = options.lightColor || '#ffffff';

  const rects: string[] = [];
  for (let r = 0; r < spec.size; r++) {
    for (let c = 0; c < spec.size; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${(c + quiet) * modPx}" y="${(r + quiet) * modPx}" width="${modPx}" height="${modPx}"/>`);
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalPx} ${totalPx}" width="${totalPx}" height="${totalPx}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${lightColor}"/><g fill="${darkColor}">${rects.join('')}</g></svg>`;
  const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  return { svg, size: spec.size, version: spec.version, dataUri };
}
