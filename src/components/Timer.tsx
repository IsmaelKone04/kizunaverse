import { MotiView } from 'moti';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNow, useReduceMotion, useTheme } from '@/hooks';
import { audioManager } from '@/services';
import { clamp } from '@/utils';
import { RADIUS } from '@/themes';
import { Txt } from './Txt';

interface TimerBarProps {
  /**
   * Read afresh on every tick. Passing a function rather than a number is what
   * keeps the clock inside this component: the whole question screen used to
   * redraw seven times a second so that one bar could move.
   */
  remaining: () => number;
  totalMs: number;
}

/** Below this, the round is in its final stretch: tick, pulse, bigger digits. */
const URGENT_SECONDS = 5;

/**
 * Horizontal countdown bar that shifts from success → warning → danger.
 *
 * Colour alone carried the urgency, which says nothing to a deuteranope and
 * nothing at all to a player looking at their friends rather than the screen.
 * The last five seconds now also tick, pulse and grow.
 */
export function TimerBar({ remaining, totalMs }: TimerBarProps) {
  const theme = useTheme();
  const still = useReduceMotion();
  useNow(150); // the only component in the screen that needs this cadence
  const remainingMs = remaining();
  const frac = totalMs > 0 ? clamp(remainingMs / totalMs, 0, 1) : 0;
  const seconds = Math.ceil(remainingMs / 1000);
  const urgent = seconds > 0 && seconds <= URGENT_SECONDS;
  const color =
    frac > 0.5 ? theme.colors.success : frac > 0.25 ? theme.colors.warning : theme.colors.danger;

  // One tick per whole second lost, and only downwards: a new question resets
  // the counter upwards and must not fire a burst of ticks.
  const lastSecond = useRef(seconds);
  useEffect(() => {
    const dropped = seconds < lastSecond.current;
    lastSecond.current = seconds;
    if (dropped && seconds > 0 && seconds <= URGENT_SECONDS) {
      void audioManager.play('tick');
    }
  }, [seconds]);

  return (
    <MotiView
      // The tick and the enlarged digits stay whatever happens: they are the
      // non-visual and non-moving halves of the same cue.
      animate={{ scale: urgent && !still ? 1.03 : 1 }}
      transition={
        urgent && !still
          ? { type: 'timing', duration: 420, loop: true, repeatReverse: true }
          : { type: 'timing', duration: 180 }
      }
      style={styles.wrap}
    >
      <View style={[styles.track, { backgroundColor: theme.colors.surfaceAlt }]}>
        <View style={[styles.fill, { width: `${frac * 100}%`, backgroundColor: color }]} />
      </View>
      <Txt
        variant="label"
        style={{ color, minWidth: 38, textAlign: 'right', fontSize: urgent ? 20 : 14 }}
      >
        {seconds}s
      </Txt>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 12, borderRadius: RADIUS.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RADIUS.pill },
});
