import { MotiView } from 'moti';
import { StyleSheet, View } from 'react-native';
import { LinearTransition } from 'react-native-reanimated';
import { useTheme } from '@/hooks';
import { fadeInUp, staggerDelay } from '@/animations';
import type { LeaderboardEntry } from '@/types';
import { shortName } from '@/utils';
import { RADIUS, SPACING } from '@/themes';
import { Avatar } from './Avatar';
import { Txt } from './Txt';

const MEDALS = ['🥇', '🥈', '🥉'];

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  currentPlayerId?: string | null;
  /** Show correct-count + best streak under each row. */
  detailed?: boolean;
}

export function Leaderboard({ entries, currentPlayerId, detailed }: LeaderboardProps) {
  const theme = useTheme();
  return (
    <View style={styles.list}>
      {entries.map((e, i) => {
        const isMe = e.playerId === currentPlayerId;
        return (
          // `layout` is what makes a player visibly overtake another. Without
          // it a rank change was an instant swap, so nobody saw it happen.
          <MotiView
            key={e.playerId}
            layout={LinearTransition.duration(420)}
            {...fadeInUp}
            transition={{ ...fadeInUp.transition, ...staggerDelay(i) }}
          >
            <View
              style={[
                styles.row,
                {
                  backgroundColor: isMe ? theme.colors.surfaceAlt : theme.colors.surface,
                  borderColor: isMe ? theme.colors.primary : theme.colors.border,
                },
              ]}
            >
              <View style={styles.rank}>
                <Txt variant="subtitle" style={{ fontSize: 18 }}>
                  {MEDALS[i] ?? `${e.rank}`}
                </Txt>
              </View>
              <Avatar id={e.avatar} size={38} ring={i === 0} />
              <View style={styles.info}>
                <Txt variant="subtitle" numberOfLines={1} style={{ fontSize: 16 }}>
                  {shortName(e.name)}
                </Txt>
                {detailed ? (
                  <Txt variant="caption" tone="muted">
                    {e.correct} bonnes · série x{e.bestStreak}
                  </Txt>
                ) : null}
              </View>
              <Txt variant="title" tone="primary" style={{ fontSize: 22 }}>
                {e.score}
              </Txt>
            </View>
          </MotiView>
        );
      })}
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
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  rank: { width: 30, alignItems: 'center' },
  info: { flex: 1, gap: 2 },
});
