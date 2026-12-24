import type { ActiveTurn, OvertimeSettings } from '../types';

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatDurationCompact(seconds: number): string {
  const clamped = Math.max(0, Math.round(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
}

export function getActiveElapsedMs(activeTurn: ActiveTurn | null, now: number): number {
  if (!activeTurn) return 0;
  if (activeTurn.isPaused || activeTurn.startedAt === null) {
    return Math.max(0, activeTurn.accumulatedMs);
  }
  return Math.max(0, activeTurn.accumulatedMs + (now - activeTurn.startedAt));
}

export interface OvertimeMetrics {
  isOvertime: boolean;
  overtimeMs: number;
  /** 0 at threshold, 1 at threshold + rampSeconds */
  progress: number;
  /** Base WAAPI animation duration in ms (used with playbackRate) */
  baseCycleMs: number;
  /** Smoothly increases from 1.0 to 3.0 (0.42 Hz -> 1.25 Hz, safely below 3 Hz WCAG limit) */
  playbackRate: number;
  /** Visual intensity 0..1 for vignette opacity / reduced-motion static glow */
  intensity: number;
}

export const OVERTIME_BASE_CYCLE_MS = 2400;
/** Caps frequency at 1.25 pulses/sec (2400ms / 3 = 800ms), safely under WCAG 2.3.1's 3 flashes/sec limit */
export const OVERTIME_MAX_PLAYBACK_RATE = 3.0;

export function computeOvertimeMetrics(
  elapsedMs: number,
  settings: OvertimeSettings,
): OvertimeMetrics {
  const thresholdMs = Math.max(5, settings.thresholdSeconds) * 1000;
  const rampMs = Math.max(10, settings.rampSeconds) * 1000;

  if (!settings.enabled || elapsedMs < thresholdMs) {
    return {
      isOvertime: false,
      overtimeMs: 0,
      progress: 0,
      baseCycleMs: OVERTIME_BASE_CYCLE_MS,
      playbackRate: 1,
      intensity: 0,
    };
  }

  const overtimeMs = elapsedMs - thresholdMs;
  const progress = Math.min(1, overtimeMs / rampMs);
  const playbackRate = 1 + progress * (OVERTIME_MAX_PLAYBACK_RATE - 1);
  const intensity = 0.35 + progress * 0.65;

  return {
    isOvertime: true,
    overtimeMs,
    progress,
    baseCycleMs: OVERTIME_BASE_CYCLE_MS,
    playbackRate,
    intensity,
  };
}
