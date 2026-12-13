import type { OneAction } from '../data/types';
import { formatDateFr } from '../lib/dates';
import { DomainBadge } from './DomainBadge';

export function ActionCard({ action, children }: { action: OneAction; children?: React.ReactNode }) {
  return (
    <article className="card action-card">
      <div className="row between">
        <DomainBadge domain={action.domain} />
        <span className="muted">{action.durationMinutes} min · {action.effort}</span>
      </div>
      <h3>{action.title}</h3>
      {action.note && <p>{action.note}</p>}
      <p className="muted">{formatDateFr(action.scheduledDate)} · {action.status === 'faite' ? 'Faite' : action.status === 'reportee' ? 'Reportée' : action.archivedAt ? 'Archivée' : 'À faire'}</p>
      {children}
    </article>
  );
}
