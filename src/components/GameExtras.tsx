import { MotiView } from 'moti';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNow, useReduceMotion, useTheme } from '@/hooks';
import { haptics } from '@/services';
import type { LiveReaction, PowerupUsage } from '@/store';
import type { Award, TeamStanding } from '@/utils';
import type { PowerupKind } from '@/types';
import { RADIUS, SPACING } from '@/themes';
import { Txt } from './Txt';

// ---------------------------------------------------------------------------
// Awards (badges) row
// ---------------------------------------------------------------------------

export function AwardsRow({ awards }: { awards: Award[] }) {
  const theme = useTheme();
  if (awards.length === 0) return null;
  return (
    <View style={styles.awards}>
      {awards.map((a, i) => (
        <MotiView
          key={a.id}
          from={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', delay: i * 120 }}
          style={[styles.badge, { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.primary }]}
        >
          <Text style={{ fontSize: 16 }}>{a.emoji}</Text>
          <Txt variant="caption" weight="700">
            {a.label}
          </Txt>
        </MotiView>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Emoji reaction bar + floating overlay (spec §16 — réactions live)
// ---------------------------------------------------------------------------

export const REACTION_EMOJIS = ['😂', '🔥', '👏', '😮', '😭', '💀', '🎉', '👑'];

export function ReactionBar({ onReact }: { onReact: (emoji: string) => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.reactionBar, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      {REACTION_EMOJIS.map((e) => (
        <Pressable key={e} onPress={() => onReact(e)} hitSlop={6}>
          <Text style={styles.reactionEmoji}>{e}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function hashX(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return 12 + (h % 76); // 12%..88% of width
}

/** Floating emoji reactions that rise and fade (last ~4s). */
export function ReactionsOverlay({ reactions }: { reactions: LiveReaction[] }) {
  // The clock ran for the whole match even with nothing on screen.
  const now = useNow(400, reactions.length > 0);
  const still = useReduceMotion();
  const recent = reactions.filter((r) => now - r.ts < 4000);
  return (
    <View pointerEvents="none" style={styles.reactionsOverlay}>
      {recent.map((r) => (
        <MotiView
          key={r.id}
          // Under "reduce motion" the emoji still appears and still fades —
          // it just does not fly across the screen.
          from={{ opacity: 0, translateY: 0, scale: still ? 1 : 0.6 }}
          animate={{ opacity: 0, translateY: still ? 0 : -160, scale: still ? 1 : 1.2 }}
          transition={{ type: 'timing', duration: 3500 }}
          style={[styles.floatEmoji, { left: `${hashX(r.id)}%` }]}
        >
          <Text style={{ fontSize: 34 }}>{r.emoji}</Text>
        </MotiView>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Power-up bar (spec §16 — jokers)
// ---------------------------------------------------------------------------

// `freeze` is a protocol value kept for compatibility; it does not freeze
// anything, it grants five extra seconds to everyone — hence the label.
const POWERUPS: { kind: PowerupKind; icon: string; label: string }[] = [
  { kind: 'fifty', icon: '½', label: '2 réponses' },
  { kind: 'double', icon: '×2', label: 'Points ×2' },
  { kind: 'freeze', icon: '⏱', label: '+5s à tous' },
];

interface PowerupBarProps {
  used: PowerupUsage;
  disabled: boolean;
  onUse: (kind: PowerupKind) => void;
}

export function PowerupBar({ used, disabled, onUse }: PowerupBarProps) {
  const theme = useTheme();
  return (
    <View style={styles.powerRow}>
      {POWERUPS.map((p) => {
        const spent = used[p.kind];
        const off = spent || disabled;
        return (
          <Pressable
            key={p.kind}
            disabled={off}
            onPress={() => {
              haptics.medium();
              onUse(p.kind);
            }}
            style={[
              styles.power,
              {
                backgroundColor: spent ? theme.colors.surface : theme.colors.surfaceAlt,
                borderColor: spent ? theme.colors.border : theme.colors.secondary,
                opacity: off ? 0.4 : 1,
              },
            ]}
          >
            <Txt variant="subtitle" style={{ color: theme.colors.secondary }}>
              {p.icon}
            </Txt>
            <Txt variant="caption" tone="muted">
              {p.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Team standings (spec §16 — mode équipes)
// ---------------------------------------------------------------------------

export function TeamStandings({ standings }: { standings: TeamStanding[] }) {
  const theme = useTheme();
  if (standings.length === 0) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      {standings.map((t, i) => (
        <MotiView
          key={t.id}
          from={{ opacity: 0, translateX: -20 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={{ delay: i * 100 }}
          style={[styles.teamRow, { borderColor: t.color, backgroundColor: theme.colors.surface }]}
        >
          <Text style={{ fontSize: 20 }}>{i === 0 ? '🏆' : t.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Txt variant="subtitle" style={{ color: t.color }}>
              Équipe {t.name}
            </Txt>
            <Txt variant="caption" tone="muted">
              {t.members} joueur(s)
            </Txt>
          </View>
          <Txt variant="title" style={{ fontSize: 24 }}>
            {t.score}
          </Txt>
        </MotiView>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Sudden-death banner (spec §16 — mort subite)
// ---------------------------------------------------------------------------

export function SuddenDeathBanner({ names }: { names?: string[] }) {
  const theme = useTheme();
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      style={[styles.sudden, { backgroundColor: theme.colors.danger }]}
    >
      <Txt variant="label" style={{ color: '#FFFFFF' }}>
        ⚔️ MORT SUBITE — le premier qui trouve gagne !
      </Txt>
      {names && names.length > 0 ? (
        <Txt variant="caption" center style={{ color: '#FFFFFF' }}>
          {names.join('  vs  ')}
        </Txt>
      ) : null}
    </MotiView>
  );
}

// ---------------------------------------------------------------------------
// Live answer progress
// ---------------------------------------------------------------------------

/**
 * "3/5 ont répondu". Without it each player faces the question alone; this is
 * where the collective tension of a party quiz comes from.
 */
export function AnswerProgress({
  answered,
  answerable,
}: {
  answered: number;
  answerable: number;
}) {
  const theme = useTheme();
  if (answerable <= 0) return null;
  const missing = answerable - answered;
  const label =
    missing <= 0
      ? 'Tout le monde a répondu'
      : missing === 1
        ? 'Plus qu’un joueur…'
        : `${answered}/${answerable} ont répondu`;

  return (
    <View style={styles.progressRow}>
      {Array.from({ length: Math.min(answerable, 12) }, (_, i) => (
        <View
          key={i}
          style={[
            styles.progressDot,
            { backgroundColor: i < answered ? theme.colors.success : theme.colors.border },
          ]}
        />
      ))}
      <Txt variant="caption" tone={missing <= 0 ? 'success' : 'muted'}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  awards: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, justifyContent: 'center' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  reactionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  reactionEmoji: { fontSize: 24 },
  reactionsOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', zIndex: 20 },
  floatEmoji: { position: 'absolute', bottom: 120 },
  powerRow: { flexDirection: 'row', gap: SPACING.sm },
  power: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  sudden: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
  },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  progressDot: { width: 8, height: 8, borderRadius: 4 },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
});
