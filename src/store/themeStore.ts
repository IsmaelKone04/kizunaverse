import { create } from 'zustand';
import type { ThemeKey } from '@/types';

interface ThemeState {
  themeKey: ThemeKey;
  setThemeKey: (key: ThemeKey) => void;
}

/**
 * Holds the currently active dynamic theme key (spec §11). Screens update it
 * as the manga / series / category in play changes; components read it via
 * `useTheme()` so the whole UI re-skins instantly.
 */
export const useThemeStore = create<ThemeState>()((set) => ({
  themeKey: 'default',
  setThemeKey: (key) => set((s) => (s.themeKey === key ? s : { themeKey: key })),
}));
