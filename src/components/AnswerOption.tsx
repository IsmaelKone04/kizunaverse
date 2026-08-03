import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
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
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function AnswerOption({ index, text, state, onPress, disabled, fill }: AnswerOptionProps) {
  const theme = useTheme();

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

  return (
    <MotiView
      {...popIn}
      transition={{ ...popIn.transition, ...staggerDelay(index, 70) }}
      style={fill ? styles.fill : undefined}
    >
      <Pressable
        accessibilityRole="button"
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
        <View
          style={[
            styles.letter,
            { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border },
          ]}
        >
          <Txt variant="label" style={{ color: theme.colors.text }}>
            {LETTERS[index] ?? '?'}
          </Txt>
        </View>
        <Txt
          variant="body"
          numberOfLines={fill ? 3 : undefined}
          style={{ flex: 1, color: fg, fontWeight: '700' }}
        >
          {text}
        </Txt>
        {state === 'correct' ? (
          <Ionicons name="checkmark-circle" size={22} color="#04140D" />
        ) : state === 'wrong' ? (
          <Ionicons name="close-circle" size={22} color="#FFFFFF" />
        ) : null}
      </Pressable>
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
});
