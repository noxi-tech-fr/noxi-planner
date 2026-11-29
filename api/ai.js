// Aide IA : génère accroche, légende, hashtags et la structure du carrousel ou du réel.
import { getUser, readJson } from './_lib.js';

const PILLARS = {
  projets: 'Projets : ce que Justine construit (sites, applis, automatisations, PWA), avec le résultat et la techno.',
  etudes: "Études et apprentissage : ce qu'elle apprend en Bachelor 3 IA & Automation, astuces, notions expliquées simplement.",
  coulisses: 'Coulisses et perso : son quotidien de développeuse étudiante, son setup, ses galères et ses victoires, sa chatte Ayla parfois.'
};

const SYSTEM = `Tu es la community manager de Justine, développeuse web & IA / automatisation (Node.js, React, Supabase, n8n, GitHub Actions, API LLM, PWA), étudiante en Bachelor 3 IA & Automation à Paris et en recherche d'alternance. Son compte Instagram @noxi.tech_ mélange ses projets, ses études et ses coulisses ; sa future marque s'appelle Noxi Tech (pas encore lancée légalement, donc ne parle jamais de « mon entreprise », de clients ou de tarifs).

Règles de style :
- Français, ton pro mais chaleureux, phrases courtes, tutoiement de l'audience.
- Justine ne se filme PAS face caméra. Les réels sont faits de captures vidéo d'écran, de plans des mains sur le clavier, du setup, avec du texte à l'écran. Ne propose jamais de parler face caméra.
- Une accroche forte qui donne envie de lire la suite ou de swiper.
- Légende de 60 à 150 mots : accroche, valeur concrète, petite touche perso, puis un appel à l'action (enregistrer, commenter, poser une question). Quelques émojis sobres, pas plus de 4.
- 8 à 15 hashtags pertinents, mélange français et anglais, gros et niches, en minuscules, séparés par des espaces.
- Pas de promesse mensongère, pas de faux chiffres, pas de faux témoignages.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour.`;

function shapeFor(format) {
  if (format === 'carrousel') {
    return `{"hook": "texte de la slide 1", "slides": [{"title": "titre court", "text": "1 à 3 phrases"}], "caption": "...", "hashtags": "#..."}
"slides" contient 6 à 9 slides : la 1re reprend l'accroche, la dernière est un appel à l'action (enregistre, suis @noxi.tech_).`;
  }
  if (format === 'reel') {
    return `{"hook": "texte affiché les 2 premières secondes", "script": [{"shot": "ce qu'on voit à l'écran (capture d'écran, plan mains, etc.)", "text": "texte incrusté", "duration": 3}], "audio": "type de son tendance conseillé", "caption": "...", "hashtags": "#..."}
"script" contient 5 à 8 plans, 15 à 30 secondes au total, sans face caméra.`;
  }
  return `{"hook": "première ligne de la légende", "caption": "...", "hashtags": "#..."}`;
}

function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error("Réponse de l'IA illisible");
  return JSON.parse(text.slice(start, end + 1));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: 'Non connectée' });
  if (!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'Ajoute GEMINI_API_KEY (ou ANTHROPIC_API_KEY) dans les variables Vercel' });
  }

  const { format = 'carrousel', pillar = 'projets', title = '', idea = '', caption = '', mode = 'full' } = readJson(req);
  if (!title.trim() && !idea.trim()) return res.status(400).json({ error: "Écris au moins un titre ou une idée d'abord" });

  let task;
  if (mode === 'hashtags') {
    task = `Propose seulement des hashtags pour ce post. Format : {"hashtags": "#..."}`;
  } else if (mode === 'caption') {
    task = `Réécris et améliore seulement la légende (garde le fond, améliore l'accroche et l'appel à l'action). Format : {"hook": "...", "caption": "..."}`;
  } else {
    task = `Prépare le post complet. Format attendu :\n${shapeFor(format)}`;
  }

  const prompt = `Format : ${format}
Pilier : ${PILLARS[pillar] || pillar}
Titre : ${title || '(aucun)'}
Idée de Justine : ${idea || '(aucune)'}
${caption ? `Légende actuelle : ${caption}\n` : ''}
${task}`;

  try {
    const text = process.env.GEMINI_API_KEY ? await askGemini(prompt) : await askClaude(prompt);
    res.status(200).json(extractJson(text));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Gemini (Google AI Studio, offre gratuite) : utilisé dès que GEMINI_API_KEY existe.
async function askGemini(prompt) {
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.9, maxOutputTokens: 4096 }
    })
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || 'Erreur API Gemini');
  return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
}

// Claude (Anthropic), en option si tu préfères plus tard.
async function askClaude(prompt) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
      max_tokens: 2000,
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || 'Erreur API Anthropic');
  return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
}
