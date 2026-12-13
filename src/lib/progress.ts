import type { DailyReview, Goal, OneAction } from '../data/types';
import { daysBetween, todayKey } from './dates';

export interface GoalProgress {
  dayNumber: number;
  totalDays: 30;
  percent: number;
  successfulDays: number;
  postponedDays: number;
  remainingDays: number;
}

export function computeGoalProgress(goal: Goal, actions: OneAction[], reviews: DailyReview[], now = new Date()): GoalProgress {
  const today = todayKey(now);
  const elapsed = Math.min(30, Math.max(1, daysBetween(goal.startDate, today) + 1));
  const successful = new Set<string>();
  const postponed = new Set<string>();

  for (const action of actions) {
    if (action.goalId !== goal.id || action.archivedAt) continue;
    if (action.status === 'faite') successful.add(action.scheduledDate);
    if (action.status === 'reportee') postponed.add(action.scheduledDate);
  }
  for (const review of reviews) {
    if (review.actionDone) successful.add(review.reviewDate);
  }

  const successfulDays = Math.min(30, successful.size);
  return {
    dayNumber: elapsed,
    totalDays: 30,
    percent: Math.round((successfulDays / 30) * 100),
    successfulDays,
    postponedDays: postponed.size,
    remainingDays: Math.max(0, 30 - elapsed)
  };
}
