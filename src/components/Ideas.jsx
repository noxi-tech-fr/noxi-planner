import React, { useState } from 'react';
import PostCard from './PostCard.jsx';
import { PILLARS, STARTER_IDEAS } from '../constants.js';

export default function Ideas({ posts, onOpen, onNew, onSave, notify, settings }) {
  const [filter, setFilter] = useState('tous');
  const [quick, setQuick] = useState('');
  const ideas = posts.filter((p) => !p.scheduled_at && (filter === 'tous' || p.pillar === filter));
  const published = posts.filter((p) => p.status === 'publie').slice(-10).reverse();

  async function addQuick(e) {
    e.preventDefault();
    if (!quick.trim()) return;
    await onSave({ id: null, title: quick.trim(), pillar: filter === 'tous' ? 'projets' : filter, format: 'carrousel', status: 'idee', scheduled_at: null, idea: '', hook: '', caption: '', hashtags: settings.default_hashtags, slides: [], script: [], notes: '' });
    setQuick('');
  }

  async function addStarters() {
    for (const s of STARTER_IDEAS) {
      await onSave({ id: null, status: 'idee', scheduled_at: null, hook: '', caption: '', hashtags: settings.default_hashtags, slides: [], script: [], notes: '', ...s });
    }
    notify(`${STARTER_IDEAS.length} idées ajoutées ✦`);
  }

  return (
    <div className="stack">
      <form className="quick-add" onSubmit={addQuick}>
        <input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Une idée qui passe ? Note-la ici…" />
        <button className="btn primary">Ajouter</button>
      </form>

      <div className="chips">
        <button className={`chip ${filter === 'tous' ? 'on' : ''}`} onClick={() => setFilter('tous')}>Toutes</button>
        {Object.entries(PILLARS).map(([k, p]) => (
          <button key={k} className={`chip ${filter === k ? 'on' : ''}`} style={{ '--c': p.color }} onClick={() => setFilter(k)}>{p.label}</button>
        ))}
      </div>

      <section>
        <h3 className="section-title">Banque d'idées ({ideas.length})</h3>
        {ideas.length ? (
          <div className="list">{ideas.map((p) => <PostCard key={p.id} post={p} onOpen={onOpen} />)}</div>
        ) : (
          <div className="empty">
            <p>Pas encore d'idées ici. Les idées sans date atterrissent dans cette liste.</p>
            {posts.length === 0 && <button className="btn" onClick={addStarters}>Ajouter 9 idées de départ</button>}
          </div>
        )}
      </section>

      {published.length > 0 && (
        <section>
          <h3 className="section-title">Derniers posts publiés</h3>
          <div className="list">{published.map((p) => <PostCard key={p.id} post={p} onOpen={onOpen} />)}</div>
        </section>
      )}
    </div>
  );
}
