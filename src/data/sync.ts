import { db } from './db';
import type { SyncOp } from './types';
import { supabase } from '../services/supabaseClient';

interface SyncPushResult {
  applied?: string[];
  conflicts?: Array<{ opId: string; serverPayload: unknown }>;
  serverTime?: string;
}

export async function syncNow(): Promise<string> {
  const ops = await db.outbox.orderBy('createdAt').limit(50).toArray();
  if (!supabase) {
    await db.syncState.put({ id: 'main', status: 'local', message: 'Supabase n’est pas configuré : vos données restent sur cet appareil.' });
    return 'Local uniquement : Supabase n’est pas configuré.';
  }
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    await db.syncState.put({ id: 'main', status: 'local', message: 'Connectez-vous pour synchroniser vos données.' });
    return 'Connectez-vous pour synchroniser.';
  }

  await db.syncState.put({ id: 'main', status: 'syncing', message: 'Synchronisation en cours…' });

  if (ops.length > 0) {
    const { data, error } = await supabase.functions.invoke<SyncPushResult>('one-action', {
      body: { operation: 'sync_push', payload: { ops } }
    });
    if (error) {
      await markOpsFailed(ops, error.message);
      return 'Synchronisation impossible pour le moment. Vos changements restent en attente.';
    }
    const applied = new Set(data?.applied ?? []);
    for (const op of ops) {
      if (applied.has(op.opId)) await db.outbox.delete(op.opId);
    }
    for (const conflict of data?.conflicts ?? []) {
      const op = ops.find((item) => item.opId === conflict.opId);
      if (op) {
        await db.conflicts.put({
          id: `conflict_${op.opId}`,
          entity: op.entity,
          entityId: op.entityId,
          localPayload: op.payload,
          serverPayload: conflict.serverPayload,
          createdAt: new Date().toISOString()
        });
      }
    }
    if ((data?.conflicts?.length ?? 0) > 0) {
      await db.syncState.put({ id: 'main', status: 'conflict', message: 'Un conflit a été conservé sans perte. Vérifiez vos données.' });
      return 'Conflit conservé sans perte.';
    }
  }

  const state = await db.syncState.get('main');
  const { data: pullData, error: pullError } = await supabase.functions.invoke('one-action', {
    body: { operation: 'sync_pull', payload: { since: state?.lastPulledAt } }
  });
  if (pullError) {
    await db.syncState.put({ id: 'main', status: 'error', message: 'Envoi terminé, récupération impossible pour le moment.' });
    return 'Récupération impossible pour le moment.';
  }

  const serverTime = (pullData as { serverTime?: string } | null)?.serverTime ?? new Date().toISOString();
  await db.syncState.put({ id: 'main', status: 'synced', lastPulledAt: serverTime, lastSyncedAt: new Date().toISOString(), message: 'Synchronisé.' });
  return 'Synchronisé.';
}

async function markOpsFailed(ops: SyncOp[], message: string): Promise<void> {
  for (const op of ops) {
    await db.outbox.put({ ...op, attempts: op.attempts + 1, lastError: message });
  }
  await db.syncState.put({ id: 'main', status: 'error', message: 'Synchronisation en attente : le réseau ou le serveur ne répond pas.' });
}

export function installSyncTriggers(onSync: () => void): () => void {
  const handleOnline = () => onSync();
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') onSync();
  };
  window.addEventListener('online', handleOnline);
  document.addEventListener('visibilitychange', handleVisibility);
  return () => {
    window.removeEventListener('online', handleOnline);
    document.removeEventListener('visibilitychange', handleVisibility);
  };
}
