import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { StyleSheet, View } from 'react-native';
import { LinearTransition } from 'react-native-reanimated';
import { useTheme } from '@/hooks';
import { fadeInUp, staggerDelay } from '@/animations';
import { teamDef } from '@/constants';
import type { PublicPlayer } from '@/types';
import { shortName } from '@/utils';
import { SPACING } from '@/themes';
import { Avatar } from './Avatar';
import { Card } from './Card';
import { IconButton } from './Button';
import { PingDot } from './Badges';
import { Txt } from './Txt';

interface PlayerRowProps {
  player: PublicPlayer;
  index: number;
  highlight?: boolean;
  showScore?: boolean;
  onKick?: (playerId: string) => void;
}

export function PlayerRow({ player, index, highlight, showScore, onKick }: PlayerRowProps) {
  const theme = useTheme();
  return (
    <MotiView
      layout={LinearTransition.duration(320)}
      {...fadeInUp}
      transition={{ ...fadeInUp.transition, ...staggerDelay(index) }}
    >
      <Card
        padded={false}
        glow={highlight}
        style={styles.row}
      >
        <Avatar id={player.avatar} size={42} ring={player.isHost} dimmed={!player.connected} />
        <View style={styles.info}>
          <View style={styles.nameRow}>
            {player.team > 0 ? (
              <View
                style={[
                  styles.teamDot,
                  { backgroundColor: teamDef(player.team)?.color ?? theme.colors.primary },
                ]}
              />
            ) : null}
            <Txt variant="subtitle" numberOfLines={1} style={{ fontSize: 16 }}>
              {shortName(player.name)}
            </Txt>
            {player.isHost ? (
              <Ionicons name="ribbon" size={14} color={theme.colors.primary} />
            ) : null}
            {player.isSpectator ? (
              <Ionicons name="eye" size={14} color={theme.colors.textMuted} />
            ) : null}
          </View>
          <View style={styles.meta}>
            <PingDot ping={player.ping} />
            {player.isReady && !player.isSpectator ? (
              <Txt variant="caption" tone="success">
                Prêt
              </Txt>
            ) : null}
            {!player.connected ? (
              <Txt variant="caption" tone="danger">
                Hors-ligne
              </Txt>
            ) : null}
          </View>
        </View>
        {showScore ? (
          <Txt variant="subtitle" tone="primary">
            {player.score}
          </Txt>
        ) : null}
        {onKick && !player.isHost ? (
          <IconButton
            icon="close-circle-outline"
            label={`Expulser ${player.name}`}
            size={20}
            color={theme.colors.danger}
            onPress={() => onKick(player.id)}
          />
        ) : null}
      </Card>
    </MotiView>
  );
}

interface PlayerListProps {
  players: PublicPlayer[];
  currentPlayerId?: string | null;
  showScore?: boolean;
  onKick?: (playerId: string) => void;
}

export function PlayerList({ players, currentPlayerId, showScore, onKick }: PlayerListProps) {
  return (
    <View style={styles.list}>
      {players.map((p, i) => (
        <PlayerRow
          key={p.id}
          player={p}
          index={i}
          highlight={p.id === currentPlayerId}
          showScore={showScore}
          onKick={onKick}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: SPACING.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
  },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  teamDot: { width: 10, height: 10, borderRadius: 5 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
