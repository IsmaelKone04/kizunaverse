import { MotiView } from 'moti';
import { useEffect, useRef } from 'react';
import { Alert, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AnswerOption,
  Button,
  Card,
  Header,
  QuestionView,
  Screen,
  Segmented,
  TimerBar,
  Txt,
} from '@/components';
import type { OptionState } from '@/components';
import { fadeInUp } from '@/animations';
import { allQuestions, categoryCounts } from '@/data/questions';
import { useApplyTheme, useTheme } from '@/hooks';
import { useProfile, useSolo } from '@/store';
import { computeAwards } from '@/utils';
import { themeForCategory, themeForQuestion } from '@/themes';
import { RADIUS, SPACING } from '@/themes';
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

const COUNT_OPTIONS = [5, 10, 15, 20].map((n) => ({ value: String(n), label: `${n}` }));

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

  // Save to career stats exactly once when the game finishes.
  useEffect(() => {
    if (solo.phase !== 'finished') {
      savedRef.current = false;
      return;
    }
    if (savedRef.current) return;
    savedRef.current = true;

    const totalPlayed = solo.questions.length;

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

    recordGame(
      {
        category: solo.config.category,
        difficulty: solo.config.difficulty,
        rank: 1,
        players: 1,
        score: solo.score,
        won: solo.correct >= Math.ceil(totalPlayed / 2),
      },
      solo.correct,
      totalPlayed,
      solo.bestStreak,
      awards,
    );
  }, [solo.phase]);

  const durationMs = DIFFICULTY_CONFIG[solo.config.difficulty].durationSec * 1000;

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
              questions à ce niveau
            </Txt>
          </Card>

          <Card style={styles.section}>
            <Txt variant="label" tone="muted">
              NOMBRE DE QUESTIONS
            </Txt>
            <Segmented
              options={COUNT_OPTIONS}
              value={String(solo.config.questionCount)}
              onChange={(v) => solo.setConfig({ questionCount: Number(v) })}
            />
          </Card>

          <Button label="Commencer" icon="play" size="lg" full onPress={solo.start} />
        </ScrollView>
      </Screen>
    );
  }

  // ─── QUESTION ─────────────────────────────────────────────────────────────
  if (solo.phase === 'question' && currentQ) {
    const publicQ = toPublicQuestion(currentQ);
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
    return (
      <Screen>
        <Header title="Mode Solo" onBack={abandonAlert} />
        <View style={styles.questionWrap}>
          <TimerBar
            remaining={() => Math.max(0, solo.deadline - Date.now())}
            totalMs={durationMs}
          />
          <QuestionView
            question={publicQ}
            index={solo.index}
            total={solo.questions.length}
            compact
          />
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
            <Txt variant="caption" tone="muted">
              Score
            </Txt>
            <Txt variant="subtitle" style={{ color: theme.colors.primary }}>
              {solo.score}
            </Txt>
            {solo.streak > 1 ? (
              <Txt variant="label" tone="accent">
                Série ×{solo.streak}
              </Txt>
            ) : null}
            <Txt variant="caption" tone="muted">
              {solo.index + 1}/{solo.questions.length}
            </Txt>
          </View>
        </View>
      </Screen>
    );
  }

  // ─── REVEAL ───────────────────────────────────────────────────────────────
  if (solo.phase === 'reveal' && currentQ) {
    const publicQ = toPublicQuestion(currentQ);
    const timedOut = solo.chosen === -1;
    const isCorrect = !timedOut && solo.chosen === currentQ.correctIndex;
    const isLast = solo.index === solo.questions.length - 1;

    return (
      <Screen>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <QuestionView
            question={publicQ}
            index={solo.index}
            total={solo.questions.length}
          />

          <MotiView {...fadeInUp}>
            <Card
              style={StyleSheet.flatten([
                styles.resultCard,
                {
                  borderColor: isCorrect ? theme.colors.success : theme.colors.danger,
                  borderWidth: 1.5,
                } as ViewStyle,
              ])}
            >
              {timedOut ? (
                <Txt variant="subtitle" center style={{ color: theme.colors.danger }}>
                  Temps écoulé
                </Txt>
              ) : isCorrect ? (
                <Txt variant="subtitle" center style={{ color: theme.colors.success }}>
                  Bonne réponse !
                </Txt>
              ) : (
                <Txt variant="subtitle" center style={{ color: theme.colors.danger }}>
                  Mauvaise réponse
                </Txt>
              )}
              {solo.lastAwarded > 0 ? (
                <Txt
                  style={{ fontSize: 48, fontWeight: '900', color: theme.colors.primary }}
                  center
                >
                  +{solo.lastAwarded}
                </Txt>
              ) : null}
              <Txt variant="caption" tone="muted" center>
                Score : {solo.score} pts
              </Txt>
            </Card>
          </MotiView>

          {currentQ.explanation ? (
            <Card alt style={styles.section}>
              <Txt variant="label" tone="muted">
                EXPLICATION
              </Txt>
              <Txt variant="body">{currentQ.explanation}</Txt>
            </Card>
          ) : null}

          <View style={styles.options}>
            {currentQ.options.map((opt, i) => {
              let state: OptionState = 'dimmed';
              if (i === currentQ.correctIndex) state = 'correct';
              else if (!timedOut && i === solo.chosen) state = 'wrong';
              return <AnswerOption key={i} index={i} text={opt} state={state} disabled />;
            })}
          </View>

          <Button
            label={isLast ? 'Voir le résultat' : 'Question suivante'}
            icon={isLast ? 'trophy' : 'arrow-forward'}
            size="lg"
            full
            onPress={solo.next}
          />

          <Button
            label="Abandonner la partie"
            icon="close"
            variant="ghost"
            full
            onPress={() =>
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
              )
            }
          />
        </ScrollView>
      </Screen>
    );
  }

  // ─── FINISHED ─────────────────────────────────────────────────────────────
  const pct =
    solo.questions.length > 0
      ? Math.round((solo.correct / solo.questions.length) * 100)
      : 0;

  const medal =
    pct >= 90 ? '🥇' : pct >= 70 ? '🥈' : pct >= 50 ? '🥉' : '💪';

  return (
    <Screen>
      <Header
        title="Résultat"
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
            <Txt variant="caption" tone="muted" center>
              SCORE FINAL
            </Txt>
            <Txt style={[styles.bigScore, { color: theme.colors.primary }]}>{solo.score}</Txt>
            <Txt variant="body" center tone="muted">
              points
            </Txt>
          </Card>
        </MotiView>

        <View style={styles.statRow}>
          <Card style={styles.statCard}>
            <Txt style={[styles.statValue, { color: theme.colors.success }]}>
              {solo.correct}
            </Txt>
            <Txt variant="caption" tone="muted" center>
              Bonnes{'\n'}réponses
            </Txt>
          </Card>
          <Card style={styles.statCard}>
            <Txt style={styles.statValue}>{pct}%</Txt>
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
  // Question phase: fixed layout (no scroll), options fill remaining height.
  questionWrap: { flex: 1, gap: SPACING.md, paddingBottom: SPACING.md },
  optionsFill: { flex: 1, gap: SPACING.sm },
  scoreBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // Reveal phase
  resultCard: { gap: SPACING.sm, alignItems: 'center', padding: SPACING.lg },
  options: { gap: SPACING.sm },
  // Finished phase
  finishedHero: { alignItems: 'center', gap: SPACING.md },
  medal: { fontSize: 56 },
  bigScore: { fontSize: 72, fontWeight: '900' },
  statRow: { flexDirection: 'row', gap: SPACING.sm },
  statCard: { flex: 1, alignItems: 'center', gap: SPACING.xs },
  statValue: { fontSize: 32, fontWeight: '900', textAlign: 'center' },
});
