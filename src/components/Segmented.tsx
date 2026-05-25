import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
import { haptics } from '@/services';
import { RADIUS, SPACING } from '@/themes';
import { Txt } from './Txt';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  color?: string;
}

interface SegmentedProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Lay options out in a wrapping grid instead of a single row. */
  wrap?: boolean;
}

export function Segmented<T extends string>({ options, value, onChange, wrap }: SegmentedProps<T>) {
  const theme = useTheme();
  return (
    <View style={[styles.row, wrap && styles.wrap]}>
      {options.map((opt) => {
        const active = opt.value === value;
        const tint = opt.color ?? theme.colors.primary;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              haptics.light();
              onChange(opt.value);
            }}
            style={[
              styles.seg,
              wrap ? styles.segWrap : styles.segFlex,
              {
                backgroundColor: active ? tint : theme.colors.surface,
                borderColor: active ? tint : theme.colors.border,
              },
            ]}
          >
            <Txt
              variant="label"
              style={{ color: active ? theme.colors.onPrimary : theme.colors.textMuted }}
            >
              {opt.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACING.sm },
  wrap: { flexWrap: 'wrap' },
  seg: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segFlex: { flex: 1 },
  segWrap: { minWidth: '30%', flexGrow: 1 },
});
