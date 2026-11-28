import React, { useEffect, useState } from 'react';
import { saveSettings, callApi } from '../db.js';
import { supabase, DEMO } from '../supabase.js';
import { pushSupport, currentSubscription, enablePush, disablePush } from '../push.js';

export default function Settings({ settings, setSettings, notify }) {
  const [form, setForm] = useState(settings);
  const [pushOn, setPushOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const support = pushSupport();

  useEffect(() => setForm(settings), [settings]);
  useEffect(() => {
    if (support.ok) currentSubscription().then((s) => setPushOn(!!s)).catch(() => {});
  }, [support.ok]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    try {
      await saveSettings(form);
      setSettings(form);
      notify('Réglages enregistrés ✓');
    } catch (err) { notify(err.message); }
  }

  async function togglePush() {
    setBusy(true);
    try {
      if (pushOn) { await disablePush(); setPushOn(false); notify('Rappels coupés sur cet appareil'); }
      else { await enablePush(); setPushOn(true); notify('Rappels activés sur cet appareil 🔔'); }
    } catch (err) { notify(err.message); }
    setBusy(false);
  }

  async function test() {
    try {
      const { sent } = await callApi('/api/push-test');
      notify(sent ? 'Notification envoyée, regarde ton téléphone !' : "Aucun appareil abonné pour l'instant");
    } catch (err) { notify(err.message); }
  }

  return (
    <div className="stack">
      <section className="card">
        <h3 className="section-title">Rappels sur ce téléphone</h3>
        {support.ok ? (
          <>
            <p className="muted">Tu reçois deux rappels par post : un pour le préparer, un juste avant l'heure de publication.</p>
            <div className="row">
              <button className={`btn ${pushOn ? '' : 'primary'}`} onClick={togglePush} disabled={busy}>
                {pushOn ? 'Désactiver les rappels' : 'Activer les rappels'}
              </button>
              {pushOn && <button className="btn ghost" onClick={test}>Envoyer un test</button>}
            </div>
          </>
        ) : (
          <p className="muted">{support.reason}</p>
        )}
      </section>

      <form className="card form" onSubmit={save}>
        <h3 className="section-title">Mon rythme</h3>
        <label>Objectif de posts par semaine
          <input type="number" min="1" max="14" value={form.weekly_goal} onChange={set('weekly_goal')} />
        </label>
        <label>Rappel de préparation (heures avant)
          <input type="number" min="1" max="168" value={form.prep_hours_before} onChange={set('prep_hours_before')} />
        </label>
        <label>Rappel de publication (minutes avant)
          <input type="number" min="0" max="240" value={form.publish_minutes_before} onChange={set('publish_minutes_before')} />
        </label>
        <label>Hashtags ajoutés à chaque nouveau post
          <textarea rows="2" value={form.default_hashtags} onChange={set('default_hashtags')} />
        </label>
        <button className="btn primary">Enregistrer</button>
      </form>

      <section className="card">
        <h3 className="section-title">Bons repères</h3>
        <ul className="tips">
          <li>2 posts par semaine, toujours les mêmes jours : la régularité compte plus que la quantité.</li>
          <li>Carrousel : la slide 1 est ta vitrine, une promesse claire en moins de 8 mots.</li>
          <li>Réel sans face caméra : capture d'écran, mains sur le clavier, texte incrusté, son tendance.</li>
          <li>Les stories restent spontanées : ton quotidien, tes envies, sans planning.</li>
        </ul>
      </section>

      {!DEMO && (
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Se déconnecter</button>
      )}
    </div>
  );
}
