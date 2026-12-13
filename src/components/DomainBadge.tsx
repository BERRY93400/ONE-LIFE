import { domainLabel } from '../lib/domains';
import type { Domain } from '../data/types';

export function DomainBadge({ domain }: { domain: Domain }) {
  return <span className="badge">{domainLabel(domain)}</span>;
}
