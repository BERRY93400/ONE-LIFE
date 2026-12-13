import { useCallback, useEffect, useMemo, useState } from 'react';
import type { OneLifeState } from './data/types';
import {
  archiveAction,
  completeAction,
  completeOnboarding,
  createAction,
  importData,
  loadDemoData,
  loadState,
  postponeAction,
  restartGoal,
  restoreAction,
  saveReview,
  setPrimaryAction,
  updateSettings
} from './data/repositories';
import { installSyncTriggers, syncNow } from './data/sync';
import { requestPersistentStorage } from './data/db';
import { ActionsScreen } from './features/actions/ActionsScreen';
import { HistoryScreen } from './features/history/HistoryScreen';
import { JourneyScreen } from './features/journey/JourneyScreen';
import { Onboarding } from './features/onboarding/Onboarding';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { TodayScreen } from './features/today/TodayScreen';
import { SyncStatus } from './components/SyncStatus';

type Screen = 'today' | 'actions' | 'journey' | 'history' | 'settings';

const NAV: Array<{ id: Screen; label: string }> = [
  { id: 'today', label: 'Aujourd’hui' },
  { id: 'actions', label: 'Actions' },
  { id: 'journey', label: 'Parcours' },
  { id: 'history', label: 'Historique' },
  { id: 'settings', label: 'Réglages' }
];

export default function App() {
  const [state, setState] = useState<OneLifeState | null>(null);
  const [screen, setScreen] = useState<Screen>('today');
  const [toast, setToast] = useState('');

  const refresh = useCallback(async () => {
    setState(await loadState());
  }, []);

  const runSync = useCallback(async () => {
    const message = await syncNow();
    setToast(message);
    await refresh();
  }, [refresh]);

  useEffect(() => {
    void requestPersistentStorage();
    void refresh();
    return installSyncTriggers(() => void runSync());
  }, [refresh, runSync]);

  useEffect(() => {
    const theme = state?.profile?.theme;
    document.documentElement.dataset.theme = theme === 'sombre' ? 'dark' : theme === 'clair' ? 'light' : '';
  }, [state?.profile?.theme]);

  const wrap = useCallback(async (action: () => Promise<void>, message?: string) => {
    await action();
    if (message) setToast(message);
    await refresh();
  }, [refresh]);

  const content = useMemo(() => {
    if (!state) return <main className="screen"><p>Chargement de One Life…</p></main>;
    if (!state.profile || !state.goal) {
      return <Onboarding onComplete={(input) => wrap(() => completeOnboarding(input), 'Bienvenue dans One Life.')} onDemo={() => wrap(loadDemoData, 'Exemple chargé.')} />;
    }
    switch (screen) {
      case 'actions':
        return <ActionsScreen state={state} onCreate={(input, makePrimary) => wrap(() => createAction(input, makePrimary).then(() => undefined), 'Action ajoutée.')} onPrimary={(id) => wrap(() => setPrimaryAction(id), 'Action principale mise à jour.')} onArchive={(id) => wrap(() => archiveAction(id), 'Action archivée.')} onRestore={(id) => wrap(() => restoreAction(id), 'Action restaurée.')} />;
      case 'journey':
        return <JourneyScreen state={state} onRestart={() => wrap(restartGoal, 'Nouveau parcours de 30 jours commencé.')} />;
      case 'history':
        return <HistoryScreen state={state} />;
      case 'settings':
        return <SettingsScreen state={state} onUpdateSettings={(input) => wrap(() => updateSettings(input))} onImport={(data) => wrap(() => importData(data))} onSync={() => void runSync()} onFeedback={(message) => setToast(message ? 'Retour enregistré localement.' : 'Retour vide non enregistré.')} />;
      default:
        return <TodayScreen state={state} onComplete={(id) => wrap(() => completeAction(id), 'Bravo, action terminée.')} onPostpone={(id, reason, smaller) => wrap(() => postponeAction(id, reason, smaller), 'Action reportée sans culpabilité.')} onSaveReview={(input) => wrap(() => saveReview(input), 'Bilan enregistré.')} onGoActions={() => setScreen('actions')} />;
    }
  }, [runSync, screen, state, wrap]);

  return (
    <div className="app-shell">
      {state?.profile && state.goal && screen !== 'settings' && <SyncStatus state={state} onSync={() => void runSync()} />}
      {content}
      {toast && <div className="toast" role="status" onClick={() => setToast('')}>{toast}</div>}
      {state?.profile && state.goal && (
        <nav className="bottom-nav" aria-label="Navigation principale">
          {NAV.map((item) => (
            <button key={item.id} className={screen === item.id ? 'active' : ''} onClick={() => setScreen(item.id)} aria-current={screen === item.id ? 'page' : undefined}>
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
