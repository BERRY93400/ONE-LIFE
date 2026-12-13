import { describe, expect, it } from 'vitest';
import { buildExport, parseImport } from './exportImport';
import type { OneLifeState } from '../data/types';

describe('export/import', () => {
  it('produit un export relisible', () => {
    const state: OneLifeState = { actions: [], reviews: [], outbox: [], syncState: { id: 'main', status: 'local' }, conflicts: [] };
    const exported = buildExport(state);
    expect(parseImport(JSON.stringify(exported)).app).toBe('ONE LIFE');
  });

  it('refuse un fichier étranger', () => {
    expect(() => parseImport('{"app":"AUTRE"}')).toThrow();
  });
});
