import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createInitialState, gameReducer, getPlayerStats } from '../state/gameReducer';
import { formatStatDuration, summarizeTurnStats, TurnStats } from './TurnStats';

describe('TurnStats', () => {
  it('formats nullable durations with an em dash for missing turns and M:SS otherwise', () => {
    expect(formatStatDuration(null)).toBe('—');
    expect(formatStatDuration(0)).toBe('0:00');
    expect(formatStatDuration(65000)).toBe('1:05');
  });

  it('summarizes total turns and combined duration across players', () => {
    let state = createInitialState();
    const [p1, p2] = state.players;

    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 0 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 12000 });
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p2.id, now: 20000 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 45000 });

    const stats = getPlayerStats(state);
    expect(summarizeTurnStats(state.players, stats)).toEqual({
      totalTurns: 2,
      totalTimeMs: 37000,
    });
  });

  it('renders collapsed by default with total turn count', () => {
    const state = createInitialState();
    const stats = getPlayerStats(state);

    const html = renderToStaticMarkup(<TurnStats players={state.players} stats={stats} />);

    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('Show Turn Stats (0)');
    expect(html).not.toContain('Turn timing stats by player');
  });

  it('renders an accessible empty state when expanded with zero turns', () => {
    const state = createInitialState();
    const stats = getPlayerStats(state);

    const html = renderToStaticMarkup(
      <TurnStats players={state.players} stats={stats} defaultExpanded />,
    );

    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Turn stats"');
    expect(html).not.toContain('aria-labelledby=');
    expect(html).toContain('No turns recorded yet');
  });

  it('renders per-player Turns, Avg, Best, Worst, and Total time in an accessible table', () => {
    let state = createInitialState();
    const [p1, p2, p3] = state.players;

    // p1: 2 turns (10s, 20s) -> avg 0:15, best 0:10, worst 0:20, total 0:30 (fastest avg)
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 0 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 10000 });
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p1.id, now: 20000 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 40000 });

    // p2: 1 turn (1m 05s) -> avg 1:05, best 1:05, worst 1:05, total 1:05 (slowest avg)
    state = gameReducer(state, { type: 'TAP_PLAYER', playerId: p2.id, now: 50000 });
    state = gameReducer(state, { type: 'STOP_TURN', now: 115000 });

    // p3 & p4: 0 turns -> dashes
    const stats = getPlayerStats(state);
    const html = renderToStaticMarkup(
      <TurnStats players={state.players} stats={stats} defaultExpanded />,
    );

    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('Hide Turn Stats');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('role="region"');
    expect(html).toContain('Turn timing stats by player');

    for (const heading of ['Player', 'Turns', 'Avg', 'Best', 'Worst', 'Total']) {
      expect(html).toContain(`>${heading}</th>`);
    }

    expect(html).toContain(p1.name);
    expect(html).toContain(p2.name);
    expect(html).toContain(p3.name);
    expect(html).toContain('class="stats-num stat-fastest">0:15</td>');
    expect(html).toContain('class="stats-num stat-slowest">1:05</td>');
    expect(html).toContain('>0:10</td>');
    expect(html).toContain('>0:20</td>');
    expect(html).toContain('>0:30</td>');
    expect(html).toContain('>—</td>');
    expect(html).toContain('3 turns logged');
    expect(html).toContain('Total 1:35');
  });
});
