import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  IconButton,
  Onboarding,
  Screen,
  StatTile,
  Txt,
} from '@/components';
import { fadeInUp, popIn } from '@/animations';
import { useAmbient, useApplyTheme, useTheme } from '@/hooks';
import { APP_TAGLINE } from '@/constants';
import { questionCount } from '@/data/questions';
import { useProfile, useSettings } from '@/store';
import { SPACING } from '@/themes';

export function HomeScreen() {
  useApplyTheme('default');
  useAmbient(true);
  const router = useRouter();
  const theme = useTheme();
  const {
    playerName,
    avatar,
    hydrated,
    onboarded,
    lastSession,
    setName,
    setAvatar,
    setOnboarded,
  } = useSettings();
  const stats = useProfile((s) => s.stats);
  const [showHelp, setShowHelp] = useState(false);

  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  // Wait for hydration, otherwise the modal flashes on every cold start before
  // the saved flag has been read back.
  const firstLaunch = hydrated && !onboarded;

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
            <IconButton icon="stats-chart" label="Mes statistiques" onPress={() => router.push('/profile')} />
            <IconButton icon="settings-sharp" label="Réglages" onPress={() => router.push('/settings')} />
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
          <Button
            label="Mode Solo"
            icon="person"
            variant="secondary"
            size="lg"
            full
            onPress={() => router.push('/solo')}
          />
          {lastSession ? (
            <Button
              label={`Rejoindre le dernier salon (${lastSession.code})`}
              icon="time"
              variant="ghost"
              full
              onPress={() => router.push({ pathname: '/join', params: { auto: '1' } })}
            />
          ) : null}
        </MotiView>

        <View style={styles.shortcuts}>
          <Button
            label="Comment ça marche ?"
            icon="help-circle"
            variant="ghost"
            size="sm"
            onPress={() => setShowHelp(true)}
            style={styles.flex}
          />
          <Button
            label="Mes questions"
            icon="create"
            variant="ghost"
            size="sm"
            onPress={() => router.push('/editor')}
            style={styles.flex}
          />
        </View>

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

      {/* Same three screens, two entry points: forced once at first launch,
          reachable for ever after from "Comment ça marche ?". */}
      <Onboarding
        visible={firstLaunch || showHelp}
        askIdentity={firstLaunch}
        name={playerName}
        avatar={avatar}
        onChangeName={setName}
        onChangeAvatar={setAvatar}
        onDone={() => {
          setShowHelp(false);
          if (!onboarded) setOnboarded(true);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: SPACING.lg, gap: SPACING.xl },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  topIcons: { flexDirection: 'row', gap: SPACING.sm },
  hero: { alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.xl },
  logo: { fontSize: 46, fontWeight: '900', letterSpacing: 1 },
  actions: { gap: SPACING.md },
  shortcuts: { flexDirection: 'row', gap: SPACING.sm },
  flex: { flex: 1 },
  stats: { flexDirection: 'row', gap: SPACING.sm },
  offline: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
