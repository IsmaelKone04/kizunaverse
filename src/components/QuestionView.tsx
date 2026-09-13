import { MotiView } from 'moti';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fadeInUp } from '@/animations';
import { audioManager } from '@/services';
import type { SoundKey } from '@/assets/sounds';
import { CATEGORY_LABELS, DIFFICULTY_CONFIG, DIFFICULTY_LABELS } from '@/types';
import type { PublicQuestion } from '@/types';
import { SPACING } from '@/themes';
import { Card } from './Card';
import { Txt } from './Txt';

interface QuestionViewProps {
  question: PublicQuestion;
  index: number;
  /** Omitted in endless solo, where there is no last question to count towards. */
  total?: number;
  /**
   * Fit a fixed layout: tighter spacing, a prompt sized to its own length and
   * clamped in height, and a card that gives way rather than pushing the
   * answers off-screen.
   */
  compact?: boolean;
  /** MC screen turned landscape for a TV: read from across the room. */
  large?: boolean;
}

/** A long prompt gets a smaller type size so its block stays about as tall. */
function promptSize(prompt: string, large?: boolean): number {
  const base = prompt.length > 110 ? 18 : prompt.length > 70 ? 20 : 24;
  return large ? Math.round(base * 1.3) : base;
}

function playClip(key: string): void {
  void audioManager.play(key as SoundKey);
}

export function QuestionView({ question, index, total, compact, large }: QuestionViewProps) {
  // Auto-play the blind-test clip once when this question comes on screen.
  useEffect(() => {
    if (question.audio) playClip(question.audio);
  }, [question.id, question.audio]);

  return (
    <MotiView {...fadeInUp} style={compact ? styles.shrink : undefined}>
      <Card glow style={compact ? styles.cardCompact : styles.card}>
        {/* Three chips of identical weight, when only one of them — where we
            are in the match — is actually consulted mid-round. */}
        <View style={styles.meta}>
          <Txt variant="label" tone="primary">
            Q{index + 1}
            {total != null ? `/${total}` : ''}
          </Txt>
          <View
            style={[
              styles.difficultyDot,
              { backgroundColor: DIFFICULTY_CONFIG[question.difficulty].color },
            ]}
          />
          <Txt
            variant="caption"
            tone="muted"
            numberOfLines={1}
            style={[styles.metaText, large ? { fontSize: 16 } : null]}
          >
            {DIFFICULTY_LABELS[question.difficulty]} · {CATEGORY_LABELS[question.category]}
          </Txt>
        </View>
        {question.audio ? (
          <Pressable
            onPress={() => playClip(question.audio!)}
            accessibilityRole="button"
            accessibilityLabel="Réécouter l'extrait audio"
            hitSlop={SPACING.sm}
          >
            <Txt variant="caption" tone="accent" style={large ? { fontSize: 16 } : null}>
              ♪ Blind test — appuyez pour réécouter l’extrait
            </Txt>
          </Pressable>
        ) : null}
        <Txt
          variant="title"
          numberOfLines={compact ? 4 : undefined}
          style={{ fontSize: compact ? promptSize(question.prompt, large) : large ? 32 : 24 }}
        >
          {question.prompt}
        </Txt>
      </Card>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  card: { gap: SPACING.md },
  cardCompact: { gap: SPACING.sm, padding: SPACING.md },
  // React Native defaults flexShrink to 0, so the card has to be told it may
  // give way when the screen is short.
  shrink: { flexShrink: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  metaText: { flex: 1 },
  difficultyDot: { width: 8, height: 8, borderRadius: 4 },
});
