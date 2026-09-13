import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
import type { GameConfig, PublicPlayer } from '@/types';
import { CATEGORY_LABELS, DIFFICULTY_CONFIG, DIFFICULTY_LABELS } from '@/types';
import { SPACING } from '@/themes';
import { Chip } from './Badges';
import { Txt } from './Txt';

/**
 * What we are about to play. Waiting in a lobby without knowing the category,
 * the difficulty or the length of the match is waiting in the dark.
 */
export function MatchSummary({ config }: { config: GameConfig }) {
  const modes: string[] = [];
  if (config.teamMode) modes.push(`Équipes (${config.teamCount})`);
  if (config.gagesEnabled) modes.push('Gages');
  if (config.suddenDeathEnabled) modes.push('Mort subite');

  return (
    <View style={styles.chips}>
      <Chip label={CATEGORY_LABELS[config.category]} />
      <Chip
        label={DIFFICULTY_LABELS[config.difficulty]}
        active
        color={DIFFICULTY_CONFIG[config.difficulty].color}
      />
      <Chip label={`${config.lives} vie${config.lives > 1 ? 's' : ''} ❤️`} />
      <Chip label={`${DIFFICULTY_CONFIG[config.difficulty].durationSec}s par question`} />
      {modes.map((m) => (
        <Chip key={m} label={m} />
      ))}
    </View>
  );
}

/** "3/5 prêts" — spectators never count, they have nothing to be ready for. */
export function ReadyCount({
  players,
  label = 'prêts',
}: {
  players: PublicPlayer[];
  label?: string;
}) {
  const theme = useTheme();
  const playing = players.filter((p) => !p.isSpectator);
  if (playing.length === 0) return null;
  const ready = playing.filter((p) => p.isReady).length;
  const all = ready === playing.length;

  return (
    <View style={styles.readyRow}>
      {playing.map((p) => (
        <View
          key={p.id}
          style={[
            styles.dot,
            { backgroundColor: p.isReady ? theme.colors.success : theme.colors.border },
          ]}
        />
      ))}
      <Txt variant="caption" tone={all ? 'success' : 'muted'}>
        {ready}/{playing.length} {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, justifyContent: 'center' },
  readyRow: { flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
