import type { OneLifeExport, OneLifeState } from '../data/types';

export function buildExport(state: OneLifeState): OneLifeExport {
  return {
    app: 'ONE LIFE',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: state.profile,
    goal: state.goal,
    actions: state.actions,
    reviews: state.reviews
  };
}

export function parseImport(text: string): OneLifeExport {
  const parsed = JSON.parse(text) as Partial<OneLifeExport>;
  if (parsed.app !== 'ONE LIFE' || parsed.version !== 1) {
    throw new Error('Ce fichier ne semble pas être un export One Life.');
  }
  if (!Array.isArray(parsed.actions) || !Array.isArray(parsed.reviews)) {
    throw new Error('Export incomplet : actions ou bilans manquants.');
  }
  return parsed as OneLifeExport;
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
