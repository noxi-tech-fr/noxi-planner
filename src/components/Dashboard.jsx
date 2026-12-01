import React from 'react';
import PostCard from './PostCard.jsx';
import WeekPlanner from './WeekPlanner.jsx';
import { PILLARS } from '../constants.js';
import { startOfWeek, addDays, fmtDay } from '../dates.js';

export default function Dashboard({ posts, settings, onOpen, onNew, onSave, notify }) {
  const now = new Date();
  const weekStart = startOfWeek(now);
  const weekEnd = addDays(weekStart, 7);
  const inWeek = posts.filter((p) => p.scheduled_at && new Date(p.scheduled_at) >= weekStart && new Date(p.scheduled_at) < weekEnd);
  const goal = settings.weekly_goal || 2;
  const planned = inWeek.length;
  const published = inWeek.filter((p) => p.status === 'publie').length;

  const upcoming = posts.filter((p) => p.scheduled_at && new Date(p.scheduled_at) >= now && p.status !== 'publie').slice(0, 6);
  const late = posts.filter((p) => p.scheduled_at && new Date(p.scheduled_at) < now && p.status !== 'publie');

  // Équilibre des piliers sur les 30 derniers et prochains jours
  const windowPosts = posts.filter((p) => p.scheduled_at && Math.abs(new Date(p.scheduled_at) - now) < 30 * 864e5);
  const counts = Object.keys(PILLARS).map((k) => [k, windowPosts.filter((p) => p.pillar === k).length]);
  const total = windowPosts.length || 1;
  const weakest = [...counts].sort((a, b) => a[1] - b[1])[0][0];

  return (
    <div className="stack">
      <section className="card hero">
        <p className="eyebrow">Semaine du {fmtDay(weekStart)}</p>
        <h2>{planned >= goal ? 'Ta semaine est prête ✨' : `${goal - planned} post${goal - planned > 1 ? 's' : ''} à planifier cette semaine`}</h2>
        <div className="goal">
          {Array.from({ length: Math.max(goal, planned) }).map((_, i) => (
            <span key={i} className={`goal-dot ${i < published ? 'done' : i < planned ? 'planned' : ''}`} />
          ))}
          <span className="muted">{published} publié{published > 1 ? 's' : ''} · {planned} planifié{planned > 1 ? 's' : ''} · objectif {goal}</span>
        </div>
        {planned < goal && <button className="btn primary" onClick={() => onNew({ pillar: weakest })}>Planifier un post {PILLARS[weakest].label.toLowerCase()}</button>}
      </section>

      <WeekPlanner posts={posts} settings={settings} onSave={onSave} notify={notify} />

      {late.length > 0 && (
        <section>
          <h3 className="section-title warn">En retard</h3>
          <div className="list">{late.map((p) => <PostCard key={p.id} post={p} onOpen={onOpen} />)}</div>
        </section>
      )}

      <section>
        <h3 className="section-title">À venir</h3>
        {upcoming.length ? (
          <div className="list">{upcoming.map((p) => <PostCard key={p.id} post={p} onOpen={onOpen} />)}</div>
        ) : (
          <p className="empty">Rien de prévu pour l'instant. Pioche dans tes idées ou crée un post.</p>
        )}
      </section>

      <section className="card">
        <h3 className="section-title">Équilibre des piliers (± 30 jours)</h3>
        <div className="bars">
          {counts.map(([k, n]) => (
            <div key={k} className="bar-row">
              <span>{PILLARS[k].label}</span>
              <span className="bar"><span style={{ width: `${(n / total) * 100}%`, background: PILLARS[k].color }} /></span>
              <span className="muted">{n}</span>
            </div>
          ))}
        </div>
        <p className="muted small">Astuce : vise à peu près un tiers par pilier. Le moins représenté en ce moment : <strong>{PILLARS[weakest].label}</strong>.</p>
      </section>
    </div>
  );
}
