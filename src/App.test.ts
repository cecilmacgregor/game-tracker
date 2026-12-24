import { describe, expect, it } from 'vitest';
import { formatHeaderSubtitle, resolveScoreDialogMode } from './App';
import type { RoundScore } from './types';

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

describe('resolveScoreDialogMode', () => {
  const rounds: RoundScore[] = [
    { id: 'r1', round: 1, scores: { p1: 10, p2: 20 } },
    { id: 'r2', round: 2, scores: { p1: 5, p2: 15 } },
  ];

  it('returns null when closed or when target edit round no longer exists', () => {
    expect(resolveScoreDialogMode(null, rounds)).toBeNull();
    expect(resolveScoreDialogMode({ kind: 'edit', roundId: 'missing' }, rounds)).toBeNull();
  });

  it('resolves create mode to the next round number and edit mode to the matching round', () => {
    expect(resolveScoreDialogMode({ kind: 'create' }, rounds)).toEqual({
      kind: 'create',
      roundNumber: 3,
    });
    expect(resolveScoreDialogMode({ kind: 'edit', roundId: 'r1' }, rounds)).toEqual({
      kind: 'edit',
      round: rounds[0],
    });
  });
});
