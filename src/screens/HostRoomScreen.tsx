import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import {
  AnswerOption,
  AnswerProgress,
  Button,
  Card,
  ChatPanel,
  Confetti,
  EmptyState,
  GageBanner,
  HostHealthPill,
  IconButton,
  Leaderboard,
  MatchSummary,
  PlayerList,
  QuestionView,
  ReactionsOverlay,
  ReadyCount,
  Screen,
  SessionShare,
  SuddenDeathBanner,
  TeamStandings,
  TimerBar,
  Txt,
  VsOverlay,
} from '@/components';
import { computeTeamStandings, shortName } from '@/utils';
import { useAmbient, useApplyTheme, useLandscapeMode, useTheme } from '@/hooks';
import { MIN_PLAYERS_TO_START } from '@/constants';
import { themeForQuestion } from '@/themes';
import { useHost, useReports } from '@/store';
import type { Question } from '@/types';
import { DIFFICULTY_CONFIG } from '@/types';
import { SPACING } from '@/themes';

export function HostRoomScreen() {
  const router = useRouter();
  const theme = useTheme();
  const {
    snapshot,
    fullQuestion,
    session,
    status,
    gage,
    autoMc,
    setAutoMc,
    startMatch,
    reveal,
    next,
    skip,
    kick,
    setLocked,
    launchGage,
    togglePause,
    sendChat,
    stopHosting,
  } = useHost();

  useApplyTheme(themeForQuestion(fullQuestion).key);
  // The only screen allowed to turn: propped up next to a TV, it should
  // follow the phone onto its side instead of staying pinned to portrait.
  const { isLandscape } = useLandscapeMode();

  const phase = snapshot?.phase ?? 'lobby';

  // Waiting for players is the one moment where silence is awkward; the rest
  // of the match has its own sounds.
  useAmbient(phase === 'lobby' || phase === 'finished');

  const quit = () => {
    stopHosting();
    router.replace('/');
  };

  if (!snapshot || !session) {
    return (
      <Screen>
        <Txt center style={{ marginTop: 80 }}>
          Démarrage du serveur…
        </Txt>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <View>
          <Txt variant="caption" tone="muted">
            SALON · MC
          </Txt>
          <Txt variant="subtitle">{session.code}</Txt>
        </View>
        {/* The MC ran their server blind: nothing said how many phones were
            still actually connected, nor when one had dropped. */}
        <HostHealthPill status={status} players={snapshot.players} />
        {/* Auto-MC stays one tap away at all times: the MC hands the round over
            when they want to play, and takes it back the moment they don't. */}
        <IconButton
          icon={autoMc ? 'flash' : 'flash-off'}
          label={autoMc ? 'Désactiver le mode auto-MC' : 'Activer le mode auto-MC'}
          color={autoMc ? theme.colors.secondary : undefined}
          onPress={() => setAutoMc(!autoMc)}
        />
        <IconButton icon="exit-outline" label="Quitter le salon" onPress={quit} />
      </View>

      {phase === 'lobby' ? (
        <LobbyView
          onStart={startMatch}
          onKick={kick}
          onLock={setLocked}
          onSend={sendChat}
        />
      ) : phase === 'countdown' ? (
        <HostCountdownView />
      ) : phase === 'scoreboard' ? (
        <HostScoreboardView onNext={next} onQuit={quit} />
      ) : phase === 'finished' ? (
        <FinishedView onReplay={startMatch} onQuit={quit} />
      ) : (
        <McGameView
          fullQuestion={fullQuestion}
          gage={gage}
          onReveal={reveal}
          onNext={next}
          onSkip={skip}
          onGage={() => launchGage()}
          onPause={togglePause}
          large={isLandscape}
        />
      )}
    </Screen>
  );
}

function LobbyView({
  onStart,
  onKick,
  onLock,
  onSend,
}: {
  onStart: () => void;
  onKick: (id: string) => void;
  onLock: (locked: boolean) => void;
  onSend: (text: string) => void;
}) {
  const { snapshot, session, chat } = useHost();
  if (!snapshot || !session) return null;
  const players = snapshot.players;
  const activeCount = players.filter((p) => !p.isSpectator && p.connected).length;
  const canStart = activeCount >= MIN_PLAYERS_TO_START;
  const locked = snapshot.config.locked;

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <SessionShare session={session} />

      <MatchSummary config={snapshot.config} />

      <AutoMcCard />

      <View style={styles.sectionHead}>
        <Txt variant="subtitle">Joueurs ({players.length})</Txt>
        <Button
          label={locked ? 'Verrouillé' : 'Ouvert'}
          icon={locked ? 'lock-closed' : 'lock-open'}
          variant="ghost"
          size="sm"
          onPress={() => onLock(!locked)}
        />
      </View>

      {players.length === 0 ? (
        <EmptyState
          icon="qr-code-outline"
          title="En attente de joueurs"
          hint="Les autres téléphones doivent d’abord rejoindre votre partage de connexion, puis scanner le QR code ci-dessus."
        />
      ) : (
        <>
          <PlayerList players={players} onKick={onKick} showScore={false} />
          <ReadyCount players={players} />
        </>
      )}

      <Button
        label={canStart ? 'Lancer la partie' : 'En attente d’un joueur…'}
        icon="play"
        size="lg"
        full
        disabled={!canStart}
        onPress={onStart}
      />

      <Card style={{ gap: SPACING.sm }}>
        <Txt variant="label" tone="muted">
          CHAT DU SALON
        </Txt>
        <ChatPanel messages={chat} onSend={onSend} meId="host" />
      </Card>
    </ScrollView>
  );
}

/**
 * Hosting used to cost a player: someone had to reveal, chain, remember the
 * gages and open the leaderboard. Auto-MC does all four on a timer.
 */
function AutoMcCard() {
  const theme = useTheme();
  const { autoMc, setAutoMc } = useHost();
  return (
    <Card alt style={styles.autoRow}>
      <Ionicons
        name={autoMc ? 'flash' : 'flash-off'}
        size={22}
        color={autoMc ? theme.colors.secondary : theme.colors.textMuted}
      />
      <View style={styles.flex}>
        <Txt variant="body" weight="700">
          Mode auto-MC
        </Txt>
        <Txt variant="caption" tone="muted">
          Révélation, enchaînement et classement toutes les 5 questions se font
          seuls — vous pouvez jouer. Reprenez la main quand vous voulez.
        </Txt>
      </View>
      <Switch
        value={autoMc}
        onValueChange={setAutoMc}
        trackColor={{ true: theme.colors.secondary }}
      />
    </Card>
  );
}

function McGameView({
  fullQuestion,
  gage,
  onReveal,
  onNext,
  onSkip,
  onGage,
  onPause,
  large,
}: {
  fullQuestion: Question | null;
  gage: { text: string; targetPlayerId: string } | null;
  onReveal: () => void;
  onNext: () => void;
  onSkip: () => void;
  onGage: () => void;
  onPause: () => void;
  /** Landscape MC screen: bigger type, answers laid out as a grid. */
  large?: boolean;
}) {
  const theme = useTheme();
  const { snapshot, reactions, lastReveal, autoMc } = useHost();
  const { reports, report } = useReports();
  if (!snapshot || !fullQuestion) return null;

  const reported = reports.some((r) => r.questionId === fullQuestion.id);

  const isReveal = snapshot.phase === 'reveal' || snapshot.phase === 'scoreboard';
  const isGage = snapshot.phase === 'gage';
  const sudden = snapshot.suddenDeath;
  const totalMs = DIFFICULTY_CONFIG[fullQuestion.difficulty].durationSec * 1000;
  const deadline = snapshot.deadline;
  const remaining = () => (deadline ? Math.max(0, deadline - Date.now()) : 0);
  const targetName =
    snapshot.players.find((p) => p.id === gage?.targetPlayerId)?.name ?? 'Joueur';

  // The MC used to run the round blind: no idea who had answered, nor what.
  const answeredResults =
    isReveal && lastReveal?.questionId === fullQuestion.id
      ? lastReveal.results.filter((r) => r.optionIndex !== null)
      : [];
  const share = (i: number) =>
    answeredResults.length > 0
      ? {
          count: answeredResults.filter((r) => r.optionIndex === i).length,
          total: answeredResults.length,
        }
      : undefined;
  const duelNames = (snapshot.suddenDeathIds ?? [])
    .map((id) => snapshot.players.find((p) => p.id === id)?.name)
    .filter((n): n is string => !!n);
  const lastPlace = snapshot.leaderboard[snapshot.leaderboard.length - 1];

  return (
    <View style={styles.gameWrap}>
      {sudden ? <SuddenDeathBanner names={duelNames} /> : null}
      {snapshot.phase === 'question' ? (
        <>
          <TimerBar remaining={remaining} totalMs={totalMs} />
          <AnswerProgress
            answered={snapshot.answeredCount ?? 0}
            answerable={snapshot.answerableCount ?? 0}
          />
        </>
      ) : null}

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.gameContent}
        showsVerticalScrollIndicator={false}
      >
        <QuestionView
          question={fullQuestion}
          index={snapshot.questionIndex}
          compact={!isReveal}
          large={large}
        />

        <View style={styles.answerHint}>
          <Ionicons name="eye" size={16} color={theme.colors.warning} />
          <Txt variant="caption" tone="warning" style={styles.flex}>
            Vue MC — la bonne réponse est mise en évidence
          </Txt>
          {/* A contested answer is inevitable in a party. One tap files it. */}
          <Button
            label={reported ? 'Signalée ✓' : 'Signaler'}
            icon="alert-circle-outline"
            variant="ghost"
            size="sm"
            disabled={reported}
            onPress={() => report(fullQuestion)}
          />
        </View>

        <View style={[styles.options, large && styles.optionsGrid]}>
          {fullQuestion.options.map((opt, i) => (
            <View key={i} style={large ? styles.optionCell : undefined}>
              <AnswerOption
                index={i}
                text={opt}
                state={i === fullQuestion.correctIndex ? 'correct' : 'idle'}
                share={share(i)}
                disabled
                large={large}
              />
            </View>
          ))}
        </View>

        {isReveal && fullQuestion.explanation ? (
          <Card alt>
            <Txt variant="label" tone="primary">
              EXPLICATION
            </Txt>
            <Txt variant="body">{fullQuestion.explanation}</Txt>
          </Card>
        ) : null}

        {isGage && gage ? <GageBanner text={gage.text} targetName={targetName} /> : null}

        <Card alt style={{ gap: SPACING.sm }}>
          <Txt variant="label" tone="muted">
            CLASSEMENT
          </Txt>
          <Leaderboard entries={snapshot.leaderboard} />
        </Card>
      </ScrollView>

      {/* Les commandes restent ancrées en bas : pendant une question, le MC
          doit pouvoir révéler sans faire défiler le classement. */}
      {sudden ? (
        <View style={[styles.controlBar, { borderTopColor: theme.colors.border }]}>
          <Txt variant="caption" tone="muted" center style={styles.flex}>
            Mort subite — manche automatique, le premier qui trouve gagne.
          </Txt>
        </View>
      ) : (
        <View style={[styles.controlBar, { borderTopColor: theme.colors.border }]}>
          {snapshot.phase === 'question' ? (
            <>
              <Button label="Pause" icon="pause" variant="secondary" onPress={onPause} />
              {/* A question that is wrong, or already came up, no longer traps
                  the MC into revealing it. */}
              <Button label="Passer" icon="play-skip-forward" variant="ghost" onPress={onSkip} />
              <Button label="Révéler" icon="eye" onPress={onReveal} style={styles.flex} />
            </>
          ) : (
            <>
              {/* The last-place player was already computed; the MC just had to
                  remember to look. Now the button says who. */}
              {snapshot.config.gagesEnabled && lastPlace ? (
                <Button
                  label={`Gage : ${shortName(lastPlace.name, 8)}`}
                  icon="flame"
                  variant="danger"
                  onPress={onGage}
                />
              ) : null}
              <Button
                label={autoMc ? 'Enchaîner maintenant' : 'Question suivante'}
                icon="arrow-forward"
                onPress={onNext}
                style={styles.flex}
              />
            </>
          )}
        </View>
      )}
      <ReactionsOverlay reactions={reactions} />
    </View>
  );
}

function HostScoreboardView({ onNext, onQuit }: { onNext: () => void; onQuit: () => void }) {
  const { snapshot } = useHost();
  if (!snapshot) return null;
  const teamStandings = snapshot.config.teamMode
    ? computeTeamStandings(snapshot.leaderboard)
    : [];
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Txt variant="title" center>
        Classement
      </Txt>
      {teamStandings.length > 0 ? (
        <>
          <Txt variant="subtitle">Classement par équipe</Txt>
          <TeamStandings standings={teamStandings} />
        </>
      ) : null}
      <Leaderboard entries={snapshot.leaderboard} />
      <View style={styles.controls}>
        <Button label="Quitter" icon="home" variant="ghost" onPress={onQuit} />
        <Button label="Manche suivante" icon="arrow-forward" onPress={onNext} style={styles.flex} />
      </View>
    </ScrollView>
  );
}

function HostCountdownView() {
  const { snapshot } = useHost();
  const top = snapshot?.leaderboard ?? [];
  if (top.length >= 2) {
    return (
      <View style={styles.center}>
        <VsOverlay left={top[0]!.name} right={top[1]!.name} />
      </View>
    );
  }
  return <CenterMessage icon="flash" title="Préparez-vous !" subtitle="La manche commence…" />;
}

function FinishedView({ onReplay, onQuit }: { onReplay: () => void; onQuit: () => void }) {
  const { snapshot } = useHost();
  if (!snapshot) return null;
  const mvp = snapshot.leaderboard.find((e) => e.playerId === snapshot.mvpPlayerId);
  const teamStandings = snapshot.config.teamMode
    ? computeTeamStandings(snapshot.leaderboard)
    : [];

  return (
    <View style={{ flex: 1 }}>
      <Confetti />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card glow style={{ alignItems: 'center', gap: SPACING.sm }}>
          <Txt variant="display" style={{ fontSize: 40 }}>
            🏆
          </Txt>
          <Txt variant="title">Partie terminée</Txt>
          {teamStandings.length > 0 ? (
            <Txt variant="subtitle" tone="primary">
              Équipe gagnante : {teamStandings[0]!.name}
            </Txt>
          ) : mvp ? (
            <Txt variant="subtitle" tone="primary">
              MVP : {mvp.name}
            </Txt>
          ) : null}
        </Card>

        {teamStandings.length > 0 ? (
          <>
            <Txt variant="subtitle">Classement par équipe</Txt>
            <TeamStandings standings={teamStandings} />
          </>
        ) : null}

        <Leaderboard entries={snapshot.leaderboard} detailed />

        {/* Players can now say they are in; the MC relaunches on a count
            instead of on a guess. */}
        <ReadyCount players={snapshot.players} label="prêts à rejouer" />

        <View style={styles.controls}>
          <Button label="Rejouer" icon="refresh" onPress={onReplay} style={styles.flex} />
          <Button label="Quitter" icon="home" variant="secondary" onPress={onQuit} />
        </View>
      </ScrollView>
    </View>
  );
}

function CenterMessage({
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
      <Ionicons name={icon} size={64} color={theme.colors.primary} />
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
  content: { paddingBottom: SPACING.xxl, gap: SPACING.md },
  gameWrap: { flex: 1, gap: SPACING.sm },
  gameContent: { paddingBottom: SPACING.md, gap: SPACING.md },
  controlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    borderTopWidth: 1,
  },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  autoRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  options: { gap: SPACING.sm },
  // Landscape/TV: four stacked rows waste the extra width. A 2x2 grid reads
  // better at arm's length from across a room.
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  optionCell: { width: '49%', marginBottom: SPACING.sm },
  answerHint: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  controls: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'center' },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
});
