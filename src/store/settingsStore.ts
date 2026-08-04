import { create } from 'zustand';
import { audioManager, haptics, STORAGE_KEYS, storage } from '@/services';
import { DEFAULT_AVATAR, randomAvatarId } from '@/constants';

/** Where we last successfully joined a salon, to offer it again. */
export interface LastSession {
  ip: string;
  port: number;
  code: string;
  at: number;
}

interface PersistedSettings {
  playerName: string;
  avatar: string;
  soundEnabled: boolean;
  /**
   * The ambient bed, separate from the effects: it is the first thing people
   * turn off, and losing the tick along with it would be a real handicap.
   */
  musicEnabled: boolean;
  /** 0..1. Three steps in the UI; stored as the value the mixer applies. */
  volume: number;
  hapticsEnabled: boolean;
  /** False until the player has been through the first-launch screens. */
  onboarded: boolean;
  lastSession: LastSession | null;
}

interface SettingsState extends PersistedSettings {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setName: (name: string) => void;
  setAvatar: (avatar: string) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setMusicEnabled: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setOnboarded: (done: boolean) => void;
  rememberSession: (session: Omit<LastSession, 'at'>) => void;
}

const DEFAULTS: PersistedSettings = {
  playerName: '',
  avatar: DEFAULT_AVATAR,
  soundEnabled: true,
  musicEnabled: true,
  volume: 0.9,
  hapticsEnabled: true,
  onboarded: false,
  lastSession: null,
};

function persist(get: () => SettingsState): void {
  const { playerName, avatar, soundEnabled, musicEnabled, volume, hapticsEnabled, onboarded, lastSession } =
    get();
  void storage.set<PersistedSettings>(STORAGE_KEYS.settings, {
    playerName,
    avatar,
    soundEnabled,
    musicEnabled,
    volume,
    hapticsEnabled,
    onboarded,
    lastSession,
  });
}

export const useSettings = create<SettingsState>()((set, get) => ({
  ...DEFAULTS,
  avatar: randomAvatarId(),
  hydrated: false,

  hydrate: async () => {
    const saved = await storage.get<PersistedSettings>(STORAGE_KEYS.settings, {
      ...DEFAULTS,
      avatar: get().avatar,
    });
    // Merge over the defaults: a settings blob written by an earlier build has
    // no `volume`, `onboarded` or `lastSession` key at all.
    const merged: PersistedSettings = { ...DEFAULTS, ...saved };
    if (!merged.avatar) merged.avatar = get().avatar;
    audioManager.setEnabled(merged.soundEnabled);
    audioManager.setMusicEnabled(merged.musicEnabled);
    audioManager.setVolume(merged.volume);
    haptics.setEnabled(merged.hapticsEnabled);
    void audioManager.init();
    set({ ...merged, hydrated: true });
  },

  setName: (name) => {
    set({ playerName: name.slice(0, 18) });
    persist(get);
  },
  setAvatar: (avatar) => {
    set({ avatar });
    persist(get);
  },
  setSoundEnabled: (enabled) => {
    audioManager.setEnabled(enabled);
    set({ soundEnabled: enabled });
    persist(get);
  },
  setMusicEnabled: (enabled) => {
    audioManager.setMusicEnabled(enabled);
    set({ musicEnabled: enabled });
    persist(get);
  },
  setVolume: (volume) => {
    audioManager.setVolume(volume);
    set({ volume });
    persist(get);
  },
  setHapticsEnabled: (enabled) => {
    haptics.setEnabled(enabled);
    set({ hapticsEnabled: enabled });
    persist(get);
  },
  setOnboarded: (done) => {
    set({ onboarded: done });
    persist(get);
  },
  rememberSession: (session) => {
    set({ lastSession: { ...session, at: Date.now() } });
    persist(get);
  },
}));
