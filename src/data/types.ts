export type Domain = 'sante' | 'travail' | 'argent' | 'relations' | 'esprit' | 'maison';
export type Effort = 'facile' | 'moyen' | 'important';
export type ActionStatus = 'a_faire' | 'faite' | 'reportee' | 'archivee';
export type Theme = 'clair' | 'sombre' | 'systeme';
export type SyncEntity = 'profile' | 'goal' | 'action' | 'review';
export type SyncOperation = 'create' | 'update' | 'archive' | 'restore' | 'complete' | 'postpone';

export interface Profile {
  id: string;
  displayName: string;
  priorityDomain: Domain;
  timezone: string;
  morningReminderTime: string;
  eveningReminderTime: string;
  theme: Theme;
  version: number;
  updatedAt: string;
}

export interface Goal {
  id: string;
  title: string;
  domain: Domain;
  startDate: string;
  endDate: string;
  status: 'actif' | 'termine' | 'archive';
  version: number;
  updatedAt: string;
  archivedAt?: string;
}

export interface OneAction {
  id: string;
  goalId?: string;
  title: string;
  note?: string;
  domain: Domain;
  scheduledDate: string;
  durationMinutes: 5 | 15 | 30 | 60;
  effort: Effort;
  isPrimary: boolean;
  status: ActionStatus;
  completedAt?: string;
  postponedReason?: string;
  version: number;
  updatedAt: string;
  archivedAt?: string;
}

export interface DailyReview {
  id: string;
  reviewDate: string;
  actionDone: boolean;
  energyScore: 1 | 2 | 3 | 4 | 5;
  moodScore: 1 | 2 | 3 | 4 | 5;
  note?: string;
  nextActionId?: string;
  version: number;
  updatedAt: string;
}

export interface SyncOp {
  opId: string;
  entity: SyncEntity;
  entityId: string;
  operation: SyncOperation;
  payload: unknown;
  baseVersion: number;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

export interface SyncState {
  id: 'main';
  lastPulledAt?: string;
  lastSyncedAt?: string;
  status: 'local' | 'pending' | 'syncing' | 'synced' | 'conflict' | 'error';
  message?: string;
}

export interface ConflictCopy {
  id: string;
  entity: SyncEntity;
  entityId: string;
  localPayload: unknown;
  serverPayload: unknown;
  createdAt: string;
}

export interface OneLifeState {
  profile?: Profile;
  goal?: Goal;
  actions: OneAction[];
  reviews: DailyReview[];
  outbox: SyncOp[];
  syncState: SyncState;
  conflicts: ConflictCopy[];
}

export interface OneLifeExport {
  app: 'ONE LIFE';
  version: 1;
  exportedAt: string;
  profile?: Profile;
  goal?: Goal;
  actions: OneAction[];
  reviews: DailyReview[];
}
