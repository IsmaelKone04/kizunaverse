import { MotiView } from 'moti';
import { StyleSheet, View } from 'react-native';
import { fadeInUp } from '@/animations';
import { CATEGORY_LABELS, DIFFICULTY_CONFIG, DIFFICULTY_LABELS } from '@/types';
import type { PublicQuestion } from '@/types';
import { SPACING } from '@/themes';
import { Card } from './Card';
import { Chip } from './Badges';
import { Txt } from './Txt';

interface QuestionViewProps {
  question: PublicQuestion;
  index: number;
  total: number;
  /**
   * Fit a fixed layout: tighter spacing, a prompt sized to its own length and
   * clamped in height, and a card that gives way rather than pushing the
   * answers off-screen.
   */
  compact?: boolean;
}

/** A long prompt gets a smaller type size so its block stays about as tall. */
function promptSize(prompt: string): number {
  if (prompt.length > 110) return 18;
  if (prompt.length > 70) return 20;
  return 24;
}

export function QuestionView({ question, index, total, compact }: QuestionViewProps) {
  return (
    <MotiView {...fadeInUp} style={compact ? styles.shrink : undefined}>
      <Card glow style={compact ? styles.cardCompact : styles.card}>
        <View style={styles.meta}>
          <Chip label={CATEGORY_LABELS[question.category]} />
          <Chip
            label={DIFFICULTY_LABELS[question.difficulty]}
            active
            color={DIFFICULTY_CONFIG[question.difficulty].color}
          />
          <Chip label={`Q${index + 1}/${total}`} />
        </View>
        {question.audio ? (
          <Txt variant="caption" tone="accent">
            ♪ Blind test — écoutez l’extrait
          </Txt>
        ) : null}
        <Txt
          variant="title"
          numberOfLines={compact ? 4 : undefined}
          style={{ fontSize: compact ? promptSize(question.prompt) : 24 }}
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
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
});
