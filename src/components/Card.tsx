import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/hooks';
import { RADIUS, SPACING } from '@/themes';

interface CardProps {
  children: ReactNode;
  style?: ViewStyle;
  /** Add a soft neon glow border. */
  glow?: boolean;
  /** Use the alternate (lighter) surface color. */
  alt?: boolean;
  padded?: boolean;
}

export function Card({ children, style, glow, alt, padded = true }: CardProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: alt ? theme.colors.surfaceAlt : theme.colors.surface,
          borderColor: glow ? theme.colors.primary : theme.colors.border,
        },
        glow && {
          shadowColor: theme.glow,
          shadowOpacity: 0.5,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 0 },
          elevation: 8,
        },
        padded && styles.padded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  padded: { padding: SPACING.lg },
});
