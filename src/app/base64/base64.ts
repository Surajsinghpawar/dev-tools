import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-base64',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './base64.html',
  styleUrl: './base64.scss'
})
export class Base64Tool {
  readonly mode = signal<'encode' | 'decode'>('encode');
  readonly input = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.process();
  }

  setMode(m: 'encode' | 'decode'): void {
    this.mode.set(m);
    this.process();
  }

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.output());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  private process(): void {
    const val = this.input();
    if (!val.trim()) { this.output.set(''); this.error.set(''); return; }
    try {
      if (this.mode() === 'encode') {
        this.output.set(btoa(unescape(encodeURIComponent(val))));
      } else {
        this.output.set(decodeURIComponent(escape(atob(val))));
      }
      this.error.set('');
    } catch {
      this.error.set(this.mode() === 'decode' ? 'Invalid Base64 string' : 'Encoding error');
      this.output.set('');
    }
  }
}
