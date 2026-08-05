import { MotiView } from 'moti';
import { useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '@/hooks';

const COLORS = ['#7C5CFF', '#22D3EE', '#FF4D8D', '#3DDC97', '#F2C14E', '#FF7A1A'];

interface ConfettiProps {
  /** Number of pieces. */
  count?: number;
  /** Run once (no loop) — used on victory. */
  active?: boolean;
  /**
   * `rain` falls the full height of the screen for ~4 s: an end-of-game
   * celebration. `burst` fans out from a point and fades in about a second —
   * short enough to fire on every correct answer without wearing thin.
   */
  variant?: 'rain' | 'burst';
  /** Burst origin as a fraction of the screen height. Ignored by `rain`. */
  originY?: number;
}

/**
 * Lightweight confetti (no extra dependency) using Moti.
 * Each piece gets a random colour, size, rotation and timing.
 */
export function Confetti({
  count = 50,
  active = true,
  variant = 'rain',
  originY = 0.4,
}: ConfettiProps) {
  // Fifty pieces falling across the screen is precisely what "reduce motion"
  // is meant to suppress.
  const still = useReduceMotion();
  const { width, height } = Dimensions.get('window');
  const burst = variant === 'burst';
  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => {
        // Even angular spread, jittered, so the fan never looks like a clock face.
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const reach = 80 + Math.random() * 140;
        const startX = burst ? width / 2 : Math.random() * width;
        const startY = burst ? height * originY : -40;
        return {
          key: i,
          startX,
          startY,
          // Burst pieces fan out then sag with gravity; rain pieces just fall.
          endX: burst ? startX + Math.cos(angle) * reach : startX + (Math.random() - 0.5) * 120,
          endY: burst ? startY + Math.sin(angle) * reach + 70 : height + 60,
          size: 6 + Math.random() * 8,
          color: COLORS[i % COLORS.length]!,
          delay: burst ? Math.random() * 120 : Math.random() * 1200,
          duration: burst ? 700 + Math.random() * 450 : 2400 + Math.random() * 1600,
          rotate: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 540),
        };
      }),
    [count, width, height, burst, originY],
  );

  if (!active || still) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) => (
        <MotiView
          key={p.key}
          from={{ translateY: p.startY, translateX: p.startX, rotate: '0deg', opacity: 1 }}
          animate={{
            translateY: p.endY,
            translateX: p.endX,
            rotate: `${p.rotate}deg`,
            // A burst has to clear itself: the reveal screen stays until the
            // player taps, and leftover confetti on it looks like a bug.
            opacity: burst ? 0 : 1,
          }}
          transition={{ type: 'timing', duration: p.duration, delay: p.delay }}
          style={{
            position: 'absolute',
            width: p.size,
            height: p.size * 1.4,
            borderRadius: 2,
            backgroundColor: p.color,
          }}
        />
      ))}
    </View>
  );
}
