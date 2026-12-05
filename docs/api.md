# API FightHub

API JSON de `backend/` (Laravel 13), servie sous `/api` (en local : `http://localhost:8010/api`).
Toutes les réponses, erreurs comprises, sont en JSON et en français.

## Conventions

### Authentification (Sanctum SPA, cookie de session)

Le frontend s'authentifie par **cookie de session**, pas par jeton :

1. `GET /sanctum/csrf-cookie` (hors `/api`) dépose le cookie `XSRF-TOKEN`.
2. Chaque requête `POST`, `PUT`, `PATCH`, `DELETE` renvoie sa valeur dans l'en-tête
   `X-XSRF-TOKEN` (Axios le fait seul avec `withXSRFToken`, voir `frontend/src/lib/api.js`).
3. Les requêtes doivent venir d'un domaine « stateful » (`SANCTUM_STATEFUL_DOMAINS`,
   `localhost:5180` en local) avec les cookies (`withCredentials`).

Un client en ligne de commande doit donc envoyer `Origin: http://localhost:5180` et
`Referer: http://localhost:5180/`, garder les cookies (`curl -b jar -c jar`) et recopier le
cookie `XSRF-TOKEN` (décodé) dans `X-XSRF-TOKEN`.

| Colonne « Accès » | Signification                                                  |
| ----------------- | -------------------------------------------------------------- |
| Public            | Aucune session requise                                         |
| Connecté          | Session valide (`auth:sanctum`), sinon **401**                 |
| Super admin       | Connecté **et** rôle `super_admin`, sinon **403** (coach)      |
| Coach             | Connecté **et** rôle `coach`, sinon **403** `Vous n'avez pas accès à cette action.` |

Toutes les routes connectées passent aussi par le middleware `active`
(`App\Http\Middleware\EnsureAccountIsActive`) : un compte désactivé par le super admin est
déconnecté à sa requête suivante (session invalidée) et reçoit **401**
`{ "message": "Compte désactivé, contactez l’organisateur." }`.

### Erreurs

| Code | Quand                                   | Corps                                                         |
| ---- | --------------------------------------- | ------------------------------------------------------------- |
| 401  | Pas de session, ou compte désactivé     | `{ "message": "Non authentifié." }` / `Compte désactivé, contactez l’organisateur.` |
| 403  | Coach sur un endpoint super admin, connexion d'un compte désactivé | `{ "message": "Cette action est réservée au super administrateur." }` |
| 404  | Ressource ou route inconnue, combattant d'un autre club pour un coach | `{ "message": "Non trouvé" }`                                 |
| 409  | Action impossible dans l'état actuel    | `{ "message": "..." }`                                        |
| 419  | Jeton CSRF expiré                       | `{ "message": "Page expirée" }` (le frontend rafraîchit le cookie et rejoue une fois) |
| 422  | Validation                              | `{ "message": "...", "errors": { "champ": ["..."] } }`        |
| 429  | Trop de requêtes (en-tête `Retry-After`) | `{ "message": "Trop de tentatives. Veuillez réessayer dans quelques instants." }` |

En local (`APP_DEBUG=true`), les erreurs contiennent aussi `exception`, `file` et `trace`.

### Limites de débit

| Limiteur            | Endpoints                                    | Limite                                   |
| ------------------- | -------------------------------------------- | ---------------------------------------- |
| `login`             | `POST /auth/login`                           | 5 / minute par e-mail + IP               |
| `register`          | `POST /auth/register`                        | 10 / minute par IP                       |
| `invite-code-check` | `GET /invite-codes/check`                    | 20 / minute par IP                       |
| `password-reset`    | `POST /auth/forgot-password`, `/reset-password` | 5 / minute par e-mail + IP, 20 / minute par IP |

Définis dans `app/Providers/AppServiceProvider.php`.

### Objets

**Utilisateur** (`UserResource`) :

```json
{
  "id": 2,
  "name": "Youssef El Amrani",
  "email": "coach@fighthub.test",
  "phone": "0612345678",
  "role": "coach",
  "role_label": "Coach",
  "club": { "id": 1, "name": "Atlas Fight Club", "slug": "atlas-fight-club", "city": "Marrakech" },
  "created_at": "2026-11-29T11:35:53+01:00"
}
```

`role` : `super_admin` (« Super administrateur ») ou `coach` (« Coach »). `club` vaut `null`
pour le super admin. `deactivated_at` (ISO 8601 ou `null`) : date de désactivation du compte
par le super admin.

**Code d'invitation** (`InviteCodeResource`) :

```json
{
  "id": 19,
  "code": "FH-XC5Z-CV38",
  "status": "usable",
  "status_label": "Disponible",
  "registration_url": "http://localhost:5180/register?code=FH-XC5Z-CV38",
  "club": { "id": 7, "name": "Riad Boxing", "city": "Safi" },
  "creator": { "id": 1, "name": "Super Admin" },
  "used_by": null,
  "used_at": null,
  "expires_at": "2026-12-06T23:59:59+01:00",
  "revoked_at": null,
  "created_at": "2026-11-29T11:35:43+01:00"
}
```

- `status` est calculé (`App\Enums\InviteCodeStatus`), dans cet ordre de priorité :
  `used` « Utilisé », `revoked` « Révoqué », `expired` « Expiré », sinon `usable` « Disponible ».
- `registration_url` : lien d'inscription de la SPA (`FRONTEND_URL`, première valeur), `null`
  si le code n'est plus disponible.
- `used_by` : `{ id, name, email }` du coach inscrit avec le code, ou `null`.
- Dates en ISO 8601, heure de Casablanca.

Format d'un code : `FH-XXXX-XXXX`, caractères `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (sans 0/O ni 1/I).

**Combattant** (`FighterResource`) :

```json
{
  "id": 7,
  "first_name": "Yassine",
  "last_name": "El Amrani",
  "full_name": "Yassine El Amrani",
  "birth_date": "2006-03-14",
  "age": 20,
  "sex": "male",
  "sex_label": "Masculin",
  "weight_kg": 62.5,
  "height_cm": 175,
  "level": "intermediate",
  "level_label": "Intermédiaire",
  "license_number": "LIC-001",
  "photo_url": "http://localhost:8010/storage/fighters/0199….webp",
  "photo_thumb_url": "http://localhost:8010/storage/fighters/0199…-thumb.webp",
  "record": { "wins": 12, "losses": 3, "draws": 1, "text": "12-3-1" },
  "club": { "id": 1, "name": "Atlas Fight Club", "city": "Marrakech", "logo_url": null },
  "notes": "Garde à gauche.",
  "archived_at": null,
  "created_at": "2026-11-29T11:35:53+01:00",
  "updated_at": "2026-11-29T11:35:53+01:00"
}
```

- `age` est calculé aujourd'hui (Casablanca), jamais stocké.
- `weight_kg` est un nombre (2 décimales au maximum).
- `photo_url` (600 × 600) et `photo_thumb_url` (160 × 160) : URL absolues WebP, `null` sans photo.
- `archived_at` : date d'archivage (soft delete), `null` pour une fiche active.

**Club** (`ClubResource`) :

```json
{
  "id": 1,
  "name": "Atlas Fight Club",
  "slug": "atlas-fight-club",
  "city": "Marrakech",
  "phone": "0524000000",
  "logo_url": "http://localhost:8010/storage/clubs/0199….webp",
  "counts": {
    "coaches": 2,
    "active_coaches": 2,
    "fighters": 14,
    "archived_fighters": 1,
    "usable_invite_codes": 1
  },
  "coaches": [Utilisateur, …],
  "created_at": "2026-11-28T12:00:00+01:00",
  "updated_at": "2026-11-28T12:00:00+01:00"
}
```

- `logo_url` : URL absolue du logo WebP (400 × 400), ou `null`.
- `counts.fighters` ne compte que les fiches actives ; `archived_fighters` les archivées.
- `coaches` n'est présent que sur le détail d'un club (`GET /admin/clubs/{id}`, `GET /my-club`
  et les réponses des modifications), triés par nom.

### Images (photos et logos)

Envoi en `multipart/form-data`. Formats JPG, PNG ou WebP, **3 Mo au maximum**, de 100 à
8000 px de côté. L'image est convertie en **WebP** (Intervention Image 4, pilote GD) sur le
disque `public` (`storage/app/public`, servi sous `/storage` : `php artisan storage:link`) :

| Image              | Fichiers                                                        |
| ------------------ | --------------------------------------------------------------- |
| Photo de combattant | `fighters/{uuid}.webp` 600 × 600 (recadrage carré centré) + `fighters/{uuid}-thumb.webp` 160 × 160 |
| Logo de club        | `clubs/{uuid}.webp` 400 × 400 (l'image entière, marges transparentes) |

Chaque envoi prend un nouveau nom (pas de cache périmé) et supprime les anciens fichiers. Les
fichiers d'un combattant sont gardés à l'archivage et supprimés à la suppression définitive ;
le logo est supprimé avec le club. Erreurs **422** : `La photo ne doit pas dépasser 3 Mo.`,
`La photo doit être une image JPG, PNG ou WebP.`, `La photo doit mesurer entre 100 et 8000 pixels de côté.`,
`Cette image n’a pas pu être lue. Essayez un autre fichier JPG, PNG ou WebP.` (`Le logo …` pour
un logo).

## Authentification

### `POST /api/auth/login`

Accès : public, limité (`login`).

| Paramètre  | Type    | Règles                    |
| ---------- | ------- | ------------------------- |
| `email`    | string  | obligatoire, e-mail       |
| `password` | string  | obligatoire               |
| `remember` | boolean | facultatif (« Se souvenir de moi ») |

- **200** `{ "data": Utilisateur }`. La session est régénérée ; avec `remember`, un cookie
  « remember me » est posé.
- **422** identifiants faux : `errors.email = ["Ces identifiants ne correspondent pas à nos enregistrements."]`.
- **403** compte désactivé par le super admin (seulement si le mot de passe est juste) :
  `{ "message": "Compte désactivé, contactez l’organisateur." }`. Aucune session n'est ouverte.
- **429** après 5 tentatives en une minute : `Tentatives de connexion trop nombreuses. Veuillez essayer de nouveau dans N secondes.`

### `POST /api/auth/logout`

Accès : connecté. Déconnecte, invalide la session et régénère le jeton CSRF.

- **204** sans corps. **401** si déjà déconnecté.

### `GET /api/auth/me`

Accès : connecté.

- **200** `{ "data": Utilisateur }` (rôle, libellé du rôle, club).
- **401** `{ "message": "Non authentifié." }` hors session (le frontend traduit en `null`).

### `POST /api/auth/register`

Accès : public, limité (`register`). Inscription d'un **coach** avec un code d'invitation.

| Paramètre               | Type   | Règles                                                     |
| ----------------------- | ------ | ---------------------------------------------------------- |
| `code`                  | string | obligatoire, code utilisable (casse et espaces ignorés)    |
| `name`                  | string | obligatoire, 255 max                                       |
| `email`                 | string | obligatoire, e-mail, unique                                |
| `phone`                 | string | obligatoire, numéro marocain (`06…`, `07…`, `05…`, `+212…`), enregistré sous la forme `0612345678` |
| `password`              | string | obligatoire, 8 caractères min., au moins une lettre et un chiffre |
| `password_confirmation` | string | identique à `password`                                     |

`role` et `club_id` ne sont **jamais** lus : le compte est toujours un coach, rattaché au club
du code. Le code est verrouillé (`SELECT … FOR UPDATE`) pendant la transaction et marqué
utilisé de façon atomique : deux inscriptions avec le même code ne peuvent pas réussir toutes
les deux.

- **201** `{ "data": Utilisateur }`, le coach est connecté (session régénérée).
- **422** code inconnu, utilisé, expiré ou révoqué : toujours le même message,
  `errors.code = ["Ce code d’invitation n’est pas valide. Vérifiez-le ou demandez un nouveau code à l’organisateur."]`.
  Autres champs : messages de validation en français. Le code n'est pas consommé.

### `GET /api/invite-codes/check?code=FH-XXXX-XXXX`

Accès : public, limité (`invite-code-check`). Vérification avant inscription.

- **200** `{ "data": { "code": "FH-XC5Z-CV38", "club": { "name": "Atlas Fight Club", "city": "Marrakech" } } }`
- **422** pour tout code refusé (absent, mal formé, inconnu, utilisé, expiré, révoqué) : le
  même message générique que l'inscription, sans dire pourquoi.

### `POST /api/auth/forgot-password`

Accès : public, limité (`password-reset`).

| Paramètre | Type   | Règles              |
| --------- | ------ | ------------------- |
| `email`   | string | obligatoire, e-mail |

- **200** `{ "message": "Si un compte existe avec cette adresse, un lien de réinitialisation vient d’y être envoyé." }`,
  que le compte existe ou non (et même si le courtier limite les envois : un lien par minute et
  par compte).
- **422** e-mail absent ou mal formé.

L'e-mail (`App\Notifications\ResetPasswordNotification`, en français) contient le lien
`{FRONTEND_URL}/reset-password?token=…&email=…`, valable 60 minutes. En développement
(`MAIL_MAILER=log`), il est écrit dans `backend/storage/logs/laravel.log` (chercher
`reset-password?token`).

### `POST /api/auth/reset-password`

Accès : public, limité (`password-reset`).

| Paramètre               | Type   | Règles                                      |
| ----------------------- | ------ | ------------------------------------------- |
| `token`                 | string | obligatoire (lien de l'e-mail)              |
| `email`                 | string | obligatoire, e-mail                         |
| `password`              | string | obligatoire, mêmes règles qu'à l'inscription |
| `password_confirmation` | string | identique                                   |

- **200** `{ "message": "Votre mot de passe a été réinitialisé. Vous pouvez vous connecter." }`.
  Le jeton « remember me » est renouvelé (les autres appareils mémorisés sont déconnectés).
- **422** jeton faux ou expiré, ou e-mail inconnu (même message) :
  `errors.email = ["Ce lien de réinitialisation n’est pas valide ou a expiré. Demandez un nouveau lien."]`.

## Profil

### `PUT /api/profile`

Accès : connecté.

| Paramètre | Type   | Règles                                                            |
| --------- | ------ | ----------------------------------------------------------------- |
| `name`    | string | obligatoire, 255 max                                              |
| `email`   | string | obligatoire, e-mail, unique (hors compte courant)                 |
| `phone`   | string | numéro marocain ; obligatoire pour un coach, facultatif pour le super admin |

`role` et `club_id` sont ignorés.

- **200** `{ "data": Utilisateur }`. **422** validation (`Un autre compte utilise déjà cette adresse e-mail.`…).

### `PUT /api/profile/password`

Accès : connecté.

| Paramètre               | Type   | Règles                                               |
| ----------------------- | ------ | ---------------------------------------------------- |
| `current_password`      | string | obligatoire, mot de passe actuel                     |
| `password`              | string | obligatoire, règles habituelles, différent de l'actuel |
| `password_confirmation` | string | identique                                            |

- **200** `{ "message": "Votre mot de passe a été modifié." }` (session régénérée, jeton
  « remember me » renouvelé).
- **422** `errors.current_password = ["Le mot de passe actuel est incorrect."]`…


## Combattants

Accès : connecté (super admin et coach), autorisations par `App\Policies\FighterPolicy` :

- le **super admin** voit et modifie tous les combattants de tous les clubs ;
- un **coach** ne voit et ne modifie que les combattants de **son** club. Un combattant d'un
  autre club lui répond **404** `Non trouvé` (son existence n'est jamais révélée), y compris
  archivé.

Les routes `/fighters/{id}…` trouvent aussi les fiches archivées.

### `GET /api/fighters`

Liste paginée (12 par page par défaut).

| Paramètre    | Type    | Règles                                                                 |
| ------------ | ------- | ---------------------------------------------------------------------- |
| `search`     | string  | facultatif, 100 max : chaque mot dans le prénom, le nom ou la licence  |
| `sex`        | string  | facultatif : `male`, `female`                                          |
| `level`      | string  | facultatif : `beginner`, `intermediate`, `advanced`                    |
| `age_min`    | integer | facultatif, 0 à 99 : âge aujourd'hui ≥                                 |
| `age_max`    | integer | facultatif, 0 à 99, ≥ `age_min` : âge aujourd'hui ≤                    |
| `weight_min` | number  | facultatif, kg (`62,5` accepté)                                        |
| `weight_max` | number  | facultatif, kg, ≥ `weight_min`                                         |
| `club_id`    | integer | facultatif, club existant ; **ignoré pour un coach** (toujours son club) |
| `archived`   | string  | facultatif : `without` (défaut, fiches actives) ou `only` (archivées)  |
| `sort`       | string  | facultatif : `name` (défaut, nom puis prénom), `age` (plus jeunes d'abord), `weight` (plus légers d'abord), `record` (plus de victoires, puis moins de défaites), `newest` (plus récents) |
| `direction`  | string  | facultatif : `asc` ou `desc`, inverse l'ordre par défaut du tri        |
| `page`       | integer | facultatif, défaut 1                                                   |
| `per_page`   | integer | facultatif, 5 à 48, défaut 12                                          |

- **200** `{ "data": [Combattant, …], "links": { … }, "meta": { … } }`
- **422** filtre invalide (`L’âge maximum doit être supérieur ou égal à l’âge minimum.`…).

### `GET /api/fighters/{id}`

- **200** `{ "data": Combattant }` (archivé compris). **404** inconnu, ou d'un autre club pour un coach.

### `POST /api/fighters`

JSON, ou `multipart/form-data` pour envoyer la photo dans la même requête.

| Paramètre        | Type    | Règles                                                                 |
| ---------------- | ------- | ---------------------------------------------------------------------- |
| `club_id`        | integer | **super admin : obligatoire**, club existant. **Coach : jamais lu**, la fiche rejoint toujours son club |
| `first_name`     | string  | obligatoire, 2 à 100, lettres (accents compris), espaces, tirets et apostrophes, commence et finit par une lettre |
| `last_name`      | string  | idem                                                                   |
| `birth_date`     | string  | obligatoire, `AAAA-MM-JJ`, **âge de 6 à 60 ans** aujourd'hui           |
| `sex`            | string  | obligatoire : `male`, `female`                                         |
| `weight_kg`      | number  | obligatoire, **20 à 150 kg**, 2 décimales au maximum (`62,5` accepté)   |
| `height_cm`      | integer | facultatif, **100 à 230 cm**                                           |
| `level`          | string  | obligatoire : `beginner`, `intermediate`, `advanced`                   |
| `license_number` | string  | facultatif, 50 max, **unique** (fiches archivées comprises)            |
| `wins`, `losses`, `draws` | integer | facultatifs, 0 à 999, vide = 0                               |
| `notes`          | string  | facultatif, 2000 max                                                   |
| `photo`          | fichier | facultatif, voir [Images](#images-photos-et-logos)                     |

**Doublons** : le même prénom + nom + date de naissance (sans tenir compte des majuscules) ne
peut exister qu'une fois, **dans tous les clubs, fiches archivées comprises**. Le message nomme
le club qui a déjà ce combattant :
`errors.first_name = ["Ce combattant existe déjà au club Casa Kick Team (Casablanca)."]`
(`…, dans les fiches archivées.` si la fiche est archivée).

- **201** `{ "data": Combattant }`.
- **422** par exemple `L’âge doit être compris entre 6 et 60 ans.`,
  `Le poids doit être compris entre 20 et 150 kg.`,
  `La taille doit être comprise entre 100 et 230 cm.`,
  `Le prénom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.`,
  `Ce numéro de licence est déjà attribué à un autre combattant.`,
  `Choisissez le club du combattant.` (super admin).

### `PUT /api/fighters/{id}`

Mêmes champs et règles que la création (JSON), sauf `photo` (interdite ici, voir l'endpoint
dédié). `club_id` : le super admin peut changer le club (facultatif) ; pour un coach il est
ignoré.

- **200** `{ "data": Combattant }`. **409** `Ce combattant est archivé : restaurez sa fiche avant de la modifier.`
- **404** / **422** comme ci-dessus.

### `POST /api/fighters/{id}/photo`

`multipart/form-data`, champ `photo` obligatoire. Remplace la photo (anciens fichiers supprimés).

- **200** `{ "data": Combattant }` avec les nouvelles URL. **409** fiche archivée. **422** image refusée.

### `DELETE /api/fighters/{id}`

**Archive** la fiche (soft delete) : elle quitte la liste active mais garde son palmarès, sa photo
et ses inscriptions.

- **200** `{ "data": Combattant }` avec `archived_at`.
- **409** `Impossible d’archiver ce combattant : il est inscrit au tournoi « Open de Marrakech », qui n’est pas terminé.`
  (inscription dans un tournoi dont le statut n'est pas `completed`).
- **409** `Ce combattant est déjà archivé.`

### `POST /api/fighters/{id}/restore`

- **200** `{ "data": Combattant }` avec `archived_at: null`. **409** `Ce combattant n’est pas archivé.`

### `GET /api/fighters/{id}/registrations`

Tournois où le combattant est inscrit, du tournoi le plus récent au plus ancien (vide pour la
plupart des combattants jusqu'à la phase 4).

```json
{
  "data": [
    {
      "id": 3,
      "status": "weighed_in",
      "status_label": "Pesé",
      "declared_weight_kg": 61.5,
      "weighed_weight_kg": 61.2,
      "weighed_at": "2026-12-20T08:12:00+01:00",
      "tournament": {
        "id": 1, "name": "Open de Marrakech", "city": "Marrakech",
        "starts_on": "2026-12-20", "ends_on": null,
        "status": "weigh_in", "status_label": "Pesée"
      },
      "category": { "id": 12, "name": "Seniors Masculin -63,5 kg" },
      "created_at": "2026-11-29T11:35:53+01:00"
    }
  ]
}
```

`category` vaut `null` tant qu'aucune catégorie n'est attribuée.

## Ma salle (coach)

Toutes ces routes : connecté + `role:coach` (le super admin reçoit **403**). Le club est toujours
celui du coach connecté.

### `GET /api/my-club`

- **200** `{ "data": Club }` avec ses coachs et ses compteurs.

### `PUT /api/my-club`

| Paramètre | Type   | Règles                                                          |
| --------- | ------ | --------------------------------------------------------------- |
| `phone`   | string | présent, numéro marocain ou `null` (enregistré `0612345678`)    |

Le nom et la ville sont réservés au super admin : `name` et `city` sont ignorés.

- **200** `{ "data": Club }`. **422** `Le numéro de téléphone doit être un numéro marocain valide (exemple : 06 12 34 56 78).`

### `POST /api/my-club/logo`

`multipart/form-data`, champ `logo` obligatoire. **200** `{ "data": Club }`. **422** image refusée.

### `GET /api/my-club/stats`

Combattants **actifs** du club par sexe, niveau et catégorie d'âge (groupes d'âge du préréglage
par défaut de `config/fighthub.php`, âge aujourd'hui ; `other` « Hors catégorie » pour les âges
hors de tous les groupes, par exemple 6 à 9 ans).

```json
{
  "data": {
    "active": 14,
    "archived": 1,
    "by_sex": [
      { "value": "male", "label": "Masculin", "count": 9 },
      { "value": "female", "label": "Féminin", "count": 5 }
    ],
    "by_level": [
      { "value": "beginner", "label": "Débutant", "count": 6 },
      { "value": "intermediate", "label": "Intermédiaire", "count": 5 },
      { "value": "advanced", "label": "Avancé", "count": 3 }
    ],
    "by_age_group": [
      { "key": "benjamins", "label": "Benjamins", "age_min": 10, "age_max": 11, "count": 2 },
      …,
      { "key": "other", "label": "Hors catégorie", "age_min": null, "age_max": null, "count": 0 }
    ]
  }
}
```

## Super admin

Toutes ces routes : `auth:sanctum` + `active` + middleware `role:super_admin`
(`App\Http\Middleware\EnsureUserHasRole`), plus `InviteCodePolicy` pour les codes et
`ClubPolicy` pour les clubs.
Un coach reçoit **403** `Cette action est réservée au super administrateur.`

### `GET /api/admin/stats`

- **200**

```json
{
  "data": {
    "clubs": 6,
    "coaches": 9,
    "fighters": 80,
    "usable_invite_codes": 7,
    "tournaments": {
      "total": 2,
      "by_status": [
        { "status": "draft", "label": "Brouillon", "count": 1 },
        { "status": "registration_open", "label": "Inscriptions ouvertes", "count": 1 }
      ]
    }
  }
}
```

`by_status` liste les 7 statuts de tournoi, dans l'ordre chronologique, comptes à zéro inclus.
Les combattants supprimés (soft delete) ne sont pas comptés.

### `GET /api/admin/clubs/options`

- **200** `{ "data": [{ "id": 1, "name": "Atlas Fight Club", "city": "Marrakech" }, …] }`, par nom.


### `GET /api/admin/clubs`

Liste paginée par nom, avec les compteurs de chaque club.

| Paramètre  | Type    | Règles                                      |
| ---------- | ------- | ------------------------------------------- |
| `search`   | string  | facultatif, 100 max : nom ou ville          |
| `city`     | string  | facultatif, ville exacte                    |
| `page`     | integer | facultatif, défaut 1                        |
| `per_page` | integer | facultatif, 5 à 48, défaut 12               |

- **200** `{ "data": [Club, …], "links": { … }, "meta": { … }, "cities": ["Agadir", "Casablanca", …] }`
  (`cities` : toutes les villes qui ont un club, pour le filtre ; `coaches` absent de la liste).

### `GET /api/admin/clubs/{id}`

- **200** `{ "data": Club }` avec ses coachs (actifs et désactivés) et ses compteurs. **404** inconnu.
  Ses codes d'invitation : `GET /api/admin/invite-codes?club_id={id}`.

### `POST /api/admin/clubs`

| Paramètre | Type   | Règles                                                   |
| --------- | ------ | -------------------------------------------------------- |
| `name`    | string | obligatoire, 2 à 255, **unique dans la même ville**      |
| `city`    | string | obligatoire, 2 à 100                                     |
| `phone`   | string | facultatif, numéro marocain                              |

Le slug est généré à partir du nom.

- **201** `{ "data": Club }`. **422** `Un club porte déjà ce nom dans cette ville.`…

### `PUT /api/admin/clubs/{id}`

Mêmes champs et règles ; le slug suit le nom. **200** `{ "data": Club }`.

### `POST /api/admin/clubs/{id}/logo`

`multipart/form-data`, champ `logo` obligatoire. **200** `{ "data": Club }`. **422** image refusée.

### `DELETE /api/admin/clubs/{id}`

Supprime le club, ses codes d'invitation et son logo.

- **204** sans corps.
- **409** `Impossible de supprimer ce club : il a encore des coachs ou des combattants (archivés compris).`
  (aussi quand des inscriptions à des tournois portent encore ce club).

### `GET /api/admin/coaches`

Liste paginée des coachs, par nom.

| Paramètre  | Type    | Règles                                         |
| ---------- | ------- | ---------------------------------------------- |
| `search`   | string  | facultatif, 100 max : nom ou e-mail            |
| `club_id`  | integer | facultatif, club existant                      |
| `status`   | string  | facultatif : `active` ou `deactivated`         |
| `page`     | integer | facultatif, défaut 1                           |
| `per_page` | integer | facultatif, 5 à 50, défaut 15                  |

- **200** `{ "data": [Utilisateur, …], "links": { … }, "meta": { … } }` (avec `club` et `deactivated_at`).

### `POST /api/admin/coaches/{id}/deactivate`

Désactive le compte : la connexion est refusée (**403**), et ses sessions ouvertes sont
terminées tout de suite (sessions en base supprimées, jeton « remember me » renouvelé, jetons
API supprimés ; le middleware `active` déconnecte aussi toute session restante à sa requête
suivante). Ses combattants restent dans le club.

- **200** `{ "data": Utilisateur }` avec `deactivated_at`. **409** `Ce compte est déjà désactivé.`
- **404** utilisateur inconnu ou qui n'est pas un coach.

### `POST /api/admin/coaches/{id}/reactivate`

- **200** `{ "data": Utilisateur }` avec `deactivated_at: null`. **409** `Ce compte est déjà actif.`
- **404** utilisateur inconnu ou qui n'est pas un coach.

### `GET /api/admin/invite-codes`

Liste paginée, du plus récent au plus ancien.

| Paramètre  | Type    | Règles                                                     |
| ---------- | ------- | ---------------------------------------------------------- |
| `status`   | string  | facultatif : `usable`, `used`, `expired`, `revoked`        |
| `club_id`  | integer | facultatif, club existant                                  |
| `search`   | string  | facultatif, 100 max : code, nom du club ou nom du coach    |
| `page`     | integer | facultatif, défaut 1                                       |
| `per_page` | integer | facultatif, 5 à 50, défaut 15                              |

- **200** `{ "data": [Code, …], "links": { … }, "meta": { "current_page": 1, "last_page": 2, "per_page": 15, "total": 18, … } }`
- **422** filtre invalide.

### `POST /api/admin/invite-codes`

Génère des codes pour un club existant **ou** pour un club créé à la volée.

| Paramètre       | Type    | Règles                                                                 |
| --------------- | ------- | ---------------------------------------------------------------------- |
| `club_id`       | integer | obligatoire sans `new_club`, club existant, interdit avec `new_club`   |
| `new_club.name` | string  | obligatoire sans `club_id`, 2 à 255, unique dans la même ville         |
| `new_club.city` | string  | obligatoire avec `new_club`, 2 à 100                                   |
| `quantity`      | integer | obligatoire, 1 à 20                                                    |
| `expires_at`    | string  | facultatif, `AAAA-MM-JJ`, aujourd'hui ou plus tard ; le code expire à la **fin de ce jour** (Casablanca). `null` = sans expiration |

- **201** `{ "data": [Code, …] }` (les codes générés, avec `registration_url`). Club et codes
  sont créés dans une même transaction.
- **422** par exemple `Choisissez un club ou créez-en un nouveau.`,
  `Ce club existe déjà dans cette ville : choisissez-le dans la liste.`,
  `La date d’expiration doit être aujourd’hui ou plus tard.`

### `POST /api/admin/invite-codes/{id}/revoke`

- **200** `{ "data": Code }` avec `status: "revoked"`.
- **409** `Seul un code encore disponible peut être révoqué.` (code utilisé, expiré ou déjà révoqué).
- **404** code inconnu.

## Santé

### `GET /api/health`

Accès : public. **200** `{ "status": "ok", "app": "FightHub", "time": "…", "database": "ok" }`,
**503** avec `status: "degraded"` si MySQL est injoignable.
