import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { ClockIcon, PlusIcon, RotateCcwIcon, SettingsIcon } from './components/Icons';
import { OvertimeOverlay } from './components/OvertimeOverlay';
import { PlayerGrid } from './components/PlayerGrid';
import { ResetDialog } from './components/ResetDialog';
import { RoundHistory } from './components/RoundHistory';
import { RoundScoreDialog, type RoundScoreDialogMode } from './components/RoundScoreDialog';
import { ScoreChart } from './components/ScoreChart';
import { SettingsDialog } from './components/SettingsDialog';
import { TurnControlBar } from './components/TurnControlBar';
import { TurnStats } from './components/TurnStats';
import { useActiveTimer } from './hooks/useActiveTimer';
import { useTheme } from './hooks/useTheme';
import { useWakeLock } from './hooks/useWakeLock';
import {
  gameReducer,
  getNextPlayerId,
  getPlayerStats,
  type GameAction,
} from './state/gameReducer';
import { loadGameState, saveGameState } from './state/storage';
import type { GameSettings, RoundScore } from './types';
import { computeOvertimeMetrics, formatDurationCompact } from './utils/time';

export type ScoreDialogState = { kind: 'create' } | { kind: 'edit'; roundId: string };

export function resolveScoreDialogMode(
  dialogState: ScoreDialogState | null,
  rounds: RoundScore[],
): RoundScoreDialogMode | null {
  if (!dialogState) return null;
  if (dialogState.kind === 'create') return { kind: 'create', roundNumber: rounds.length + 1 };
  const round = rounds.find((r) => r.id === dialogState.roundId);
  return round ? { kind: 'edit', round } : null;
}

export function formatHeaderSubtitle(
  settings: Pick<GameSettings, 'trackScores' | 'winCondition' | 'overtime'>,
): string {
  const parts: string[] = [];
  if (settings.trackScores) {
    parts.push(
      settings.winCondition === 'lowest' ? 'Lowest wins' : 'Highest wins',
    );
  } else {
    parts.push('Timer only');
  }
  if (settings.overtime.enabled) {
    parts.push(formatDurationCompact(settings.overtime.thresholdSeconds));
  }
  return parts.join(' · ');
}

export function buildRoundSaveAction(
  scores: Record<string, number>,
  mode: RoundScoreDialogMode,
  now: number,
): GameAction {
  return mode.kind === 'edit'
    ? { type: 'UPDATE_ROUND', roundId: mode.round.id, scores }
    : { type: 'ADD_ROUND', scores, now };
}

interface AppHeaderProps {
  gameName: string;
  subtitle: string;
  trackScores: boolean;
  wakeLockActive: boolean;
  onEndRound: () => void;
  onOpenSettings: () => void;
  onOpenReset: () => void;
}

function AppHeader({
  gameName,
  subtitle,
  trackScores,
  wakeLockActive,
  onEndRound,
  onOpenSettings,
  onOpenReset,
}: AppHeaderProps) {
  return (
    <header className="top-bar">
      <div className="brand-group">
        <div className="brand-icon" aria-hidden="true">
          <ClockIcon className="icon" />
        </div>
        <div className="brand-text">
          <h1 className="app-title">{gameName}</h1>
          <p className="app-subtitle">
            <span className="app-subtitle-text">{subtitle}</span>
            {wakeLockActive && (
              <span
                className="wake-indicator"
                role="img"
                title="Screen Wake Lock active"
                aria-label="Screen Wake Lock active"
              >
                <span className="wake-dot" aria-hidden="true" />
                <span className="btn-label-sm" aria-hidden="true">Awake</span>
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="top-actions">
        {trackScores && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onEndRound}
          >
            <PlusIcon className="icon icon-sm" />
            <span>End Round</span>
          </button>
        )}

        <button
          type="button"
          className="btn btn-icon"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
        >
          <SettingsIcon className="icon" />
        </button>

        <button
          type="button"
          className="btn btn-icon"
          onClick={onOpenReset}
          aria-label="Reset options"
          title="Reset"
        >
          <RotateCcwIcon className="icon" />
        </button>
      </div>
    </header>
  );
}

export function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGameState);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scoreDialog, setScoreDialog] = useState<ScoreDialogState | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const closeScoreDialog = useCallback(() => setScoreDialog(null), []);

  const { theme, systemScheme, setTheme } = useTheme();
  const elapsedMs = useActiveTimer(state.activeTurn);

  const shouldKeepAwake =
    state.settings.wakeLockEnabled &&
    Boolean(state.activeTurn) &&
    !state.activeTurn?.isPaused;
  const wakeLock = useWakeLock(shouldKeepAwake);

  useEffect(() => {
    saveGameState(state);
  }, [state]);

  useEffect(() => {
    document.title = `${state.settings.gameName} · Game Tracker`;
  }, [state.settings.gameName]);

  const stats = useMemo(() => getPlayerStats(state), [state]);

  const nextPlayerId = useMemo(
    () =>
      getNextPlayerId(
        state.players,
        state.activeTurn?.playerId ?? null,
        state.turnDirection,
      ),
    [state.players, state.activeTurn?.playerId, state.turnDirection],
  );

  const nextPlayer = useMemo(
    () => state.players.find((p) => p.id === nextPlayerId) ?? null,
    [state.players, nextPlayerId],
  );

  const overtime = useMemo(
    () =>
      state.activeTurn
        ? computeOvertimeMetrics(elapsedMs, state.settings.overtime)
        : computeOvertimeMetrics(0, { ...state.settings.overtime, enabled: false }),
    [state.activeTurn, elapsedMs, state.settings.overtime],
  );

  const scoreDialogMode = useMemo(
    () => resolveScoreDialogMode(scoreDialog, state.rounds),
    [scoreDialog, state.rounds],
  );

  const subtitle = formatHeaderSubtitle(state.settings);

  return (
    <>
      <OvertimeOverlay
        metrics={overtime}
        isPaused={Boolean(state.activeTurn?.isPaused)}
      />

      <main className="app-shell">
        <div className="app-container">
          <AppHeader
            gameName={state.settings.gameName}
            subtitle={subtitle}
            trackScores={state.settings.trackScores}
            wakeLockActive={wakeLock.isActive}
            onEndRound={() => {
              if (state.activeTurn && !state.activeTurn.isPaused) {
                dispatch({ type: 'TOGGLE_PAUSE', now: Date.now() });
              }
              setScoreDialog({ kind: 'create' });
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenReset={() => setResetOpen(true)}
          />

          <PlayerGrid
            players={state.players}
            stats={stats}
            activeTurn={state.activeTurn}
            nextPlayerId={nextPlayerId}
            elapsedMs={elapsedMs}
            overtime={overtime}
            trackScores={state.settings.trackScores}
            winCondition={state.settings.winCondition}
            onTapPlayer={(playerId) =>
              dispatch({ type: 'TAP_PLAYER', playerId, now: Date.now() })
            }
          />

          {state.settings.trackScores && (
            <>
              <ScoreChart
                players={state.players}
                rounds={state.rounds}
                winCondition={state.settings.winCondition}
              />

              <RoundHistory
                players={state.players}
                rounds={state.rounds}
                onEditRound={(round) => setScoreDialog({ kind: 'edit', roundId: round.id })}
                onDeleteLastRound={() => dispatch({ type: 'DELETE_LAST_ROUND' })}
              />
            </>
          )}

          <TurnStats players={state.players} stats={stats} />
        </div>
      </main>

      <TurnControlBar
        activeTurn={state.activeTurn}
        nextPlayer={nextPlayer}
        turnDirection={state.turnDirection}
        canUndo={state.undoStack.length > 0}
        isOvertime={overtime.isOvertime}
        onNextTurn={() => dispatch({ type: 'NEXT_TURN', now: Date.now() })}
        onTogglePause={() => dispatch({ type: 'TOGGLE_PAUSE', now: Date.now() })}
        onUndo={() => dispatch({ type: 'UNDO_TURN', now: Date.now() })}
        onToggleDirection={() => dispatch({ type: 'TOGGLE_DIRECTION' })}
        onResetCurrentTurn={() =>
          dispatch({ type: 'RESET_CURRENT_TURN', now: Date.now() })
        }
      />

      <SettingsDialog
        open={settingsOpen}
        settings={state.settings}
        players={state.players}
        theme={theme}
        systemScheme={systemScheme}
        wakeLockSupported={wakeLock.isSupported}
        onClose={() => setSettingsOpen(false)}
        onSave={(nextSettings, nextPlayers) => {
          dispatch({ type: 'UPDATE_SETTINGS', settings: nextSettings });
          dispatch({
            type: 'UPDATE_PLAYERS',
            players: nextPlayers,
            now: Date.now(),
          });
        }}
        onChangeTheme={setTheme}
      />

      <RoundScoreDialog
        mode={scoreDialogMode}
        players={state.players}
        onClose={closeScoreDialog}
        onSave={(scores, mode) =>
          dispatch(buildRoundSaveAction(scores, mode, Date.now()))
        }
      />

      <ResetDialog
        open={resetOpen}
        trackScores={state.settings.trackScores}
        onClose={() => setResetOpen(false)}
        onResetTimers={() => dispatch({ type: 'RESET_TIMERS' })}
        onResetScores={() => dispatch({ type: 'RESET_SCORES' })}
        onNewGame={() => dispatch({ type: 'NEW_GAME' })}
      />
    </>
  );
}
