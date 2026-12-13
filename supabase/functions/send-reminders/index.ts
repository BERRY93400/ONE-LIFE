import webpush from 'npm:web-push@3.6.7';
import { jsonError, jsonOk } from '../_shared/errors.ts';
import { isDue, localTimeParts } from '../_shared/reminders.ts';
import { createServiceClient } from '../_shared/supabase.ts';

interface ProfileRow {
  id: string;
  timezone: string;
  morning_reminder_time: string;
  evening_reminder_time: string;
}

interface SubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

async function sendToSubscription(supabase: ReturnType<typeof createServiceClient>, subscription: SubscriptionRow, payload: string): Promise<'sent' | 'inactive' | 'failed'> {
  try {
    await webpush.sendNotification({
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.p256dh, auth: subscription.auth }
    }, payload);
    await supabase.from('push_subscriptions').update({ last_seen_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', subscription.id);
    return 'sent';
  } catch (error) {
    const statusCode = typeof error === 'object' && error !== null && 'statusCode' in error ? Number((error as { statusCode?: number }).statusCode) : 0;
    if (statusCode === 404 || statusCode === 410) {
      await supabase.from('push_subscriptions').update({ is_active: false, updated_at: new Date().toISOString() }).eq('id', subscription.id);
      return 'inactive';
    }
    console.error('send-reminders delivery failed', statusCode || 'unknown');
    return 'failed';
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonError(req, 405, 'Méthode non autorisée');
  const cronSecret = Deno.env.get('REMINDERS_CRON_SECRET');
  if (cronSecret && req.headers.get('x-one-life-cron-secret') !== cronSecret) {
    return jsonError(req, 401, 'Appel non autorisé');
  }
  const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY');
  const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY');
  const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:one-life@example.invalid';
  if (!vapidPublic || !vapidPrivate) return jsonError(req, 500, 'Clés Web Push manquantes');
  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  try {
    const supabase = createServiceClient();
    const { data: profiles, error } = await supabase.from('profiles').select('id,timezone,morning_reminder_time,evening_reminder_time');
    if (error) throw error;

    let sent = 0;
    let inactive = 0;
    let failed = 0;

    for (const profile of (profiles ?? []) as ProfileRow[]) {
      const local = localTimeParts(profile.timezone || 'Europe/Paris');
      const morningDue = isDue(profile.morning_reminder_time, local.time);
      const eveningDue = isDue(profile.evening_reminder_time, local.time);
      if (!morningDue && !eveningDue) continue;

      const { data: subscriptions } = await supabase
        .from('push_subscriptions')
        .select('id,user_id,endpoint,p256dh,auth')
        .eq('user_id', profile.id)
        .eq('is_active', true);

      const payload = JSON.stringify(morningDue
        ? { title: 'One Life', body: 'Choisissez votre action claire pour aujourd’hui.', url: '/', tag: `morning-${local.date}` }
        : { title: 'One Life', body: 'Prenez une minute pour votre bilan du soir.', url: '/', tag: `evening-${local.date}` });

      for (const subscription of (subscriptions ?? []) as SubscriptionRow[]) {
        const result = await sendToSubscription(supabase, subscription, payload);
        if (result === 'sent') sent += 1;
        if (result === 'inactive') inactive += 1;
        if (result === 'failed') failed += 1;
      }
    }

    return jsonOk(req, { sent, inactive, failed });
  } catch (error) {
    console.error('send-reminders error', error instanceof Error ? error.message : 'unknown');
    return jsonError(req, 500, 'Envoi des rappels impossible');
  }
});
