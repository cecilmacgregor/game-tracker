import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createInitialState } from '../state/gameReducer';
import type { GameSettings } from '../types';
import { SettingsDialog } from './SettingsDialog';

function renderSettingsDialog(overtimeOverrides?: Partial<GameSettings['overtime']>): string {
  const state = createInitialState();
  const settings: GameSettings = overtimeOverrides
    ? { ...state.settings, overtime: { ...state.settings.overtime, ...overtimeOverrides } }
    : state.settings;

  return renderToStaticMarkup(
    <SettingsDialog
      open={true}
      settings={settings}
      players={state.players}
      theme="system"
      systemScheme="light"
      wakeLockSupported={true}
      onClose={() => {}}
      onSave={() => {}}
      onChangeTheme={() => {}}
    />,
  );
}

function getAttribute(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return match ? match[1] : null;
}

describe('SettingsDialog toggle switches', () => {
  it('renders native checkbox switches with ARIA switch role for progressive enhancement', () => {
    const html = renderSettingsDialog();

    const switchInputs = html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
    expect(switchInputs).toHaveLength(3);
    for (const inputTag of switchInputs) {
      expect(inputTag).toContain('role="switch"');
      expect(inputTag).toMatch(/\sswitch(?:=""|(?=[\s/>]))/);
    }
  });
});

describe('SettingsDialog pulse speed ramp label', () => {
  it('renders visible label and helper text associated with the ramp radiogroup via ARIA', () => {
    const html = renderSettingsDialog({ enabled: true, rampSeconds: 120 });

    const titleMatch = html.match(/(<span\b[^>]*>)Pulse Speed Ramp<\/span>/);
    expect(titleMatch).not.toBeNull();
    const [titleEl, titleOpeningTag] = titleMatch!;
    const labelId = getAttribute(titleOpeningTag, 'id');
    expect(labelId).toBeTruthy();
    expect(getAttribute(titleOpeningTag, 'class')).toBe('field-label-title');

    const descMatch = html.match(
      /(<span\b[^>]*>)Time in overtime to reach max pulse speed<\/span>/,
    );
    expect(descMatch).not.toBeNull();
    const [descEl, descOpeningTag] = descMatch!;
    const descId = getAttribute(descOpeningTag, 'id');
    expect(descId).toBeTruthy();
    expect(descId).not.toBe(labelId);
    expect(getAttribute(descOpeningTag, 'class')).toBe('field-label-desc');

    const rampGroupMatch = html.match(
      /(<div\b[^>]*role="radiogroup"[^>]*>)((?:(?!<\/div>).)*?name="ramp-seconds"(?:(?!<\/div>).)*?)<\/div>/s,
    );
    expect(rampGroupMatch).not.toBeNull();
    const [, openingTag, groupBody] = rampGroupMatch!;

    expect(getAttribute(openingTag, 'aria-labelledby')).toBe(labelId);
    expect(getAttribute(openingTag, 'aria-describedby')).toBe(descId);
    expect(getAttribute(openingTag, 'aria-label')).toBeNull();
    expect(html).not.toContain('Escalation speed');

    const titleIndex = html.indexOf(titleEl);
    const descIndex = html.indexOf(descEl);
    const groupIndex = html.indexOf(openingTag);
    expect(titleIndex).toBeLessThan(descIndex);
    expect(descIndex).toBeLessThan(groupIndex);

    expect(groupBody).toContain('Fast (30s)');
    expect(groupBody).toContain('Normal (60s)');
    expect(groupBody).toContain('Gradual (2m)');

    const rampInputs = groupBody.match(/<input\b[^>]*name="ramp-seconds"[^>]*>/g) ?? [];
    expect(rampInputs).toHaveLength(3);
    expect(rampInputs.map((tag) => getAttribute(tag, 'value'))).toEqual(['30', '60', '120']);
    const checkedValues = rampInputs
      .filter((tag) => /\schecked(?:=""|(?=[\s/>]))/.test(tag))
      .map((tag) => getAttribute(tag, 'value'));
    expect(checkedValues).toEqual(['120']);
  });

  it('hides the Pulse Speed Ramp label, helper text, and radiogroup when overtime alert is disabled', () => {
    const html = renderSettingsDialog({ enabled: false });

    expect(html).toContain('Turn Overtime Alert');
    expect(html).toContain('Red Pulse Alert');
    expect(html).not.toContain('Pulse Speed Ramp');
    expect(html).not.toContain('Time in overtime to reach max pulse speed');
    expect(html).not.toContain('name="ramp-seconds"');
    expect(html).not.toContain('Fast (30s)');
    expect(html).not.toContain('Normal (60s)');
    expect(html).not.toContain('Gradual (2m)');
  });
});
