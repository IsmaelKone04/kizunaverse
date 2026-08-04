import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { reduceMotion, setReduceMotion } from '@/animations';

/**
 * Mirrors the system "reduce motion" setting. Confetti, countdown overlays,
 * staggered entrances and floating emoji ignored it entirely — which is
 * exactly the set of effects the setting exists for.
 *
 * Call it once near the root so the module-level mirror in `@/animations` is
 * populated for the plain helper functions; components that need to branch on
 * it can call it too.
 */
export function useReduceMotion(): boolean {
  const [enabled, setEnabled] = useState(reduceMotion());

  useEffect(() => {
    let alive = true;
    const apply = (on: boolean) => {
      if (!alive) return;
      setReduceMotion(on);
      setEnabled(on);
    };

    void AccessibilityInfo.isReduceMotionEnabled().then(apply).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', apply);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  return enabled;
}
