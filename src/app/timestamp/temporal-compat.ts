export interface TemporalInstantLike {
  readonly epochMilliseconds: number;
  toString(): string;
  toZonedDateTimeISO(timeZone: string): TemporalZonedDateTimeLike;
}

export interface TemporalZonedDateTimeLike {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly offset: string;
  readonly offsetNanoseconds: number;
  readonly hoursInDay: number;
  toString(): string;
}

export interface TemporalNamespaceLike {
  readonly Now: {
    instant(): TemporalInstantLike;
    timeZoneId(): string;
  };
  readonly Instant: {
    fromEpochMilliseconds(epochMilliseconds: number): TemporalInstantLike;
  };
}

export interface TemporalSupportInfo {
  readonly engine: 'native-temporal' | 'intl-fallback';
  readonly isNative: boolean;
  readonly label: 'Temporal' | 'Intl/Date';
}

const NANOSECONDS_PER_MINUTE = 60_000_000_000;
const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;

export function getNativeTemporal(scope: unknown = globalThis): TemporalNamespaceLike | null {
  if (!scope || typeof scope !== 'object') return null;
  const candidate = (scope as Record<string, unknown>)['Temporal'] as Partial<TemporalNamespaceLike> | undefined;
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    typeof candidate.Now?.instant !== 'function' ||
    typeof candidate.Now?.timeZoneId !== 'function' ||
    typeof candidate.Instant?.fromEpochMilliseconds !== 'function'
  ) {
    return null;
  }
  return candidate as TemporalNamespaceLike;
}

export function isTemporalNative(scope: unknown = globalThis): boolean {
  return getNativeTemporal(scope) !== null;
}

export function temporalEngineLabel(scope: unknown = globalThis): 'Temporal' | 'Intl/Date' {
  return isTemporalNative(scope) ? 'Temporal' : 'Intl/Date';
}

export function detectTemporalSupport(scope: unknown = globalThis): TemporalSupportInfo {
  const isNative = isTemporalNative(scope);
  return {
    engine: isNative ? 'native-temporal' : 'intl-fallback',
    isNative,
    label: isNative ? 'Temporal' : 'Intl/Date',
  };
}

export function nowEpochMs(scope: unknown = globalThis): number {
  const temporal = getNativeTemporal(scope);
  if (temporal) {
    try {
      const value = temporal.Now.instant().epochMilliseconds;
      if (Number.isFinite(value)) return value;
    } catch {
      // Fall through to Date.now() if native Temporal throws unexpectedly.
    }
  }
  return Date.now();
}

function getIntlZoneOffsetMinutes(epochMs: number, zone: string): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      timeZoneName: 'shortOffset',
    });
    const offsetText = formatter.formatToParts(new Date(epochMs))
      .find(part => part.type === 'timeZoneName')?.value ?? 'GMT';
    const match = offsetText.match(/^(?:GMT|UTC)(?:([+-])(\d{1,2})(?::?(\d{2}))?)?$/);
    if (!match) return 0;
    const minutes = Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
    return (match[1] === '-' ? -1 : 1) * minutes;
  } catch {
    return 0;
  }
}

export function getZoneOffsetMinutes(epochMs: number, zone: string, scope: unknown = globalThis): number {
  if (!Number.isFinite(epochMs)) return 0;
  if (zone === 'local') return -new Date(epochMs).getTimezoneOffset();

  const temporal = getNativeTemporal(scope);
  if (temporal) {
    try {
      const zdt = temporal.Instant.fromEpochMilliseconds(Math.trunc(epochMs)).toZonedDateTimeISO(zone);
      if (Number.isFinite(zdt.offsetNanoseconds)) {
        return zdt.offsetNanoseconds / NANOSECONDS_PER_MINUTE;
      }
    } catch {
      // Fall through to Intl.DateTimeFormat fallback.
    }
  }

  return getIntlZoneOffsetMinutes(epochMs, zone);
}

function resolveIntlMidnightInstant(year: number, month: number, day: number, zone: string): number {
  const wallTimeAsUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  let instant = wallTimeAsUtc;
  for (let attempt = 0; attempt < 3; attempt++) {
    instant = wallTimeAsUtc - getIntlZoneOffsetMinutes(instant, zone) * MS_PER_MINUTE;
  }
  return instant;
}

export function getZoneDayLengthHours(epochMs: number, zone: string, scope: unknown = globalThis): number {
  if (!Number.isFinite(epochMs)) return 24;

  if (zone !== 'local') {
    const temporal = getNativeTemporal(scope);
    if (temporal) {
      try {
        const zdt = temporal.Instant.fromEpochMilliseconds(Math.trunc(epochMs)).toZonedDateTimeISO(zone);
        if (Number.isFinite(zdt.hoursInDay) && zdt.hoursInDay > 0) {
          return zdt.hoursInDay;
        }
      } catch {
        // Fall through to Intl.DateTimeFormat / Date calculation.
      }
    }

    try {
      const dateFormatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      const parts = Object.fromEntries(dateFormatter.formatToParts(new Date(epochMs)).map(part => [part.type, part.value]));
      const year = Number(parts['year']);
      const month = Number(parts['month']);
      const day = Number(parts['day']);
      if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
        const startInstant = resolveIntlMidnightInstant(year, month, day, zone);
        const endInstant = resolveIntlMidnightInstant(year, month, day + 1, zone);
        const hours = (endInstant - startInstant) / MS_PER_HOUR;
        if (Number.isFinite(hours) && hours > 0) return hours;
      }
    } catch {
      return 24;
    }
    return 24;
  }

  const localDate = new Date(epochMs);
  const start = new Date(localDate.getFullYear(), localDate.getMonth(), localDate.getDate()).getTime();
  const end = new Date(localDate.getFullYear(), localDate.getMonth(), localDate.getDate() + 1).getTime();
  const hours = (end - start) / MS_PER_HOUR;
  return Number.isFinite(hours) && hours > 0 ? hours : 24;
}
