import type { DailyReview, OneAction } from '../data/types';
import { addDays, todayKey } from './dates';

export function successfulDates(actions: OneAction[], reviews: DailyReview[]): Set<string> {
  const dates = new Set<string>();
  for (const action of actions) {
    if (action.status === 'faite' && !action.archivedAt) dates.add(action.scheduledDate);
  }
  for (const review of reviews) {
    if (review.actionDone) dates.add(review.reviewDate);
  }
  return dates;
}

export function currentStreak(actions: OneAction[], reviews: DailyReview[], now = new Date()): number {
  const dates = successfulDates(actions, reviews);
  let cursor = todayKey(now);
  if (!dates.has(cursor)) cursor = addDays(cursor, -1);
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function bestStreak(actions: OneAction[], reviews: DailyReview[]): number {
  const dates = [...successfulDates(actions, reviews)].sort();
  let best = 0;
  let current = 0;
  let previous: string | undefined;
  for (const date of dates) {
    current = previous && addDays(previous, 1) === date ? current + 1 : 1;
    best = Math.max(best, current);
    previous = date;
  }
  return best;
}
