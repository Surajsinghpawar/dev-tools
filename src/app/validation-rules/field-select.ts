import { DOCUMENT } from '@angular/common';
import { ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  ViewChild,
  effect,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RuleFieldDef } from './validation-rules.util';

export type FieldSelectSortMode = 'schema' | 'asc' | 'desc' | 'type';

let nextFieldSelectId = 0;

const OVERLAY_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
];

const LOCAL_STORAGE_KEY = 'vr-fs-sort-mode';
const VALID_SORT_MODES: readonly FieldSelectSortMode[] = ['schema', 'asc', 'desc', 'type'];

function loadSortModeFromStorage(): FieldSelectSortMode {
  try {
    if (typeof localStorage === 'undefined') return 'schema';
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored !== null && VALID_SORT_MODES.includes(stored as FieldSelectSortMode)) {
      return stored as FieldSelectSortMode;
    }
  } catch {
    // localStorage unavailable — fall back to default
  }
  return 'schema';
}

function saveSortModeToStorage(mode: FieldSelectSortMode): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (localStorage.getItem(LOCAL_STORAGE_KEY) === mode) return;
    localStorage.setItem(LOCAL_STORAGE_KEY, mode);
  } catch {
    // localStorage unavailable — silently ignore
  }
}

/**
 * Searchable and sortable field dropdown backed by CDK Overlay so popovers stay crisp
 * and unclipped inside transformed canvas nodes, scrollable tables, and inspector cards.
 * Persists sortMode in localStorage under `vr-fs-sort-mode` (defaults to `'schema'`).
 */
@Component({
  selector: 'app-field-select',
  standalone: true,
  imports: [OverlayModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #triggerBtn
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      type="button"
      class="vr-fs-trigger"
      [class.compact]="compact()"
      [class.missing]="!!value() && !selectedField()"
      [attr.aria-label]="ariaLabel()"
      aria-haspopup="listbox"
      [attr.aria-controls]="open() ? listboxId : null"
      [attr.aria-expanded]="open()"
      [attr.title]="triggerTooltip()"
      (pointerdown)="$event.stopPropagation()"
      (click)="toggleOpen($event)">
      <span class="vr-fs-val">{{ displayLabel() }}</span>
      @if (selectedField(); as sel) {
        @if (!compact()) {
          <span class="vr-fs-type">{{ sel.type }}</span>
        }
      }
      <mat-icon class="vr-fs-caret">expand_more</mat-icon>
    </button>

    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayViewportMargin]="8"
      [cdkConnectedOverlayFlexibleDimensions]="true"
      cdkConnectedOverlayPanelClass="vr-fs-overlay-pane"
      (overlayOutsideClick)="onOutsideClick($event)"
      (overlayKeydown)="onOverlayKeydown($event)"
      (detach)="close()">
      <div
        #menuEl
        class="vr-fs-menu"
        role="dialog"
        [attr.aria-label]="ariaLabel() + ' picker'"
        (pointerdown)="$event.stopPropagation()"
        (click)="$event.stopPropagation()">
        <div class="vr-fs-head">
          <div class="vr-fs-search-wrap">
            <mat-icon class="vr-fs-search-ico">search</mat-icon>
            <input
              #searchInput
              type="search"
              class="vr-fs-search"
              role="combobox"
              aria-autocomplete="list"
              [attr.aria-expanded]="open()"
              [attr.aria-controls]="listboxId"
              [attr.aria-activedescendant]="activeOptionId()"
              [value]="query()"
              (input)="onQueryInput($any($event.target).value)"
              (keydown)="onSearchKeydown($event)"
              placeholder="Search fields…"
              aria-label="Search fields" />
          </div>
          <div class="vr-fs-sort-row" role="group" aria-label="Sort fields">
            <button
              type="button"
              class="vr-fs-sort-btn"
              [class.active]="sortMode() === 'schema'"
              [attr.aria-pressed]="sortMode() === 'schema'"
              (click)="sortMode.set('schema')"
              title="Original schema order">
              Order
            </button>
            <button
              type="button"
              class="vr-fs-sort-btn"
              [class.active]="sortMode() === 'asc'"
              [attr.aria-pressed]="sortMode() === 'asc'"
              (click)="sortMode.set('asc')"
              title="Sort A to Z">
              A–Z
            </button>
            <button
              type="button"
              class="vr-fs-sort-btn"
              [class.active]="sortMode() === 'desc'"
              [attr.aria-pressed]="sortMode() === 'desc'"
              (click)="sortMode.set('desc')"
              title="Sort Z to A">
              Z–A
            </button>
            <button
              type="button"
              class="vr-fs-sort-btn"
              [class.active]="sortMode() === 'type'"
              [attr.aria-pressed]="sortMode() === 'type'"
              (click)="sortMode.set('type')"
              title="Sort by field type">
              Type
            </button>
          </div>
        </div>

        <div
          class="vr-fs-list"
          role="listbox"
          [id]="listboxId"
          [attr.aria-label]="ariaLabel() + ' options'">
          @for (f of visibleFields(); track f.id; let i = $index) {
            <button
              [id]="listboxId + '-opt-' + f.id"
              type="button"
              role="option"
              tabindex="-1"
              class="vr-fs-opt"
              [class.selected]="f.id === value()"
              [class.highlighted]="i === highlightIdx()"
              [attr.aria-selected]="f.id === value()"
              (mouseenter)="highlightIdx.set(i)"
              (click)="pickField(f.id)">
              <span class="vr-fs-opt-main">
                <span class="vr-fs-opt-label">
                  {{ f.label }}@if (f.required) {<em class="vr-fs-req">*</em>}
                </span>
                @if (f.name !== f.label) {
                  <span class="vr-fs-opt-id">{{ f.name }}</span>
                }
              </span>
              @if (excludeFieldId() === f.id) {
                <span class="vr-fs-self-tag">same</span>
              }
              <span class="vr-fs-type">{{ f.type }}</span>
            </button>
          }
        </div>
        @if (visibleFields().length === 0) {
          <div class="vr-fs-empty" role="status">
            <span>No fields match "{{ query() }}"</span>
            @if (query()) {
              <button type="button" class="vr-fs-clear-btn" (click)="clearSearch()">Clear search</button>
            }
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class FieldSelectComponent {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private focusTimer: ReturnType<typeof setTimeout> | null = null;

  readonly listboxId = `vr-fs-list-${++nextFieldSelectId}`;

  readonly fields = input.required<readonly RuleFieldDef[]>();
  readonly value = input<string>('');
  readonly excludeFieldId = input<string | undefined>(undefined);
  readonly compact = input(false);
  readonly placeholder = input('Select field…');
  readonly ariaLabel = input('Select field');

  readonly valueChange = output<string>();

  @ViewChild('triggerBtn') triggerBtn?: ElementRef<HTMLButtonElement>;
  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;
  @ViewChild('menuEl') menuEl?: ElementRef<HTMLElement>;

  readonly positions = OVERLAY_POSITIONS;
  readonly open = signal(false);
  readonly query = signal('');
  readonly sortMode = signal<FieldSelectSortMode>('schema');
  readonly highlightIdx = signal(0);

  constructor() {
    this.destroyRef.onDestroy(() => this.clearFocusTimer());
    const persistedMode = loadSortModeFromStorage();
    if (persistedMode !== 'schema') {
      this.sortMode.set(persistedMode);
    }
    effect(() => {
      saveSortModeToStorage(this.sortMode());
    });
  }

  readonly selectedField = computed(() => {
    const v = this.value();
    return v ? this.fields().find(f => f.id === v) : undefined;
  });

  readonly displayLabel = computed(() => {
    const sel = this.selectedField();
    if (sel) return sel.label;
    const raw = this.value();
    return raw ? `${raw} (missing)` : this.placeholder();
  });

  readonly triggerTooltip = computed(() => {
    const sel = this.selectedField();
    if (!sel) return this.displayLabel();
    return `${sel.label} (${sel.name} · ${sel.type})${sel.required ? ' *required' : ''}`;
  });

  readonly visibleFields = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.fields().filter(f => {
      if (!q) return true;
      return (
        f.label.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q) ||
        f.type.toLowerCase().includes(q)
      );
    });
    const mode = this.sortMode();
    if (mode === 'schema') return list;
    return [...list].sort((a, b) => {
      if (mode === 'asc') return a.label.localeCompare(b.label) || a.name.localeCompare(b.name);
      if (mode === 'desc') return b.label.localeCompare(a.label) || b.name.localeCompare(a.name);
      return a.type.localeCompare(b.type) || a.label.localeCompare(b.label);
    });
  });

  readonly activeOptionId = computed(() => {
    const item = this.visibleFields()[this.highlightIdx()];
    return item ? `${this.listboxId}-opt-${item.id}` : null;
  });

  toggleOpen(ev?: Event): void {
    ev?.stopPropagation();
    const next = !this.open();
    if (next) {
      this.query.set('');
      const idx = this.visibleFields().findIndex(f => f.id === this.value());
      this.highlightIdx.set(idx >= 0 ? idx : 0);
      this.open.set(true);
      this.clearFocusTimer();
      this.focusTimer = setTimeout(() => {
        this.focusTimer = null;
        this.searchInput?.nativeElement?.focus();
      }, 0);
    } else {
      this.close();
    }
  }

  close(): void {
    this.clearFocusTimer();
    this.open.set(false);
  }

  private clearFocusTimer(): void {
    if (this.focusTimer !== null) {
      clearTimeout(this.focusTimer);
      this.focusTimer = null;
    }
  }

  onOutsideClick(ev: MouseEvent): void {
    const t = ev.target as Node | null;
    if (t && this.triggerBtn?.nativeElement.contains(t)) return;
    const wasOpen = this.open();
    const menu = this.menuEl?.nativeElement;
    const active = this.document.activeElement;
    const focusWasInside = Boolean(menu && active && menu.contains(active));
    const clickedInteractive = t instanceof HTMLElement && Boolean(t.closest('button, input, select, textarea, a, [tabindex]'));
    this.close();
    if (wasOpen && focusWasInside && !clickedInteractive) {
      this.triggerBtn?.nativeElement.focus();
    }
  }

  onOverlayKeydown(ev: KeyboardEvent): void {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      this.close();
      this.triggerBtn?.nativeElement.focus();
    }
  }

  onQueryInput(val: string): void {
    this.query.set(val);
    this.highlightIdx.set(0);
  }

  clearSearch(): void {
    this.onQueryInput('');
    this.searchInput?.nativeElement?.focus();
  }

  onSearchKeydown(ev: KeyboardEvent): void {
    const list = this.visibleFields();
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      if (list.length > 0) {
        this.highlightIdx.set((this.highlightIdx() + 1) % list.length);
        this.scrollHighlightedIntoView();
      }
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (list.length > 0) {
        this.highlightIdx.set((this.highlightIdx() - 1 + list.length) % list.length);
        this.scrollHighlightedIntoView();
      }
    } else if (ev.key === 'Home') {
      ev.preventDefault();
      if (list.length > 0) {
        this.highlightIdx.set(0);
        this.scrollHighlightedIntoView();
      }
    } else if (ev.key === 'End') {
      ev.preventDefault();
      if (list.length > 0) {
        this.highlightIdx.set(list.length - 1);
        this.scrollHighlightedIntoView();
      }
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      const target = list[this.highlightIdx()] ?? (list.length === 1 ? list[0] : undefined);
      if (target) this.pickField(target.id);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      this.close();
      this.triggerBtn?.nativeElement.focus();
    }
  }

  private scrollHighlightedIntoView(): void {
    const id = this.activeOptionId();
    if (!id || typeof this.document?.getElementById !== 'function') return;
    this.document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
  }

  pickField(fieldId: string): void {
    this.valueChange.emit(fieldId);
    this.close();
    this.triggerBtn?.nativeElement.focus();
  }
}