import { useState } from 'react';
import { DOMAINS } from '../../lib/domains';
import type { Domain } from '../../data/types';

export function Onboarding({ onComplete, onDemo }: { onComplete: (input: { displayName: string; priorityDomain: Domain; goalTitle: string; morningReminderTime: string }) => Promise<void>; onDemo: () => Promise<void> }) {
  const [displayName, setDisplayName] = useState('');
  const [priorityDomain, setPriorityDomain] = useState<Domain>('sante');
  const [goalTitle, setGoalTitle] = useState('');
  const [morningReminderTime, setMorningReminderTime] = useState('08:00');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await onComplete({ displayName, priorityDomain, goalTitle, morningReminderTime });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="screen onboarding">
      <p className="eyebrow">One Life</p>
      <h1>Une vie, une action à la fois.</h1>
      <p>Répondez à 3 questions simples. Vous pourrez tout modifier plus tard.</p>
      <form onSubmit={submit} className="card form">
        <label>
          Votre prénom ou nom affiché
          <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Broklin" autoComplete="name" />
        </label>
        <fieldset>
          <legend>1. Quel domaine compte le plus maintenant ?</legend>
          <div className="choice-grid">
            {DOMAINS.map((domain) => (
              <button key={domain.id} type="button" className={priorityDomain === domain.id ? 'choice selected' : 'choice'} onClick={() => setPriorityDomain(domain.id)}>
                <strong>{domain.label}</strong>
                <span>{domain.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          2. Votre objectif pour 30 jours
          <input value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} placeholder="Ex. Retrouver une énergie simple" required />
        </label>
        <label>
          3. Heure de rappel du matin
          <input type="time" value={morningReminderTime} onChange={(event) => setMorningReminderTime(event.target.value)} />
        </label>
        <button className="primary" disabled={busy}>{busy ? 'Création…' : 'Commencer'}</button>
        <button type="button" className="ghost" onClick={onDemo}>Charger un exemple</button>
      </form>
    </main>
  );
}
