import type { OneLifeState } from '../../data/types';
import { addDays, formatDateFr, todayKey } from '../../lib/dates';
import { bestStreak, currentStreak, successfulDates } from '../../lib/streaks';
import { EmptyState } from '../../components/EmptyState';

export function HistoryScreen({ state }: { state: OneLifeState }) {
  const successes = successfulDates(state.actions, state.reviews);
  const last30 = Array.from({ length: 30 }, (_, index) => addDays(todayKey(), index - 29));
  const last7 = last30.slice(-7);
  const weekSuccess = last7.filter((day) => successes.has(day)).length;
  return (
    <main className="screen">
      <p className="eyebrow">Historique</p>
      <h1>Votre rythme</h1>
      <section className="card stats-grid">
        <div><strong>{currentStreak(state.actions, state.reviews)}</strong><span>Série actuelle</span></div>
        <div><strong>{bestStreak(state.actions, state.reviews)}</strong><span>Meilleure série</span></div>
        <div><strong>{weekSuccess}/7</strong><span>Cette semaine</span></div>
      </section>
      <section className="card">
        <h2>30 derniers jours</h2>
        <div className="days-grid">
          {last30.map((day) => <span key={day} className={successes.has(day) ? 'day done' : 'day'} title={formatDateFr(day)}>{day.slice(8)}</span>)}
        </div>
      </section>
      {state.reviews.length === 0 ? (
        <EmptyState title="Aucun bilan pour le moment"><p>Votre premier bilan du soir apparaîtra ici.</p></EmptyState>
      ) : state.reviews.slice(0, 10).map((review) => (
        <article key={review.id} className="card">
          <h3>{formatDateFr(review.reviewDate)}</h3>
          <p>{review.actionDone ? 'Action faite' : 'Action non faite'} · Énergie {review.energyScore}/5 · Humeur {review.moodScore}/5</p>
          {review.note && <p>{review.note}</p>}
        </article>
      ))}
    </main>
  );
}
