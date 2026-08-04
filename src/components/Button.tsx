import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@/hooks';
import { audioManager, haptics } from '@/services';
import { RADIUS, SPACING } from '@/themes';
import { Txt } from './Txt';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  loading,
  full,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const [pressed, setPressed] = useState(false);

  const bg: Record<Variant, string> = {
    primary: theme.colors.primary,
    secondary: theme.colors.surfaceAlt,
    ghost: 'transparent',
    danger: theme.colors.danger,
    success: theme.colors.success,
  };
  const fg: Record<Variant, string> = {
    primary: theme.colors.onPrimary,
    secondary: theme.colors.text,
    ghost: theme.colors.text,
    danger: '#FFFFFF',
    success: '#04140D',
  };
  const pad: Record<Size, ViewStyle> = {
    sm: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md },
    md: { paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg },
    lg: { paddingVertical: SPACING.lg, paddingHorizontal: SPACING.xl },
  };
  const fontSize = size === 'lg' ? 18 : size === 'sm' ? 13 : 16;
  const isGlowing = (variant === 'primary' || variant === 'danger') && !disabled;

  return (
    <MotiView
      animate={{ scale: pressed && !disabled ? 0.96 : 1 }}
      transition={{ type: 'timing', duration: 90 }}
      style={full ? styles.full : undefined}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
        disabled={disabled || loading}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onPress={() => {
          haptics.light();
          void audioManager.play('click');
          onPress();
        }}
        style={[
          styles.base,
          pad[size],
          {
            backgroundColor: bg[variant],
            borderColor: variant === 'ghost' ? theme.colors.border : 'transparent',
            borderWidth: variant === 'ghost' ? 1 : 0,
            opacity: disabled ? 0.4 : 1,
          },
          isGlowing && {
            shadowColor: theme.glow,
            shadowOpacity: 0.6,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          },
          full && styles.full,
          style,
        ]}
      >
        <View style={styles.row}>
          {loading ? (
            <ActivityIndicator color={fg[variant]} />
          ) : (
            <>
              {icon ? <Ionicons name={icon} size={fontSize + 2} color={fg[variant]} /> : null}
              <Txt style={{ color: fg[variant], fontSize, fontWeight: '800' }}>{label}</Txt>
            </>
          )}
        </View>
      </Pressable>
    </MotiView>
  );
}

interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  color?: string;
  size?: number;
  disabled?: boolean;
  style?: ViewStyle;
  /** Spoken name — an icon alone tells a screen reader nothing. */
  label?: string;
}

export function IconButton({
  icon,
  onPress,
  color,
  size = 22,
  disabled,
  style,
  label,
}: IconButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? icon.replace(/-outline$|-sharp$/, '').replace(/-/g, ' ')}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.light();
        void audioManager.play('click');
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={color ?? theme.colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  full: { width: '100%' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
