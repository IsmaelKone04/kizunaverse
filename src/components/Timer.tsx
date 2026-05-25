import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
import { clamp } from '@/utils';
import { RADIUS } from '@/themes';
import { Txt } from './Txt';

interface TimerBarProps {
  remainingMs: number;
  totalMs: number;
}

/** Horizontal countdown bar that shifts from success → warning → danger. */
export function TimerBar({ remainingMs, totalMs }: TimerBarProps) {
  const theme = useTheme();
  const frac = totalMs > 0 ? clamp(remainingMs / totalMs, 0, 1) : 0;
  const seconds = Math.ceil(remainingMs / 1000);
  const color =
    frac > 0.5 ? theme.colors.success : frac > 0.25 ? theme.colors.warning : theme.colors.danger;

  return (
    <View style={styles.wrap}>
      <View style={[styles.track, { backgroundColor: theme.colors.surfaceAlt }]}>
        <View style={[styles.fill, { width: `${frac * 100}%`, backgroundColor: color }]} />
      </View>
      <Txt variant="label" style={{ color, minWidth: 34, textAlign: 'right' }}>
        {seconds}s
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 12, borderRadius: RADIUS.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RADIUS.pill },
});
