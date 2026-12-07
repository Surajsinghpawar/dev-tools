export interface CidrInfo {
  cidr: string;
  ip: string;
  prefix: number;
  network: string;
  broadcast: string;
  netmask: string;
  wildcardMask: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
  ipClass: string;
  scope: string;
  binaryIp: string;
  binaryMask: string;
  splitSubnets: string[];
}

export function ipToInt(ip: string): number {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) throw new Error(`Invalid IPv4 address: ${ip}`);
  let val = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) throw new Error(`Invalid IPv4 octet "${p}"`);
    const n = Number(p);
    if (n < 0 || n > 255) throw new Error(`Octet out of range: ${n}`);
    val = ((val << 8) | n) >>> 0;
  }
  return val;
}

export function intToIp(num: number): string {
  const u = num >>> 0;
  return [(u >>> 24) & 255, (u >>> 16) & 255, (u >>> 8) & 255, u & 255].join('.');
}

function intToBinary(num: number): string {
  const u = num >>> 0;
  return [24, 16, 8, 0].map(shift => ((u >>> shift) & 255).toString(2).padStart(8, '0')).join('.');
}

function netmaskToPrefix(maskInt: number): number {
  const bin = (maskInt >>> 0).toString(2).padStart(32, '0');
  if (!/^1*0*$/.test(bin)) throw new Error('Subnet mask bits must be contiguous.');
  return bin.indexOf('0') === -1 ? 32 : bin.indexOf('0');
}

function detectScope(ipInt: number): { ipClass: string; scope: string } {
  const o1 = (ipInt >>> 24) & 255;
  const o2 = (ipInt >>> 16) & 255;

  const ipClass = o1 < 128 ? 'Class A' : o1 < 192 ? 'Class B' : o1 < 224 ? 'Class C' : o1 < 240 ? 'Class D (Multicast)' : 'Class E';
  let scope = 'Public Internet';
  if (o1 === 10 || (o1 === 172 && o2 >= 16 && o2 <= 31) || (o1 === 192 && o2 === 168)) {
    scope = 'Private (RFC 1918)';
  } else if (o1 === 127) {
    scope = 'Loopback';
  } else if (o1 === 169 && o2 === 254) {
    scope = 'Link-Local (APIPA)';
  } else if (o1 === 100 && o2 >= 64 && o2 <= 127) {
    scope = 'CGNAT (RFC 6598)';
  }
  return { ipClass, scope };
}

/** Parses an IPv4 CIDR block (or IP + netmask) into subnet ranges, masks, binary view, and splits. */
export function parseCidr(rawInput: string): CidrInfo {
  const trimmed = rawInput.trim();
  if (!trimmed) throw new Error('Enter an IPv4 CIDR block such as 10.24.0.0/22');

  let ipPart = trimmed;
  let prefix = 24;

  if (trimmed.includes('/')) {
    const [rawIp, rawPref, extra] = trimmed.split('/');
    if (extra !== undefined) throw new Error('Invalid CIDR syntax.');
    ipPart = rawIp;
    if (!/^\d+$/.test(rawPref.trim())) throw new Error(`Invalid prefix /${rawPref}`);
    prefix = Number(rawPref.trim());
    if (prefix < 0 || prefix > 32) throw new Error('Prefix must be between 0 and 32.');
  } else if (/\s+/.test(trimmed)) {
    const [rawIp, rawMask] = trimmed.split(/\s+/);
    ipPart = rawIp;
    prefix = netmaskToPrefix(ipToInt(rawMask));
  } else {
    prefix = 32;
  }

  const ipInt = ipToInt(ipPart);
  const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const totalAddresses = Math.pow(2, 32 - prefix);

  let firstHostInt = networkInt;
  let lastHostInt = broadcastInt;
  let usableHosts = totalAddresses;
  if (prefix <= 30) {
    firstHostInt = (networkInt + 1) >>> 0;
    lastHostInt = (broadcastInt - 1) >>> 0;
    usableHosts = Math.max(0, totalAddresses - 2);
  } else if (prefix === 32) {
    usableHosts = 1;
  }

  const splitSubnets: string[] = [];
  if (prefix < 32) {
    const nextPref = prefix + 1;
    const halfSize = Math.pow(2, 32 - nextPref);
    splitSubnets.push(`${intToIp(networkInt)}/${nextPref}`, `${intToIp((networkInt + halfSize) >>> 0)}/${nextPref}`);
  }

  const { ipClass, scope } = detectScope(ipInt);

  return {
    cidr: `${intToIp(networkInt)}/${prefix}`,
    ip: intToIp(ipInt),
    prefix,
    network: intToIp(networkInt),
    broadcast: intToIp(broadcastInt),
    netmask: intToIp(maskInt),
    wildcardMask: intToIp(wildcardInt),
    firstHost: intToIp(firstHostInt),
    lastHost: intToIp(lastHostInt),
    totalAddresses,
    usableHosts,
    ipClass,
    scope,
    binaryIp: intToBinary(ipInt),
    binaryMask: intToBinary(maskInt),
    splitSubnets,
  };
}

/** Returns true if the given IPv4 address falls inside the CIDR block. */
export function isIpInCidr(ipStr: string, cidrStr: string): boolean {
  const info = parseCidr(cidrStr);
  const target = ipToInt(ipStr);
  const net = ipToInt(info.network);
  const bcast = ipToInt(info.broadcast);
  return target >= net && target <= bcast;
}

export function splitCidrSubnets(rawCidr: string, stepBits = 1): string[] {
  const info = parseCidr(rawCidr);
  const step = Math.max(1, Math.min(4, Math.floor(stepBits)));
  const targetPref = info.prefix + step;
  if (targetPref > 32) return [];
  const count = 1 << step;
  const netInt = ipToInt(info.network);
  const blockSize = Math.pow(2, 32 - targetPref);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(`${intToIp((netInt + i * blockSize) >>> 0)}/${targetPref}`);
  }
  return out;
}

export function supernetCidr(rawCidr: string): string | null {
  const info = parseCidr(rawCidr);
  if (info.prefix <= 0) return null;
  const parentPref = info.prefix - 1;
  const maskInt = parentPref === 0 ? 0 : (0xffffffff << (32 - parentPref)) >>> 0;
  const netInt = (ipToInt(info.network) & maskInt) >>> 0;
  return `${intToIp(netInt)}/${parentPref}`;
}

export function doCidrsOverlap(cidrA: string, cidrB: string): { overlap: boolean; relation: string } {
  const a = parseCidr(cidrA);
  const b = parseCidr(cidrB);
  const aStart = ipToInt(a.network);
  const aEnd = ipToInt(a.broadcast);
  const bStart = ipToInt(b.network);
  const bEnd = ipToInt(b.broadcast);
  if (aStart === bStart && aEnd === bEnd) {
    return { overlap: true, relation: `${b.cidr} is identical to ${a.cidr}` };
  }
  if (bStart >= aStart && bEnd <= aEnd) {
    return { overlap: true, relation: `${b.cidr} is inside ${a.cidr}` };
  }
  if (aStart >= bStart && aEnd <= bEnd) {
    return { overlap: true, relation: `${b.cidr} contains ${a.cidr}` };
  }
  if (aStart <= bEnd && bStart <= aEnd) {
    return { overlap: true, relation: `${b.cidr} partially overlaps ${a.cidr}` };
  }
  return { overlap: false, relation: `${b.cidr} is disjoint from ${a.cidr}` };
}
