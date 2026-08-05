import { DIFFICULTY_CONFIG } from '@/types';
import { MAX_LIVES, useSolo } from '../soloStore';

/** Answer the current question wrongly, whatever its correct index is. */
function answerWrong() {
  const { questions, index, answer } = useSolo.getState();
  const correct = questions[index]!.correctIndex;
  answer(correct === 0 ? 1 : 0);
}

function answerRight() {
  const { questions, index, answer } = useSolo.getState();
  answer(questions[index]!.correctIndex);
}

describe('soloStore — endless mode with lives', () => {
  beforeEach(() => {
    useSolo.getState().restart();
    useSolo.getState().setConfig({ category: 'mix', difficulty: 'medium' });
  });

  it('starts with a full queue and full lives', () => {
    useSolo.getState().start();
    const s = useSolo.getState();
    expect(s.phase).toBe('question');
    expect(s.lives).toBe(MAX_LIVES);
    expect(s.questions.length).toBeGreaterThan(20);
  });

  it('keeps every life on a correct answer and scores it', () => {
    useSolo.getState().start();
    answerRight();
    const s = useSolo.getState();
    expect(s.phase).toBe('reveal');
    expect(s.lives).toBe(MAX_LIVES);
    expect(s.correct).toBe(1);
    expect(s.score).toBeGreaterThan(0);
  });

  it('costs one life per wrong answer and ends the run at zero', () => {
    useSolo.getState().start();
    for (let i = 1; i <= MAX_LIVES; i++) {
      answerWrong();
      expect(useSolo.getState().lives).toBe(MAX_LIVES - i);
      useSolo.getState().next();
    }
    expect(useSolo.getState().phase).toBe('finished');
    expect(useSolo.getState().results).toHaveLength(MAX_LIVES);
  });

  it('costs a life on timeout too', () => {
    useSolo.getState().start();
    useSolo.getState().timeout();
    expect(useSolo.getState().lives).toBe(MAX_LIVES - 1);
    expect(useSolo.getState().chosen).toBe(-1);
  });

  it('never runs out of questions: the queue refills past its initial length', () => {
    useSolo.getState().start();
    const initial = useSolo.getState().questions.length;
    for (let i = 0; i < initial + 5; i++) useSolo.getState().next();
    const s = useSolo.getState();
    expect(s.phase).toBe('question');
    expect(s.index).toBeGreaterThan(initial);
    expect(s.questions.length).toBeGreaterThan(initial);
    expect(s.questions[s.index]).toBeDefined();
  });

  // Mix draws across every difficulty and an endless run drifts out of the one
  // that was picked, so a clock tied to the setting would disagree with the
  // speed bonus, which is billed against the question's own duration.
  it('sets the clock from the question, not from the run setting', () => {
    useSolo.getState().setConfig({ category: 'mix', difficulty: 'easy' });
    useSolo.getState().start();
    for (let i = 0; i < 15; i++) {
      const s = useSolo.getState();
      const q = s.questions[s.index]!;
      expect(s.deadline - s.questionStartedAt).toBe(
        DIFFICULTY_CONFIG[q.difficulty].durationSec * 1000,
      );
      useSolo.getState().next();
    }
  });

  it('restart clears the run and returns to setup', () => {
    useSolo.getState().start();
    answerWrong();
    useSolo.getState().restart();
    const s = useSolo.getState();
    expect(s.phase).toBe('setup');
    expect(s.lives).toBe(MAX_LIVES);
    expect(s.score).toBe(0);
    expect(s.results).toHaveLength(0);
  });
});
