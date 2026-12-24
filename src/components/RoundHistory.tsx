import { useId, useState } from 'react';
import type { Player, RoundScore } from '../types';
import { ChevronDownIcon, ChevronUpIcon, EditIcon, TrashIcon } from './Icons';

export function RoundHistoryRow({
  round,
  players,
  onEditRound,
}: { round: RoundScore; players: Player[]; onEditRound: (round: RoundScore) => void }) {
  return (
    <tr>
      <th scope="row">#{round.round}</th>
      {players.map((p) => (
        <td key={p.id}>{Number(round.scores[p.id]) || 0}</td>
      ))}
      <td className="history-action-cell">
        <button type="button" className="btn btn-ghost history-edit-btn" onClick={() => onEditRound(round)} aria-label={`Edit Round #${round.round}`}>
          <EditIcon className="icon icon-sm" />
          <span>Edit</span>
        </button>
      </td>
    </tr>
  );
}

interface RoundHistoryProps {
  players: Player[];
  rounds: RoundScore[];
  onEditRound: (round: RoundScore) => void;
  onDeleteLastRound: () => void;
  defaultExpanded?: boolean;
}

export function RoundHistory({
  players,
  rounds,
  onEditRound,
  onDeleteLastRound,
  defaultExpanded = false,
}: RoundHistoryProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const captionId = useId();
  const panelId = useId();

  return (
    <section aria-label="Round history">
      <button
        type="button"
        className="history-toggle"
        aria-expanded={expanded}
        aria-controls={expanded ? panelId : undefined}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {expanded ? (
          <ChevronUpIcon className="icon icon-sm" />
        ) : (
          <ChevronDownIcon className="icon icon-sm" />
        )}
        <span>
          {expanded ? 'Hide Round History' : `Show Round History (${rounds.length})`}
        </span>
      </button>

      {expanded && (
        <div
          id={panelId}
          className="table-wrapper"
          tabIndex={0}
          role="region"
          aria-labelledby={rounds.length > 0 ? captionId : undefined}
          aria-label={rounds.length === 0 ? 'Round history' : undefined}
        >
          {rounds.length === 0 ? (
            <p className="stats-empty">
              No rounds recorded yet. Tap &ldquo;End Round&rdquo; to log scores.
            </p>
          ) : (
            <>
              <table className="history-table">
                <caption id={captionId}>Scores by round</caption>
                <thead>
                  <tr>
                    <th scope="col">Round</th>
                    {players.map((p) => (
                      <th key={p.id} scope="col">
                        {p.name}
                      </th>
                    ))}
                    <th scope="col" className="history-action-col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((r) => (
                    <RoundHistoryRow key={r.id} round={r} players={players} onEditRound={onEditRound} />
                  ))}
                </tbody>
              </table>
              <div className="history-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={onDeleteLastRound}
                >
                  <TrashIcon className="icon icon-sm" />
                  Delete Round #{rounds[rounds.length - 1].round}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
