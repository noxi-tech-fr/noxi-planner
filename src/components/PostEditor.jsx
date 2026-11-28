import React, { useEffect, useState } from 'react';
import { PILLARS, FORMATS, STATUSES } from '../constants.js';
import { toLocalInput, fromLocalInput } from '../dates.js';
import { callApi } from '../db.js';

const CAPTION_MAX = 2200;
const countTags = (s) => (s.match(/#[\p{L}\p{N}_]+/gu) || []).length;

async function copy(text, notify, what) {
  try { await navigator.clipboard.writeText(text); notify(`${what} copié${what.endsWith('s') ? 's' : ''} ✓`); }
  catch { notify('Copie impossible, sélectionne le texte à la main'); }
}

function Chips({ options, value, onChange }) {
  return (
    <div className="chips">
      {Object.entries(options).map(([k, o]) => (
        <button type="button" key={k} className={`chip ${value === k ? 'on' : ''}`} style={{ '--c': o.color || '#6D1A36' }} onClick={() => onChange(k)}>
          {o.icon ? `${o.icon} ` : ''}{o.label}
        </button>
      ))}
    </div>
  );
}

function ListEditor({ items, onChange, fields, addLabel, numberLabel }) {
  const update = (i, k, v) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const copyItems = [...items];
    [copyItems[i], copyItems[j]] = [copyItems[j], copyItems[i]];
    onChange(copyItems);
  };
  return (
    <div className="list-editor">
      {items.map((it, i) => (
        <div key={i} className="list-item">
          <div className="list-item-head">
            <strong>{numberLabel} {i + 1}</strong>
            <span>
              <button type="button" className="icon-btn" onClick={() => move(i, -1)} aria-label="Monter">↑</button>
              <button type="button" className="icon-btn" onClick={() => move(i, 1)} aria-label="Descendre">↓</button>
              <button type="button" className="icon-btn" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Supprimer">✕</button>
            </span>
          </div>
          {fields.map((f) =>
            f.type === 'number' ? (
              <label key={f.key} className="inline">{f.label}
                <input type="number" min="1" max="60" value={it[f.key] ?? ''} onChange={(e) => update(i, f.key, Number(e.target.value))} />
              </label>
            ) : (
              <textarea key={f.key} rows={f.rows || 2} placeholder={f.label} value={it[f.key] || ''} onChange={(e) => update(i, f.key, e.target.value)} />
            )
          )}
        </div>
      ))}
      <button type="button" className="btn ghost small" onClick={() => onChange([...items, {}])}>{addLabel}</button>
    </div>
  );
}

export default function PostEditor({ post, onClose, onSave, onDelete, notify }) {
  const [p, setP] = useState(post);
  const [saving, setSaving] = useState(false);
  const [ai, setAi] = useState('');
  const set = (k, v) => setP((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  async function save(close = true, extra = {}) {
    setSaving(true);
    try {
      const saved = await onSave({ ...p, ...extra });
      setP(saved);
      if (close) onClose();
    } catch (err) { notify(`Erreur : ${err.message}`); }
    setSaving(false);
  }

  async function generate(mode) {
    setAi(mode);
    try {
      const r = await callApi('/api/ai', { mode, format: p.format, pillar: p.pillar, title: p.title, idea: p.idea, caption: p.caption });
      setP((x) => ({
        ...x,
        hook: r.hook ?? x.hook,
        caption: r.caption ?? x.caption,
        hashtags: r.hashtags ?? x.hashtags,
        slides: Array.isArray(r.slides) ? r.slides : x.slides,
        script: Array.isArray(r.script) ? r.script : x.script,
        notes: r.audio ? `${x.notes ? `${x.notes}\n` : ''}Son conseillé : ${r.audio}` : x.notes,
        status: x.status === 'idee' ? 'en_cours' : x.status
      }));
      notify('Proposition de l’IA ajoutée ✨ Relis et ajuste !');
    } catch (err) { notify(err.message); }
    setAi('');
  }

  const fullCaption = [p.caption, p.hashtags].filter(Boolean).join('\n\n');
  const totalDuration = (p.script || []).reduce((s, x) => s + (Number(x.duration) || 0), 0);

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Fiche du post">
        <header className="modal-head">
          <button className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button>
          <strong>{post.id ? 'Modifier le post' : 'Nouveau post'}</strong>
          <button className="btn primary small" onClick={() => save(true)} disabled={saving}>{saving ? '…' : 'Enregistrer'}</button>
        </header>

        <div className="modal-body form">
          <input className="title-input" placeholder="Titre du post (pour toi)" value={p.title} onChange={(e) => set('title', e.target.value)} />

          <div className="field"><span className="label">Pilier</span><Chips options={PILLARS} value={p.pillar} onChange={(v) => set('pillar', v)} /><p className="hint">{PILLARS[p.pillar].hint}</p></div>
          <div className="field"><span className="label">Format</span><Chips options={FORMATS} value={p.format} onChange={(v) => set('format', v)} /><p className="hint">{FORMATS[p.format].hint}</p></div>
          <div className="field"><span className="label">Statut</span><Chips options={STATUSES} value={p.status} onChange={(v) => set('status', v)} /></div>

          <label>Date et heure de publication
            <div className="row">
              <input type="datetime-local" value={toLocalInput(p.scheduled_at)} onChange={(e) => set('scheduled_at', fromLocalInput(e.target.value))} />
              {p.scheduled_at && <button type="button" className="btn ghost small" onClick={() => set('scheduled_at', null)}>Retirer</button>}
            </div>
            <span className="hint">Sans date, le post reste dans ta banque d'idées.</span>
          </label>

          <label>Ton idée en vrac
            <textarea rows="3" value={p.idea} onChange={(e) => set('idea', e.target.value)} placeholder="Ce que tu veux montrer, raconter, expliquer…" />
          </label>

          <div className="ai-box">
            <button type="button" className="btn ai" onClick={() => generate('full')} disabled={!!ai}>
              {ai === 'full' ? 'L’IA réfléchit…' : `✨ Préparer le ${FORMATS[p.format].label.toLowerCase()} avec l'IA`}
            </button>
            <p className="hint">Accroche, {p.format === 'carrousel' ? 'slides' : p.format === 'reel' ? 'plans à filmer' : 'légende'}, légende et hashtags. Ça remplace le contenu actuel de ces champs.</p>
          </div>

          <label>Accroche {p.format === 'carrousel' ? '(slide 1)' : p.format === 'reel' ? '(texte des 2 premières secondes)' : '(première ligne)'}
            <input value={p.hook} onChange={(e) => set('hook', e.target.value)} />
          </label>

          {p.format === 'carrousel' && (
            <div className="field">
              <span className="label">Slides ({(p.slides || []).length})</span>
              <ListEditor items={p.slides || []} onChange={(v) => set('slides', v)} numberLabel="Slide" addLabel="+ Ajouter une slide"
                fields={[{ key: 'title', label: 'Titre de la slide', rows: 1 }, { key: 'text', label: 'Texte de la slide' }]} />
            </div>
          )}

          {p.format === 'reel' && (
            <div className="field">
              <span className="label">Plans à filmer ({(p.script || []).length} plans · {totalDuration} s)</span>
              <ListEditor items={p.script || []} onChange={(v) => set('script', v)} numberLabel="Plan" addLabel="+ Ajouter un plan"
                fields={[{ key: 'shot', label: "Ce qu'on voit (capture d'écran, mains, setup…)" }, { key: 'text', label: 'Texte incrusté', rows: 1 }, { key: 'duration', label: 'Durée (s)', type: 'number' }]} />
            </div>
          )}

          <label>
            <span className="row-between"><span>Légende</span><span className={`counter ${p.caption.length > CAPTION_MAX ? 'over' : ''}`}>{p.caption.length}/{CAPTION_MAX}</span></span>
            <textarea rows="7" value={p.caption} onChange={(e) => set('caption', e.target.value)} />
          </label>
          <div className="row">
            <button type="button" className="btn ghost small" onClick={() => generate('caption')} disabled={!!ai}>{ai === 'caption' ? '…' : '✨ Améliorer la légende'}</button>
            <button type="button" className="btn ghost small" onClick={() => copy(p.caption, notify, 'Légende')}>Copier</button>
          </div>

          <label>
            <span className="row-between"><span>Hashtags</span><span className={`counter ${countTags(p.hashtags) > 30 ? 'over' : ''}`}>{countTags(p.hashtags)}/30</span></span>
            <textarea rows="3" value={p.hashtags} onChange={(e) => set('hashtags', e.target.value)} />
          </label>
          <div className="row">
            <button type="button" className="btn ghost small" onClick={() => generate('hashtags')} disabled={!!ai}>{ai === 'hashtags' ? '…' : '✨ Proposer des hashtags'}</button>
            <button type="button" className="btn ghost small" onClick={() => copy(p.hashtags, notify, 'Hashtags')}>Copier</button>
          </div>

          <button type="button" className="btn copy-all" onClick={() => copy(fullCaption, notify, 'Texte')}>📋 Copier légende + hashtags pour Instagram</button>

          <label>Notes (son, musique, visuels à préparer…)
            <textarea rows="3" value={p.notes} onChange={(e) => set('notes', e.target.value)} />
          </label>

          <div className="row-between footer-actions">
            {post.id ? <button type="button" className="btn danger ghost" onClick={() => confirmDelete(post.id)}>Supprimer</button> : <span />}
            {p.status !== 'publie' && (
              <button type="button" className="btn" onClick={() => save(true, { status: 'publie' })} disabled={saving}>Marquer comme publié ✓</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  function confirmDelete(id) {
    if (p._confirmDelete) return onDelete(id);
    setP((x) => ({ ...x, _confirmDelete: true }));
    notify('Appuie encore une fois sur « Supprimer » pour confirmer');
  }
}
