import { Audio } from 'expo-av';
import { NARUTO_AMBIENT_KEYS, SOUND_ASSETS, type SoundKey } from '@/assets/sounds';

/**
 * AudioManager preloads the locally-registered sound assets and plays them by
 * key. It is intentionally fail-safe: if a sound isn't registered (no file
 * bundled) or playback fails, calls are silent no-ops. All audio is local.
 */

/** Naruto ambient tracks play at a lower volume so they don't mask UI cues. */
const AMBIENT_MIX = 0.3;

class AudioManager {
  private sounds = new Map<SoundKey, Audio.Sound>();
  private enabled = true;
  private musicEnabled = true;
  private ambientWanted = false;
  /** Which naruto theme is currently the ambient track (null = not chosen yet). */
  private currentAmbientKey: SoundKey | null = null;
  private volume = 0.9;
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
          const isAmbient = (NARUTO_AMBIENT_KEYS as string[]).includes(key);
          try {
            const { sound } = await Audio.Sound.createAsync(mod, {
              volume: isAmbient ? this.volume * AMBIENT_MIX : this.volume,
              isLooping: isAmbient,
            });
            this.sounds.set(key, sound);
          } catch {
            // skip unloadable asset
          }
        }),
      );
      this.loaded = true;
      // The lobby may have asked for the bed before the assets finished
      // loading; honour that request now rather than staying silent.
      if (this.ambientWanted) void this.startAmbient();
    })();
    return this.loading;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    void this.syncAmbient();
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    void this.syncAmbient();
  }

  /** Start the naruto ambient bed. Picks a random theme once per session. */
  async startAmbient(): Promise<void> {
    this.ambientWanted = true;
    // Pick a theme if none selected yet for this session.
    if (!this.currentAmbientKey) {
      const available = NARUTO_AMBIENT_KEYS.filter((k) => this.sounds.has(k));
      if (available.length > 0) {
        this.currentAmbientKey =
          available[Math.floor(Math.random() * available.length)] ?? available[0] ?? null;
      }
    }
    await this.syncAmbient();
  }

  async stopAmbient(): Promise<void> {
    this.ambientWanted = false;
    await this.syncAmbient();
  }

  private async syncAmbient(): Promise<void> {
    const shouldPlay = this.ambientWanted && this.enabled && this.musicEnabled;
    const key = this.currentAmbientKey;
    if (!key) return;
    const sound = this.sounds.get(key);
    if (!sound) return;
    try {
      // Use pause/resume to preserve playback position across screen transitions.
      if (shouldPlay) await sound.playAsync();
      else await sound.pauseAsync();
    } catch {
      // ignore playback errors
    }
  }

  /**
   * Volume was pinned at 0.9 with only an on/off switch — unusable both in a
   * quiet flat and in a loud room.
   */
  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    for (const [key, sound] of this.sounds) {
      const isAmbient = (NARUTO_AMBIENT_KEYS as string[]).includes(key);
      const level = isAmbient ? this.volume * AMBIENT_MIX : this.volume;
      void sound.setVolumeAsync(level).catch(() => undefined);
    }
  }

  async play(key: SoundKey): Promise<void> {
    if (!this.enabled) return;
    if ((NARUTO_AMBIENT_KEYS as string[]).includes(key)) return this.startAmbient();
    const sound = this.sounds.get(key);
    if (!sound) return; // not bundled — silent
    try {
      await sound.replayAsync();
    } catch {
      // ignore playback errors
    }
  }

  async dispose(): Promise<void> {
    this.ambientWanted = false;
    this.currentAmbientKey = null;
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
