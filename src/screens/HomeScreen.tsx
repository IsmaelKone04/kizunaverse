import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  Screen,
  StatTile,
  Txt,
} from '@/components';
import { fadeInUp, popIn } from '@/animations';
import { useApplyTheme, useTheme } from '@/hooks';
import { APP_TAGLINE } from '@/constants';
import { questionCount } from '@/data/questions';
import { useProfile, useSettings } from '@/store';
import { SPACING } from '@/themes';

export function HomeScreen() {
  useApplyTheme('default');
  const router = useRouter();
  const theme = useTheme();
  const { playerName, avatar } = useSettings();
  const stats = useProfile((s) => s.stats);

  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable style={styles.identity} onPress={() => router.push('/settings')}>
            <Avatar id={avatar} size={40} ring />
            <View>
              <Txt variant="caption" tone="muted">
                Joueur
              </Txt>
              <Txt variant="subtitle" style={{ fontSize: 15 }}>
                {playerName || 'Anonyme'}
              </Txt>
            </View>
          </Pressable>
          <View style={styles.topIcons}>
            <Ionicons
              name="stats-chart"
              size={24}
              color={theme.colors.text}
              onPress={() => router.push('/profile')}
            />
            <Ionicons
              name="settings-sharp"
              size={24}
              color={theme.colors.text}
              onPress={() => router.push('/settings')}
            />
          </View>
        </View>

        <MotiView {...popIn} style={styles.hero}>
          <Txt style={[styles.logo, { color: theme.colors.text }]}>
            Kizuna
            <Txt style={[styles.logo, { color: theme.colors.primary }]}>Verse</Txt>
          </Txt>
          <Txt variant="caption" tone="muted" center>
            {APP_TAGLINE}
          </Txt>
        </MotiView>

        <MotiView {...fadeInUp} style={styles.actions}>
          <Button
            label="Créer une partie"
            icon="add-circle"
            size="lg"
            full
            onPress={() => router.push('/host-setup')}
          />
          <Button
            label="Rejoindre une partie"
            icon="enter"
            variant="secondary"
            size="lg"
            full
            onPress={() => router.push('/join')}
          />
        </MotiView>

        <View style={styles.stats}>
          <StatTile icon="game-controller" label="Parties" value={stats.gamesPlayed} />
          <StatTile icon="trophy" label="Victoires" value={stats.gamesWon} />
          <StatTile icon="flame" label="Réussite" value={`${winRate}%`} />
        </View>

        <Card alt style={styles.offline}>
          <Ionicons name="wifi" size={20} color={theme.colors.success} />
          <View style={{ flex: 1 }}>
            <Txt variant="label">100% Hors ligne · Réseau local</Txt>
            <Txt variant="caption" tone="muted">
              {questionCount()} questions embarquées. Aucune connexion Internet requise.
            </Txt>
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: SPACING.lg, gap: SPACING.xl },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  topIcons: { flexDirection: 'row', gap: SPACING.lg },
  hero: { alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.xl },
  logo: { fontSize: 46, fontWeight: '900', letterSpacing: 1 },
  actions: { gap: SPACING.md },
  stats: { flexDirection: 'row', gap: SPACING.sm },
  offline: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
