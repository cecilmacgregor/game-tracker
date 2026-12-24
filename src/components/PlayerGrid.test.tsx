import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createInitialState, getPlayerStats } from '../state/gameReducer';
import { computeOvertimeMetrics } from '../utils/time';
import {
  getPlayerCardTurnState,
  getPlayerTimerLabel,
  PlayerGrid,
} from './PlayerGrid';

describe('PlayerGrid card timer labels', () => {
  it('maps activeTurn and playerId to an explicit turn state', () => {
    expect(getPlayerCardTurnState(null, 'p1')).toBe('inactive');
    expect(
      getPlayerCardTurnState(
        { playerId: 'p2', startedAt: 1000, accumulatedMs: 0, isPaused: false },
        'p1',
      ),
    ).toBe('inactive');
    expect(
      getPlayerCardTurnState(
        { playerId: 'p1', startedAt: 1000, accumulatedMs: 0, isPaused: false },
        'p1',
      ),
    ).toBe('running');
    expect(
      getPlayerCardTurnState(
        { playerId: 'p1', startedAt: null, accumulatedMs: 3000, isPaused: true },
        'p1',
      ),
    ).toBe('paused');
  });

  it('uses compact single-line labels for running, paused, and inactive cards', () => {
    expect(getPlayerTimerLabel('running')).toBe('Tap to pass');
    expect(getPlayerTimerLabel('paused')).toBe('Paused');
    expect(getPlayerTimerLabel('inactive')).toBe('Avg Turn');
  });

  it('renders compact labels in PlayerGrid markup without wrapping active copy', () => {
    const state = createInitialState();
    const [p1, p2] = state.players;
    const stats = getPlayerStats(state);
    const overtime = computeOvertimeMetrics(0, {
      ...state.settings.overtime,
      enabled: false,
    });

    const activeHtml = renderToStaticMarkup(
      <PlayerGrid
        players={state.players}
        stats={stats}
        activeTurn={{
          playerId: p1.id,
          startedAt: 1000,
          accumulatedMs: 0,
          isPaused: false,
        }}
        nextPlayerId={p2.id}
        elapsedMs={4000}
        overtime={overtime}
        trackScores={true}
        winCondition="lowest"
        onTapPlayer={() => {}}
      />,
    );

    expect(activeHtml).toContain('<span class="timer-label">Tap to pass</span>');
    expect(activeHtml).toContain('<span class="timer-label">Avg Turn</span>');
    expect(activeHtml).not.toContain('Your Turn · Tap to Pass');

    const pausedHtml = renderToStaticMarkup(
      <PlayerGrid
        players={state.players}
        stats={stats}
        activeTurn={{
          playerId: p1.id,
          startedAt: null,
          accumulatedMs: 4000,
          isPaused: true,
        }}
        nextPlayerId={p2.id}
        elapsedMs={4000}
        overtime={overtime}
        trackScores={true}
        winCondition="lowest"
        onTapPlayer={() => {}}
      />,
    );

    expect(pausedHtml).toContain('class="player-card is-active is-paused"');
    expect(pausedHtml).toContain('aria-pressed="true"');
    expect(pausedHtml).toContain('<span class="timer-value">0:04</span>');
    expect(pausedHtml).toContain('<span class="timer-label">Paused</span>');
    expect(pausedHtml).not.toContain('Paused · Tap to Pass');
  });
});
