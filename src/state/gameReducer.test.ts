import { describe, expect, it } from 'vitest';
import {
  computeOvertimeMetrics,
  formatTime,
  OVERTIME_MAX_PLAYBACK_RATE,
} from '../utils/time';
import {
  createInitialState,
  gameReducer,
  getNextPlayerId,
  getPlayerStats,
} from './gameReducer';

describe('gameReducer turn flow', () => {
  it('tapping the active player immediately logs their turn and advances to the next player', () => {
    let state = createInitialState();
    const [p1, p2, p3] = state.players;

    // Start p1 at t = 1000
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 1000 });
    expect(state.activeTurn?.playerId).toBe(p1.id);

    // Tap p1 again at t = 16000 -> logs 15s for p1 and starts p2
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 16000 });
    expect(state.activeTurn?.playerId).toBe(p2.id);
    expect(state.turnHistory[p1.id]).toEqual([15000]);

    // NEXT_TURN at t = 26000 -> logs 10s for p2 and starts p3
    state = gameReducer(state, { type: 'NEXT_TURN', now: 26000 });
    expect(state.activeTurn?.playerId).toBe(p3.id);
    expect(state.turnHistory[p2.id]).toEqual([10000]);
  });

  it('respects reverse turn direction', () => {
    let state = createInitialState();
    const [p1, , , p4] = state.players;

    state = gameReducer(state, { type: 'TOGGLE_DIRECTION' });
    expect(state.turnDirection).toBe(-1);
    expect(getNextPlayerId(state.players, p1.id, state.turnDirection)).toBe(p4.id);

    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 0 });
    state = gameReducer(state, { type: 'NEXT_TURN', now: 5000 });
    expect(state.activeTurn?.playerId).toBe(p4.id);
  });

  it('pauses, resumes, and accumulates elapsed time accurately', () => {
    let state = createInitialState();
    const [p1, p2] = state.players;

    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 1000 });
    state = gameReducer(state, { type: 'TOGGLE_PAUSE', now: 6000 }); // 5s elapsed
    expect(state.activeTurn?.isPaused).toBe(true);
    expect(state.activeTurn?.accumulatedMs).toBe(5000);

    // Wait 10s while paused, then resume at t = 16000
    state = gameReducer(state, { type: 'TOGGLE_PAUSE', now: 16000 });
    expect(state.activeTurn?.isPaused).toBe(false);

    // Advance at t = 20000 -> total should be 5s + 4s = 9s
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p2.id, now: 20000 });
    expect(state.turnHistory[p1.id]).toEqual([9000]);
  });

  it('undoes an accidental turn advance and restores the previous player', () => {
    let state = createInitialState();
    const [p1, p2] = state.players;

    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 1000 });
    state = gameReducer(state, { type: 'NEXT_TURN', now: 11000 });
    expect(state.activeTurn?.playerId).toBe(p2.id);
    expect(state.turnHistory[p1.id]).toEqual([10000]);

    state = gameReducer(state, { type: 'UNDO_TURN', now: 12000 });
    expect(state.activeTurn?.playerId).toBe(p1.id);
    expect(state.activeTurn?.accumulatedMs).toBe(10000);
    expect(state.turnHistory[p1.id]).toEqual([]);
  });

  it('preserves scores and turn history when renaming or reordering players', () => {
    let state = createInitialState();
    const [p1, p2] = state.players;

    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 0 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 12000 });
    state = gameReducer(state, {
      type: 'ADD_ROUND',
      scores: { [p1.id]: 10, [p2.id]: 25 },
      now: 13000,
    });

    const renamed = state.players.map((p) =>
      p.id === p1.id ? { ...p, name: 'Cecil (Host)' } : p,
    );
    state = gameReducer(state, { type: 'UPDATE_PLAYERS', players: renamed, now: 14000 });

    expect(state.turnHistory[p1.id]).toEqual([12000]);
    expect(state.rounds[0].scores[p1.id]).toBe(10);
  });

  it('computes leader correctly for both lowest and highest win conditions', () => {
    let state = createInitialState();
    const [p1, p2] = state.players;

    state = gameReducer(state, {
      type: 'ADD_ROUND',
      scores: { [p1.id]: 5, [p2.id]: 40 },
      now: 1000,
    });

    // Default lowest wins: players with 0 score win (p3, p4)
    let stats = getPlayerStats(state);
    expect(stats[p2.id].isLeader).toBe(false);

    // Switch to highest score wins: p2 (40) is now leader
    state = gameReducer(state, {
      type: 'UPDATE_SETTINGS',
      settings: { winCondition: 'highest' },
    });
    stats = getPlayerStats(state);
    expect(stats[p2.id].isLeader).toBe(true);
    expect(stats[p1.id].isLeader).toBe(false);
  });

  it('updates a recorded round non-destructively and recalculates totals and leader', () => {
    let state = createInitialState();
    const [p1, p2, p3, p4] = state.players;

    state = gameReducer(state, {
      type: 'ADD_ROUND',
      scores: { [p1.id]: 10, [p2.id]: 30, [p3.id]: 20, [p4.id]: 25 },
      now: 1000,
    });
    state = gameReducer(state, {
      type: 'ADD_ROUND',
      scores: { [p1.id]: 15, [p2.id]: 5, [p3.id]: 20, [p4.id]: 10 },
      now: 2000,
    });

    // Start an active turn and log a completed turn before editing round 1
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 3000 });
    state = gameReducer(state, { type: 'NEXT_TURN', now: 11000 });

    const round1Id = state.rounds[0].id;
    const round2Id = state.rounds[1].id;
    const activeBefore = state.activeTurn;
    const historyBefore = state.turnHistory;
    const undoBefore = state.undoStack;

    // Default lowest wins: before edit totals are p1=25, p2=35, p3=40, p4=35 -> p1 leads
    expect(getPlayerStats(state)[p1.id].isLeader).toBe(true);
    expect(getPlayerStats(state)[p2.id].isLeader).toBe(false);

    // Edit round 1: raise p1 to 40, give p2 a negative bonus -10
    state = gameReducer(state, {
      type: 'UPDATE_ROUND',
      roundId: round1Id,
      scores: { [p1.id]: 40, [p2.id]: -10, [p3.id]: 20, [p4.id]: Number.NaN },
    });

    // Round order, IDs, round numbers, active turn, turn history, and undo stack preserved
    expect(state.rounds.map((r) => ({ id: r.id, round: r.round }))).toEqual([
      { id: round1Id, round: 1 },
      { id: round2Id, round: 2 },
    ]);
    expect(state.rounds[0].scores).toEqual({
      [p1.id]: 40,
      [p2.id]: -10,
      [p3.id]: 20,
      [p4.id]: 0,
    });
    expect(state.activeTurn).toBe(activeBefore);
    expect(state.turnHistory).toBe(historyBefore);
    expect(state.undoStack).toBe(undoBefore);

    // After edit totals: p1=55, p2=-5, p3=40, p4=10 -> p2 leads under lowest-wins
    const lowestStats = getPlayerStats(state);
    expect(lowestStats[p1.id].totalScore).toBe(55);
    expect(lowestStats[p2.id].totalScore).toBe(-5);
    expect(lowestStats[p4.id].totalScore).toBe(10);
    expect(lowestStats[p2.id].isLeader).toBe(true);
    expect(lowestStats[p1.id].isLeader).toBe(false);

    // Under highest-wins, p1 (55) becomes leader
    state = gameReducer(state, {
      type: 'UPDATE_SETTINGS',
      settings: { winCondition: 'highest' },
    });
    const highestStats = getPlayerStats(state);
    expect(highestStats[p1.id].isLeader).toBe(true);
    expect(highestStats[p2.id].isLeader).toBe(false);
  });

  it('ignores UPDATE_ROUND when roundId is unknown', () => {
    let state = createInitialState();
    const [p1] = state.players;
    state = gameReducer(state, {
      type: 'ADD_ROUND',
      scores: { [p1.id]: 12 },
      now: 1000,
    });

    const next = gameReducer(state, {
      type: 'UPDATE_ROUND',
      roundId: 'r_nonexistent',
      scores: { [p1.id]: 99 },
    });

    expect(next).toBe(state);
  });

  it('computes fastestMs, slowestMs, and totalMs across 0, 1, and multiple turns including 0ms', () => {
    let state = createInitialState();
    const [p1, p2, p3, p4] = state.players;

    // p1: multiple turns (15s, 6s, 24s)
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 0 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 15000 });
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 20000 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 26000 });
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 30000 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 54000 });

    // p2: single turn (10s)
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p2.id, now: 60000 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 70000 });

    // p3: 0ms turn followed by 10s turn (ensures 0ms fastestMs is not overwritten by a later turn)
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p3.id, now: 80000 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 80000 });
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p3.id, now: 90000 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 100000 });

    // p4: 0 turns
    const stats = getPlayerStats(state);

    expect(stats[p1.id]).toMatchObject({
      turnCount: 3,
      avgMs: 15000,
      fastestMs: 6000,
      slowestMs: 24000,
      totalMs: 45000,
      isSlowest: true,
      isFastest: false,
    });

    expect(stats[p2.id]).toMatchObject({
      turnCount: 1,
      avgMs: 10000,
      fastestMs: 10000,
      slowestMs: 10000,
      totalMs: 10000,
      isFastest: false,
      isSlowest: false,
    });

    expect(stats[p3.id]).toMatchObject({
      turnCount: 2,
      avgMs: 5000,
      fastestMs: 0,
      slowestMs: 10000,
      totalMs: 10000,
      isFastest: true,
      isSlowest: false,
    });

    expect(stats[p4.id]).toMatchObject({
      turnCount: 0,
      avgMs: 0,
      fastestMs: null,
      slowestMs: null,
      totalMs: 0,
      isFastest: false,
      isSlowest: false,
    });
  });
});

describe('overtime metrics & time formatting', () => {
  it('formats times as M:SS', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65000)).toBe('1:05');
    expect(formatTime(605000)).toBe('10:05');
  });

  it('ramps pulse rate safely and stays below WCAG 3Hz flash limit', () => {
    const settings = { enabled: true, thresholdSeconds: 60, rampSeconds: 60 };

    const before = computeOvertimeMetrics(59000, settings);
    expect(before.isOvertime).toBe(false);

    const atStart = computeOvertimeMetrics(60000, settings);
    expect(atStart.isOvertime).toBe(true);
    expect(atStart.playbackRate).toBeCloseTo(1.0);

    const mid = computeOvertimeMetrics(90000, settings);
    expect(mid.playbackRate).toBeCloseTo(2.0);
    expect(mid.intensity).toBeGreaterThan(atStart.intensity);

    const max = computeOvertimeMetrics(300000, settings);
    expect(max.playbackRate).toBe(OVERTIME_MAX_PLAYBACK_RATE);
    // Effective pulse frequency: playbackRate / (baseCycleMs / 1000) <= 1.25 Hz (< 3 Hz WCAG limit)
    const hz = max.playbackRate / (max.baseCycleMs / 1000);
    expect(hz).toBeLessThan(1.5);
  });
});
