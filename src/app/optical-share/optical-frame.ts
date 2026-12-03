import { crc32 } from './optical-protocol';

export const OPTICAL_COLUMNS = 80;
export const OPTICAL_ROWS = 60;
export const OPTICAL_WIDTH = 800;
export const OPTICAL_HEIGHT = 600;

const MARKER_SIZE = 9;
const MARKER_CODES = [
  new Array<number>(25).fill(0),
  new Array<number>(25).fill(1),
  Array.from({ length: 25 }, (_, index) =>
    Math.floor(index / 5) === 0 || index % 5 === 2 ? 1 : 0),
  Array.from({ length: 25 }, (_, index) =>
    Math.floor(index / 5) === 2 || index % 5 === 2 ? 1 : 0),
];
const MARKERS = [
  markerPattern(MARKER_CODES[0]),
  markerPattern(MARKER_CODES[1]),
  markerPattern(MARKER_CODES[2]),
  markerPattern(MARKER_CODES[3]),
];
const MARKER_QUICK_CELLS: ReadonlyArray<readonly [number, number]> = [
  [0, 0], [4, 0], [8, 0], [0, 4], [8, 4], [0, 8], [4, 8], [8, 8],
  ...Array.from({ length: 25 }, (_, index): [number, number] =>
    [index % 5 + 2, Math.floor(index / 5) + 2]),
];
const MARKER_SAMPLE_CELLS: ReadonlyArray<readonly [number, number]> =
  Array.from({ length: MARKER_SIZE * MARKER_SIZE }, (_, index): [number, number] =>
    [index % MARKER_SIZE, Math.floor(index / MARKER_SIZE)]);
const MARKER_QUICK_PATTERNS = MARKERS.map(pattern =>
  MARKER_QUICK_CELLS.map(([x, y]) => pattern[y * MARKER_SIZE + x]));
const MARKER_SAMPLE_PATTERNS = MARKERS;
const CALIBRATION = [
  { x: 45, y: 1, size: 3, white: false },
  { x: 51, y: 1, size: 3, white: true },
];
const DATA_SLOTS = createDataSlots();
const FRAME_MAGIC = [0x4f, 0x46];
const FRAME_HEADER_SIZE = 8;
const FRAME_TRAILER_SIZE = 4;
export const OPTICAL_MAX_PACKET_SIZE =
  Math.floor(DATA_SLOTS.length / 8) - FRAME_HEADER_SIZE - FRAME_TRAILER_SIZE;

export interface DecodedOpticalFrame {
  readonly frameId: number;
  readonly payload: Uint8Array;
}

export interface OpticalPixelImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

export class OpticalFrameDecoder {
  private transform: number[] | null = null;
  private failedFrames = 0;

  decode(image: OpticalPixelImage): DecodedOpticalFrame | null {
    if (this.transform) {
      const frame = decodeWithTransform(image, this.transform);
      if (frame) {
        this.failedFrames = 0;
        return frame;
      }
      this.failedFrames++;
      if (this.failedFrames < 3) {
        return null;
      }
      this.transform = null;
    }

    const markers = findMarkers(image);
    if (markers.some(marker => marker === null)) {
      return null;
    }
    const transform = solveHomography(markers as Point[]);
    if (!transform) {
      return null;
    }
    const frame = decodeWithTransform(image, transform);
    if (frame) {
      this.transform = transform;
      this.failedFrames = 0;
    }
    return frame;
  }

  reset(): void {
    this.transform = null;
    this.failedFrames = 0;
  }
}

export function encodeOpticalGrid(payload: Uint8Array, frameId: number): Uint8Array {
  if (payload.length > OPTICAL_MAX_PACKET_SIZE || !Number.isInteger(frameId) || frameId < 0 || frameId > 0xffffffff) {
    throw new RangeError('Optical frame payload or frame ID is out of range.');
  }
  const grid = new Uint8Array(OPTICAL_COLUMNS * OPTICAL_ROWS);
  for (const patch of CALIBRATION) {
    setGridPatch(grid, patch.x, patch.y, patch.size, patch.white);
  }
  MARKERS.forEach((pattern, index) => {
    const origin = markerOrigin(index);
    for (let y = 0; y < MARKER_SIZE; y++) {
      for (let x = 0; x < MARKER_SIZE; x++) {
        if (pattern[y * MARKER_SIZE + x]) {
          setGridCell(grid, origin.x + x, origin.y + y, true);
        }
      }
    }
  });

  const frameData = new Uint8Array(FRAME_HEADER_SIZE + payload.length + FRAME_TRAILER_SIZE);
  const view = new DataView(frameData.buffer);
  frameData.set(FRAME_MAGIC, 0);
  view.setUint32(2, frameId);
  view.setUint16(6, payload.length);
  frameData.set(payload, FRAME_HEADER_SIZE);
  view.setUint32(frameData.length - FRAME_TRAILER_SIZE, crc32(frameData.subarray(0, frameData.length - FRAME_TRAILER_SIZE)));

  let paddingState = (frameId ^ 0xa341316c) >>> 0;
  for (let bit = 0; bit < DATA_SLOTS.length; bit++) {
    const slot = DATA_SLOTS[bit];
    const byteIndex = bit >>> 3;
    let value: number;
    if (byteIndex < frameData.length) {
      value = (frameData[byteIndex] >>> (7 - (bit & 7))) & 1;
    } else {
      paddingState ^= paddingState << 13;
      paddingState ^= paddingState >>> 17;
      paddingState ^= paddingState << 5;
      value = paddingState >>> 31;
    }
    if (value) {
      setGridCell(grid, slot.x, slot.y, true);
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
    for (let x = 0; x < OPTICAL_COLUMNS; x++) {
      if (grid[y * OPTICAL_COLUMNS + x]) {
        context.fillRect(x * cellWidth, y * cellHeight, cellWidth, cellHeight);
      }
    }
  }
}

export function decodeOpticalFrame(image: OpticalPixelImage): DecodedOpticalFrame | null {
  const markers = findMarkers(image);
  if (markers.some(marker => marker === null)) {
    return null;
  }
  const transform = solveHomography(markers as Point[]);
  if (!transform) {
    return null;
  }
  return decodeWithTransform(image, transform);
}

function decodeWithTransform(image: OpticalPixelImage, transform: number[]): DecodedOpticalFrame | null {
  const black = samplePatch(image, transform, CALIBRATION[0]);
  const white = samplePatch(image, transform, CALIBRATION[1]);
  if (white - black < 35) {
    return null;
  }
  const threshold = (black + white) / 2;
  const frameData = new Uint8Array(FRAME_HEADER_SIZE);
  for (let bit = 0; bit < FRAME_HEADER_SIZE * 8; bit++) {
    if (sampleSlot(image, transform, DATA_SLOTS[bit]) > threshold) {
      frameData[bit >>> 3] |= 1 << (7 - (bit & 7));
    }
  }
  if (frameData[0] !== FRAME_MAGIC[0] || frameData[1] !== FRAME_MAGIC[1]) {
    return null;
  }
  const header = new DataView(frameData.buffer);
  const payloadLength = header.getUint16(6);
  const totalLength = FRAME_HEADER_SIZE + payloadLength + FRAME_TRAILER_SIZE;
  if (payloadLength > OPTICAL_MAX_PACKET_SIZE || totalLength * 8 > DATA_SLOTS.length) {
    return null;
  }
  const data = new Uint8Array(totalLength);
  data.set(frameData);
  for (let bit = FRAME_HEADER_SIZE * 8; bit < totalLength * 8; bit++) {
    if (sampleSlot(image, transform, DATA_SLOTS[bit]) > threshold) {
      data[bit >>> 3] |= 1 << (7 - (bit & 7));
    }
  }
  const dataView = new DataView(data.buffer);
  const frameCrc = dataView.getUint32(data.length - FRAME_TRAILER_SIZE);
  if (frameCrc !== crc32(data.subarray(0, data.length - FRAME_TRAILER_SIZE))) {
    return null;
  }
  return {
    frameId: dataView.getUint32(2),
    payload: data.slice(FRAME_HEADER_SIZE, FRAME_HEADER_SIZE + payloadLength),
  };
}

interface Point {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly angle: number;
}

function markerPattern(code: number[]): boolean[] {
  const pattern = Array.from({ length: MARKER_SIZE * MARKER_SIZE }, (_, index) => {
    const x = index % MARKER_SIZE;
    const y = Math.floor(index / MARKER_SIZE);
    if (x === 0 || y === 0 || x === MARKER_SIZE - 1 || y === MARKER_SIZE - 1) {
      return (x + y) % 2 === 0;
    }
    return false;
  });
  let index = 0;
  for (let y = 2; y <= MARKER_SIZE - 3; y++) {
    for (let x = 2; x <= MARKER_SIZE - 3; x++) {
      pattern[y * MARKER_SIZE + x] = code[index++] === 1;
    }
  }
  return pattern;
}

function markerOrigin(index: number): { x: number; y: number } {
  return {
    x: index === 1 || index === 2 ? OPTICAL_COLUMNS - MARKER_SIZE : 0,
    y: index >= 2 ? OPTICAL_ROWS - MARKER_SIZE : 0,
  };
}

function setGridPatch(grid: Uint8Array, x: number, y: number, size: number, white: boolean): void {
  if (!white) {
    return;
  }
  for (let patchY = 0; patchY < size; patchY++) {
    for (let patchX = 0; patchX < size; patchX++) {
      setGridCell(grid, x + patchX, y + patchY, true);
    }
  }
}

function setGridCell(grid: Uint8Array, x: number, y: number, white: boolean): void {
  grid[y * OPTICAL_COLUMNS + x] = white ? 1 : 0;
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

function findMarkers(image: OpticalPixelImage): Array<Point | null> {
  const candidates: Array<Array<{ point: Point; score: number }>> = [[], [], [], []];
  const grayscale = grayscaleImage(image);
  const quickSamples = new Uint8Array(MARKER_QUICK_CELLS.length);
  const fullSamples = new Uint8Array(MARKER_SAMPLE_CELLS.length);
  const maxScale = Math.min(6, Math.floor(Math.min(image.width, image.height) / MARKER_SIZE));
  for (let scale = 2; scale <= maxScale; scale++) {
    const markerPixels = scale * MARKER_SIZE;
    const step = scale <= 3 ? 2 : Math.floor(scale * 0.75);
    for (let rotation = 0; rotation < 4; rotation++) {
      const angle = rotation * Math.PI / 2;
      const extent = Math.ceil(markerPixels * (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle))));
      for (let top = 0; top + extent < image.height; top += step) {
        for (let left = 0; left + extent < image.width; left += step) {
          const centerX = left + extent / 2;
          const centerY = top + extent / 2;
          if (!isCornerRegion(centerX, centerY, image.width, image.height)) {
            continue;
          }
          if (!sampleMarker(
            image,
            grayscale,
            centerX,
            centerY,
            scale,
            angle,
            MARKER_QUICK_CELLS,
            quickSamples,
          )) {
            continue;
          }
          let min = 255;
          let max = 0;
          for (const value of quickSamples) {
            min = Math.min(min, value);
            max = Math.max(max, value);
          }
          if (max - min < 45) {
            continue;
          }
          const threshold = (min + max) / 2;
          let markerIndex = -1;
          let quickMismatches = Infinity;
          for (let patternIndex = 0; patternIndex < MARKER_QUICK_PATTERNS.length; patternIndex++) {
            let mismatches = 0;
            const expected = MARKER_QUICK_PATTERNS[patternIndex];
            for (let index = 0; index < quickSamples.length; index++) {
              if ((quickSamples[index] > threshold) !== expected[index]) {
                mismatches++;
              }
            }
            if (mismatches < quickMismatches) {
              markerIndex = patternIndex;
              quickMismatches = mismatches;
            }
          }
          if (quickMismatches > 12) {
            continue;
          }
          if (!sampleMarker(
            image,
            grayscale,
            centerX,
            centerY,
            scale,
            angle,
            MARKER_SAMPLE_CELLS,
            fullSamples,
          )) {
            continue;
          }
          const fullMin = Math.min(...fullSamples);
          const fullMax = Math.max(...fullSamples);
          if (fullMax - fullMin < 45) {
            continue;
          }
          const fullThreshold = (fullMin + fullMax) / 2;
          let fullMismatches = Infinity;
          for (let patternIndex = 0; patternIndex < MARKER_SAMPLE_PATTERNS.length; patternIndex++) {
            const mismatches = fullSamples.reduce((count, sample, index) =>
              count + Number((sample > fullThreshold) !== MARKER_SAMPLE_PATTERNS[patternIndex][index]), 0);
            if (mismatches < fullMismatches) {
              markerIndex = patternIndex;
              fullMismatches = mismatches;
            }
          }
          const matches = candidates[markerIndex];
          const duplicateIndex = matches.findIndex(match =>
            Math.hypot(match.point.x - centerX, match.point.y - centerY) < scale);
          if (duplicateIndex >= 0) {
            if (fullMismatches < matches[duplicateIndex].score) {
              matches[duplicateIndex] = {
                point: { x: centerX, y: centerY, scale, angle },
                score: fullMismatches,
              };
              matches.sort((first, second) => first.score - second.score);
            }
            continue;
          }
          matches.push({ point: { x: centerX, y: centerY, scale, angle }, score: fullMismatches });
          matches.sort((first, second) => first.score - second.score);
          if (matches.length > 12) {
            matches.pop();
          }
        }
      }
    }
  }
  return refineCandidates(image, grayscale, candidates);
}

function refineCandidates(
  image: OpticalPixelImage,
  grayscale: Uint8Array,
  candidates: Array<Array<{ point: Point; score: number }>>,
): Array<Point | null> {
  return candidates.map((matches, index) => {
    for (const match of matches) {
      const refined = refineMarker(image, grayscale, match.point, MARKERS[index]);
      if (refined) {
        return refined;
      }
    }
    return null;
  });
}

function isCornerRegion(x: number, y: number, width: number, height: number): boolean {
  const left = width * 0.4;
  const right = width * 0.6;
  const top = height * 0.4;
  const bottom = height * 0.6;
  return (x < left || x > right) && (y < top || y > bottom);
}

function grayscaleImage(image: OpticalPixelImage): Uint8Array {
  const grayscale = new Uint8Array(image.width * image.height);
  for (let pixel = 0, offset = 0; pixel < grayscale.length; pixel++, offset += 4) {
    grayscale[pixel] = Math.round(
      image.data[offset] * 0.299 + image.data[offset + 1] * 0.587 + image.data[offset + 2] * 0.114,
    );
  }
  return grayscale;
}

function refineMarker(
  image: OpticalPixelImage,
  grayscale: Uint8Array,
  initial: Point,
  pattern: boolean[],
): Point | null {
  const parameters = [
    initial.x,
    initial.y,
    initial.scale * Math.cos(initial.angle),
    -initial.scale * Math.sin(initial.angle),
    initial.scale * Math.sin(initial.angle),
    initial.scale * Math.cos(initial.angle),
  ];
  let score = markerFitScore(image, grayscale, parameters, pattern);
  let centerStep = initial.scale / 2;
  let basisStep = initial.scale / 8;
  for (let pass = 0; pass < 4; pass++) {
    for (let index = 0; index < parameters.length; index++) {
      const step = index < 2 ? centerStep : basisStep;
      let bestValue = parameters[index];
      let bestScore = score;
      for (const delta of [-step, step]) {
        parameters[index] += delta;
        const candidateScore = markerFitScore(image, grayscale, parameters, pattern);
        if (candidateScore < bestScore) {
          bestScore = candidateScore;
          bestValue = parameters[index];
        }
      }
      parameters[index] = bestValue;
      score = bestScore;
    }
    centerStep /= 2;
    basisStep /= 2;
  }
  return score <= 18
    ? { x: parameters[0], y: parameters[1], scale: initial.scale, angle: initial.angle }
    : null;
}

function markerFitScore(
  image: OpticalPixelImage,
  grayscale: Uint8Array,
  transform: number[],
  pattern: boolean[],
): number {
  const samples = new Uint8Array(MARKER_SAMPLE_CELLS.length);
  let min = 255;
  let max = 0;
  for (let index = 0; index < MARKER_SAMPLE_CELLS.length; index++) {
    const [x, y] = MARKER_SAMPLE_CELLS[index];
    const dx = x - (MARKER_SIZE - 1) / 2;
    const dy = y - (MARKER_SIZE - 1) / 2;
    const sampleX = Math.round(transform[0] + transform[2] * dx + transform[3] * dy);
    const sampleY = Math.round(transform[1] + transform[4] * dx + transform[5] * dy);
    if (sampleX < 0 || sampleY < 0 || sampleX >= image.width || sampleY >= image.height) {
      return MARKER_SAMPLE_CELLS.length;
    }
    const value = grayscale[sampleY * image.width + sampleX];
    samples[index] = value;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  if (max - min < 45) {
    return MARKER_SAMPLE_CELLS.length;
  }
  const threshold = (min + max) / 2;
  let mismatches = 0;
  for (let index = 0; index < samples.length; index++) {
    if ((samples[index] > threshold) !== pattern[index]) {
      mismatches++;
    }
  }
  return mismatches;
}

function sampleMarker(
  image: OpticalPixelImage,
  grayscale: Uint8Array,
  centerX: number,
  centerY: number,
  scale: number,
  angle: number,
  cells: ReadonlyArray<readonly [number, number]>,
  samples: Uint8Array,
): boolean {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let index = 0; index < cells.length; index++) {
    const [x, y] = cells[index];
    const localX = (x - (MARKER_SIZE - 1) / 2) * scale;
    const localY = (y - (MARKER_SIZE - 1) / 2) * scale;
    const px = Math.round(centerX + localX * cos - localY * sin);
    const py = Math.round(centerY + localX * sin + localY * cos);
    if (px < 0 || py < 0 || px >= image.width || py >= image.height) {
      return false;
    }
    samples[index] = grayscale[py * image.width + px];
  }
  return true;
}

function solveHomography(points: Point[]): number[] | null {
  const markerCenter = MARKER_SIZE / 2;
  const gridPoints = [
    { x: markerCenter, y: markerCenter },
    { x: OPTICAL_COLUMNS - markerCenter, y: markerCenter },
    { x: OPTICAL_COLUMNS - markerCenter, y: OPTICAL_ROWS - markerCenter },
    { x: markerCenter, y: OPTICAL_ROWS - markerCenter },
  ];
  const matrix: number[][] = [];
  for (let index = 0; index < 4; index++) {
    const { x, y } = gridPoints[index];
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

function samplePatch(
  image: OpticalPixelImage,
  transform: number[],
  patch: { x: number; y: number; size: number },
): number {
  let total = 0;
  let count = 0;
  for (let y = 0; y < patch.size; y++) {
    for (let x = 0; x < patch.size; x++) {
      total += sampleSlot(image, transform, { x: patch.x + x, y: patch.y + y });
      count++;
    }
  }
  return total / count;
}

function sampleSlot(image: OpticalPixelImage, transform: number[], cell: { x: number; y: number }): number {
  const x = cell.x + 0.5;
  const y = cell.y + 0.5;
  const denominator = transform[6] * x + transform[7] * y + 1;
  const px = (transform[0] * x + transform[1] * y + transform[2]) / denominator;
  const py = (transform[3] * x + transform[4] * y + transform[5]) / denominator;
  let total = 0;
  let count = 0;
  for (const offset of [-0.12, 0, 0.12]) {
    for (const yOffset of [-0.12, 0, 0.12]) {
      const sampleX = Math.round(px + offset * Math.hypot(transform[0], transform[3]));
      const sampleY = Math.round(py + yOffset * Math.hypot(transform[1], transform[4]));
      if (sampleX >= 0 && sampleY >= 0 && sampleX < image.width && sampleY < image.height) {
        total += luminance(image, sampleX, sampleY);
        count++;
      }
    }
  }
  return count ? total / count : 0;
}

function luminance(image: OpticalPixelImage, x: number, y: number): number {
  const offset = (y * image.width + x) * 4;
  return image.data[offset] * 0.299 + image.data[offset + 1] * 0.587 + image.data[offset + 2] * 0.114;
}
