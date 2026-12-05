import { describe, expect, it } from 'vitest';
import { LineNumberSettings } from './line-number-settings';

describe('LineNumberSettings', () => {
  it('enables line numbers by default and keeps toggles independent per tool', () => {
    const settings = new LineNumberSettings();

    expect(settings.isEnabled('text-format')).toBe(true);
    expect(settings.isEnabled('converter')).toBe(true);

    settings.toggle('text-format');
    expect(settings.isEnabled('text-format')).toBe(false);
    expect(settings.isEnabled('converter')).toBe(true);

    settings.toggle('text-format');
    expect(settings.isEnabled('text-format')).toBe(true);
  });
});
