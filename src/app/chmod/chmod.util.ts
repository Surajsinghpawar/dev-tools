export interface ChmodState {
  owner: { r: boolean; w: boolean; x: boolean };
  group: { r: boolean; w: boolean; x: boolean };
  other: { r: boolean; w: boolean; x: boolean };
  setuid: boolean;
  setgid: boolean;
  sticky: boolean;
}

function triadToDigit(t: { r: boolean; w: boolean; x: boolean }): number {
  return (t.r ? 4 : 0) + (t.w ? 2 : 0) + (t.x ? 1 : 0);
}

function digitToTriad(d: number): { r: boolean; w: boolean; x: boolean } {
  return { r: (d & 4) !== 0, w: (d & 2) !== 0, x: (d & 1) !== 0 };
}

export function chmodToOctal(state: ChmodState): string {
  const sp = (state.setuid ? 4 : 0) + (state.setgid ? 2 : 0) + (state.sticky ? 1 : 0);
  const body = `${triadToDigit(state.owner)}${triadToDigit(state.group)}${triadToDigit(state.other)}`;
  return sp > 0 ? `${sp}${body}` : `0${body}`;
}

export function chmodToSymbolic(state: ChmodState, isDir = false): string {
  const ch = (t: { r: boolean; w: boolean; x: boolean }, special: boolean, specialChar: string, altChar: string) => {
    const r = t.r ? 'r' : '-';
    const w = t.w ? 'w' : '-';
    const x = special ? (t.x ? specialChar : altChar) : (t.x ? 'x' : '-');
    return `${r}${w}${x}`;
  };
  return (
    (isDir ? 'd' : '-') +
    ch(state.owner, state.setuid, 's', 'S') +
    ch(state.group, state.setgid, 's', 'S') +
    ch(state.other, state.sticky, 't', 'T')
  );
}

export function parseChmodOctal(raw: string): ChmodState | null {
  const m = /^([0-7]{3,4})$/.exec(raw.trim());
  if (!m) return null;
  const s = m[1].padStart(4, '0');
  const sp = Number(s[0]);
  return {
    setuid: (sp & 4) !== 0,
    setgid: (sp & 2) !== 0,
    sticky: (sp & 1) !== 0,
    owner: digitToTriad(Number(s[1])),
    group: digitToTriad(Number(s[2])),
    other: digitToTriad(Number(s[3])),
  };
}
