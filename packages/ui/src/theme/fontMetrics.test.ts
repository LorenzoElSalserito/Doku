import { describe, expect, it } from 'vitest';
import { FONT_METRIC_SCALE } from './fontMetrics.generated.js';

// Coverage of the catalogue is guaranteed by the generator, which reads it,
// and by `npm run fonts:metrics:check` in CI.
describe('FONT_METRIC_SCALE', () => {
  it('stays a gentle compensation, Inter being the reference', () => {
    expect(FONT_METRIC_SCALE.Inter).toBe(1);
    for (const [family, scale] of Object.entries(FONT_METRIC_SCALE)) {
      expect(scale, family).toBeGreaterThanOrEqual(0.85);
      expect(scale, family).toBeLessThanOrEqual(1.05);
    }
  });
});
