import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { isDue, localTimeParts } from './reminders.ts';

Deno.test('détecte un rappel dû dans la fenêtre', () => {
  assertEquals(isDue('08:00', '08:03'), true);
  assertEquals(isDue('08:00', '08:06'), false);
});

Deno.test('calcule l’heure locale Europe/Paris', () => {
  const parts = localTimeParts('Europe/Paris', new Date('2026-12-09T07:00:00.000Z'));
  assertEquals(parts.time, '08:00');
});
