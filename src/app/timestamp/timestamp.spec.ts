import { DOCUMENT } from '@angular/common';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimestampTool } from './timestamp';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}

describe('TimestampTool', () => {
  let fixture: ComponentFixture<TimestampTool> | null = null;
  let component: TimestampTool;
  let doc: Document;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TimestampTool],
      providers: [provideRouter([{ path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    doc = TestBed.inject(DOCUMENT);
    fixture = TestBed.createComponent(TimestampTool);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = null;
    vi.restoreAllMocks();
  });

  it('D3: traps Tab and Shift+Tab focus inside widget dialog and pulls escaped focus back', () => {
    component.openWorldClockWidgetPopup();
    fixture!.detectChanges();

    const dialog = doc.querySelector('.wc-widget-dialog') as HTMLElement | null;
    expect(dialog).toBeTruthy();

    const firstBtn = dialog!.querySelector('.wc-widget-dialog-close') as HTMLButtonElement;
    expect(firstBtn).toBeTruthy();

    const secondBtn = doc.createElement('button');
    secondBtn.type = 'button';
    secondBtn.textContent = 'Second control';
    dialog!.appendChild(secondBtn);

    const outsideBtn = doc.createElement('button');
    outsideBtn.type = 'button';
    outsideBtn.textContent = 'Outside control';
    doc.body.appendChild(outsideBtn);

    try {
      // Tab from last focusable wraps to first
      secondBtn.focus();
      expect(doc.activeElement).toBe(secondBtn);
      const tabFromLast = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      doc.dispatchEvent(tabFromLast);
      expect(tabFromLast.defaultPrevented).toBe(true);
      expect(doc.activeElement).toBe(firstBtn);

      // Shift+Tab from first focusable wraps to last
      const shiftTabFromFirst = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      doc.dispatchEvent(shiftTabFromFirst);
      expect(shiftTabFromFirst.defaultPrevented).toBe(true);
      expect(doc.activeElement).toBe(secondBtn);

      // Focus escaped outside dialog is pulled back inside
      outsideBtn.focus();
      expect(doc.activeElement).toBe(outsideBtn);
      const escapedTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      doc.dispatchEvent(escapedTab);
      expect(escapedTab.defaultPrevented).toBe(true);
      expect(doc.activeElement).toBe(firstBtn);
    } finally {
      outsideBtn.remove();
      secondBtn.remove();
    }
  });

  it('D3: detaches prior capture keydown listener before re-attaching when switching dialogs', () => {
    const addSpy = vi.spyOn(doc, 'addEventListener');
    const removeSpy = vi.spyOn(doc, 'removeEventListener');
    const countKeydown = (calls: unknown[][]) =>
      calls.filter(args => args[0] === 'keydown' && args[2] === true).length;

    component.openWorldClockWidgetPopup();
    fixture!.detectChanges();
    expect(doc.querySelector('.wc-widget-dialog')).toBeTruthy();
    expect(countKeydown(addSpy.mock.calls)).toBe(1);
    expect(countKeydown(removeSpy.mock.calls)).toBe(0);

    // Switch directly to city popup without closing widget popup first
    component.openWorldClockCityPopup('Europe/London');
    expect(countKeydown(removeSpy.mock.calls)).toBe(1);

    fixture!.detectChanges();
    expect(doc.querySelector('.wc-city-dialog')).toBeTruthy();
    expect(countKeydown(addSpy.mock.calls)).toBe(2);
    expect(countKeydown(removeSpy.mock.calls)).toBe(1);

    component.closeWorldClockCityPopup();
    expect(countKeydown(removeSpy.mock.calls)).toBe(2);
  });

  it('D3: removes capture keydown listener on close so subsequent Tab events are not prevented', () => {
    component.openWorldClockWidgetPopup();
    fixture!.detectChanges();
    expect(doc.querySelector('.wc-widget-dialog')).toBeTruthy();

    component.closeWorldClockWidgetPopup();
    fixture!.detectChanges();
    expect(doc.querySelector('.wc-widget-dialog')).toBeNull();

    const tabAfterWidgetClose = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    doc.dispatchEvent(tabAfterWidgetClose);
    expect(tabAfterWidgetClose.defaultPrevented).toBe(false);

    component.openWorldClockCityPopup('Europe/London');
    fixture!.detectChanges();
    expect(doc.querySelector('.wc-city-dialog')).toBeTruthy();

    component.closeWorldClockCityPopup();
    fixture!.detectChanges();
    expect(doc.querySelector('.wc-city-dialog')).toBeNull();

    const tabAfterCityClose = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    doc.dispatchEvent(tabAfterCityClose);
    expect(tabAfterCityClose.defaultPrevented).toBe(false);
  });

  it('D3: cleans up active listener and pending render on component destroy', () => {
    const removeSpy = vi.spyOn(doc, 'removeEventListener');
    const countKeydown = (calls: unknown[][]) =>
      calls.filter(args => args[0] === 'keydown' && args[2] === true).length;

    component.openWorldClockWidgetPopup();
    fixture!.detectChanges();
    expect(doc.querySelector('.wc-widget-dialog')).toBeTruthy();

    fixture!.destroy();
    fixture = null;

    expect(countKeydown(removeSpy.mock.calls)).toBe(1);
    const tabAfterDestroy = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    doc.dispatchEvent(tabAfterDestroy);
    expect(tabAfterDestroy.defaultPrevented).toBe(false);
  });

  it('TS-07: computes worldClockCards with time, UTC offset, daytime/working-hours flags, and local flag', () => {
    const cards = component.worldClockCards();
    expect(cards.length).toBeGreaterThanOrEqual(5);

    const localCard = cards.find(card => card.zone === 'local');
    expect(localCard).toBeTruthy();
    expect(localCard!.isLocal).toBe(true);

    for (const card of cards) {
      expect(card.time.trim().length).toBeGreaterThan(0);
      expect(card.offset.startsWith('UTC')).toBe(true);
      expect(typeof card.isDaytime).toBe('boolean');
      expect(typeof card.isWorkingHours).toBe('boolean');
      if (card.zone !== 'local') {
        expect(card.isLocal).toBe(false);
      }
    }
  });

  it('TS-08: exposes 33 worldClockOptions and supports adding/removing zones while protecting local', () => {
    expect(component.worldClockOptions).toHaveLength(33);
    const zones = component.worldClockOptions.map(opt => opt.zone);
    expect(zones).toContain('local');
    expect(zones).toContain('UTC');
    expect(zones).toContain('Pacific/Auckland');

    expect(component.worldClockZones()).not.toContain('Pacific/Auckland');
    component.worldClockSelection.set('Pacific/Auckland');
    component.addWorldClock();
    expect(component.worldClockZones()).toContain('Pacific/Auckland');
    expect(component.worldClockSelection()).toBe('');

    component.removeWorldClock('local');
    expect(component.worldClockZones()).toContain('local');

    component.removeWorldClock('Pacific/Auckland');
    expect(component.worldClockZones()).not.toContain('Pacific/Auckland');
  });

  it('TS-09: formats epoch timestamps in local and selected UTC timezones', () => {
    component.timeZone.set('local');
    const localFormatted = component.formatInSelectedZone(1700000000_000);
    expect(localFormatted.trim().length).toBeGreaterThan(0);
    expect(localFormatted).toContain('2023');

    component.timeZone.set('UTC');
    const utcFormatted = component.formatInSelectedZone(1700000000_000);
    expect(utcFormatted).toContain('Nov 14, 2023');
  });

  it('TS-11 / D-01: deduplicates default and case-variant custom timezones without NG0955 and rejects invalid zones', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const freshFixture = TestBed.createComponent(TimestampTool);
    try {
      freshFixture.detectChanges();
      const freshComponent = freshFixture.componentInstance;

      const allLogged = [...errorSpy.mock.calls, ...warnSpy.mock.calls]
        .flat()
        .map(item => String(item))
        .join('\n');
      expect(allLogged).not.toContain('NG0955');

      // Default customTimeZone ('Europe/Berlin') matches predefined entry once
      expect(freshComponent.availableWorldClockOptions().filter(o => o.zone === 'Europe/Berlin')).toHaveLength(1);

      // Case variant canonicalizes and still appears once
      freshComponent.customTimeZone.set('europe/berlin');
      freshFixture.detectChanges();
      expect(freshComponent.availableWorldClockOptions().filter(o => o.zone.toLowerCase() === 'europe/berlin')).toHaveLength(1);

      // Non-predefined valid IANA zone appears exactly once
      freshComponent.customTimeZone.set('Pacific/Fiji');
      freshFixture.detectChanges();
      expect(freshComponent.availableWorldClockOptions().filter(o => o.zone === 'Pacific/Fiji')).toHaveLength(1);

      // Invalid custom zone is rejected cleanly
      freshComponent.timeZone.set('custom');
      freshComponent.customTimeZone.set('Not/A_Zone');
      freshFixture.detectChanges();
      expect(freshComponent.customZoneValid()).toBe(false);
      expect(freshComponent.effectiveZone()).toBe('UTC');
      expect(freshComponent.availableWorldClockOptions().some(o => o.zone === 'Not/A_Zone')).toBe(false);
    } finally {
      freshFixture.destroy();
    }
  });

  it('D-04: parseScheduleTime accepts H:MM and never throws on malformed or out-of-range times inside computed signals', () => {
    // Single-digit hour accepted
    component.workdayStart.set('9:00');
    component.workdayEnd.set('17:00');
    fixture!.detectChanges();
    expect(component.workScheduleValid()).toBe(true);

    // Invalid / out-of-range values never throw and mark schedule invalid
    for (const invalid of ['25:99', 'bad', '']) {
      component.workdayStart.set(invalid);
      component.workdayEnd.set('17:00');
      expect(() => {
        component.workScheduleValid();
        component.workScheduleSummary();
        component.worldClockCards();
      }).not.toThrow();
      expect(component.workScheduleValid()).toBe(false);
    }
  });

  it('TS-15 / D-08: exposes temporalSupport engine status and renders matching label in UI', () => {
    expect(['native-temporal', 'intl-fallback']).toContain(component.temporalSupport.engine);
    const expectedLabel = component.temporalSupport.isNative ? 'Temporal' : 'Intl/Date';
    expect(component.temporalSupport.label).toBe(expectedLabel);
    expect(fixture!.nativeElement.textContent).toContain(expectedLabel);
  });

  it('TS-12 / D-06: renders DST transition badges across Cards, Compact, and Timeline views and omits on normal days', () => {
    const cases: { iso: string; zone: string; label: string }[] = [
      { iso: '2026-03-08T12:00:00.000Z', zone: 'America/New_York', label: 'DST +1h' },
      { iso: '2026-11-01T12:00:00.000Z', zone: 'America/New_York', label: 'DST -1h' },
      { iso: '2026-03-29T12:00:00.000Z', zone: 'Europe/London', label: 'DST +1h' },
      { iso: '2026-10-25T12:00:00.000Z', zone: 'Europe/London', label: 'DST -1h' },
    ];

    for (const c of cases) {
      component.nowMs.set(Date.parse(c.iso));
      const card = component.worldClockCards().find(item => item.zone === c.zone);
      expect(card?.dstBadge?.label).toBe(c.label);

      for (const mode of ['cards', 'compact', 'timeline'] as const) {
        component.worldClockViewMode.set(mode);
        fixture!.detectChanges();
        const badges = Array.from(fixture!.nativeElement.querySelectorAll('.wc-badge-dst')) as HTMLElement[];
        expect(badges.some(el => el.textContent?.trim() === c.label)).toBe(true);
      }
    }

    // Non-transition day renders zero DST badges in all three views
    component.nowMs.set(Date.parse('2026-01-15T12:00:00.000Z'));
    for (const mode of ['cards', 'compact', 'timeline'] as const) {
      component.worldClockViewMode.set(mode);
      fixture!.detectChanges();
      expect(fixture!.nativeElement.querySelectorAll('.wc-badge-dst')).toHaveLength(0);
    }
  });

  it('TS-12 / D-06: clamps timeline edge minutes and classifies selected timeline DST status', () => {
    const getEpoch = (component as unknown as { getTimelineEpochAtMinutes(minutes: number): number }).getTimelineEpochAtMinutes.bind(component);
    for (const raw of [Number.NaN, -10, 0, 1425, 2000]) {
      const epoch = getEpoch(raw);
      expect(Number.isFinite(epoch)).toBe(true);
    }

    // Boundary selectedTimelineMinutes values produce valid labels
    component.selectedTimelineMinutes.set(0);
    expect(component.selectedTimelineLabel().trim().length).toBeGreaterThan(0);
    component.selectedTimelineMinutes.set(1425);
    expect(component.selectedTimelineLabel().trim().length).toBeGreaterThan(0);

    // Direct coverage of getSelectedTimelineDstStatus()
    component.selectedTimelineMinutes.set(null);
    expect(component.getSelectedTimelineDstStatus()).toBe('normal');

    component.nowMs.set(Date.parse('2026-03-08T12:00:00.000Z'));
    component.selectedTimelineMinutes.set(150); // 02:30 skipped in America/New_York
    expect(component.getSelectedTimelineDstStatus('America/New_York')).toBe('skipped');

    component.nowMs.set(Date.parse('2026-03-29T12:00:00.000Z'));
    component.selectedTimelineMinutes.set(90); // 01:30 skipped in Europe/London
    expect(component.getSelectedTimelineDstStatus('Europe/London')).toBe('skipped');

    component.nowMs.set(Date.parse('2026-11-01T12:00:00.000Z'));
    component.selectedTimelineMinutes.set(90); // 01:30 ambiguous in America/New_York
    expect(component.getSelectedTimelineDstStatus('America/New_York')).toBe('ambiguous');

    component.nowMs.set(Date.parse('2026-10-25T12:00:00.000Z'));
    component.selectedTimelineMinutes.set(90); // 01:30 ambiguous in Europe/London
    expect(component.getSelectedTimelineDstStatus('Europe/London')).toBe('ambiguous');

    component.nowMs.set(Date.parse('2026-01-15T12:00:00.000Z'));
    component.selectedTimelineMinutes.set(600); // 10:00 normal
    expect(component.getSelectedTimelineDstStatus('America/New_York')).toBe('normal');
    expect(['normal', 'skipped', 'ambiguous']).toContain(component.getSelectedTimelineDstStatus());
  });

  it('TS-14 / D-07: preserves local empty overlapSegments and bounded overlap stats across standard, night, and non-standard schedules', () => {
    component.nowMs.set(Date.parse('2026-01-15T12:00:00.000Z'));

    const assertCardsValid = () => {
      const cards = component.worldClockCards();
      const localCard = cards.find(card => card.isLocal);
      expect(localCard).toBeTruthy();
      expect(localCard!.overlapSegments).toEqual([]);
      expect(localCard!.businessOverlapLabel).toBe('Your local workday');
      for (const card of cards) {
        expect(card.businessOverlap).toBeGreaterThanOrEqual(0);
        expect(card.businessOverlap).toBeLessThanOrEqual(100);
        expect(card.businessOverlapLabel.trim().length).toBeGreaterThan(0);
      }
    };

    component.applyWorkSchedulePreset('standard');
    assertCardsValid();

    component.applyWorkSchedulePreset('night');
    assertCardsValid();

    component.workdays.set([0, 1, 2, 3, 4]);
    assertCardsValid();
  });
});
