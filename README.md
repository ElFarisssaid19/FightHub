# FightHub

Application web de gestion des tournois de sports de combat (kickboxing, boxe, MMA) pour
les clubs marocains.

- **Super admin** (organisateur) : crée les tournois, les catégories d'âge et de poids, et
  génère les codes d'invitation des clubs.
- **Coach** (admin d'un club) : s'inscrit avec un code d'invitation, gère les fiches de ses
  combattants et les inscrit aux tournois.
- Pesée officielle, tirage au sort automatique (sexe + catégorie d'âge + catégorie de
  poids), tableaux à élimination directe, saisie des résultats et export PDF.

> Phase actuelle : **Phase 3 terminée** (clubs et fiches des combattants).
> Prochaine étape : Phase 4, tournois et pesée.

## Stack

| Partie      | Technologies                                                                         |
| ----------- | ------------------------------------------------------------------------------------ |
| `backend/`  | Laravel 13, PHP 8.4+ (8.5 en local), API uniquement, Sanctum (auth SPA par cookie), Intervention Image 4 (photos en WebP), Pest 5, Pint, Laravel Boost |
| `frontend/` | React 19 + Vite 8 (JavaScript), Tailwind CSS 4, React Router 8, TanStack Query 5, Axios, react-easy-crop (recadrage des photos), Vitest 5 + Testing Library, ESLint 10 + Prettier 3 |
| Infra       | MySQL 8.4 + Adminer 6 via Docker Compose                                             |

Langue de l'interface : français. Fuseau horaire : `Africa/Casablanca`.

## Prérequis

- PHP **8.4+** avec les extensions `pdo_mysql`, `pdo_sqlite` (tests), `mbstring`, `xml`,
  `curl`, `zip`, `bcmath`, `intl`, `gd` (avec WebP : conversion des photos et logos)
- Composer 2
- Node.js **26 LTS** (voir `.nvmrc`, `nvm use`) et npm
- Docker + Docker Compose v2

## Installation (depuis un clone neuf)

```bash
# 1. Variables d'environnement (valeurs de développement local)
cp .env.example .env                    # Docker Compose
cp backend/.env.example backend/.env    # Laravel
cp frontend/.env.example frontend/.env  # Vite

# 2. Base de données
npm install                             # outils racine (concurrently)
npm run db:up                           # MySQL 8.4 + Adminer, attend que MySQL soit "healthy"

# 3. Backend + frontend
npm run setup                           # composer install, key:generate, migrate, npm install (frontend)
cd backend && php artisan storage:link && cd ..   # photos et logos servis sous /storage

# 4. Lancer
npm run dev                             # API sur :8010 + Vite sur :5180
```

Puis ouvrir **http://localhost:5180** (utilisez `localhost`, pas `127.0.0.1` : les
cookies Sanctum et le CORS sont configurés pour `localhost`).

## Mock de l'API de la phase 4 (frontend)

Tant que le backend de la phase 4 n'est pas fusionné, le frontend peut simuler ses endpoints
(tournois, catégories, inscriptions, pesée, et la clé `category_changes` de
`PUT /api/fighters/{id}`) avec [MSW](https://mswjs.io) dans le navigateur, en développement
uniquement. Tout le reste (connexion, fighters, clubs, codes) reste servi par la vraie API :
le mock lit la vraie session et les vraies fiches des combattants.

- **Activer** : `VITE_API_MOCKS=true` dans `frontend/.env.local` (ignoré par git), puis
  relancer `npm run dev` (Vite ne lit les fichiers `.env` qu'au démarrage). Le badge
  « Données simulées » s'affiche en bas à gauche.
- **Désactiver** : `VITE_API_MOCKS=false` (ou supprimer la ligne) dans `frontend/.env.local`,
  puis relancer `npm run dev`. À faire dès que le backend de la phase 4 est fusionné.
- Les données simulées (`frontend/src/mocks/fixtures.js` : un tournoi par statut, une pesée
  en cours) vivent en mémoire : un rechargement de la page les remet à zéro. Les règles, codes
  HTTP et messages suivent [docs/contracts/phase-4.md](docs/contracts/phase-4.md).
- MSW n'est jamais inclus dans le build de production. Les tests Vitest utilisent les mêmes
  handlers et les mêmes données (`frontend/src/test/mockApi.js`).

## Données de démo

```bash
cd backend && php artisan migrate:fresh --seed   # efface la base et la remplit
```

Le seed crée toujours le super admin défini par `SUPER_ADMIN_*` dans `backend/.env`, et en
local uniquement des données fictives : 6 clubs, leurs coachs, des codes d'invitation, 80
combattants, un tournoi aux inscriptions ouvertes (40 inscrits) et un tournoi en brouillon.
Détails dans [docs/database.md](docs/database.md).

| Rôle        | Email                                          | Mot de passe |
| ----------- | ---------------------------------------------- | ------------ |
| Super admin | `admin@fighthub.test`                          | `password`   |
| Coach       | `coach@fighthub.test` (Atlas Fight Club, Marrakech) | `password`   |
| Coach       | `coach2@fighthub.test` ... `coach9@fighthub.test` (un ou deux par club) | `password`   |

Ces comptes sont réservés au développement local : en production, définissez un vrai
`SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` (le seeder refuse `password`).

## Commandes (à la racine)

| Commande             | Effet                                                         |
| -------------------- | ------------------------------------------------------------- |
| `npm run dev`        | API Laravel (8010) + serveur Vite (5180) en parallèle         |
| `npm run test`       | Tests backend (Pest, SQLite en mémoire) + frontend (Vitest)   |
| `npm run lint`       | Pint `--test` + ESLint + Prettier `--check`                   |
| `npm run format`     | Corrige le formatage (Pint + Prettier)                        |
| `npm run build`      | Build de production du frontend (`frontend/dist`)             |
| `npm run db:up`      | Démarre MySQL + Adminer                                       |
| `npm run db:down`    | Arrête les conteneurs (les données restent dans le volume)    |
| `npm run setup`      | Installe les dépendances backend/frontend, clé, migrations    |

Commandes utiles côté backend : `cd backend && php artisan migrate:fresh --seed`,
`php artisan test --filter=Health`, `vendor/bin/pint`.

## Ports

| Service      | Adresse                       | Notes                                    |
| ------------ | ----------------------------- | ---------------------------------------- |
| API Laravel  | http://localhost:8010         | `GET /api/health`                        |
| Frontend     | http://localhost:5180         | `strictPort` : échoue si le port est pris |
| MySQL        | 127.0.0.1:3310                | base `fighthub`, utilisateur `fighthub`  |
| Adminer      | http://localhost:8084         | serveur `mysql`, utilisateur `fighthub`  |

Ports volontairement évités (autres projets) : 3306, 3307, 3308, 8000, 8081, 8082, 8083,
5173. Les ports Docker sont modifiables dans `.env` (`FORWARD_DB_PORT`,
`FORWARD_ADMINER_PORT`).

Les identifiants des fichiers `.env.example` (`fighthub` / `fighthub`, root `root`) sont
réservés au développement local et ne doivent jamais être utilisés en production.

## Structure

```text
fighthub/
├── backend/            API Laravel 13 (routes/api.php, tests/ Pest, lang/fr)
├── frontend/           React + Vite
│   └── src/
│       ├── pages/      pages associées aux routes
│       ├── components/ composants UI partagés (layout, badges...)
│       ├── features/   code par fonctionnalité (appels API + hooks)
│       ├── lib/        client Axios (api.js), QueryClient
│       ├── hooks/      hooks génériques
│       └── mocks/      mock MSW de l'API de la phase 4 (développement et tests)
├── docker-compose.yml  MySQL 8.4 + Adminer
├── package.json        scripts racine (concurrently)
├── .mcp.json           serveur MCP Laravel Boost (Claude Code)
└── CLAUDE.md           règles du projet pour Claude Code
```

## API

- `GET /api/health` → `{ "status": "ok", "app": "FightHub", "time": "...", "database": "ok" }`
  (HTTP 503 avec `status: "degraded"` et `database: "error"` si MySQL est injoignable).
- Toutes les erreurs sont renvoyées en JSON, avec des messages en français.
- Auth SPA : le frontend appelle `GET /sanctum/csrf-cookie` avant toute requête
  `POST/PUT/PATCH/DELETE` (géré automatiquement par `frontend/src/lib/api.js`).
- Tous les endpoints (auth, profil, codes d'invitation, statistiques), leurs paramètres,
  réponses et erreurs : [docs/api.md](docs/api.md).

## Tester l'authentification

Avec `npm run dev` lancé et les données de démo (`php artisan migrate:fresh --seed`), ouvrir
**http://localhost:5180** :

1. **Super admin** : `/login` avec `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` de
   `backend/.env` (`admin@fighthub.test` / `password` en local). Le tableau de bord affiche
   les vrais chiffres.
2. **Générer un code** : « Générer des codes » (ou `/app/codes`), choisir un club existant
   ou en créer un (nom + ville), puis « Copier le lien d'inscription ».
3. **Se déconnecter** depuis le menu du compte, ouvrir le lien copié
   (`/register?code=FH-…`) : le code est vérifié et le club s'affiche, puis créer le compte
   coach. Le coach arrive sur son tableau de bord ; le code passe en « Utilisé ».
4. **Coach de démo** : `coach@fighthub.test` / `password`. Les pages super admin
   (`/app/codes`, `/app/salles`) le renvoient vers son tableau de bord, l'API répond 403.
   Il gère ses combattants dans « Mes fighters » (`/app/fighters`) et sa salle dans
   « Ma salle » (`/app/ma-salle`).
5. **Mot de passe oublié** : en développement `MAIL_MAILER=log`, l'e-mail n'est pas envoyé
   mais écrit dans `backend/storage/logs/laravel.log` : y chercher `reset-password?token` et
   ouvrir ce lien (il pointe vers `http://localhost:5180/reset-password?...`).

Rôles : `super_admin` (l'organisateur, créé uniquement par le seeder depuis `.env`, jamais
par inscription) et `coach` (inscription avec un code d'invitation, qui fixe son club ; ni le
rôle ni le club ne sont modifiables par le coach).

## Feuille de route

- [x] **Phase 0** : mise en place (outillage, Docker, squelettes backend/frontend)
- [x] **Phase 1A** : base de données (schéma, migrations, modèles, seeders), voir
  [docs/database.md](docs/database.md)
- [x] **Phase 1B** : design system « Sous les projecteurs » (verre liquide avec réfraction et verre dépoli clair, tokens, composants UI, graphiques, mises en page sans barre latérale) : voir [frontend/DESIGN.md](frontend/DESIGN.md)
- [x] **Phase 2** : authentification et rôles (codes d'invitation), voir
  [docs/api.md](docs/api.md)
- [x] **Phase 3** : clubs et combattants (salles, coachs, fiches, photos), voir
  [docs/api.md](docs/api.md)
- [ ] **Phase 4** : tournois et pesée
- [ ] **Phase 5** : tirage au sort et tableaux
- [ ] **Phase 6** : résultats et export PDF
- [ ] **Phase 7** : finitions
- [ ] **Phase 8** : déploiement
