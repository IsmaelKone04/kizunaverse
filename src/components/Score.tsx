import { MotiView } from 'moti';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '@/hooks';
import { RADIUS, SPACING } from '@/themes';
import { Txt } from './Txt';

/**
 * Ease a displayed number towards its target instead of snapping to it.
 * Scoring is the reward loop of the whole game and it used to happen in a
 * single silent frame.
 */
function useCountUp(value: number, durationMs = 600): number {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    const start = shownRef.current;
    if (start === value) return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
      const next = Math.round(start + (value - start) * eased);
      shownRef.current = next;
      setShown(next);
      if (p >= 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [value, durationMs]);

  return shown;
}

/** The player's running total, counting up and flashing when it moves. */
export function ScoreCounter({ score }: { score: number }) {
  const shown = useCountUp(score);
  return (
    // Remounting on every new total is what replays the pop — cheap, and it
    // keeps the counter itself (a hook in this component) intact.
    <MotiView
      key={score}
      from={{ scale: 1.22 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', damping: 11, stiffness: 260 }}
    >
      <Txt variant="subtitle" style={{ fontSize: 15 }}>
        {shown} pts
      </Txt>
    </MotiView>
  );
}

/**
 * The streak is worth up to 125 bonus points and used to be grey text. It now
 * grows as it builds and visibly breaks when it is lost.
 */
export function StreakBadge({ streak }: { streak: number }) {
  const theme = useTheme();
  const prev = useRef(streak);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const lost = prev.current >= 2 && streak < 2;
    prev.current = streak;
    if (!lost) return;
    setBroken(true);
    const id = setTimeout(() => setBroken(false), 1600);
    return () => clearTimeout(id);
  }, [streak]);

  if (broken) {
    return (
      <MotiView
        from={{ translateX: 0 }}
        animate={{ translateX: [0, -6, 6, -4, 4, 0] }}
        transition={{ type: 'timing', duration: 420 }}
        style={[styles.badge, { borderColor: theme.colors.danger }]}
      >
        <Txt variant="caption" style={{ color: theme.colors.danger }}>
          💔 Série brisée
        </Txt>
      </MotiView>
    );
  }

  if (streak < 2) return null;

  return (
    <MotiView
      key={streak}
      from={{ scale: 0.55 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', damping: 9, stiffness: 220 }}
      style={[styles.badge, { borderColor: theme.colors.warning }]}
    >
      <Txt
        variant="caption"
        style={{ color: theme.colors.warning, fontSize: 12 + Math.min(streak, 6) }}
      >
        🔥 x{streak}
      </Txt>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
});
