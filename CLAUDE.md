# Cerise — consignes pour Claude

Carnet de café à deux : Valentin (Val, qui développe l'app) et Manon. Ils notent les cafés de leur machine à grain De'Longhi ; l'app apprend leurs goûts et calcule un match pour chacun et pour le couple. Web app installable, pensée pour un **Google Pixel 11 Pro** (Chrome Android).

- En ligne : https://cerise-beta.vercel.app — Vercel republie à chaque push sur `main`, et l'app installée se met à jour seule.
- Base : Supabase, projet `cerise` (ref `ariirdroxnxiirwfdlbo`, eu-west-1).
- Ce dépôt est **public** : n'y écris jamais de clé secrète, de code d'invitation, d'e-mail ni de donnée du carnet.

## Standards de Val (à appliquer sans qu'il le redemande)

1. **V1 complète** : toutes les fonctions demandées marchent pour de vrai, aucun écran « bientôt disponible », aucune donnée factice dans le code livré.
2. **Pixel d'abord** : portrait, zones tactiles d'au moins 48 px, rien qui dépend du survol, marges `env(safe-area-inset-*)` (Android renvoie souvent 0 en bas : garder le plancher `--safe-bottom` de `src/app.css`). Sur un écran qui défile, aucun contrôle ne capte le glissé du doigt : les réglages se font au toucher (`Stepper` − / +, `VerdictPicker`), le verre `CupDial` est en `readOnly`.
3. **Retour Android** : le swipe depuis le bord et le bouton retour ramènent toujours à l'écran ou à l'état précédent, et ne ferment l'app que depuis l'accueil. Toute navigation passe par `src/lib/nav.js` (`navigate`, `back`, `reset`, `goTab`, `linkProps`) — jamais `location.href` ni `location.hash`. Un nouvel écran ou une nouvelle feuille = une entrée d'historique. Teste ce geste sur chaque écran touché.
4. **Textes en français**, tutoiement, voix du design system : phrases courtes, ni point d'exclamation ni emoji, chiffres à la française (`2 100 m`, `82 %`), boutons qui disent ce qui se passe, confirmation au passé (« Tasse notée »). Erreurs : messages qui disent quoi faire, centralisés dans `src/lib/errors.js`.
5. **Supabase** : RLS sur chaque table ; toute évolution de schéma = **nouvelle** migration dans `supabase/migrations/` (ne jamais modifier une migration déjà appliquée) ; aucune clé secrète côté client.
6. **Design system Cerise** : utiliser ses tokens et composants, pas de valeurs en dur. Animations courtes, `prefers-reduced-motion` respecté.
7. **Avant de dire « c'est fini »** : `npm test` et `npm run build` passent, aucune erreur console, parcours principal testé en émulation mobile, geste retour testé, push sur `main`, puis vérifier le déploiement Vercel et donner le lien à Val.

## Documentation des librairies

Pour toute question sur React, Vite, vite-plugin-pwa, supabase-js, le CLI Supabase ou les Edge Functions, utilise le skill **context7-mcp** pour lire la doc à jour au lieu de t'appuyer sur ta mémoire. Versions : voir `package.json` (React 18, Vite 8, vite-plugin-pwa 2, supabase-js 2).

## Commandes

```powershell
npm install
npm run dev                          # http://localhost:5173 — ÉCRIT DANS LE VRAI CARNET
$env:VITE_LOCAL="1"; npm run dev     # sans compte, données dans le navigateur (tests, démo)
npm test                             # node --test : règles métier, modèle de goût, calendrier
npm run build
```

Node.js 22.12 ou plus (exigé par Vite 8).

## Architecture

- `src/App.jsx` — routes (vrais chemins : `/`, `/etagere`, `/duo`, `/essayer`, `/profil`, `/inviter`, `/photo`, `/fiche[/:id]`, `/cafe/:id`, `/noter[/:cupId]`, `/rejoindre/:code`), session, carnet, brouillon de tasse (gardé 6 h sur l'appareil), sachet en cours.
- `src/model.js` — règles métier pures, sans React : verdicts, brouillons, poids des tasses, conseils de réglage, étagère, calendrier.
- `src/taste.js` — profils de goût (régression ridge pondérée sur les verdicts), match, explications en français.
- `src/store/store.js` — deux sources de données avec la même interface : Supabase et « cet appareil » (`VITE_LOCAL=1`). Correspondance colonnes `snake_case` ↔ champs `camelCase` : toute nouvelle colonne s'ajoute dans `coffeeIn`/`coffeeOut` (et `COFFEE_COLS`) ou `cupIn`/`cupOut`, plus le backend local.
- `src/store/session.js` — connexion et appartenance au carnet.
- `src/components/rating.jsx` — notation au toucher : `Stepper` (− / +, appui long qui répète), `VerdictPicker` (l'avis en cinq mots), `MachineSettings` (réglage replié en une ligne, « Modifier le réglage »).
- `src/screens/` — un fichier par écran. `src/components/ui.jsx` — composants du design system ré-exportés, plus `TopBar`, `TabBar`, `WhoToggle`, `Radar`, et `FeedbackProvider` (`toast`, `confirm` : toute suppression passe par `confirm`).
- `src/lib/` — `nav` (historique et transitions), `errors`, `supabase` (client ; URL et clé *publishable* par défaut, publiques par conception), `swUpdate` (mise à jour auto quand l'app passe en arrière-plan), `install`, `image` (réduction des photos avant envoi).
- Transitions entre écrans : `nav.js` lance une View Transition et pose `html[data-motion]` (`forward`, `back`, `tab-next`, `tab-prev`, `sheet-up`, `sheet-down`) ; les animations sont dans `src/app.css`. Un écran qui monte comme une feuille s'ajoute à `SHEETS`. Une liste de cafés enveloppe chaque tuile dans `<div className="vt-item" data-cafe={id}>` et l'ouvre avec `openCoffee(id)` : le verre vole jusqu'à la fiche (`.hero-glass`) et y revient. Les entrées animées (verse, cascade) passent par `useFirstTime` pour ne pas rejouer à chaque retour. Avec le mouvement réduit, aucune transition. Quand Android anime déjà le geste retour (`hasUAVisualTransition`), on n'ajoute rien.
- `src/ds/` — copie du design system Cerise (`tokens.css`, `bundle.css`, `bundle.js` qui expose `window.Cerise`, `index.d.ts` pour les props). Ne pas le modifier à la main : les changements de design passent par le design system « Cerise » dans Claude, puis on recopie. `bundle.js` lit `window.React` : garder l'ordre d'import de `main.jsx`.
- `supabase/functions/lire-paquet/` — Edge Function qui envoie les photos du paquet (ou la page du torréfacteur) à Claude et renvoie une fiche pré-remplie. Secret `ANTHROPIC_API_KEY` à définir dans Supabase (Edge Functions → Secrets), `CLAUDE_MODEL` facultatif. Elle se déploie avec Supabase (MCP ou CLI), pas avec Vercel.
- `data/calendrier-comptoirs-richard-2026.json` — les 24 cases du calendrier de l'Avent Comptoirs Richard (20 cafés, 4 en double), déjà insérées dans le carnet.

## Base de données

- `notebooks` (code d'invitation, machine, `grind_steps`), `members` (un compte → un carnet, `person` = `valentin` | `manon`), `coffees` (fiche, `days int[]` = cases du calendrier, `collection`), `cups` (`person`, `verdict` 1–9, boisson, lait, `grind`, `strength` 1–5, `volume`, `temp`, `intensity`, `jar`, `flecks`, `note`, `day` = case d'où vient la tasse).
- RPC `create_notebook(p_person)` et `join_notebook(p_code)` ; `my_notebook()` sert aux règles RLS. Realtime sur `coffees`, `cups`, `members`.
- `join_notebook` accepte aussi quelqu'un qui a créé un carnet par erreur : si son carnet est vide (aucun café, aucune tasse, seul dedans), il est supprimé et la personne rejoint celui du code ; sinon `NOTEBOOK_NOT_EMPTY`. Dans l'app, `JoinCard` (Pair.jsx) le propose sur l'accueil, l'étagère et le profil tant que `ctx.alone` est vrai ; l'appartenance est relue au retour au premier plan.
- Auth : e-mail et mot de passe, confirmation d'e-mail désactivée, Site URL = https://cerise-beta.vercel.app.
- Ne lance jamais de requête qui modifie ou supprime des données du vrai carnet sans l'accord de Val.

## Règles métier à connaître

- Ce que le café **est** (intensités, arômes, réglage) reste séparé de ce que la personne en **pense** (l'avis).
- L'avis a **cinq niveaux**, pour tout le monde : « Pas pour moi, Bof, Correct, Bon, J’adore », enregistrés 2, 4, 5, 7, 9 dans `cups.verdict` (échelle 1–9 que lit le modèle de goût). `VERDICT_LEVELS`, `levelOf`, `verdictWord` dans `model.js` ; le design system a la même table (`LEVELS`). N'affiche jamais de « /9 » : toujours le mot. L'avis d'une personne sur un café (étagère, fiche, Duo, À essayer) est celui de **sa dernière tasse** (`verdictOf`), jamais une moyenne : un nouvel avis doit se voir tout de suite. Le modèle de goût, lui, utilise toutes les tasses. Le verre montre le niveau : plus le café est aimé, plus il est plein, avec une crème plus épaisse et dorée, un halo plus chaud et de la vapeur. Changer d'avis s'anime dans le design system (`CupDial`) : vers le haut la machine reverse et le café monte sur un ressort (cœur dans la vapeur à J’adore), vers le bas il redescend avec une onde, et un sucre tombe à Bof ou Pas pour moi. Rien de tout ça en mouvement réduit.
- Notation **Simple** (par défaut) ou **Expert**, choisie dans Profil et gardée sur le téléphone (`cerise.level`). Simple : l'avis, puis amer, acide, corsé en « pas assez / juste bien / trop » et les arômes ; les intensités ne sont pas enregistrées. Expert : l'avis, les intensités, les cinq critères et le réglage ouvert.
- Profil actif après 5 cafés notés. Match = chance de trouver le café « Bon » ou mieux (7 ou plus). Match duo = le plus bas des deux.
- La mouture De'Longhi est un état de la machine : les tasses qui suivent un changement de mouture comptent moitié, comme une tasse ratée avec un réglage inhabituel. Une nouvelle tasse repart du réglage idéal du café (sa meilleure tasse à 7 ou plus).
- Calendrier : un café peut avoir plusieurs cases, chaque tasse garde la sienne. Les cases s'affichent sur l'étagère et la fiche, jamais sur « Aujourd'hui », et n'imposent aucun ordre (Val et Manon ne suivent pas le calendrier jour par jour). « Aujourd'hui » montre le café choisi sur ce téléphone (« Verser une tasse », café ajouté) tant qu'il existe, quel que soit son jour ; sans choix, celui de la dernière tasse (`todayPick`, `currentPick` dans `model.js`).
