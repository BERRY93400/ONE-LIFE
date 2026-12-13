import { useMemo, useState } from 'react';
import type { Domain, OneLifeState } from '../../data/types';
import { DOMAINS } from '../../lib/domains';
import { ActionCard } from '../../components/ActionCard';
import { EmptyState } from '../../components/EmptyState';
import { ActionForm } from './ActionForm';
import type { ActionInput } from '../../lib/validation';

interface Props {
  state: OneLifeState;
  onCreate: (input: ActionInput, makePrimary: boolean) => Promise<void>;
  onPrimary: (actionId: string) => Promise<void>;
  onArchive: (actionId: string) => Promise<void>;
  onRestore: (actionId: string) => Promise<void>;
}

export function ActionsScreen({ state, onCreate, onPrimary, onArchive, onRestore }: Props) {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState<'tous' | Domain>('tous');
  const active = useMemo(() => state.actions.filter((action) => !action.archivedAt && action.status !== 'archivee'), [state.actions]);
  const archived = useMemo(() => state.actions.filter((action) => action.archivedAt || action.status === 'archivee'), [state.actions]);
  const filtered = active.filter((action) => {
    const matchesQuery = action.title.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'));
    const matchesDomain = domain === 'tous' || action.domain === domain;
    return matchesQuery && matchesDomain;
  });

  return (
    <main className="screen">
      <p className="eyebrow">Boîte à actions</p>
      <h1>Actions</h1>
      <ActionForm initialDomain={state.profile?.priorityDomain ?? 'sante'} onSubmit={onCreate} />
      <section className="card form">
        <div className="form-grid">
          <label>
            Rechercher
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Mot-clé" />
          </label>
          <label>
            Domaine
            <select value={domain} onChange={(event) => setDomain(event.target.value as 'tous' | Domain)}>
              <option value="tous">Tous</option>
              {DOMAINS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
        </div>
      </section>
      {filtered.length === 0 ? (
        <EmptyState title="Aucune action trouvée"><p>Créez une action simple ou changez le filtre.</p></EmptyState>
      ) : filtered.map((action) => (
        <ActionCard key={action.id} action={action}>
          <div className="actions-row">
            <button className="secondary" onClick={() => onPrimary(action.id)}>Choisir pour ce jour</button>
            <button className="ghost" onClick={() => onArchive(action.id)}>Archiver</button>
          </div>
        </ActionCard>
      ))}
      {archived.length > 0 && (
        <section>
          <h2>Archivées ({archived.length})</h2>
          {archived.map((action) => (
            <ActionCard key={action.id} action={action}>
              <button className="secondary" onClick={() => onRestore(action.id)}>Restaurer</button>
            </ActionCard>
          ))}
        </section>
      )}
    </main>
  );
}
