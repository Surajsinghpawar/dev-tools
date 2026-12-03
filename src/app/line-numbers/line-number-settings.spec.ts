import { LineNumberSettings } from './line-number-settings';

describe('LineNumberSettings', () => {
  it('keeps line-number toggles independent per tool', () => {
    const settings = new LineNumberSettings();

    settings.toggle('text-format');
    expect(settings.isEnabled('text-format')).toBe(true);
    expect(settings.isEnabled('json-diff')).toBe(false);

    settings.toggle('text-format');
    expect(settings.isEnabled('text-format')).toBe(false);
  });
});
