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
});
