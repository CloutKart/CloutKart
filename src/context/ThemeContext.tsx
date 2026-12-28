import { useEffect, type ReactNode } from 'react';

export type Theme = 'light' | 'dark';

export interface ThemeTransitionDetail {
  from: Theme;
  to: Theme;
  x: number;
  y: number;
}

export const THEME_TRANSITION_EVENT = 'ck:themetransition';

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.theme = 'light';
    try { localStorage.setItem('ck-theme', 'light'); } catch { /* storage is optional */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f4f1ea');
  }, []);

  return children;
}
