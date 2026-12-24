export type WinCondition = 'lowest' | 'highest';
export type TurnDirection = 1 | -1;
export type ThemePreference = 'system' | 'light' | 'dark';

export interface Player {
  id: string;
  name: string;
  color: string;
}

export interface OvertimeSettings {
  enabled: boolean;
  /** Seconds before overtime alert begins pulsing */
  thresholdSeconds: number;
  /** Seconds after threshold to reach peak urgency */
  rampSeconds: number;
}

export interface GameSettings {
  gameName: string;
  presetId: string;
  winCondition: WinCondition;
  trackScores: boolean;
  overtime: OvertimeSettings;
  wakeLockEnabled: boolean;
}

export interface RoundScore {
  id: string;
  round: number;
  /** Map of playerId -> points scored in this round */
  scores: Record<string, number>;
}

export interface ActiveTurn {
  playerId: string;
  /** Wall-clock ms when current running segment started, or null when paused */
  startedAt: number | null;
  /** Milliseconds accumulated prior to the current running segment */
  accumulatedMs: number;
  isPaused: boolean;
}

export interface UndoEntry {
  previousActiveTurn: ActiveTurn | null;
  /** If a turn was logged when transitioning, which player's last turn to pop */
  loggedPlayerId: string | null;
}

export interface GameState {
  version: 2;
  players: Player[];
  settings: GameSettings;
  turnDirection: TurnDirection;
  /** Map of playerId -> array of turn durations in milliseconds */
  turnHistory: Record<string, number[]>;
  rounds: RoundScore[];
  activeTurn: ActiveTurn | null;
  undoStack: UndoEntry[];
}

export interface PlayerStats {
  playerId: string;
  avgMs: number;
  fastestMs: number | null;
  slowestMs: number | null;
  totalMs: number;
  lastMs: number | null;
  turnCount: number;
  totalScore: number;
  isFastest: boolean;
  isSlowest: boolean;
  isLeader: boolean;
}

export interface GamePreset {
  id: string;
  label: string;
  gameName: string;
  winCondition: WinCondition;
  trackScores: boolean;
  overtimeThresholdSeconds: number;
  description: string;
}
