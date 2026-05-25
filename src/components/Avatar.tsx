import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks';
import { avatarEmoji } from '@/constants';

interface AvatarProps {
  id: string;
  size?: number;
  ring?: boolean;
  dimmed?: boolean;
}

export function Avatar({ id, size = 44, ring, dimmed }: AvatarProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: ring ? theme.colors.primary : theme.colors.border,
          borderWidth: ring ? 2 : 1,
          opacity: dimmed ? 0.45 : 1,
        },
      ]}
    >
      <Text style={{ fontSize: size * 0.5 }}>{avatarEmoji(id)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
});
