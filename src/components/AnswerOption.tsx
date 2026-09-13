import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReduceMotion, useTheme } from '@/hooks';
import { popIn, staggerDelay } from '@/animations';
import { audioManager } from '@/services';
import { RADIUS, SPACING } from '@/themes';
import { Txt } from './Txt';

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dimmed';

interface AnswerOptionProps {
  index: number;
  text: string;
  state: OptionState;
  onPress?: () => void;
  disabled?: boolean;
  /**
   * Share the height left over by the rest of the screen instead of hugging
   * the text. Used during a timed question, where scrolling costs points.
   */
  fill?: boolean;
  /**
   * At reveal: how many players picked this option, out of those who answered.
   * Drawn as a fill behind the text — seeing four people out of six fall for
   * the same trap is the most social moment of a quiz.
   */
  share?: { count: number; total: number };
  /** MC screen turned landscape for a TV: bigger letter pill and text. */
  large?: boolean;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const STATE_SUFFIX: Record<OptionState, string> = {
  idle: '',
  selected: ', sélectionnée',
  correct: ', bonne réponse',
  wrong: ', mauvaise réponse',
  dimmed: ', écartée',
};

export function AnswerOption({
  index,
  text,
  state,
  onPress,
  disabled,
  fill,
  share,
  large,
}: AnswerOptionProps) {
  const theme = useTheme();
  const still = useReduceMotion();
  const sharePct =
    share && share.total > 0 ? Math.round((share.count / share.total) * 100) : null;

  const bg =
    state === 'correct'
      ? theme.colors.success
      : state === 'wrong'
        ? theme.colors.danger
        : state === 'selected'
          ? theme.colors.primary
          : theme.colors.surface;
  const fg =
    state === 'correct'
      ? '#04140D'
      : state === 'wrong'
        ? '#FFFFFF'
        : state === 'selected'
          ? theme.colors.onPrimary
          : theme.colors.text;
  const border =
    state === 'idle' || state === 'dimmed' ? theme.colors.border : 'transparent';

  // The letter pill kept a dark background on a green or violet card: poor
  // contrast, and it read as a leftover rather than part of the answer.
  const painted = state === 'correct' || state === 'wrong' || state === 'selected';

  // Reveal used to be a colour swap and nothing else. The right answer now
  // swells, the one you picked is shaken off.
  const emphasis =
    still || (state !== 'correct' && state !== 'wrong')
      ? {}
      : state === 'correct'
        ? { scale: [1, 1.05, 1] }
        : { translateX: [0, -8, 8, -5, 5, 0] };

  return (
    <MotiView
      {...popIn}
      transition={{ ...popIn.transition, ...staggerDelay(index, 70) }}
      style={fill ? styles.fill : undefined}
    >
      {/* Keyed on the state so entering `correct`/`wrong` replays the sequence. */}
      <MotiView
        key={state}
        animate={emphasis}
        transition={{ type: 'timing', duration: 420 }}
        style={fill ? styles.fill : undefined}
      >
        <Pressable
          accessibilityRole="button"
          // A screen reader used to announce "A". It now reads the answer, and
          // says whether it was picked, right, wrong or ruled out by the 50/50.
          accessibilityLabel={`Réponse ${LETTERS[index] ?? '?'} : ${text}${STATE_SUFFIX[state]}`}
          accessibilityState={{ disabled: !!disabled, selected: state === 'selected' }}
          accessibilityHint={disabled ? undefined : 'Touchez pour répondre'}
          disabled={disabled}
          onPress={() => {
            void audioManager.play('select');
            onPress?.();
          }}
          style={({ pressed }) => [
            styles.option,
            fill && styles.optionFill,
            {
              backgroundColor: bg,
              borderColor: border,
              opacity: state === 'dimmed' ? 0.4 : pressed && !disabled ? 0.85 : 1,
            },
          ]}
        >
          {sharePct != null ? (
            <View pointerEvents="none" style={[styles.shareFill, { width: `${sharePct}%` }]} />
          ) : null}
          <View
            style={[
              styles.letter,
              large && styles.letterLarge,
              {
                backgroundColor: painted ? 'rgba(255,255,255,0.22)' : theme.colors.surfaceAlt,
                borderColor: painted ? 'transparent' : theme.colors.border,
              },
            ]}
          >
            <Txt
              variant="label"
              style={{ color: painted ? fg : theme.colors.text, ...(large ? { fontSize: 20 } : null) }}
            >
              {LETTERS[index] ?? '?'}
            </Txt>
          </View>
          <Txt
            variant="body"
            numberOfLines={fill ? 3 : undefined}
            style={{ flex: 1, color: fg, fontWeight: '700', ...(large ? { fontSize: 26 } : null) }}
          >
            {text}
          </Txt>
          {share ? (
            <Txt variant="label" style={{ color: fg, ...(large ? { fontSize: 20 } : null) }}>
              {share.count}
            </Txt>
          ) : null}
          {state === 'correct' ? (
            <Ionicons name="checkmark-circle" size={large ? 30 : 22} color="#04140D" />
          ) : state === 'wrong' ? (
            <Ionicons name="close-circle" size={large ? 30 : 22} color="#FFFFFF" />
          ) : null}
        </Pressable>
      </MotiView>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    minHeight: 60,
    overflow: 'hidden', // keeps the share fill inside the rounded corners
  },
  shareFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  fill: { flex: 1 },
  // Lower floor than the default: four options plus the rest of the screen
  // must fit on a small phone. 48 still clears the 44 pt touch-target rule.
  optionFill: { flex: 1, minHeight: 48 },
  letter: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterLarge: { width: 44, height: 44 },
});
