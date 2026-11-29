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

### Erreurs

| Code | Quand                                   | Corps                                                         |
| ---- | --------------------------------------- | ------------------------------------------------------------- |
| 401  | Pas de session                          | `{ "message": "Non authentifié." }`                           |
| 403  | Coach sur un endpoint super admin       | `{ "message": "Cette action est réservée au super administrateur." }` |
| 404  | Ressource ou route inconnue             | `{ "message": "Non trouvé" }`                                 |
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
pour le super admin.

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

## Super admin

Toutes ces routes : `auth:sanctum` + middleware `role:super_admin`
(`App\Http\Middleware\EnsureUserHasRole`), plus `InviteCodePolicy` pour les codes.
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
