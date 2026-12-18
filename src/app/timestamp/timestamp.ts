import { DOCUMENT } from '@angular/common';
import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, NgZone, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { ToolShellComponent } from '../shared/tool-shell';
import { OutputActionsComponent } from '../shared/output-actions';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';

export type TimestampUnit = 'auto' | 's' | 'ms' | 'us' | 'ns';

export interface ParsedTimestamp {
  detectedUnit: 's' | 'ms' | 'us' | 'ns';
  epochSeconds: number;
  epochMs: number;
  isoUtc: string;
  utcString: string;
  localString: string;
  relative: string;
}

export function detectTimestampUnit(rawValue: number): 's' | 'ms' | 'us' | 'ns' {
  const abs = Math.abs(rawValue);
  if (abs < 1e11) return 's';
  if (abs < 1e14) return 'ms';
  if (abs < 1e17) return 'us';
  return 'ns';
}

export function formatRelativeTime(targetMs: number, nowMs = Date.now()): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 5) return 'just now';
  const suffix = diffSec < 0 ? 'ago' : 'from now';
  if (abs < 60) return `${abs} second${abs === 1 ? '' : 's'} ${suffix}`;
  const mins = Math.floor(abs / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ${suffix}`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ${suffix}`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ${suffix}`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ${suffix}`;
  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? '' : 's'} ${suffix}`;
}

export function parseTimestampInput(raw: string, unit: TimestampUnit = 'auto', nowMs = Date.now()): ParsedTimestamp {
  const trimmed = raw.trim();
  const num = Number(trimmed);
  if (!trimmed || !Number.isFinite(num)) {
    throw new Error('Enter a valid numeric timestamp');
  }
  const detectedUnit = unit === 'auto' ? detectTimestampUnit(num) : unit;
  let ms = num;
  if (detectedUnit === 's') ms = num * 1000;
  else if (detectedUnit === 'us') ms = num / 1000;
  else if (detectedUnit === 'ns') ms = num / 1_000_000;

  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Timestamp is out of valid JS Date range');
  }
  return {
    detectedUnit,
    epochSeconds: Math.trunc(ms / 1000),
    epochMs: Math.trunc(ms),
    isoUtc: date.toISOString(),
    utcString: date.toUTCString(),
    localString: date.toLocaleString(),
    relative: formatRelativeTime(ms, nowMs),
  };
}

export function parseDateStringInput(raw: string, nowMs = Date.now()): ParsedTimestamp {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Enter an ISO / date string');
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) {
    throw new Error('Unrecognized date format (try YYYY-MM-DD HH:mm:ss or ISO 8601)');
  }
  const date = new Date(ms);
  return {
    detectedUnit: 'ms',
    epochSeconds: Math.trunc(ms / 1000),
    epochMs: Math.trunc(ms),
    isoUtc: date.toISOString(),
    utcString: date.toUTCString(),
    localString: date.toLocaleString(),
    relative: formatRelativeTime(ms, nowMs),
  };
}

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function toSqlTimestampUtc(epochMs: number): string {
  return new Date(epochMs).toISOString().replace('T', ' ').replace('Z', '');
}

export function toDotNetTicks(epochMs: number): string {
  return String(BigInt(Math.trunc(epochMs)) * 10_000n + 621_355_968_000_000_000n);
}

export interface DurationDiffSummary {
  formatted: string;
  totalSeconds: number;
  totalMinutes: string;
  totalHours: string;
  totalDays: string;
  direction: string;
}

interface WorldClockOption {
  zone: string;
  city: string;
  flag:string;
}

interface WorldClockCard {
  zone: string;
  city: string;
  flag: string;                 // emoji country flag
  time: string;
  timelineTime: string;
  selectedTime: string | null;
  selectedDate: string | null;
  date: string;
  offset: string;
  dayLabel: string;
  // Enhanced fields
  tzAbbr: string;
  relativeOffset: string;       // e.g., "+5.5h from local"
  relativeOffsetHours: number;  // numeric for sorting/comparison
  isDaytime: boolean;           // true = day, false = night
  isWorkingHours: boolean;
  isLocal: boolean;             // highlight user's local timezone
  businessOverlap: number;
  businessOverlapShortLabel: string;
  businessOverlapLabel: string; // descriptive label like "5h overlap" or "56% workday overlap"
  workSegments: TimelineSegment[];
  overlapSegments: TimelineSegment[];
}

interface TimelineSegment {
  start: number;
  end: number;
}

type WorldClockViewMode = 'cards' | 'compact' | 'timeline' | 'widget';

export function parseFlexibleDateOrEpoch(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Enter both T1 and T2 values');
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return parseTimestampInput(trimmed, 'auto').epochMs;
  }
  return parseDateStringInput(trimmed).epochMs;
}

export function computeDurationDiff(rawA: string, rawB: string): DurationDiffSummary {
  const msA = parseFlexibleDateOrEpoch(rawA);
  const msB = parseFlexibleDateOrEpoch(rawB);
  const diffMs = msB - msA;
  const sign = diffMs < 0 ? '-' : '';
  let rem = Math.abs(diffMs);
  const days = Math.floor(rem / 86_400_000);
  rem %= 86_400_000;
  const hrs = Math.floor(rem / 3_600_000);
  rem %= 3_600_000;
  const mins = Math.floor(rem / 60_000);
  rem %= 60_000;
  const secs = Math.floor(rem / 1000);
  const ms = rem % 1000;
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hrs || parts.length) parts.push(`${hrs}h`);
  if (mins || parts.length) parts.push(`${mins}m`);
  parts.push(`${secs}s${ms ? ` ${ms}ms` : ''}`);
  return {
    formatted: `${sign}${parts.join(' ')}`,
    totalSeconds: Math.round(diffMs / 1000),
    totalMinutes: (diffMs / 60_000).toFixed(2),
    totalHours: (diffMs / 3_600_000).toFixed(3),
    totalDays: (diffMs / 86_400_000).toFixed(4),
    direction: diffMs === 0 ? 'Same instant' : diffMs > 0 ? 'T2 is after T1' : 'T2 is before T1',
  };
}

@Component({
  selector: 'app-timestamp',
  imports: [MatCardModule, MatIconModule, ToolShellComponent, OutputActionsComponent],
  standalone: true,
  templateUrl: './timestamp.html',
  styleUrl: './timestamp.scss'
})
export class TimestampTool implements OnInit {
  // Make Math available in template
  protected readonly Math = Math;

  private readonly handoff = inject(ToolHandoffService, { optional: true });
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private readonly document = inject(DOCUMENT);
  private readonly zoneOffsetFormatters = new Map<string, Intl.DateTimeFormat>();
  private readonly zoneDateTimeFormatters = new Map<string, Intl.DateTimeFormat>();
  private readonly timelineSegmentsCache = new Map<string, { workSegments: TimelineSegment[]; overlapSegments: TimelineSegment[] }>();
  private timelinePreviewFrame: number | null = null;
  private timelinePreviewX: number | null = null;
  private timelinePreviewTarget: HTMLElement | null = null;
  private dialogKeydownHandler: ((event: KeyboardEvent) => void) | null = null;

  readonly nowMs = signal(Date.now());
  readonly paused = signal(false);

  readonly tsInput = signal(String(Math.floor(Date.now() / 1000)));
  readonly unit = signal<TimestampUnit>('auto');
  readonly tsResult = signal<ParsedTimestamp | null>(parseTimestampInput(String(Math.floor(Date.now() / 1000))));
  readonly tsError = signal('');

  readonly dateInput = signal(new Date().toISOString());
  readonly dateResult = signal<ParsedTimestamp | null>(parseDateStringInput(new Date().toISOString()));
  readonly dateError = signal('');

  readonly diffA = signal(new Date(Date.now() - 3_600_000).toISOString());
  readonly diffB = signal(new Date().toISOString());

  readonly diffOutput = computed<{ result?: DurationDiffSummary; error?: string }>(() => {
    if (!this.diffA().trim() || !this.diffB().trim()) return {};
    try {
      return { result: computeDurationDiff(this.diffA(), this.diffB()) };
    } catch (e: unknown) {
      return { error: e instanceof Error ? e.message : 'Invalid diff timestamp' };
    }
  });

  readonly copiedKey = signal('');
  readonly timeZone = signal('local');
  readonly customTimeZone = signal('Europe/Berlin');

  readonly worldClockOptions: WorldClockOption[] = [
    { zone: 'local', city: 'Local time', flag: '🌍' },
    { zone: 'UTC', city: 'UTC', flag: '🌐' },
    { zone: 'Pacific/Honolulu', city: 'Honolulu', flag: '🇺🇸' },
    { zone: 'America/Los_Angeles', city: 'Los Angeles', flag: '🇺🇸' },
    { zone: 'America/Vancouver', city: 'Vancouver', flag: '🇨🇦' },
    { zone: 'America/Denver', city: 'Denver', flag: '🇺🇸' },
    { zone: 'America/Chicago', city: 'Chicago', flag: '🇺🇸' },
    { zone: 'America/New_York', city: 'New York', flag: '🇺🇸' },
    { zone: 'America/Toronto', city: 'Toronto', flag: '🇨🇦' },
    { zone: 'America/Mexico_City', city: 'Mexico City', flag: '🇲🇽' },
    { zone: 'America/Sao_Paulo', city: 'São Paulo', flag: '🇧🇷' },
    { zone: 'America/Argentina/Buenos_Aires', city: 'Buenos Aires', flag: '🇦🇷' },
    { zone: 'Atlantic/Reykjavik', city: 'Reykjavik', flag: '🇮🇸' },
    { zone: 'Europe/London', city: 'London', flag: '🇬🇧' },
    { zone: 'Europe/Paris', city: 'Paris', flag: '🇫🇷' },
    { zone: 'Europe/Amsterdam', city: 'Amsterdam', flag: '🇳🇱' },
    { zone: 'Europe/Berlin', city: 'Berlin', flag: '🇩🇪' },
    { zone: 'Europe/Istanbul', city: 'Istanbul', flag: '🇹🇷' },
    { zone: 'Africa/Johannesburg', city: 'Johannesburg', flag: '🇿🇦' },
    { zone: 'Africa/Cairo', city: 'Cairo', flag: '🇪🇬' },
    { zone: 'Africa/Nairobi', city: 'Nairobi', flag: '🇰🇪' },
    { zone: 'Asia/Dubai', city: 'Dubai', flag: '🇦🇪' },
    { zone: 'Asia/Riyadh', city: 'Riyadh', flag: '🇸🇦' },
    { zone: 'Asia/Kolkata', city: 'Kolkata', flag: '🇮🇳' },
    { zone: 'Asia/Kathmandu', city: 'Kathmandu', flag: '🇳🇵' },
    { zone: 'Asia/Bangkok', city: 'Bangkok', flag: '🇹🇭' },
    { zone: 'Asia/Singapore', city: 'Singapore', flag: '🇸🇬' },
    { zone: 'Asia/Hong_Kong', city: 'Hong Kong', flag: '🇭🇰' },
    { zone: 'Asia/Seoul', city: 'Seoul', flag: '🇰🇷' },
    { zone: 'Asia/Tokyo', city: 'Tokyo', flag: '🇯🇵' },
    { zone: 'Australia/Perth', city: 'Perth', flag: '🇦🇺' },
    { zone: 'Australia/Sydney', city: 'Sydney', flag: '🇦🇺' },
    { zone: 'Pacific/Auckland', city: 'Auckland', flag: '🇳🇿' },
  ];
  readonly worldClockZones = signal<string[]>(['local', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo']);
  readonly worldClockSelection = signal('');
  readonly worldClockViewMode = signal<WorldClockViewMode>('cards');
  readonly workScheduleOpen = signal(false);
  readonly workdayStart = signal('09:00');
  readonly workdayEnd = signal('17:00');
  readonly workdays = signal<number[]>([1, 2, 3, 4, 5]);
  private readonly weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  readonly workdayOptions = [
    { value: 1, label: 'M' }, { value: 2, label: 'T' }, { value: 3, label: 'W' },
    { value: 4, label: 'T' }, { value: 5, label: 'F' }, { value: 6, label: 'S' }, { value: 0, label: 'S' },
  ];
  readonly workScheduleSummary = computed(() => {
    const days = this.workdays();
    const weekdaySet = [1, 2, 3, 4, 5].every(day => days.includes(day)) && days.length === 5;
    const dayLabel = weekdaySet ? 'Weekdays' : days.length === 7 ? 'Every day'
      : days.length === 0 ? 'No workdays' : this.workdayOptions.filter(day => days.includes(day.value)).map(day => this.weekdayNames[day.value]).join(', ');
    return `${dayLabel} · ${this.formatScheduleTime(this.workdayStart())}–${this.formatScheduleTime(this.workdayEnd())}`;
  });
  readonly workSchedulePreset = computed<'standard' | 'night' | 'custom'>(() => {
    const days = this.workdays();
    const weekdays = [1, 2, 3, 4, 5];
    const matchesWeekdays = days.length === weekdays.length && weekdays.every(day => days.includes(day));
    if (matchesWeekdays && this.workdayStart() === '09:00' && this.workdayEnd() === '17:00') return 'standard';
    if (matchesWeekdays && this.workdayStart() === '22:00' && this.workdayEnd() === '06:00') return 'night';
    return 'custom';
  });
  readonly workScheduleValid = computed(() => this.scheduleStartMinutes() !== this.scheduleEndMinutes() && this.workdays().length > 0);
  readonly worldClockWidgetPopupOpen = signal(false);
  readonly worldClockCityPopupZone = signal<string | null>(null);
  readonly worldClockCityPopup = computed(() => {
    const zone = this.worldClockCityPopupZone();
    return zone ? this.worldClockCards().find(clock => clock.zone === zone) ?? null : null;
  });
  readonly use24HourClock = signal(false);
  readonly selectedTimelineMinutes = signal<number | null>(null);
  readonly hoveredTimelineMinutes = signal<number | null>(null);
  readonly timelineSelectionStep = 15;
  readonly timelineSelectionMax = 1425;
  readonly timelineSelectionValue = computed(() => {
    const selected = this.selectedTimelineMinutes();
    if (selected !== null) return selected;
    return Math.min(this.timelineSelectionMax, Math.round(this.localTimeMinutes(this.nowMs()) / this.timelineSelectionStep) * this.timelineSelectionStep);
  });
  readonly timelineSelectionPercent = computed(() => this.selectedTimelineMinutes() === null
    ? null
    : (this.selectedTimelineMinutes()! / 1440) * 100);
  readonly timelineSelectionLabelPercent = computed(() => {
    const percent = this.timelineSelectionPercent();
    return percent === null ? null : Math.max(6, Math.min(94, percent));
  });
  readonly timelineHoverPercent = computed(() => {
    const hovered = this.hoveredTimelineMinutes();
    if (hovered === null || hovered === this.selectedTimelineMinutes()) return null;
    return (hovered / 1440) * 100;
  });
  readonly timelineHoverLabelPercent = computed(() => {
    const percent = this.timelineHoverPercent();
    return percent === null ? null : Math.max(6, Math.min(94, percent));
  });
  readonly timelineHoverLabel = computed(() => {
    const minutes = this.hoveredTimelineMinutes();
    if (minutes === null) return '';
    return this.formatZoneTime(this.getTimelineEpochAtMinutes(minutes), 'local', false);
  });
  readonly selectedTimelineLabel = computed(() => {
    const selectedEpoch = this.getSelectedTimelineEpoch();
    return selectedEpoch === null ? '' : this.formatZoneTime(selectedEpoch, 'local');
  });
  readonly timelineReferenceLabel = computed(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone ? `Local time · ${zone}` : 'Local time';
  });
  readonly availableWorldClockOptions = computed(() =>
    this.worldClockOptions.filter(option => !this.worldClockZones().includes(option.zone))
  );
  readonly availableWorldClockOptionGroups = computed(() => {
    const groups = new Map<string, WorldClockOption[]>();
    for (const option of this.availableWorldClockOptions()) {
      const region = option.zone.startsWith('America/') ? 'Americas'
        : option.zone.startsWith('Europe/') ? 'Europe'
          : option.zone.startsWith('Africa/') ? 'Africa'
            : option.zone.startsWith('Asia/') ? 'Asia & Middle East'
              : option.zone.startsWith('Australia/') || option.zone.startsWith('Pacific/') ? 'Asia Pacific'
                : 'Other';
      groups.set(region, [...(groups.get(region) ?? []), option]);
    }
    return [...groups].map(([label, options]) => ({ label, options }));
  });
  readonly worldClockCards = computed((): WorldClockCard[] => {
    const now = this.nowMs();
    const localDay = this.dayNumberAt(now, 'local');
    const localOffset = this.getZoneOffsetMinutesEast(now, 'local');
    const selectedEpoch = this.getSelectedTimelineEpoch();

    return this.worldClockZones().map(zone => {
      const option = this.worldClockOptions.find(item => item.zone === zone) ?? { zone, city: zone, flag:'' };
      const offset = this.formatZonePart(now, zone, 'shortOffset');
      const dayDelta = this.dayNumberAt(now, zone) - localDay;
      const hour = this.getHourAt(now, zone);
      const isDaytime = hour >= 6 && hour < 18;
      const isWorkingHours = this.isWithinWorkSchedule(now, zone);
      const isLocal = zone === 'local';
      const tzAbbr = this.getTimeZoneAbbr(now, zone);
      const relativeOffsetHours = isLocal ? 0 : this.getRelativeOffsetHours(now, zone, localOffset);
      const relativeOffset = isLocal ? 'Local time' : this.formatRelativeOffset(relativeOffsetHours);
      const timelineSegments = this.getTimelineSegments(now, zone);
      const overlapSegments = isLocal ? timelineSegments.workSegments : timelineSegments.overlapSegments;
      const overlapHours = overlapSegments.reduce((total, segment) => total + segment.end - segment.start, 0);
      const scheduleDuration = this.scheduleDurationMinutes() / 60;
      const businessOverlap = scheduleDuration === 0 ? 0 : Math.min(100, Math.round((overlapHours / scheduleDuration) * 100));
      const businessOverlapShortLabel = overlapHours === 0
        ? 'No overlap'
        : `${Number(overlapHours.toFixed(1))}h overlap`;
      const businessOverlapLabel = this.formatBusinessOverlapLabel(isLocal, overlapHours, businessOverlap);
      const workSegments = timelineSegments.workSegments;

      return {
        ...option,
        time: this.formatZoneTime(now, zone),
        timelineTime: this.formatZoneTime(now, zone, false),
        selectedTime: selectedEpoch === null ? null : this.formatZoneTime(selectedEpoch, zone, false),
        selectedDate: selectedEpoch === null ? null : this.formatZoneDate(selectedEpoch, zone, false),
        date: this.formatZoneDate(now, zone),
        offset: offset.replace(/^GMT$/, 'UTC+00:00').replace(/^GMT/, 'UTC'),
        dayLabel: dayDelta === 0 ? 'Today' : dayDelta === 1 ? 'Tomorrow' : dayDelta === -1 ? 'Yesterday' : this.formatZoneDate(now, zone),
        // Enhanced fields
        tzAbbr,
        relativeOffset,
        relativeOffsetHours,
        isDaytime,
        isWorkingHours,
        isLocal,
        businessOverlap,
        businessOverlapShortLabel,
        businessOverlapLabel,
        workSegments,
        overlapSegments: isLocal ? [] : overlapSegments,
        // Flag emoji
        flag: option.flag,
      };
    });
  });

  private getHourAt(epochMs: number, zone: string): number {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        ...(zone !== 'local' ? { timeZone: zone } : {}),
        hour: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date(epochMs));
      const hourPart = parts.find(part => part.type === 'hour');
      return hourPart ? parseInt(hourPart.value, 10) % 24 : new Date(epochMs).getHours();
    } catch {
      return new Date(epochMs).getHours();
    }
  }

  private getTimeZoneAbbr(epochMs: number, zone: string): string {
    const resolvedZone = zone === 'local'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : zone;
    const stableAbbreviations: Record<string, string> = {
      'Asia/Kolkata': 'IST',
      'Asia/Calcutta': 'IST',
      'Asia/Tokyo': 'JST',
    };
    if (stableAbbreviations[resolvedZone]) return stableAbbreviations[resolvedZone];

    try {
      // For local, use the system timezone
      const options: Intl.DateTimeFormatOptions = {
        timeZoneName: 'short',
      };
      if (zone !== 'local') {
        options.timeZone = zone;
      }
      const abbr = new Intl.DateTimeFormat('en-US', options)
        .formatToParts(new Date(epochMs))
        .find(part => part.type === 'timeZoneName')?.value;

      // Return just the abbreviation part (e.g., "EST" from "GMT-5 (EST)")
      if (abbr) {
        const match = abbr.match(/\(([A-Z]{3,4})\)/);
        if (match) return match[1];
        // Also handle formats like "EST" or "GMT+5:30"
        const simple = abbr.match(/\b([A-Z]{3,4})\b/);
        if (simple) return simple[1];
        return abbr;
      }
      return 'UTC';
    } catch {
      return 'UTC';
    }
  }

  private getZoneOffsetMinutesEast(epochMs: number, zone: string): number {
    if (zone === 'local') return -new Date(epochMs).getTimezoneOffset();

    let formatter = this.zoneOffsetFormatters.get(zone);
    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' });
      this.zoneOffsetFormatters.set(zone, formatter);
    }

    const offsetText = formatter.formatToParts(new Date(epochMs))
      .find(part => part.type === 'timeZoneName')?.value ?? 'GMT';
    const match = offsetText.match(/^(?:GMT|UTC)(?:([+-])(\d{1,2})(?::?(\d{2}))?)?$/);
    if (!match) return 0;
    const minutes = Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
    return (match[1] === '-' ? -1 : 1) * minutes;
  }

  private getRelativeOffsetHours(epochMs: number, zone: string, localOffset: number): number {
    return (this.getZoneOffsetMinutesEast(epochMs, zone) - localOffset) / 60;
  }

  private formatRelativeOffset(offsetHours: number): string {
    if (offsetHours === 0) return 'Same as local';
    const rounded = Number(offsetHours.toFixed(2));
    return `${rounded > 0 ? '+' : ''}${rounded}h from local`;
  }

  private getTimelineSegments(epochMs: number, zone: string): { workSegments: TimelineSegment[]; overlapSegments: TimelineSegment[] } {
    const localDate = this.getDatePartsAt(epochMs, 'local');
    const targetDate = this.getDatePartsAt(epochMs, zone);
    const localOffset = this.getZoneOffsetMinutesEast(epochMs, 'local');
    const targetOffset = this.getZoneOffsetMinutesEast(epochMs, zone);
    const cacheKey = [zone, localDate.year, localDate.month, localDate.day, targetDate.year, targetDate.month, targetDate.day, localOffset, targetOffset, this.workdayStart(), this.workdayEnd(), this.workdays().join(',')].join('|');
    const cached = this.timelineSegmentsCache.get(cacheKey);
    if (cached) return cached;

    const workSegments = this.getScheduleSegmentsForZone(epochMs, zone);
    const overlapSegments: TimelineSegment[] = [];
    const localSegments = this.getScheduleSegmentsForZone(epochMs, 'local');
    for (const work of workSegments) {
      // Compare target-city work intervals with the user's local work intervals
      // on the same reference-day axis, including shifts that cross midnight.
      for (const local of localSegments) {
        const start = Math.max(local.start, work.start);
        const end = Math.min(local.end, work.end);
        if (end > start) overlapSegments.push({ start, end });
      }
    }
    const result = { workSegments, overlapSegments };
    if (this.timelineSegmentsCache.size > 128) this.timelineSegmentsCache.clear();
    this.timelineSegmentsCache.set(cacheKey, result);
    return result;
  }

  private getDateTimePartsAt(epochMs: number, zone: string): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
    const key = zone === 'local' ? 'local' : zone;
    let formatter = this.zoneDateTimeFormatters.get(key);
    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-CA', {
        ...(zone !== 'local' ? { timeZone: zone } : {}),
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
      });
      this.zoneDateTimeFormatters.set(key, formatter);
    }
    const values = Object.fromEntries(formatter.formatToParts(new Date(epochMs)).map(part => [part.type, part.value]));
    return {
      year: Number(values['year']), month: Number(values['month']), day: Number(values['day']),
      hour: Number(values['hour']) % 24, minute: Number(values['minute']), second: Number(values['second']),
    };
  }

  private getDatePartsAt(epochMs: number, zone: string): { year: number; month: number; day: number } {
    const { year, month, day } = this.getDateTimePartsAt(epochMs, zone);
    return { year, month, day };
  }

  private getZonedWallTimeInstant(year: number, month: number, day: number, hour: number, zone: string, minute = 0): number {
    const wallTimeAsUtc = Date.UTC(year, month - 1, day, hour, minute);
    let instant = wallTimeAsUtc;
    // Re-evaluate after applying the offset in case the date is near a DST change.
    for (let attempt = 0; attempt < 3; attempt++) {
      instant = wallTimeAsUtc - this.getZoneOffsetMinutesEast(instant, zone) * 60_000;
    }
    return instant;
  }

  private getLocalAxisHour(instant: number, referenceInstant: number): number {
    const local = this.getDateTimePartsAt(instant, 'local');
    const reference = this.getDatePartsAt(referenceInstant, 'local');
    const dayDelta = (Date.UTC(local.year, local.month - 1, local.day) - Date.UTC(reference.year, reference.month - 1, reference.day)) / 86_400_000;
    return dayDelta * 24 + local.hour + local.minute / 60 + local.second / 3600;
  }

  private formatBusinessOverlapLabel(isLocal: boolean, overlapHours: number, overlapPct: number): string {
    if (isLocal) return 'Your local workday';
    if (overlapHours === 0) return 'No shared work hours';
    const workdayHours = this.scheduleDurationMinutes() / 60;
    if (overlapPct >= 100) return `Full workday overlap · ${this.formatHours(workdayHours)}`;
    const hours = Number(overlapHours.toFixed(2));
    return `${hours}h shared workday overlap (${overlapPct}%)`;
  }

  private scheduleStartMinutes(): number { return this.parseScheduleTime(this.workdayStart()); }
  private scheduleEndMinutes(): number { return this.parseScheduleTime(this.workdayEnd()); }
  private scheduleDurationMinutes(): number {
    const duration = (this.scheduleEndMinutes() - this.scheduleStartMinutes() + 1440) % 1440;
    return duration;
  }
  private parseScheduleTime(value: string): number {
    const match = value.match(/^(\d{2}):(\d{2})$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
  }
  private formatScheduleTime(value: string): string {
    const [hour = '00', minute = '00'] = value.split(':');
    const hourNumber = Number(hour);
    if (this.use24HourClock()) return `${hour}:${minute}`;
    const suffix = hourNumber >= 12 ? 'PM' : 'AM';
    return `${hourNumber % 12 || 12}:${minute} ${suffix}`;
  }
  private formatHours(hours: number): string { return `${Number(hours.toFixed(2))}h`; }
  private getScheduleSegmentsForZone(epochMs: number, zone: string): TimelineSegment[] {
    const targetDate = this.getDatePartsAt(epochMs, zone);
    const segments: TimelineSegment[] = [];
    if (!this.workScheduleValid()) return segments;
    for (let dayShift = -2; dayShift <= 2; dayShift++) {
      const date = new Date(Date.UTC(targetDate.year, targetDate.month - 1, targetDate.day + dayShift));
      if (!this.workdays().includes(date.getUTCDay())) continue;
      const startMinute = this.scheduleStartMinutes();
      const endMinute = this.scheduleEndMinutes();
      const endDate = new Date(date.getTime() + (endMinute <= startMinute ? 86_400_000 : 0));
      const startInstant = this.getZonedWallTimeInstant(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), Math.floor(startMinute / 60), zone, startMinute % 60);
      const endInstant = this.getZonedWallTimeInstant(endDate.getUTCFullYear(), endDate.getUTCMonth() + 1, endDate.getUTCDate(), Math.floor(endMinute / 60), zone, endMinute % 60);
      const start = Math.max(0, this.getLocalAxisHour(startInstant, epochMs));
      const end = Math.min(24, this.getLocalAxisHour(endInstant, epochMs));
      if (end > start) segments.push({ start, end });
    }
    return segments;
  }
  private isWithinWorkSchedule(epochMs: number, zone: string): boolean {
    if (!this.workScheduleValid()) return false;
    const parts = this.getDateTimePartsAt(epochMs, zone);
    const minuteOfDay = parts.hour * 60 + parts.minute;
    const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
    const start = this.scheduleStartMinutes();
    const end = this.scheduleEndMinutes();
    if (end > start) return this.workdays().includes(weekday) && minuteOfDay >= start && minuteOfDay < end;
    if (minuteOfDay >= start) return this.workdays().includes(weekday);
    const priorDay = new Date(Date.UTC(parts.year, parts.month - 1, parts.day - 1)).getUTCDay();
    return minuteOfDay < end && this.workdays().includes(priorDay);
  }
  toggleWorkday(day: number): void {
    this.workdays.update(days => days.includes(day) ? days.filter(value => value !== day) : [...days, day].sort((a, b) => a - b));
    this.persistWorkSchedule();
    this.timelineSegmentsCache.clear();
  }
  toggleWorkSchedule(): void { this.workScheduleOpen.update(open => !open); }
  applyWorkSchedulePreset(preset: 'standard' | 'night'): void {
    const schedule = preset === 'standard'
      ? { start: '09:00', end: '17:00' }
      : { start: '22:00', end: '06:00' };
    this.workdayStart.set(schedule.start);
    this.workdayEnd.set(schedule.end);
    this.workdays.set([1, 2, 3, 4, 5]);
    this.persistWorkSchedule();
    this.timelineSegmentsCache.clear();
  }
  resetWorkSchedule(): void { this.applyWorkSchedulePreset('standard'); }
  updateWorkdayTime(edge: 'start' | 'end', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return;
    (edge === 'start' ? this.workdayStart : this.workdayEnd).set(value);
    this.persistWorkSchedule();
    this.timelineSegmentsCache.clear();
  }
  private persistWorkSchedule(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem('timestamp-world-clock-work-schedule-v1', JSON.stringify({ start: this.workdayStart(), end: this.workdayEnd(), days: this.workdays() }));
    } catch { /* Storage may be disabled; keep the setting for this session. */ }
  }
  private loadWorkSchedule(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const saved = JSON.parse(localStorage.getItem('timestamp-world-clock-work-schedule-v1') ?? 'null') as { start?: string; end?: string; days?: unknown } | null;
      if (!saved) return;
      if (saved.start && /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.start)) this.workdayStart.set(saved.start);
      if (saved.end && /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.end)) this.workdayEnd.set(saved.end);
      if (Array.isArray(saved.days)) this.workdays.set([...new Set(saved.days.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6))]);
    } catch { /* Ignore invalid or unavailable saved settings. */ }
  }
  readonly timelineHoursFull = computed(() => [0, 3, 6, 9, 12, 15, 18, 21, 24]);

  localTimePercent(epochMs: number): number {
    const now = new Date(epochMs);
    return ((now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000) / 86400) * 100;
  }

  private localTimeMinutes(epochMs: number): number {
    const date = new Date(epochMs);
    return date.getHours() * 60 + date.getMinutes();
  }

  private getSelectedTimelineEpoch(): number | null {
    const minutes = this.selectedTimelineMinutes();
    if (minutes === null) return null;
    return this.getTimelineEpochAtMinutes(minutes);
  }

  private getTimelineEpochAtMinutes(minutes: number): number {
    const today = new Date(this.nowMs());
    return new Date(today.getFullYear(), today.getMonth(), today.getDate(), Math.floor(minutes / 60), minutes % 60).getTime();
  }

  selectTimelineTime(event: MouseEvent): void {
    const target = this.getTimelinePointerTarget(event);
    if (!target) return;
    const bounds = target.getBoundingClientRect();
    if (!bounds.width) return;
    this.selectedTimelineMinutes.set(this.getTimelineMinutesAt(event.clientX, bounds.left, bounds.width));
    this.clearTimelinePreview();
  }

  private queueTimelinePreview(event: PointerEvent): void {
    const target = this.getTimelinePointerTarget(event);
    if (!target) return;
    this.timelinePreviewX = event.clientX;
    this.timelinePreviewTarget = target;
    if (this.timelinePreviewFrame !== null || typeof requestAnimationFrame === 'undefined') return;

    this.timelinePreviewFrame = requestAnimationFrame(() => {
      this.timelinePreviewFrame = null;
      const currentTarget = this.timelinePreviewTarget;
      const clientX = this.timelinePreviewX;
      if (!currentTarget || clientX === null || !currentTarget.isConnected) return;
      const bounds = currentTarget.getBoundingClientRect();
      if (!bounds.width) return;
      const minutes = this.getTimelineMinutesAt(clientX, bounds.left, bounds.width);
      if (minutes !== this.hoveredTimelineMinutes()) {
        this.ngZone.run(() => this.hoveredTimelineMinutes.set(minutes));
      }
    });
  }

  private getTimelinePointerTarget(event: Event): HTMLElement | null {
    const eventTarget = event.target;
    return eventTarget instanceof HTMLElement
      ? eventTarget.closest<HTMLElement>('.wc-timeline-axis, .wc-timeline-track')
      : null;
  }

  clearTimelinePreview(): void {
    this.cancelTimelinePreviewFrame();
    this.timelinePreviewX = null;
    this.timelinePreviewTarget = null;
    this.hoveredTimelineMinutes.set(null);
  }

  private cancelTimelinePreviewFrame(): void {
    if (this.timelinePreviewFrame === null || typeof cancelAnimationFrame === 'undefined') return;
    cancelAnimationFrame(this.timelinePreviewFrame);
    this.timelinePreviewFrame = null;
  }

  private getTimelineMinutesAt(clientX: number, left: number, width: number): number {
    const position = Math.max(0, Math.min(1, (clientX - left) / width));
    const minute = Math.round((position * 1439) / this.timelineSelectionStep) * this.timelineSelectionStep;
    return Math.min(this.timelineSelectionMax, minute);
  }

  onTimelineSelectionKeydown(event: KeyboardEvent): void {
    const current = this.timelineSelectionValue();
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = current - this.timelineSelectionStep;
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        next = current + this.timelineSelectionStep;
        break;
      case 'PageDown':
        next = current - 60;
        break;
      case 'PageUp':
        next = current + 60;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = this.timelineSelectionMax;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.selectedTimelineMinutes.set(Math.max(0, Math.min(this.timelineSelectionMax, next)));
  }

  clearTimelineSelection(): void {
    this.selectedTimelineMinutes.set(null);
  }

  readonly timeZones = [
    { value: 'local', label: 'Local' },
    { value: 'UTC', label: 'UTC' },
    { value: 'Asia/Kolkata', label: 'IST (Asia/Kolkata)' },
    { value: 'America/New_York', label: 'EST/EDT (New York)' },
    { value: 'America/Los_Angeles', label: 'PST/PDT (Los Angeles)' },
    { value: 'Europe/London', label: 'GMT/BST (London)' },
    { value: 'Asia/Singapore', label: 'SGT (Singapore)' },
    { value: 'Asia/Tokyo', label: 'JST (Tokyo)' },
    { value: 'custom', label: 'Custom IANA...' },
  ];

  readonly offsets = [
    { label: '-1d', deltaSec: -86400 },
    { label: '-1h', deltaSec: -3600 },
    { label: '+1h', deltaSec: 3600 },
    { label: '+1d', deltaSec: 86400 },
    { label: '+7d', deltaSec: 604800 },
  ];

  readonly units: { value: TimestampUnit; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 's',    label: 'Seconds (s)' },
    { value: 'ms',   label: 'Millis (ms)' },
    { value: 'us',   label: 'Micros (µs)' },
    { value: 'ns',   label: 'Nanos (ns)' },
  ];

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const host = this.elementRef.nativeElement;
      const onPointerMove = (event: PointerEvent) => this.queueTimelinePreview(event);
      this.ngZone.runOutsideAngular(() => host.addEventListener('pointermove', onPointerMove, { passive: true }));
      destroyRef.onDestroy(() => {
        host.removeEventListener('pointermove', onPointerMove);
        this.cancelTimelinePreviewFrame();
      });
    });
    if (typeof window !== 'undefined') {
      const id = setInterval(() => {
        if (!this.paused()) this.nowMs.set(Date.now());
      }, 1000);
      destroyRef.onDestroy(() => {
        clearInterval(id);
        this.detachDialogFocusTrap();
      });
    }
  }

  ngOnInit(): void {
    this.loadWorkSchedule();
    const incoming = this.handoff?.consume('timestamp');
    const sharedState = readShareState<{ tsInput?: string; dateInput?: string; timeZone?: string }>();
    if (sharedState?.timeZone) this.timeZone.set(sharedState.timeZone);
    if (sharedState?.dateInput) {
      this.dateInput.set(sharedState.dateInput);
      this.convertDate();
    }
    const raw = incoming ?? sharedState?.tsInput;
    if (raw) {
      const trimmed = raw.trim();
      if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
        this.tsInput.set(trimmed);
        this.convertTimestamp();
      } else {
        this.dateInput.set(trimmed);
        this.convertDate();
      }
    }
  }

  nowSeconds(): number {
    return Math.floor(this.nowMs() / 1000);
  }

  nowIso(): string {
    return new Date(this.nowMs()).toISOString();
  }

  togglePause(): void {
    this.paused.set(!this.paused());
  }

  loadExample(): void {
    this.loadTimestampExample();
    this.loadDateExample();
    this.diffA.set('2026-01-15T10:00:00.000Z');
    this.diffB.set('2026-01-16T14:45:30.000Z');
  }

  loadTimestampExample(): void {
    this.unit.set('auto');
    this.tsInput.set('1736937000');
    this.convertTimestamp();
  }

  loadDateExample(): void {
    this.dateInput.set('2026-01-15T10:30:00.000Z');
    this.convertDate();
  }

  useNow(): void {
    const now = Date.now();
    this.nowMs.set(now);
    const secStr = String(Math.floor(now / 1000));
    const isoStr = new Date(now).toISOString();
    this.tsInput.set(secStr);
    this.dateInput.set(isoStr);
    this.convertTimestamp();
    this.convertDate();
  }

  onTsInput(e: Event): void {
    this.tsInput.set((e.target as HTMLInputElement).value);
    this.convertTimestamp();
  }

  onTimeZoneChange(e: Event): void {
    this.timeZone.set((e.target as HTMLSelectElement).value);
  }

  onCustomZoneInput(e: Event): void {
    this.customTimeZone.set((e.target as HTMLInputElement).value);
  }

  onWorldClockSelection(e: Event): void {
    this.worldClockSelection.set((e.target as HTMLSelectElement).value);
  }

  addWorldClock(): void {
    const zone = this.worldClockSelection();
    if (!zone || this.worldClockZones().includes(zone)) return;
    this.worldClockZones.update(zones => [...zones, zone]);
    this.worldClockSelection.set('');
  }

  openWorldClockWidgetPopup(): void {
    this.worldClockWidgetPopupOpen.set(true);
    this.attachDialogFocusTrap();
  }

  closeWorldClockWidgetPopup(): void {
    this.worldClockWidgetPopupOpen.set(false);
    this.detachDialogFocusTrap();
  }

  openWorldClockCityPopup(zone: string): void {
    this.worldClockCityPopupZone.set(zone);
    this.attachDialogFocusTrap();
  }

  closeWorldClockCityPopup(): void {
    this.worldClockCityPopupZone.set(null);
    this.detachDialogFocusTrap();
  }

  /**
   * Keeps Tab focus inside the currently open aria-modal dialog while it
   * exists — `aria-modal="true"` promises assistive tech that background
   * content is inert, so background controls must not be tabbable.
   */
  private attachDialogFocusTrap(): void {
    const dialog = this.document.querySelector<HTMLElement>(
      '.wc-widget-dialog, .wc-city-dialog'
    );
    if (!dialog) return;

    const focusables = (): HTMLElement[] =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter(el => !el.hasAttribute('disabled') && el.offsetParent !== null);

    this.dialogKeydownHandler = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = this.document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    this.document.addEventListener('keydown', this.dialogKeydownHandler, true);
  }

  private detachDialogFocusTrap(): void {
    if (this.dialogKeydownHandler) {
      this.document.removeEventListener('keydown', this.dialogKeydownHandler, true);
      this.dialogKeydownHandler = null;
    }
  }

  removeWorldClock(zone: string): void {
    if (zone === 'local') return;
    if (this.worldClockCityPopupZone() === zone) this.closeWorldClockCityPopup();
    this.worldClockZones.update(zones => zones.filter(item => item !== zone));
  }

  formatZoneTime(epochMs: number, zone: string, includeSeconds = true): string {
    try {
      return new Intl.DateTimeFormat(undefined, {
        ...(zone !== 'local' ? { timeZone: zone } : {}),
        hour: this.use24HourClock() ? '2-digit' : 'numeric',
        minute: '2-digit', ...(includeSeconds ? { second: '2-digit' } : {}),
        ...(this.use24HourClock() ? { hourCycle: 'h23' as const } : { hour12: true }),
      }).format(new Date(epochMs));
    } catch {
      return new Date(epochMs).toLocaleTimeString();
    }
  }

  private formatZoneDate(epochMs: number, zone: string, includeYear = true): string {
    try {
      return new Intl.DateTimeFormat(undefined, {
        ...(zone !== 'local' ? { timeZone: zone } : {}),
        weekday: 'short', month: 'short', day: 'numeric', ...(includeYear ? { year: 'numeric' as const } : {}),
      }).format(new Date(epochMs));
    } catch {
      return new Date(epochMs).toLocaleDateString();
    }
  }

  private formatZonePart(epochMs: number, zone: string, timeZoneName: 'shortOffset'): string {
    try {
      return new Intl.DateTimeFormat(undefined, {
        ...(zone !== 'local' ? { timeZone: zone } : {}),
        timeZoneName,
      }).formatToParts(new Date(epochMs)).find(part => part.type === 'timeZoneName')?.value ?? 'UTC';
    } catch {
      return 'UTC';
    }
  }

  private dayNumberAt(epochMs: number, zone: string): number {
    const parts = new Intl.DateTimeFormat('en-US', {
      ...(zone !== 'local' ? { timeZone: zone } : {}),
      year: 'numeric', month: 'numeric', day: 'numeric',
    }).formatToParts(new Date(epochMs));
    const value = (type: string) => Number(parts.find(part => part.type === type)?.value ?? 0);
    return Date.UTC(value('year'), value('month') - 1, value('day')) / 86_400_000;
  }

  effectiveZone(): string {
    const tz = this.timeZone();
    if (tz === 'custom') return this.customTimeZone().trim() || 'UTC';
    return tz;
  }

  formatInSelectedZone(epochMs: number): string {
    const tz = this.effectiveZone();
    try {
      return new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeStyle: 'long',
        ...(tz !== 'local' ? { timeZone: tz } : {}),
      }).format(new Date(epochMs));
    } catch {
      return new Date(epochMs).toLocaleString();
    }
  }

  sqlUtc(epochMs: number): string {
    return toSqlTimestampUtc(epochMs);
  }

  dotnetTicks(epochMs: number): string {
    return toDotNetTicks(epochMs);
  }

  onDiffA(e: Event): void {
    this.diffA.set((e.target as HTMLInputElement).value);
  }

  onDiffB(e: Event): void {
    this.diffB.set((e.target as HTMLInputElement).value);
  }

  swapDiff(): void {
    const a = this.diffA();
    this.diffA.set(this.diffB());
    this.diffB.set(a);
  }

  setDiffNow(which: 'a' | 'b'): void {
    const iso = new Date().toISOString();
    if (which === 'a') this.diffA.set(iso);
    else this.diffB.set(iso);
  }

  applyOffset(deltaSec: number): void {
    const cur = this.tsResult()?.epochMs ?? this.nowMs();
    const nextMs = cur + deltaSec * 1000;
    const u = this.tsResult()?.detectedUnit ?? (this.unit() === 'auto' ? 's' : this.unit());
    let nextVal: number;
    if (u === 'ms') nextVal = Math.round(nextMs);
    else if (u === 'us') nextVal = Math.round(nextMs * 1000);
    else if (u === 'ns') nextVal = Math.round(nextMs * 1_000_000);
    else nextVal = Math.floor(nextMs / 1000);
    this.tsInput.set(String(nextVal));
    this.convertTimestamp();
  }

  clearTs(): void {
    this.tsInput.set('');
    this.tsResult.set(null);
    this.tsError.set('');
  }

  clearDate(): void {
    this.dateInput.set('');
    this.dateResult.set(null);
    this.dateError.set('');
  }

  setUnit(u: TimestampUnit): void {
    this.unit.set(u);
    this.convertTimestamp();
  }

  onDateInput(e: Event): void {
    this.dateInput.set((e.target as HTMLInputElement).value);
    this.convertDate();
  }

  onDatePickerChange(e: Event): void {
    const val = (e.target as HTMLInputElement).value;
    if (!val) return;
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      this.dateInput.set(d.toISOString());
      this.convertDate();
    }
  }

  localDateTimeValue(): string {
    const res = this.dateResult();
    return res ? toLocalInputValue(new Date(res.epochMs)) : toLocalInputValue(new Date());
  }

  async copyValue(key: string, value: string | number): Promise<void> {
    if (await copyToClipboard(String(value))) {
      this.copiedKey.set(key);
      setTimeout(() => this.copiedKey.set(''), 1800);
    }
  }

  private convertTimestamp(): void {
    const raw = this.tsInput();
    if (!raw.trim()) {
      this.tsResult.set(null);
      this.tsError.set('');
      return;
    }
    try {
      this.tsResult.set(parseTimestampInput(raw, this.unit(), this.nowMs()));
      this.tsError.set('');
    } catch (e: unknown) {
      this.tsError.set(e instanceof Error ? e.message : 'Invalid timestamp');
      this.tsResult.set(null);
    }
  }

  private convertDate(): void {
    const raw = this.dateInput();
    if (!raw.trim()) {
      this.dateResult.set(null);
      this.dateError.set('');
      return;
    }
    try {
      this.dateResult.set(parseDateStringInput(raw, this.nowMs()));
      this.dateError.set('');
    } catch (e: unknown) {
      this.dateError.set(e instanceof Error ? e.message : 'Invalid date');
      this.dateResult.set(null);
    }
  }
}
