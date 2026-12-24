import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_COLORS,
  applyMetaColorScheme,
  applyMetaThemeColor,
  applyThemeMeta,
  resolveThemeColor,
  useTheme,
  type MetaDocumentLike,
  type MetaElementLike,
} from './useTheme';

interface FakeMeta extends MetaElementLike {
  readonly name: string;
  content: string;
  readonly media: string | null;
  setCalls: number;
}

function createFakeMeta(
  name: string,
  content: string,
  media: string | null = null,
): FakeMeta {
  const meta: FakeMeta = {
    name,
    content,
    media,
    setCalls: 0,
    getAttribute(attr: string): string | null {
      if (attr === 'content') return meta.content;
      if (attr === 'media') return meta.media;
      if (attr === 'name') return meta.name;
      return null;
    },
    setAttribute(attr: string, value: string): void {
      if (attr === 'content') {
        meta.content = value;
        meta.setCalls += 1;
      }
    },
  };
  return meta;
}

function createFakeDoc(metas: FakeMeta[]): MetaDocumentLike {
  return {
    querySelector(selector: string): MetaElementLike | null {
      const match = /^meta\[name="([^"]+)"\]$/.exec(selector);
      if (!match) return null;
      return metas.find((m) => m.name === match[1]) ?? null;
    },
    querySelectorAll(selector: string): Iterable<MetaElementLike> {
      const match = /^meta\[name="([^"]+)"\]$/.exec(selector);
      if (!match) return [];
      return metas.filter((m) => m.name === match[1]);
    },
  };
}

describe('resolveThemeColor', () => {
  it('maps explicit light and dark themes to the canvas tokens regardless of OS scheme', () => {
    expect(THEME_COLORS).toEqual({
      light: '#f1f5f9',
      dark: '#0b1120',
    });

    expect(resolveThemeColor('light', 'light')).toBe('#f1f5f9');
    expect(resolveThemeColor('light', 'dark')).toBe('#f1f5f9');
    expect(resolveThemeColor('dark', 'light')).toBe('#0b1120');
    expect(resolveThemeColor('dark', 'dark')).toBe('#0b1120');
  });

  it('follows systemScheme when theme is set to system', () => {
    expect(resolveThemeColor('system', 'light')).toBe('#f1f5f9');
    expect(resolveThemeColor('system', 'dark')).toBe('#0b1120');
  });
});

describe('applyMetaThemeColor', () => {
  it('syncs a single unconditional theme-color meta tag across all modes and OS changes', () => {
    const themeMeta = createFakeMeta('theme-color', '#f1f5f9');
    const doc = createFakeDoc([themeMeta]);

    applyMetaThemeColor('dark', 'light', doc);
    expect(themeMeta.content).toBe('#0b1120');

    applyMetaThemeColor('light', 'dark', doc);
    expect(themeMeta.content).toBe('#f1f5f9');

    applyMetaThemeColor('system', 'dark', doc);
    expect(themeMeta.content).toBe('#0b1120');

    applyMetaThemeColor('system', 'light', doc);
    expect(themeMeta.content).toBe('#f1f5f9');
  });

  it('overrides both media-matched meta tags for explicit themes and restores them in system mode', () => {
    const lightMeta = createFakeMeta(
      'theme-color',
      '#f1f5f9',
      '(prefers-color-scheme: light)',
    );
    const darkMeta = createFakeMeta(
      'theme-color',
      '#0b1120',
      '(prefers-color-scheme: dark)',
    );
    const doc = createFakeDoc([lightMeta, darkMeta]);

    // Explicit dark override updates even the light-media tag so light OS shows dark bar
    applyMetaThemeColor('dark', 'light', doc);
    expect(lightMeta.content).toBe('#0b1120');
    expect(darkMeta.content).toBe('#0b1120');

    // Explicit light override updates both tags so dark OS shows light bar
    applyMetaThemeColor('light', 'dark', doc);
    expect(lightMeta.content).toBe('#f1f5f9');
    expect(darkMeta.content).toBe('#f1f5f9');

    // Returning to system restores per-scheme media values regardless of current OS scheme
    applyMetaThemeColor('system', 'light', doc);
    expect(lightMeta.content).toBe('#f1f5f9');
    expect(darkMeta.content).toBe('#0b1120');

    applyMetaThemeColor('system', 'dark', doc);
    expect(lightMeta.content).toBe('#f1f5f9');
    expect(darkMeta.content).toBe('#0b1120');
  });

  it('skips redundant DOM attribute writes when meta content already matches', () => {
    const lightMeta = createFakeMeta(
      'theme-color',
      '#f1f5f9',
      '(prefers-color-scheme: light)',
    );
    const darkMeta = createFakeMeta(
      'theme-color',
      '#0b1120',
      '(prefers-color-scheme: dark)',
    );
    const doc = createFakeDoc([lightMeta, darkMeta]);

    applyMetaThemeColor('system', 'light', doc);
    expect(lightMeta.setCalls).toBe(0);
    expect(darkMeta.setCalls).toBe(0);

    applyMetaThemeColor('dark', 'light', doc);
    expect(lightMeta.setCalls).toBe(1);
    expect(darkMeta.setCalls).toBe(0);

    applyMetaThemeColor('dark', 'dark', doc);
    expect(lightMeta.setCalls).toBe(1);
    expect(darkMeta.setCalls).toBe(0);
  });

  it('handles missing meta tags and null document without throwing', () => {
    const emptyDoc = createFakeDoc([]);
    expect(() => applyMetaThemeColor('dark', 'light', emptyDoc)).not.toThrow();
    expect(() => applyMetaThemeColor('dark', 'light', null)).not.toThrow();
    expect(() => applyMetaColorScheme('dark', emptyDoc)).not.toThrow();
    expect(() => applyMetaColorScheme('dark', null)).not.toThrow();
  });
});

describe('applyThemeMeta', () => {
  it('updates both color-scheme and theme-color meta tags together', () => {
    const colorSchemeMeta = createFakeMeta('color-scheme', 'light dark');
    const lightThemeMeta = createFakeMeta(
      'theme-color',
      '#f1f5f9',
      '(prefers-color-scheme: light)',
    );
    const darkThemeMeta = createFakeMeta(
      'theme-color',
      '#0b1120',
      '(prefers-color-scheme: dark)',
    );
    const doc = createFakeDoc([colorSchemeMeta, lightThemeMeta, darkThemeMeta]);

    applyThemeMeta('dark', 'light', doc);
    expect(colorSchemeMeta.content).toBe('dark');
    expect(lightThemeMeta.content).toBe('#0b1120');
    expect(darkThemeMeta.content).toBe('#0b1120');

    applyThemeMeta('light', 'dark', doc);
    expect(colorSchemeMeta.content).toBe('light');
    expect(lightThemeMeta.content).toBe('#f1f5f9');
    expect(darkThemeMeta.content).toBe('#f1f5f9');

    applyThemeMeta('system', 'dark', doc);
    expect(colorSchemeMeta.content).toBe('light dark');
    expect(lightThemeMeta.content).toBe('#f1f5f9');
    expect(darkThemeMeta.content).toBe('#0b1120');
  });
});

describe('useTheme initial state resolution', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function renderThemeProbe(): { theme: string; systemScheme: string } {
    let observed = { theme: '', systemScheme: '' };
    function Probe() {
      const { theme, systemScheme } = useTheme();
      observed = { theme, systemScheme };
      return createElement('span', null, `${theme}:${systemScheme}`);
    }
    renderToStaticMarkup(createElement(Probe));
    return observed;
  }

  it('defaults safely to system/light when browser globals are unavailable', () => {
    expect(renderThemeProbe()).toEqual({ theme: 'system', systemScheme: 'light' });
  });

  it('reads stored theme override and OS prefers-color-scheme on initialization', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === 'color-scheme' ? 'dark' : null),
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
    });

    expect(renderThemeProbe()).toEqual({ theme: 'dark', systemScheme: 'light' });

    vi.stubGlobal('localStorage', {
      getItem: () => null,
    });
    vi.stubGlobal('window', {
      matchMedia: (query: string) => ({
        matches: query === '(prefers-color-scheme: dark)',
      }),
    });

    expect(renderThemeProbe()).toEqual({ theme: 'system', systemScheme: 'dark' });
  });

  it('falls back to system when localStorage throws or holds an invalid value', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('storage blocked');
      },
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: true }),
    });

    expect(renderThemeProbe()).toEqual({ theme: 'system', systemScheme: 'dark' });

    vi.stubGlobal('localStorage', {
      getItem: () => 'invalid-theme',
    });

    expect(renderThemeProbe()).toEqual({ theme: 'system', systemScheme: 'dark' });
  });
});
