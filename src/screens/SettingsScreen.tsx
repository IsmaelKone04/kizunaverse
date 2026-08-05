import { Alert, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar, Button, Card, Field, Header, Screen, Segmented, Txt } from '@/components';
import { useApplyTheme, useTheme } from '@/hooks';
import { AVATARS, APP_NAME, APP_VERSION } from '@/constants';
import { useCustomQuestions, useProfile, useSettings } from '@/store';
import { SPACING } from '@/themes';

const VOLUME_OPTIONS = [
  { value: '0.4', label: 'Bas' },
  { value: '0.9', label: 'Moyen' },
  { value: '1', label: 'Fort' },
];

export function SettingsScreen() {
  useApplyTheme('default');
  const theme = useTheme();
  const router = useRouter();
  const customCount = useCustomQuestions((s) => s.questions.length);
  const resetProfile = useProfile((s) => s.reset);
  const {
    playerName,
    avatar,
    soundEnabled,
    musicEnabled,
    volume,
    hapticsEnabled,
    setName,
    setAvatar,
    setSoundEnabled,
    setMusicEnabled,
    setVolume,
    setHapticsEnabled,
  } = useSettings();

  return (
    <Screen>
      <Header title="Réglages" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.section}>
          <Field
            label="PSEUDO"
            value={playerName}
            onChangeText={setName}
            placeholder="Votre pseudo"
            maxLength={18}
          />
          <Txt variant="label" tone="muted">
            AVATAR
          </Txt>
          <View style={styles.avatars}>
            {AVATARS.map((a) => (
              <Pressable key={a.id} onPress={() => setAvatar(a.id)}>
                <Avatar id={a.id} size={50} ring={a.id === avatar} dimmed={a.id !== avatar} />
              </Pressable>
            ))}
          </View>
        </Card>

        <Card style={styles.section}>
          <Row label="Effets sonores">
            <Switch
              value={soundEnabled}
              onValueChange={setSoundEnabled}
              trackColor={{ true: theme.colors.primary }}
            />
          </Row>
          {/* Three steps rather than a slider: no slider ships with React
              Native, and a party game does not need finer than this. */}
          {soundEnabled ? (
            <>
              <Segmented
                options={VOLUME_OPTIONS}
                value={String(volume)}
                onChange={(v) => setVolume(Number(v))}
              />
              <Row label="Musique d’ambiance">
                <Switch
                  value={musicEnabled}
                  onValueChange={setMusicEnabled}
                  trackColor={{ true: theme.colors.primary }}
                />
              </Row>
              <Txt variant="caption" tone="muted">
                Boucle discrète dans les menus et le salon d’attente. Elle se tait pendant les
                questions.
              </Txt>
            </>
          ) : null}
          <Row label="Vibrations (haptique)">
            <Switch
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
              trackColor={{ true: theme.colors.primary }}
            />
          </Row>
        </Card>

        <Card style={styles.section}>
          <Txt variant="label" tone="muted">
            CONTENU
          </Txt>
          <Button
            label={`Éditeur de questions (${customCount})`}
            icon="create"
            variant="secondary"
            full
            onPress={() => router.push('/editor')}
          />
          <Txt variant="caption" tone="muted">
            Créez vos propres questions — elles s’ajoutent au pool de jeu (côté hôte).
          </Txt>
        </Card>

        <Card style={styles.section}>
          <Txt variant="label" tone="muted">
            DONNÉES
          </Txt>
          <Button
            label="Réinitialiser les statistiques"
            icon="trash"
            variant="danger"
            full
            onPress={() =>
              Alert.alert(
                'Réinitialiser les statistiques ?',
                'Toutes vos parties, scores et badges seront supprimés. Cette action est irréversible.',
                [
                  { text: 'Annuler', style: 'cancel' },
                  { text: 'Réinitialiser', style: 'destructive', onPress: resetProfile },
                ],
              )
            }
          />
          <Txt variant="caption" tone="muted">
            Supprime l'historique des parties, les scores et les badges. Vos questions
            personnalisées ne sont pas affectées.
          </Txt>
        </Card>

        <Card alt style={{ gap: SPACING.xs }}>
          <Txt variant="label">{APP_NAME}</Txt>
          <Txt variant="caption" tone="muted">
            Version {APP_VERSION} · Fonctionne entièrement hors ligne via réseau Wi-Fi local.
          </Txt>
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Txt variant="body" weight="700">
        {label}
      </Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: SPACING.xxl, gap: SPACING.md },
  section: { gap: SPACING.md },
  avatars: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
