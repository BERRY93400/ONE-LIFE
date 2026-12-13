import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { parseOneActionRequest } from '../_shared/validation.ts';

Deno.test('parse une opération valide', async () => {
  const req = new Request('https://example.test/functions/v1/one-action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation: 'sync_pull', payload: {} })
  });
  const parsed = await parseOneActionRequest(req);
  assertEquals(parsed.ok, true);
});

Deno.test('refuse une opération inconnue', async () => {
  const req = new Request('https://example.test/functions/v1/one-action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation: 'delete_everything', payload: {} })
  });
  const parsed = await parseOneActionRequest(req);
  assertEquals(parsed.ok, false);
});
