import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatCardModule, MatIconModule],
    selector: 'app-line-transformer',
    standalone: true,
    templateUrl: './line-transformer.html',
    styleUrl: './line-transformer.scss'
})
export class LineTransformerComponent {
    readonly input = signal('');
    readonly output = signal('');
    readonly copied = signal(false);

    readonly prefix = signal('');
    readonly suffix = signal('');

    readonly options = {
        eachLine: signal(false),
        eachWord: signal(true),
        joineLines: signal(false),
        removeBlankLines: signal(false),
        removeDuplicates: signal(false),
        sortLines: signal(false),
        sortDesc: signal(false),
        numberLines: signal(false),
    };

    setPrefix(e: Event): void {
        this.prefix.set((e.target as HTMLInputElement).value);
        this.process();
    }

    setSuffix(e: Event): void {
        this.suffix.set((e.target as HTMLInputElement).value);
        this.process();
    }

    onInput(e: Event): void {
        this.input.set((e.target as HTMLTextAreaElement).value);
        this.process();
    }

    toggle(key: keyof typeof this.options): void {
        if(key === 'eachLine') {
            this.options.eachLine.set(true);
            this.options.eachWord.set(false);
        }
        else if(key === 'eachWord') {
            this.options.eachWord.set(true);
            this.options.eachLine.set(false);
        }
        else{
            (this.options[key] as ReturnType<typeof signal<boolean>>).set(
                !(this.options[key] as ReturnType<typeof signal<boolean>>)()
            );
        }
        this.process();
    }

    async copy(): Promise<void> {
        if (await copyToClipboard(this.output())) {
            this.copied.set(true);
            setTimeout(() => this.copied.set(false), 2000);
        }
    }

    private process(): void {
        if (!this.input().trim()) {
            this.output.set('');
            return;
        }

        let lines = this.input().split('\n');
        if (this.options.removeBlankLines()) lines = lines.filter(l => l.trim() !== '');

        if (this.options.eachWord()) {
            lines = lines.map(line => {
                let words = line.split(/\s+/).filter(Boolean);
                if (this.options.removeDuplicates()) words = [...new Set(words.flatMap(word => word.trim()))];
                if (this.options.sortLines()) {
                    words.sort((a, b) => this.options.sortDesc() ? b.localeCompare(a) : a.localeCompare(b));
                }
                return words.map(word => `${this.prefix()}${word}${this.suffix()}`).join(' ');
            });
        } else if (this.options.eachLine()) {
            lines = lines.map(line => `${this.prefix()}${line}${this.suffix()}`);
            if (this.options.removeDuplicates()) lines = [...new Set(lines)];
            if (this.options.sortLines()) {
                lines.sort((a, b) => this.options.sortDesc() ? b.localeCompare(a) : a.localeCompare(b));
            }
        }

        if(this.options.joineLines() === true) lines = [lines.join('')];
        if (this.options.numberLines()) lines = lines.map((l, i) => `${i + 1}. ${l}`);
        this.output.set(lines.join('\n'));
    }
}