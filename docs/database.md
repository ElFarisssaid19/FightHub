# Base de données FightHub

Schéma de la Phase 1A : migrations, modèles Eloquent, énumérations, factories et seeders de
l'API Laravel (`backend/`). Le schéma fonctionne à l'identique sur **MySQL 8.4** (développement)
et **SQLite en mémoire** (tests) : aucun type de colonne propre à MySQL, aucune colonne `ENUM`
native.

## Conventions

- **Énumérations** : stockées en `string` et castées vers des enums PHP adossés à des chaînes
  (`app/Enums`). Chaque enum expose `label()` (libellé français) et `options()`
  (`[['value' => ..., 'label' => ...], ...]` pour les listes déroulantes).
- **Poids** : en kg, `decimal(5,2)`, castés en `decimal:2` (chaîne `"60.00"` côté PHP). Jamais
  de `float`. Les comparaisons passent par `App\Support\Weight::toHundredths()` (entiers en
  centièmes de kg), donc elles sont exactes.
- **Dates** : `Africa/Casablanca`. Laravel enregistre les dates dans le fuseau de
  l'application, sans conversion : les valeurs stockées sont en heure locale de Casablanca.
- **Âge** : jamais stocké. Il est calculé à partir de `birth_date` (voir
  [Règles d'âge](#règles-dâge)).
- Le combat s'appelle **Bout** (table `bouts`) : `match` est un mot réservé en PHP.

## Diagramme entité-association

```mermaid
erDiagram
    clubs ||--o{ users : "coachs"
    clubs ||--o{ invite_codes : "codes"
    clubs ||--o{ fighters : "combattants"
    clubs ||--o{ registrations : "club (instantané)"
    users ||--o{ invite_codes : "created_by / used_by"
    users ||--o{ tournaments : "created_by"
    users ||--o{ registrations : "registered_by"
    tournaments ||--o{ categories : "catégories"
    tournaments ||--o{ registrations : "inscriptions"
    tournaments ||--o{ bouts : "combats"
    fighters ||--o{ registrations : "inscriptions"
    categories ||--o{ registrations : "catégorie"
    categories ||--o{ bouts : "tableau"
    registrations ||--o{ bouts : "rouge / bleu / vainqueur"
    bouts ||--o{ bouts : "next_bout_id"

    users {
        bigint id PK
        string name
        string email UK
        string role "super_admin | coach"
        bigint club_id FK "null pour le super admin"
        string phone "nullable"
        timestamp deactivated_at "nullable"
    }
    clubs {
        bigint id PK
        string name
        string slug UK
        string city
        string phone "nullable"
        string logo_path "nullable"
    }
    invite_codes {
        bigint id PK
        string code UK "FH-XXXX-XXXX"
        bigint club_id FK
        bigint created_by FK
        bigint used_by FK "nullable"
        timestamp used_at "nullable"
        timestamp expires_at "nullable"
        timestamp revoked_at "nullable"
    }
    fighters {
        bigint id PK
        bigint club_id FK
        string first_name
        string last_name
        date birth_date
        string sex
        decimal weight_kg
        smallint height_cm "nullable"
        string level
        string license_number UK "nullable"
        smallint wins
        smallint losses
        smallint draws
        timestamp deleted_at "soft delete"
    }
    tournaments {
        bigint id PK
        string name
        string slug UK
        string discipline
        string city
        date starts_on
        date ends_on "nullable"
        datetime registration_deadline "nullable"
        decimal weigh_in_tolerance_kg
        string status
        bigint created_by FK
    }
    categories {
        bigint id PK
        bigint tournament_id FK
        string name
        string sex
        tinyint age_min
        tinyint age_max
        decimal weight_min "nullable, exclusif"
        decimal weight_max "nullable, inclusif"
        smallint sort_order
    }
    registrations {
        bigint id PK
        bigint tournament_id FK
        bigint fighter_id FK
        bigint club_id FK "instantané"
        bigint category_id FK "nullable"
        decimal declared_weight_kg
        decimal weighed_weight_kg "nullable"
        datetime weighed_at "nullable"
        string status
        bigint registered_by FK
    }
    bouts {
        bigint id PK
        bigint tournament_id FK
        bigint category_id FK
        tinyint round
        smallint position
        bigint red_registration_id FK "nullable"
        bigint blue_registration_id FK "nullable"
        bigint winner_registration_id FK "nullable"
        string method "nullable"
        string status
        bigint next_bout_id FK "nullable"
        string next_corner "nullable"
        datetime completed_at "nullable"
    }
```

## Tables

Toutes les tables ont `id` et `created_at` / `updated_at`.

### `users` (table Laravel existante, complétée)

| Colonne   | Type                   | Règles                                                     |
| --------- | ---------------------- | ---------------------------------------------------------- |
| `role`    | string(20)             | `UserRole`, défaut `coach`                                 |
| `club_id` | FK `clubs`, nullable   | `null` pour le super admin ; suppression du club restreinte |
| `phone`   | string(30), nullable   |                                                            |
| `deactivated_at` | timestamp, nullable | compte désactivé par le super admin (phase 3) ; `null` = actif |

Le mot de passe est haché par le cast `hashed` ; `password` et `remember_token` sont masqués à
la sérialisation. Helpers : `isSuperAdmin()`, `isCoach()`, `isDeactivated()`, scope `coaches()`.
`deactivate()` remplit `deactivated_at`, renouvelle `remember_token`, supprime les jetons API et,
avec `SESSION_DRIVER=database`, les sessions de l'utilisateur ; `reactivate()` remet
`deactivated_at` à `null`.

### `clubs`

| Colonne     | Type                  | Règles   |
| ----------- | --------------------- | -------- |
| `name`      | string                | indexé   |
| `slug`      | string                | unique   |
| `city`      | string(100)           |          |
| `phone`     | string(30), nullable  |          |
| `logo_path` | string, nullable      | `clubs/{uuid}.webp` sur le disque `public` |

Relations : `coaches()` (utilisateurs `coach` du club), `fighters()`, `inviteCodes()`,
`registrations()`. `Club::uniqueSlug($name)` renvoie un slug libre (`atlas-fight-club-2`...).
`hasMembers()` : le club a encore des coachs, des combattants (archivés compris) ou des
inscriptions. Le fichier du logo est supprimé avec le club (événement `deleted`).
Un club ne peut pas être supprimé tant qu'il a des coachs, des combattants (même supprimés en
soft delete) ou des inscriptions.

### `invite_codes`

| Colonne      | Type                       | Règles                                                     |
| ------------ | -------------------------- | ---------------------------------------------------------- |
| `code`       | string(20)                 | unique, format `FH-XXXX-XXXX`                               |
| `club_id`    | FK `clubs`                 | supprimé avec le club (cascade)                            |
| `created_by` | FK `users`                 | super admin qui a généré le code (suppression restreinte)  |
| `used_by`    | FK `users`, nullable       | coach inscrit avec le code (`null` si l'utilisateur est supprimé) |
| `used_at`    | timestamp, nullable        |                                                            |
| `expires_at` | timestamp, nullable        | `null` = n'expire jamais                                   |
| `revoked_at` | timestamp, nullable        |                                                            |

Code à usage unique : en majuscules, sans caractères ambigus (`0`, `O`, `1`, `I`), alphabet
`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Un code est **utilisable** s'il n'est ni utilisé, ni
révoqué, ni expiré (`expires_at` dans le futur ou `null`).

Helpers : `InviteCode::generateCode()` (code unique en base), `isUsable()`, scope `usable()`,
`markAsUsed(User)`, `revoke()`. `markAsUsed()` fait une mise à jour atomique conditionnée à
`usable()` et renvoie `false` si le code n'était plus utilisable : deux inscriptions
simultanées ne peuvent pas consommer le même code.

### `fighters`

| Colonne          | Type                       | Règles                                   |
| ---------------- | -------------------------- | ---------------------------------------- |
| `club_id`        | FK `clubs`                 | suppression du club restreinte           |
| `first_name`     | string(100)                |                                          |
| `last_name`      | string(100)                |                                          |
| `birth_date`     | date                       | l'âge est calculé, jamais stocké         |
| `sex`            | string(10)                 | `Sex`                                    |
| `weight_kg`      | decimal(5,2)               | dernier poids connu                      |
| `height_cm`      | smallint unsigned, nullable |                                          |
| `level`          | string(20)                 | `FighterLevel`                           |
| `license_number` | string(50), nullable       | unique                                   |
| `photo_path`     | string, nullable           | `fighters/{uuid}.webp` (600 × 600) sur le disque `public` ; vignette `{uuid}-thumb.webp` (160 × 160) à côté |
| `wins` / `losses` / `draws` | smallint unsigned | défaut 0                                 |
| `notes`          | text, nullable             |                                          |
| `deleted_at`     | timestamp, nullable        | soft delete                              |

Index : `(club_id, last_name, first_name)` (liste d'un club triée par nom),
`(last_name, first_name)`.

Les combattants persistent d'un tournoi à l'autre. Ils sont supprimés en **soft delete** pour
que les anciens tournois gardent leur historique (`Registration::fighter()` inclut les
combattants supprimés). Une suppression définitive est refusée tant que le combattant a des
inscriptions.

Accesseurs : `full_name`, `age` (aujourd'hui), `record` (`"12-3-1"` = victoires-défaites-nuls).
Méthodes `ageOn($date)` et `pendingTournamentRegistration()` (première inscription dans un
tournoi pas encore terminé, qui empêche l'archivage). Scopes `forClub($club)`, `search($term)`
(chaque mot doit apparaître dans le prénom, le nom ou le numéro de licence),
`agedBetween($min, $max)` (âge aujourd'hui, bornes incluses) et
`sameIdentity($firstName, $lastName, $birthDate)` (même identité sans tenir compte des
majuscules, fiches archivées comprises : règle anti-doublon de l'API). Les fichiers de la
photo sont gardés à l'archivage et supprimés à la suppression définitive (événement
`forceDeleted`).

### `tournaments`

| Colonne                 | Type                  | Règles                       |
| ----------------------- | --------------------- | ---------------------------- |
| `name`                  | string                |                              |
| `slug`                  | string                | unique                       |
| `discipline`            | string(20)            | `Discipline`                 |
| `city`                  | string(100)           |                              |
| `venue`                 | string, nullable      |                              |
| `starts_on`             | date                  | date de référence pour l'âge |
| `ends_on`               | date, nullable        |                              |
| `registration_deadline` | datetime, nullable    |                              |
| `weigh_in_tolerance_kg` | decimal(4,2)          | défaut 0                     |
| `status`                | string(30)            | `TournamentStatus`, défaut `draft` |
| `description`           | text, nullable        |                              |
| `created_by`            | FK `users`            | suppression restreinte       |

Index : `(status, starts_on)`, `starts_on`.

Helpers : `findCategoryFor(Fighter, $weight)` (voir plus bas), scopes `withStatus(...$statuses)`,
`openForRegistration()`, `published()` (tout sauf `draft`), `Tournament::uniqueSlug()`.

### `categories`

| Colonne         | Type                      | Règles                                   |
| --------------- | ------------------------- | ---------------------------------------- |
| `tournament_id` | FK `tournaments`          | cascade                                  |
| `name`          | string                    | ex. « Cadets Masculin -60 kg »           |
| `sex`           | string(10)                | `Sex`                                    |
| `age_min`       | tinyint unsigned          | inclusif                                 |
| `age_max`       | tinyint unsigned          | inclusif                                 |
| `weight_min`    | decimal(5,2), nullable    | **exclusif** ; `null` = pas de borne basse |
| `weight_max`    | decimal(5,2), nullable    | **inclusif** ; `null` = catégorie ouverte (« +91 kg ») |
| `sort_order`    | smallint unsigned         | défaut 0                                 |

Index : `(tournament_id, sort_order)`, `(tournament_id, sex, age_min, age_max)`.

Accesseurs : `label` (« Masculin · 15-16 ans · -60 kg »), `weight_label` (« -60 kg »,
« +91 kg » ou « Toutes catégories »). Méthode `matches(Sex, int $age, $weight)`.

### `registrations`

| Colonne              | Type                     | Règles                                       |
| -------------------- | ------------------------ | -------------------------------------------- |
| `tournament_id`      | FK `tournaments`         | cascade                                      |
| `fighter_id`         | FK `fighters`            | suppression restreinte                       |
| `club_id`            | FK `clubs`               | **instantané** du club au moment de l'inscription |
| `category_id`        | FK `categories`, nullable | `null` si la catégorie est supprimée        |
| `declared_weight_kg` | decimal(5,2)             | saisi à l'inscription                        |
| `weighed_weight_kg`  | decimal(5,2), nullable   | saisi à la pesée                             |
| `weighed_at`         | datetime, nullable       |                                              |
| `status`             | string(20)               | `RegistrationStatus`, défaut `registered`    |
| `registered_by`      | FK `users`               | suppression restreinte                       |

Contraintes et index : unique `(tournament_id, fighter_id)` (une inscription par combattant et
par tournoi), `(tournament_id, category_id, status)`, `(tournament_id, club_id)`.

`club_id` ne suit pas les transferts du combattant : il sert en Phase 5 à éviter que deux
combattants du même club se rencontrent au premier tour. Accesseur `effective_weight_kg` : le
poids de pesée s'il existe, sinon le poids déclaré.

### `bouts`

| Colonne                  | Type                         | Règles                                   |
| ------------------------ | ---------------------------- | ---------------------------------------- |
| `tournament_id`          | FK `tournaments`             | cascade                                  |
| `category_id`            | FK `categories`              | cascade                                  |
| `round`                  | tinyint unsigned             | 1 = premier tour                         |
| `position`               | smallint unsigned            | ordre dans le tour                       |
| `red_registration_id`    | FK `registrations`, nullable | coin rouge (`null` si l'inscription est supprimée) |
| `blue_registration_id`   | FK `registrations`, nullable | coin bleu                                |
| `winner_registration_id` | FK `registrations`, nullable | vainqueur                                |
| `method`                 | string(20), nullable         | `BoutMethod`                             |
| `status`                 | string(20)                   | `BoutStatus`, défaut `pending`           |
| `next_bout_id`           | FK `bouts`, nullable         | combat suivant du vainqueur (`null` à la suppression) |
| `next_corner`            | string(10), nullable         | `Corner` du vainqueur dans le combat suivant |
| `completed_at`           | datetime, nullable           |                                          |
| `notes`                  | text, nullable               |                                          |

Contraintes et index : unique `(category_id, round, position)` (couvre aussi la lecture d'un
tableau par catégorie et par tour), `(tournament_id, status)`.

Tableaux à élimination directe par catégorie. Relations `red()`, `blue()`, `winner()`,
`nextBout()`, `previousBouts()`. Helpers : `isBye()`, `loser()` (`null` tant qu'il n'y a pas de
vainqueur ou pour une exemption), `cornerOf(Registration)`.

## Énumérations

| Enum                 | Valeur → libellé français                                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UserRole`           | `super_admin` Super administrateur · `coach` Coach                                                                                                               |
| `Sex`                | `male` Masculin · `female` Féminin                                                                                                                               |
| `FighterLevel`       | `beginner` Débutant · `intermediate` Intermédiaire · `advanced` Avancé                                                                                           |
| `Discipline`         | `kickboxing` Kickboxing · `k1` K-1 · `muay_thai` Muay-thaï · `boxing` Boxe anglaise · `mma` MMA                                                                  |
| `TournamentStatus`   | `draft` Brouillon · `registration_open` Inscriptions ouvertes · `registration_closed` Inscriptions clôturées · `weigh_in` Pesée · `drawn` Tirage effectué · `in_progress` En cours · `completed` Terminé |
| `RegistrationStatus` | `registered` Inscrit · `weighed_in` Pesé · `withdrawn` Forfait · `disqualified` Disqualifié                                                                     |
| `BoutStatus`         | `pending` À disputer · `completed` Terminé · `bye` Exempt                                                                                                        |
| `BoutMethod`         | `decision` Décision · `ko` KO · `tko` KO technique · `walkover` Forfait · `disqualification` Disqualification                                                   |
| `Corner`             | `red` Rouge · `blue` Bleu                                                                                                                                        |

## Règles d'âge

- L'âge n'est jamais stocké : il est calculé à partir de `birth_date`, dans le fuseau
  `Africa/Casablanca`.
- `Fighter::ageOn($date)` donne l'âge en années révolues à une date. `Fighter::age` est l'âge
  aujourd'hui.
- **Pour un tournoi, l'âge qui compte est l'âge à la date de début (`starts_on`)**. Un
  combattant de 15 ans qui a 16 ans le jour du tournoi concourt chez les 16 ans.
- Un combattant né un 29 février prend un an le 1er mars les années non bissextiles.

## Règles de poids

- Une catégorie = sexe + tranche d'âge (bornes incluses) + tranche de poids.
- `weight_min` est **exclusif**, `weight_max` est **inclusif**. Un « -60 kg » qui suit un
  « -55 kg » accepte plus de 55,00 kg et jusqu'à 60,00 kg inclus : 55,00 kg va en -55 kg et
  55,01 kg en -60 kg.
- `weight_max = null` : catégorie ouverte (« +91 kg » accepte plus de 91,00 kg).
  `weight_min = null` : pas de borne basse (première catégorie d'un groupe).
- Le poids qui compte est `Registration::effective_weight_kg` : le poids de pesée s'il existe,
  sinon le poids déclaré.
- `Tournament::findCategoryFor($fighter, $weight)` calcule l'âge du combattant à `starts_on`
  et renvoie la première catégorie compatible par `sort_order` (ou `null`). Si la relation
  `categories` est déjà chargée, la méthode ne fait aucune requête (pratique pour placer de
  nombreux combattants d'un coup).

## Comportement à la suppression

| Supprimer...        | Effet                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------- |
| un club             | **refusé** s'il reste des coachs, des combattants (même en soft delete) ou des inscriptions ; ses codes d'invitation et son logo sont supprimés |
| un utilisateur      | **refusé** s'il a créé des codes, des tournois ou des inscriptions ; `invite_codes.used_by` passe à `null` |
| un combattant       | soft delete (historique conservé) ; archivage refusé par l'API s'il est inscrit à un tournoi non terminé ; suppression définitive **refusée** s'il a des inscriptions ; photo supprimée à la suppression définitive |
| un tournoi          | supprime ses catégories, inscriptions et combats (cascade)                                |
| une catégorie       | supprime ses combats ; les inscriptions restent avec `category_id = null`                 |
| une inscription     | les coins / vainqueur des combats qui la référencent passent à `null`                     |
| un combat           | `next_bout_id` des combats précédents passe à `null`                                      |

## Préréglages de catégories

> **Valeurs par défaut, pas des règles officielles de fédération.** Elles s'inspirent des
> catégories courantes du kickboxing amateur et doivent être vérifiées par rapport au
> règlement de chaque compétition.

Les préréglages sont dans `backend/config/fighthub.php` (`category_presets`) et se modifient
directement dans ce fichier. `App\Support\CategoryPresets` les transforme en lignes de
catégories (noms en français, `sort_order` 1, 2, 3...) que la Phase 4 utilisera pour générer
les catégories d'un tournoi en un clic :

```php
$tournament->categories()->createMany(app(CategoryPresets::class)->rows());
// Filtrer : rows($preset, ['cadets', 'juniors'], [Sex::Female])
```

Format : pour chaque groupe d'âge, la liste des **limites hautes** par sexe. Chaque limite
devient une catégorie « -X kg » dont la borne basse (exclusive) est la limite précédente ; la
première n'a pas de borne basse. Avec `open_class`, une catégorie « +X kg » est ajoutée après
la dernière limite. Il n'y a donc ni trou ni chevauchement : tout combattant de 10 à 60 ans
tombe dans exactement une catégorie (vérifié par les tests).

Préréglage `kickboxing_amateur` (par défaut, 90 catégories) :

| Groupe    | Âges  | Masculin (limites, kg)                          | Féminin (limites, kg)        |
| --------- | ----- | ----------------------------------------------- | ---------------------------- |
| Benjamins | 10-11 | 28, 32, 37, 42, 47, 52, +52                     | 28, 32, 37, 42, 47, +47      |
| Minimes   | 12-13 | 32, 37, 42, 47, 52, 57, 63, +63                 | 32, 37, 42, 47, 52, 57, +57  |
| Cadets    | 14-15 | 42, 47, 52, 57, 63, 69, 74, +74                 | 42, 46, 50, 55, 60, 65, +65  |
| Juniors   | 16-17 | 51, 54, 57, 60, 63.5, 67, 71, 75, 81, 86, 91, +91 | 48, 52, 56, 60, 65, 70, +70 |
| Seniors   | 18-40 | 51, 54, 57, 60, 63.5, 67, 71, 75, 81, 86, 91, +91 | 48, 52, 56, 60, 65, 70, +70 |
| Vétérans  | 41-60 | 60, 67, 75, 81, 91, +91                         | 56, 65, +65                  |

## Seeders et données de démo

```bash
cd backend
php artisan migrate:fresh --seed
```

- **Toujours** (`SuperAdminSeeder`) : le super admin défini par `SUPER_ADMIN_NAME`,
  `SUPER_ADMIN_EMAIL` et `SUPER_ADMIN_PASSWORD` dans `backend/.env`. Le seeder est idempotent :
  un compte existant garde son mot de passe et retrouve le rôle `super_admin`. En production,
  il refuse un mot de passe vide ou un mot de passe d'exemple (`password`...).
- **En local uniquement** (`DemoSeeder`, jamais en production) : 6 clubs fictifs (Marrakech,
  Chichaoua, Casablanca, Agadir, Rabat, Fès), 1 ou 2 coachs par club, des codes d'invitation
  dans tous les états (utilisés, utilisables, sans expiration, expiré, révoqué), 80 combattants
  de 10 à 40 ans aux noms marocains, l'« Open de Marrakech de Kickboxing » (inscriptions
  ouvertes, 90 catégories prédéfinies, 40 inscriptions dont 12 pesées et 1 forfait) et la
  « Coupe du Souss de K-1 » (brouillon). Aucun combat : le tirage arrive en Phase 5. Les dates
  des tournois sont relatives au jour du seed. Le seeder ne fait rien si des clubs existent
  déjà.

### Comptes de démo

| Rôle        | Email                                     | Mot de passe | Club                                   |
| ----------- | ----------------------------------------- | ------------ | -------------------------------------- |
| Super admin | `admin@fighthub.test`                     | `password`   | -                                      |
| Coach       | `coach@fighthub.test`                     | `password`   | Atlas Fight Club (Marrakech)           |
| Coach       | `coach2@fighthub.test`                    | `password`   | Atlas Fight Club (Marrakech)           |
| Coach       | `coach3@fighthub.test`                    | `password`   | Club Nour Chichaoua                    |
| Coach       | `coach4@fighthub.test`, `coach5@...`      | `password`   | Casa Kick Team (Casablanca)            |
| Coach       | `coach6@fighthub.test`                    | `password`   | Souss Combat Agadir                    |
| Coach       | `coach7@fighthub.test`, `coach8@...`      | `password`   | Rabat Warriors                         |
| Coach       | `coach9@fighthub.test`                    | `password`   | Fès Fighting Academy                   |

Le super admin utilise les valeurs de `backend/.env` (`.env.example` : `admin@fighthub.test` /
`password`, réservées au développement local). Les noms des coachs générés changent à chaque
seed ; le tableau des comptes s'affiche à la fin de `db:seed`.

## Factories

Chaque modèle a une factory. États utiles :

- `User` : `coach(?Club)`, `superAdmin()`, `unverified()`.
- `InviteCode` : `used(?User)`, `expired()`, `revoked()`, `withoutExpiry()`.
- `Fighter` : `male()`, `female()`, `aged(int)`, `level(FighterLevel)`, `beginner()`,
  `advanced()`, `withoutLicense()`. Poids et taille réalistes selon l'âge et le sexe ; palmarès
  cohérent avec le niveau.
- `Tournament` : `draft()`, `registrationOpen()`, `completed()`, `inStatus(TournamentStatus)`,
  `startingOn($date)`, `withPresetCategories(?string $preset)`.
- `Category` : `male()`, `female()`, `ages($min, $max)`, `weights($min, $max)`, `openClass($above)`.
- `Registration` : `weighedIn(?$weight)`, `withdrawn()`, `disqualified()`, `inMatchingCategory()`.
  Le club est copié depuis le combattant et l'inscription est faite par un coach de ce club.
- `Bout` : `between($red, $blue)`, `wonBy($winner, BoutMethod)`, `bye($registration)`,
  `feeding($nextBout, Corner)`, `round(int)`.
