import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/hooks';
import { pingQuality } from '@/utils';
import type { ConnectionStatus } from '@/types';
import { RADIUS, SPACING } from '@/themes';
import { Txt } from './Txt';

interface ChipProps {
  label: string;
  active?: boolean;
  color?: string;
  style?: ViewStyle;
}

export function Chip({ label, active, color, style }: ChipProps) {
  const theme = useTheme();
  const tint = color ?? theme.colors.primary;
  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: active ? tint : theme.colors.surfaceAlt,
          borderColor: active ? tint : theme.colors.border,
        },
        style,
      ]}
    >
      <Txt variant="caption" style={{ color: active ? theme.colors.onPrimary : theme.colors.textMuted }}>
        {label}
      </Txt>
    </View>
  );
}

export function PingDot({ ping }: { ping: number }) {
  const theme = useTheme();
  const q = pingQuality(ping);
  const color =
    q === 'good' ? theme.colors.success : q === 'ok' ? theme.colors.warning : theme.colors.danger;
  return (
    <View style={styles.pingRow}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Txt variant="caption" tone="muted">
        {ping > 0 ? `${ping}ms` : '—'}
      </Txt>
    </View>
  );
}

const STATUS_LABEL: Record<ConnectionStatus, string> = {
  idle: 'Hors ligne',
  starting: 'Démarrage…',
  connecting: 'Connexion…',
  handshaking: 'Synchronisation…',
  connected: 'Connecté',
  reconnecting: 'Reconnexion…',
  disconnected: 'Déconnecté',
  error: 'Erreur',
};

export function ConnectionPill({ status }: { status: ConnectionStatus }) {
  const theme = useTheme();
  const color =
    status === 'connected'
      ? theme.colors.success
      : status === 'reconnecting' || status === 'connecting' || status === 'handshaking' || status === 'starting'
        ? theme.colors.warning
        : theme.colors.danger;
  return (
    <View style={[styles.pill, { borderColor: color, backgroundColor: theme.colors.surface }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Txt variant="caption" style={{ color }}>
        {STATUS_LABEL[status]}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  pingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
});
