// « Planifier ma semaine » : le code calcule, l'IA choisit, Justine valide.
// Fichier partagé entre l'appli (React) et la fonction Vercel api/plan.js.
import { PILLARS } from './constants.js';

// Créneaux de publication proposés (heure locale). À ajuster selon tes stats Instagram.
export const PUBLISH_SLOTS = ['12:30', '18:30'];
export const HORIZON_DAYS = 7;
const MAX_IDEAS = 25;

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

// 1. Le code calcule : jours libres, nombre de posts manquants, pilier en retard, idées disponibles.
export function buildPlanContext(posts, settings, now = new Date()) {
  const goal = Number(settings?.weekly_goal) || 2;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1); // à partir de demain
  const end = new Date(start); end.setDate(end.getDate() + HORIZON_DAYS);

  const scheduled = posts.filter((p) => p.scheduled_at);
  const inHorizon = scheduled.filter((p) => { const d = new Date(p.scheduled_at); return d >= start && d < end; });
  const busy = new Set(inHorizon.map((p) => dayKey(new Date(p.scheduled_at))));

  const freeDays = [];
  for (let i = 0; i < HORIZON_DAYS; i++) {
    const d = new Date(start); d.setDate(d.getDate() + i);
    if (!busy.has(dayKey(d))) freeDays.push({ day: dayKey(d), label: `${WEEKDAYS[d.getDay()]} ${d.getDate()}` });
  }

  const recent = scheduled.filter((p) => Math.abs(new Date(p.scheduled_at) - now) < 30 * 864e5);
  const pillarCounts = Object.fromEntries(Object.keys(PILLARS).map((k) => [k, recent.filter((p) => p.pillar === k).length]));
  const pillarOrder = Object.keys(pillarCounts).sort((a, b) => pillarCounts[a] - pillarCounts[b]);

  const lastByPillar = {};
  for (const p of scheduled.filter((x) => new Date(x.scheduled_at) < now)) {
    const t = new Date(p.scheduled_at).getTime();
    if (!lastByPillar[p.pillar] || t > lastByPillar[p.pillar]) lastByPillar[p.pillar] = t;
  }
  const daysSince = Object.fromEntries(Object.keys(PILLARS).map((k) => [k, lastByPillar[k] ? Math.floor((now - lastByPillar[k]) / 864e5) : null]));

  const ideas = posts
    .filter((p) => !p.scheduled_at && p.status !== 'publie' && p.id)
    .slice(0, MAX_IDEAS)
    .map((p) => ({
      id: p.id,
      title: (p.title || 'Sans titre').slice(0, 120),
      pillar: p.pillar,
      format: p.format,
      idea: (p.idea || '').slice(0, 280),
      ready: Boolean(p.hook || p.caption || p.slides?.length || p.script?.length)
    }));

  return {
    goal,
    alreadyPlanned: inHorizon.length,
    need: Math.max(0, Math.min(goal - inHorizon.length, freeDays.length, ideas.length)),
    freeDays,
    slots: PUBLISH_SLOTS,
    pillarCounts,
    pillarOrder,
    daysSince,
    ideas
  };
}

// 2. Plan de secours écrit par le code (mode démo ou IA indisponible) :
// une idée du pilier le moins présent sur chaque jour libre, bien espacés.
export function fallbackPlan(ctx) {
  const picked = [];
  const pool = [...ctx.ideas];
  const rank = (i) => ctx.pillarOrder.indexOf(i.pillar) * 2 - (i.ready ? 1 : 0);
  pool.sort((a, b) => rank(a) - rank(b));
  const used = new Set();
  for (let n = 0; n < ctx.need; n++) {
    const wanted = ctx.pillarOrder[n % ctx.pillarOrder.length];
    const idea = pool.find((i) => !used.has(i.id) && i.pillar === wanted) || pool.find((i) => !used.has(i.id));
    if (!idea) break;
    used.add(idea.id);
    picked.push(idea);
  }
  const days = spread(ctx.freeDays, picked.length);
  const plan = picked.map((idea, i) => ({
    id: idea.id,
    day: days[i].day,
    time: ctx.slots[ctx.slots.length - 1],
    angle: '',
    why: `${ctx.pillarCounts[idea.pillar]} post(s) de ce pilier sur ± 30 jours.`
  }));
  return { summary: 'Proposition calculée par le code (sans IA) : un pilier différent à chaque post, jours espacés.', plan };
}

function spread(days, n) {
  if (n <= 0) return [];
  if (n >= days.length) return days.slice(0, n);
  const step = days.length / n;
  return Array.from({ length: n }, (_, i) => days[Math.floor(i * step + step / 2 - 0.5)] || days[i]);
}

// 3. Le code vérifie ce que l'IA propose : idées et jours connus, pas de doublon, créneau valide.
export function validatePlan(raw, ctx) {
  const ideaIds = new Set(ctx.ideas.map((i) => i.id));
  const freeDays = new Set(ctx.freeDays.map((d) => d.day));
  const usedIds = new Set();
  const usedDays = new Set();
  const plan = [];
  for (const item of Array.isArray(raw?.plan) ? raw.plan : []) {
    if (plan.length >= ctx.need) break;
    const id = String(item?.id || '');
    const day = String(item?.day || '');
    if (!ideaIds.has(id) || !freeDays.has(day) || usedIds.has(id) || usedDays.has(day)) continue;
    const time = ctx.slots.includes(item?.time) ? item.time : ctx.slots[ctx.slots.length - 1];
    usedIds.add(id); usedDays.add(day);
    plan.push({ id, day, time, angle: clean(item?.angle, 160), why: clean(item?.why, 200) });
  }
  return { summary: clean(raw?.summary, 300), plan };
}

const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Prompt envoyé à Gemini : uniquement des données calculées, l'IA ne fait que choisir et expliquer.
export function planPrompt(ctx) {
  const pillars = ctx.pillarOrder
    .map((k) => `- ${PILLARS[k].label} (${k}) : ${ctx.pillarCounts[k]} post(s) sur ± 30 jours, dernier publié ${ctx.daysSince[k] === null ? 'jamais' : `il y a ${ctx.daysSince[k]} jour(s)`}`)
    .join('\n');
  const ideas = ctx.ideas
    .map((i) => `- id=${i.id} | ${i.pillar} | ${i.format} | ${i.title}${i.idea ? ` | ${i.idea}` : ''}${i.ready ? ' | déjà rédigé' : ''}`)
    .join('\n');
  return `Objectif : ${ctx.goal} posts par semaine. Déjà planifiés sur les 7 prochains jours : ${ctx.alreadyPlanned}.
Nombre de posts à placer : ${ctx.need}.

Jours libres (format AAAA-MM-JJ) :
${ctx.freeDays.map((d) => `- ${d.day} (${d.label})`).join('\n')}

Créneaux possibles : ${ctx.slots.join(', ')}

Équilibre des piliers (du moins présent au plus présent) :
${pillars}

Banque d'idées :
${ideas}

Choisis exactement ${ctx.need} idée(s) dans la banque et place chacune sur un jour libre différent.
Règles : rééquilibre les piliers (priorité au moins présent), varie les formats, espace les posts, pas deux fois le même pilier d'affilée si possible, préfère une idée déjà rédigée quand elle convient.
Pour chaque post, donne un angle (une phrase d'accroche concrète, sans inventer de chiffres) et une raison courte.

Format JSON attendu :
{"summary": "1 à 2 phrases sur la logique de la semaine", "plan": [{"id": "id exact de l'idée", "day": "AAAA-MM-JJ", "time": "HH:MM", "angle": "...", "why": "..."}]}`;
}
