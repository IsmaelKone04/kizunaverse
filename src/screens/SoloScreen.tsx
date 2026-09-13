import { MotiView } from 'moti';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AnswerOption,
  Button,
  Card,
  Confetti,
  Field,
  Header,
  Hearts,
  IconButton,
  QuestionView,
  Screen,
  Segmented,
  TimerBar,
  Txt,
} from '@/components';
import type { OptionState } from '@/components';
import { fadeInUp, popIn } from '@/animations';
import { allQuestions, categoryCounts } from '@/data/questions';
import { useAmbient, useApplyTheme, useTheme } from '@/hooks';
import { audioManager, haptics } from '@/services';
import { MAX_LIVES, resolveExplanation, useExplanationOverrides, useProfile, useSolo } from '@/store';
import { computeAwards } from '@/utils';
import { themeForCategory, themeForQuestion } from '@/themes';
import { SPACING } from '@/themes';
import {
  CATEGORY_LABELS,
  DIFFICULTY_CONFIG,
  DIFFICULTY_LABELS,
  toPublicQuestion,
} from '@/types';
import type { Difficulty, LeaderboardEntry, QuestionCategory } from '@/types';

const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABELS) as QuestionCategory[]).map((v) => ({
  value: v,
  label: CATEGORY_LABELS[v],
}));

const DIFFICULTY_OPTIONS = (Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((v) => ({
  value: v,
  label: DIFFICULTY_LABELS[v],
  color: DIFFICULTY_CONFIG[v].color,
}));

/**
 * Endless solo has no opponent, so "gagnée" is a personal bar rather than a
 * result: ten correct answers before the third mistake. Without a threshold
 * every run would count as a win and the career "Réussite" tile would read
 * 100 % forever.
 */
const SOLO_WIN_THRESHOLD = 10;

export function SoloScreen() {
  const router = useRouter();
  const theme = useTheme();
  const solo = useSolo();
  const recordGame = useProfile((s) => s.recordGame);
  const savedRef = useRef(false);

  const currentQ = solo.questions[solo.index] ?? null;
  const activeThemeKey =
    solo.phase === 'question' || solo.phase === 'reveal'
      ? (currentQ ? themeForQuestion(currentQ).key : 'default')
      : themeForCategory(solo.config.category).key;
  useApplyTheme(activeThemeKey);

  // Same rule as multiplayer: the bed plays in the menus, never over a timed
  // question where the tick is the only sound carrying information.
  useAmbient(solo.phase === 'setup' || solo.phase === 'finished');

  // Cancel pending timeout and set a fresh one for each new question.
  useEffect(() => {
    if (solo.phase !== 'question') return;
    const remaining = solo.deadline - Date.now();
    if (remaining <= 0) {
      solo.timeout();
      return;
    }
    const id = setTimeout(solo.timeout, remaining);
    return () => clearTimeout(id);
  }, [solo.phase, solo.index, solo.deadline]);

  const timedOut = solo.chosen === -1;
  const answeredRight = !timedOut && currentQ != null && solo.chosen === currentQ.correctIndex;

  // Reveal feedback. The wrong answer is the one that costs a life, so it gets
  // the harder cue: buzzer + error haptic.
  useEffect(() => {
    if (solo.phase !== 'reveal' || !currentQ) return;
    if (answeredRight) {
      void audioManager.play('correct');
      haptics.success();
    } else {
      void audioManager.play('wrong');
      haptics.error();
    }
  }, [solo.phase, solo.index]);

  // Game over.
  useEffect(() => {
    if (solo.phase !== 'finished') return;
    void audioManager.play('defeat');
  }, [solo.phase]);

  // Save to career stats exactly once when the game finishes.
  useEffect(() => {
    if (solo.phase !== 'finished') {
      savedRef.current = false;
      return;
    }
    if (savedRef.current) return;
    savedRef.current = true;

    const totalPlayed = solo.results.length;
    if (totalPlayed === 0) return;

    // Build a synthetic entry so computeAwards can evaluate streak / perfect badges.
    // Rank-based badges (👑 champion, 🥈 finalist) are excluded: solo is always rank 1.
    const syntheticEntry: LeaderboardEntry = {
      playerId: 'solo',
      name: '',
      avatar: '',
      team: 0,
      score: solo.score,
      rank: 1,
      correct: solo.correct,
      bestStreak: solo.bestStreak,
    };
    const awards = computeAwards(syntheticEntry, totalPlayed).filter(
      (a) => a.id !== 'champion' && a.id !== 'finalist',
    );

    const isNewRecord = recordGame(
      {
        category: solo.config.category,
        difficulty: solo.config.difficulty,
        rank: 1,
        players: 1,
        score: solo.score,
        won: solo.correct >= SOLO_WIN_THRESHOLD,
      },
      solo.correct,
      totalPlayed,
      solo.bestStreak,
      awards,
    );
    if (isNewRecord) void audioManager.play('dattebayo');
  }, [solo.phase]);

  // Same rule as the store: the bar measures the question's own difficulty.
  const durationMs =
    DIFFICULTY_CONFIG[currentQ?.difficulty ?? solo.config.difficulty].durationSec * 1000;

  const explanationOverrides = useExplanationOverrides((s) => s.overrides);
  const setExplanationOverride = useExplanationOverrides((s) => s.set);
  const effectiveExplanation = resolveExplanation(currentQ, explanationOverrides);
  const [editingExplanation, setEditingExplanation] = useState(false);
  const [explanationDraft, setExplanationDraft] = useState('');

  // A fresh question starts with the editor collapsed, whatever was left open.
  useEffect(() => {
    setEditingExplanation(false);
  }, [solo.index]);

  const abandonAlert = () =>
    Alert.alert(
      'Abandonner ?',
      'La partie en cours sera perdue. Votre score ne sera pas enregistré.',
      [
        { text: 'Continuer à jouer', style: 'cancel' },
        {
          text: 'Abandonner',
          style: 'destructive',
          onPress: () => {
            solo.restart();
            router.replace('/');
          },
        },
      ],
    );

  // ─── SETUP ────────────────────────────────────────────────────────────────
  if (solo.phase === 'setup') {
    const counts = categoryCounts();
    const pool = allQuestions();
    const difficultyCount =
      solo.config.category === 'mix'
        ? pool.filter((q) => q.difficulty === solo.config.difficulty).length
        : pool.filter(
            (q) =>
              q.category === solo.config.category && q.difficulty === solo.config.difficulty,
          ).length;
    return (
      <Screen>
        <Header title="Mode Solo" subtitle="Joue seul, sans réseau" />
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.section}>
            <Txt variant="label" tone="muted">
              CATÉGORIE
            </Txt>
            <Segmented
              wrap
              options={CATEGORY_OPTIONS}
              value={solo.config.category}
              onChange={(v) => solo.setConfig({ category: v as QuestionCategory })}
            />
            <Txt variant="caption" tone="muted">
              {counts[solo.config.category]} questions disponibles
            </Txt>
          </Card>

          <Card style={styles.section}>
            <Txt variant="label" tone="muted">
              DIFFICULTÉ
            </Txt>
            <Segmented
              wrap
              options={DIFFICULTY_OPTIONS}
              value={solo.config.difficulty}
              onChange={(v) => solo.setConfig({ difficulty: v as Difficulty })}
            />
            <Txt variant="caption" tone="muted">
              Timer {DIFFICULTY_CONFIG[solo.config.difficulty].durationSec}s · {difficultyCount}{' '}
              questions à ce niveau, puis les niveaux voisins
            </Txt>
          </Card>

          <Card alt style={styles.rulesCard}>
            <Hearts lives={MAX_LIVES} max={MAX_LIVES} size={26} />
            <Txt variant="body" center>
              Partie sans fin
            </Txt>
            <Txt variant="caption" tone="muted" center>
              Les questions s'enchaînent tant qu'il te reste des vies. Une mauvaise réponse
              ou un temps écoulé coûte un cœur — à zéro, la partie s'arrête.
            </Txt>
          </Card>

          <Button label="Commencer" icon="play" size="lg" full onPress={solo.start} />
        </ScrollView>
      </Screen>
    );
  }

  // ─── QUESTION ─────────────────────────────────────────────────────────────
  if (solo.phase === 'question' && currentQ) {
    const publicQ = toPublicQuestion(currentQ);
    return (
      <Screen>
        <Header title="Mode Solo" onBack={abandonAlert} />
        <View style={styles.questionWrap}>
          <TimerBar
            remaining={() => Math.max(0, solo.deadline - Date.now())}
            totalMs={durationMs}
          />
          <QuestionView question={publicQ} index={solo.index} compact />
          <View style={styles.optionsFill}>
            {currentQ.options.map((opt, i) => (
              <AnswerOption
                key={i}
                index={i}
                text={opt}
                state="idle"
                fill
                onPress={() => solo.answer(i)}
              />
            ))}
          </View>
          <View style={styles.scoreBar}>
            <Hearts lives={solo.lives} max={MAX_LIVES} size={20} />
            <Txt variant="subtitle" style={{ color: theme.colors.primary }}>
              {solo.score}
            </Txt>
            {solo.streak > 1 ? (
              <Txt variant="label" tone="accent">
                Série ×{solo.streak}
              </Txt>
            ) : null}
            <Txt variant="caption" tone="muted">
              Q{solo.index + 1}
            </Txt>
          </View>
        </View>
      </Screen>
    );
  }

  // ─── REVEAL ───────────────────────────────────────────────────────────────
  if (solo.phase === 'reveal' && currentQ) {
    const publicQ = toPublicQuestion(currentQ);
    const gameOver = solo.lives <= 0;

    return (
      <Screen>
        {/* Visual reward for a correct answer: a short burst behind the card. */}
        <Confetti active={answeredRight} variant="burst" count={22} originY={0.34} />
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.revealTop}>
            <Hearts lives={solo.lives} max={MAX_LIVES} size={22} shake={!answeredRight} />
            <Txt variant="caption" tone="muted">
              Q{solo.index + 1} · {solo.score} pts
            </Txt>
          </View>

          <QuestionView question={publicQ} index={solo.index} />

          <MotiView {...(answeredRight ? popIn : fadeInUp)}>
            <Card
              glow={answeredRight}
              style={StyleSheet.flatten([
                styles.resultCard,
                {
                  borderColor: answeredRight ? theme.colors.success : theme.colors.danger,
                  borderWidth: 1.5,
                } as ViewStyle,
              ])}
            >
              {timedOut ? (
                <Txt variant="subtitle" center style={{ color: theme.colors.danger }}>
                  Temps écoulé
                </Txt>
              ) : answeredRight ? (
                <Txt variant="subtitle" center style={{ color: theme.colors.success }}>
                  Bonne réponse !
                </Txt>
              ) : (
                <Txt variant="subtitle" center style={{ color: theme.colors.danger }}>
                  Mauvaise réponse
                </Txt>
              )}
              {solo.lastAwarded > 0 ? (
                <MotiView {...popIn} transition={{ ...popIn.transition, delay: 120 }}>
                  <Txt
                    style={{ fontSize: 48, fontWeight: '900', color: theme.colors.primary }}
                    center
                  >
                    +{solo.lastAwarded}
                  </Txt>
                </MotiView>
              ) : null}
              {!answeredRight ? (
                <Txt variant="caption" center style={{ color: theme.colors.danger }}>
                  {gameOver
                    ? 'Dernier cœur perdu'
                    : `− 1 cœur · ${solo.lives} restant${solo.lives > 1 ? 's' : ''}`}
                </Txt>
              ) : null}
              <Txt variant="caption" tone="muted" center>
                Score : {solo.score} pts
              </Txt>
            </Card>
          </MotiView>

          <Card alt style={styles.section}>
            <View style={styles.explanationHeader}>
              <Txt variant="label" tone="muted">
                EXPLICATION
              </Txt>
              {!editingExplanation ? (
                <IconButton
                  icon={effectiveExplanation ? 'create-outline' : 'add-circle-outline'}
                  label={effectiveExplanation ? "Modifier l'explication" : 'Ajouter une explication'}
                  size={18}
                  color={theme.colors.primary}
                  onPress={() => {
                    setExplanationDraft(effectiveExplanation ?? '');
                    setEditingExplanation(true);
                  }}
                />
              ) : null}
            </View>
            {editingExplanation ? (
              <>
                <Field
                  value={explanationDraft}
                  onChangeText={setExplanationDraft}
                  placeholder="Écris ta propre explication…"
                  multiline
                  numberOfLines={3}
                  maxLength={200}
                />
                <View style={styles.formButtons}>
                  <Button
                    label="Annuler"
                    variant="ghost"
                    size="sm"
                    onPress={() => setEditingExplanation(false)}
                    style={styles.flex}
                  />
                  <Button
                    label="Enregistrer"
                    icon="checkmark"
                    size="sm"
                    onPress={() => {
                      setExplanationOverride(currentQ.id, explanationDraft);
                      setEditingExplanation(false);
                    }}
                    style={styles.flex}
                  />
                </View>
              </>
            ) : effectiveExplanation ? (
              <Txt variant="body">{effectiveExplanation}</Txt>
            ) : (
              <Txt variant="caption" tone="muted">
                Pas encore d'explication pour cette question — ajoute la tienne.
              </Txt>
            )}
          </Card>

          <View style={styles.options}>
            {currentQ.options.map((opt, i) => {
              let state: OptionState = 'dimmed';
              if (i === currentQ.correctIndex) state = 'correct';
              else if (!timedOut && i === solo.chosen) state = 'wrong';
              return <AnswerOption key={i} index={i} text={opt} state={state} disabled />;
            })}
          </View>

          <Button
            label={gameOver ? 'Voir le résultat' : 'Question suivante'}
            icon={gameOver ? 'trophy' : 'arrow-forward'}
            size="lg"
            full
            onPress={solo.next}
          />

          {gameOver ? null : (
            <Button
              label="Abandonner la partie"
              icon="close"
              variant="ghost"
              full
              onPress={abandonAlert}
            />
          )}
        </ScrollView>
      </Screen>
    );
  }

  // ─── FINISHED ─────────────────────────────────────────────────────────────
  const answered = solo.results.length;
  const pct = answered > 0 ? Math.round((solo.correct / answered) * 100) : 0;

  // Endless: the run is measured by how far it went, not by a percentage —
  // three wrong answers is the floor of every game, whatever its length.
  const medal =
    solo.correct >= 30 ? '🥇' : solo.correct >= 20 ? '🥈' : solo.correct >= 10 ? '🥉' : '💪';

  return (
    <Screen>
      <Header
        title="Partie terminée"
        subtitle={`${DIFFICULTY_LABELS[solo.config.difficulty]} · ${CATEGORY_LABELS[solo.config.category]}`}
        onBack={() => {
          solo.restart();
          router.replace('/');
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <MotiView {...fadeInUp}>
          <Card glow style={styles.finishedHero}>
            <Txt style={styles.medal}>{medal}</Txt>
            <Hearts lives={0} max={MAX_LIVES} size={22} />
            <Txt variant="caption" tone="muted" center>
              SCORE FINAL
            </Txt>
            <Txt style={[styles.bigScore, { color: theme.colors.primary }]}>{solo.score}</Txt>
            <Txt variant="body" center tone="muted">
              {solo.correct} bonne{solo.correct > 1 ? 's' : ''} réponse
              {solo.correct > 1 ? 's' : ''} avant les 3 cœurs
            </Txt>
          </Card>
        </MotiView>

        <View style={styles.statRow}>
          <Card style={styles.statCard}>
            <Txt style={styles.statValue}>{answered}</Txt>
            <Txt variant="caption" tone="muted" center>
              Questions{'\n'}jouées
            </Txt>
          </Card>
          <Card style={styles.statCard}>
            <Txt style={[styles.statValue, { color: theme.colors.success }]}>{pct}%</Txt>
            <Txt variant="caption" tone="muted" center>
              Taux de{'\n'}réussite
            </Txt>
          </Card>
          <Card style={styles.statCard}>
            <Txt style={[styles.statValue, { color: theme.colors.accent }]}>
              {solo.bestStreak}
            </Txt>
            <Txt variant="caption" tone="muted" center>
              Meilleure{'\n'}série
            </Txt>
          </Card>
        </View>

        <Button label="Rejouer" icon="refresh" size="lg" full onPress={solo.restart} />
        <Button
          label="Retour à l'accueil"
          icon="home"
          variant="ghost"
          full
          onPress={() => {
            solo.restart();
            router.replace('/');
          }}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: SPACING.xxl, gap: SPACING.md },
  section: { gap: SPACING.md },
  rulesCard: { gap: SPACING.sm, alignItems: 'center', padding: SPACING.lg },
  // Question phase: fixed layout (no scroll), options fill remaining height.
  questionWrap: { flex: 1, gap: SPACING.md, paddingBottom: SPACING.md },
  optionsFill: { flex: 1, gap: SPACING.sm },
  scoreBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // Reveal phase
  revealTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultCard: { gap: SPACING.sm, alignItems: 'center', padding: SPACING.lg },
  options: { gap: SPACING.sm },
  explanationHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  formButtons: { flexDirection: 'row', gap: SPACING.sm },
  flex: { flex: 1 },
  // Finished phase
  finishedHero: { alignItems: 'center', gap: SPACING.md },
  medal: { fontSize: 56 },
  bigScore: { fontSize: 72, fontWeight: '900' },
  statRow: { flexDirection: 'row', gap: SPACING.sm },
  statCard: { flex: 1, alignItems: 'center', gap: SPACING.xs },
  statValue: { fontSize: 32, fontWeight: '900', textAlign: 'center' },
});
