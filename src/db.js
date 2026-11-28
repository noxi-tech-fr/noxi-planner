// Couche de données : Supabase en vrai, localStorage en mode démo.
import { supabase, DEMO } from './supabase.js';
import { DEFAULT_SETTINGS } from './constants.js';

const LS_POSTS = 'noxi-demo-posts';
const LS_SETTINGS = 'noxi-demo-settings';
const FIELDS = ['title', 'pillar', 'format', 'status', 'scheduled_at', 'idea', 'hook', 'caption', 'hashtags', 'slides', 'script', 'notes'];

function lsGet(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage indisponible */ }
}
const pick = (post) => Object.fromEntries(FIELDS.map((f) => [f, post[f]]));

export async function listPosts() {
  if (DEMO) return lsGet(LS_POSTS, []);
  const { data, error } = await supabase.from('posts').select('*').order('scheduled_at', { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data;
}

export async function savePost(post) {
  const row = pick(post);
  if (DEMO) {
    const all = lsGet(LS_POSTS, []);
    const now = new Date().toISOString();
    let saved;
    if (post.id) {
      saved = { ...all.find((p) => p.id === post.id), ...row, updated_at: now };
      lsSet(LS_POSTS, all.map((p) => (p.id === post.id ? saved : p)));
    } else {
      saved = { ...row, id: crypto.randomUUID(), created_at: now, updated_at: now };
      lsSet(LS_POSTS, [...all, saved]);
    }
    return saved;
  }
  const q = post.id
    ? supabase.from('posts').update(row).eq('id', post.id)
    : supabase.from('posts').insert(row);
  const { data, error } = await q.select().single();
  if (error) throw error;
  return data;
}

export async function deletePost(id) {
  if (DEMO) return lsSet(LS_POSTS, lsGet(LS_POSTS, []).filter((p) => p.id !== id));
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
}

export async function getSettings() {
  if (DEMO) return { ...DEFAULT_SETTINGS, ...lsGet(LS_SETTINGS, {}) };
  const { data, error } = await supabase.from('settings').select('*').maybeSingle();
  if (error) throw error;
  return { ...DEFAULT_SETTINGS, ...(data || {}) };
}

export async function saveSettings(s) {
  const row = {
    prep_hours_before: Number(s.prep_hours_before),
    publish_minutes_before: Number(s.publish_minutes_before),
    weekly_goal: Number(s.weekly_goal),
    default_hashtags: s.default_hashtags
  };
  if (DEMO) return lsSet(LS_SETTINGS, row);
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from('settings').upsert({ user_id: user.id, ...row, updated_at: new Date().toISOString() });
  if (error) throw error;
}

// Appelle une fonction Vercel avec le jeton de connexion.
export async function callApi(path, body) {
  if (DEMO) throw new Error("En mode démo, l'IA et les notifications ne sont pas branchées. Configure Supabase et Vercel d'abord.");
  const { data: { session } } = await supabase.auth.getSession();
  const r = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${session?.access_token}` },
    body: JSON.stringify(body || {})
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json.error || `Erreur ${r.status}`);
  return json;
}
