import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ToolHandoffService } from '../shared/tool-handoff';
import { TimeTravelTool } from './time-travel';
import {
  clearUnpinnedTimeTravelSnapshots,
  computeSnapshotDiff,
  deleteTimeTravelSnapshot,
  isTimeTravelEnabled,
  readTimeTravelSnapshots,
  recordTimeTravelSnapshot,
  setTimeTravelEnabled,
  togglePinTimeTravelSnapshot,
} from './time-travel.util';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (idx: number) => Array.from(map.keys())[idx] ?? null,
    removeItem: (k: string) => { map.delete(k); },
    setItem: (k: string, v: string) => { map.set(k, v); },
  };
}

describe('Transformation Time-Travel History & Rollback UI', () => {
  it('records, deduplicates, pins, deletes, and clears unpinned snapshots cleanly', () => {
    const storage = createMemoryStorage();
    expect(isTimeTravelEnabled(storage)).toBe(true);

    const s1 = recordTimeTravelSnapshot({ toolPath: 'converter', kind: 'draft', payload: '{"a":1}', nowMs: 1000 }, storage)!;
    const dup = recordTimeTravelSnapshot({ toolPath: 'converter', kind: 'draft', payload: '{"a":1}', nowMs: 2000 }, storage)!;
    expect(dup.id).toBe(s1.id);

    const s2 = recordTimeTravelSnapshot({ toolPath: 'converter', kind: 'copy', payload: '{"a":1,"b":2}', nowMs: 5000 }, storage)!;
    const s3 = recordTimeTravelSnapshot({ toolPath: 'sql-formatter', kind: 'copy', payload: 'SELECT 1;', nowMs: 6000 }, storage)!;
    expect(readTimeTravelSnapshots(storage).length).toBe(3);

    togglePinTimeTravelSnapshot(s1.id, storage);
    clearUnpinnedTimeTravelSnapshots(storage);
    const remaining = readTimeTravelSnapshots(storage);
    expect(remaining.length).toBe(1);
    expect(remaining[0].id).toBe(s1.id);
    expect(remaining[0].pinned).toBe(true);

    deleteTimeTravelSnapshot(s1.id, storage);
    expect(readTimeTravelSnapshots(storage).length).toBe(0);

    setTimeTravelEnabled(false, storage);
    expect(recordTimeTravelSnapshot({ toolPath: 'converter', kind: 'copy', payload: '{"x":9}' }, storage)).toBeNull();
    void s2;
    void s3;
  });

  it('computes accurate diffs between snapshots', () => {
    const diff = computeSnapshotDiff('{\n  "id": 1\n}', '{\n  "id": 1,\n  "role": "admin"\n}');
    expect(diff.added).toBe(2);
    expect(diff.removed).toBe(1);
  });

  it('renders TimeTravelTool, scrubs timeline, diffs snapshots, and restores into original tool', async () => {
    await TestBed.configureTestingModule({
      imports: [TimeTravelTool],
      providers: [
        provideRouter([
          { path: 'time-travel', component: TimeTravelTool },
          { path: 'converter', component: TimeTravelTool },
          { path: 'sql-formatter', component: TimeTravelTool },
        ]),
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TimeTravelTool);
    const comp = fixture.componentInstance;
    const handoff = TestBed.inject(ToolHandoffService);

    comp.seedDemoTimeline();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.tt-item').length).toBeGreaterThanOrEqual(3);

    // Scrub to index 1
    comp.scrubToIndex('1');
    fixture.detectChanges();
    expect(comp.selectedIndex()).toBe(1);

    // Switch to Diff tab
    const tabs = Array.from(el.querySelectorAll('.tt-tabs [role="tab"]')) as HTMLButtonElement[];
    expect(tabs.length).toBe(2);
    tabs[1].click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.tt-diff-row').length).toBeGreaterThan(0);

    // Restore selected snapshot back into converter
    const targetPath = comp.selectedSnapshot()!.toolPath;
    const expectedPayload = comp.selectedSnapshot()!.payload;
    comp.restoreSelected();
    expect(handoff.consume(targetPath)).toBe(expectedPayload);
  });
});
