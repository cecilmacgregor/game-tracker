import type { ActiveTurn, Player, TurnDirection } from '../types';
import {
  ArrowRightIcon,
  DirectionIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  UndoIcon,
} from './Icons';

interface TurnControlBarProps {
  activeTurn: ActiveTurn | null;
  nextPlayer: Player | null;
  turnDirection: TurnDirection;
  canUndo: boolean;
  isOvertime: boolean;
  onNextTurn: () => void;
  onTogglePause: () => void;
  onUndo: () => void;
  onToggleDirection: () => void;
  onResetCurrentTurn: () => void;
}

export function TurnControlBar({
  activeTurn,
  nextPlayer,
  turnDirection,
  canUndo,
  isOvertime,
  onNextTurn,
  onTogglePause,
  onUndo,
  onToggleDirection,
  onResetCurrentTurn,
}: TurnControlBarProps) {
  const isPaused = Boolean(activeTurn?.isPaused);
  const nextName = nextPlayer?.name ?? 'Next';

  return (
    <div className="turn-bar" role="region" aria-label="Turn controls">
      <div className="turn-bar-inner">
        <button
          type="button"
          className={`btn-next-turn ${isOvertime && !isPaused ? 'is-overtime' : ''}`}
          onClick={onNextTurn}
        >
          <span>{activeTurn ? `Next: ${nextName}` : `Start: ${nextName}`}</span>
          <ArrowRightIcon className="icon" />
        </button>

        <div className="turn-bar-secondary">
          {activeTurn && (
            <>
              <button
                type="button"
                className={`btn-bar-action ${isPaused ? 'is-paused' : ''}`}
                onClick={onTogglePause}
                aria-label={isPaused ? 'Resume turn timer' : 'Pause turn timer'}
                title={isPaused ? 'Resume' : 'Pause'}
              >
                {isPaused ? (
                  <PlayIcon className="icon icon-sm" />
                ) : (
                  <PauseIcon className="icon icon-sm" />
                )}
                <span className="btn-label-sm">{isPaused ? 'Resume' : 'Pause'}</span>
              </button>

              <button
                type="button"
                className="btn-bar-action"
                onClick={onResetCurrentTurn}
                aria-label="Restart current turn at zero"
                title="Restart Turn"
              >
                <RotateCcwIcon className="icon icon-sm" />
              </button>
            </>
          )}

          <button
            type="button"
            className="btn-bar-action"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo last turn change"
            title="Undo"
          >
            <UndoIcon className="icon icon-sm" />
          </button>

          <button
            type="button"
            className="btn-bar-action"
            onClick={onToggleDirection}
            aria-label={
              turnDirection === 1
                ? 'Turn order clockwise — switch to reverse'
                : 'Turn order reversed — switch to clockwise'
            }
            title={turnDirection === 1 ? 'Order: Clockwise' : 'Order: Reverse'}
          >
            <DirectionIcon reverse={turnDirection === -1} className="icon icon-sm" />
          </button>
        </div>
      </div>
    </div>
  );
}
