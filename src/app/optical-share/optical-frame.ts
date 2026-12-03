import { crc32 } from './optical-protocol';
import { rsDecode, rsEncode } from './reed-solomon';

export const OPTICAL_COLUMNS = 104;
export const OPTICAL_ROWS = 78;
export const OPTICAL_WIDTH = 832;
export const OPTICAL_HEIGHT = 624;

const MARKER_SIZE = 9;
const MARKER_CENTER = MARKER_SIZE / 2;
const MARKER_PATTERN = createMarkerPattern();
const CALIBRATION = [
  { x: 45, y: 1, size: 2, white: false },
  { x: 52, y: 1, size: 2, white: true },
  { x: 101, y: 34, size: 2, white: false },
  { x: 101, y: 41, size: 2, white: true },
  { x: 45, y: 75, size: 2, white: false },
  { x: 52, y: 75, size: 2, white: true },
  { x: 1, y: 34, size: 2, white: true },
  { x: 1, y: 41, size: 2, white: false },
  { x: 48, y: 38, size: 2, white: false },
  { x: 53, y: 38, size: 2, white: true },
] as const;

const MARKER_CENTERS = [
  { x: MARKER_CENTER, y: MARKER_CENTER },
  { x: OPTICAL_COLUMNS - MARKER_CENTER, y: MARKER_CENTER },
  { x: OPTICAL_COLUMNS - MARKER_CENTER, y: OPTICAL_ROWS - MARKER_CENTER },
  { x: MARKER_CENTER, y: OPTICAL_ROWS - MARKER_CENTER },
] as const;

const DATA_SLOTS = createDataSlots();
const WHITENING_MASK = createWhiteningMask(1024);
const FRAME_MAGIC = [0x4f, 0x46] as const;
const FRAME_HEADER_RAW_SIZE = 8;
const FRAME_HEADER_NSYM = 8;
const FRAME_HEADER_ENCODED_SIZE = FRAME_HEADER_RAW_SIZE + FRAME_HEADER_NSYM;
const FRAME_TRAILER_SIZE = 4;
const BODY_NSYM = 20;
const SINGLE_BLOCK_MAX_RAW = 235;

export const OPTICAL_MAX_PACKET_SIZE = 866;

export interface DecodedOpticalFrame {
  readonly frameId: number;
  readonly payload: Uint8Array;
}

export interface OpticalPixelImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

interface FinderCandidate {
  x: number;
  y: number;
  moduleH: number;
  moduleV: number;
  contrast: number;
  count: number;
}

interface AnchorSample {
  readonly gx: number;
  readonly gy: number;
  readonly threshold: number;
}

export class OpticalFrameDecoder {
  private lastCorners: FinderCandidate[] | null = null;
  private grayscaleBuffer: Uint8Array | null = null;

  decode(image: OpticalPixelImage): DecodedOpticalFrame | null {
    if (image.width < 32 || image.height < 32) {
      return null;
    }
    const pixelCount = image.width * image.height;
    if (!this.grayscaleBuffer || this.grayscaleBuffer.length !== pixelCount) {
      this.grayscaleBuffer = new Uint8Array(pixelCount);
    }
    const grayscale = grayscaleImage(image, this.grayscaleBuffer);

    if (this.lastCorners) {
      const tracked = tryTrackedCorners(grayscale, image.width, image.height, this.lastCorners);
      if (tracked) {
        this.lastCorners = tracked.corners;
        return tracked.frame;
      }
    }

    const detected = detectAndDecode(grayscale, image.width, image.height);
    if (detected) {
      this.lastCorners = detected.corners;
      return detected.frame;
    }

    this.lastCorners = null;
    return null;
  }

  reset(): void {
    this.lastCorners = null;
    this.grayscaleBuffer = null;
  }
}

export function encodeOpticalGrid(payload: Uint8Array, frameId: number): Uint8Array {
  if (payload.length > OPTICAL_MAX_PACKET_SIZE || !Number.isInteger(frameId) || frameId < 0 || frameId > 0xffffffff) {
    throw new RangeError('Optical frame payload or frame ID is out of range.');
  }
  const grid = createBaseGrid();
  const frameBytes = encodeFrameBytes(payload, frameId);

  let paddingState = (frameId ^ 0xa341316c) >>> 0;
  const totalEncodedBits = frameBytes.length * 8;
  for (let bit = 0; bit < DATA_SLOTS.length; bit++) {
    const slot = DATA_SLOTS[bit];
    let value: number;
    if (bit < totalEncodedBits) {
      value = (frameBytes[bit >>> 3] >>> (7 - (bit & 7))) & 1;
    } else {
      paddingState ^= paddingState << 13;
      paddingState ^= paddingState >>> 17;
      paddingState ^= paddingState << 5;
      value = paddingState >>> 31;
    }
    if (value) {
      grid[slot.y * OPTICAL_COLUMNS + slot.x] = 1;
    }
  }
  return grid;
}

export function renderOpticalFrame(canvas: HTMLCanvasElement, payload: Uint8Array, frameId: number): void {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) {
    throw new Error('Canvas 2D context is not available.');
  }
  if (canvas.width !== OPTICAL_WIDTH) {
    canvas.width = OPTICAL_WIDTH;
  }
  if (canvas.height !== OPTICAL_HEIGHT) {
    canvas.height = OPTICAL_HEIGHT;
  }
  context.fillStyle = '#000';
  context.fillRect(0, 0, OPTICAL_WIDTH, OPTICAL_HEIGHT);
  const grid = encodeOpticalGrid(payload, frameId);
  context.fillStyle = '#fff';
  const cellWidth = OPTICAL_WIDTH / OPTICAL_COLUMNS;
  const cellHeight = OPTICAL_HEIGHT / OPTICAL_ROWS;
  for (let y = 0; y < OPTICAL_ROWS; y++) {
    const rowOffset = y * OPTICAL_COLUMNS;
    let x = 0;
    while (x < OPTICAL_COLUMNS) {
      if (!grid[rowOffset + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < OPTICAL_COLUMNS && grid[rowOffset + x]) {
        x++;
      }
      context.fillRect(start * cellWidth, y * cellHeight, (x - start) * cellWidth, cellHeight);
    }
  }
}

export function decodeOpticalFrame(image: OpticalPixelImage): DecodedOpticalFrame | null {
  if (image.width < 32 || image.height < 32) {
    return null;
  }
  const grayscale = grayscaleImage(image);
  return detectAndDecode(grayscale, image.width, image.height)?.frame ?? null;
}

function createBaseGrid(): Uint8Array {
  const grid = new Uint8Array(OPTICAL_COLUMNS * OPTICAL_ROWS);
  for (const patch of CALIBRATION) {
    if (patch.white) {
      setGridPatch(grid, patch.x, patch.y, patch.size, 1);
    }
  }
  for (let markerIndex = 0; markerIndex < 4; markerIndex++) {
    const origin = markerOrigin(markerIndex);
    for (let y = 0; y < MARKER_SIZE; y++) {
      for (let x = 0; x < MARKER_SIZE; x++) {
        if (MARKER_PATTERN[y * MARKER_SIZE + x]) {
          grid[(origin.y + y) * OPTICAL_COLUMNS + (origin.x + x)] = 1;
        }
      }
    }
  }
  return grid;
}

function encodeFrameBytes(payload: Uint8Array, frameId: number): Uint8Array {
  const headerRaw = new Uint8Array(FRAME_HEADER_RAW_SIZE);
  const headerView = new DataView(headerRaw.buffer);
  headerRaw[0] = FRAME_MAGIC[0];
  headerRaw[1] = FRAME_MAGIC[1];
  headerView.setUint32(2, frameId);
  headerView.setUint16(6, payload.length);
  const headerEncoded = rsEncode(headerRaw, FRAME_HEADER_NSYM);

  const bodyRaw = new Uint8Array(payload.length + FRAME_TRAILER_SIZE);
  bodyRaw.set(payload, 0);
  const crcInput = new Uint8Array(FRAME_HEADER_RAW_SIZE + payload.length);
  crcInput.set(headerRaw, 0);
  crcInput.set(payload, FRAME_HEADER_RAW_SIZE);
  new DataView(bodyRaw.buffer).setUint32(payload.length, crc32(crcInput));

  const bodyEncoded = encodeBodyBlocks(bodyRaw);
  const frameBytes = new Uint8Array(headerEncoded.length + bodyEncoded.length);
  frameBytes.set(headerEncoded, 0);
  frameBytes.set(bodyEncoded, headerEncoded.length);
  applyWhiteningBytes(frameBytes, 0);
  return frameBytes;
}

function createMarkerPattern(): boolean[] {
  return Array.from({ length: MARKER_SIZE * MARKER_SIZE }, (_, index) => {
    const x = index % MARKER_SIZE;
    const y = Math.floor(index / MARKER_SIZE);
    const dist = Math.max(Math.abs(x - 4), Math.abs(y - 4));
    return dist === 4 || dist === 2;
  });
}

function markerOrigin(index: number): { x: number; y: number } {
  return {
    x: index === 1 || index === 2 ? OPTICAL_COLUMNS - MARKER_SIZE : 0,
    y: index >= 2 ? OPTICAL_ROWS - MARKER_SIZE : 0,
  };
}

function setGridPatch(grid: Uint8Array, x: number, y: number, size: number, value: number): void {
  if (value === 0) {
    return;
  }
  for (let patchY = 0; patchY < size; patchY++) {
    for (let patchX = 0; patchX < size; patchX++) {
      grid[(y + patchY) * OPTICAL_COLUMNS + (x + patchX)] = value;
    }
  }
}

function createDataSlots(): Array<{ x: number; y: number }> {
  const slots: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < OPTICAL_ROWS; y++) {
    for (let x = 0; x < OPTICAL_COLUMNS; x++) {
      const inMarker = (x < MARKER_SIZE || x >= OPTICAL_COLUMNS - MARKER_SIZE) &&
        (y < MARKER_SIZE || y >= OPTICAL_ROWS - MARKER_SIZE);
      const inCalibration = CALIBRATION.some(patch =>
        x >= patch.x && x < patch.x + patch.size && y >= patch.y && y < patch.y + patch.size);
      if (!inMarker && !inCalibration) {
        slots.push({ x, y });
      }
    }
  }
  return slots;
}

function encodeBodyBlocks(bodyRaw: Uint8Array): Uint8Array {
  const numBlocks = Math.max(1, Math.ceil(bodyRaw.length / SINGLE_BLOCK_MAX_RAW));
  if (numBlocks === 1) {
    return rsEncode(bodyRaw, BODY_NSYM);
  }
  const encodedBlocks: Uint8Array[] = [];
  for (let b = 0; b < numBlocks; b++) {
    const blockRawLen = Math.floor(bodyRaw.length / numBlocks) + (b < bodyRaw.length % numBlocks ? 1 : 0);
    const blockRaw = new Uint8Array(blockRawLen);
    for (let i = 0; i < blockRawLen; i++) {
      blockRaw[i] = bodyRaw[i * numBlocks + b];
    }
    encodedBlocks.push(rsEncode(blockRaw, BODY_NSYM));
  }
  const totalLen = bodyRaw.length + numBlocks * BODY_NSYM;
  const interleaved = new Uint8Array(totalLen);
  const maxBlockEncLen = encodedBlocks[0].length;
  let offset = 0;
  for (let i = 0; i < maxBlockEncLen; i++) {
    for (let b = 0; b < numBlocks; b++) {
      if (i < encodedBlocks[b].length) {
        interleaved[offset++] = encodedBlocks[b][i];
      }
    }
  }
  return interleaved;
}

function decodeBodyBlocks(bodyEncoded: Uint8Array, rawLength: number): Uint8Array | null {
  const numBlocks = Math.max(1, Math.ceil(rawLength / SINGLE_BLOCK_MAX_RAW));
  if (numBlocks === 1) {
    return rsDecode(bodyEncoded, BODY_NSYM);
  }
  const blocks: Uint8Array[] = [];
  const maxBlockEncLen = Math.ceil(rawLength / numBlocks) + BODY_NSYM;
  for (let b = 0; b < numBlocks; b++) {
    const blockRawLen = Math.floor(rawLength / numBlocks) + (b < rawLength % numBlocks ? 1 : 0);
    blocks.push(new Uint8Array(blockRawLen + BODY_NSYM));
  }
  let offset = 0;
  for (let i = 0; i < maxBlockEncLen; i++) {
    for (let b = 0; b < numBlocks; b++) {
      if (i < blocks[b].length) {
        blocks[b][i] = bodyEncoded[offset++];
      }
    }
  }
  const decodedBlocks: Uint8Array[] = [];
  for (let b = 0; b < numBlocks; b++) {
    const decoded = rsDecode(blocks[b], BODY_NSYM);
    if (!decoded) {
      return null;
    }
    decodedBlocks.push(decoded);
  }
  const raw = new Uint8Array(rawLength);
  for (let b = 0; b < numBlocks; b++) {
    const block = decodedBlocks[b];
    for (let i = 0; i < block.length; i++) {
      raw[i * numBlocks + b] = block[i];
    }
  }
  return raw;
}

function encodedBodyLength(rawLength: number): number {
  const numBlocks = Math.max(1, Math.ceil(rawLength / SINGLE_BLOCK_MAX_RAW));
  return rawLength + numBlocks * BODY_NSYM;
}

function grayscaleImage(image: OpticalPixelImage, target?: Uint8Array): Uint8Array {
  const grayscale = target ?? new Uint8Array(image.width * image.height);
  const data = image.data;
  for (let pixel = 0, offset = 0; pixel < grayscale.length; pixel++, offset += 4) {
    grayscale[pixel] = (data[offset] * 77 + data[offset + 1] * 150 + data[offset + 2] * 29) >> 8;
  }
  return grayscale;
}

function downsampleGray2x(
  grayscale: Uint8Array,
  width: number,
  height: number,
): { gray: Uint8Array; width: number; height: number } {
  const dsWidth = width >> 1;
  const dsHeight = height >> 1;
  const ds = new Uint8Array(dsWidth * dsHeight);
  for (let y = 0; y < dsHeight; y++) {
    const row0 = (y * 2) * width;
    const row1 = row0 + width;
    const dstRow = y * dsWidth;
    for (let x = 0; x < dsWidth; x++) {
      const sx = x * 2;
      ds[dstRow + x] = (
        grayscale[row0 + sx] + grayscale[row0 + sx + 1] +
        grayscale[row1 + sx] + grayscale[row1 + sx + 1]
      ) >> 2;
    }
  }
  return { gray: ds, width: dsWidth, height: dsHeight };
}

function computeBlockThresholds(
  grayscale: Uint8Array,
  width: number,
  height: number,
): { thresholds: Uint8Array; blocksX: number } {
  const blockSize = 8;
  const blocksX = Math.ceil(width / blockSize);
  const blocksY = Math.ceil(height / blockSize);
  const blockMid = new Int32Array(blocksX * blocksY);
  const blockValid = new Uint8Array(blocksX * blocksY);

  for (let by = 0; by < blocksY; by++) {
    const yStart = by * blockSize;
    const yEnd = Math.min(height, yStart + blockSize);
    for (let bx = 0; bx < blocksX; bx++) {
      const xStart = bx * blockSize;
      const xEnd = Math.min(width, xStart + blockSize);
      let min = 255;
      let max = 0;
      for (let y = yStart; y < yEnd; y++) {
        const rowOffset = y * width;
        for (let x = xStart; x < xEnd; x++) {
          const v = grayscale[rowOffset + x];
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }
      const idx = by * blocksX + bx;
      blockMid[idx] = (min + max) >> 1;
      if (max - min >= 20) {
        blockValid[idx] = 1;
      }
    }
  }

  const intWidth = blocksX + 1;
  const intSum = new Int32Array(intWidth * (blocksY + 1));
  const intCount = new Int32Array(intWidth * (blocksY + 1));
  for (let by = 0; by < blocksY; by++) {
    let rowSum = 0;
    let rowCount = 0;
    const dstRow = (by + 1) * intWidth;
    const prevRow = by * intWidth;
    for (let bx = 0; bx < blocksX; bx++) {
      const idx = by * blocksX + bx;
      if (blockValid[idx]) {
        rowSum += blockMid[idx];
        rowCount++;
      }
      intSum[dstRow + bx + 1] = intSum[prevRow + bx + 1] + rowSum;
      intCount[dstRow + bx + 1] = intCount[prevRow + bx + 1] + rowCount;
    }
  }

  const thresholds = new Uint8Array(blocksX * blocksY);
  const radius = 3;
  for (let by = 0; by < blocksY; by++) {
    const y0 = Math.max(0, by - radius);
    const y1 = Math.min(blocksY, by + radius + 1);
    for (let bx = 0; bx < blocksX; bx++) {
      const x0 = Math.max(0, bx - radius);
      const x1 = Math.min(blocksX, bx + radius + 1);
      const count = intCount[y1 * intWidth + x1] - intCount[y0 * intWidth + x1] -
        intCount[y1 * intWidth + x0] + intCount[y0 * intWidth + x0];
      const idx = by * blocksX + bx;
      if (count > 0) {
        const sum = intSum[y1 * intWidth + x1] - intSum[y0 * intWidth + x1] -
          intSum[y1 * intWidth + x0] + intSum[y0 * intWidth + x0];
        thresholds[idx] = Math.round(sum / count);
      } else {
        thresholds[idx] = blockMid[idx];
      }
    }
  }

  return { thresholds, blocksX };
}

function findFinderCandidates(
  grayscale: Uint8Array,
  width: number,
  height: number,
): FinderCandidate[] {
  const useDownsample = Math.max(width, height) > 1300;
  const scanSource = useDownsample ? downsampleGray2x(grayscale, width, height) : { gray: grayscale, width, height };
  const scanGray = scanSource.gray;
  const scanW = scanSource.width;
  const scanH = scanSource.height;
  const { thresholds, blocksX } = computeBlockThresholds(scanGray, scanW, scanH);
  const candidates: FinderCandidate[] = [];
  const rowStep = scanH >= 240 ? 2 : 1;
  const counts = [0, 0, 0, 0, 0];

  for (let y = 2; y < scanH - 2; y += rowStep) {
    counts[0] = 0;
    counts[1] = 0;
    counts[2] = 0;
    counts[3] = 0;
    counts[4] = 0;
    let state = 0;
    const rowOffset = y * scanW;
    const blockRowOffset = (y >> 3) * blocksX;

    for (let x = 0; x < scanW; x++) {
      const threshold = thresholds[blockRowOffset + (x >> 3)];
      const isBlack = scanGray[rowOffset + x] < threshold;
      if (isBlack) {
        if ((state & 1) === 1) {
          state++;
        }
        counts[state]++;
      } else if ((state & 1) === 1) {
        counts[state]++;
      } else if (state === 4) {
        if (foundRatio(counts)) {
          handlePossibleCenter(scanGray, thresholds, blocksX, scanW, scanH, counts, x, y, candidates);
        }
        counts[0] = counts[2];
        counts[1] = counts[3];
        counts[2] = counts[4];
        counts[3] = 1;
        counts[4] = 0;
        state = 3;
      } else if (state === 0 && counts[0] === 0) {
        // Wait for the first black run.
      } else {
        state++;
        counts[state] = 1;
      }
    }
    if (state === 4 && foundRatio(counts)) {
      handlePossibleCenter(scanGray, thresholds, blocksX, scanW, scanH, counts, scanW, y, candidates);
    }
  }

  if (useDownsample) {
    for (const candidate of candidates) {
      candidate.x *= 2;
      candidate.y *= 2;
      candidate.moduleH *= 2;
      candidate.moduleV *= 2;
    }
  }
  return candidates;
}

function foundRatio(counts: number[], toleranceScale = 0.72): boolean {
  const total = counts[0] + counts[1] + counts[2] + counts[3] + counts[4];
  if (total < 7) {
    return false;
  }
  const moduleSize = total / 7;
  const maxVariance = Math.max(1.15, moduleSize * toleranceScale);
  return (
    Math.abs(moduleSize - counts[0]) < maxVariance &&
    Math.abs(moduleSize - counts[1]) < maxVariance &&
    Math.abs(3 * moduleSize - counts[2]) < 3 * maxVariance &&
    Math.abs(moduleSize - counts[3]) < maxVariance &&
    Math.abs(moduleSize - counts[4]) < maxVariance
  );
}

function handlePossibleCenter(
  grayscale: Uint8Array,
  thresholds: Uint8Array,
  blocksX: number,
  width: number,
  height: number,
  counts: number[],
  endX: number,
  y: number,
  candidates: FinderCandidate[],
): void {
  const totalH = counts[0] + counts[1] + counts[2] + counts[3] + counts[4];
  const mh = totalH / 7;
  const initialCenterX = endX - counts[4] - counts[3] - counts[2] / 2;
  const cxInt = Math.round(initialCenterX);
  if (cxInt < 0 || cxInt >= width) {
    return;
  }

  const vertical = crossCheckDirection(grayscale, thresholds, blocksX, width, height, cxInt, y, 0, 1, counts[2]);
  if (!vertical) {
    return;
  }
  const mv = vertical.moduleSize;
  if (mv < mh * 0.45 || mv > mh * 2.2) {
    return;
  }

  const cyInt = Math.round(vertical.center);
  if (cyInt < 0 || cyInt >= height) {
    return;
  }
  const horizontal = crossCheckDirection(grayscale, thresholds, blocksX, width, height, cxInt, cyInt, 1, 0, counts[2]);
  if (!horizontal) {
    return;
  }
  const mhRefined = horizontal.moduleSize;
  const cxRefined = horizontal.center;

  const diag1 = crossCheckDirection(
    grayscale, thresholds, blocksX, width, height,
    Math.round(cxRefined), cyInt, 1, 1, counts[2], 0.72,
  );
  const diag2 = crossCheckDirection(
    grayscale, thresholds, blocksX, width, height,
    Math.round(cxRefined), cyInt, 1, -1, counts[2], 0.72,
  );
  if (!diag1 && !diag2) {
    return;
  }

  const contrast = measureMarkerContrast(grayscale, width, height, cxRefined, vertical.center, mhRefined, mv);
  if (contrast < 22) {
    return;
  }

  const mergeDist = Math.max(mhRefined, mv) * 1.6;
  for (const existing of candidates) {
    if (Math.hypot(existing.x - cxRefined, existing.y - vertical.center) < mergeDist &&
        Math.abs(existing.moduleH - mhRefined) < Math.max(2, mhRefined * 0.6)) {
      const nextCount = existing.count + 1;
      existing.x = (existing.x * existing.count + cxRefined) / nextCount;
      existing.y = (existing.y * existing.count + vertical.center) / nextCount;
      existing.moduleH = (existing.moduleH * existing.count + mhRefined) / nextCount;
      existing.moduleV = (existing.moduleV * existing.count + mv) / nextCount;
      existing.contrast = (existing.contrast * existing.count + contrast) / nextCount;
      existing.count = nextCount;
      return;
    }
  }

  candidates.push({
    x: cxRefined,
    y: vertical.center,
    moduleH: mhRefined,
    moduleV: mv,
    contrast,
    count: 1,
  });
}

function crossCheckDirection(
  grayscale: Uint8Array,
  thresholds: Uint8Array,
  blocksX: number,
  width: number,
  height: number,
  startX: number,
  startY: number,
  dx: number,
  dy: number,
  centerCountHint: number,
  toleranceScale = 0.72,
): { center: number; moduleSize: number } | null {
  const maxRun = Math.max(4, Math.ceil(centerCountHint * 2.5));
  const c = [0, 0, 0, 0, 0];

  const isBlackAt = (px: number, py: number): boolean =>
    grayscale[py * width + px] < thresholds[(py >> 3) * blocksX + (px >> 3)];

  if (!isBlackAt(startX, startY)) {
    return null;
  }

  let step = 0;
  while (true) {
    const px = startX - step * dx;
    const py = startY - step * dy;
    if (px < 0 || py < 0 || px >= width || py >= height || !isBlackAt(px, py)) break;
    c[2]++;
    step++;
    if (c[2] > maxRun) return null;
  }
  let negEnd = step;
  while (true) {
    const px = startX - negEnd * dx;
    const py = startY - negEnd * dy;
    if (px < 0 || py < 0 || px >= width || py >= height || isBlackAt(px, py)) break;
    c[1]++;
    negEnd++;
    if (c[1] > maxRun) return null;
  }
  while (true) {
    const px = startX - negEnd * dx;
    const py = startY - negEnd * dy;
    if (px < 0 || py < 0 || px >= width || py >= height || !isBlackAt(px, py)) break;
    c[0]++;
    negEnd++;
    if (c[0] > maxRun) return null;
  }
  if (c[0] === 0 || c[1] === 0) return null;

  let posStep = 1;
  while (true) {
    const px = startX + posStep * dx;
    const py = startY + posStep * dy;
    if (px < 0 || py < 0 || px >= width || py >= height || !isBlackAt(px, py)) break;
    c[2]++;
    posStep++;
    if (c[2] > maxRun) return null;
  }
  while (true) {
    const px = startX + posStep * dx;
    const py = startY + posStep * dy;
    if (px < 0 || py < 0 || px >= width || py >= height || isBlackAt(px, py)) break;
    c[3]++;
    posStep++;
    if (c[3] > maxRun) return null;
  }
  while (true) {
    const px = startX + posStep * dx;
    const py = startY + posStep * dy;
    if (px < 0 || py < 0 || px >= width || py >= height || !isBlackAt(px, py)) break;
    c[4]++;
    posStep++;
    if (c[4] > maxRun) return null;
  }
  if (c[3] === 0 || c[4] === 0) return null;

  if (!foundRatio(c, toleranceScale)) {
    return null;
  }
  const total = c[0] + c[1] + c[2] + c[3] + c[4];
  const endCoord = (dx !== 0 ? startX : startY) + posStep * (dx !== 0 ? dx : dy);
  const dir = dx !== 0 ? dx : dy;
  const center = endCoord - dir * (c[4] + c[3] + c[2] / 2);
  return { center, moduleSize: total / 7 };
}

function measureMarkerContrast(
  grayscale: Uint8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  mh: number,
  mv: number,
): number {
  const centerLum = sampleGray(grayscale, width, height, cx, cy);
  const ringSamples = [
    sampleGray(grayscale, width, height, cx - 2 * mh, cy),
    sampleGray(grayscale, width, height, cx + 2 * mh, cy),
    sampleGray(grayscale, width, height, cx, cy - 2 * mv),
    sampleGray(grayscale, width, height, cx, cy + 2 * mv),
  ];
  const ringMean = (ringSamples[0] + ringSamples[1] + ringSamples[2] + ringSamples[3]) / 4;
  return ringMean - centerLum;
}

function detectAndDecode(
  grayscale: Uint8Array,
  width: number,
  height: number,
): { corners: FinderCandidate[]; frame: DecodedOpticalFrame } | null {
  const rawCandidates = findFinderCandidates(grayscale, width, height);
  if (rawCandidates.length < 4) {
    return null;
  }
  rawCandidates.sort((a, b) => (b.count * 40 + b.contrast) - (a.count * 40 + a.contrast));
  const pool = rawCandidates.slice(0, 12);

  let attempts = 0;
  const maxAttempts = 12;
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      for (let k = j + 1; k < pool.length; k++) {
        for (let l = k + 1; l < pool.length; l++) {
          const quad = [pool[i], pool[j], pool[k], pool[l]];
          const ordered = orderClockwiseQuad(quad);
          if (!ordered || !isPlausibleQuad(ordered)) {
            continue;
          }
          const oriented = orientAndRefineQuad(grayscale, width, height, ordered);
          if (!oriented) {
            continue;
          }
          attempts++;
          const frame = decodeWithTransform(grayscale, width, height, oriented.transform);
          if (frame) {
            return { corners: oriented.corners, frame };
          }
          if (attempts >= maxAttempts) {
            return null;
          }
        }
      }
    }
  }
  return null;
}

function tryTrackedCorners(
  grayscale: Uint8Array,
  width: number,
  height: number,
  previous: FinderCandidate[],
): { corners: FinderCandidate[]; frame: DecodedOpticalFrame } | null {
  const cloned = previous.map(c => ({ ...c }));
  const initialTransform = solveHomography(cloned);
  if (!initialTransform) {
    return null;
  }
  const direct = decodeWithTransform(grayscale, width, height, initialTransform);
  if (direct) {
    return { corners: cloned, frame: direct };
  }
  const refined = refineQuadCorners(grayscale, width, height, cloned);
  const refinedTransform = solveHomography(refined);
  if (!refinedTransform) {
    return null;
  }
  const frame = decodeWithTransform(grayscale, width, height, refinedTransform);
  return frame ? { corners: refined, frame } : null;
}

function orderClockwiseQuad(points: FinderCandidate[]): FinderCandidate[] | null {
  const cx = (points[0].x + points[1].x + points[2].x + points[3].x) / 4;
  const cy = (points[0].y + points[1].y + points[2].y + points[3].y) / 4;
  const sorted = [...points].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  for (let index = 0; index < 4; index++) {
    const a = sorted[index];
    const b = sorted[(index + 1) & 3];
    const c = sorted[(index + 2) & 3];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (cross <= 0) {
      return null;
    }
  }
  return sorted;
}

function isPlausibleQuad(quad: FinderCandidate[]): boolean {
  let minMod = Infinity;
  let maxMod = 0;
  for (const point of quad) {
    const m = (point.moduleH + point.moduleV) / 2;
    if (m < minMod) minMod = m;
    if (m > maxMod) maxMod = m;
  }
  if (maxMod > minMod * 2.8) {
    return false;
  }
  const minSide = Math.max(15, minMod * 30);
  for (let index = 0; index < 4; index++) {
    const next = quad[(index + 1) & 3];
    if (Math.hypot(next.x - quad[index].x, next.y - quad[index].y) < minSide) {
      return false;
    }
  }
  return true;
}

function orientAndRefineQuad(
  grayscale: Uint8Array,
  width: number,
  height: number,
  clockwise: FinderCandidate[],
): { corners: FinderCandidate[]; transform: number[] } | null {
  let bestScore = -Infinity;
  let bestRotation: FinderCandidate[] | null = null;
  let bestTransform: number[] | null = null;

  for (let shift = 0; shift < 4; shift++) {
    const rotated = [
      clockwise[shift],
      clockwise[(shift + 1) & 3],
      clockwise[(shift + 2) & 3],
      clockwise[(shift + 3) & 3],
    ];
    const transform = solveHomography(rotated);
    if (!transform) {
      continue;
    }
    const orientationScore = scoreOrientationPatches(grayscale, width, height, transform);
    if (orientationScore > bestScore) {
      bestScore = orientationScore;
      bestRotation = rotated;
      bestTransform = transform;
    }
  }

  if (!bestRotation || !bestTransform || bestScore < 32) {
    return null;
  }

  const refinedCorners = refineQuadCorners(grayscale, width, height, bestRotation);
  const refinedTransform = solveHomography(refinedCorners);
  if (!refinedTransform) {
    return null;
  }
  return { corners: refinedCorners, transform: refinedTransform };
}

function scoreOrientationPatches(
  grayscale: Uint8Array,
  width: number,
  height: number,
  transform: number[],
): number {
  let validPairs = 0;
  let totalMargin = 0;
  for (let pair = 0; pair < 4; pair++) {
    const first = CALIBRATION[pair * 2];
    const second = CALIBRATION[pair * 2 + 1];
    const lumFirst = samplePatchGray(grayscale, width, height, transform, first);
    const lumSecond = samplePatchGray(grayscale, width, height, transform, second);
    const whiteLum = first.white ? lumFirst : lumSecond;
    const blackLum = first.white ? lumSecond : lumFirst;
    const margin = whiteLum - blackLum;
    if (margin >= 8) {
      validPairs++;
    }
    totalMargin += margin;
  }
  return validPairs >= 2 ? totalMargin : -Infinity;
}

function refineQuadCorners(
  grayscale: Uint8Array,
  width: number,
  height: number,
  corners: FinderCandidate[],
): FinderCandidate[] {
  const transform = solveHomography(corners);
  if (!transform) {
    return corners;
  }
  const refined = corners.map(c => ({ ...c }));
  for (let cornerIndex = 0; cornerIndex < 4; cornerIndex++) {
    const centerGrid = MARKER_CENTERS[cornerIndex];
    const basePx = projectGridPoint(transform, centerGrid.x, centerGrid.y);
    const stepGx = projectGridPoint(transform, centerGrid.x + 1, centerGrid.y);
    const stepGy = projectGridPoint(transform, centerGrid.x, centerGrid.y + 1);
    const jxx = stepGx.x - basePx.x;
    const jxy = stepGx.y - basePx.y;
    const jyx = stepGy.x - basePx.x;
    const jyy = stepGy.y - basePx.y;

    let bestX = refined[cornerIndex].x;
    let bestY = refined[cornerIndex].y;
    let bestScore = markerContrastScore(grayscale, width, height, bestX, bestY, jxx, jxy, jyx, jyy);

    let step = Math.max(0.8, (refined[cornerIndex].moduleH + refined[cornerIndex].moduleV) * 0.25);
    for (let pass = 0; pass < 3; pass++) {
      let improved = true;
      while (improved) {
        improved = false;
        for (const [ox, oy] of [[-step, 0], [step, 0], [0, -step], [0, step]]) {
          const candX = bestX + ox;
          const candY = bestY + oy;
          if (Math.hypot(candX - corners[cornerIndex].x, candY - corners[cornerIndex].y) >
              Math.max(8, refined[cornerIndex].moduleH * 2.5)) {
            continue;
          }
          const score = markerContrastScore(grayscale, width, height, candX, candY, jxx, jxy, jyx, jyy);
          if (score > bestScore + 0.5) {
            bestScore = score;
            bestX = candX;
            bestY = candY;
            improved = true;
          }
        }
      }
      step *= 0.5;
    }

    refined[cornerIndex].x = bestX;
    refined[cornerIndex].y = bestY;
  }
  return refined;
}

function markerContrastScore(
  grayscale: Uint8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  jxx: number,
  jxy: number,
  jyx: number,
  jyy: number,
): number {
  let blackSum = 0;
  let blackCount = 0;
  let whiteSum = 0;
  let whiteCount = 0;
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      const px = cx + jxx * dx + jyx * dy;
      const py = cy + jxy * dx + jyy * dy;
      if (px < 0 || py < 0 || px >= width - 1 || py >= height - 1) {
        return -Infinity;
      }
      const lum = sampleGray(grayscale, width, height, px, py);
      if (dist === 2) {
        whiteSum += lum;
        whiteCount++;
      } else {
        blackSum += lum;
        blackCount++;
      }
    }
  }
  return whiteSum / whiteCount - blackSum / blackCount;
}

function decodeWithTransform(
  grayscale: Uint8Array,
  width: number,
  height: number,
  transform: number[],
): DecodedOpticalFrame | null {
  const anchors = collectThresholdAnchors(grayscale, width, height, transform);
  if (!anchors) {
    return null;
  }

  const headerEncoded = new Uint8Array(FRAME_HEADER_ENCODED_SIZE);
  readSlotBytes(grayscale, width, height, transform, anchors, 0, FRAME_HEADER_ENCODED_SIZE, headerEncoded);
  applyWhiteningBytes(headerEncoded, 0);

  const headerRaw = rsDecode(headerEncoded, FRAME_HEADER_NSYM);
  if (!headerRaw || headerRaw[0] !== FRAME_MAGIC[0] || headerRaw[1] !== FRAME_MAGIC[1]) {
    return null;
  }
  const headerView = new DataView(headerRaw.buffer);
  const frameId = headerView.getUint32(2);
  const payloadLength = headerView.getUint16(6);
  if (payloadLength > OPTICAL_MAX_PACKET_SIZE) {
    return null;
  }

  const rawBodyLen = payloadLength + FRAME_TRAILER_SIZE;
  const encBodyLen = encodedBodyLength(rawBodyLen);
  if ((FRAME_HEADER_ENCODED_SIZE + encBodyLen) * 8 > DATA_SLOTS.length) {
    return null;
  }

  const bodyEncoded = new Uint8Array(encBodyLen);
  readSlotBytes(
    grayscale, width, height, transform, anchors,
    FRAME_HEADER_ENCODED_SIZE, encBodyLen, bodyEncoded,
  );
  applyWhiteningBytes(bodyEncoded, FRAME_HEADER_ENCODED_SIZE);

  const bodyRaw = decodeBodyBlocks(bodyEncoded, rawBodyLen);
  if (!bodyRaw) {
    return null;
  }

  const payload = bodyRaw.subarray(0, payloadLength);
  const storedCrc = new DataView(bodyRaw.buffer, bodyRaw.byteOffset, bodyRaw.byteLength).getUint32(payloadLength);
  const crcInput = new Uint8Array(FRAME_HEADER_RAW_SIZE + payloadLength);
  crcInput.set(headerRaw, 0);
  crcInput.set(payload, FRAME_HEADER_RAW_SIZE);
  if (storedCrc !== crc32(crcInput)) {
    return null;
  }

  return { frameId, payload: payload.slice() };
}

function collectThresholdAnchors(
  grayscale: Uint8Array,
  width: number,
  height: number,
  transform: number[],
): AnchorSample[] | null {
  const anchors: AnchorSample[] = [];

  for (let pair = 0; pair < 5; pair++) {
    const first = CALIBRATION[pair * 2];
    const second = CALIBRATION[pair * 2 + 1];
    const lumFirst = samplePatchGray(grayscale, width, height, transform, first);
    const lumSecond = samplePatchGray(grayscale, width, height, transform, second);
    const whiteLum = first.white ? lumFirst : lumSecond;
    const blackLum = first.white ? lumSecond : lumFirst;
    if (whiteLum - blackLum < (pair < 4 ? 14 : 12)) {
      if (pair < 4) {
        return null;
      }
      continue;
    }
    const halfPatch = first.size * 0.5;
    anchors.push({
      gx: (first.x + second.x) * 0.5 + halfPatch,
      gy: (first.y + second.y) * 0.5 + halfPatch,
      threshold: (whiteLum + blackLum) * 0.5,
    });
  }

  for (let corner = 0; corner < 4; corner++) {
    const origin = markerOrigin(corner);
    const center = MARKER_CENTERS[corner];
    let blackSum = 0;
    let blackCount = 0;
    let whiteSum = 0;
    let whiteCount = 0;
    for (let dy = 1; dy <= 7; dy++) {
      for (let dx = 1; dx <= 7; dx++) {
        const dist = Math.max(Math.abs(dx - 4), Math.abs(dy - 4));
        if (dist !== 2 && dist !== 3) {
          continue;
        }
        const lum = sampleSlotGray(grayscale, width, height, transform, origin.x + dx, origin.y + dy);
        if (dist === 2) {
          whiteSum += lum;
          whiteCount++;
        } else {
          blackSum += lum;
          blackCount++;
        }
      }
    }
    const whiteMean = whiteSum / whiteCount;
    const blackMean = blackSum / blackCount;
    if (whiteMean - blackMean >= 16) {
      anchors.push({
        gx: center.x,
        gy: center.y,
        threshold: (whiteMean + blackMean) * 0.5,
      });
    }
  }

  return anchors.length >= 4 ? anchors : null;
}

function localThresholdAt(anchors: AnchorSample[], gx: number, gy: number): number {
  let weightedSum = 0;
  let weightTotal = 0;
  for (let index = 0; index < anchors.length; index++) {
    const anchor = anchors[index];
    const dx = gx - anchor.gx;
    const dy = gy - anchor.gy;
    const weight = 1 / (dx * dx + dy * dy + 64);
    weightedSum += anchor.threshold * weight;
    weightTotal += weight;
  }
  return weightedSum / weightTotal;
}

function readSlotBytes(
  grayscale: Uint8Array,
  width: number,
  height: number,
  transform: number[],
  anchors: AnchorSample[],
  byteOffset: number,
  byteLength: number,
  target: Uint8Array,
): void {
  const startBit = byteOffset * 8;
  const endBit = startBit + byteLength * 8;
  for (let bit = startBit; bit < endBit; bit++) {
    const slot = DATA_SLOTS[bit];
    const lum = sampleSlotGray(grayscale, width, height, transform, slot.x, slot.y);
    const threshold = localThresholdAt(anchors, slot.x + 0.5, slot.y + 0.5);
    if (lum > threshold) {
      const localBit = bit - startBit;
      target[localBit >>> 3] |= 1 << (7 - (localBit & 7));
    }
  }
}

function createWhiteningMask(length: number): Uint8Array {
  const mask = new Uint8Array(length);
  let state = 0x9e3779b9;
  for (let index = 0; index < length; index++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    mask[index] = (state >>> 24) & 0xff;
  }
  return mask;
}

function applyWhiteningBytes(bytes: Uint8Array, byteOffset: number): void {
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] ^= WHITENING_MASK[byteOffset + index];
  }
}

function solveHomography(points: ReadonlyArray<{ x: number; y: number }>): number[] | null {
  const matrix: number[][] = [];
  for (let index = 0; index < 4; index++) {
    const { x, y } = MARKER_CENTERS[index];
    const { x: u, y: v } = points[index];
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
    if (Math.abs(matrix[best][pivot]) < 1e-8) {
      return null;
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

function projectGridPoint(transform: number[], gx: number, gy: number): { x: number; y: number } {
  const denominator = transform[6] * gx + transform[7] * gy + 1;
  return {
    x: (transform[0] * gx + transform[1] * gy + transform[2]) / denominator,
    y: (transform[3] * gx + transform[4] * gy + transform[5]) / denominator,
  };
}

function samplePatchGray(
  grayscale: Uint8Array,
  width: number,
  height: number,
  transform: number[],
  patch: { x: number; y: number; size: number },
): number {
  let total = 0;
  let count = 0;
  for (let y = 0; y < patch.size; y++) {
    for (let x = 0; x < patch.size; x++) {
      total += sampleSlotGray(grayscale, width, height, transform, patch.x + x, patch.y + y);
      count++;
    }
  }
  return total / count;
}

function sampleSlotGray(
  grayscale: Uint8Array,
  width: number,
  height: number,
  transform: number[],
  cellX: number,
  cellY: number,
): number {
  const cx = cellX + 0.5;
  const cy = cellY + 0.5;
  const invD = 1 / (transform[6] * cx + transform[7] * cy + 1);
  const px = (transform[0] * cx + transform[1] * cy + transform[2]) * invD;
  const py = (transform[3] * cx + transform[4] * cy + transform[5]) * invD;
  const dxStep = ((transform[0] - transform[6] * px) * invD) * 0.1;
  const dyStepX = ((transform[3] - transform[6] * py) * invD) * 0.1;
  const dxStepY = ((transform[1] - transform[7] * px) * invD) * 0.1;
  const dyStep = ((transform[4] - transform[7] * py) * invD) * 0.1;
  return (
    sampleGray(grayscale, width, height, px, py) * 2 +
    sampleGray(grayscale, width, height, px - dxStep, py - dyStepX) +
    sampleGray(grayscale, width, height, px + dxStep, py + dyStepX) +
    sampleGray(grayscale, width, height, px - dxStepY, py - dyStep) +
    sampleGray(grayscale, width, height, px + dxStepY, py + dyStep)
  ) / 6;
}

function sampleGray(
  grayscale: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
): number {
  const clampedX = Math.max(0, Math.min(width - 1.001, x));
  const clampedY = Math.max(0, Math.min(height - 1.001, y));
  const x0 = Math.floor(clampedX);
  const y0 = Math.floor(clampedY);
  const fx = clampedX - x0;
  const fy = clampedY - y0;
  const row0 = y0 * width + x0;
  const row1 = row0 + width;
  const v00 = grayscale[row0];
  const v10 = grayscale[row0 + 1];
  const v01 = grayscale[row1];
  const v11 = grayscale[row1 + 1];
  const top = v00 + (v10 - v00) * fx;
  const bottom = v01 + (v11 - v01) * fx;
  return top + (bottom - top) * fy;
}
