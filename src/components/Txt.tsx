import { Text, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '@/hooks';
import { FONT_SIZE } from '@/themes';

type Variant = 'display' | 'title' | 'subtitle' | 'body' | 'label' | 'caption';
type Tone = 'default' | 'muted' | 'primary' | 'accent' | 'success' | 'danger' | 'warning';

interface TxtProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
  weight?: TextStyle['fontWeight'];
  center?: boolean;
}

const VARIANT_STYLE: Record<Variant, TextStyle> = {
  display: { fontSize: FONT_SIZE.xxxl, fontWeight: '900', letterSpacing: 0.5 },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: '800' },
  subtitle: { fontSize: FONT_SIZE.lg, fontWeight: '700' },
  body: { fontSize: FONT_SIZE.md, fontWeight: '500' },
  label: { fontSize: FONT_SIZE.sm, fontWeight: '700', letterSpacing: 0.4 },
  caption: { fontSize: FONT_SIZE.xs, fontWeight: '600' },
};

/**
 * Headline text has the least room to grow, small print the most. Anything
 * above these ratios starts pushing answer options off a 5.5" screen.
 */
const MAX_FONT_SCALE: Record<Variant, number> = {
  display: 1.15,
  title: 1.2,
  subtitle: 1.25,
  body: 1.3,
  label: 1.4,
  caption: 1.5,
};

/** Themed text primitive used across the app. */
export function Txt({
  variant = 'body',
  tone = 'default',
  weight,
  center,
  style,
  ...rest
}: TxtProps) {
  const theme = useTheme();
  const toneColor: Record<Tone, string> = {
    default: theme.colors.text,
    muted: theme.colors.textMuted,
    primary: theme.colors.primary,
    accent: theme.colors.accent,
    success: theme.colors.success,
    danger: theme.colors.danger,
    warning: theme.colors.warning,
  };
  return (
    <Text
      // Font scaling was neither honoured nor bounded. Honour it, but cap it:
      // past ~130 % a fixed-height question screen stops fitting.
      allowFontScaling
      maxFontSizeMultiplier={MAX_FONT_SCALE[variant]}
      {...rest}
      style={[
        VARIANT_STYLE[variant],
        { color: toneColor[tone] },
        weight ? { fontWeight: weight } : null,
        center ? { textAlign: 'center' } : null,
        style,
      ]}
    />
  );
}
