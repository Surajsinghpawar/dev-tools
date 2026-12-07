import { describe, expect, it } from 'vitest';
import { routes } from '../app.routes';
import { TOOL_GUIDES } from './tool-guides.data';

describe('TOOL_GUIDES coverage', () => {
  it('defines a complete guide entry for every routed tool in app.routes.ts', () => {
    const toolPaths = routes
      .map(r => r.path)
      .filter((p): p is string => Boolean(p) && p !== '**');

    expect(toolPaths.length).toBeGreaterThanOrEqual(30);
    for (const path of toolPaths) {
      const guide = TOOL_GUIDES[path];
      expect(guide, `Missing guide for route "${path}"`).toBeDefined();
      expect(guide.summary.length).toBeGreaterThan(10);
      expect(guide.howToUse.length).toBeGreaterThanOrEqual(2);
      expect(guide.formats.length).toBeGreaterThanOrEqual(2);
    }
  });
});
