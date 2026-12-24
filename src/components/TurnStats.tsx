import { useId, useState } from 'react';
import type { Player, PlayerStats } from '../types';
import { formatTime } from '../utils/time';
import { ChevronDownIcon, ChevronUpIcon } from './Icons';

export function formatStatDuration(ms: number | null): string {
  return ms === null ? '—' : formatTime(ms);
}

export function summarizeTurnStats(players: Player[], stats: Record<string, PlayerStats>) {
  return players.reduce(
    (acc, p) => {
      const s = stats[p.id];
      return s ? { totalTurns: acc.totalTurns + s.turnCount, totalTimeMs: acc.totalTimeMs + s.totalMs } : acc;
    },
    { totalTurns: 0, totalTimeMs: 0 },
  );
}

interface TurnStatsProps {
  players: Player[];
  stats: Record<string, PlayerStats>;
  defaultExpanded?: boolean;
}

export function TurnStats({ players, stats, defaultExpanded = false }: TurnStatsProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const captionId = useId();
  const panelId = useId();
  const { totalTurns, totalTimeMs } = summarizeTurnStats(players, stats);

  return (
    <section aria-label="Turn stats">
      <button
        type="button"
        className="history-toggle"
        aria-expanded={expanded}
        aria-controls={expanded ? panelId : undefined}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {expanded ? <ChevronUpIcon className="icon icon-sm" /> : <ChevronDownIcon className="icon icon-sm" />}
        <span>{expanded ? 'Hide Turn Stats' : `Show Turn Stats (${totalTurns})`}</span>
      </button>

      {expanded && (
        <div
          id={panelId}
          className="table-wrapper"
          tabIndex={0}
          role="region"
          aria-labelledby={totalTurns > 0 ? captionId : undefined}
          aria-label={totalTurns === 0 ? 'Turn stats' : undefined}
        >
          {totalTurns === 0 ? (
            <p className="stats-empty">No turns recorded yet. Tap a player card to start timing.</p>
          ) : (
            <>
              <table className="history-table stats-table">
                <caption id={captionId}>Turn timing stats by player</caption>
                <thead>
                  <tr>
                    <th scope="col">Player</th>
                    {(['Turns', 'Avg', 'Best', 'Worst', 'Total'] as const).map((col) => (
                      <th key={col} scope="col" className="stats-num">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {players.map((player) => {
                    const pStats = stats[player.id];
                    const hasTurns = Boolean(pStats && pStats.turnCount > 0);
                    const avgTone = pStats?.isFastest ? 'stat-fastest' : pStats?.isSlowest ? 'stat-slowest' : '';
                    return (
                      <tr key={player.id}>
                        <th scope="row">
                          <span className="stats-player-cell">
                            <span className="legend-dot" style={{ backgroundColor: player.color }} aria-hidden="true" />
                            <span className="stats-player-name">{player.name}</span>
                          </span>
                        </th>
                        <td className="stats-num">{pStats?.turnCount ?? 0}</td>
                        <td className={avgTone ? `stats-num ${avgTone}` : 'stats-num'}>
                          {hasTurns ? formatStatDuration(pStats.avgMs) : '—'}
                        </td>
                        <td className="stats-num">{formatStatDuration(pStats?.fastestMs ?? null)}</td>
                        <td className="stats-num">{formatStatDuration(pStats?.slowestMs ?? null)}</td>
                        <td className="stats-num">{hasTurns ? formatStatDuration(pStats.totalMs) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="stats-footer">
                <span>{totalTurns} {totalTurns === 1 ? 'turn' : 'turns'} logged</span>
                <span className="stats-footer-total">Total {formatTime(totalTimeMs)}</span>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
