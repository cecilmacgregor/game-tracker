import { describe, expect, it } from 'vitest';
import { formatHeaderSubtitle } from './App';

describe('formatHeaderSubtitle', () => {
  it('omits verbose Alert wording so the mobile header stays single-line', () => {
    expect(
      formatHeaderSubtitle({
        trackScores: true,
        winCondition: 'lowest',
        overtime: { enabled: true, thresholdSeconds: 60, rampSeconds: 60 },
      }),
    ).toBe('Lowest wins · 1m');

    expect(
      formatHeaderSubtitle({
        trackScores: true,
        winCondition: 'highest',
        overtime: { enabled: true, thresholdSeconds: 60, rampSeconds: 60 },
      }),
    ).toBe('Highest wins · 1m');
  });

  it('formats timer-only mode and disabled overtime cleanly', () => {
    expect(
      formatHeaderSubtitle({
        trackScores: false,
        winCondition: 'lowest',
        overtime: { enabled: true, thresholdSeconds: 45, rampSeconds: 60 },
      }),
    ).toBe('Timer only · 45s');

    expect(
      formatHeaderSubtitle({
        trackScores: true,
        winCondition: 'lowest',
        overtime: { enabled: false, thresholdSeconds: 60, rampSeconds: 60 },
      }),
    ).toBe('Lowest wins');
  });
});
