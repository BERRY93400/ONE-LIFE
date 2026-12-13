import Dexie, { type Table } from 'dexie';
import type { ConflictCopy, DailyReview, Goal, OneAction, Profile, SyncOp, SyncState } from './types';

export class OneLifeDb extends Dexie {
  profile!: Table<Profile, string>;
  goals!: Table<Goal, string>;
  actions!: Table<OneAction, string>;
  reviews!: Table<DailyReview, string>;
  outbox!: Table<SyncOp, string>;
  syncState!: Table<SyncState, string>;
  conflicts!: Table<ConflictCopy, string>;

  constructor() {
    super('one-life-local');
    this.version(1).stores({
      profile: 'id',
      goals: 'id, status, startDate',
      actions: 'id, scheduledDate, status, domain, isPrimary, archivedAt',
      reviews: 'id, reviewDate',
      outbox: 'opId, entity, entityId, createdAt',
      syncState: 'id',
      conflicts: 'id, entity, entityId, createdAt'
    });
  }
}

export const db = new OneLifeDb();

export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
