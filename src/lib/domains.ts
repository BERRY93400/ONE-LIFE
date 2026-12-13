import type { Domain } from '../data/types';

export const DOMAINS: Array<{ id: Domain; label: string; hint: string }> = [
  { id: 'sante', label: 'Santé', hint: 'Corps, sommeil, énergie' },
  { id: 'travail', label: 'Travail / Projet', hint: 'Avancer sur l’essentiel' },
  { id: 'argent', label: 'Argent', hint: 'Budget, démarches, sécurité' },
  { id: 'relations', label: 'Relations', hint: 'Famille, amis, liens' },
  { id: 'esprit', label: 'Esprit', hint: 'Calme, apprentissage, clarté' },
  { id: 'maison', label: 'Maison', hint: 'Espace de vie, ordre simple' }
];

export function domainLabel(domain: Domain): string {
  return DOMAINS.find((item) => item.id === domain)?.label ?? domain;
}
