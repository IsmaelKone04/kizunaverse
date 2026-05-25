import { useEffect } from 'react';
import { useThemeStore } from '@/store/themeStore';
import { getTheme } from '@/themes';
import type { Theme } from '@/themes';
import type { ThemeKey } from '@/types';

/** Returns the currently active theme. */
export function useTheme(): Theme {
  const key = useThemeStore((s) => s.themeKey);
  return getTheme(key);
}

/** Imperatively set the active theme key for the lifetime of a screen. */
export function useApplyTheme(key: ThemeKey | undefined | null): void {
  const setThemeKey = useThemeStore((s) => s.setThemeKey);
  useEffect(() => {
    setThemeKey(key ?? 'default');
  }, [key, setThemeKey]);
}
