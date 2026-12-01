# Noxi Planner

Petite appli web installable (PWA) pour planifier mes publications Instagram **@noxi.tech_** : calendrier éditorial, banque d'idées, fiche par post (pilier, format, accroche, slides ou plans de réel, légende, hashtags), aide IA pour rédiger, et **rappels en notification sur le téléphone**.

Stack : React + Vite, Supabase (base de données + connexion), fonctions Vercel, Web Push (VAPID), API Gemini (ou Claude), GitHub Actions pour déclencher les rappels.

## Ce que fait l'appli

- **Cette semaine** : objectif de posts par semaine (2 par défaut), posts à venir, posts en retard, équilibre entre les 3 piliers (Projets, Études, Coulisses).
- **Calendrier** : vue du mois, un point coloré par post et par pilier, ajout d'un post sur un jour précis.
- **Idées** : note rapide d'une idée, filtre par pilier, 9 idées de départ en un clic.
- **Fiche post** :
  - carrousel : slides à réordonner ;
  - réel : plans à filmer sans face caméra (captures d'écran, mains, setup) avec durée totale ;
  - compteurs Instagram (2 200 caractères, 30 hashtags) ;
  - bouton « Copier légende + hashtags » ;
  - bouton « Marquer comme publié ».
- **Planifier ma semaine (IA)** : sur l'accueil, le code calcule les jours libres des 7 prochains jours, le nombre de posts manquants par rapport à l'objectif, l'équilibre des piliers et les idées disponibles. Gemini choisit dans la banque d'idées, place chaque post sur un jour libre et un créneau (12 h 30 ou 18 h 30), avec un angle et une raison. Le code revérifie la réponse (idée et jour existants, pas de doublon) et tu coches ce que tu gardes avant que rien ne soit enregistré. Si l'IA ne répond pas, un plan calculé par le code prend le relais. *Le code calcule, l'IA propose, je valide.*
- **IA** : « Préparer le carrousel / réel avec l'IA » remplit l'accroche, les slides ou les plans, la légende et les hashtags. Deux boutons plus légers : « Améliorer la légende » et « Proposer des hashtags ».
- **Rappels** : une notification « à préparer » (24 h avant par défaut, seulement si le post n'est pas « Prêt ») et une notification « c'est l'heure » (30 min avant). Les délais se règlent dans Réglages. Toucher la notification ouvre la fiche du post. Si `DISCORD_WEBHOOK_URL` est rempli, chaque rappel arrive aussi dans le salon Discord.

Sans configuration Supabase, l'appli démarre en **mode démo** (données dans le navigateur, pas d'IA ni de rappels). Pratique pour tester l'interface : `npm install && npm run dev`.

## Mise en route (environ 20 minutes)

### 1. Supabase

1. Crée un projet sur [supabase.com](https://supabase.com) (région Paris ou Francfort).
2. **SQL Editor** > New query : colle le contenu de [`supabase/schema.sql`](supabase/schema.sql), puis Run.
3. **Authentication > Users > Add user** : crée ton compte (e-mail + mot de passe, coche « Auto confirm »).
4. **Authentication > Sign In / Providers** : désactive « Allow new users to sign up », pour que personne d'autre ne puisse créer de compte.
5. **Project Settings > API** : note l'URL du projet, la clé `anon` et la clé `service_role` (secrète).

### 2. Clés pour les notifications (VAPID)

```bash
npm install
npm run vapid
```

Note la clé publique et la clé privée.

### 3. Clé API Gemini (gratuite)

Sur [aistudio.google.com](https://aistudio.google.com), connecte-toi avec ton compte Google, puis **Get API key** > **Create API key**. L'offre gratuite suffit largement pour quelques posts par semaine (pas de carte bancaire). À savoir : sur l'offre gratuite, Google peut utiliser les textes envoyés pour améliorer ses modèles, donc n'y mets rien de confidentiel.

Tu préfères Claude ? Mets `ANTHROPIC_API_KEY` à la place de `GEMINI_API_KEY` : l'appli bascule toute seule.

### 4. Vercel

1. Importe ce repo dans Vercel (Framework : Vite, rien d'autre à changer).
2. **Settings > Environment Variables**, ajoute toutes les variables de [`.env.example`](.env.example) :

| Variable | Valeur |
| --- | --- |
| `VITE_SUPABASE_URL` et `SUPABASE_URL` | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | clé `anon` |
| `SUPABASE_SERVICE_ROLE_KEY` | clé `service_role` |
| `VITE_VAPID_PUBLIC_KEY` et `VAPID_PUBLIC_KEY` | clé VAPID publique |
| `VAPID_PRIVATE_KEY` | clé VAPID privée |
| `VAPID_SUBJECT` | `mailto:` + ton adresse |
| `GEMINI_API_KEY` | clé API Gemini |
| `GEMINI_MODEL` | facultatif, `gemini-3.8-flash` par défaut (secours automatique sur `gemini-flash-lite-latest`) |
| `CRON_SECRET` | une longue chaîne aléatoire (`openssl rand -hex 32`) |
| `DISCORD_WEBHOOK_URL` | facultatif : URL du webhook du salon Discord #noxi-planner, les rappels y sont aussi envoyés |
| `APP_URL` | facultatif : adresse de l'appli, pour que le titre du message Discord ouvre la fiche du post |

3. Redéploie après avoir ajouté les variables.

### 5. Rappels toutes les 15 minutes (GitHub Actions)

Le plan gratuit de Vercel ne lance un cron qu'une fois par jour (gardé en secours dans `vercel.json`). C'est donc GitHub Actions qui appelle `/api/reminders` toutes les 15 minutes ([`.github/workflows/reminders.yml`](.github/workflows/reminders.yml)).

Dans GitHub > **Settings > Secrets and variables > Actions**, ajoute :
- `APP_URL` : l'adresse Vercel, par exemple `https://noxi-planner.vercel.app` (sans `/` à la fin) ;
- `CRON_SECRET` : la même valeur que sur Vercel.

Lance le workflow une fois à la main (onglet Actions > Rappels Instagram > Run workflow) pour vérifier qu'il passe au vert. GitHub peut décaler les crons de quelques minutes, c'est normal.

### 6. Sur le téléphone

- **Android (Chrome)** : ouvre l'appli, menu ⋮ > « Installer l'application ».
- **iPhone (Safari, iOS 16.4 ou plus)** : bouton Partager > « Sur l'écran d'accueil ». Ouvre ensuite l'appli **depuis l'icône** : sur iPhone, les notifications ne marchent que comme ça.

Puis **Réglages > Activer les rappels**, accepte les notifications, et appuie sur « Envoyer un test ».

## Développement

```bash
npm install
cp .env.example .env.local   # remplis les VITE_* pour te connecter à Supabase
npm run dev                   # l'interface ; les fonctions /api tournent avec `vercel dev`
```

## Structure

```
api/              fonctions Vercel : ai.js (rédaction IA), plan.js (planning de la semaine), reminders.js (rappels), push-test.js
src/planner.js    calcul du planning, prompt et vérification de la réponse de l'IA (partagé avec api/plan.js)
public/sw.js      service worker : cache hors ligne + affichage des notifications
src/              appli React (App, composants, accès aux données, push)
supabase/         schéma SQL avec sécurité par ligne (RLS)
.github/workflows rappel toutes les 15 min
```
