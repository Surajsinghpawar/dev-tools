import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';

@Component({
  selector: 'app-url-encode',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './url-encode.html',
  styleUrl: './url-encode.scss'
})
export class UrlEncode {
  readonly mode = signal<'encode' | 'decode'>('encode');
  readonly input = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  setMode(mode: 'encode' | 'decode'): void {
    this.mode.set(mode);
    this.process();
  }

  onInput(event: Event): void {
    this.input.set((event.target as HTMLTextAreaElement).value);
    this.process();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private process(): void {
    try {
      this.output.set(this.mode() === 'encode'
        ? encodeURIComponent(this.input())
        : decodeURIComponent(this.input()));
      this.error.set('');
    } catch {
      this.output.set('');
      this.error.set('Invalid percent-encoded URL');
    }
  }
}
