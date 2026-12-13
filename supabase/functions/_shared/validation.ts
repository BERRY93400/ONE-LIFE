export type OneActionOperation = 'sync_push' | 'sync_pull' | 'complete_action' | 'postpone_action' | 'suggest_next_action' | 'export_account';

export interface OneActionRequest {
  operation: OneActionOperation;
  payload: Record<string, unknown>;
}

const operations = new Set<OneActionOperation>(['sync_push', 'sync_pull', 'complete_action', 'postpone_action', 'suggest_next_action', 'export_account']);
const domains = new Set(['sante', 'travail', 'argent', 'relations', 'esprit', 'maison']);
const efforts = new Set(['facile', 'moyen', 'important']);
const durations = new Set([5, 15, 30, 60]);
const entities = new Set(['profile', 'goal', 'action', 'review']);
const syncOperations = new Set(['create', 'update', 'archive', 'restore', 'complete', 'postpone']);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function cleanString(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.trim();
  return cleaned.length <= maxLength ? cleaned : undefined;
}

export function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function parseOneActionRequest(req: Request): Promise<{ ok: true; value: OneActionRequest } | { ok: false; message: string }> {
  const contentLength = Number(req.headers.get('Content-Length') ?? '0');
  if (contentLength > 128_000) return { ok: false, message: 'Requête trop volumineuse' };
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { ok: false, message: 'JSON invalide' };
  }
  if (!isRecord(body)) return { ok: false, message: 'Corps de requête invalide' };
  const operation = body.operation;
  if (typeof operation !== 'string' || !operations.has(operation as OneActionOperation)) {
    return { ok: false, message: 'Opération inconnue' };
  }
  const payload = isRecord(body.payload) ? body.payload : {};
  return { ok: true, value: { operation: operation as OneActionOperation, payload } };
}

export interface SyncOpInput {
  opId: string;
  entity: 'profile' | 'goal' | 'action' | 'review';
  entityId: string;
  operation: 'create' | 'update' | 'archive' | 'restore' | 'complete' | 'postpone';
  payload: Record<string, unknown>;
  baseVersion: number;
}

export function parseSyncOps(payload: Record<string, unknown>): SyncOpInput[] | null {
  if (!Array.isArray(payload.ops) || payload.ops.length > 50) return null;
  const ops: SyncOpInput[] = [];
  for (const raw of payload.ops) {
    if (!isRecord(raw)) return null;
    const opId = cleanString(raw.opId, 120);
    const entityId = cleanString(raw.entityId, 160);
    if (!opId || !entityId) return null;
    if (typeof raw.entity !== 'string' || !entities.has(raw.entity)) return null;
    if (typeof raw.operation !== 'string' || !syncOperations.has(raw.operation)) return null;
    if (!isRecord(raw.payload)) return null;
    const baseVersion = typeof raw.baseVersion === 'number' && Number.isInteger(raw.baseVersion) && raw.baseVersion >= 0 ? raw.baseVersion : null;
    if (baseVersion === null) return null;
    if (!validateEntityPayload(raw.entity, raw.payload)) return null;
    ops.push({ opId, entity: raw.entity as SyncOpInput['entity'], entityId, operation: raw.operation as SyncOpInput['operation'], payload: raw.payload, baseVersion });
  }
  return ops;
}

export function validateEntityPayload(entity: string, payload: Record<string, unknown>): boolean {
  if (entity === 'profile') {
    return Boolean(cleanString(payload.displayName, 80)) && typeof payload.priorityDomain === 'string' && domains.has(payload.priorityDomain);
  }
  if (entity === 'goal') {
    return Boolean(cleanString(payload.title, 160)) && typeof payload.domain === 'string' && domains.has(payload.domain) && isDateKey(payload.startDate) && isDateKey(payload.endDate);
  }
  if (entity === 'action') {
    return Boolean(cleanString(payload.title, 120))
      && typeof payload.domain === 'string' && domains.has(payload.domain)
      && isDateKey(payload.scheduledDate)
      && typeof payload.durationMinutes === 'number' && durations.has(payload.durationMinutes)
      && typeof payload.effort === 'string' && efforts.has(payload.effort)
      && (payload.note === undefined || cleanString(payload.note, 500) !== undefined);
  }
  if (entity === 'review') {
    return isDateKey(payload.reviewDate)
      && typeof payload.actionDone === 'boolean'
      && typeof payload.energyScore === 'number' && payload.energyScore >= 1 && payload.energyScore <= 5
      && typeof payload.moodScore === 'number' && payload.moodScore >= 1 && payload.moodScore <= 5
      && (payload.note === undefined || cleanString(payload.note, 500) !== undefined);
  }
  return false;
}
