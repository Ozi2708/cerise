# Cerise

Le carnet de café de Manon et Valentin. Web app installable (PWA) pensée pour un Pixel, en React + Vite, avec Supabase pour la base partagée. En ligne : https://cerise-beta.vercel.app

## Lancer

Node.js 22.12 ou plus.

    npm install
    npm run dev       # http://localhost:5173
    npm test          # règles métier et modèle de goût
    npm run build     # dossier dist/, déployé par Vercel

Attention : `npm run dev` écrit dans le vrai carnet. `VITE_LOCAL=1 npm run dev` (PowerShell : `$env:VITE_LOCAL="1"; npm run dev`) fait tourner l'app sans compte, avec les données dans le navigateur.

Consignes pour Claude Code : voir `CLAUDE.md`.

## Ce que fait la v1

- **Deux comptes, un carnet** : chacun crée son compte, le premier crée le carnet et donne un code (ou un lien) à l'autre. L'écran d'invitation voit l'autre arriver. Les tasses apparaissent en direct sur les deux téléphones.
- **Photo du paquet** (recto et verso) ou **lien du torréfacteur** : Claude remplit la fiche, les champs incertains sont surlignés. Saisie à la main possible. Un café déjà sur l'étagère est reconnu.
- **La tasse du jour** : verdict sur 9 en glissant le doigt sur le verre, boisson, réglage De'Longhi repris de la dernière tasse, appui long pour enregistrer.
- **Noter en détail** : lait, intensités, avis « pas assez / juste bien / trop » par critère, arômes.
- **Réglage idéal** par café, et conseil de mouture quand une tasse déçoit.
- **Étagère** : recherche sans accents, filtres (à racheter, favoris, par personne), tri par match duo.
- **Profils de goût** après 5 cafés notés, **match %** (chance de noter 7/9 ou plus) et **match duo** (le plus bas des deux), avec la raison en une phrase.
- **Terrain commun** : ce que chacun aime, ce que vous aimez à deux, ce qui vous sépare, radar des intensités préférées.
- **À essayer** : les cafés que l'un a goûtés et pas l'autre, et votre liste de cafés repérés.
- **Corriger ou supprimer** une tasse ou un café, avec confirmation. Copie des données en JSON.
- **Calendrier de l'Avent** : chaque café garde ses numéros de case, Aujourd'hui suit le sachet en cours et propose le suivant (données dans `data/`).

Côté téléphone : geste retour Android qui revient à l'écran précédent, plein écran installé, icône Android plein cadre, marge basse garantie au-dessus de la barre gestuelle, pas de carré bleu au toucher, mise à jour automatique de l'app installée, vibration à chaque cran.

## Supabase

- Projet `cerise` (`ariirdroxnxiirwfdlbo`, Irlande). Schéma et règles d'accès : `supabase/migrations/`.
- Fonction `lire-paquet` (`supabase/functions/`) : elle a besoin du secret `ANTHROPIC_API_KEY` (Edge Functions → Secrets). Facultatif : `CLAUDE_MODEL`.
- Authentication : Site URL = https://cerise-beta.vercel.app, confirmation d'e-mail désactivée.

## Organisation

- `src/model.js` : règles métier (verdicts, brouillons, poids des tasses, conseils de réglage).
- `src/taste.js` : profils de goût (régression ridge pondérée), match, explications.
- `src/store/` : session et données (Supabase ou appareil).
- `src/screens/` : écrans. `src/components/ui.jsx` : composants partagés.
- `src/ds/` : copie du design system Cerise (tokens et composants).
- `src/lib/nav.js` : navigation adossée à l'historique (retour Android).

## Pas encore

- Recherche de nouveaux cafés chez les torréfacteurs (v2).
- Dégustation à l'aveugle, stock et fraîcheur, carte des origines (v2).
- Saisie hors connexion : sans réseau, le carnet s'affiche mais rien ne s'enregistre.
