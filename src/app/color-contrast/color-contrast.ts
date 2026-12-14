import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { ToolShellComponent } from '../shared/tool-shell';
import { OutputActionsComponent } from '../shared/output-actions';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { evaluateContrast, suggestContrastForeground } from './color-contrast.util';

const PRESETS = [
  { label: 'Teams Purple', fg: '#ffffff', bg: '#6264a7' },
  { label: 'Dark Slate', fg: '#e2e8f0', bg: '#0f172a' },
  { label: 'Light Indigo', fg: '#312e81', bg: '#eef2ff' },
  { label: 'Emerald Alert', fg: '#064e3b', bg: '#d1fae5' },
  { label: 'Crimson Warn', fg: '#991b1b', bg: '#fee2e2' },
];

@Component({
  selector: 'app-color-contrast',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, OutputActionsComponent],
  templateUrl: './color-contrast.html',
  styleUrl: './color-contrast.scss',
})
export class ColorContrastTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly fgInput = signal('#e2e8f0');
  readonly bgInput = signal('#1e293b');
  readonly copiedKey = signal('');
  readonly shared = signal(false);
  readonly presets = PRESETS;

  ngOnInit(): void {
    const handed = this.handoff.consume('color-contrast');
    if (handed !== null) {
      const matches = handed.match(/#[0-9a-f]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)/gi);
      if (matches && matches.length >= 2) {
        this.fgInput.set(matches[0]);
        this.bgInput.set(matches[1]);
      } else if (matches?.[0]) {
        this.fgInput.set(matches[0]);
      } else if (handed.trim()) {
        this.fgInput.set(handed.trim());
      }
      return;
    }
    const s = readShareState<{ fg?: string; bg?: string }>();
    if (s?.fg) this.fgInput.set(s.fg);
    if (s?.bg) this.bgInput.set(s.bg);
  }

  loadExample(): void {
    this.fgInput.set('#f8fafc');
    this.bgInput.set('#4f46e5');
  }

  fixContrast(targetRatio: number): void {
    const fixed = suggestContrastForeground(this.fgInput(), this.bgInput(), targetRatio);
    if (fixed) this.fgInput.set(fixed);
  }

  readonly state = computed(() => {
    try {
      return { res: evaluateContrast(this.fgInput(), this.bgInput()), error: '' };
    } catch (e: unknown) {
      return { res: null, error: e instanceof Error ? e.message : 'Invalid color format' };
    }
  });

  onFgInput(e: Event): void { this.fgInput.set((e.target as HTMLInputElement).value); }
  onBgInput(e: Event): void { this.bgInput.set((e.target as HTMLInputElement).value); }

  swap(): void {
    const f = this.fgInput();
    this.fgInput.set(this.bgInput());
    this.bgInput.set(f);
  }

  applyPreset(fg: string, bg: string): void {
    this.fgInput.set(fg);
    this.bgInput.set(bg);
  }

  async copyText(key: string, val: string): Promise<void> {
    if (await copyToClipboard(val)) {
      this.copiedKey.set(key);
      setTimeout(() => this.copiedKey.set(''), 1600);
    }
  }
}
