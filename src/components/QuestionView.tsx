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
}

export function QuestionView({ question, index, total }: QuestionViewProps) {
  return (
    <MotiView {...fadeInUp}>
      <Card glow style={styles.card}>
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
        <Txt variant="title" style={{ fontSize: 24 }}>
          {question.prompt}
        </Txt>
      </Card>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  card: { gap: SPACING.md },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
});
