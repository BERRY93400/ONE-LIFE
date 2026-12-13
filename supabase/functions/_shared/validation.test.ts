import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { parseSyncOps, validateEntityPayload } from './validation.ts';
import { handleOptions } from './cors.ts';

Deno.test('valide une action correcte', () => {
  assertEquals(validateEntityPayload('action', {
    title: 'Marcher',
    domain: 'sante',
    scheduledDate: '2026-12-09',
    durationMinutes: 15,
    effort: 'facile'
  }), true);
});

Deno.test('refuse une durée invalide', () => {
  assertEquals(validateEntityPayload('action', {
    title: 'Marcher',
    domain: 'sante',
    scheduledDate: '2026-12-09',
    durationMinutes: 7,
    effort: 'facile'
  }), false);
});

Deno.test('parse un lot de synchronisation', () => {
  const ops = parseSyncOps({ ops: [{ opId: 'op_1', entity: 'review', entityId: 'review_1', operation: 'create', baseVersion: 0, payload: { reviewDate: '2026-12-09', actionDone: true, energyScore: 4, moodScore: 4 } }] });
  assertEquals(ops?.length, 1);
});

Deno.test('refuse une origine CORS inconnue', async () => {
  const response = handleOptions(new Request('https://example.test/functions/v1/one-action', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }));
  assertEquals(response?.status, 403);
  await response?.text();
});
