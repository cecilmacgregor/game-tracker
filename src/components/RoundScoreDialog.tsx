import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useDialog } from '../hooks/useDialog';
import type { Player } from '../types';
import { CloseIcon, ScoreIcon } from './Icons';

interface RoundScoreDialogProps {
  open: boolean;
  roundNumber: number;
  players: Player[];
  onClose: () => void;
  onSaveRound: (scores: Record<string, number>) => void;
}

export function RoundScoreDialog({
  open,
  roundNumber,
  players,
  onClose,
  onSaveRound,
}: RoundScoreDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  useDialog(dialogRef, open, onClose);

  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      const initial: Record<string, string> = {};
      for (const p of players) {
        initial[p.id] = '';
      }
      setValues(initial);
    }
  }, [open, players]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed: Record<string, number> = {};
    for (const p of players) {
      const num = parseInt(values[p.id] ?? '', 10);
      parsed[p.id] = Number.isNaN(num) ? 0 : num;
    }
    onSaveRound(parsed);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog-md"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h1 id={titleId} className="modal-title">
            <ScoreIcon className="icon" />
            End Round {roundNumber}
          </h1>
          <button
            type="button"
            className="btn btn-icon"
            onClick={onClose}
            aria-label="Close round score dialog"
          >
            <CloseIcon className="icon" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="score-entry-grid">
              {players.map((player, idx) => {
                const inputId = `score-input-${player.id}`;
                return (
                  <div key={player.id}>
                    <label htmlFor={inputId} className="score-field-label">
                      <span
                        className="legend-dot"
                        style={{ backgroundColor: player.color }}
                        aria-hidden="true"
                      />
                      <span>{player.name}</span>
                    </label>
                    <input
                      id={inputId}
                      type="number"
                      inputMode="numeric"
                      placeholder="0"
                      className="number-input"
                      style={{
                        fontSize: '1.125rem',
                        fontFamily:
                          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                      autoFocus={idx === 0}
                      value={values[player.id] ?? ''}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [player.id]: e.target.value,
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Scores
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
