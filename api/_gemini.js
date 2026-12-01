// Appel à Gemini (Google AI Studio) avec un modèle de secours si le premier refuse ou sature.
const FALLBACK_MODEL = 'gemini-flash-lite-latest';

export async function askGemini(system, prompt, { temperature = 0.9, maxOutputTokens = 4096 } = {}) {
  const models = [...new Set([process.env.GEMINI_MODEL || 'gemini-3.8-flash', FALLBACK_MODEL])];
  let lastError;
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature, maxOutputTokens }
        })
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error?.message || `Erreur API Gemini (${model})`);
      const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
      if (!text) throw new Error(`Réponse vide de ${model}`);
      return text;
    } catch (err) {
      lastError = err;
      console.error('gemini', model, err.message);
    }
  }
  throw lastError;
}

export function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error("Réponse de l'IA illisible");
  return JSON.parse(text.slice(start, end + 1));
}
