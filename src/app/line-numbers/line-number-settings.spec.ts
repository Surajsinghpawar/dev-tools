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

  it('keeps line numbers and word wrap mutually consistent so gutter numbers never desync', () => {
    const settings = new LineNumberSettings();
    expect(settings.isEnabled('converter')).toBe(true);
    expect(settings.isWrapEnabled('converter')).toBe(false);

    settings.toggleWrap('converter');
    expect(settings.isWrapEnabled('converter')).toBe(true);
    expect(settings.isEnabled('converter')).toBe(false);

    settings.toggle('converter');
    expect(settings.isEnabled('converter')).toBe(true);
    expect(settings.isWrapEnabled('converter')).toBe(false);
  });
});
