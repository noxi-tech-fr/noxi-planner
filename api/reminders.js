// Appelée toutes les 15 min par GitHub Actions (et 1 fois par jour par le cron Vercel en secours).
// Envoie deux rappels par post : « prépare-le » (X h avant) et « publie-le » (X min avant).
import { adminClient, notifyUser } from './_lib.js';

const FORMAT_LABEL = { carrousel: 'carrousel', reel: 'réel', photo: 'post photo' };

function parisTime(date) {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris', weekday: 'long', hour: '2-digit', minute: '2-digit'
  }).format(date);
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Accès refusé' });
  }

  const db = adminClient();
  const now = new Date();
  const horizon = new Date(now.getTime() + 8 * 24 * 3600 * 1000);
  const tooLate = new Date(now.getTime() - 2 * 3600 * 1000);

  const { data: posts, error } = await db
    .from('posts')
    .select('*')
    .not('scheduled_at', 'is', null)
    .neq('status', 'publie')
    .or('reminded_prep.eq.false,reminded_publish.eq.false')
    .gte('scheduled_at', tooLate.toISOString())
    .lte('scheduled_at', horizon.toISOString());
  if (error) return res.status(500).json({ error: error.message });

  const settingsCache = new Map();
  async function settingsFor(userId) {
    if (!settingsCache.has(userId)) {
      const { data } = await db.from('settings').select('*').eq('user_id', userId).maybeSingle();
      settingsCache.set(userId, { prep_hours_before: 24, publish_minutes_before: 30, ...(data || {}) });
    }
    return settingsCache.get(userId);
  }

  const report = [];
  for (const p of posts || []) {
    const s = await settingsFor(p.user_id);
    const at = new Date(p.scheduled_at);
    const prepAt = new Date(at.getTime() - s.prep_hours_before * 3600 * 1000);
    const publishAt = new Date(at.getTime() - s.publish_minutes_before * 60 * 1000);
    const label = FORMAT_LABEL[p.format] || 'post';
    const name = p.title || 'sans titre';
    const update = {};

    if (!p.reminded_prep && now >= prepAt && now < publishAt) {
      if (p.status !== 'pret') {
        await notifyUser(db, p.user_id, {
          title: `À préparer : ton ${label}`,
          body: `« ${name} » est prévu ${parisTime(at)}. Il est encore en statut « ${p.status === 'idee' ? 'idée' : 'en cours'} ».`,
          url: `/?post=${p.id}`
        });
        report.push({ id: p.id, sent: 'prep' });
      }
      update.reminded_prep = true;
    }

    if (!p.reminded_publish && now >= publishAt) {
      await notifyUser(db, p.user_id, {
        title: `C'est bientôt l'heure de publier 📲`,
        body: `Ton ${label} « ${name} » est prévu ${parisTime(at)}. Ouvre la fiche pour copier la légende.`,
        url: `/?post=${p.id}`
      });
      update.reminded_publish = true;
      update.reminded_prep = true;
      report.push({ id: p.id, sent: 'publish' });
    }

    if (Object.keys(update).length) await db.from('posts').update(update).eq('id', p.id);
  }

  res.status(200).json({ checked: posts?.length || 0, report });
}
