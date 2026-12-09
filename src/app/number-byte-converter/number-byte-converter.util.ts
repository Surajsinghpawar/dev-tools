export type NumberBaseId = 2 | 8 | 10 | 16;
export type ByteUnitId = 'B' | 'KB' | 'KiB' | 'MB' | 'MiB' | 'GB' | 'GiB' | 'TB' | 'TiB';

const BYTE_FACTORS: Record<ByteUnitId, number> = {
  B: 1,
  KB: 1e3,
  KiB: 1024,
  MB: 1e6,
  MiB: 1024 ** 2,
  GB: 1e9,
  GiB: 1024 ** 3,
  TB: 1e12,
  TiB: 1024 ** 4,
};

export const BYTE_UNITS: readonly ByteUnitId[] = ['B', 'KB', 'KiB', 'MB', 'MiB', 'GB', 'GiB', 'TB', 'TiB'];

export function parseBigIntInBase(raw: string, base: NumberBaseId): bigint {
  const cleaned = raw.trim().replace(/[_\s,]/g, '');
  if (!cleaned) throw new Error('Enter a number');
  const neg = cleaned.startsWith('-');
  const body = (neg || cleaned.startsWith('+') ? cleaned.slice(1) : cleaned).replace(/^0[bxo]/i, '');
  if (!body) throw new Error('Enter digits after sign/prefix');
  const validRe =
    base === 2 ? /^[01]+$/ :
    base === 8 ? /^[0-7]+$/ :
    base === 10 ? /^\d+$/ :
    /^[0-9a-fA-F]+$/;
  if (!validRe.test(body)) throw new Error(`Invalid base-${base} integer`);
  const prefix = base === 2 ? '0b' : base === 8 ? '0o' : base === 16 ? '0x' : '';
  const absVal = BigInt(prefix + body);
  return neg ? -absVal : absVal;
}

export function formatIntegerBases(val: bigint): Record<NumberBaseId, string> {
  const sign = val < 0n ? '-' : '';
  const abs = val < 0n ? -val : val;
  return {
    2: sign + abs.toString(2),
    8: sign + abs.toString(8),
    10: sign + abs.toString(10),
    16: sign + abs.toString(16).toUpperCase(),
  };
}

export function convertByteSizes(amount: number, unit: ByteUnitId): Array<{ unit: ByteUnitId; value: string }> {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('Enter a non-negative finite byte quantity');
  }
  const bytes = amount * BYTE_FACTORS[unit];
  return BYTE_UNITS.map(u => {
    const v = bytes / BYTE_FACTORS[u];
    const formatted = v >= 1000 ? v.toFixed(2).replace(/\.00$/, '') : v < 0.001 && v > 0 ? v.toExponential(3) : Number(v.toFixed(6)).toString();
    return { unit: u, value: formatted };
  });
}
