import { StyleSheet, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { useTheme } from '@/hooks';
import { RADIUS, SPACING } from '@/themes';
import { Txt } from './Txt';

interface FieldProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  maxLength?: number;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  /** Multi-line input, for pasting a block of text rather than a value. */
  multiline?: boolean;
  numberOfLines?: number;
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  keyboardType,
  autoCapitalize = 'sentences',
  multiline,
  numberOfLines,
}: FieldProps) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      {label ? (
        <Txt variant="label" tone="muted">
          {label}
        </Txt>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        maxLength={maxLength}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        multiline={multiline}
        numberOfLines={numberOfLines}
        style={[
          styles.input,
          multiline && {
            minHeight: 24 * (numberOfLines ?? 4),
            textAlignVertical: 'top' as const,
          },
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            color: theme.colors.text,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: SPACING.xs },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    fontSize: 16,
    fontWeight: '600',
  },
});
