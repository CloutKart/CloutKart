import { createContext, useLayoutEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export type Theme = 'light' | 'dark';

export interface ThemeTransitionDetail {
  from: Theme;
  to: Theme;
  x: number;
  y: number;
}

export const THEME_TRANSITION_EVENT = 'ck:themetransition';

export const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void }>({
  theme: 'light',
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  );
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const preview = pathname === '/' ? params.get('preview') : null;
  const isPreview = preview === 'dark' || preview === 'light';
  const theme = isPreview ? preview : preference;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111113' : '#f4f1ea');
  }, [theme]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setPreference(next);
    try { localStorage.setItem('ck-theme', next); } catch { /* keep the in-memory choice */ }
    if (isPreview) {
      params.delete('preview');
      navigate({ pathname, search: params.toString(), hash }, { replace: true });
    }
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
