export interface FountainSymbol {
  readonly sequence: number;
  readonly payload: Uint8Array;
}

interface Equation {
  readonly variables: Set<number>;
  readonly value: Uint8Array;
}

const DISTRIBUTION_CACHE = new Map<number, Float64Array>();

export class FountainEncoder {
  readonly sourceCount: number;
  private readonly transmissionSeed: number;

  constructor(
    private readonly data: Uint8Array,
    readonly symbolSize: number,
    transmissionId: Uint8Array,
  ) {
    if (!Number.isInteger(symbolSize) || symbolSize < 1 || transmissionId.length !== 16) {
      throw new RangeError('Invalid fountain encoder parameters.');
    }
    this.sourceCount = Math.max(1, Math.ceil(data.length / symbolSize));
    this.transmissionSeed = seedFromId(transmissionId);
  }

  encode(sequence: number): FountainSymbol {
    if (!Number.isInteger(sequence) || sequence < 0 || sequence > 0xffffffff) {
      throw new RangeError('Fountain sequence number must be a uint32.');
    }
    if (sequence < this.sourceCount) {
      return { sequence, payload: this.sourceSymbol(sequence) };
    }
    const neighbors = sampleNeighbors(this.sourceCount, this.transmissionSeed, sequence);
    const payload = new Uint8Array(this.symbolSize);
    for (const index of neighbors) {
      xorInto(payload, this.sourceSymbol(index));
    }
    return { sequence, payload };
  }

  private sourceSymbol(index: number): Uint8Array {
    const symbol = new Uint8Array(this.symbolSize);
    symbol.set(this.data.subarray(index * this.symbolSize, (index + 1) * this.symbolSize));
    return symbol;
  }
}

export class FountainDecoder {
  private readonly source: Array<Uint8Array | undefined>;
  private readonly equations = new Set<Equation>();
  private readonly adjacency = new Map<number, Set<Equation>>();
  private readonly pending: Array<{ index: number; value: Uint8Array }> = [];
  private readonly seed: number;
  private cursor = 0;
  private recoveredCount = 0;
  private acceptedCount = 0;
  private _recoveredBytes = 0;

  constructor(
    readonly sourceCount: number,
    readonly symbolSize: number,
    transmissionId: Uint8Array,
  ) {
    if (!Number.isInteger(sourceCount) || sourceCount < 1 ||
        !Number.isInteger(symbolSize) || symbolSize < 1 || transmissionId.length !== 16) {
      throw new RangeError('Invalid fountain decoder parameters.');
    }
    this.source = new Array(sourceCount);
    this.seed = seedFromId(transmissionId);
  }

  get recoveredCountValue(): number {
    return this.recoveredCount;
  }

  get acceptedCountValue(): number {
    return this.acceptedCount;
  }

  get recoveredBytes(): number {
    return this._recoveredBytes;
  }

  get isComplete(): boolean {
    return this.recoveredCount === this.sourceCount;
  }

  get missingRanges(): ReadonlyArray<readonly [number, number]> {
    const ranges: Array<readonly [number, number]> = [];
    let start = -1;
    for (let index = 0; index <= this.sourceCount; index++) {
      const missing = index < this.sourceCount && this.source[index] === undefined;
      if (missing && start < 0) {
        start = index;
      } else if (!missing && start >= 0) {
        ranges.push([start, index - 1]);
        start = -1;
      }
    }
    return ranges;
  }

  accept(sequence: number, payload: Uint8Array): boolean {
    if (!Number.isInteger(sequence) || sequence < 0 || payload.length !== this.symbolSize) {
      return false;
    }
    if (sequence < this.sourceCount) {
      if (this.source[sequence]) {
        return false;
      }
      this.pending.push({ index: sequence, value: payload.slice() });
      this.propagate();
      this.acceptedCount++;
      return true;
    }

    const neighbors = sampleNeighbors(this.sourceCount, this.seed, sequence);
    const variables = new Set<number>();
    const value = payload.slice();
    for (const index of neighbors) {
      const known = this.source[index];
      if (known) {
        xorInto(value, known);
      } else {
        variables.add(index);
      }
    }
    if (variables.size === 0) {
      return false;
    }
    const equation = { variables, value };
    this.equations.add(equation);
    for (const index of variables) {
      let linked = this.adjacency.get(index);
      if (!linked) {
        linked = new Set<Equation>();
        this.adjacency.set(index, linked);
      }
      linked.add(equation);
    }
    this.acceptedCount++;
    if (variables.size === 1) {
      const [index] = variables;
      this.pending.push({ index, value });
    }
    this.propagate();
    return true;
  }

  assemble(length: number): Uint8Array {
    if (!this.isComplete) {
      throw new Error('Cannot assemble an incomplete fountain transfer.');
    }
    if (!Number.isSafeInteger(length) || length < 0 || length > this.sourceCount * this.symbolSize) {
      throw new RangeError('Invalid reconstructed payload length.');
    }
    const result = new Uint8Array(length);
    let offset = 0;
    for (const part of this.source) {
      const bytes = part!;
      const copyLength = Math.min(bytes.length, length - offset);
      if (copyLength > 0) {
        result.set(bytes.subarray(0, copyLength), offset);
        offset += copyLength;
      }
      if (offset >= length) {
        break;
      }
    }
    return result;
  }

  clear(): void {
    this.equations.clear();
    this.adjacency.clear();
    this.pending.length = 0;
    this.source.fill(undefined);
    this.recoveredCount = 0;
    this.acceptedCount = 0;
    this._recoveredBytes = 0;
  }

  private propagate(): void {
    while (this.cursor < this.pending.length) {
      const { index, value } = this.pending[this.cursor++];
      if (this.source[index]) {
        continue;
      }
      const solvedSymbol = value.slice();
      this.source[index] = solvedSymbol;
      this.recoveredCount++;
      this._recoveredBytes += solvedSymbol.length;
      const linked = this.adjacency.get(index);
      if (!linked) {
        continue;
      }
      this.adjacency.delete(index);
      for (const equation of Array.from(linked)) {
        linked.delete(equation);
        if (!equation.variables.delete(index)) {
          continue;
        }
        xorInto(equation.value, solvedSymbol);
        if (equation.variables.size === 1) {
          const [next] = equation.variables;
          this.pending.push({ index: next, value: equation.value });
        } else if (equation.variables.size === 0) {
          this.equations.delete(equation);
        }
      }
    }
    this.pending.length = 0;
    this.cursor = 0;
  }
}

function sampleNeighbors(sourceCount: number, baseSeed: number, sequence: number): number[] {
  if (sequence < sourceCount) {
    return [sequence];
  }
  const random = randomGenerator((baseSeed ^ Math.imul(sequence + 1, 0x9e3779b1)) >>> 0);
  const cdf = distribution(sourceCount);
  const point = random();
  let low = 0;
  let high = cdf.length - 1;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (cdf[middle] < point) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  const degree = low + 1;
  const selected = new Set<number>();
  while (selected.size < degree) {
    selected.add(Math.floor(random() * sourceCount));
  }
  return Array.from(selected);
}

function distribution(sourceCount: number): Float64Array {
  const existing = DISTRIBUTION_CACHE.get(sourceCount);
  if (existing) {
    return existing;
  }
  const delta = 0.05;
  const c = 0.1;
  const r = c * Math.log(sourceCount / delta) * Math.sqrt(sourceCount);
  const pivot = Math.max(1, Math.min(sourceCount, Math.floor(sourceCount / r)));
  const rho = new Float64Array(sourceCount);
  const tau = new Float64Array(sourceCount);
  rho[0] = 1 / sourceCount;
  for (let degree = 2; degree <= sourceCount; degree++) {
    rho[degree - 1] = 1 / (degree * (degree - 1));
  }
  for (let degree = 1; degree < pivot; degree++) {
    tau[degree - 1] = r / (degree * sourceCount);
  }
  if (pivot <= sourceCount) {
    tau[pivot - 1] = r * Math.log(r / delta) / sourceCount;
  }
  let total = 0;
  for (let index = 0; index < sourceCount; index++) {
    total += rho[index] + tau[index];
  }
  let sum = 0;
  const cdf = new Float64Array(sourceCount);
  for (let index = 0; index < sourceCount; index++) {
    sum += (rho[index] + tau[index]) / total;
    cdf[index] = sum;
  }
  cdf[sourceCount - 1] = 1;
  DISTRIBUTION_CACHE.set(sourceCount, cdf);
  return cdf;
}

function seedFromId(id: Uint8Array): number {
  let seed = 0x811c9dc5;
  for (const byte of id) {
    seed = Math.imul(seed ^ byte, 0x01000193);
  }
  return seed >>> 0;
}

function randomGenerator(seed: number): () => number {
  let state = seed || 0x6d2b79f5;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function xorInto(target: Uint8Array, source: Uint8Array): void {
  if ((target.byteOffset & 3) === 0 && (source.byteOffset & 3) === 0) {
    const words = target.length >>> 2;
    const targetWords = new Uint32Array(target.buffer, target.byteOffset, words);
    const sourceWords = new Uint32Array(source.buffer, source.byteOffset, words);
    for (let index = 0; index < words; index++) {
      targetWords[index] ^= sourceWords[index];
    }
    for (let index = words << 2; index < target.length; index++) {
      target[index] ^= source[index];
    }
    return;
  }
  for (let index = 0; index < target.length; index++) {
    target[index] ^= source[index];
  }
}
