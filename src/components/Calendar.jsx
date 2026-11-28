import React, { useState } from 'react';
import { PILLARS, FORMATS } from '../constants.js';
import { startOfWeek, addDays, dayKey, fmtMonth, fmtDay } from '../dates.js';
import PostCard from './PostCard.jsx';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function Calendar({ posts, onOpen, onNew }) {
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(dayKey(today));

  const gridStart = startOfWeek(month);
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const byDay = {};
  for (const p of posts) {
    if (!p.scheduled_at) continue;
    const k = dayKey(new Date(p.scheduled_at));
    (byDay[k] ||= []).push(p);
  }
  const selDate = new Date(`${selected}T12:00`);
  const selPosts = byDay[selected] || [];

  function newOnSelected() {
    const d = new Date(`${selected}T18:00`);
    onNew({ scheduled_at: d.toISOString(), status: 'en_cours' });
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="cal-head">
          <button className="btn ghost small" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mois précédent">‹</button>
          <h2>{fmtMonth(month)}</h2>
          <button className="btn ghost small" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Mois suivant">›</button>
        </div>
        <div className="cal-grid">
          {WEEKDAYS.map((w, i) => <span key={i} className="cal-wd">{w}</span>)}
          {days.map((d) => {
            const k = dayKey(d);
            const list = byDay[k] || [];
            const cls = [
              'cal-day',
              d.getMonth() !== month.getMonth() && 'out',
              k === dayKey(today) && 'today',
              k === selected && 'selected'
            ].filter(Boolean).join(' ');
            return (
              <button key={k} className={cls} onClick={() => setSelected(k)}>
                <span>{d.getDate()}</span>
                <span className="cal-dots">
                  {list.slice(0, 3).map((p) => (
                    <span key={p.id} className="cal-dot" style={{ background: PILLARS[p.pillar]?.color }} title={`${FORMATS[p.format]?.label} · ${p.title}`} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="legend">
          {Object.values(PILLARS).map((p) => <span key={p.label}><i style={{ background: p.color }} />{p.label}</span>)}
        </div>
      </section>

      <section>
        <div className="row-between">
          <h3 className="section-title">{fmtDay(selDate)}</h3>
          <button className="btn small" onClick={newOnSelected}>+ Ce jour-là</button>
        </div>
        {selPosts.length ? (
          <div className="list">{selPosts.map((p) => <PostCard key={p.id} post={p} onOpen={onOpen} />)}</div>
        ) : (
          <p className="empty">Aucun post ce jour-là.</p>
        )}
      </section>
    </div>
  );
}
