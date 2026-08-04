import { DIFFICULTY_CONFIG } from '@/types';
import { SPEED_BONUS_RATIO, STREAK_CAP, STREAK_STEP, scoreAnswer } from '../scoring';

describe('scoreAnswer', () => {
  it('gives the full speed bonus for an instant answer', () => {
    const r = scoreAnswer({ difficulty: 'medium', elapsedMs: 0, streak: 0, doubled: false });
    const base = DIFFICULTY_CONFIG.medium.baseScore;
    expect(r.base).toBe(base);
    expect(r.speedBonus).toBe(Math.round(base * SPEED_BONUS_RATIO));
    expect(r.streakBonus).toBe(0);
    expect(r.awarded).toBe(base + r.speedBonus);
  });

  it('gives no speed bonus at the buzzer', () => {
    const durationMs = DIFFICULTY_CONFIG.medium.durationSec * 1000;
    const r = scoreAnswer({ difficulty: 'medium', elapsedMs: durationMs, streak: 0, doubled: false });
    expect(r.speedBonus).toBe(0);
    expect(r.awarded).toBe(DIFFICULTY_CONFIG.medium.baseScore);
  });

  it('halves the speed bonus at the halfway mark', () => {
    const base = DIFFICULTY_CONFIG.hard.baseScore;
    const durationMs = DIFFICULTY_CONFIG.hard.durationSec * 1000;
    const r = scoreAnswer({ difficulty: 'hard', elapsedMs: durationMs / 2, streak: 0, doubled: false });
    expect(r.speedBonus).toBe(Math.round(base * SPEED_BONUS_RATIO * 0.5));
  });

  // A late answer can arrive past the deadline (network delay, +5s power-up
  // expiring): the bonus must floor at zero, never go negative.
  it('never returns a negative speed bonus when the answer is late', () => {
    const durationMs = DIFFICULTY_CONFIG.easy.durationSec * 1000;
    const r = scoreAnswer({ difficulty: 'easy', elapsedMs: durationMs * 3, streak: 0, doubled: false });
    expect(r.speedBonus).toBe(0);
    expect(r.awarded).toBe(DIFFICULTY_CONFIG.easy.baseScore);
  });

  it('pays the streak bonus per step and caps it', () => {
    const at3 = scoreAnswer({ difficulty: 'easy', elapsedMs: 0, streak: 3, doubled: false });
    const atCap = scoreAnswer({ difficulty: 'easy', elapsedMs: 0, streak: STREAK_CAP, doubled: false });
    const beyond = scoreAnswer({ difficulty: 'easy', elapsedMs: 0, streak: 40, doubled: false });

    expect(at3.streakBonus).toBe(3 * STREAK_STEP);
    expect(atCap.streakBonus).toBe(STREAK_CAP * STREAK_STEP);
    expect(beyond.streakBonus).toBe(atCap.streakBonus);
  });

  it('doubles the whole total, bonuses included', () => {
    const plain = scoreAnswer({ difficulty: 'extreme', elapsedMs: 1000, streak: 2, doubled: false });
    const doubled = scoreAnswer({ difficulty: 'extreme', elapsedMs: 1000, streak: 2, doubled: true });
    expect(doubled.awarded).toBe(plain.awarded * 2);
    expect(doubled.doubled).toBe(true);
  });

  it('scales the base with difficulty', () => {
    const each = (['easy', 'medium', 'hard', 'extreme'] as const).map(
      (d) => scoreAnswer({ difficulty: d, elapsedMs: 0, streak: 0, doubled: false }).base,
    );
    expect(each).toEqual([...each].sort((a, b) => a - b));
    expect(new Set(each).size).toBe(each.length);
  });
});
