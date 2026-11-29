// Helpers partagés par les fonctions Vercel (le préfixe _ évite que Vercel en fasse une route).
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

export function adminClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant');
  return createClient(url, key, { auth: { persistSession: false } });
}

// Vérifie le jeton Supabase envoyé par l'appli et renvoie l'utilisateur, ou null.
export async function getUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  const { data, error } = await adminClient().auth.getUser(token);
  if (error) return null;
  return data.user;
}

let vapidReady = false;
function setupVapid() {
  if (vapidReady) return;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) throw new Error('Clés VAPID manquantes');
  webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:contact@noxitech.fr', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  vapidReady = true;
}

// Copie le rappel dans le salon Discord #noxi-planner (facultatif : DISCORD_WEBHOOK_URL).
async function notifyDiscord(payload) {
  const hook = process.env.DISCORD_WEBHOOK_URL;
  if (!hook) return false;
  const base = process.env.APP_URL || '';
  try {
    const r = await fetch(hook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'Noxi · Planner',
        embeds: [{
          title: payload.title,
          description: payload.body,
          url: base ? `${base}${payload.url || '/'}` : undefined,
          color: 0x9b2342
        }]
      })
    });
    return r.ok;
  } catch (err) {
    console.error('discord error', err.message);
    return false;
  }
}

// Envoie une notification à tous les appareils d'un compte (et sur Discord si configuré).
// Supprime les abonnements push expirés.
export async function notifyUser(db, userId, payload) {
  const discord = await notifyDiscord(payload);
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return discord ? 1 : 0;
  setupVapid();
  const { data: subs, error } = await db.from('push_subscriptions').select('*').eq('user_id', userId);
  if (error) throw error;
  let sent = 0;
  for (const s of subs || []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload),
        { TTL: 60 * 60 * 6 }
      );
      sent++;
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) {
        await db.from('push_subscriptions').delete().eq('id', s.id);
      } else {
        console.error('push error', err.statusCode, err.body);
      }
    }
  }
  return sent + (discord ? 1 : 0);
}

export function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}
