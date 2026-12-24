import { useState } from 'react';
import type { Player, RoundScore } from '../types';
import { ChevronDownIcon, ChevronUpIcon, TrashIcon } from './Icons';

interface RoundHistoryProps {
  players: Player[];
  rounds: RoundScore[];
  onDeleteLastRound: () => void;
}

export function RoundHistory({
  players,
  rounds,
  onDeleteLastRound,
}: RoundHistoryProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <section aria-label="Round history">
      <button
        type="button"
        className="history-toggle"
        aria-expanded={expanded}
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
          className="table-wrapper"
          tabIndex={0}
          role="region"
          aria-labelledby="round-history-caption"
        >
          {rounds.length === 0 ? (
            <p style={{ padding: '1rem', textAlign: 'center', margin: 0, color: 'var(--muted)', fontSize: '0.875rem' }}>
              No rounds recorded yet. Tap &ldquo;End Round&rdquo; to log scores.
            </p>
          ) : (
            <>
              <table className="history-table">
                <caption id="round-history-caption">Scores by round</caption>
                <thead>
                  <tr>
                    <th scope="col">Round</th>
                    {players.map((p) => (
                      <th key={p.id} scope="col">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((r) => (
                    <tr key={r.id}>
                      <th scope="row">#{r.round}</th>
                      {players.map((p) => (
                        <td key={p.id}>{Number(r.scores[p.id]) || 0}</td>
                      ))}
                    </tr>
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
