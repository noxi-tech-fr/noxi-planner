// « Planifier ma semaine avec l'IA » : le code calcule le contexte, Gemini choisit et explique,
// le code revérifie la réponse, puis Justine valide dans l'appli.
import { getUser, readJson } from './_lib.js';
import { askGemini, extractJson } from './_gemini.js';
import { validatePlan, planPrompt, fallbackPlan } from '../src/planner.js';

const SYSTEM = `Tu es l'assistante éditoriale de Justine pour son compte Instagram @noxi.tech_ (développeuse web & IA, étudiante en Bachelor 3 IA & Automation, en recherche d'alternance). Trois piliers : Projets, Études, Coulisses.
Tu ne fais que choisir dans les idées et les jours fournis : n'invente ni idée, ni identifiant, ni date, ni chiffre.
Français, phrases courtes, ton pro mais chaleureux. Réponds UNIQUEMENT avec un objet JSON valide.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: 'Non connectée' });

  const { context: ctx } = readJson(req);
  if (!ctx || !Array.isArray(ctx.ideas) || !Array.isArray(ctx.freeDays) || !Array.isArray(ctx.slots)) {
    return res.status(400).json({ error: 'Contexte de planification manquant' });
  }
  ctx.ideas = ctx.ideas.slice(0, 25);
  ctx.freeDays = ctx.freeDays.slice(0, 7);
  ctx.need = Math.max(0, Math.min(Number(ctx.need) || 0, ctx.freeDays.length, ctx.ideas.length));
  if (!ctx.need) return res.status(200).json({ summary: 'Rien à planifier : objectif atteint ou plus de jour libre.', plan: [], source: 'code' });
  if (!process.env.GEMINI_API_KEY) return res.status(200).json({ ...fallbackPlan(ctx), source: 'code' });

  try {
    const text = await askGemini(SYSTEM, planPrompt(ctx), { temperature: 0.6, maxOutputTokens: 2048 });
    const checked = validatePlan(extractJson(text), ctx);
    if (!checked.plan.length) return res.status(200).json({ ...fallbackPlan(ctx), source: 'code' });
    res.status(200).json({ ...checked, source: 'ia' });
  } catch (err) {
    console.error('plan', err.message);
    res.status(200).json({ ...fallbackPlan(ctx), source: 'code', warning: "L'IA n'a pas répondu, voici le plan calculé par le code." });
  }
}
