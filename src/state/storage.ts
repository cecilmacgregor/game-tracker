import { getPlayerColor } from '../presets';
import type { GameState, Player, RoundScore } from '../types';
import { createDefaultSettings, createInitialState } from './gameReducer';

const STORAGE_KEY_V2 = 'game_tracker_state_v2';
const LEGACY_STORAGE_KEY_V1 = 'rummikub_tracker_state_v1';

function migrateLegacyV1(): GameState | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      players?: unknown;
      turnHistory?: Record<string, number[]>;
      scores?: Array<Record<string, number>>;
    };
    if (!Array.isArray(parsed.players) || parsed.players.length < 2) return null;

    const players: Player[] = parsed.players
      .filter((name): name is string => typeof name === 'string' && name.trim().length > 0)
      .map((name, idx) => ({
        id: `p_migrated_${idx + 1}`,
        name: name.trim(),
        color: getPlayerColor(idx),
      }));

    if (players.length < 2) return null;

    const turnHistory: Record<string, number[]> = {};
    for (const p of players) {
      const legacyTurns = parsed.turnHistory?.[p.name];
      turnHistory[p.id] = Array.isArray(legacyTurns)
        ? legacyTurns.filter((n) => typeof n === 'number' && Number.isFinite(n))
        : [];
    }

    const rounds: RoundScore[] = Array.isArray(parsed.scores)
      ? parsed.scores.map((row, idx) => {
          const scores: Record<string, number> = {};
          for (const p of players) {
            scores[p.id] = Number(row[p.name]) || 0;
          }
          return {
            id: `r_migrated_${idx + 1}`,
            round: typeof row.round === 'number' ? row.round : idx + 1,
            scores,
          };
        })
      : [];

    return {
      version: 2,
      players,
      settings: createDefaultSettings(),
      turnDirection: 1,
      turnHistory,
      rounds,
      activeTurn: null,
      undoStack: [],
    };
  } catch {
    return null;
  }
}

export function loadGameState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_V2);
    if (!raw) {
      return migrateLegacyV1() ?? createInitialState();
    }
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (
      parsed.version !== 2 ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 2
    ) {
      return createInitialState();
    }

    const defaultSettings = createDefaultSettings();
    const settings = {
      ...defaultSettings,
      ...parsed.settings,
      overtime: {
        ...defaultSettings.overtime,
        ...parsed.settings?.overtime,
      },
    };

    const turnHistory: Record<string, number[]> = {};
    for (const p of parsed.players) {
      const list = parsed.turnHistory?.[p.id];
      turnHistory[p.id] = Array.isArray(list) ? list : [];
    }

    return {
      version: 2,
      players: parsed.players,
      settings,
      turnDirection: parsed.turnDirection === -1 ? -1 : 1,
      turnHistory,
      rounds: Array.isArray(parsed.rounds) ? parsed.rounds : [],
      activeTurn: parsed.activeTurn ?? null,
      undoStack: Array.isArray(parsed.undoStack) ? parsed.undoStack : [],
    };
  } catch {
    return createInitialState();
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}
