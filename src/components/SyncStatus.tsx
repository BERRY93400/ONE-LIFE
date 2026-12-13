import type { OneLifeState } from '../data/types';

export function SyncStatus({ state, onSync }: { state: OneLifeState; onSync: () => void }) {
  const pending = state.outbox.length;
  return (
    <section className="card sync-card" aria-live="polite">
      <div>
        <strong>{state.syncState.status === 'synced' ? 'Synchronisé' : pending > 0 ? 'Synchronisation en attente' : 'Local sur cet appareil'}</strong>
        <p>{state.syncState.message ?? 'Vos données sont d’abord enregistrées sur cet appareil.'}</p>
        {pending > 0 && <p>{pending} changement{pending > 1 ? 's' : ''} en attente.</p>}
        {state.conflicts.length > 0 && <p>{state.conflicts.length} conflit(s) conservé(s) sans perte.</p>}
      </div>
      <button type="button" className="secondary" onClick={onSync}>Synchroniser</button>
    </section>
  );
}
