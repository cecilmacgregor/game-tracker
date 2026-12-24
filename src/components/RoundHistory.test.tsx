import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createInitialPlayers } from '../presets';
import type { RoundScore } from '../types';
import { RoundHistory, RoundHistoryRow } from './RoundHistory';

interface ButtonProps {
  'aria-label'?: string;
  onClick?: () => void;
  children?: ReactNode;
}

function collectButtons(node: ReactNode, found: Array<ReactElement<ButtonProps>> = []) {
  if (Array.isArray(node)) {
    for (const child of node) collectButtons(child, found);
    return found;
  }
  if (!isValidElement(node)) return found;
  if (node.type === 'button') {
    found.push(node as ReactElement<ButtonProps>);
  }
  const props = node.props as { children?: ReactNode };
  if (props.children !== undefined) {
    collectButtons(props.children, found);
  }
  return found;
}

describe('RoundHistory', () => {
  const players = createInitialPlayers(['Alice', 'Bob']);
  const [p1, p2] = players;
  const rounds: RoundScore[] = [
    { id: 'r_1', round: 1, scores: { [p1.id]: 12, [p2.id]: 25 } },
    { id: 'r_2', round: 2, scores: { [p1.id]: 0, [p2.id]: -5 } },
  ];

  it('renders collapsed by default with round count', () => {
    const html = renderToStaticMarkup(
      <RoundHistory
        players={players}
        rounds={rounds}
        onEditRound={() => {}}
        onDeleteLastRound={() => {}}
      />,
    );

    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('Show Round History (2)');
    expect(html).not.toContain('Edit Round #1');
  });

  it('renders an empty state without a nested landmark or spurious tab stop', () => {
    const html = renderToStaticMarkup(
      <RoundHistory
        players={players}
        rounds={[]}
        onEditRound={() => {}}
        onDeleteLastRound={() => {}}
        defaultExpanded
      />,
    );

    const controlsId = html.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controlsId).toBeTruthy();
    expect(html).toContain(`<div id="${controlsId}"`);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('<section aria-label="Round history">');
    expect(html).not.toContain('role="region"');
    expect(html).not.toContain('tabindex="0"');
    expect(html).not.toContain('aria-labelledby=');
    expect(html).toContain('No rounds recorded yet');
  });

  it('renders an accessible Edit button for every recorded round row', () => {
    const html = renderToStaticMarkup(
      <RoundHistory
        players={players}
        rounds={rounds}
        onEditRound={() => {}}
        onDeleteLastRound={() => {}}
        defaultExpanded
      />,
    );

    const controlsId = html.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controlsId).toBeTruthy();
    expect(html).toContain(`<div id="${controlsId}"`);
    const labelledBy = html.match(/role="region"[^>]*aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`<caption id="${labelledBy}"`);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-label="Edit Round #1"');
    expect(html).toContain('aria-label="Edit Round #2"');
    expect(html).toContain('Delete Round #2');
    expect(html).toContain('-5');
  });

  it('invokes onEditRound with the exact clicked round on each row', () => {
    const onEditRound = vi.fn();

    const row1Buttons = collectButtons(
      RoundHistoryRow({ round: rounds[0], players, onEditRound }),
    );
    const row2Buttons = collectButtons(
      RoundHistoryRow({ round: rounds[1], players, onEditRound }),
    );

    const editRound1 = row1Buttons.find((b) => b.props['aria-label'] === 'Edit Round #1');
    const editRound2 = row2Buttons.find((b) => b.props['aria-label'] === 'Edit Round #2');

    expect(editRound1).toBeDefined();
    expect(editRound2).toBeDefined();

    editRound1?.props.onClick?.();
    expect(onEditRound).toHaveBeenLastCalledWith(rounds[0]);

    editRound2?.props.onClick?.();
    expect(onEditRound).toHaveBeenLastCalledWith(rounds[1]);
    expect(onEditRound).toHaveBeenCalledTimes(2);
  });
});
