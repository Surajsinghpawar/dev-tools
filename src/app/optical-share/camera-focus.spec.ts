import { describe, expect, it, vi } from 'vitest';
import { requestContinuousAutofocus } from './camera-focus';

describe('requestContinuousAutofocus', () => {
  it('requests continuous focus when the camera supports it', async () => {
    const applyConstraints = vi.fn().mockResolvedValue(undefined);
    const track = {
      getCapabilities: () => ({ focusMode: ['manual', 'continuous'] }),
      applyConstraints,
    };

    await expect(requestContinuousAutofocus(track)).resolves.toBe(true);
    expect(applyConstraints).toHaveBeenCalledWith({
      advanced: [{ focusMode: 'continuous' }],
    });
  });

  it('leaves focus unchanged when the camera does not expose continuous focus', async () => {
    const applyConstraints = vi.fn().mockResolvedValue(undefined);
    const track = {
      getCapabilities: () => ({ focusMode: ['manual'] }),
      applyConstraints,
    };

    await expect(requestContinuousAutofocus(track)).resolves.toBe(false);
    expect(applyConstraints).not.toHaveBeenCalled();
  });
});
