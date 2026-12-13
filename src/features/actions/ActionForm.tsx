import { useState } from 'react';
import { DOMAINS } from '../../lib/domains';
import { todayKey } from '../../lib/dates';
import type { Domain, Effort } from '../../data/types';
import type { ActionInput } from '../../lib/validation';

export function ActionForm({ initialDomain, onSubmit }: { initialDomain: Domain; onSubmit: (input: ActionInput, makePrimary: boolean) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [domain, setDomain] = useState<Domain>(initialDomain);
  const [scheduledDate, setScheduledDate] = useState(todayKey());
  const [durationMinutes, setDurationMinutes] = useState<5 | 15 | 30 | 60>(15);
  const [effort, setEffort] = useState<Effort>('facile');
  const [makePrimary, setMakePrimary] = useState(true);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await onSubmit({ title, note: note || undefined, domain, scheduledDate, durationMinutes, effort }, makePrimary);
      setTitle('');
      setNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de créer cette action.');
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>Créer une action</h2>
      <label>
        Titre
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex. Marcher 10 minutes" required maxLength={120} />
      </label>
      <div className="form-grid">
        <label>
          Domaine
          <select value={domain} onChange={(event) => setDomain(event.target.value as Domain)}>
            {DOMAINS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label>
          Date
          <input type="date" value={scheduledDate} onChange={(event) => setScheduledDate(event.target.value)} required />
        </label>
        <label>
          Durée
          <select value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value) as 5 | 15 | 30 | 60)}>
            {[5, 15, 30, 60].map((duration) => <option key={duration} value={duration}>{duration} min</option>)}
          </select>
        </label>
        <label>
          Effort
          <select value={effort} onChange={(event) => setEffort(event.target.value as Effort)}>
            <option value="facile">Facile</option>
            <option value="moyen">Moyen</option>
            <option value="important">Important</option>
          </select>
        </label>
      </div>
      <label>
        Note optionnelle
        <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} rows={3} />
      </label>
      <label className="checkline">
        <input type="checkbox" checked={makePrimary} onChange={(event) => setMakePrimary(event.target.checked)} />
        En faire l’action principale du jour choisi
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary">Ajouter</button>
    </form>
  );
}
