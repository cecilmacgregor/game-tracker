import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createInitialPlayers } from '../presets';
import type { RoundScore } from '../types';
import {
  buildRoundScoreDraft,
  getRoundDialogCopy,
  parseRoundScoreDraft,
  RoundScoreDialog,
  submitRoundScoreDraft,
  type RoundScoreDialogMode,
} from './RoundScoreDialog';

describe('RoundScoreDialog', () => {
  const players = createInitialPlayers(['Alice', 'Bob', 'Cara']);
  const [p1, p2, p3] = players;
  const existingRound: RoundScore = {
    id: 'r_2_2000',
    round: 2,
    scores: { [p1.id]: 18, [p2.id]: -5 },
  };

  it('builds blank drafts for create mode and prefilled drafts for edit mode', () => {
    expect(buildRoundScoreDraft(players, { kind: 'create', roundNumber: 3 })).toEqual({
      [p1.id]: '',
      [p2.id]: '',
      [p3.id]: '',
    });

    // p3 was not in existingRound.scores and should default safely to "0"
    expect(buildRoundScoreDraft(players, { kind: 'edit', round: existingRound })).toEqual({
      [p1.id]: '18',
      [p2.id]: '-5',
      [p3.id]: '0',
    });
  });

  it('parses numeric, negative, and empty draft inputs consistently', () => {
    expect(
      parseRoundScoreDraft(players, {
        [p1.id]: '42',
        [p2.id]: '-10',
        [p3.id]: '',
      }),
    ).toEqual({
      [p1.id]: 42,
      [p2.id]: -10,
      [p3.id]: 0,
    });
  });

  it('returns distinct titles and submit labels for create vs edit mode', () => {
    expect(getRoundDialogCopy({ kind: 'create', roundNumber: 4 })).toEqual({
      title: 'End Round 4',
      submitLabel: 'Save Scores',
      closeLabel: 'Close round score dialog',
    });

    expect(getRoundDialogCopy({ kind: 'edit', round: existingRound })).toEqual({
      title: 'Edit Round 2',
      submitLabel: 'Save Changes',
      closeLabel: 'Close edit round 2 dialog',
    });
  });

  it('submits parsed scores with the active mode and closes the dialog', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    const mode: RoundScoreDialogMode = { kind: 'edit', round: existingRound };
    submitRoundScoreDraft(
      players,
      { [p1.id]: '22', [p2.id]: '-3', [p3.id]: '' },
      mode,
      onSave,
      onClose,
    );
    expect(onSave).toHaveBeenCalledWith({ [p1.id]: 22, [p2.id]: -3, [p3.id]: 0 }, mode);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders create mode with empty inputs and Save Scores button', () => {
    const html = renderToStaticMarkup(
      <RoundScoreDialog
        mode={{ kind: 'create', roundNumber: 3 }}
        players={players}
        onClose={() => {}}
        onSave={() => {}}
      />,
    );

    const labelledBy = html.match(/<dialog[^>]*aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`<h1 id="${labelledBy}"`);
    expect(html).toContain('End Round 3');
    expect(html).toContain('Save Scores');
    expect(html).toContain(`id="score-input-${p1.id}"`);
    expect(html).toContain('value=""');
  });

  it('renders edit mode prefilled with existing scores and Save Changes button', () => {
    const html = renderToStaticMarkup(
      <RoundScoreDialog
        mode={{ kind: 'edit', round: existingRound }}
        players={players}
        onClose={() => {}}
        onSave={() => {}}
      />,
    );

    const labelledBy = html.match(/<dialog[^>]*aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`<h1 id="${labelledBy}"`);
    expect(html).toContain('Edit Round 2');
    expect(html).toContain('Save Changes');
    expect(html).toContain('value="18"');
    expect(html).toContain('value="-5"');
    expect(html).toContain('value="0"');
  });

  it('renders an empty closed dialog with no dangling aria-labelledby when mode is null', () => {
    const html = renderToStaticMarkup(
      <RoundScoreDialog
        mode={null}
        players={players}
        onClose={() => {}}
        onSave={() => {}}
      />,
    );

    expect(html).not.toContain('<form');
    expect(html).not.toContain('aria-labelledby=');
  });
});
