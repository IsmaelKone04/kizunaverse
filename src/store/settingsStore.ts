import { create } from 'zustand';
import { audioManager, haptics, STORAGE_KEYS, storage } from '@/services';
import { DEFAULT_AVATAR, randomAvatarId } from '@/constants';

interface PersistedSettings {
  playerName: string;
  avatar: string;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

interface SettingsState extends PersistedSettings {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setName: (name: string) => void;
  setAvatar: (avatar: string) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setHapticsEnabled: (enabled: boolean) => void;
}

const DEFAULTS: PersistedSettings = {
  playerName: '',
  avatar: DEFAULT_AVATAR,
  soundEnabled: true,
  hapticsEnabled: true,
};

function persist(get: () => SettingsState): void {
  const { playerName, avatar, soundEnabled, hapticsEnabled } = get();
  void storage.set<PersistedSettings>(STORAGE_KEYS.settings, {
    playerName,
    avatar,
    soundEnabled,
    hapticsEnabled,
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
    audioManager.setEnabled(saved.soundEnabled);
    haptics.setEnabled(saved.hapticsEnabled);
    void audioManager.init();
    set({ ...saved, hydrated: true });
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
  setHapticsEnabled: (enabled) => {
    haptics.setEnabled(enabled);
    set({ hapticsEnabled: enabled });
    persist(get);
  },
}));
