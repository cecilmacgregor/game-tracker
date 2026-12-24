import { createInitialPlayers, GAME_PRESETS, getPlayerColor } from '../presets';
import type {
  GameSettings,
  GameState,
  Player,
  PlayerStats,
  TurnDirection,
  UndoEntry,
} from '../types';
import { getActiveElapsedMs } from '../utils/time';

const MAX_UNDO_ENTRIES = 20;

export function createDefaultSettings(): GameSettings {
  const rummikub = GAME_PRESETS[0];
  return {
    gameName: rummikub.gameName,
    presetId: rummikub.id,
    winCondition: rummikub.winCondition,
    trackScores: rummikub.trackScores,
    overtime: {
      enabled: true,
      thresholdSeconds: rummikub.overtimeThresholdSeconds,
      rampSeconds: 60,
    },
    wakeLockEnabled: true,
  };
}

export function createEmptyTurnHistory(players: Player[]): Record<string, number[]> {
  const history: Record<string, number[]> = {};
  for (const p of players) {
    history[p.id] = [];
  }
  return history;
}

export function createInitialState(players: Player[] = createInitialPlayers()): GameState {
  return {
    version: 2,
    players,
    settings: createDefaultSettings(),
    turnDirection: 1,
    turnHistory: createEmptyTurnHistory(players),
    rounds: [],
    activeTurn: null,
    undoStack: [],
  };
}

export function getNextPlayerId(
  players: Player[],
  currentPlayerId: string | null,
  direction: TurnDirection,
): string | null {
  if (players.length === 0) return null;
  if (!currentPlayerId) return players[0].id;
  const currentIndex = players.findIndex((p) => p.id === currentPlayerId);
  if (currentIndex === -1) return players[0].id;
  const nextIndex = (currentIndex + direction + players.length) % players.length;
  return players[nextIndex].id;
}

export function getPlayerStats(state: GameState): Record<string, PlayerStats> {
  const stats: Record<string, PlayerStats> = {};
  let minAvg = Infinity;
  let maxAvg = -1;
  let playersWithTurns = 0;

  for (const player of state.players) {
    const turns = state.turnHistory[player.id] ?? [];
    const turnCount = turns.length;
    let totalMs = 0;
    let fastestMs: number | null = null;
    let slowestMs: number | null = null;
    for (const ms of turns) {
      totalMs += ms;
      if (fastestMs === null || ms < fastestMs) fastestMs = ms;
      if (slowestMs === null || ms > slowestMs) slowestMs = ms;
    }
    const avgMs = turnCount > 0 ? totalMs / turnCount : 0;
    const totalScore = state.rounds.reduce(
      (acc, round) => acc + (Number(round.scores[player.id]) || 0),
      0,
    );

    stats[player.id] = {
      playerId: player.id,
      avgMs,
      fastestMs,
      slowestMs,
      totalMs,
      turnCount,
      totalScore,
      isFastest: false,
      isSlowest: false,
      isLeader: false,
    };

    if (turnCount > 0) {
      playersWithTurns += 1;
      if (avgMs < minAvg) minAvg = avgMs;
      if (avgMs > maxAvg) maxAvg = avgMs;
    }
  }

  const hasRounds = state.rounds.length > 0 && state.settings.trackScores;
  const allScores = state.players.map((p) => stats[p.id].totalScore);
  const winningScore =
    allScores.length > 0
      ? state.settings.winCondition === 'lowest'
        ? Math.min(...allScores)
        : Math.max(...allScores)
      : 0;

  for (const player of state.players) {
    const s = stats[player.id];
    if (s.turnCount > 0) {
      if (playersWithTurns === 1) {
        s.isFastest = true;
      } else if (playersWithTurns >= 2 && maxAvg > minAvg) {
        if (s.avgMs === minAvg) s.isFastest = true;
        else if (s.avgMs === maxAvg) s.isSlowest = true;
      }
    }
    if (hasRounds && s.totalScore === winningScore) {
      s.isLeader = true;
    }
  }

  return stats;
}

export type GameAction =
  | { type: 'TAP_PLAYER'; playerId: string; now: number }
  | { type: 'NEXT_TURN'; now: number }
  | { type: 'TOGGLE_PAUSE'; now: number }
  | { type: 'RESET_CURRENT_TURN'; now: number }
  | { type: 'STOP_TURN'; now: number }
  | { type: 'UNDO_TURN'; now: number }
  | { type: 'TOGGLE_DIRECTION' }
  | { type: 'ADD_ROUND'; scores: Record<string, number>; now: number }
  | { type: 'UPDATE_ROUND'; roundId: string; scores: Record<string, number> }
  | { type: 'DELETE_LAST_ROUND' }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<GameSettings> }
  | { type: 'UPDATE_PLAYERS'; players: Player[]; now: number }
  | { type: 'RESET_TIMERS' }
  | { type: 'RESET_SCORES' }
  | { type: 'NEW_GAME' };

function pushUndo(stack: UndoEntry[], entry: UndoEntry): UndoEntry[] {
  const next = [...stack, entry];
  return next.length > MAX_UNDO_ENTRIES ? next.slice(next.length - MAX_UNDO_ENTRIES) : next;
}

function normalizeRoundScores(players: Player[], scores: Record<string, number>) {
  const normalized: Record<string, number> = {};
  for (const player of players) {
    const val = Number(scores[player.id]);
    normalized[player.id] = Number.isFinite(val) ? val : 0;
  }
  return normalized;
}

function addRound(state: GameState, scores: Record<string, number>, now: number): GameState {
  const stoppedState = state.activeTurn
    ? gameReducer(state, { type: 'STOP_TURN', now })
    : state;
  const nextRoundNumber = stoppedState.rounds.length + 1;
  return {
    ...stoppedState,
    rounds: [
      ...stoppedState.rounds,
      {
        id: `r_${nextRoundNumber}_${now}`,
        round: nextRoundNumber,
        scores: normalizeRoundScores(stoppedState.players, scores),
      },
    ],
  };
}

function updateRound(
  state: GameState,
  roundId: string,
  scores: Record<string, number>,
): GameState {
  const targetIndex = state.rounds.findIndex((r) => r.id === roundId);
  if (targetIndex === -1) return state;
  const normalizedScores = normalizeRoundScores(state.players, scores);
  return {
    ...state,
    rounds: state.rounds.map((r, idx) =>
      idx === targetIndex ? { ...r, scores: normalizedScores } : r,
    ),
  };
}

function transitionToPlayer(state: GameState, targetPlayerId: string, now: number): GameState {
  const prevTurn = state.activeTurn;
  let nextTurnHistory = state.turnHistory;
  let loggedPlayerId: string | null = null;
  let previousSnapshot = prevTurn;

  if (prevTurn) {
    const elapsedMs = getActiveElapsedMs(prevTurn, now);
    const prevTurns = state.turnHistory[prevTurn.playerId] ?? [];
    nextTurnHistory = {
      ...state.turnHistory,
      [prevTurn.playerId]: [...prevTurns, elapsedMs],
    };
    loggedPlayerId = prevTurn.playerId;
    previousSnapshot = {
      playerId: prevTurn.playerId,
      startedAt: null,
      accumulatedMs: elapsedMs,
      isPaused: prevTurn.isPaused,
    };
  }

  return {
    ...state,
    turnHistory: nextTurnHistory,
    activeTurn: {
      playerId: targetPlayerId,
      startedAt: now,
      accumulatedMs: 0,
      isPaused: false,
    },
    undoStack: pushUndo(state.undoStack, {
      previousActiveTurn: previousSnapshot,
      loggedPlayerId,
    }),
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'TAP_PLAYER': {
      const targetExists = state.players.some((p) => p.id === action.playerId);
      if (!targetExists) return state;

      // Tapping the active player immediately advances to the next player in turn order!
      if (state.activeTurn && state.activeTurn.playerId === action.playerId) {
        const nextId = getNextPlayerId(state.players, action.playerId, state.turnDirection);
        if (!nextId) return state;
        return transitionToPlayer(state, nextId, action.now);
      }

      return transitionToPlayer(state, action.playerId, action.now);
    }

    case 'NEXT_TURN': {
      const nextId = getNextPlayerId(
        state.players,
        state.activeTurn?.playerId ?? null,
        state.turnDirection,
      );
      if (!nextId) return state;
      return transitionToPlayer(state, nextId, action.now);
    }

    case 'TOGGLE_PAUSE': {
      if (!state.activeTurn) return state;
      if (state.activeTurn.isPaused) {
        return {
          ...state,
          activeTurn: {
            ...state.activeTurn,
            isPaused: false,
            startedAt: action.now,
          },
        };
      }
      const elapsedMs = getActiveElapsedMs(state.activeTurn, action.now);
      return {
        ...state,
        activeTurn: {
          ...state.activeTurn,
          isPaused: true,
          startedAt: null,
          accumulatedMs: elapsedMs,
        },
      };
    }

    case 'RESET_CURRENT_TURN': {
      if (!state.activeTurn) return state;
      return {
        ...state,
        activeTurn: {
          ...state.activeTurn,
          startedAt: state.activeTurn.isPaused ? null : action.now,
          accumulatedMs: 0,
        },
      };
    }

    case 'STOP_TURN': {
      if (!state.activeTurn) return state;
      const elapsedMs = getActiveElapsedMs(state.activeTurn, action.now);
      const prevTurns = state.turnHistory[state.activeTurn.playerId] ?? [];
      const previousSnapshot = {
        playerId: state.activeTurn.playerId,
        startedAt: null,
        accumulatedMs: elapsedMs,
        isPaused: state.activeTurn.isPaused,
      };
      return {
        ...state,
        turnHistory: {
          ...state.turnHistory,
          [state.activeTurn.playerId]: [...prevTurns, elapsedMs],
        },
        activeTurn: null,
        undoStack: pushUndo(state.undoStack, {
          previousActiveTurn: previousSnapshot,
          loggedPlayerId: state.activeTurn.playerId,
        }),
      };
    }

    case 'UNDO_TURN': {
      if (state.undoStack.length === 0) return state;
      const lastEntry = state.undoStack[state.undoStack.length - 1];
      const nextUndoStack = state.undoStack.slice(0, -1);

      let nextTurnHistory = state.turnHistory;
      if (lastEntry.loggedPlayerId) {
        const list = state.turnHistory[lastEntry.loggedPlayerId] ?? [];
        if (list.length > 0) {
          nextTurnHistory = {
            ...state.turnHistory,
            [lastEntry.loggedPlayerId]: list.slice(0, -1),
          };
        }
      }

      const restoredTurn = lastEntry.previousActiveTurn
        ? {
            ...lastEntry.previousActiveTurn,
            // Resume running unless it had been paused before the transition
            startedAt: lastEntry.previousActiveTurn.isPaused ? null : action.now,
          }
        : null;

      // Ensure restored player still exists in roster
      const validRestoredTurn =
        restoredTurn && state.players.some((p) => p.id === restoredTurn.playerId)
          ? restoredTurn
          : null;

      return {
        ...state,
        turnHistory: nextTurnHistory,
        activeTurn: validRestoredTurn,
        undoStack: nextUndoStack,
      };
    }

    case 'TOGGLE_DIRECTION': {
      return {
        ...state,
        turnDirection: state.turnDirection === 1 ? -1 : 1,
      };
    }

    case 'ADD_ROUND':
      return addRound(state, action.scores, action.now);

    case 'UPDATE_ROUND':
      return updateRound(state, action.roundId, action.scores);

    case 'DELETE_LAST_ROUND': {
      if (state.rounds.length === 0) return state;
      return {
        ...state,
        rounds: state.rounds.slice(0, -1),
      };
    }

    case 'UPDATE_SETTINGS': {
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.settings,
          overtime: action.settings.overtime
            ? { ...state.settings.overtime, ...action.settings.overtime }
            : state.settings.overtime,
        },
      };
    }

    case 'UPDATE_PLAYERS': {
      if (action.players.length < 2) return state;
      const normalizedPlayers = action.players.map((p, idx) => ({
        ...p,
        name: p.name.trim() || `Player ${idx + 1}`,
        color: p.color || getPlayerColor(idx),
      }));

      const nextTurnHistory: Record<string, number[]> = {};
      for (const player of normalizedPlayers) {
        nextTurnHistory[player.id] = state.turnHistory[player.id] ?? [];
      }

      const activeStillExists =
        state.activeTurn && normalizedPlayers.some((p) => p.id === state.activeTurn?.playerId);

      // Keep activeTurn intact if the active player is still in the roster
      const nextActiveTurn = activeStillExists ? state.activeTurn : null;

      return {
        ...state,
        players: normalizedPlayers,
        turnHistory: nextTurnHistory,
        activeTurn: nextActiveTurn,
      };
    }

    case 'RESET_TIMERS': {
      return {
        ...state,
        activeTurn: null,
        turnHistory: createEmptyTurnHistory(state.players),
        undoStack: [],
      };
    }

    case 'RESET_SCORES': {
      return {
        ...state,
        rounds: [],
      };
    }

    case 'NEW_GAME': {
      return {
        ...state,
        activeTurn: null,
        turnHistory: createEmptyTurnHistory(state.players),
        rounds: [],
        undoStack: [],
      };
    }

    default:
      return state;
  }
}
