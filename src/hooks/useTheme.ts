import { useCallback, useEffect, useState } from 'react';
import type { ThemePreference } from '../types';

export type ResolvedColorScheme = 'light' | 'dark';

/** Canvas colors matching `--bg-light` and `--bg-dark` in `tokens.css`. */
export const THEME_COLORS: Readonly<Record<ResolvedColorScheme, string>> = {
  light: '#f1f5f9',
  dark: '#0b1120',
};

const THEME_STORAGE_KEY = 'color-scheme';
const LIGHT_SCHEME_MEDIA = '(prefers-color-scheme: light)';
const DARK_SCHEME_MEDIA = '(prefers-color-scheme: dark)';

export interface MetaElementLike {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
}

export interface MetaDocumentLike {
  querySelector(selectors: string): MetaElementLike | null;
  querySelectorAll(selectors: string): Iterable<MetaElementLike>;
}

export function resolveThemeColor(
  theme: ThemePreference,
  systemScheme: ResolvedColorScheme,
): string {
  return THEME_COLORS[theme === 'system' ? systemScheme : theme];
}

function readStoredPreference(): ThemePreference {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore storage errors
  }
  return 'system';
}

function readSystemScheme(): ResolvedColorScheme {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(DARK_SCHEME_MEDIA).matches
    ? 'dark'
    : 'light';
}

function getDefaultDocument(): MetaDocumentLike | null {
  return typeof document !== 'undefined' ? document : null;
}

export function applyMetaColorScheme(
  pref: ThemePreference,
  doc: MetaDocumentLike | null = getDefaultDocument(),
): void {
  const meta = doc?.querySelector('meta[name="color-scheme"]');
  if (!meta) return;
  const next = pref === 'system' ? 'light dark' : pref;
  if (meta.getAttribute('content') !== next) {
    meta.setAttribute('content', next);
  }
}

export function applyMetaThemeColor(
  theme: ThemePreference,
  systemScheme: ResolvedColorScheme,
  doc: MetaDocumentLike | null = getDefaultDocument(),
): void {
  if (!doc) return;
  const resolved = resolveThemeColor(theme, systemScheme);
  const metas = doc.querySelectorAll('meta[name="theme-color"]');
  for (const meta of metas) {
    let next = resolved;
    if (theme === 'system') {
      const media = meta.getAttribute('media')?.trim();
      if (media === LIGHT_SCHEME_MEDIA) {
        next = THEME_COLORS.light;
      } else if (media === DARK_SCHEME_MEDIA) {
        next = THEME_COLORS.dark;
      }
    }
    if (meta.getAttribute('content') !== next) {
      meta.setAttribute('content', next);
    }
  }
}

export function applyThemeMeta(
  theme: ThemePreference,
  systemScheme: ResolvedColorScheme,
  doc: MetaDocumentLike | null = getDefaultDocument(),
): void {
  applyMetaColorScheme(theme, doc);
  applyMetaThemeColor(theme, systemScheme, doc);
}

export function useTheme(): {
  theme: ThemePreference;
  systemScheme: ResolvedColorScheme;
  setTheme: (next: ThemePreference) => void;
} {
  const [theme, setThemeState] = useState<ThemePreference>(() => readStoredPreference());
  const [systemScheme, setSystemScheme] = useState<ResolvedColorScheme>(() =>
    readSystemScheme(),
  );

  useEffect(() => {
    applyThemeMeta(theme, systemScheme);
  }, [theme, systemScheme]);

  useEffect(() => {
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(DARK_SCHEME_MEDIA)
        : null;
    const onChange = (e: MediaQueryListEvent) => {
      setSystemScheme(e.matches ? 'dark' : 'light');
    };
    mq?.addEventListener('change', onChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY || e.key === null) {
        const next = readStoredPreference();
        setThemeState(next);
        applyThemeMeta(next, readSystemScheme());
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq?.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    applyThemeMeta(next, readSystemScheme());
    try {
      if (next === 'system') {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      }
    } catch {
      // Theme still applies even if persistence fails
    }
  }, []);

  return { theme, systemScheme, setTheme };
}
