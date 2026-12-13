import { describe, expect, it } from 'vitest';
import { computeGoalProgress } from './progress';
import { bestStreak, currentStreak } from './streaks';
import { suggestNextAction, smallerVersion } from './suggestions';
import type { DailyReview, Goal, OneAction } from '../data/types';

const goal: Goal = { id: 'g1', title: 'Test', domain: 'sante', startDate: '2026-12-01', endDate: '2026-12-30', status: 'actif', version: 1, updatedAt: '2026-12-01T00:00:00Z' };
const action = (patch: Partial<OneAction>): OneAction => ({ id: 'a1', goalId: 'g1', title: 'Marcher', domain: 'sante', scheduledDate: '2026-12-09', durationMinutes: 30, effort: 'moyen', isPrimary: true, status: 'a_faire', version: 1, updatedAt: '2026-12-09T00:00:00Z', ...patch });
const review = (patch: Partial<DailyReview>): DailyReview => ({ id: 'r1', reviewDate: '2026-12-09', actionDone: true, energyScore: 4, moodScore: 4, version: 1, updatedAt: '2026-12-09T00:00:00Z', ...patch });

describe('progression et séries', () => {
  it('calcule la progression sur 30 jours', () => {
    const progress = computeGoalProgress(goal, [action({ status: 'faite' })], [review({})], new Date('2026-12-09T12:00:00'));
    expect(progress.dayNumber).toBe(9);
    expect(progress.successfulDays).toBe(1);
    expect(progress.percent).toBe(3);
  });

  it('calcule les séries', () => {
    const actions = [action({ id: 'a1', scheduledDate: '2026-12-08', status: 'faite' }), action({ id: 'a2', scheduledDate: '2026-12-09', status: 'faite' })];
    expect(currentStreak(actions, [], new Date('2026-12-09T12:00:00'))).toBe(2);
    expect(bestStreak(actions, [])).toBe(2);
  });

  it('propose une action simple et une version plus petite', () => {
    const suggestion = suggestNextAction([action({ id: 'hard', effort: 'important', durationMinutes: 60 }), action({ id: 'easy', effort: 'facile', durationMinutes: 5 })], new Date('2026-12-09T12:00:00'));
    expect(suggestion?.id).toBe('easy');
    expect(smallerVersion(action({ durationMinutes: 60 })).durationMinutes).toBe(15);
  });
});
