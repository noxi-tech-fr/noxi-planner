export const PILLARS = {
  projets:   { label: 'Projets',   color: '#9B2342', hint: 'Ce que tu construis : appli, site, automatisation, avant/après.' },
  etudes:    { label: 'Études',    color: '#C8956D', hint: "Ce que tu apprends en B3 IA & Automation, expliqué simplement." },
  coulisses: { label: 'Coulisses', color: '#5E7A6E', hint: 'Ton quotidien de dev étudiante, ton setup, Ayla, tes galères.' }
};

export const FORMATS = {
  carrousel: { label: 'Carrousel', icon: '▤', hint: '6 à 9 slides, une idée par slide, la 1re doit donner envie de swiper.' },
  reel:      { label: 'Réel',      icon: '▶', hint: "Captures d'écran, mains sur le clavier, texte incrusté. Zéro face caméra." },
  photo:     { label: 'Photo',     icon: '◻', hint: 'Une belle image (setup, écran, résultat) et une légende soignée.' }
};

export const STATUSES = {
  idee:     { label: 'Idée',     color: '#8A7E80' },
  en_cours: { label: 'En cours', color: '#C8956D' },
  pret:     { label: 'Prêt',     color: '#3F8A63' },
  publie:   { label: 'Publié',   color: '#6D1A36' }
};

// Idées de départ pour remplir la banque d'idées en un clic.
export const STARTER_IDEAS = [
  { pillar: 'projets',   format: 'reel',      title: 'Mon site Noxi Tech en 20 secondes', idea: "Capture d'écran qui défile sur le site, du haut vers le bas, avec les technos en texte." },
  { pillar: 'projets',   format: 'carrousel', title: "J'ai codé mon planificateur Instagram", idea: "Le problème, la solution (PWA + Supabase + notifs push + IA), les captures, ce que j'ai appris." },
  { pillar: 'projets',   format: 'carrousel', title: 'Avant / après : formulaire relié à Discord', idea: 'Comment le formulaire du site envoie les messages dans un salon Discord via une fonction Vercel.' },
  { pillar: 'etudes',    format: 'carrousel', title: "n8n expliqué à ma grand-mère", idea: "Ce qu'est un workflow, un déclencheur, un nœud, avec un exemple concret de veille automatisée." },
  { pillar: 'etudes',    format: 'carrousel', title: '5 choses apprises ce mois-ci en B3 IA', idea: 'Une notion par slide, avec un exemple simple.' },
  { pillar: 'etudes',    format: 'reel',      title: 'Un prompt avant / après', idea: "Capture d'écran d'un prompt flou puis d'un prompt précis, et la différence de résultat." },
  { pillar: 'coulisses', format: 'photo',     title: 'Mon setup de dev', idea: 'Photo du bureau, légende qui présente chaque élément et une anecdote.' },
  { pillar: 'coulisses', format: 'reel',      title: 'Une journée de dev en alternance', idea: 'Plans des mains, café, écran, Ayla qui passe, texte incrusté heure par heure.' },
  { pillar: 'coulisses', format: 'carrousel', title: 'Mon parcours : du BTS au Bachelor IA', idea: 'Les étapes clés, ce qui m’a fait choisir le dev, ce que je cherche (alternance).' }
];

export const DEFAULT_SETTINGS = {
  prep_hours_before: 24,
  publish_minutes_before: 30,
  weekly_goal: 2,
  default_hashtags: '#noxitech #developpeuse #devweb #ia #automatisation'
};

export const emptyPost = (overrides = {}) => ({
  id: null,
  title: '',
  pillar: 'projets',
  format: 'carrousel',
  status: 'idee',
  scheduled_at: null,
  idea: '',
  hook: '',
  caption: '',
  hashtags: '',
  slides: [],
  script: [],
  notes: '',
  ...overrides
});
