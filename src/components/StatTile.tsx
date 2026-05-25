import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
import { SPACING } from '@/themes';
import { Card } from './Card';
import { Txt } from './Txt';

interface StatTileProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | number;
}

export function StatTile({ icon, label, value }: StatTileProps) {
  const theme = useTheme();
  return (
    <Card alt style={styles.tile}>
      <Ionicons name={icon} size={20} color={theme.colors.primary} />
      <Txt variant="title" style={{ fontSize: 24 }}>
        {value}
      </Txt>
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, minWidth: '28%', alignItems: 'center', gap: 4, paddingVertical: SPACING.lg },
});
