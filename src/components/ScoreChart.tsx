import type { Player, RoundScore, WinCondition } from '../types';
import { ChartIcon } from './Icons';

interface ScoreChartProps {
  players: Player[];
  rounds: RoundScore[];
  winCondition: WinCondition;
}

export function ScoreChart({ players, rounds, winCondition }: ScoreChartProps) {
  if (rounds.length === 0) return null;

  const cumulative: Record<string, number> = {};
  for (const p of players) {
    cumulative[p.id] = 0;
  }

  const dataPoints: Array<{ round: number; values: Record<string, number> }> = [
    { round: 0, values: { ...cumulative } },
  ];

  for (const r of rounds) {
    for (const p of players) {
      cumulative[p.id] += Number(r.scores[p.id]) || 0;
    }
    dataPoints.push({ round: r.round, values: { ...cumulative } });
  }

  let minVal = 0;
  let maxVal = 0;
  for (const pt of dataPoints) {
    for (const p of players) {
      const v = pt.values[p.id];
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }
  }

  const pad = Math.max(Math.abs(maxVal - minVal) * 0.12, 10);
  maxVal += pad;
  minVal -= pad;
  const range = maxVal - minVal || 1;

  const width = 760;
  const height = 200;
  const padX = 44;
  const padY = 20;
  const graphW = width - padX * 2;
  const graphH = height - padY * 2;

  const getX = (i: number) =>
    padX + (i / (dataPoints.length - 1 || 1)) * graphW;
  const getY = (val: number) =>
    padY + graphH - ((val - minVal) / range) * graphH;

  return (
    <section className="section-card" aria-label="Score trajectory chart">
      <div className="section-header">
        <h3 className="section-title">
          <ChartIcon className="icon icon-sm" />
          Score Trajectory
        </h3>
        <span className="pill-note">
          {winCondition === 'lowest' ? 'Lower is better' : 'Higher is better'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="Cumulative score trajectory across rounds"
      >
        {minVal < 0 && maxVal > 0 && (
          <line
            x1={padX}
            y1={getY(0)}
            x2={width - padX}
            y2={getY(0)}
            stroke="currentColor"
            strokeOpacity={0.28}
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        )}

        {players.map((player) => {
          const points = dataPoints
            .map((pt, i) => `${getX(i).toFixed(1)},${getY(pt.values[player.id]).toFixed(1)}`)
            .join(' ');
          const lastPt = dataPoints[dataPoints.length - 1];

          return (
            <g key={player.id}>
              <polyline
                points={points}
                fill="none"
                stroke={player.color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={getX(dataPoints.length - 1)}
                cy={getY(lastPt.values[player.id])}
                r={4.5}
                fill={player.color}
              />
            </g>
          );
        })}
      </svg>

      <div className="chart-legend">
        {players.map((player) => (
          <div key={player.id} className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: player.color }} />
            <span>{player.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
