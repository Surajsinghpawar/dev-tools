import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../app.routes';
import { ContextMenuService } from './context-menu.service';
import { JsonTreeComponent } from './json-tree';
import {
  deleteNodeAtPointer,
  findMatchingPathsByKey,
  inferTypeScriptTypeFromValue,
  sortObjectKeysAtPointer,
  updateValueAtPointer,
} from './json-tree.util';
import { buildJsonTreeAsync } from './json-tree.worker';
import { ToolHandoffService } from './tool-handoff';

function assertMenuAriaCompliance(menuEl: HTMLElement): void {
  expect(menuEl.getAttribute('role')).toBe('menu');
  const items = Array.from(menuEl.querySelectorAll('.app-ctx-item')) as HTMLButtonElement[];
  expect(items.length).toBeGreaterThan(0);
  for (const item of items) {
    expect(item.getAttribute('role')).toBe('menuitem');
    expect(item.type).toBe('button');
    const labelText = item.querySelector('.app-ctx-label')?.textContent?.trim() ?? '';
    expect(labelText.length).toBeGreaterThan(0);
    if (item.classList.contains('is-disabled')) {
      expect(item.getAttribute('aria-disabled')).toBe('true');
    }
    if (item.hasAttribute('aria-haspopup')) {
      expect(item.getAttribute('aria-haspopup')).toBe('menu');
      expect(['true', 'false']).toContain(item.getAttribute('aria-expanded'));
    }
  }
  const seps = Array.from(menuEl.querySelectorAll('.app-ctx-sep'));
  for (const sep of seps) {
    expect(sep.getAttribute('role')).toBe('separator');
  }
}

describe('ContextMenuService, Submenus, ARIA & JsonTree context menus', () => {
  afterEach(() => {
    TestBed.inject(ContextMenuService).close();
  });

  it('mounts on document.body, displays shortcut badges & disabled tooltips, and passes ARIA audit', () => {
    const svc = TestBed.inject(ContextMenuService);
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 95 });
    svc.open(ev, {
      title: 'Test Menu',
      items: [
        { label: 'Duplicate', icon: 'content_copy', shortcut: 'Ctrl+D', action: () => {} },
        { label: 'Disabled Action', disabled: true, disabledReason: 'Select a table first', action: () => {} },
        { kind: 'separator' },
        { label: 'Delete', icon: 'delete_outline', shortcut: 'Del', danger: true, action: () => {} },
      ],
    });

    const menu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(menu).toBeTruthy();
    expect(menu.parentElement).toBe(window.document.body);
    expect(menu.style.left).toBe('120px');
    expect(menu.style.top).toBe('95px');
    assertMenuAriaCompliance(menu);

    const kbdTexts = Array.from(menu.querySelectorAll('.app-ctx-kbd')).map(k => k.textContent);
    expect(kbdTexts).toEqual(['Ctrl+D', 'Del']);

    const disabledBtn = Array.from(menu.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Disabled Action')
    ) as HTMLButtonElement;
    expect(disabledBtn.getAttribute('aria-disabled')).toBe('true');
    expect(disabledBtn.title).toBe('Select a table first');

    svc.openAt(window.innerWidth + 50, window.innerHeight + 50, {
      items: [{ label: 'Edge Action', action: () => {} }],
    });
    const clampedMenu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(parseFloat(clampedMenu.style.left)).toBeLessThanOrEqual(window.innerWidth - 8);
    expect(parseFloat(clampedMenu.style.top)).toBeLessThanOrEqual(window.innerHeight - 8);
  });

  it('supports one-level submenus via ArrowRight/ArrowLeft, Escape layered dismissal, and outside pointerdown', () => {
    const svc = TestBed.inject(ContextMenuService);
    const subSpy = vi.fn();

    svc.openAt(50, 50, {
      items: [
        { label: 'Disabled', disabled: true, disabledReason: 'Unavailable', action: () => {} },
        { kind: 'separator' },
        {
          label: 'Change Format',
          icon: 'tune',
          children: [
            { label: 'uuid', checked: true, action: subSpy },
            { label: 'email', action: () => {} },
          ],
        },
      ],
    });
    expect(svc.isOpen).toBe(true);

    // Move to 'Change Format' (skipping disabled item), open submenu with ArrowRight
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(svc.hasOpenSubmenu).toBe(true);

    const subEl = window.document.body.querySelector('.app-ctx-submenu') as HTMLElement;
    expect(subEl).toBeTruthy();
    assertMenuAriaCompliance(subEl);

    // ArrowLeft closes submenu without closing parent menu
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(svc.hasOpenSubmenu).toBe(false);
    expect(svc.isOpen).toBe(true);

    // Re-open submenu and activate item with Enter
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(subSpy).toHaveBeenCalledTimes(1);
    expect(svc.isOpen).toBe(false);

    // Escape closes submenu first, then main menu
    svc.openAt(40, 40, {
      items: [{ label: 'Sub', children: [{ label: 'Leaf', action: () => {} }] }],
    });
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(svc.hasOpenSubmenu).toBe(true);
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(svc.hasOpenSubmenu).toBe(false);
    expect(svc.isOpen).toBe(true);
    window.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(svc.isOpen).toBe(false);

    // Outside pointerdown closes menu
    svc.openAt(40, 40, { items: [{ label: 'B', action: () => {} }] });
    window.document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(svc.isOpen).toBe(false);
  });

  it('supports JSON tree RFC 6901 pointer, TS type inference, find key, JSONPath handoff, sort/edit/delete & async builder', async () => {
    const sample = {
      user: { zLast: 2, aFirst: 1, name: 'Ada' },
      tags: ['admin', { name: 'owner' }],
    };

    expect(findMatchingPathsByKey(sample, 'name')).toEqual(['$.user.name', '$.tags[1].name']);
    const tsOut = inferTypeScriptTypeFromValue(sample.user, 'user');
    expect(tsOut).toContain('export interface User');
    expect(tsOut).toContain('aFirst: number;');

    const sorted = sortObjectKeysAtPointer(sample, '/user') as typeof sample;
    expect(Object.keys(sorted.user)).toEqual(['aFirst', 'name', 'zLast']);

    const updated = updateValueAtPointer(sample, '/tags/0', 'superadmin') as typeof sample;
    expect(updated.tags[0]).toBe('superadmin');

    const deleted = deleteNodeAtPointer(sample, '/user/zLast') as typeof sample;
    expect('zLast' in deleted.user).toBe(false);

    const asyncRes = await buildJsonTreeAsync(JSON.stringify(sample), new Set());
    expect(asyncRes.rows.find(r => r.path === '$.tags[0]')?.pointer).toBe('/tags/0');
    expect(asyncRes.rows.find(r => r.path === '$.tags[0]')?.dotPath).toBe('tags[0]');

    await TestBed.configureTestingModule({
      imports: [JsonTreeComponent],
      providers: [provideRouter(routes)],
    }).compileComponents();

    const fixture = TestBed.createComponent(JsonTreeComponent);
    const emitted: string[] = [];
    fixture.componentInstance.jsonChange.subscribe(v => emitted.push(v));
    fixture.componentRef.setInput('json', JSON.stringify(sample));
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('.tree-row');
    const userRow = Array.from(rows).find(r => (r as HTMLElement).textContent?.includes('user')) as HTMLElement;
    userRow.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 80 }));
    fixture.detectChanges();

    const menu = window.document.body.querySelector('.app-ctx-menu') as HTMLElement;
    expect(menu).toBeTruthy();
    assertMenuAriaCompliance(menu);
    expect(menu.textContent).toContain('Copy JSON Pointer (/user)');
    expect(menu.textContent).toContain('Copy Dot Path (user)');
    expect(menu.textContent).toContain('Copy as TypeScript Type');
    expect(menu.textContent).toContain('Find All Keys Named "user"');
    expect(menu.textContent).toContain('Send to JSONPath Tester');

    const sortBtn = Array.from(menu.querySelectorAll('button.app-ctx-item')).find(b =>
      b.textContent?.includes('Sort Keys at This Node')
    ) as HTMLButtonElement;
    sortBtn.click();
    fixture.detectChanges();

    expect(emitted.length).toBe(1);
    expect(Object.keys(JSON.parse(emitted[0]).user)).toEqual(['aFirst', 'name', 'zLast']);

    // Send to JSONPath pre-fills expression metadata
    const handoff = TestBed.inject(ToolHandoffService);
    userRow.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 80 }));
    const sendJpBtn = Array.from(window.document.body.querySelectorAll('.app-ctx-item')).find(b =>
      b.textContent?.includes('Send to JSONPath Tester')
    ) as HTMLButtonElement;
    sendJpBtn.click();
    expect(handoff.consumeMeta<{ expression?: string }>('jsonpath')?.expression).toBe('$.user');
  });
});
