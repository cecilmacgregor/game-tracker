import type { ActiveTurn, Player, PlayerStats, WinCondition } from '../types';
import { formatTime, type OvertimeMetrics } from '../utils/time';
import { TrophyIcon } from './Icons';

export type PlayerCardTurnState = 'inactive' | 'running' | 'paused';

export function getPlayerCardTurnState(
  activeTurn: ActiveTurn | null,
  playerId: string,
): PlayerCardTurnState {
  if (activeTurn?.playerId !== playerId) return 'inactive';
  return activeTurn.isPaused ? 'paused' : 'running';
}

export function getPlayerTimerLabel(turnState: PlayerCardTurnState): string {
  switch (turnState) {
    case 'running':
      return 'Tap to pass';
    case 'paused':
      return 'Paused';
    case 'inactive':
      return 'Avg Turn';
  }
}

interface PlayerGridProps {
  players: Player[];
  stats: Record<string, PlayerStats>;
  activeTurn: ActiveTurn | null;
  nextPlayerId: string | null;
  elapsedMs: number;
  overtime: OvertimeMetrics;
  trackScores: boolean;
  winCondition: WinCondition;
  onTapPlayer: (playerId: string) => void;
}

export function PlayerGrid({
  players,
  stats,
  activeTurn,
  nextPlayerId,
  elapsedMs,
  overtime,
  trackScores,
  winCondition,
  onTapPlayer,
}: PlayerGridProps) {
  const colsClass =
    players.length === 2 || players.length === 4 ? 'cols-2' : 'cols-3';

  return (
    <section className="player-grid-wrap" aria-label="Players">
      <div className={`player-grid ${colsClass}`}>
        {players.map((player, index) => {
          const turnState = getPlayerCardTurnState(activeTurn, player.id);
          const isCurrentTurn = turnState !== 'inactive';
          const isPaused = turnState === 'paused';
          const isUpNext = Boolean(activeTurn) && !isCurrentTurn && nextPlayerId === player.id;
          const pStats = stats[player.id];
          const hasTurns = pStats.turnCount > 0;

          const cardClasses = ['player-card'];
          if (isCurrentTurn) {
            cardClasses.push('is-active');
            if (isPaused) cardClasses.push('is-paused');
            if (overtime.isOvertime) cardClasses.push('is-overtime');
          } else {
            if (pStats.isFastest) cardClasses.push('is-fastest');
            else if (pStats.isSlowest) cardClasses.push('is-slowest');
            if (isUpNext) cardClasses.push('is-next');
          }

          const scoreToneClass =
            pStats.totalScore === 0
              ? ''
              : winCondition === 'lowest'
                ? pStats.totalScore > 0
                  ? 'score-bad'
                  : 'score-good'
                : pStats.totalScore > 0
                  ? 'score-good'
                  : 'score-bad';

          const timerLabel = getPlayerTimerLabel(turnState);

          return (
            <button
              key={player.id}
              type="button"
              className={cardClasses.join(' ')}
              onClick={() => onTapPlayer(player.id)}
              aria-pressed={isCurrentTurn}
            >
              <div className="card-top">
                <div className="card-identity">
                  <div className="card-name-row">
                    <span
                      className="seat-dot"
                      style={{ backgroundColor: player.color }}
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <h2 className="player-name">{player.name}</h2>
                  </div>
                  <div className="player-meta-row">
                    <span>
                      {pStats.turnCount} {pStats.turnCount === 1 ? 'turn' : 'turns'}
                    </span>
                    {isUpNext && <span className="next-tag">Next</span>}
                  </div>
                </div>

                {trackScores && (
                  <div className="score-pill">
                    <span className="score-pill-label">Pts</span>
                    <span className={`score-pill-value ${scoreToneClass}`}>
                      {pStats.totalScore}
                    </span>
                  </div>
                )}
              </div>

              <div className="card-timer">
                <span className="timer-label">{timerLabel}</span>
                <span className="timer-value">
                  {isCurrentTurn
                    ? formatTime(elapsedMs)
                    : hasTurns
                      ? formatTime(pStats.avgMs)
                      : '--:--'}
                </span>
                {isCurrentTurn && overtime.isOvertime && (
                  <span className="overtime-chip">
                    +{formatTime(overtime.overtimeMs)} overtime
                  </span>
                )}
              </div>

              {trackScores && !isCurrentTurn && pStats.isLeader && (
                <span className="winner-badge" title="Current Leader" aria-label="Current Leader">
                  <TrophyIcon className="icon icon-sm" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
