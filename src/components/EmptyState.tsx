import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
import { SPACING } from '@/themes';
import { Button } from './Button';
import { Card } from './Card';
import { Txt } from './Txt';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  hint?: string;
  /** Optional way out — an empty screen that offers nothing is a dead end. */
  action?: { label: string; icon?: keyof typeof Ionicons.glyphMap; onPress: () => void };
  /** Bare layout, for tight containers such as the chat log. */
  compact?: boolean;
}

/**
 * Shared treatment for "there is nothing here yet". Grey centred sentences
 * read as a bug; an icon plus a next step reads as a state.
 */
export function EmptyState({ icon, title, hint, action, compact }: EmptyStateProps) {
  const theme = useTheme();
  const body = (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <Ionicons
        name={icon}
        size={compact ? 22 : 40}
        color={theme.colors.textMuted}
      />
      <Txt variant={compact ? 'caption' : 'subtitle'} tone="muted" center>
        {title}
      </Txt>
      {hint ? (
        <Txt variant="caption" tone="muted" center>
          {hint}
        </Txt>
      ) : null}
      {action ? (
        <Button
          label={action.label}
          icon={action.icon}
          variant="secondary"
          size="sm"
          onPress={action.onPress}
        />
      ) : null}
    </View>
  );

  return compact ? body : <Card alt>{body}</Card>;
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.md },
  wrapCompact: { paddingVertical: SPACING.sm, gap: 4 },
});
