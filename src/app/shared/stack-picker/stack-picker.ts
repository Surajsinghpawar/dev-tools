import { ChangeDetectionStrategy, Component, computed, HostListener, inject, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  CODE_LANG_OPTIONS,
  FRAMEWORK_OPTIONS,
  SQL_DIALECT_OPTIONS,
  STACK_OPTIONS,
  STACK_PRESETS,
  StackPreferencesService,
} from '../stack-preferences';
import { TOOL_NAV_ITEMS } from '../tool-catalog-nav';

@Component({
  selector: 'app-stack-picker',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './stack-picker.scss',
  template: `
    <div class="sp-backdrop" (click)="closePicker.emit()">
      <div
        class="sp-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sp-dialog-title"
        (click)="$event.stopPropagation()">
        <header class="sp-header">
          <div class="sp-heading">
            <mat-icon class="sp-header-icon">layers</mat-icon>
            <div>
              <h2 id="sp-dialog-title">Your Tech Stack</h2>
              <p class="sp-sub">
                Show the tools, SQL dialects, and targets you use most. Everything stays searchable in <kbd>Ctrl K</kbd> and changeable anytime.
              </p>
            </div>
          </div>
          <button type="button" class="sp-close-btn" aria-label="Close stack selector" (click)="closePicker.emit()">
            <mat-icon>close</mat-icon>
          </button>
        </header>

        <div class="sp-body">
          <section class="sp-section">
            <div class="sp-section-head">
              <h3>Quick Presets</h3>
              <span class="sp-count-badge">{{ visibleToolCount() }} / {{ totalTools }} tools visible</span>
            </div>
            <div class="sp-preset-grid" role="radiogroup" aria-label="Tech stack presets">
              @for (preset of presets; track preset.id) {
                <button
                  type="button"
                  role="radio"
                  class="sp-preset-card"
                  [class.active]="stackPrefs.preset() === preset.id"
                  [attr.aria-checked]="stackPrefs.preset() === preset.id"
                  (click)="stackPrefs.applyPreset(preset.id)">
                  <strong>{{ preset.label }}</strong>
                  <span>{{ preset.description }}</span>
                </button>
              }
            </div>
          </section>

          <section class="sp-section">
            <div class="sp-section-head">
              <h3>Tool Stacks (multi-select)</h3>
              <span class="sp-hint">Keep at least 1 selected</span>
            </div>
            <div class="sp-chip-grid">
              @for (s of stackOptions; track s.id) {
                <button
                  type="button"
                  class="sp-chip"
                  [class.active]="stackPrefs.stacks().includes(s.id)"
                  [attr.aria-pressed]="stackPrefs.stacks().includes(s.id)"
                  [title]="s.description ?? s.label"
                  (click)="stackPrefs.toggleStack(s.id)">
                  <mat-icon>{{ stackPrefs.stacks().includes(s.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                  <span>{{ s.label }}</span>
                </button>
              }
            </div>
          </section>

          <section class="sp-section">
            <div class="sp-section-head">
              <h3>SQL Dialects &amp; Databases</h3>
              <span class="sp-hint">Filters dialect bars inside SQL &amp; schema tools</span>
            </div>
            <div class="sp-chip-grid">
              @for (d of sqlDialectOptions; track d.id) {
                <button
                  type="button"
                  class="sp-chip"
                  [class.active]="stackPrefs.sqlDialects().includes(d.id)"
                  [attr.aria-pressed]="stackPrefs.sqlDialects().includes(d.id)"
                  (click)="stackPrefs.toggleSqlDialect(d.id)">
                  <mat-icon>{{ stackPrefs.sqlDialects().includes(d.id) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                  <span>{{ d.label }}</span>
                </button>
              }
              <button
                type="button"
                class="sp-chip"
                [class.active]="stackPrefs.includeNoSql()"
                [attr.aria-pressed]="stackPrefs.includeNoSql()"
                title="Show MongoDB and Redis in Connection String Builder"
                (click)="stackPrefs.setIncludeNoSql(!stackPrefs.includeNoSql())">
                <mat-icon>{{ stackPrefs.includeNoSql() ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                <span>MongoDB / Redis</span>
              </button>
            </div>
          </section>

          <section class="sp-section">
            <div class="sp-section-head">
              <h3>Languages &amp; Frameworks</h3>
              <span class="sp-hint">Saved for codegen filters &amp; defaults</span>
            </div>
            <div class="sp-sub-row">
              <span class="sp-sub-label">Languages</span>
              <div class="sp-chip-grid compact">
                @for (lang of languageOptions; track lang.id) {
                  <button
                    type="button"
                    class="sp-chip"
                    [class.active]="stackPrefs.languages().includes(lang.id)"
                    [attr.aria-pressed]="stackPrefs.languages().includes(lang.id)"
                    (click)="stackPrefs.toggleLanguage(lang.id)">
                    <mat-icon>{{ stackPrefs.languages().includes(lang.id) ? 'check' : 'add' }}</mat-icon>
                    <span>{{ lang.label }}</span>
                  </button>
                }
              </div>
            </div>
            <div class="sp-sub-row">
              <span class="sp-sub-label">Frameworks</span>
              <div class="sp-chip-grid compact">
                @for (fw of frameworkOptions; track fw.id) {
                  <button
                    type="button"
                    class="sp-chip"
                    [class.active]="stackPrefs.frameworks().includes(fw.id)"
                    [attr.aria-pressed]="stackPrefs.frameworks().includes(fw.id)"
                    (click)="stackPrefs.toggleFramework(fw.id)">
                    <mat-icon>{{ stackPrefs.frameworks().includes(fw.id) ? 'check' : 'add' }}</mat-icon>
                    <span>{{ fw.label }}</span>
                  </button>
                }
              </div>
            </div>
          </section>

          <section class="sp-section">
            <div class="sp-section-head">
              <h3>Option Filter Mode</h3>
            </div>
            <div class="seg-group" role="radiogroup" aria-label="In-tool option filter mode">
              <button
                type="button"
                role="radio"
                class="seg-btn"
                [class.active]="stackPrefs.optionFilterMode() === 'soft'"
                [attr.aria-checked]="stackPrefs.optionFilterMode() === 'soft'"
                (click)="stackPrefs.setOptionFilterMode('soft')">
                Soft filter (+ Show all toggle)
              </button>
              <button
                type="button"
                role="radio"
                class="seg-btn"
                [class.active]="stackPrefs.optionFilterMode() === 'strict'"
                [attr.aria-checked]="stackPrefs.optionFilterMode() === 'strict'"
                (click)="stackPrefs.setOptionFilterMode('strict')">
                Strict hide unselected
              </button>
            </div>
            <p class="sp-hint sp-mode-note">
              @if (stackPrefs.optionFilterMode() === 'soft') {
                Shows only your selected dialects inside tools, with a one-click <strong>+ All</strong> button when you need another engine temporarily.
              } @else {
                Hides unselected dialects everywhere except converters that require two different engines (e.g. SQL Dialect Converter).
              }
            </p>
          </section>
        </div>

        <footer class="sp-footer">
          <button type="button" class="dt-btn-ghost" (click)="showAllAndClose()">
            <mat-icon>restart_alt</mat-icon>
            <span>Show all {{ totalTools }} tools</span>
          </button>
          <button type="button" class="dt-btn-primary" (click)="done()">
            <mat-icon>check</mat-icon>
            <span>Done</span>
          </button>
        </footer>
      </div>
    </div>
  `,
})
export class StackPickerComponent {
  readonly stackPrefs = inject(StackPreferencesService);
  readonly closePicker = output<void>();

  readonly presets = STACK_PRESETS;
  readonly stackOptions = STACK_OPTIONS;
  readonly sqlDialectOptions = SQL_DIALECT_OPTIONS;
  readonly languageOptions = CODE_LANG_OPTIONS;
  readonly frameworkOptions = FRAMEWORK_OPTIONS;
  readonly totalTools = TOOL_NAV_ITEMS.length;

  readonly visibleToolCount = computed(() =>
    TOOL_NAV_ITEMS.filter(t => this.stackPrefs.isToolVisible(t.stacks)).length
  );

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closePicker.emit();
  }

  showAllAndClose(): void {
    this.stackPrefs.resetToAll();
    this.closePicker.emit();
  }

  done(): void {
    if (!this.stackPrefs.configured()) {
      this.stackPrefs.skipSetup();
    }
    this.closePicker.emit();
  }
}
