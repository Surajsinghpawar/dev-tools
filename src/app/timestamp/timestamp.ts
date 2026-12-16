import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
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
}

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
  private readonly handoff = inject(ToolHandoffService, { optional: true });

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
    { zone: 'local', city: 'Local time' },
    { zone: 'UTC', city: 'UTC' },
    { zone: 'America/Los_Angeles', city: 'Los Angeles' },
    { zone: 'America/Denver', city: 'Denver' },
    { zone: 'America/Chicago', city: 'Chicago' },
    { zone: 'America/New_York', city: 'New York' },
    { zone: 'America/Sao_Paulo', city: 'São Paulo' },
    { zone: 'Europe/London', city: 'London' },
    { zone: 'Europe/Berlin', city: 'Berlin' },
    { zone: 'Africa/Johannesburg', city: 'Johannesburg' },
    { zone: 'Asia/Dubai', city: 'Dubai' },
    { zone: 'Asia/Kolkata', city: 'Kolkata' },
    { zone: 'Asia/Singapore', city: 'Singapore' },
    { zone: 'Asia/Tokyo', city: 'Tokyo' },
    { zone: 'Australia/Sydney', city: 'Sydney' },
  ];
  readonly worldClockZones = signal<string[]>(['local', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo']);
  readonly worldClockSelection = signal('');
  readonly availableWorldClockOptions = computed(() =>
    this.worldClockOptions.filter(option => !this.worldClockZones().includes(option.zone))
  );
  readonly worldClockCards = computed(() => {
    const now = this.nowMs();
    const localDay = this.dayNumberAt(now, 'local');
    return this.worldClockZones().map(zone => {
      const option = this.worldClockOptions.find(item => item.zone === zone) ?? { zone, city: zone };
      const offset = this.formatZonePart(now, zone, 'shortOffset');
      const dayDelta = this.dayNumberAt(now, zone) - localDay;
      return {
        ...option,
        time: this.formatZoneTime(now, zone),
        date: this.formatZoneDate(now, zone),
        offset: offset.replace(/^GMT$/, 'UTC+00:00').replace(/^GMT/, 'UTC'),
        dayLabel: dayDelta === 0 ? 'Today' : dayDelta === 1 ? 'Tomorrow' : dayDelta === -1 ? 'Yesterday' : this.formatZoneDate(now, zone),
      };
    });
  });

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
    if (typeof window !== 'undefined') {
      const id = setInterval(() => {
        if (!this.paused()) this.nowMs.set(Date.now());
      }, 1000);
      destroyRef.onDestroy(() => clearInterval(id));
    }
  }

  ngOnInit(): void {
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

  removeWorldClock(zone: string): void {
    if (zone === 'local') return;
    this.worldClockZones.update(zones => zones.filter(item => item !== zone));
  }

  private formatZoneTime(epochMs: number, zone: string): string {
    try {
      return new Intl.DateTimeFormat(undefined, {
        ...(zone !== 'local' ? { timeZone: zone } : {}),
        hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true,
      }).format(new Date(epochMs));
    } catch {
      return new Date(epochMs).toLocaleTimeString();
    }
  }

  private formatZoneDate(epochMs: number, zone: string): string {
    try {
      return new Intl.DateTimeFormat(undefined, {
        ...(zone !== 'local' ? { timeZone: zone } : {}),
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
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
