import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { supabase, DEMO } from './supabase.js';
import { listPosts, savePost, deletePost, getSettings } from './db.js';
import { DEFAULT_SETTINGS, emptyPost } from './constants.js';
import Login from './components/Login.jsx';
import Dashboard from './components/Dashboard.jsx';
import Calendar from './components/Calendar.jsx';
import Ideas from './components/Ideas.jsx';
import Settings from './components/Settings.jsx';
import PostEditor from './components/PostEditor.jsx';

const TABS = [
  { id: 'accueil', label: 'Cette semaine', icon: '☾' },
  { id: 'calendrier', label: 'Calendrier', icon: '▦' },
  { id: 'idees', label: 'Idées', icon: '✦' },
  { id: 'reglages', label: 'Réglages', icon: '⚙' }
];

export default function App() {
  const [session, setSession] = useState(DEMO ? { demo: true } : undefined);
  const [posts, setPosts] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [tab, setTab] = useState('accueil');
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (DEMO) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  const reload = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([listPosts(), getSettings()]);
      setPosts(p);
      setSettings(s);
      return p;
    } catch (err) {
      notify(`Chargement impossible : ${err.message}`);
      return [];
    }
  }, [notify]);

  useEffect(() => {
    if (!session) return;
    reload().then((p) => {
      // Ouverture depuis une notification : /?post=<id>
      const id = new URLSearchParams(location.search).get('post');
      const found = id && p.find((x) => x.id === id);
      if (found) setEditing(found);
      if (id) history.replaceState(null, '', '/');
    });
  }, [session, reload]);

  const sorted = useMemo(
    () => [...posts].sort((a, b) => (a.scheduled_at || '9').localeCompare(b.scheduled_at || '9')),
    [posts]
  );

  async function handleSave(post) {
    const saved = await savePost(post);
    setPosts((all) => (all.some((p) => p.id === saved.id) ? all.map((p) => (p.id === saved.id ? saved : p)) : [...all, saved]));
    notify('Enregistré ✓');
    return saved;
  }

  async function handleDelete(id) {
    await deletePost(id);
    setPosts((all) => all.filter((p) => p.id !== id));
    setEditing(null);
    notify('Post supprimé');
  }

  const openNew = (overrides) => setEditing(emptyPost({ hashtags: settings.default_hashtags, ...overrides }));

  if (session === undefined) return <div className="splash">Noxi Planner</div>;
  if (!session) return <Login />;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src="/icons/icon-192.png" alt="" width="34" height="34" />
          <div>
            <strong>Noxi Planner</strong>
            <span>@noxi.tech_</span>
          </div>
        </div>
        {DEMO && <span className="demo-badge">Mode démo</span>}
        <button className="btn primary small" onClick={() => openNew()}>+ Post</button>
      </header>

      <main className="content">
        {tab === 'accueil' && <Dashboard posts={sorted} settings={settings} onOpen={setEditing} onNew={openNew} onSave={handleSave} notify={notify} />}
        {tab === 'calendrier' && <Calendar posts={sorted} onOpen={setEditing} onNew={openNew} />}
        {tab === 'idees' && <Ideas posts={sorted} onOpen={setEditing} onNew={openNew} onSave={handleSave} notify={notify} settings={settings} />}
        {tab === 'reglages' && <Settings settings={settings} setSettings={setSettings} notify={notify} />}
      </main>

      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span className="tab-icon">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>

      {editing && (
        <PostEditor
          post={editing}
          onClose={() => setEditing(null)}
          onSave={handleSave}
          onDelete={handleDelete}
          notify={notify}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
