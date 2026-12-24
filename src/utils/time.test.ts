import { describe, expect, it } from 'vitest';
import {
  computeOvertimeMetrics,
  formatDurationCompact,
  formatTime,
  getActiveElapsedMs,
  OVERTIME_BASE_CYCLE_MS,
  OVERTIME_MAX_PLAYBACK_RATE,
} from './time';

describe('formatDurationCompact', () => {
  it('formats seconds-only durations', () => {
    expect(formatDurationCompact(0)).toBe('0s');
    expect(formatDurationCompact(30)).toBe('30s');
    expect(formatDurationCompact(45)).toBe('45s');
  });

  it('formats exact minute durations without trailing seconds', () => {
    expect(formatDurationCompact(60)).toBe('1m');
    expect(formatDurationCompact(120)).toBe('2m');
  });

  it('formats mixed minute and second durations', () => {
    expect(formatDurationCompact(90)).toBe('1m 30s');
    expect(formatDurationCompact(125)).toBe('2m 5s');
  });

  it('clamps negative values and rounds fractional seconds', () => {
    expect(formatDurationCompact(-10)).toBe('0s');
    expect(formatDurationCompact(59.6)).toBe('1m');
  });
});

describe('formatTime', () => {
  it('clamps negative values to 0:00 and pads seconds', () => {
    expect(formatTime(-5000)).toBe('0:00');
    expect(formatTime(999)).toBe('0:00');
    expect(formatTime(5000)).toBe('0:05');
    expect(formatTime(75000)).toBe('1:15');
  });
});

describe('getActiveElapsedMs', () => {
  it('returns 0 when no turn is active', () => {
    expect(getActiveElapsedMs(null, 5000)).toBe(0);
  });

  it('returns accumulatedMs when paused', () => {
    expect(
      getActiveElapsedMs(
        { playerId: 'p1', startedAt: null, accumulatedMs: 12300, isPaused: true },
        99999,
      ),
    ).toBe(12300);
  });

  it('adds live delta when running and guards against clock skew', () => {
    expect(
      getActiveElapsedMs(
        { playerId: 'p1', startedAt: 1000, accumulatedMs: 4000, isPaused: false },
        6500,
      ),
    ).toBe(9500);
    expect(
      getActiveElapsedMs(
        { playerId: 'p1', startedAt: 5000, accumulatedMs: 0, isPaused: false },
        4000,
      ),
    ).toBe(0);
  });
});

describe('computeOvertimeMetrics', () => {
  it('returns inactive metrics when disabled or below threshold', () => {
    const disabled = computeOvertimeMetrics(120000, {
      enabled: false,
      thresholdSeconds: 60,
      rampSeconds: 60,
    });
    expect(disabled).toEqual({
      isOvertime: false,
      overtimeMs: 0,
      progress: 0,
      baseCycleMs: OVERTIME_BASE_CYCLE_MS,
      playbackRate: 1,
      intensity: 0,
    });

    const under = computeOvertimeMetrics(59999, {
      enabled: true,
      thresholdSeconds: 60,
      rampSeconds: 60,
    });
    expect(under.isOvertime).toBe(false);
  });

  it('enforces minimum threshold and ramp floors and caps playback rate', () => {
    const atMinThreshold = computeOvertimeMetrics(5000, {
      enabled: true,
      thresholdSeconds: 1,
      rampSeconds: 2,
    });
    expect(atMinThreshold.isOvertime).toBe(true);
    expect(atMinThreshold.progress).toBe(0);

    const midFloor = computeOvertimeMetrics(10000, {
      enabled: true,
      thresholdSeconds: 1,
      rampSeconds: 2,
    });
    expect(midFloor.progress).toBeCloseTo(0.5);

    const saturated = computeOvertimeMetrics(30000, {
      enabled: true,
      thresholdSeconds: 1,
      rampSeconds: 2,
    });
    expect(saturated.progress).toBe(1);
    expect(saturated.playbackRate).toBe(OVERTIME_MAX_PLAYBACK_RATE);
    expect(saturated.intensity).toBe(1);
  });
});
