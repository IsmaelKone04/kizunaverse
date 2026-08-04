import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/hooks';
import { pingQuality } from '@/utils';
import type { ConnectionStatus, PublicPlayer } from '@/types';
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

/**
 * A dropped connection is the moment a player closes the app for good. The
 * reconnection logic already restores the player's record, score included —
 * saying so out loud is what keeps them on the screen.
 */
export function ReconnectNotice({ status, score }: { status: ConnectionStatus; score: number }) {
  const theme = useTheme();
  if (status !== 'reconnecting' && status !== 'disconnected') return null;
  return (
    <View style={[styles.notice, { borderColor: theme.colors.warning, backgroundColor: theme.colors.surface }]}>
      <Txt variant="caption" tone="warning" center>
        {status === 'reconnecting' ? 'Reconnexion en cours…' : 'Connexion perdue — nouvelle tentative…'}
        {score > 0
          ? ` Vos ${score} points sont conservés, restez sur cet écran.`
          : ' Votre place est conservée, restez sur cet écran.'}
      </Txt>
    </View>
  );
}

/**
 * The MC's counterpart to `ConnectionPill`: the host had no way of telling a
 * healthy room from one where half the players had silently dropped.
 */
export function HostHealthPill({
  status,
  players,
}: {
  status: ConnectionStatus;
  players: PublicPlayer[];
}) {
  const theme = useTheme();
  const online = players.filter((p) => p.connected).length;
  const offline = players.length - online;
  const color =
    status !== 'connected'
      ? theme.colors.danger
      : offline > 0
        ? theme.colors.warning
        : theme.colors.success;
  const label =
    status !== 'connected'
      ? STATUS_LABEL[status]
      : offline > 0
        ? `${online} en ligne · ${offline} hors-ligne`
        : `${online} en ligne`;

  return (
    <View style={[styles.pill, { borderColor: color, backgroundColor: theme.colors.surface }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Txt variant="caption" style={{ color }}>
        {label}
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
  notice: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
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
