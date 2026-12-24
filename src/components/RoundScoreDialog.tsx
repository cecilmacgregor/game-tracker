import { useId, useRef, useState, type FormEvent } from 'react';
import { useDialog } from '../hooks/useDialog';
import type { Player, RoundScore } from '../types';
import { CloseIcon, EditIcon, ScoreIcon } from './Icons';

export type RoundScoreDialogMode =
  | { kind: 'create'; roundNumber: number }
  | { kind: 'edit'; round: RoundScore };

interface RoundScoreDialogProps {
  mode: RoundScoreDialogMode | null;
  players: Player[];
  onClose: () => void;
  onSave: (scores: Record<string, number>, mode: RoundScoreDialogMode) => void;
}

export function buildRoundScoreDraft(players: Player[], mode: RoundScoreDialogMode) {
  const draft: Record<string, string> = {};
  for (const p of players) {
    if (mode.kind === 'edit') {
      const val = Number(mode.round.scores[p.id]);
      draft[p.id] = Number.isFinite(val) ? String(val) : '0';
    } else {
      draft[p.id] = '';
    }
  }
  return draft;
}

export function parseRoundScoreDraft(players: Player[], values: Record<string, string>) {
  const parsed: Record<string, number> = {};
  for (const p of players) {
    const num = parseInt(values[p.id] ?? '', 10);
    parsed[p.id] = Number.isNaN(num) ? 0 : num;
  }
  return parsed;
}

export function submitRoundScoreDraft(
  players: Player[],
  values: Record<string, string>,
  mode: RoundScoreDialogMode,
  onSave: (scores: Record<string, number>, mode: RoundScoreDialogMode) => void,
  onClose: () => void,
) {
  onSave(parseRoundScoreDraft(players, values), mode);
  onClose();
}

export function getRoundDialogCopy(mode: RoundScoreDialogMode) {
  if (mode.kind === 'edit') {
    return {
      title: `Edit Round ${mode.round.round}`,
      submitLabel: 'Save Changes',
      closeLabel: `Close edit round ${mode.round.round} dialog`,
    };
  }
  return {
    title: `End Round ${mode.roundNumber}`,
    submitLabel: 'Save Scores',
    closeLabel: 'Close round score dialog',
  };
}

function RoundScoreForm({
  titleId,
  mode,
  players,
  onClose,
  onSave,
}: Omit<RoundScoreDialogProps, 'mode'> & { titleId: string; mode: RoundScoreDialogMode }) {
  const [values, setValues] = useState(() => buildRoundScoreDraft(players, mode));
  const copy = getRoundDialogCopy(mode);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitRoundScoreDraft(players, values, mode, onSave, onClose);
  };

  return (
    <div className="modal-panel">
      <div className="modal-header">
        <h1 id={titleId} className="modal-title">
          {mode.kind === 'edit' ? <EditIcon className="icon" /> : <ScoreIcon className="icon" />}
          {copy.title}
        </h1>
        <button type="button" className="btn btn-icon" onClick={onClose} aria-label={copy.closeLabel}>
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
                    <span className="legend-dot" style={{ backgroundColor: player.color }} aria-hidden="true" />
                    <span>{player.name}</span>
                  </label>
                  <input
                    id={inputId}
                    type="number"
                    inputMode="numeric"
                    placeholder="0"
                    className="number-input score-number-input"
                    autoFocus={idx === 0}
                    value={values[player.id] ?? ''}
                    onChange={(e) => setValues((prev) => ({ ...prev, [player.id]: e.target.value }))}
                  />
                </div>
              );
            })}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">{copy.submitLabel}</button>
        </div>
      </form>
    </div>
  );
}

export function RoundScoreDialog({ mode, players, onClose, onSave }: RoundScoreDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  useDialog(dialogRef, mode !== null, onClose);
  const formKey = mode ? (mode.kind === 'edit' ? `edit-${mode.round.id}` : `create-${mode.roundNumber}`) : null;

  return (
    <dialog
      ref={dialogRef}
      className="dialog-md"
      aria-labelledby={mode ? titleId : undefined}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {mode && (
        <RoundScoreForm
          key={formKey}
          titleId={titleId}
          mode={mode}
          players={players}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </dialog>
  );
}
