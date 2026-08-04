import { useEffect } from 'react';
import { audioManager } from '@/services';

/**
 * Plays the ambient bed while `active` holds.
 *
 * Deliberately scoped to the menus and the lobby. During a question the bed
 * competes with the countdown tick and the reveal, which are the only two
 * sounds carrying information — silence there is a feature.
 */
export function useAmbient(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    void audioManager.startAmbient();
    return () => {
      void audioManager.stopAmbient();
    };
  }, [active]);
}
