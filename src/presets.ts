import type { GamePreset, Player } from './types';

export const PLAYER_COLORS = [
  '#2563eb', // Blue
  '#db2777', // Pink
  '#059669', // Emerald
  '#d97706', // Amber
  '#7c3aed', // Violet
  '#dc2626', // Red
  '#0891b2', // Cyan
  '#65a30d', // Lime
] as const;

export const getPlayerColor = (index: number): string =>
  PLAYER_COLORS[index % PLAYER_COLORS.length];

export const GAME_PRESETS: GamePreset[] = [
  {
    id: 'rummikub',
    label: 'Rummikub',
    gameName: 'Rummikub',
    winCondition: 'lowest',
    trackScores: true,
    overtimeThresholdSeconds: 60,
    description: 'Lowest score wins · 1 min turn alert',
  },
  {
    id: 'uno',
    label: 'Uno',
    gameName: 'Uno',
    winCondition: 'lowest',
    trackScores: true,
    overtimeThresholdSeconds: 30,
    description: 'Lowest score wins · 30s turn alert',
  },
  {
    id: 'hearts',
    label: 'Hearts / Golf',
    gameName: 'Hearts',
    winCondition: 'lowest',
    trackScores: true,
    overtimeThresholdSeconds: 45,
    description: 'Lowest score wins · 45s turn alert',
  },
  {
    id: 'high-score',
    label: 'High-Score Game',
    gameName: 'Game Night',
    winCondition: 'highest',
    trackScores: true,
    overtimeThresholdSeconds: 90,
    description: 'Highest score wins · 90s turn alert',
  },
  {
    id: 'timer-only',
    label: 'Timer Only',
    gameName: 'Turn Timer',
    winCondition: 'lowest',
    trackScores: false,
    overtimeThresholdSeconds: 60,
    description: 'No scoreboard · 1 min turn alert',
  },
];

export const DEFAULT_PLAYER_NAMES = ['Cecil', 'Mom', 'Dad', 'Madelyn'];

export const createInitialPlayers = (names: string[] = DEFAULT_PLAYER_NAMES): Player[] =>
  names.map((name, idx) => ({
    id: `p_${idx + 1}_${name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'player'}`,
    name,
    color: getPlayerColor(idx),
  }));
