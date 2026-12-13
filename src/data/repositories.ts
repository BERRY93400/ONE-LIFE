import { db } from './db';
import type { DailyReview, Domain, Goal, OneAction, OneLifeExport, OneLifeState, Profile, SyncEntity, SyncOp, SyncOperation, Theme } from './types';
import { addDays, todayKey } from '../lib/dates';
import { createId } from '../lib/ids';
import { smallerVersion, suggestNextAction } from '../lib/suggestions';
import { actionInputSchema, reviewInputSchema, type ActionInput, type ReviewInput } from '../lib/validation';

const PROFILE_ID = 'local-profile';

function nowIso(): string {
  return new Date().toISOString();
}

async function enqueue(entity: SyncEntity, entityId: string, operation: SyncOperation, payload: unknown, baseVersion: number): Promise<void> {
  const op: SyncOp = {
    opId: createId('op'),
    entity,
    entityId,
    operation,
    payload,
    baseVersion,
    createdAt: nowIso(),
    attempts: 0
  };
  await db.outbox.put(op);
  await db.syncState.put({ id: 'main', status: 'pending', message: 'Changements locaux en attente de synchronisation.' });
}

export async function loadState(): Promise<OneLifeState> {
  const [profile, goals, actions, reviews, outbox, syncState, conflicts] = await Promise.all([
    db.profile.get(PROFILE_ID),
    db.goals.toArray(),
    db.actions.toArray(),
    db.reviews.toArray(),
    db.outbox.orderBy('createdAt').toArray(),
    db.syncState.get('main'),
    db.conflicts.toArray()
  ]);
  const goal = goals.find((item) => item.status === 'actif' && !item.archivedAt) ?? goals[0];
  return {
    profile,
    goal,
    actions: actions.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
    reviews: reviews.sort((a, b) => b.reviewDate.localeCompare(a.reviewDate)),
    outbox,
    syncState: syncState ?? { id: 'main', status: 'local', message: 'Données locales sur cet appareil.' },
    conflicts
  };
}

export async function completeOnboarding(input: {
  displayName: string;
  priorityDomain: Domain;
  goalTitle: string;
  morningReminderTime: string;
}): Promise<void> {
  const timestamp = nowIso();
  const startDate = todayKey();
  const profile: Profile = {
    id: PROFILE_ID,
    displayName: input.displayName.trim() || 'Moi',
    priorityDomain: input.priorityDomain,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris',
    morningReminderTime: input.morningReminderTime || '08:00',
    eveningReminderTime: '21:00',
    theme: 'systeme',
    version: 1,
    updatedAt: timestamp
  };
  const goal: Goal = {
    id: createId('goal'),
    title: input.goalTitle.trim() || 'Avancer un jour à la fois',
    domain: input.priorityDomain,
    startDate,
    endDate: addDays(startDate, 29),
    status: 'actif',
    version: 1,
    updatedAt: timestamp
  };
  await db.transaction('rw', db.profile, db.goals, db.outbox, db.syncState, async () => {
    await db.profile.put(profile);
    await db.goals.put(goal);
    await enqueue('profile', profile.id, 'create', profile, 0);
    await enqueue('goal', goal.id, 'create', goal, 0);
  });
}

export async function loadDemoData(): Promise<void> {
  const state = await loadState();
  if (!state.profile || !state.goal) {
    await completeOnboarding({
      displayName: 'Broklin',
      priorityDomain: 'sante',
      goalTitle: 'Retrouver une énergie simple pendant 30 jours',
      morningReminderTime: '08:00'
    });
  }
  const fresh = await loadState();
  if (!fresh.goal) return;
  await createAction({
    title: 'Marcher 10 minutes après le déjeuner',
    note: 'Exemple de démonstration, modifiable.',
    domain: 'sante',
    scheduledDate: todayKey(),
    durationMinutes: 15,
    effort: 'facile'
  }, true);
  await createAction({
    title: 'Préparer demain en 5 minutes',
    domain: 'esprit',
    scheduledDate: addDays(todayKey(), 1),
    durationMinutes: 5,
    effort: 'facile'
  });
}

export async function createAction(input: ActionInput, makePrimary = false): Promise<OneAction> {
  const parsed = actionInputSchema.parse(input);
  const state = await loadState();
  const timestamp = nowIso();
  const action: OneAction = {
    id: createId('action'),
    goalId: state.goal?.id,
    title: parsed.title,
    note: parsed.note || undefined,
    domain: parsed.domain,
    scheduledDate: parsed.scheduledDate,
    durationMinutes: parsed.durationMinutes,
    effort: parsed.effort,
    isPrimary: makePrimary,
    status: 'a_faire',
    version: 1,
    updatedAt: timestamp
  };
  await db.transaction('rw', db.actions, db.outbox, db.syncState, async () => {
    if (makePrimary) {
      const sameDay = await db.actions.where('scheduledDate').equals(action.scheduledDate).toArray();
      for (const item of sameDay) {
        if (item.isPrimary && !item.archivedAt) await db.actions.put({ ...item, isPrimary: false, updatedAt: timestamp, version: item.version + 1 });
      }
    }
    await db.actions.put(action);
    await enqueue('action', action.id, 'create', action, 0);
  });
  return action;
}

export async function setPrimaryAction(actionId: string): Promise<void> {
  const action = await db.actions.get(actionId);
  if (!action || action.archivedAt) return;
  const timestamp = nowIso();
  await db.transaction('rw', db.actions, db.outbox, db.syncState, async () => {
    const sameDay = await db.actions.where('scheduledDate').equals(action.scheduledDate).toArray();
    for (const item of sameDay) {
      const next = { ...item, isPrimary: item.id === actionId, updatedAt: timestamp, version: item.version + 1 };
      await db.actions.put(next);
      await enqueue('action', next.id, 'update', next, item.version);
    }
  });
}

export async function completeAction(actionId: string): Promise<void> {
  const action = await db.actions.get(actionId);
  if (!action) return;
  const timestamp = nowIso();
  const next: OneAction = { ...action, status: 'faite', completedAt: timestamp, updatedAt: timestamp, version: action.version + 1 };
  await db.actions.put(next);
  await enqueue('action', next.id, 'complete', next, action.version);
}

export async function postponeAction(actionId: string, reason: string, createSmaller: boolean): Promise<void> {
  const action = await db.actions.get(actionId);
  if (!action) return;
  const timestamp = nowIso();
  const tomorrow = addDays(action.scheduledDate, 1);
  const postponed: OneAction = {
    ...action,
    scheduledDate: tomorrow,
    isPrimary: false,
    status: 'reportee',
    postponedReason: reason,
    updatedAt: timestamp,
    version: action.version + 1
  };
  await db.transaction('rw', db.actions, db.outbox, db.syncState, async () => {
    await db.actions.put(postponed);
    await enqueue('action', postponed.id, 'postpone', postponed, action.version);
    if (createSmaller) {
      const small = smallerVersion(action);
      const smaller: OneAction = {
        ...action,
        id: createId('action'),
        title: small.title,
        durationMinutes: small.durationMinutes,
        effort: 'facile',
        scheduledDate: todayKey(),
        isPrimary: true,
        status: 'a_faire',
        completedAt: undefined,
        postponedReason: undefined,
        version: 1,
        updatedAt: timestamp
      };
      await db.actions.put(smaller);
      await enqueue('action', smaller.id, 'create', smaller, 0);
    }
  });
}

export async function archiveAction(actionId: string): Promise<void> {
  const action = await db.actions.get(actionId);
  if (!action) return;
  const timestamp = nowIso();
  const next: OneAction = { ...action, status: 'archivee', isPrimary: false, archivedAt: timestamp, updatedAt: timestamp, version: action.version + 1 };
  await db.actions.put(next);
  await enqueue('action', next.id, 'archive', next, action.version);
}

export async function restoreAction(actionId: string): Promise<void> {
  const action = await db.actions.get(actionId);
  if (!action) return;
  const timestamp = nowIso();
  const next: OneAction = { ...action, status: 'a_faire', archivedAt: undefined, updatedAt: timestamp, version: action.version + 1 };
  await db.actions.put(next);
  await enqueue('action', next.id, 'restore', next, action.version);
}

export async function saveReview(input: ReviewInput, reviewDate = todayKey()): Promise<void> {
  const parsed = reviewInputSchema.parse(input);
  const existing = await db.reviews.where('reviewDate').equals(reviewDate).first();
  const timestamp = nowIso();
  let nextActionId: string | undefined;
  if (parsed.nextActionTitle) {
    const state = await loadState();
    const created = await createAction({
      title: parsed.nextActionTitle,
      domain: state.goal?.domain ?? state.profile?.priorityDomain ?? 'esprit',
      scheduledDate: addDays(reviewDate, 1),
      durationMinutes: 15,
      effort: 'facile'
    }, true);
    nextActionId = created.id;
  }
  const review: DailyReview = {
    id: existing?.id ?? createId('review'),
    reviewDate,
    actionDone: parsed.actionDone,
    energyScore: parsed.energyScore as DailyReview['energyScore'],
    moodScore: parsed.moodScore as DailyReview['moodScore'],
    note: parsed.note || undefined,
    nextActionId,
    version: (existing?.version ?? 0) + 1,
    updatedAt: timestamp
  };
  await db.reviews.put(review);
  await enqueue('review', review.id, existing ? 'update' : 'create', review, existing?.version ?? 0);
}

export async function updateSettings(input: Partial<Pick<Profile, 'displayName' | 'priorityDomain' | 'morningReminderTime' | 'eveningReminderTime' | 'theme'>> & { goalTitle?: string }): Promise<void> {
  const state = await loadState();
  if (!state.profile) return;
  const timestamp = nowIso();
  const profile: Profile = { ...state.profile, ...input, version: state.profile.version + 1, updatedAt: timestamp };
  await db.profile.put(profile);
  await enqueue('profile', profile.id, 'update', profile, state.profile.version);
  if (state.goal && input.goalTitle) {
    const goal: Goal = { ...state.goal, title: input.goalTitle, domain: profile.priorityDomain, version: state.goal.version + 1, updatedAt: timestamp };
    await db.goals.put(goal);
    await enqueue('goal', goal.id, 'update', goal, state.goal.version);
  }
}

export async function restartGoal(): Promise<void> {
  const state = await loadState();
  if (!state.goal) return;
  const timestamp = nowIso();
  const startDate = todayKey();
  const goal: Goal = { ...state.goal, startDate, endDate: addDays(startDate, 29), status: 'actif', version: state.goal.version + 1, updatedAt: timestamp };
  await db.goals.put(goal);
  await enqueue('goal', goal.id, 'update', goal, state.goal.version);
}

export async function importData(data: OneLifeExport): Promise<void> {
  await db.transaction('rw', [db.profile, db.goals, db.actions, db.reviews, db.outbox, db.syncState], async () => {
    if (data.profile) await db.profile.put({ ...data.profile, id: PROFILE_ID });
    if (data.goal) await db.goals.put(data.goal);
    for (const action of data.actions) await db.actions.put(action);
    for (const review of data.reviews) await db.reviews.put(review);
    await db.syncState.put({ id: 'main', status: 'pending', message: 'Import local terminé. Synchronisation à vérifier si un compte est actif.' });
  });
}

export function primaryActionForToday(state: OneLifeState): OneAction | undefined {
  const today = todayKey();
  return state.actions.find((action) => action.scheduledDate === today && action.isPrimary && !action.archivedAt && action.status !== 'archivee')
    ?? suggestNextAction(state.actions.filter((action) => action.scheduledDate === today));
}

export type { Theme };
