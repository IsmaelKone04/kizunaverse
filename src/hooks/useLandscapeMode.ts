import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

/**
 * Unlocks rotation for as long as the calling screen is mounted, then
 * re-locks to portrait on the way out. The rest of the app stays
 * portrait-only (locked once in the root layout) — only the MC screen, the
 * one meant to sit propped up next to a TV, needs to follow the phone when
 * it's turned on its side.
 */
export function useLandscapeMode(): { isLandscape: boolean } {
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    void ScreenOrientation.unlockAsync();
    return () => {
      void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    };
  }, []);

  return { isLandscape: width > height };
}
