import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { StyleSheet, View } from 'react-native';
import { useReduceMotion, useTheme } from '@/hooks';
import { SPACING } from '@/themes';

interface HeartsProps {
  lives: number;
  max?: number;
  size?: number;
  /**
   * A life was just lost: the heart that went out gets a beat before settling
   * into its outline. Off during a question, on during the reveal.
   */
  shake?: boolean;
}

/** Remaining lives, drawn as filled / empty hearts. */
export function Hearts({ lives, max = 3, size = 22, shake = false }: HeartsProps) {
  const theme = useTheme();
  const still = useReduceMotion();

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`${lives} vie${lives > 1 ? 's' : ''} sur ${max}`}
      style={styles.row}
    >
      {Array.from({ length: max }).map((_, i) => {
        const alive = i < lives;
        // Only the heart at the boundary is the one that just went out.
        const justLost = shake && !still && i === lives;
        return (
          <MotiView
            key={i}
            animate={justLost ? { scale: [1.5, 0.85, 1], opacity: [1, 0.5, 1] } : {}}
            transition={{ type: 'timing', duration: 420 }}
          >
            <Ionicons
              name={alive ? 'heart' : 'heart-outline'}
              size={size}
              color={alive ? theme.colors.danger : theme.colors.border}
            />
          </MotiView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
});
