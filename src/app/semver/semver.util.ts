export interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
  build?: string;
}

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export function parseSemver(raw: string): ParsedSemver | null {
  const m = SEMVER_RE.exec(raw.trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ? m[4].split('.') : [],
    build: m[5],
  };
}

export function compareSemver(aStr: string, bStr: string): number {
  const a = parseSemver(aStr);
  const b = parseSemver(bStr);
  if (!a || !b) throw new Error('Both versions must follow SemVer 2.0 (e.g. 1.2.3-rc.1)');
  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
  if (!a.prerelease.length && !b.prerelease.length) return 0;
  if (!a.prerelease.length) return 1;
  if (!b.prerelease.length) return -1;
  const maxLen = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < maxLen; i++) {
    const ap = a.prerelease[i];
    const bp = b.prerelease[i];
    if (ap === undefined) return -1;
    if (bp === undefined) return 1;
    const an = /^\d+$/.test(ap) ? Number(ap) : null;
    const bn = /^\d+$/.test(bp) ? Number(bp) : null;
    if (an !== null && bn !== null) {
      if (an !== bn) return an > bn ? 1 : -1;
    } else if (an !== null) {
      return -1;
    } else if (bn !== null) {
      return 1;
    } else if (ap !== bp) {
      return ap > bp ? 1 : -1;
    }
  }
  return 0;
}

export function satisfiesSemverRange(versionStr: string, rangeStr: string): boolean {
  const v = parseSemver(versionStr);
  if (!v) return false;
  const clauses = rangeStr.trim().split(/\s+/).filter(Boolean);
  if (!clauses.length) return false;

  for (const c of clauses) {
    if (c === '*' || c === 'x') continue;
    if (c.startsWith('^')) {
      const base = parseSemver(c.slice(1));
      if (!base) return false;
      if (compareSemver(versionStr, c.slice(1)) < 0) return false;
      const upper = base.major > 0
        ? `${base.major + 1}.0.0`
        : base.minor > 0
          ? `0.${base.minor + 1}.0`
          : `0.0.${base.patch + 1}`;
      if (compareSemver(versionStr, upper) >= 0) return false;
      continue;
    }
    if (c.startsWith('~')) {
      const base = parseSemver(c.slice(1));
      if (!base) return false;
      if (compareSemver(versionStr, c.slice(1)) < 0) return false;
      const upper = `${base.major}.${base.minor + 1}.0`;
      if (compareSemver(versionStr, upper) >= 0) return false;
      continue;
    }
    const opM = /^(>=|<=|>|<|=)?(.+)$/.exec(c);
    if (!opM) return false;
    const op = opM[1] || '=';
    const target = opM[2];
    const cmp = compareSemver(versionStr, target);
    if (op === '=' && cmp !== 0) return false;
    if (op === '>=' && cmp < 0) return false;
    if (op === '<=' && cmp > 0) return false;
    if (op === '>' && cmp <= 0) return false;
    if (op === '<' && cmp >= 0) return false;
  }
  return true;
}
