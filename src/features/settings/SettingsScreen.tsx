import { useEffect, useState } from 'react';
import type { Domain, OneLifeState, Theme } from '../../data/types';
import { DOMAINS } from '../../lib/domains';
import { buildExport, downloadJson, parseImport } from '../../lib/exportImport';
import { getCurrentUserEmail, resetPassword, signIn, signOut, signUp } from '../../services/auth';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { SyncStatus } from '../../components/SyncStatus';

interface Props {
  state: OneLifeState;
  onUpdateSettings: (input: { displayName: string; priorityDomain: Domain; morningReminderTime: string; eveningReminderTime: string; theme: Theme; goalTitle?: string }) => Promise<void>;
  onImport: (data: ReturnType<typeof parseImport>) => Promise<void>;
  onSync: () => void;
  onFeedback: (message: string) => void;
}

export function SettingsScreen({ state, onUpdateSettings, onImport, onSync, onFeedback }: Props) {
  const [displayName, setDisplayName] = useState(state.profile?.displayName ?? '');
  const [priorityDomain, setPriorityDomain] = useState<Domain>(state.profile?.priorityDomain ?? 'sante');
  const [goalTitle, setGoalTitle] = useState(state.goal?.title ?? '');
  const [morningReminderTime, setMorningReminderTime] = useState(state.profile?.morningReminderTime ?? '08:00');
  const [eveningReminderTime, setEveningReminderTime] = useState(state.profile?.eveningReminderTime ?? '21:00');
  const [theme, setTheme] = useState<Theme>(state.profile?.theme ?? 'systeme');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currentEmail, setCurrentEmail] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    getCurrentUserEmail().then(setCurrentEmail).catch(() => setCurrentEmail(null));
  }, []);

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    await onUpdateSettings({ displayName, priorityDomain, morningReminderTime, eveningReminderTime, theme, goalTitle });
    setMessage('Réglages enregistrés.');
  }

  async function handleImport(file: File | undefined) {
    if (!file) return;
    try {
      const parsed = parseImport(await file.text());
      await onImport(parsed);
      setMessage('Import terminé sans suppression.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Import impossible.');
    }
  }

  async function auth(action: 'in' | 'up' | 'reset' | 'out') {
    try {
      if (action === 'in') await signIn(email, password);
      if (action === 'up') await signUp(email, password);
      if (action === 'reset') await resetPassword(email);
      if (action === 'out') await signOut();
      setCurrentEmail(await getCurrentUserEmail());
      setMessage(action === 'reset' ? 'Email de réinitialisation envoyé si le compte existe.' : 'Compte mis à jour.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Action compte impossible.');
    }
  }

  return (
    <main className="screen">
      <p className="eyebrow">Réglages</p>
      <h1>Simple et sous votre contrôle</h1>
      <SyncStatus state={state} onSync={onSync} />
      <form className="card form" onSubmit={saveSettings}>
        <h2>Profil et objectif</h2>
        <label>Nom affiché<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label>
        <label>Objectif 30 jours<input value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} /></label>
        <label>Domaine prioritaire
          <select value={priorityDomain} onChange={(event) => setPriorityDomain(event.target.value as Domain)}>
            {DOMAINS.map((domain) => <option key={domain.id} value={domain.id}>{domain.label}</option>)}
          </select>
        </label>
        <div className="form-grid">
          <label>Rappel du matin<input type="time" value={morningReminderTime} onChange={(event) => setMorningReminderTime(event.target.value)} /></label>
          <label>Rappel du soir<input type="time" value={eveningReminderTime} onChange={(event) => setEveningReminderTime(event.target.value)} /></label>
          <label>Thème
            <select value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
              <option value="systeme">Système</option>
              <option value="clair">Clair</option>
              <option value="sombre">Sombre</option>
            </select>
          </label>
        </div>
        <button className="primary">Enregistrer</button>
      </form>

      <section className="card form">
        <h2>Compte et synchronisation</h2>
        {!isSupabaseConfigured ? (
          <p>Supabase n’est pas encore configuré dans cette version. Vos données restent locales sur cet appareil. La synchronisation sera activée après préparation du projet Supabase Free.</p>
        ) : currentEmail ? (
          <>
            <p>Connecté : {currentEmail}</p>
            <button className="secondary" onClick={() => auth('out')}>Se déconnecter</button>
          </>
        ) : (
          <>
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label>
            <label>Mot de passe<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" /></label>
            <div className="actions-row">
              <button className="primary" onClick={() => auth('in')}>Se connecter</button>
              <button className="secondary" onClick={() => auth('up')}>Créer un compte</button>
              <button className="ghost" onClick={() => auth('reset')}>Mot de passe oublié</button>
            </div>
          </>
        )}
      </section>

      <section className="card form">
        <h2>Export et import</h2>
        <p>Exportez vos données en JSON. L’import fusionne sans supprimer vos données locales.</p>
        <div className="actions-row">
          <button className="secondary" onClick={() => downloadJson('one-life-export.json', buildExport(state))}>Exporter JSON</button>
          <label className="file-button">Importer JSON<input type="file" accept="application/json" onChange={(event) => handleImport(event.target.files?.[0])} /></label>
        </div>
      </section>

      <section className="card">
        <h2>Rappels sur iPhone</h2>
        <ol>
          <li>Ouvrez One Life dans Safari.</li>
          <li>Touchez Partager, puis « Sur l’écran d’accueil ».</li>
          <li>Ouvrez One Life depuis l’icône.</li>
          <li>Activez les rappels quand le bouton sera disponible et autorisez les notifications.</li>
        </ol>
        <p>Si les notifications sont refusées, One Life affichera des rappels dans l’application.</p>
      </section>

      <section className="card form">
        <h2>Retour de test</h2>
        <label>Ce qui marche, ce qui gêne, ce qu’il faut changer<textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} rows={4} placeholder="Écrivez votre retour ici…" /></label>
        <button className="primary" onClick={() => { onFeedback(feedback); setMessage('Retour enregistré localement. Merci.'); }}>Enregistrer le retour</button>
      </section>

      <section className="card">
        <h2>Confidentialité</h2>
        <p>One Life V1 ne collecte ni photos, ni vidéos, ni contacts, ni position précise, ni données bancaires. Aucun suivi publicitaire. Vos données personnelles sont séparées par utilisateur avec Supabase RLS quand la synchronisation est active.</p>
      </section>
      {message && <p className="notice" role="status">{message}</p>}
    </main>
  );
}
