import { useId, useRef } from 'react';
import { useDialog } from '../hooks/useDialog';
import { ClockIcon, CloseIcon, RotateCcwIcon, TrashIcon } from './Icons';

interface ResetDialogProps {
  open: boolean;
  trackScores: boolean;
  onClose: () => void;
  onResetTimers: () => void;
  onResetScores: () => void;
  onNewGame: () => void;
}

export function ResetDialog({
  open,
  trackScores,
  onClose,
  onResetTimers,
  onResetScores,
  onNewGame,
}: ResetDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  useDialog(dialogRef, open, onClose);

  return (
    <dialog
      ref={dialogRef}
      className="dialog-sm"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h1 id={titleId} className="modal-title">
            <RotateCcwIcon className="icon" />
            Reset Options
          </h1>
          <button
            type="button"
            className="btn btn-icon"
            onClick={onClose}
            aria-label="Close reset options"
          >
            <CloseIcon className="icon" />
          </button>
        </div>

        <div className="modal-body">
          <button
            type="button"
            className="reset-option"
            onClick={() => {
              onResetTimers();
              onClose();
            }}
          >
            <ClockIcon className="icon" />
            <span>
              <span className="reset-option-title">Reset Timers Only</span>
              <span className="reset-option-desc">
                Clears turn history and averages, keeps scores.
              </span>
            </span>
          </button>

          {trackScores && (
            <button
              type="button"
              className="reset-option"
              onClick={() => {
                onResetScores();
                onClose();
              }}
            >
              <RotateCcwIcon className="icon" />
              <span>
                <span className="reset-option-title">Reset Scores Only</span>
                <span className="reset-option-desc">
                  Clears all rounds and points, keeps turn averages.
                </span>
              </span>
            </button>
          )}

          <button
            type="button"
            className="reset-option opt-danger"
            onClick={() => {
              onNewGame();
              onClose();
            }}
          >
            <TrashIcon className="icon" />
            <span>
              <span className="reset-option-title">New Game</span>
              <span className="reset-option-desc">
                Clears all timers and scores (keeps players &amp; settings).
              </span>
            </span>
          </button>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" autoFocus onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </dialog>
  );
}
