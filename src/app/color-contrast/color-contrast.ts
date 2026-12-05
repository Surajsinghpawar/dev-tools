import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { evaluateContrast } from './color-contrast.util';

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
  imports: [MatCardModule, MatIconModule],
  templateUrl: './color-contrast.html',
  styleUrl: './color-contrast.scss',
})
export class ColorContrastTool {
  readonly fgInput = signal('#e2e8f0');
  readonly bgInput = signal('#1e293b');
  readonly copiedKey = signal('');
  readonly presets = PRESETS;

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
