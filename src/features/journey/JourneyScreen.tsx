import type { OneLifeState } from '../../data/types';
import { addDays } from '../../lib/dates';
import { computeGoalProgress } from '../../lib/progress';
import { bestStreak, currentStreak, successfulDates } from '../../lib/streaks';
import { EmptyState } from '../../components/EmptyState';
import { ProgressRing } from '../../components/ProgressRing';

export function JourneyScreen({ state, onRestart }: { state: OneLifeState; onRestart: () => Promise<void> }) {
  const goal = state.goal;
  if (!goal) return <main className="screen"><EmptyState title="Aucun objectif actif"><p>Commencez par le démarrage guidé.</p></EmptyState></main>;
  const progress = computeGoalProgress(goal, state.actions, state.reviews);
  const successes = successfulDates(state.actions, state.reviews);
  const days = Array.from({ length: 30 }, (_, index) => addDays(goal.startDate, index));
  return (
    <main className="screen">
      <p className="eyebrow">Parcours</p>
      <h1>{goal.title}</h1>
      <section className="card hero">
        <div>
          <p>Jour {progress.dayNumber}/30</p>
          <p>{progress.successfulDays} jour(s) réussi(s) · {progress.postponedDays} report(s)</p>
          <p>Série actuelle : {currentStreak(state.actions, state.reviews)} · Meilleure série : {bestStreak(state.actions, state.reviews)}</p>
        </div>
        <ProgressRing percent={progress.percent} label="Objectif" />
      </section>
      <section className="card">
        <h2>Les 30 jours</h2>
        <div className="days-grid">
          {days.map((day, index) => (
            <span key={day} className={successes.has(day) ? 'day done' : 'day'} title={day}>{index + 1}</span>
          ))}
        </div>
      </section>
      <button className="secondary" onClick={onRestart}>Recommencer les 30 jours aujourd’hui</button>
    </main>
  );
}
