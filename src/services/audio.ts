import { Audio } from 'expo-av';
import { SOUND_ASSETS, type SoundKey } from '@/assets/sounds';

/**
 * AudioManager preloads the locally-registered sound assets and plays them by
 * key. It is intentionally fail-safe: if a sound isn't registered (no file
 * bundled) or playback fails, calls are silent no-ops. All audio is local.
 */
class AudioManager {
  private sounds = new Map<SoundKey, Audio.Sound>();
  private enabled = true;
  private loaded = false;
  private loading: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.loaded || this.loading) return this.loading ?? undefined;
    this.loading = (async () => {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
        });
      } catch {
        // ignore audio-mode failures
      }
      const entries = Object.entries(SOUND_ASSETS) as [SoundKey, number | undefined][];
      await Promise.all(
        entries.map(async ([key, mod]) => {
          if (mod == null) return;
          try {
            const { sound } = await Audio.Sound.createAsync(mod, { volume: 0.9 });
            this.sounds.set(key, sound);
          } catch {
            // skip unloadable asset
          }
        }),
      );
      this.loaded = true;
    })();
    return this.loading;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  async play(key: SoundKey): Promise<void> {
    if (!this.enabled) return;
    const sound = this.sounds.get(key);
    if (!sound) return; // not bundled — silent
    try {
      await sound.replayAsync();
    } catch {
      // ignore playback errors
    }
  }

  async dispose(): Promise<void> {
    for (const sound of this.sounds.values()) {
      try {
        await sound.unloadAsync();
      } catch {
        // ignore
      }
    }
    this.sounds.clear();
    this.loaded = false;
    this.loading = null;
  }
}

export const audioManager = new AudioManager();
