import { supabase } from './supabaseClient';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; i += 1) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

export async function enablePushReminders(vapidPublicKey: string): Promise<void> {
  if (!supabase) throw new Error('Supabase n’est pas encore configuré.');
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    throw new Error('Les rappels Web Push ne sont pas disponibles dans ce navigateur.');
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Notifications refusées. One Life affichera des rappels dans l’application.');

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
  });
  const json = subscription.toJSON();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error('Connectez-vous avant d’activer les rappels.');

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userData.user.id,
      endpoint: json.endpoint,
      p256dh: json.keys?.p256dh,
      auth: json.keys?.auth,
      user_agent: navigator.userAgent,
      is_active: true,
      last_seen_at: new Date().toISOString()
    },
    { onConflict: 'user_id,endpoint' }
  );
  if (error) throw error;
}
