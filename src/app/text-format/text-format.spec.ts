import { describe, expect, it } from 'vitest';
import { TextFormat } from './text-format';

describe('TextFormat', () => {
  it('trims trailing spaces without removing leading indentation', () => {
    const formatter = new TextFormat();
    formatter.options.trimLeadingSpaces.set(false);
    formatter.options.trimTrailingSpaces.set(true);

    const input = document.createElement('textarea');
    input.value = '  first   \n\tsecond\t';
    const event = new Event('input');
    Object.defineProperty(event, 'target', { value: input });
    formatter.onInput(event);

    expect(formatter.output()).toBe('  first\n\tsecond');
  });

  it('supports line prefix, suffix, and custom join separator', () => {
    const formatter = new TextFormat();
    formatter.input.set('a\nb\nc');
    formatter.prefix.set("'");
    formatter.suffix.set("'");
    formatter.joinLines.set(true);
    formatter.joinSeparator.set(', ');
    formatter.onPrefix({ target: Object.assign(document.createElement('input'), { value: "'" }) } as unknown as Event);

    expect(formatter.output()).toBe("'a', 'b', 'c'");
  });
});
