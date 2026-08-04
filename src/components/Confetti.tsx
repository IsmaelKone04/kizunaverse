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
}

/**
 * Lightweight confetti burst (no extra dependency) using Moti.
 * Each piece falls from the top with a random x, color, size and rotation.
 */
export function Confetti({ count = 50, active = true }: ConfettiProps) {
  // Fifty pieces falling across the screen is precisely what "reduce motion"
  // is meant to suppress.
  const still = useReduceMotion();
  const { width, height } = Dimensions.get('window');
  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        key: i,
        x: Math.random() * width,
        size: 6 + Math.random() * 8,
        color: COLORS[i % COLORS.length]!,
        delay: Math.random() * 1200,
        duration: 2400 + Math.random() * 1600,
        rotate: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 540),
        drift: (Math.random() - 0.5) * 120,
      })),
    [count, width],
  );

  if (!active || still) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) => (
        <MotiView
          key={p.key}
          from={{ translateY: -40, translateX: p.x, rotate: '0deg', opacity: 1 }}
          animate={{
            translateY: height + 60,
            translateX: p.x + p.drift,
            rotate: `${p.rotate}deg`,
            opacity: 1,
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
