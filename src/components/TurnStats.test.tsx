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

  it('renders an empty state without a nested landmark or spurious tab stop when zero turns exist', () => {
    const state = createInitialState();
    const stats = getPlayerStats(state);

    const html = renderToStaticMarkup(
      <TurnStats players={state.players} stats={stats} defaultExpanded />,
    );

    const controlsId = html.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controlsId).toBeTruthy();
    expect(html).toContain(`<div id="${controlsId}"`);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('<section aria-label="Turn stats">');
    expect(html).not.toContain('role="region"');
    expect(html).not.toContain('tabindex="0"');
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

    const controlsId = html.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controlsId).toBeTruthy();
    expect(html).toContain(`<div id="${controlsId}"`);
    const labelledBy = html.match(/role="region"[^>]*aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`<caption id="${labelledBy}"`);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('Hide Turn Stats');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('Turn timing stats by player');

    for (const heading of ['Player', 'Turns', 'Avg', 'Best', 'Worst', 'Total']) {
      expect(html).toContain(`>${heading}</th>`);
    }

    expect(html).toContain(p3.name);
    expect(html).toContain(
      `${p1.name}</span></span></th>` +
        `<td class="stats-num">2</td>` +
        `<td class="stats-num stat-fastest"><span class="stat-cue" aria-hidden="true">↓</span>0:15<span class="sr-only"> (fastest average)</span></td>` +
        `<td class="stats-num">0:10</td>` +
        `<td class="stats-num">0:20</td>` +
        `<td class="stats-num">0:30</td>`,
    );
    expect(html).toContain(
      `${p2.name}</span></span></th>` +
        `<td class="stats-num">1</td>` +
        `<td class="stats-num stat-slowest"><span class="stat-cue" aria-hidden="true">↑</span>1:05<span class="sr-only"> (slowest average)</span></td>` +
        `<td class="stats-num">1:05</td>` +
        `<td class="stats-num">1:05</td>` +
        `<td class="stats-num">1:05</td>`,
    );
    expect(html).toContain('>—</td>');
    expect(html).toContain('3 turns logged');
    expect(html).toContain('Total 1:35');
  });
});
