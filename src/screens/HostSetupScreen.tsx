import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import {
  Button,
  Card,
  Header,
  HotspotNotice,
  Screen,
  Segmented,
  Txt,
} from '@/components';
import { useApplyTheme, useTheme } from '@/hooks';
import { availableFor, categoryCounts } from '@/data/questions';
import { themeForCategory } from '@/themes';
import { useHost } from '@/store';
import {
  CATEGORY_LABELS,
  DIFFICULTY_CONFIG,
  DIFFICULTY_LABELS,
  type Difficulty,
  type QuestionCategory,
} from '@/types';
import { SPACING } from '@/themes';

const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABELS) as QuestionCategory[]).map((value) => ({
  value,
  label: CATEGORY_LABELS[value],
}));

const DIFFICULTY_OPTIONS = (Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((value) => ({
  value,
  label: DIFFICULTY_LABELS[value],
  color: DIFFICULTY_CONFIG[value].color,
}));

const COUNT_OPTIONS = [5, 10, 15, 20].map((n) => ({ value: String(n), label: `${n}` }));

export function HostSetupScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { config, setConfig, startHosting, seenQuestionIds, clearSeen } = useHost();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useApplyTheme(themeForCategory(config.category).key);
  const counts = categoryCounts();
  const available = availableFor(config.category, new Set(seenQuestionIds));

  const onStart = async () => {
    setStarting(true);
    setError(null);
    try {
      await startHosting();
      router.replace('/host-room');
    } catch (e) {
      setError(
        (e as Error).message ||
          'Impossible de démarrer le serveur. Vérifiez que le partage de connexion (hotspot) est activé, puis réessayez.',
      );
      setStarting(false);
    }
  };

  return (
    <Screen>
      <Header title="Créer une partie" subtitle="Configuration de la session" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <HotspotNotice />

        <Card style={styles.section}>
          <Txt variant="label" tone="muted">
            CATÉGORIE
          </Txt>
          <Segmented
            wrap
            options={CATEGORY_OPTIONS}
            value={config.category}
            onChange={(category) => setConfig({ category })}
          />
          <Txt variant="caption" tone="muted">
            {counts[config.category]} questions disponibles
          </Txt>
        </Card>

        <Card style={styles.section}>
          <Txt variant="label" tone="muted">
            DIFFICULTÉ
          </Txt>
          <Segmented
            wrap
            options={DIFFICULTY_OPTIONS}
            value={config.difficulty}
            onChange={(difficulty) => setConfig({ difficulty })}
          />
          <Txt variant="caption" tone="muted">
            Timer {DIFFICULTY_CONFIG[config.difficulty].durationSec}s · influence pièges & gages
          </Txt>
        </Card>

        <Card style={styles.section}>
          <Txt variant="label" tone="muted">
            NOMBRE DE QUESTIONS
          </Txt>
          <Segmented
            options={COUNT_OPTIONS}
            value={String(config.questionCount)}
            onChange={(v) => setConfig({ questionCount: Number(v) })}
          />
          {/* 76 questions in "extrême" across four categories: a 20-question
              match on one category nearly drains the pool. Say so before the
              round starts rather than repeating questions during it. */}
          {available < config.questionCount ? (
            <Txt variant="caption" tone="warning">
              Seulement {available} question(s) encore inédite(s) dans cette catégorie.
              Certaines déjà posées reviendront, ou choisissez une manche plus courte.
            </Txt>
          ) : null}
        </Card>

        <Card style={styles.section}>
          <ToggleRow
            label="Gages (défis)"
            hint="Inflige un gage au dernier de chaque manche"
            value={config.gagesEnabled}
            onChange={(gagesEnabled) => setConfig({ gagesEnabled })}
            color={theme.colors.accent}
          />
          <ToggleRow
            label="Mode spectateur"
            hint="Les retardataires peuvent observer"
            value={config.allowSpectators}
            onChange={(allowSpectators) => setConfig({ allowSpectators })}
            color={theme.colors.secondary}
          />
          <ToggleRow
            label="Mort subite"
            hint="Départage les égalités en fin de partie"
            value={config.suddenDeathEnabled}
            onChange={(suddenDeathEnabled) => setConfig({ suddenDeathEnabled })}
            color={theme.colors.danger}
          />
          <ToggleRow
            label="Mode équipes"
            hint="Joueurs répartis en équipes, score cumulé"
            value={config.teamMode}
            onChange={(teamMode) => setConfig({ teamMode })}
            color={theme.colors.primary}
          />
          {config.teamMode ? (
            <Segmented
              options={[
                { value: '2', label: '2 équipes' },
                { value: '3', label: '3 équipes' },
                { value: '4', label: '4 équipes' },
              ]}
              value={String(config.teamCount)}
              onChange={(v) => setConfig({ teamCount: Number(v) })}
            />
          ) : null}
        </Card>

        {error ? (
          <Txt tone="danger" center>
            {error}
          </Txt>
        ) : null}

        <Button
          label={starting ? 'Démarrage du serveur…' : 'Lancer le salon'}
          icon="rocket"
          size="lg"
          full
          loading={starting}
          onPress={onStart}
        />
        <Button
          label="Ajouter mes propres questions"
          icon="create"
          variant="ghost"
          full
          onPress={() => router.push('/editor')}
        />
        {/* Questions already asked are skipped from one match to the next —
            unless there are no longer enough left to fill a round. */}
        {seenQuestionIds.length > 0 ? (
          <Button
            label={`Oublier les ${seenQuestionIds.length} questions déjà posées`}
            icon="refresh"
            variant="ghost"
            full
            onPress={clearSeen}
          />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
  color,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
  color: string;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Txt variant="body" weight="700">
          {label}
        </Txt>
        <Txt variant="caption" tone="muted">
          {hint}
        </Txt>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: color }} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: SPACING.xxl, gap: SPACING.md },
  section: { gap: SPACING.md },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
