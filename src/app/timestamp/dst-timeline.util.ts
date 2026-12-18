import { getZoneDayLengthHours, getZoneOffsetMinutes } from './temporal-compat';

export interface TimelineSegment {
  start: number;
  end: number;
}

export type DstStatusKind = 'none' | 'dst-active' | 'spring-forward' | 'fall-back';

export interface ZoneDstInfo {
  isDstActive: boolean;
  transitionToday: 'spring-forward' | 'fall-back' | null;
  dayLengthHours: number;
  badge: { label: string; title: string; kind: 'spring-forward' | 'fall-back' } | null;
}

export interface OverlapSummary {
  overlapHours: number;
  overlapPct: number;
  shortLabel: string;
  label: string;
}

export type MinuteDstStatus = 'normal' | 'skipped' | 'ambiguous';

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const FLOAT_EPSILON = 1e-6;

/**
 * Resolves a civil wall time in an IANA zone to UTC epoch milliseconds using a
 * bounded 3-iteration offset-convergence loop. Detects period-2 oscillation on
 * positive-offset spring-forward skipped hours (e.g. Europe/London 2026-03-29
 * 01:30) and resolves deterministically forward past the gap.
 */
export function resolveZonedWallTimeInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  zone: string,
  minute = 0,
  offsetFn: (epochMs: number, zone: string) => number = getZoneOffsetMinutes,
): number {
  const wallTimeAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  let instant = wallTimeAsUtc;
  let prev = Number.NaN;
  // Check oscillation against prev before rotating so positive-offset skipped
  // hours (e.g. Europe/London) step forward to the post-transition instant.
  for (let attempt = 0; attempt < 3; attempt++) {
    const next = wallTimeAsUtc - offsetFn(instant, zone) * MS_PER_MINUTE;
    if (next === instant) {
      return next;
    }
    if (next === prev) {
      return Math.max(instant, next);
    }
    prev = instant;
    instant = next;
  }
  return instant;
}

function getZoneCivilDate(epochMs: number, zone: string): { year: number; month: number; day: number } | null {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      ...(zone !== 'local' ? { timeZone: zone } : {}),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = Object.fromEntries(formatter.formatToParts(new Date(epochMs)).map(part => [part.type, part.value]));
    const year = Number(parts['year']);
    const month = Number(parts['month']);
    const day = Number(parts['day']);
    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
    return { year, month, day };
  } catch {
    return null;
  }
}

/**
 * Detects whether a timezone is currently observing DST and whether the civil
 * day containing `epochMs` includes a spring-forward (23h) or fall-back (25h)
 * transition. Accurate across both Northern and Southern hemispheres.
 */
export function detectZoneDstInfo(
  epochMs: number,
  zone: string,
  scope: unknown = globalThis,
): ZoneDstInfo {
  const fallback: ZoneDstInfo = {
    isDstActive: false,
    transitionToday: null,
    dayLengthHours: 24,
    badge: null,
  };
  if (!Number.isFinite(epochMs)) return fallback;

  const civilDate = getZoneCivilDate(epochMs, zone);
  if (!civilDate) return fallback;

  const offsetFn = (ms: number, targetZone: string) => getZoneOffsetMinutes(ms, targetZone, scope);
  const dayLengthHours = getZoneDayLengthHours(epochMs, zone, scope);

  const startInstant = resolveZonedWallTimeInstant(civilDate.year, civilDate.month, civilDate.day, 0, zone, 0, offsetFn);
  const nextMidnight = resolveZonedWallTimeInstant(civilDate.year, civilDate.month, civilDate.day + 1, 0, zone, 0, offsetFn);
  const startOffset = offsetFn(startInstant, zone);
  const nextOffset = offsetFn(nextMidnight, zone);
  // Fallback 24h offset check catches midnight-transition zones (e.g. America/Sao_Paulo).
  const effectiveEndOffset = nextOffset !== startOffset ? nextOffset : offsetFn(startInstant + MS_PER_DAY, zone);

  let transitionToday: 'spring-forward' | 'fall-back' | null = null;
  if (dayLengthHours < 24 - FLOAT_EPSILON || effectiveEndOffset > startOffset) {
    transitionToday = 'spring-forward';
  } else if (dayLengthHours > 24 + FLOAT_EPSILON || effectiveEndOffset < startOffset) {
    transitionToday = 'fall-back';
  }

  const janOffset = offsetFn(Date.UTC(civilDate.year, 0, 1, 12, 0), zone);
  const julOffset = offsetFn(Date.UTC(civilDate.year, 6, 1, 12, 0), zone);
  const standardOffset = Math.min(janOffset, julOffset);
  const currentOffset = offsetFn(epochMs, zone);
  const isDstActive = janOffset !== julOffset && currentOffset > standardOffset;

  const badge: ZoneDstInfo['badge'] =
    transitionToday === 'spring-forward'
      ? {
          label: 'DST +1h',
          title: `DST starts today (${dayLengthHours}h day, clocks spring forward +1h)`,
          kind: 'spring-forward',
        }
      : transitionToday === 'fall-back'
        ? {
            label: 'DST -1h',
            title: `DST ends today (${dayLengthHours}h day, clocks fall back -1h)`,
            kind: 'fall-back',
          }
        : null;

  return {
    isDstActive,
    transitionToday,
    dayLengthHours,
    badge,
  };
}

/**
 * Classifies a requested civil hour/minute against its resolved UTC instant as
 * `'normal'`, `'skipped'` (spring-forward gap mismatch), or `'ambiguous'`
 * (fall-back repeated hour).
 */
export function detectMinuteDstStatus(
  epochMs: number,
  zone: string,
  requestedHour: number,
  requestedMinute: number,
  scope: unknown = globalThis,
): MinuteDstStatus {
  if (!Number.isFinite(epochMs)) return 'normal';
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      ...(zone !== 'local' ? { timeZone: zone } : {}),
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    const parts = formatter.formatToParts(new Date(epochMs));
    const hourPart = parts.find(part => part.type === 'hour')?.value;
    const minutePart = parts.find(part => part.type === 'minute')?.value;
    const actualHour = Number(hourPart) % 24;
    const actualMinute = Number(minutePart);
    if (actualHour !== requestedHour || actualMinute !== requestedMinute) {
      return 'skipped';
    }
    const offsetBefore = getZoneOffsetMinutes(epochMs - MS_PER_HOUR, zone, scope);
    const offsetAfter = getZoneOffsetMinutes(epochMs + MS_PER_HOUR, zone, scope);
    if (offsetBefore > offsetAfter) {
      return 'ambiguous';
    }
    return 'normal';
  } catch {
    return 'normal';
  }
}

/**
 * Returns a new sorted array of timeline segments with overlapping or adjacent
 * intervals merged.
 */
export function mergeSegments(segments: TimelineSegment[]): TimelineSegment[] {
  if (segments.length === 0) return [];
  const valid = segments
    .filter(seg => Number.isFinite(seg.start) && Number.isFinite(seg.end) && seg.end > seg.start)
    .map(seg => ({ start: seg.start, end: seg.end }))
    .sort((a, b) => a.start - b.start || a.end - b.end);
  if (valid.length === 0) return [];

  const merged: TimelineSegment[] = [valid[0]];
  for (let i = 1; i < valid.length; i++) {
    const current = merged[merged.length - 1];
    const next = valid[i];
    if (next.start <= current.end) {
      current.end = Math.max(current.end, next.end);
    } else {
      merged.push(next);
    }
  }
  return merged;
}

/**
 * Sums elapsed hours across merged timeline segments so overlapping intervals
 * are never double-counted.
 */
export function computeOverlapHours(segments: TimelineSegment[]): number {
  return mergeSegments(segments).reduce((total, seg) => total + seg.end - seg.start, 0);
}

/**
 * Formats shared working-hours overlap for the global schedule model while
 * reporting actual elapsed hours on 25h fall-back DST days.
 */
export function computeBusinessOverlapSummary(
  isLocal: boolean,
  overlapSegments: TimelineSegment[],
  nominalWorkdayHours: number,
  formatHours: (hours: number) => string = hours => `${Number(hours.toFixed(2))}h`,
): OverlapSummary {
  const overlapHours = computeOverlapHours(overlapSegments);
  const overlapPct = nominalWorkdayHours <= 0
    ? 0
    : Math.max(0, Math.min(100, Math.round((overlapHours / nominalWorkdayHours) * 100)));
  const shortLabel = overlapHours === 0
    ? 'No overlap'
    : `${Number(overlapHours.toFixed(1))}h overlap`;

  let label: string;
  if (isLocal) {
    label = 'Your local workday';
  } else if (overlapHours === 0) {
    label = 'No shared work hours';
  } else if (nominalWorkdayHours > 0 && overlapHours - nominalWorkdayHours > FLOAT_EPSILON) {
    label = `Full workday overlap · ${formatHours(overlapHours)} (DST day)`;
  } else if (overlapPct >= 100) {
    label = `Full workday overlap · ${formatHours(nominalWorkdayHours)}`;
  } else {
    label = `${Number(overlapHours.toFixed(2))}h shared workday overlap (${overlapPct}%)`;
  }

  return { overlapHours, overlapPct, shortLabel, label };
}
