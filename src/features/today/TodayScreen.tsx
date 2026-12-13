import { useMemo, useState } from 'react';
import type { OneLifeState } from '../../data/types';
import { primaryActionForToday } from '../../data/repositories';
import { formatDateFr, todayKey } from '../../lib/dates';
import { computeGoalProgress } from '../../lib/progress';
import { ActionCard } from '../../components/ActionCard';
import { EmptyState } from '../../components/EmptyState';
import { ProgressRing } from '../../components/ProgressRing';
import { ScorePicker } from '../../components/ScorePicker';
import type { ReviewInput } from '../../lib/validation';

interface Props {
  state: OneLifeState;
  onComplete: (actionId: string) => Promise<void>;
  onPostpone: (actionId: string, reason: string, createSmaller: boolean) => Promise<void>;
  onSaveReview: (input: ReviewInput) => Promise<void>;
  onGoActions: () => void;
}

export function TodayScreen({ state, onComplete, onPostpone, onSaveReview, onGoActions }: Props) {
  const today = todayKey();
  const action = primaryActionForToday(state);
  const review = state.reviews.find((item) => item.reviewDate === today);
  const progress = state.goal ? computeGoalProgress(state.goal, state.actions, state.reviews) : undefined;
  const [reason, setReason] = useState('Action trop grande');
  const [createSmaller, setCreateSmaller] = useState(true);
  const [actionDone, setActionDone] = useState(review?.actionDone ?? false);
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(review?.energyScore ?? 3);
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(review?.moodScore ?? 3);
  const [note, setNote] = useState(review?.note ?? '');
  const [nextActionTitle, setNextActionTitle] = useState('');
  const greeting = useMemo(() => state.profile?.displayName ? `Bonjour ${state.profile.displayName}` : 'Bonjour', [state.profile]);

  return (
    <main className="screen">
      <p className="eyebrow">{formatDateFr(today)}</p>
      <h1>{greeting}</h1>
      {state.goal && progress && (
        <section className="card hero">
          <div>
            <p className="muted">Objectif 30 jours · Jour {progress.dayNumber}/30</p>
            <h2>{state.goal.title}</h2>
            <p>{progress.successfulDays} jour(s) réussi(s) · {progress.remainingDays} jour(s) restant(s)</p>
          </div>
          <ProgressRing percent={progress.percent} label="Progression" />
        </section>
      )}

      {action ? (
        <ActionCard action={action}>
          <div className="actions-row">
            <button className="primary" onClick={() => onComplete(action.id)} disabled={action.status === 'faite'}>{action.status === 'faite' ? 'C’est fait' : 'C’est fait'}</button>
            <button className="secondary" onClick={onGoActions}>Changer d’action</button>
          </div>
          <div className="postpone-box">
            <label>
              Reporter sans culpabilité
              <select value={reason} onChange={(event) => setReason(event.target.value)}>
                <option>Pas le temps</option>
                <option>Trop fatigué</option>
                <option>Action trop grande</option>
                <option>Autre</option>
              </select>
            </label>
            <label className="checkline">
              <input type="checkbox" checked={createSmaller} onChange={(event) => setCreateSmaller(event.target.checked)} />
              Créer une version plus petite pour aujourd’hui
            </label>
            <button className="ghost" onClick={() => onPostpone(action.id, reason, createSmaller)}>Reporter à demain</button>
          </div>
        </ActionCard>
      ) : (
        <EmptyState title="Aucune action choisie pour aujourd’hui">
          <p>Choisissez une seule action claire. Petite, concrète, faisable.</p>
          <button className="primary" onClick={onGoActions}>Choisir une action</button>
        </EmptyState>
      )}

      <section className="card form">
        <h2>Bilan du soir</h2>
        <p className="muted">Moins d’une minute. Sans jugement.</p>
        <label className="checkline">
          <input type="checkbox" checked={actionDone} onChange={(event) => setActionDone(event.target.checked)} />
          J’ai fait mon action principale
        </label>
        <ScorePicker label="Énergie" value={energy} onChange={setEnergy} />
        <ScorePicker label="Humeur" value={mood} onChange={setMood} />
        <label>
          Note courte
          <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={500} placeholder="Ce que je retiens de la journée…" />
        </label>
        <label>
          Action de demain (optionnel)
          <input value={nextActionTitle} onChange={(event) => setNextActionTitle(event.target.value)} placeholder="Ex. Préparer mes affaires" />
        </label>
        <button className="primary" onClick={() => onSaveReview({ actionDone, energyScore: energy, moodScore: mood, note: note || undefined, nextActionTitle: nextActionTitle || undefined })}>Enregistrer le bilan</button>
      </section>
    </main>
  );
}
