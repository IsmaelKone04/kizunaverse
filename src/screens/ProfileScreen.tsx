import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, EmptyState, Header, Screen, StatTile, Txt } from '@/components';
import { useApplyTheme } from '@/hooks';
import { useProfile } from '@/store';
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '@/types';
import { rankLabel } from '@/utils';
import { SPACING } from '@/themes';

export function ProfileScreen() {
  useApplyTheme('default');
  const { stats, history, awards, reset } = useProfile();

  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;
  const accuracy =
    stats.questionsAnswered > 0
      ? Math.round((stats.correctAnswers / stats.questionsAnswered) * 100)
      : 0;

  return (
    <Screen>
      <Header title="Profil & Statistiques" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          <StatTile icon="game-controller" label="Parties" value={stats.gamesPlayed} />
          <StatTile icon="trophy" label="Victoires" value={stats.gamesWon} />
          <StatTile icon="ribbon" label="% Victoires" value={`${winRate}%`} />
          <StatTile icon="checkmark-circle" label="Bonnes rép." value={stats.correctAnswers} />
          <StatTile icon="speedometer" label="Précision" value={`${accuracy}%`} />
          <StatTile icon="flame" label="Meilleure série" value={stats.bestStreak} />
        </View>

        {/* The badges existed for the length of one end screen and were then
            discarded. They are now kept, counted, and shown here. */}
        {awards.length > 0 ? (
          <>
            <Txt variant="subtitle">Mes badges</Txt>
            <Card alt style={styles.awards}>
              {awards.map((a) => (
                <View key={a.id} style={styles.award}>
                  <Txt style={{ fontSize: 26 }}>{a.emoji}</Txt>
                  <Txt variant="caption" center>
                    {a.label}
                  </Txt>
                  <Txt variant="caption" tone="muted">
                    ×{a.count}
                  </Txt>
                </View>
              ))}
            </Card>
          </>
        ) : null}

        <Txt variant="subtitle">Historique récent</Txt>
        {history.length === 0 ? (
          <EmptyState
            icon="game-controller-outline"
            title="Aucune partie jouée"
            hint="Hébergez un salon ou rejoignez celui d’un ami : vos résultats s’afficheront ici."
          />
        ) : (
          history.map((h) => (
            <Card key={h.id} alt style={styles.historyRow}>
              <View style={{ flex: 1 }}>
                <Txt variant="body" weight="700">
                  {CATEGORY_LABELS[h.category]} · {DIFFICULTY_LABELS[h.difficulty]}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {rankLabel(h.rank)} / {h.players} joueurs · {new Date(h.date).toLocaleDateString()}
                </Txt>
              </View>
              <Txt variant="subtitle" tone={h.won ? 'success' : 'primary'}>
                {h.score}
              </Txt>
            </Card>
          ))
        )}

        {history.length > 0 ? (
          <Button label="Réinitialiser les statistiques" icon="trash" variant="ghost" onPress={reset} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: SPACING.xxl, gap: SPACING.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  awards: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.lg, justifyContent: 'center' },
  award: { alignItems: 'center', gap: 2, minWidth: 72 },
});
