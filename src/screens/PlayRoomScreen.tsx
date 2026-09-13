import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import {
  AnswerOption,
  AnswerProgress,
  AwardsRow,
  Avatar,
  Button,
  Card,
  ChatPanel,
  Confetti,
  ConnectionPill,
  CountdownOverlay,
  GageBanner,
  Hearts,
  Leaderboard,
  MatchSummary,
  PlayerList,
  PowerupBar,
  QuestionView,
  ReactionBar,
  ReactionsOverlay,
  ReadyCount,
  ReconnectNotice,
  Screen,
  ScoreCounter,
  StreakBadge,
  SuddenDeathBanner,
  TeamStandings,
  TimerBar,
  Txt,
  VsOverlay,
} from '@/components';
import type { OptionState } from '@/components';
import type { AnswerResult } from '@/types';
import { fadeInUp } from '@/animations';
import { useAmbient, useApplyTheme, useTheme } from '@/hooks';
import { themeForQuestion } from '@/themes';
import { useClient, useProfile } from '@/store';
import { audioManager } from '@/services';
import { computeAwards, computeTeamStandings } from '@/utils';
import type { TeamStanding } from '@/utils';
import { SPACING } from '@/themes';

export function PlayRoomScreen() {
  useKeepAwake();
  const router = useRouter();
  const state = useClient();
  const {
    status,
    phase,
    players,
    playerId,
    question,
    kicked,
    sessionCode,
    leave,
  } = state;

  // Same rule as the host: the bed covers the wait, not the match.
  useAmbient(phase === 'lobby' || phase === 'finished');

  useApplyTheme(themeForQuestion(question).key);

  const me = players.find((p) => p.id === playerId);

  // Team mode used to vanish the moment the match started: the coloured dot
  // only ever showed in the lobby list. Carry it — and the live team total —
  // in the top bar, where the player already looks for their own score.
  const myTeam =
    me && me.team > 0
      ? computeTeamStandings(state.leaderboard).find((t) => t.id === me.team)
      : undefined;

  const goHome = useCallback(() => {
    leave();
    router.replace('/');
  }, [leave, router]);

  // Leaving mid-match forfeits the score, and the Android back button is easy
  // to hit by accident. In the lobby or once finished there is nothing to lose.
  const quit = useCallback(() => {
    if (phase === 'lobby' || phase === 'finished') return goHome();
    Alert.alert(
      'Quitter la partie ?',
      'La manche est en cours. Vous perdrez votre place et votre score.',
      [
        { text: 'Rester', style: 'cancel' },
        { text: 'Quitter', style: 'destructive', onPress: goHome },
      ],
      { cancelable: true },
    );
  }, [phase, goHome]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      quit();
      return true; // handled — never drop out of a running match silently
    });
    return () => sub.remove();
  }, [quit]);

  if (kicked) {
    return (
      <Screen>
        <View style={styles.center}>
          <CenterState icon="hand-left" title="Expulsé du salon" subtitle={kicked} />
          <Button label="Retour à l’accueil" icon="home" onPress={goHome} />
        </View>
      </Screen>
    );
  }

  if (status !== 'connected' && phase === 'lobby' && !sessionCode) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator size="large" />
          <Txt tone="muted">Connexion au salon…</Txt>
          <ConnectionPill status={status} />
          <Button label="Annuler" variant="ghost" onPress={goHome} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <View style={styles.identity}>
          {me ? <Avatar id={me.avatar} size={36} ring /> : null}
          <View>
            <View style={styles.identityMeta}>
              <Txt variant="caption" tone="muted">
                {sessionCode}
              </Txt>
              {myTeam ? <TeamTag team={myTeam} /> : null}
            </View>
            <View style={styles.identityMeta}>
              <ScoreCounter score={me?.score ?? 0} />
              <StreakBadge streak={me?.streak ?? 0} />
            </View>
            {me != null && state.config != null ? (
              <Hearts lives={me.lives} max={state.config.lives} size={18} />
            ) : null}
          </View>
        </View>
        <ConnectionPill status={status} />
      </View>

      <ReconnectNotice status={status} score={me?.score ?? 0} />

      {phase === 'lobby' ? (
        <LobbyView meSpectator={me?.isSpectator} />
      ) : phase === 'countdown' ? (
        <View style={styles.center}>
          {state.vs ? (
            <VsOverlay left={state.vs[0]} right={state.vs[1]} />
          ) : (
            <Txt variant="subtitle" tone="muted">
              Préparez-vous…
            </Txt>
          )}
        </View>
      ) : phase === 'question' || phase === 'reveal' ? (
        <QuestionFlow />
      ) : phase === 'scoreboard' ? (
        <ScoreboardView onQuit={quit} />
      ) : phase === 'gage' ? (
        <GageView />
      ) : phase === 'finished' ? (
        <FinishedView onQuit={quit} />
      ) : null}

      {phase === 'countdown' && state.countdown ? (
        <CountdownOverlay startsAt={state.countdown.startsAt} seconds={state.countdown.seconds} />
      ) : null}

      <ReactionsOverlay reactions={state.reactions} />
    </Screen>
  );
}

function LobbyView({ meSpectator }: { meSpectator?: boolean }) {
  const { players, playerId, chat, config, sendChat, setReady } = useClient();
  const me = players.find((p) => p.id === playerId);
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Card glow style={{ alignItems: 'center', gap: SPACING.sm }}>
        <Ionicons name="hourglass" size={36} color="#7C5CFF" />
        <Txt variant="subtitle">En attente du lancement</Txt>
        <Txt variant="caption" tone="muted" center>
          {meSpectator
            ? 'Vous observez cette partie en spectateur.'
            : 'L’hôte (MC) démarrera bientôt la partie.'}
        </Txt>
        {config ? <MatchSummary config={config} /> : null}
        <ReadyCount players={players} />
      </Card>

      {!meSpectator ? (
        <Button
          label={me?.isReady ? 'Prêt ✓' : 'Je suis prêt'}
          icon="checkmark-circle"
          variant={me?.isReady ? 'success' : 'primary'}
          full
          onPress={() => setReady(!me?.isReady)}
        />
      ) : null}

      <Txt variant="subtitle">Joueurs ({players.length})</Txt>
      <PlayerList players={players} currentPlayerId={playerId} />

      <Card style={{ gap: SPACING.sm }}>
        <Txt variant="label" tone="muted">
          CHAT
        </Txt>
        <ChatPanel messages={chat} onSend={sendChat} meId={playerId} />
      </Card>

    </ScrollView>
  );
}

function QuestionFlow() {
  const {
    question,
    questionIndex,
    questionTotal,
    durationMs,
    reveal,
    myAnswerIndex,
    answered,
    answer,
    remainingMs,
    playerId,
    players,
    suddenDeath,
    suddenDeathIds,
    answeredCount,
    answerableCount,
    powerupsUsed,
    fiftyKeep,
    doubleActive,
    usePowerup,
    sendReaction,
  } = useClient();
  const me = players.find((p) => p.id === playerId);

  if (!question) return null;

  const isReveal = !!reveal && reveal.questionId === question.id;
  const myResult = reveal?.results.find((r) => r.playerId === playerId);
  const spectator = me?.isSpectator;
  const hidden = (i: number) =>
    !isReveal && fiftyKeep != null && !fiftyKeep.includes(i);

  const optionState = (i: number): OptionState => {
    if (isReveal) {
      if (i === reveal.correctIndex) return 'correct';
      if (i === myAnswerIndex) return 'wrong';
      return 'dimmed';
    }
    if (hidden(i)) return 'dimmed';
    if (i === myAnswerIndex) return 'selected';
    return 'idle';
  };

  // At reveal, who picked what is already in `results` — no extra round trip.
  const answeredResults = isReveal ? reveal.results.filter((r) => r.optionIndex !== null) : [];
  const share = (i: number) =>
    isReveal
      ? {
          count: answeredResults.filter((r) => r.optionIndex === i).length,
          total: answeredResults.length,
        }
      : undefined;

  const duelNames = suddenDeathIds
    .map((id) => players.find((p) => p.id === id)?.name)
    .filter((n): n is string => !!n);

  const body = (
    <>
      {suddenDeath ? <SuddenDeathBanner names={duelNames} /> : null}
      {!isReveal ? (
        <>
          <TimerBar remaining={remainingMs} totalMs={durationMs} />
          <AnswerProgress answered={answeredCount} answerable={answerableCount} />
        </>
      ) : null}

      <QuestionView
        question={question}
        index={questionIndex}
        compact={!isReveal}
      />

      <View style={isReveal ? styles.options : styles.optionsFill}>
        {question.options.map((opt, i) => (
          <AnswerOption
            key={i}
            index={i}
            text={opt}
            state={optionState(i)}
            disabled={answered || isReveal || spectator || hidden(i)}
            fill={!isReveal}
            share={share(i)}
            onPress={() => answer(i)}
          />
        ))}
      </View>

      {isReveal ? <ResultCard result={myResult} explanation={reveal?.explanation} /> : null}

      <View style={styles.footer}>
        <StatusStrip
          spectator={!!spectator}
          doubleActive={doubleActive && !isReveal}
          answered={answered && !isReveal}
        />
        {!spectator && !suddenDeath ? (
          <PowerupBar used={powerupsUsed} disabled={answered || isReveal} onUse={usePowerup} />
        ) : null}
        {!spectator ? <ReactionBar onReact={sendReaction} /> : null}
      </View>
    </>
  );

  // While the clock runs the screen does not scroll: reaching option D by
  // scrolling costs speed bonus, so everything has to fit. At reveal nothing
  // is timed any more and the explanation may take the room it needs.
  return isReveal ? (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {body}
    </ScrollView>
  ) : (
    <View style={styles.fixed}>{body}</View>
  );
}

/**
 * One-line replacement for the status card and the "×2 armed" line, which
 * together used to cost about 70 points of height during a question.
 */
function StatusStrip({
  spectator,
  doubleActive,
  answered,
}: {
  spectator: boolean;
  doubleActive: boolean;
  answered: boolean;
}) {
  const parts: string[] = [];
  if (spectator) parts.push('Mode spectateur — vous ne pouvez pas répondre');
  if (doubleActive) parts.push('×2 activé');
  if (answered && !spectator) parts.push('✓ Réponse envoyée, en attente des autres');
  if (parts.length === 0) return null;

  return (
    <Txt
      variant="caption"
      tone={answered ? 'success' : doubleActive ? 'accent' : 'muted'}
      center
      numberOfLines={2}
    >
      {parts.join(' · ')}
    </Txt>
  );
}

function ResultCard({ result, explanation }: { result?: AnswerResult; explanation?: string }) {
  const theme = useTheme();
  const { leaderboard, playerId } = useClient();
  const correct = !!result?.correct;

  // The scoring rules are worth 50 % speed bonus and up to 125 streak points.
  // Nobody played around them because nobody could see them.
  const parts: string[] = [];
  if (correct && result) {
    if (result.base) parts.push(`${result.base} base`);
    if (result.speedBonus) parts.push(`+${result.speedBonus} vitesse`);
    if (result.streakBonus) parts.push(`+${result.streakBonus} série`);
    if (result.doubled) parts.push('×2 joker');
  }

  const myRank = leaderboard.findIndex((e) => e.playerId === playerId) + 1;

  return (
    <Card glow alt style={{ gap: SPACING.sm }}>
      <View style={styles.resultHead}>
        <Ionicons
          name={correct ? 'happy' : 'sad'}
          size={26}
          color={correct ? theme.colors.success : theme.colors.danger}
        />
        <Txt variant="subtitle" tone={correct ? 'success' : 'danger'}>
          {correct ? `Correct ! +${result?.awarded ?? 0}` : 'Raté…'}
        </Txt>
      </View>
      {parts.length > 0 ? (
        <Txt variant="caption" tone="muted">
          {parts.join(' · ')}
        </Txt>
      ) : null}
      {myRank > 0 ? (
        <Txt variant="caption" tone="primary">
          {myRank}
          {myRank === 1 ? 'er' : 'e'} sur {leaderboard.length}
        </Txt>
      ) : null}
      {/* Held back a beat: the answer lands first, the explanation follows. */}
      {explanation ? (
        <MotiView {...fadeInUp} transition={{ ...fadeInUp.transition, delay: 650 }}>
          <Txt variant="body" tone="muted">
            {explanation}
          </Txt>
        </MotiView>
      ) : null}
    </Card>
  );
}

function ScoreboardView({ onQuit }: { onQuit: () => void }) {
  const { leaderboard, playerId } = useClient();
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Txt variant="title" center>
        Classement
      </Txt>
      <Leaderboard entries={leaderboard} currentPlayerId={playerId} />
      <Txt variant="caption" tone="muted" center>
        Manche suivante imminente…
      </Txt>
      <Button label="Quitter la partie" icon="home" variant="ghost" full onPress={onQuit} />
    </ScrollView>
  );
}

function GageView() {
  const { gage, players, playerId } = useClient();
  if (!gage) return null;
  const targetName = players.find((p) => p.id === gage.targetPlayerId)?.name ?? 'Joueur';
  const isMe = gage.targetPlayerId === playerId;
  return (
    <View style={styles.center}>
      <GageBanner text={gage.text} targetName={isMe ? 'À TOI !' : targetName} />
      {isMe ? (
        <Txt tone="accent" center style={{ marginTop: SPACING.lg }}>
          C’est ton gage — fais le show ! 🎤
        </Txt>
      ) : null}
    </View>
  );
}

function FinishedView({ onQuit }: { onQuit: () => void }) {
  const { leaderboard, playerId, mvpPlayerId, config, questionIndex, players, setReady } =
    useClient();
  const recordGame = useProfile((s) => s.recordGame);
  const recorded = useRef(false);

  const me = leaderboard.find((e) => e.playerId === playerId);
  const mePlayer = players.find((p) => p.id === playerId);
  const mvp = leaderboard.find((e) => e.playerId === mvpPlayerId);
  // Total questions actually played = last index + 1.
  const totalPlayed = questionIndex + 1;
  // Memoised so the record-once effect below does not see a new array every
  // render — it is guarded by a ref, but the dependency churn is noise.
  const awards = useMemo(
    () => (me ? computeAwards(me, totalPlayed) : []),
    [me, totalPlayed],
  );
  const teamStandings = config?.teamMode ? computeTeamStandings(leaderboard) : [];

  useEffect(() => {
    if (recorded.current || !me || !config) return;
    recorded.current = true;
    const isNewRecord = recordGame(
      {
        category: config.category,
        difficulty: config.difficulty,
        rank: me.rank,
        players: leaderboard.length,
        score: me.score,
        won: me.rank === 1,
      },
      me.correct,
      totalPlayed,
      me.bestStreak,
      awards,
    );
    if (isNewRecord) void audioManager.play('dattebayo');
  }, [me, config, leaderboard.length, totalPlayed, recordGame, awards]);

  return (
    <View style={{ flex: 1 }}>
      {me?.rank === 1 ? <Confetti /> : null}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card glow style={{ alignItems: 'center', gap: SPACING.sm }}>
          <Txt style={{ fontSize: 44 }}>{me?.rank === 1 ? '👑' : '🎉'}</Txt>
          <Txt variant="title">{me?.rank === 1 ? 'Victoire !' : 'Partie terminée'}</Txt>
          {me ? (
            <Txt variant="subtitle" tone="primary">
              {me.rank}{me.rank === 1 ? 'er' : 'e'} place · {me.score} pts
            </Txt>
          ) : null}
          {mvp ? (
            <Txt variant="caption" tone="muted">
              MVP : {mvp.name}
            </Txt>
          ) : null}
        </Card>

        <AwardsRow awards={awards} />

        {teamStandings.length > 0 ? (
          <>
            <Txt variant="subtitle">Classement par équipe</Txt>
            <TeamStandings standings={teamStandings} />
          </>
        ) : null}

        <Leaderboard entries={leaderboard} currentPlayerId={playerId} detailed />

        {/* The end screen used to be a dead end: "waiting for the host", and no
            way to weigh in. The MC now sees the count and knows when to relaunch. */}
        {!mePlayer?.isSpectator ? (
          <>
            <Button
              label={mePlayer?.isReady ? 'Prêt à rejouer ✓' : 'Prêt à rejouer'}
              icon="refresh"
              variant={mePlayer?.isReady ? 'success' : 'primary'}
              full
              onPress={() => setReady(!mePlayer?.isReady)}
            />
            <ReadyCount players={players} label="prêts à rejouer" />
          </>
        ) : (
          <Txt variant="caption" tone="muted" center>
            En attente de l’hôte pour rejouer…
          </Txt>
        )}
        <Button label="Quitter la partie" icon="home" variant="secondary" full onPress={onQuit} />
      </ScrollView>
    </View>
  );
}

function TeamTag({ team }: { team: TeamStanding }) {
  return (
    <View style={styles.teamTag}>
      <View style={[styles.teamDot, { backgroundColor: team.color }]} />
      <Txt variant="caption" style={{ color: team.color }}>
        {team.name} · {team.score} pts
      </Txt>
    </View>
  );
}

function CenterState({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <Ionicons name={icon} size={56} color={theme.colors.danger} />
      <Txt variant="title">{title}</Txt>
      {subtitle ? (
        <Txt tone="muted" center>
          {subtitle}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  identity: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  identityMeta: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  teamTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  teamDot: { width: 8, height: 8, borderRadius: 4 },
  content: { paddingBottom: SPACING.xxl, gap: SPACING.md },
  fixed: { flex: 1, gap: SPACING.md, paddingBottom: SPACING.md },
  options: { gap: SPACING.sm },
  optionsFill: { flex: 1, gap: SPACING.sm },
  footer: { gap: SPACING.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  resultHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
});
