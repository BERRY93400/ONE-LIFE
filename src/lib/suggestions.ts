import type { OneAction } from '../data/types';
import { todayKey } from './dates';

const effortScore = { facile: 0, moyen: 1, important: 2 } as const;

export function suggestNextAction(actions: OneAction[], now = new Date()): OneAction | undefined {
  const today = todayKey(now);
  return actions
    .filter((action) => action.status === 'a_faire' && !action.archivedAt)
    .sort((a, b) => {
      const dateDelta = a.scheduledDate.localeCompare(b.scheduledDate);
      if (dateDelta !== 0) return dateDelta;
      const overdueA = a.scheduledDate <= today ? 0 : 1;
      const overdueB = b.scheduledDate <= today ? 0 : 1;
      if (overdueA !== overdueB) return overdueA - overdueB;
      const effortDelta = effortScore[a.effort] - effortScore[b.effort];
      if (effortDelta !== 0) return effortDelta;
      return a.durationMinutes - b.durationMinutes;
    })[0];
}

export function smallerVersion(action: OneAction): { title: string; durationMinutes: 5 | 15 } {
  return {
    title: `Version douce : ${action.title}`,
    durationMinutes: action.durationMinutes > 15 ? 15 : 5
  };
}
