import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app';
import { JsonCsvXml } from '../json-csv-xml/json-csv-xml';
import { ToolsHubComponent } from '../tools-hub/tools-hub';
import { AppPreferencesService } from './app-preferences';
import { EditorPanelComponent } from './editor-panel';
import { formatJsonError } from './text-metrics.util';
import { ESSENTIAL_TOOL_PATHS } from './tool-catalog';
import { ToolShellComponent } from './tool-shell';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}

describe('General User Experience Improvements', () => {
  beforeEach(() => {
    try {
      window.localStorage.clear();
    } catch {
      // Ignore unavailable storage
    }
  });

  it('defaults to non-hijacking global paste banner and allows 1-click navigation to detected tool', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([{ path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    const prefs = TestBed.inject(AppPreferencesService);
    expect(prefs.autoOpenOnGlobalPaste()).toBe(false);
    expect(prefs.firstVisitGuide()).toBe(true);
    expect(prefs.experienceMode()).toBe('all');

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate');

    const pasteEvt = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(pasteEvt, 'clipboardData', {
      value: { getData: () => '{"hello":"world"}' },
    });
    window.document.dispatchEvent(pasteEvt);
    fixture.detectChanges();

    // Does NOT hijack route immediately
    expect(navSpy).not.toHaveBeenCalled();
    const toast = await vi.waitFor(() => {
      fixture.detectChanges();
      const el = fixture.nativeElement.querySelector('.paste-detect-toast') as HTMLElement | null;
      if (!el) throw new Error('Waiting for lazy payload-detect toast');
      return el;
    });
    expect(toast).toBeTruthy();
    expect(toast.textContent).toContain('Looks like JSON');
    expect(toast.textContent).toContain('Open in Key Converter');

    const openBtn = toast.querySelector('.paste-act-btn') as HTMLButtonElement;
    openBtn.click();
    fixture.detectChanges();
    expect(navSpy).toHaveBeenCalledWith(['/converter']);
  });

  it('filters Hub & Sidebar cleanly in Everyday Essentials mode and switches Quick Start tiers', async () => {
    await TestBed.configureTestingModule({
      imports: [ToolsHubComponent],
      providers: [provideRouter([{ path: '**', component: DummyRouteComponent }])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ToolsHubComponent);
    const hub = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const tabs = Array.from(el.querySelectorAll('.hub-tier-btn')) as HTMLButtonElement[];

    // Default experience mode is 'all', so Workbenches quick starts are active initially
    expect(el.querySelector('.hub-workflows')?.textContent).toContain('Visual Node Pipeline');

    // Switch Quick Starts to Everyday Tasks
    tabs[0].click();
    fixture.detectChanges();
    expect(el.querySelector('.hub-workflows')?.textContent).toContain('Clean & Fix JSON');

    // Toggle Everyday Essentials mode
    hub.toggleExperienceMode();
    fixture.detectChanges();
    expect(hub.experienceMode()).toBe('essential');
    expect(hub.totalShown()).toBeLessThanOrEqual(ESSENTIAL_TOOL_PATHS.size);

    // Search still finds pro tools while in Everyday mode
    hub.query.set('WebMCP');
    fixture.detectChanges();
    expect(hub.totalShown()).toBeGreaterThan(0);
  });

  it('supports Undo Clear and Try sample inside EditorPanelComponent', async () => {
    await TestBed.configureTestingModule({
      imports: [EditorPanelComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(EditorPanelComponent);
    fixture.componentRef.setInput('title', 'Input');
    fixture.componentRef.setInput('mode', 'input');
    fixture.componentRef.setInput('text', '{"a":1}');
    fixture.componentRef.setInput('showExample', true);
    fixture.detectChanges();

    const pasted: string[] = [];
    fixture.componentInstance.pasteText.subscribe(v => pasted.push(v));
    fixture.componentInstance.clearClick.subscribe(() => {
      fixture.componentRef.setInput('text', '');
    });

    const clearBtn = fixture.nativeElement.querySelector('button[title="Clear input"]') as HTMLButtonElement;
    clearBtn.click();
    fixture.detectChanges();

    const undoBtn = fixture.nativeElement.querySelector('.undo-clear-btn') as HTMLButtonElement;
    expect(undoBtn).toBeTruthy();
    undoBtn.click();
    fixture.detectChanges();
    expect(pasted).toEqual(['{"a":1}']);

    // Empty state without prior clear displays inline Try sample button
    fixture.componentRef.setInput('text', '');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.dt-inline-try')?.textContent).toContain('Try sample');
  });

  it('adds friendly actionable hints to JSON parse errors and exports Markdown tables in JsonCsvXml', async () => {
    const quoteHint = formatJsonError({ ok: false, line: 2, column: 3, message: 'Expected double-quoted property name in JSON' });
    expect(quoteHint).toContain('Fix JSON');

    const eofHint = formatJsonError({ ok: false, line: 5, column: 1, message: 'Unexpected end of JSON input' });
    expect(eofHint).toContain('closing quote');

    await TestBed.configureTestingModule({
      imports: [JsonCsvXml],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(JsonCsvXml);
    const comp = fixture.componentInstance;
    comp.loadExample();
    fixture.detectChanges();
    const md = comp.buildMarkdownTable();
    expect(md).toContain('| id | name | role |');
    expect(md).toContain('| --- | --- | --- |');
    expect(md).toContain('| 1 | Ada | Admin |');
  });

  it('auto-opens ToolShell guide once on first visit to complex tools', async () => {
    await TestBed.configureTestingModule({
      imports: [ToolShellComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const first = TestBed.createComponent(ToolShellComponent);
    first.componentRef.setInput('toolPath', 'cron');
    first.detectChanges();
    expect(first.componentInstance.guideOpen()).toBe(true);

    // Second visit respects that the user already saw it
    const second = TestBed.createComponent(ToolShellComponent);
    second.componentRef.setInput('toolPath', 'cron');
    second.detectChanges();
    expect(second.componentInstance.guideOpen()).toBe(false);
  });
});
