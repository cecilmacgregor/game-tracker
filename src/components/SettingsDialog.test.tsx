import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createInitialState } from '../state/gameReducer';
import { SettingsDialog } from './SettingsDialog';

describe('SettingsDialog toggle switches', () => {
  it('renders native checkbox switches with ARIA switch role for progressive enhancement', () => {
    const state = createInitialState();

    const html = renderToStaticMarkup(
      <SettingsDialog
        open={true}
        settings={state.settings}
        players={state.players}
        theme="system"
        systemScheme="light"
        wakeLockSupported={true}
        onClose={() => {}}
        onSave={() => {}}
        onChangeTheme={() => {}}
      />,
    );

    const switchInputs = html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
    expect(switchInputs).toHaveLength(3);
    for (const inputTag of switchInputs) {
      expect(inputTag).toContain('role="switch"');
      expect(inputTag).toMatch(/\sswitch(?:=""|(?=[\s/>]))/);
    }
  });
});
