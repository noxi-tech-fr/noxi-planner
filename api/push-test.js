import { adminClient, getUser, notifyUser } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: 'Non connectée' });
  try {
    const sent = await notifyUser(adminClient(), user.id, {
      title: 'Noxi Planner ✨',
      body: 'Les rappels fonctionnent sur cet appareil. À toi de briller !',
      url: '/'
    });
    res.status(200).json({ sent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
