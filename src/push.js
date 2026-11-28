// Abonnement aux notifications push sur cet appareil.
import { supabase, DEMO } from './supabase.js';

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function pushSupport() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (ios && !standalone) return { ok: false, reason: "Sur iPhone, ajoute d'abord l'appli à l'écran d'accueil (Partager > Sur l'écran d'accueil), puis ouvre-la depuis l'icône." };
    return { ok: false, reason: 'Ce navigateur ne gère pas les notifications push.' };
  }
  if (DEMO) return { ok: false, reason: 'Mode démo : branche Supabase et les clés VAPID pour activer les rappels.' };
  if (!VAPID) return { ok: false, reason: 'La variable VITE_VAPID_PUBLIC_KEY manque sur Vercel.' };
  return { ok: true };
}

export async function currentSubscription() {
  if (!('serviceWorker' in navigator)) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export async function enablePush() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error("Notifications refusées. Autorise-les dans les réglages du navigateur pour cette appli.");
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID) }));
  const json = sub.toJSON();
  const { error } = await supabase.from('push_subscriptions').upsert(
    { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth, device: navigator.userAgent.slice(0, 200) },
    { onConflict: 'endpoint' }
  );
  if (error) throw error;
  return sub;
}

export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}
