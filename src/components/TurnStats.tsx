import type { Player, PlayerStats } from '../types';
import { formatTime } from '../utils/time';
import { CollapsibleTableSection } from './CollapsibleTableSection';

export function formatStatDuration(ms: number | null): string {
  return ms === null ? '—' : formatTime(ms);
}

export function summarizeTurnStats(players: Player[], stats: Record<string, PlayerStats>) {
  return players.reduce(
    (acc, p) => {
      const s = stats[p.id];
      return s
        ? {
            totalTurns: acc.totalTurns + s.turnCount,
            totalTimeMs: acc.totalTimeMs + s.totalMs,
          }
        : acc;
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
  const { totalTurns, totalTimeMs } = summarizeTurnStats(players, stats);

  return (
    <CollapsibleTableSection
      sectionLabel="Turn stats"
      showLabel={`Show Turn Stats (${totalTurns})`}
      hideLabel="Hide Turn Stats"
      isEmpty={totalTurns === 0}
      emptyMessage="No turns recorded yet. Tap a player card to start timing."
      defaultExpanded={defaultExpanded}
    >
      {(captionId) => (
        <>
          <table className="history-table stats-table">
            <caption id={captionId}>Turn timing stats by player</caption>
            <thead>
              <tr>
                <th scope="col">Player</th>
                {(['Turns', 'Avg', 'Best', 'Worst', 'Total'] as const).map((col) => (
                  <th key={col} scope="col" className="stats-num">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {players.map((player) => {
                const pStats = stats[player.id];
                const hasTurns = Boolean(pStats && pStats.turnCount > 0);
                const avgTone = pStats?.isFastest
                  ? 'stat-fastest'
                  : pStats?.isSlowest
                    ? 'stat-slowest'
                    : '';
                const avgCue = pStats?.isFastest ? '↓' : pStats?.isSlowest ? '↑' : null;
                const avgLabel = pStats?.isFastest
                  ? ' (fastest average)'
                  : pStats?.isSlowest
                    ? ' (slowest average)'
                    : null;

                return (
                  <tr key={player.id}>
                    <th scope="row">
                      <span className="stats-player-cell">
                        <span
                          className="legend-dot"
                          style={{ backgroundColor: player.color }}
                          aria-hidden="true"
                        />
                        <span className="stats-player-name">{player.name}</span>
                      </span>
                    </th>
                    <td className="stats-num">{pStats?.turnCount ?? 0}</td>
                    <td className={avgTone ? `stats-num ${avgTone}` : 'stats-num'}>
                      {avgCue && (
                        <span className="stat-cue" aria-hidden="true">
                          {avgCue}
                        </span>
                      )}
                      {formatStatDuration(hasTurns ? pStats.avgMs : null)}
                      {avgLabel && <span className="sr-only">{avgLabel}</span>}
                    </td>
                    <td className="stats-num">
                      {formatStatDuration(pStats?.fastestMs ?? null)}
                    </td>
                    <td className="stats-num">
                      {formatStatDuration(pStats?.slowestMs ?? null)}
                    </td>
                    <td className="stats-num">
                      {formatStatDuration(hasTurns ? pStats.totalMs : null)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="stats-footer">
            <span>
              {totalTurns} {totalTurns === 1 ? 'turn' : 'turns'} logged
            </span>
            <span className="stats-footer-total">Total {formatTime(totalTimeMs)}</span>
          </div>
        </>
      )}
    </CollapsibleTableSection>
  );
}
