import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'kizuna:';

/** Thin typed wrapper around AsyncStorage (all data is local / offline). */
export const storage = {
  async get<T>(key: string, fallback: T): Promise<T> {
    try {
      const raw = await AsyncStorage.getItem(PREFIX + key);
      if (raw == null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    try {
      await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Storage failures must never crash the game.
    }
  },

  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(PREFIX + key);
    } catch {
      // ignore
    }
  },
};

export const STORAGE_KEYS = {
  settings: 'settings',
  profile: 'profile',
  history: 'history',
  customQuestions: 'customQuestions',
  /** Ids of questions already asked while hosting, to avoid repeating them. */
  seenQuestions: 'seenQuestions',
  /** Badges earned across matches, shown in the profile. */
  awards: 'awards',
  /** Questions the MC flagged as wrong or contested during a party. */
  reports: 'reports',
  /** Player-written explanations, keyed by question id, overriding/filling the bank's own. */
  explanationOverrides: 'explanationOverrides',
} as const;
