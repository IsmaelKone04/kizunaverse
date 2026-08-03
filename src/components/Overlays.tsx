import { AnimatePresence, MotiView } from 'moti';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, useNow } from '@/hooks';
import { popIn } from '@/animations';
import { audioManager } from '@/services';
import { RADIUS, SPACING } from '@/themes';
import { Card } from './Card';
import { Txt } from './Txt';

interface CountdownOverlayProps {
  startsAt: number;
  seconds: number;
  clockOffset?: number;
}

/** Big 3·2·1·GO countdown shown before each round (spec §12 transitions). */
export function CountdownOverlay({ startsAt, seconds, clockOffset = 0 }: CountdownOverlayProps) {
  const now = useNow(100);
  const elapsed = now + clockOffset - startsAt;
  const remaining = Math.ceil((seconds * 1000 - elapsed) / 1000);
  const value = remaining <= 0 ? 'GO' : String(remaining);

  const prevRemaining = useRef(remaining);
  useEffect(() => {
    if (remaining !== prevRemaining.current && remaining > 0) {
      void audioManager.play('tick');
    }
    prevRemaining.current = remaining;
  }, [remaining]);

  return (
    <View style={styles.center} pointerEvents="none">
      <AnimatePresence exitBeforeEnter>
        <MotiView
          key={value}
          from={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.6 }}
          transition={{ type: 'spring', damping: 12, stiffness: 180 }}
        >
          <Txt style={styles.bigNumber}>{value}</Txt>
        </MotiView>
      </AnimatePresence>
    </View>
  );
}

interface VsOverlayProps {
  left: string;
  right: string;
}

export function VsOverlay({ left, right }: VsOverlayProps) {
  const theme = useTheme();
  return (
    <MotiView {...popIn} style={styles.vsRow}>
      <Txt variant="title" numberOfLines={1} style={styles.vsName}>
        {left}
      </Txt>
      <Txt variant="display" style={{ color: theme.colors.accent }}>
        VS
      </Txt>
      <Txt variant="title" numberOfLines={1} style={styles.vsName}>
        {right}
      </Txt>
    </MotiView>
  );
}

interface GageBannerProps {
  text: string;
  targetName: string;
}

/** Banner shown when a gage (dare) is launched (spec §6 — lancer gage). */
export function GageBanner({ text, targetName }: GageBannerProps) {
  const theme = useTheme();
  return (
    <MotiView {...popIn}>
      <Card glow alt style={styles.gage}>
        <Txt variant="label" style={{ color: theme.colors.accent }}>
          GAGE · {targetName}
        </Txt>
        <Txt variant="subtitle" center>
          {text}
        </Txt>
      </Card>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  bigNumber: { fontSize: 140, fontWeight: '900', color: '#FFFFFF' },
  vsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.lg },
  vsName: { flex: 1, textAlign: 'center', fontSize: 20 },
  gage: { gap: SPACING.sm, borderRadius: RADIUS.lg, alignItems: 'center' },
});
