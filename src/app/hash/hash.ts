import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';

type HashAlgorithm = 'SHA-256' | 'SHA-384' | 'SHA-512';

@Component({
  selector: 'app-hash-generator',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './hash.html',
  styleUrl: './hash.scss'
})
export class HashGenerator {
  readonly algorithm = signal<HashAlgorithm>('SHA-256');
  readonly input = signal('');
  readonly output = signal('');
  readonly processing = signal(false);
  readonly copied = signal(false);

  readonly algorithms: HashAlgorithm[] = ['SHA-256', 'SHA-384', 'SHA-512'];

  setAlgorithm(algorithm: HashAlgorithm): void {
    this.algorithm.set(algorithm);
    void this.generate();
  }

  onInput(event: Event): void {
    this.input.set((event.target as HTMLTextAreaElement).value);
    void this.generate();
  }

  async generate(): Promise<void> {
    if (!this.input()) { this.output.set(''); return; }
    this.processing.set(true);
    try {
      const bytes = new TextEncoder().encode(this.input());
      const digest = await crypto.subtle.digest(this.algorithm(), bytes);
      this.output.set(Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join(''));
    } finally {
      this.processing.set(false);
    }
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }
}
