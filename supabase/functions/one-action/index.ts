import { requireUser } from '../_shared/auth.ts';
import { handleOptions, isOriginAllowed } from '../_shared/cors.ts';
import { jsonError, jsonOk } from '../_shared/errors.ts';
import { createUserClient } from '../_shared/supabase.ts';
import { cleanString, isDateKey, parseOneActionRequest, parseSyncOps, type SyncOpInput } from '../_shared/validation.ts';

type SupabaseUserClient = ReturnType<typeof createUserClient>;

const tableByEntity = {
  goal: 'goals',
  action: 'actions',
  review: 'daily_reviews'
} as const;

function nowIso(): string {
  return new Date().toISOString();
}

function mapGoal(userId: string, op: SyncOpInput) {
  const p = op.payload;
  return {
    user_id: userId,
    client_id: op.entityId,
    title: cleanString(p.title, 160),
    domain: p.domain,
    start_date: p.startDate,
    end_date: p.endDate,
    status: p.archivedAt ? 'archive' : (p.status ?? 'actif'),
    version: op.baseVersion + 1,
    updated_at: nowIso(),
    archived_at: typeof p.archivedAt === 'string' ? p.archivedAt : null
  };
}

function mapAction(userId: string, op: SyncOpInput, goalId: string | null) {
  const p = op.payload;
  return {
    user_id: userId,
    goal_id: goalId,
    client_id: op.entityId,
    title: cleanString(p.title, 120),
    note: cleanString(p.note, 500) ?? null,
    domain: p.domain,
    scheduled_date: p.scheduledDate,
    duration_minutes: p.durationMinutes,
    effort: p.effort,
    is_primary: p.isPrimary === true,
    status: p.archivedAt ? 'archivee' : (p.status ?? 'a_faire'),
    completed_at: typeof p.completedAt === 'string' ? p.completedAt : null,
    postponed_reason: cleanString(p.postponedReason, 120) ?? null,
    version: op.baseVersion + 1,
    updated_at: nowIso(),
    archived_at: typeof p.archivedAt === 'string' ? p.archivedAt : null
  };
}

function mapReview(userId: string, op: SyncOpInput) {
  const p = op.payload;
  return {
    user_id: userId,
    client_id: op.entityId,
    review_date: p.reviewDate,
    action_done: p.actionDone === true,
    energy_score: p.energyScore,
    mood_score: p.moodScore,
    note: cleanString(p.note, 500) ?? null,
    next_action_client_id: cleanString(p.nextActionId, 160) ?? null,
    version: op.baseVersion + 1,
    updated_at: nowIso()
  };
}

async function findGoalId(supabase: SupabaseUserClient, userId: string, goalClientId: unknown): Promise<string | null> {
  if (typeof goalClientId !== 'string' || !goalClientId) return null;
  const { data } = await supabase.from('goals').select('id').eq('user_id', userId).eq('client_id', goalClientId).maybeSingle();
  return data?.id ?? null;
}

async function applySyncOp(supabase: SupabaseUserClient, userId: string, op: SyncOpInput): Promise<{ applied: boolean; conflict?: unknown }> {
  const { data: existingOp } = await supabase.from('sync_ops').select('op_id,result_version').eq('user_id', userId).eq('op_id', op.opId).maybeSingle();
  if (existingOp) return { applied: true };

  if (op.entity === 'profile') {
    const p = op.payload;
    const { error } = await supabase.from('profiles').update({
      display_name: cleanString(p.displayName, 80) ?? 'Moi',
      priority_domain: p.priorityDomain,
      timezone: cleanString(p.timezone, 80) ?? 'Europe/Paris',
      morning_reminder_time: cleanString(p.morningReminderTime, 8) ?? '08:00',
      evening_reminder_time: cleanString(p.eveningReminderTime, 8) ?? '21:00',
      theme: p.theme ?? 'systeme',
      version: op.baseVersion + 1,
      updated_at: nowIso()
    }).eq('id', userId);
    if (error) throw error;
  } else {
    const table = tableByEntity[op.entity];
    const { data: existing } = await supabase.from(table).select('*').eq('user_id', userId).eq('client_id', op.entityId).maybeSingle();
    if (existing && typeof existing.version === 'number' && existing.version > op.baseVersion) {
      return { applied: false, conflict: existing };
    }
    let error: unknown = null;
    if (op.entity === 'goal') {
      ({ error } = await supabase.from('goals').upsert(mapGoal(userId, op), { onConflict: 'user_id,client_id' }));
    } else if (op.entity === 'action') {
      ({ error } = await supabase.from('actions').upsert(mapAction(userId, op, await findGoalId(supabase, userId, op.payload.goalId)), { onConflict: 'user_id,client_id' }));
    } else {
      ({ error } = await supabase.from('daily_reviews').upsert(mapReview(userId, op), { onConflict: 'user_id,client_id' }));
    }
    if (error) throw error;
  }

  const { error: opError } = await supabase.from('sync_ops').insert({
    user_id: userId,
    op_id: op.opId,
    entity: op.entity,
    entity_client_id: op.entityId,
    operation: op.operation,
    result_version: op.baseVersion + 1
  });
  if (opError) throw opError;
  return { applied: true };
}

async function syncPush(req: Request, supabase: SupabaseUserClient, userId: string, payload: Record<string, unknown>): Promise<Response> {
  const ops = parseSyncOps(payload);
  if (!ops) return jsonError(req, 400, 'Lot de synchronisation invalide');
  const applied: string[] = [];
  const conflicts: Array<{ opId: string; serverPayload: unknown }> = [];
  for (const op of ops) {
    const result = await applySyncOp(supabase, userId, op);
    if (result.applied) applied.push(op.opId);
    else conflicts.push({ opId: op.opId, serverPayload: result.conflict });
  }
  return jsonOk(req, { applied, conflicts, serverTime: nowIso() });
}

async function syncPull(req: Request, supabase: SupabaseUserClient, userId: string, payload: Record<string, unknown>): Promise<Response> {
  const since = typeof payload.since === 'string' ? payload.since : '1970-01-01T00:00:00.000Z';
  const [profile, goals, actions, reviews] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('goals').select('*').eq('user_id', userId).gt('updated_at', since),
    supabase.from('actions').select('*').eq('user_id', userId).gt('updated_at', since),
    supabase.from('daily_reviews').select('*').eq('user_id', userId).gt('updated_at', since)
  ]);
  const firstError = profile.error ?? goals.error ?? actions.error ?? reviews.error;
  if (firstError) return jsonError(req, 500, 'Récupération impossible');
  return jsonOk(req, {
    profile: profile.data,
    goals: goals.data ?? [],
    actions: actions.data ?? [],
    reviews: reviews.data ?? [],
    serverTime: nowIso()
  });
}

async function completeOrPostpone(req: Request, supabase: SupabaseUserClient, userId: string, payload: Record<string, unknown>, mode: 'complete' | 'postpone'): Promise<Response> {
  const clientId = cleanString(payload.actionClientId, 160);
  if (!clientId) return jsonError(req, 400, 'Action manquante');
  const { data: action } = await supabase.from('actions').select('*').eq('user_id', userId).eq('client_id', clientId).maybeSingle();
  if (!action) return jsonError(req, 404, 'Action introuvable');
  const update = mode === 'complete'
    ? { status: 'faite', completed_at: nowIso(), version: action.version + 1, updated_at: nowIso() }
    : {
        status: 'reportee',
        is_primary: false,
        scheduled_date: isDateKey(payload.scheduledDate) ? payload.scheduledDate : action.scheduled_date,
        postponed_reason: cleanString(payload.reason, 120) ?? null,
        version: action.version + 1,
        updated_at: nowIso()
      };
  const { data, error } = await supabase.from('actions').update(update).eq('user_id', userId).eq('client_id', clientId).select('*').single();
  if (error) return jsonError(req, 500, 'Mise à jour impossible');
  return jsonOk(req, { action: data });
}

async function suggestNextAction(req: Request, supabase: SupabaseUserClient, userId: string): Promise<Response> {
  const { data, error } = await supabase
    .from('actions')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'a_faire')
    .is('archived_at', null)
    .order('scheduled_date', { ascending: true })
    .order('duration_minutes', { ascending: true })
    .limit(10);
  if (error) return jsonError(req, 500, 'Suggestion impossible');
  const effortRank: Record<string, number> = { facile: 0, moyen: 1, important: 2 };
  const suggestion = [...(data ?? [])].sort((a, b) => (effortRank[a.effort] ?? 9) - (effortRank[b.effort] ?? 9))[0] ?? null;
  return jsonOk(req, { suggestion });
}

async function exportAccount(req: Request, supabase: SupabaseUserClient, userId: string): Promise<Response> {
  const [profile, goals, actions, reviews] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('goals').select('*').eq('user_id', userId),
    supabase.from('actions').select('*').eq('user_id', userId),
    supabase.from('daily_reviews').select('*').eq('user_id', userId)
  ]);
  const firstError = profile.error ?? goals.error ?? actions.error ?? reviews.error;
  if (firstError) return jsonError(req, 500, 'Export impossible');
  return jsonOk(req, {
    app: 'ONE LIFE',
    version: 1,
    exportedAt: nowIso(),
    profile: profile.data,
    goals: goals.data ?? [],
    actions: actions.data ?? [],
    reviews: reviews.data ?? []
  });
}

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;
  if (!isOriginAllowed(req)) return jsonError(req, 403, 'Origine non autorisée');
  if (req.method !== 'POST') return jsonError(req, 405, 'Méthode non autorisée');

  try {
    const user = await requireUser(req);
    if (!user) return jsonError(req, 401, 'Connexion requise');
    const parsed = await parseOneActionRequest(req);
    if (!parsed.ok) return jsonError(req, 400, parsed.message);
    const supabase = createUserClient(req);
    const { operation, payload } = parsed.value;

    switch (operation) {
      case 'sync_push': return syncPush(req, supabase, user.id, payload);
      case 'sync_pull': return syncPull(req, supabase, user.id, payload);
      case 'complete_action': return completeOrPostpone(req, supabase, user.id, payload, 'complete');
      case 'postpone_action': return completeOrPostpone(req, supabase, user.id, payload, 'postpone');
      case 'suggest_next_action': return suggestNextAction(req, supabase, user.id);
      case 'export_account': return exportAccount(req, supabase, user.id);
      default: return jsonError(req, 400, 'Opération inconnue');
    }
  } catch (error) {
    console.error('one-action error', error instanceof Error ? error.message : 'unknown');
    return jsonError(req, 500, 'Erreur interne One Life');
  }
});
