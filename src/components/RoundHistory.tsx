import type { Player, RoundScore } from '../types';
import { CollapsibleTableSection } from './CollapsibleTableSection';
import { EditIcon, TrashIcon } from './Icons';

export function RoundHistoryRow({
  round,
  players,
  onEditRound,
}: {
  round: RoundScore;
  players: Player[];
  onEditRound: (round: RoundScore) => void;
}) {
  return (
    <tr>
      <th scope="row">#{round.round}</th>
      {players.map((p) => (
        <td key={p.id}>{Number(round.scores[p.id]) || 0}</td>
      ))}
      <td className="history-action-cell">
        <button
          type="button"
          className="btn btn-ghost history-edit-btn"
          onClick={() => onEditRound(round)}
          aria-label={`Edit Round #${round.round}`}
        >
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
  return (
    <CollapsibleTableSection
      sectionLabel="Round history"
      showLabel={`Show Round History (${rounds.length})`}
      hideLabel="Hide Round History"
      isEmpty={rounds.length === 0}
      emptyMessage={<>No rounds recorded yet. Tap &ldquo;End Round&rdquo; to log scores.</>}
      defaultExpanded={defaultExpanded}
    >
      {(captionId) => (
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
                <RoundHistoryRow
                  key={r.id}
                  round={r}
                  players={players}
                  onEditRound={onEditRound}
                />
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
    </CollapsibleTableSection>
  );
}
