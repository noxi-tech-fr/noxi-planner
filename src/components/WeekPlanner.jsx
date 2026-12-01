import React, { useMemo, useState } from 'react';
import { PILLARS, FORMATS } from '../constants.js';
import { DEMO } from '../supabase.js';
import { callApi } from '../db.js';
import { buildPlanContext, fallbackPlan } from '../planner.js';

const fmtDay = (key) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(`${key}T12:00`));

// Carte « Planifier ma semaine » : le code calcule, l'IA propose, Justine coche et valide.
export default function WeekPlanner({ posts, settings, onSave, notify }) {
  const ctx = useMemo(() => buildPlanContext(posts, settings), [posts, settings]);
  const [busy, setBusy] = useState(false);
  const [proposal, setProposal] = useState(null);
  const [checked, setChecked] = useState({});
  const byId = useMemo(() => Object.fromEntries(posts.map((p) => [p.id, p])), [posts]);

  async function propose() {
    setBusy(true);
    try {
      const r = DEMO ? { ...fallbackPlan(ctx), source: 'demo' } : await callApi('/api/plan', { context: ctx });
      setProposal(r);
      setChecked(Object.fromEntries(r.plan.map((x) => [x.id, true])));
      if (r.warning) notify(r.warning);
    } catch (err) { notify(err.message); }
    setBusy(false);
  }

  async function accept() {
    const items = proposal.plan.filter((x) => checked[x.id] && byId[x.id]);
    setBusy(true);
    try {
      for (const x of items) {
        const post = byId[x.id];
        const notes = x.angle ? [post.notes, `Angle proposé : ${x.angle}`].filter(Boolean).join('\n') : post.notes;
        await onSave({ ...post, scheduled_at: new Date(`${x.day}T${x.time}`).toISOString(), notes });
      }
      notify(`${items.length} post${items.length > 1 ? 's' : ''} ajouté${items.length > 1 ? 's' : ''} au calendrier ✦`);
      setProposal(null);
    } catch (err) { notify(`Erreur : ${err.message}`); }
    setBusy(false);
  }

  const nbChecked = proposal ? proposal.plan.filter((x) => checked[x.id]).length : 0;

  return (
    <section className="card planner">
      <div className="row-between">
        <h3 className="section-title">Planifier ma semaine</h3>
        <span className="muted small">{ctx.freeDays.length} jour{ctx.freeDays.length > 1 ? 's' : ''} libre{ctx.freeDays.length > 1 ? 's' : ''} · {ctx.ideas.length} idée{ctx.ideas.length > 1 ? 's' : ''}</span>
      </div>

      {!proposal && (
        ctx.need > 0 ? (
          <>
            <p className="muted small planner-intro">
              Il manque <strong>{ctx.need}</strong> post{ctx.need > 1 ? 's' : ''} sur les 7 prochains jours.
              Pilier le moins présent : <strong>{PILLARS[ctx.pillarOrder[0]].label}</strong>.
            </p>
            <button className="btn ai" onClick={propose} disabled={busy}>{busy ? 'L’IA compose ta semaine…' : '✨ Proposer un planning avec l’IA'}</button>
          </>
        ) : (
          <p className="muted small planner-intro">
            {ctx.ideas.length === 0 ? 'Ajoute des idées dans l’onglet Idées : l’IA piochera dedans.' : 'Les 7 prochains jours sont couverts. Rien à ajouter ✓'}
          </p>
        )
      )}

      {proposal && (
        <div className="stack planner-result">
          {proposal.summary && <p className="planner-summary">{proposal.summary}</p>}
          <div className="list">
            {proposal.plan.map((x) => {
              const post = byId[x.id];
              if (!post) return null;
              const pillar = PILLARS[post.pillar];
              return (
                <label key={x.id} className={`plan-item ${checked[x.id] ? 'on' : ''}`} style={{ '--c': pillar?.color }}>
                  <input type="checkbox" checked={!!checked[x.id]} onChange={(e) => setChecked((c) => ({ ...c, [x.id]: e.target.checked }))} />
                  <span className="plan-body">
                    <span className="plan-when">{fmtDay(x.day)} · {x.time}</span>
                    <span className="plan-title">{FORMATS[post.format]?.icon} {post.title}</span>
                    <span className="plan-meta"><span className="pill" style={{ '--c': pillar?.color }}>{pillar?.label}</span>{x.why}</span>
                    {x.angle && <span className="plan-angle">« {x.angle} »</span>}
                  </span>
                </label>
              );
            })}
          </div>
          <p className="hint">{proposal.source === 'ia' ? 'Proposé par Gemini à partir des chiffres calculés par l’appli. Rien n’est enregistré tant que tu ne valides pas.' : proposal.source === 'demo' ? 'Mode démo : exemple calculé par le code, sans IA.' : 'Calculé par le code (IA indisponible).'}</p>
          <div className="row">
            <button className="btn primary" onClick={accept} disabled={busy || nbChecked === 0}>Valider {nbChecked} post{nbChecked > 1 ? 's' : ''}</button>
            <button className="btn ghost" onClick={propose} disabled={busy}>Autre proposition</button>
            <button className="btn ghost" onClick={() => setProposal(null)} disabled={busy}>Annuler</button>
          </div>
        </div>
      )}
    </section>
  );
}
