import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

interface RegexMatch { value: string; index: number; groups: string[] }

@Component({
  selector: 'app-regex-tester',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './regex.html',
  styleUrl: './regex.scss'
})
export class RegexTester {
  readonly pattern = signal('');
  readonly text = signal('');
  readonly matches = signal<RegexMatch[]>([]);
  readonly error = signal('');
  readonly flags = signal({ g: true, i: false, m: false, s: false });

  onPattern(event: Event): void { this.pattern.set((event.target as HTMLInputElement).value); this.test(); }
  onText(event: Event): void { this.text.set((event.target as HTMLTextAreaElement).value); this.test(); }
  toggleFlag(flag: 'g' | 'i' | 'm' | 's'): void { this.flags.update(value => ({ ...value, [flag]: !value[flag] })); this.test(); }

  private test(): void {
    const pattern = this.pattern();
    const text = this.text();
    if (!pattern || !text) { this.matches.set([]); this.error.set(''); return; }
    try {
      const flagValue = Object.entries(this.flags())
        .filter(([, enabled]) => enabled)
        .map(([flag]) => flag)
        .join('');
      const regex = new RegExp(pattern, flagValue);
      const found: RegexMatch[] = [];
      if (regex.global) {
        let match: RegExpExecArray | null;
        while ((match = regex.exec(text)) !== null) {
          found.push({ value: match[0], index: match.index, groups: match.slice(1) });
          if (match[0].length === 0) {
            if (regex.lastIndex >= text.length) break;
            regex.lastIndex++;
          }
        }
      } else {
        const match = regex.exec(text);
        if (match) {
          found.push({ value: match[0], index: match.index, groups: match.slice(1) });
        }
      }
      this.matches.set(found);
      this.error.set('');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Invalid regular expression');
      this.matches.set([]);
    }
  }
}
