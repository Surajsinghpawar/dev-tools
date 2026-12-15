import { ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RuleFieldDef } from './validation-rules.util';

export type FieldSelectSortMode = 'schema' | 'asc' | 'desc' | 'type';

const OVERLAY_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
];

/**
 * Searchable and sortable field dropdown backed by CDK Overlay so popovers stay crisp
 * and unclipped inside transformed canvas nodes, scrollable tables, and inspector cards.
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
      (overlayOutsideClick)="onOutsideClick($event)"
      (overlayKeydown)="onOverlayKeydown($event)"
      (detach)="close()">
      <div
        class="vr-fs-menu"
        role="listbox"
        [attr.aria-label]="ariaLabel() + ' options'"
        (pointerdown)="$event.stopPropagation()"
        (click)="$event.stopPropagation()">
        <div class="vr-fs-head">
          <div class="vr-fs-search-wrap">
            <mat-icon class="vr-fs-search-ico">search</mat-icon>
            <input
              #searchInput
              type="search"
              class="vr-fs-search"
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
              (click)="sortMode.set('schema')"
              title="Original schema order">
              Order
            </button>
            <button
              type="button"
              class="vr-fs-sort-btn"
              [class.active]="sortMode() === 'asc'"
              (click)="sortMode.set('asc')"
              title="Sort A to Z">
              A–Z
            </button>
            <button
              type="button"
              class="vr-fs-sort-btn"
              [class.active]="sortMode() === 'desc'"
              (click)="sortMode.set('desc')"
              title="Sort Z to A">
              Z–A
            </button>
            <button
              type="button"
              class="vr-fs-sort-btn"
              [class.active]="sortMode() === 'type'"
              (click)="sortMode.set('type')"
              title="Sort by field type">
              Type
            </button>
          </div>
        </div>

        <div class="vr-fs-list">
          @for (f of visibleFields(); track f.id; let i = $index) {
            <button
              type="button"
              role="option"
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
          } @empty {
            <div class="vr-fs-empty">No fields match "{{ query() }}"</div>
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class FieldSelectComponent {
  readonly fields = input.required<readonly RuleFieldDef[]>();
  readonly value = input<string>('');
  readonly excludeFieldId = input<string | undefined>(undefined);
  readonly compact = input(false);
  readonly placeholder = input('Select field…');
  readonly ariaLabel = input('Select field');

  readonly valueChange = output<string>();

  @ViewChild('triggerBtn') triggerBtn?: ElementRef<HTMLButtonElement>;
  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  readonly positions = OVERLAY_POSITIONS;
  readonly open = signal(false);
  readonly query = signal('');
  readonly sortMode = signal<FieldSelectSortMode>('schema');
  readonly highlightIdx = signal(0);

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

  toggleOpen(ev?: Event): void {
    ev?.stopPropagation();
    const next = !this.open();
    if (next) {
      this.query.set('');
      const idx = this.visibleFields().findIndex(f => f.id === this.value());
      this.highlightIdx.set(idx >= 0 ? idx : 0);
      this.open.set(true);
      setTimeout(() => this.searchInput?.nativeElement?.focus(), 0);
    } else {
      this.close();
    }
  }

  close(): void {
    this.open.set(false);
  }

  onOutsideClick(ev: MouseEvent): void {
    const t = ev.target as Node | null;
    if (t && this.triggerBtn?.nativeElement.contains(t)) return;
    this.close();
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

  onSearchKeydown(ev: KeyboardEvent): void {
    const list = this.visibleFields();
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      if (list.length > 0) this.highlightIdx.set((this.highlightIdx() + 1) % list.length);
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (list.length > 0) this.highlightIdx.set((this.highlightIdx() - 1 + list.length) % list.length);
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

  pickField(fieldId: string): void {
    this.valueChange.emit(fieldId);
    this.close();
  }
}
