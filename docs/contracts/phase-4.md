# Contrat d'API : Phase 4 (tournois, catégories, inscriptions, pesée)

| | |
| --- | --- |
| Statut | **Questions tranchées** (voir [Décisions](#15-décisions)) : rien n'est implémenté tant que le frontend et le backend n'ont pas validé ce document |
| Version | 0.3 (5 décembre 2026) : une inscription en attente de décision porte `available_decisions` et `proposed_category` (décision 13) ; messages de pesée exacts pour chaque cas (décision 14). 0.2 : les 12 questions ouvertes de la v0.1 sont tranchées et intégrées |
| Frontend (`frontend/`) | Said |
| Backend (`backend/`) | le binôme |
| S'appuie sur | [docs/api.md](../api.md) (conventions, erreurs, objets existants) et [docs/database.md](../database.md) (schéma, règles d'âge et de poids) |

Ce document est la **source de vérité** de la Phase 4 pour les deux côtés. Tout changement
(endpoint, champ, code HTTP, message, règle) est d'abord écrit ici et validé par les deux avant
d'être implémenté (voir la section « Team » de [CLAUDE.md](../../CLAUDE.md)). Une fois la phase
livrée, le backend reporte les endpoints dans [docs/api.md](../api.md) ; ce fichier reste
l'historique de ce qui a été convenu.

## Sommaire

1. [Vue d'ensemble des endpoints](#1-vue-densemble-des-endpoints)
2. [Conventions](#2-conventions)
3. [Énumérations](#3-énumérations)
4. [Règles métier](#4-règles-métier)
5. [Objets](#5-objets)
6. [Endpoints super admin : tournois](#6-endpoints-super-admin--tournois)
7. [Endpoints super admin : catégories](#7-endpoints-super-admin--catégories)
8. [Endpoints super admin : inscriptions](#8-endpoints-super-admin--inscriptions)
9. [Endpoints super admin : pesée](#9-endpoints-super-admin--pesée)
10. [Endpoints coach](#10-endpoints-coach)
11. [Changement d'un endpoint de la phase 3 : `PUT /api/fighters/{fighter}`](#11-changement-dun-endpoint-de-la-phase-3--put-apifightersfighter)
12. [Catalogue des messages d'erreur](#12-catalogue-des-messages-derreur)
13. [Notes d'implémentation et tâches backend](#13-notes-dimplémentation-et-tâches-backend)
14. [Hors périmètre (phases 5 et 6)](#14-hors-périmètre-phases-5-et-6)
15. [Décisions](#15-décisions)

## 1. Vue d'ensemble des endpoints

Tous sous `/api`. `{tournament}`, `{category}` et `{registration}` sont des identifiants
numériques. Les routes imbriquées sont **scopées** : une catégorie ou une inscription qui
n'appartient pas au tournoi de l'URL répond **404**.

### Super admin (`auth:sanctum` + `active` + `role:super_admin`)

| Méthode | Chemin | Rôle |
| ------- | ------ | ---- |
| GET | `/admin/tournaments` | Liste paginée (filtre statut, recherche) |
| POST | `/admin/tournaments` | Créer (toujours en brouillon) |
| GET | `/admin/tournaments/{tournament}` | Détail : compteurs par statut, catégories avec compteurs, transitions |
| PUT | `/admin/tournaments/{tournament}` | Modifier |
| DELETE | `/admin/tournaments/{tournament}` | Supprimer (brouillon uniquement) |
| POST | `/admin/tournaments/{tournament}/transition` | Changer de statut |
| GET | `/admin/category-presets` | Préréglages disponibles (décision 9) |
| GET | `/admin/tournaments/{tournament}/categories` | Catégories du tournoi |
| POST | `/admin/tournaments/{tournament}/categories` | Créer une catégorie |
| POST | `/admin/tournaments/{tournament}/categories/generate` | Générer depuis un préréglage |
| PUT | `/admin/tournaments/{tournament}/categories/order` | Réordonner |
| PUT | `/admin/tournaments/{tournament}/categories/{category}` | Modifier une catégorie |
| DELETE | `/admin/tournaments/{tournament}/categories/{category}` | Supprimer une catégorie |
| GET | `/admin/tournaments/{tournament}/registrations` | Liste paginée (club, catégorie, statut, recherche) |
| POST | `/admin/tournaments/{tournament}/registrations/preview` | Aperçu sans enregistrer (décision 9) |
| POST | `/admin/tournaments/{tournament}/registrations` | Inscription groupée, tous clubs |
| GET | `/admin/tournaments/{tournament}/registrations/export` | Export CSV |
| PUT | `/admin/tournaments/{tournament}/registrations/{registration}` | Modifier le poids déclaré |
| DELETE | `/admin/tournaments/{tournament}/registrations/{registration}` | Retirer (supprimer ou forfait) |
| POST | `/admin/tournaments/{tournament}/registrations/{registration}/disqualify` | Disqualifier |
| POST | `/admin/tournaments/{tournament}/registrations/{registration}/reinstate` | Réintégrer un forfait ou un disqualifié (décision 6) |
| POST | `/admin/tournaments/{tournament}/registrations/{registration}/weigh` | Saisir le poids de pesée |
| POST | `/admin/tournaments/{tournament}/registrations/{registration}/move` | Changer de catégorie après la pesée |
| POST | `/admin/tournaments/{tournament}/registrations/{registration}/keep` | Maintenir dans sa catégorie un combattant pesé sous la limite basse (décision 4) |
| POST | `/admin/tournaments/{tournament}/registrations/{registration}/absent` | Absent à la pesée (forfait) |
| POST | `/admin/tournaments/{tournament}/registrations/{registration}/undo-weigh` | Annuler la pesée |
| GET | `/admin/tournaments/{tournament}/weigh-in/progress` | Avancement de la pesée |

### Coach (`auth:sanctum` + `active` + `role:coach`)

| Méthode | Chemin | Rôle |
| ------- | ------ | ---- |
| GET | `/tournaments` | Tournois publiés (tout sauf brouillon) |
| GET | `/tournaments/{tournament}` | Détail, catégories avec compteurs, inscriptions de son club |
| POST | `/tournaments/{tournament}/registrations/preview` | Aperçu des catégories, sans enregistrer |
| POST | `/tournaments/{tournament}/registrations` | Inscription groupée de ses combattants |
| PUT | `/tournaments/{tournament}/registrations/{registration}` | Modifier le poids déclaré |
| DELETE | `/tournaments/{tournament}/registrations/{registration}` | Retirer (supprimer ou forfait) |

Le super admin qui appelle une route coach reçoit **403** `Vous n'avez pas accès à cette action.`
(comme `/my-club`) ; un coach qui appelle une route `/admin` reçoit **403**
`Cette action est réservée au super administrateur.`

## 2. Conventions

Tout ce qui est décrit dans [docs/api.md](../api.md#conventions) s'applique sans changement :
cookie Sanctum + `X-XSRF-TOKEN`, middleware `active`, erreurs JSON en français, `APP_DEBUG`
qui ajoute `exception`/`file`/`trace` en local. Rappel et compléments :

### Réponses

- Un objet : `{ "data": { … } }`. Une liste non paginée : `{ "data": [ … ] }`.
- Une création : **201**. Une suppression : **204** sans corps.
- Certaines réponses ajoutent des clés à côté de `data` (`reassignment`, `status_counts`) :
  c'est le mécanisme `additional()` des ressources Laravel, déjà utilisé pour `cities` sur
  `GET /admin/clubs`.

### Pagination

Format standard des collections de ressources Laravel, identique aux listes existantes
(`/fighters`, `/admin/clubs`, `/admin/invite-codes`) :

```json
{
  "data": [ … ],
  "links": {
    "first": "http://localhost:8010/api/admin/tournaments?page=1",
    "last": "http://localhost:8010/api/admin/tournaments?page=3",
    "prev": null,
    "next": "http://localhost:8010/api/admin/tournaments?page=2"
  },
  "meta": {
    "current_page": 1,
    "from": 1,
    "last_page": 3,
    "links": [
      { "url": null, "label": "&laquo; Précédent", "page": null, "active": false },
      { "url": "http://localhost:8010/api/admin/tournaments?page=1", "label": "1", "page": 1, "active": true },
      { "url": "http://localhost:8010/api/admin/tournaments?page=2", "label": "Suivant &raquo;", "page": 2, "active": false }
    ],
    "path": "http://localhost:8010/api/admin/tournaments",
    "per_page": 12,
    "to": 12,
    "total": 30
  }
}
```

Les filtres sont conservés dans les liens (`withQueryString()`). Le frontend n'utilise que
`meta.current_page`, `meta.last_page` et `meta.total` (comme aujourd'hui).

### Types et formats

| Donnée | En sortie (JSON) | En entrée |
| ------ | ---------------- | --------- |
| Date | `"2027-01-02"` | `AAAA-MM-JJ` |
| Date et heure | ISO 8601 avec décalage, heure de Casablanca : `"2026-12-28T23:59:00+01:00"` | `registration_deadline` : `AAAA-MM-JJTHH:MM` (valeur d'un `<input type="datetime-local">`), lue comme heure de Casablanca |
| Poids (kg) | nombre, 2 décimales au maximum : `62.5`, `60`, `null` | nombre ou chaîne ; la virgule est acceptée (`"62,5"`), 2 décimales au maximum |
| Énumération | `"status": "registration_open"` **et** `"status_label": "Inscriptions ouvertes"` | la valeur (`registration_open`) |

Toutes les comparaisons de poids côté backend passent par `App\Support\Weight::toHundredths()`
(centièmes de kg entiers) : `63.5 + 0.5` vaut exactement `64.00`.

Dans les **messages**, les dates sont au format français (`28/12/2026 à 23:59`), les poids
sans décimales inutiles avec une virgule (`63,5 kg`, `64 kg`, via `Weight::format()`), et les
apostrophes sont typographiques (`’`), comme dans les messages existants.

### Ne pas analyser les messages

Le frontend décide **uniquement** à partir du code HTTP, des champs (`errors.<champ>`,
`reason_code`, `can`, `transitions`, `decision_required`…) et jamais du texte d'un message.
Les messages 409 et les messages métier 422 de ce document (section 12) sont à reproduire tels
quels ; les messages de forme (obligatoire, format, bornes) viennent de
`lang/fr/validation.php`. Une reformulation ultérieure ne doit casser aucun écran.

### Erreurs communes à tous les endpoints de ce document

| Code | Quand | Corps |
| ---- | ----- | ----- |
| 401 | Pas de session, ou compte désactivé | `{ "message": "Non authentifié." }` / `{ "message": "Compte désactivé, contactez l’organisateur." }` |
| 403 | Mauvais rôle (voir [section 1](#1-vue-densemble-des-endpoints)) | `{ "message": "Cette action est réservée au super administrateur." }` / `{ "message": "Vous n'avez pas accès à cette action." }` |
| 404 | Tournoi, catégorie ou inscription inconnu ; ressource hors du tournoi de l'URL ; pour un coach : tournoi en brouillon, inscription d'un autre club | `{ "message": "Non trouvé" }` |
| 419 | Jeton CSRF expiré (le frontend rafraîchit et rejoue une fois) | `{ "message": "Page expirée" }` |
| 422 | Validation | `{ "message": "…", "errors": { "champ": ["…"] } }` |
| 429 | Limite de débit dépassée (en-tête `Retry-After`) | `{ "message": "Trop de tentatives. Veuillez réessayer dans quelques instants." }` |

Les erreurs **409** (action impossible dans l'état actuel) sont propres à chaque endpoint et
toutes listées.

### Limites de débit (nouvelles)

| Limiteur | Endpoints | Limite |
| -------- | --------- | ------ |
| `registrations-preview` | `POST …/registrations/preview` (coach et super admin) | 60 / minute par utilisateur |
| `registrations` | `POST …/registrations`, inscription groupée (coach et super admin) | 30 / minute par utilisateur |
| `exports` | `GET /admin/tournaments/{tournament}/registrations/export` | 10 / minute par utilisateur |

À définir dans `AppServiceProvider::configureRateLimiting()`, clés
`registrations-preview:{user_id}`, `registrations:{user_id}` et `exports:{user_id}` (décision 12).
Les autres endpoints de la phase n'ont pas de limiteur dédié.

## 3. Énumérations

Valeurs existantes (`app/Enums`), à reprendre telles quelles dans `frontend/src/lib/domain.js` :

| Enum | Valeur → libellé |
| ---- | ---------------- |
| `TournamentStatus` | `draft` Brouillon · `registration_open` Inscriptions ouvertes · `registration_closed` Inscriptions clôturées · `weigh_in` Pesée · `drawn` Tirage effectué · `in_progress` En cours · `completed` Terminé |
| `RegistrationStatus` | `registered` Inscrit · `weighed_in` Pesé · `withdrawn` Forfait · `disqualified` Disqualifié |
| `Discipline` | `kickboxing` Kickboxing · `k1` K-1 · `muay_thai` Muay-thaï · `boxing` Boxe anglaise · `mma` MMA |
| `Sex` | `male` Masculin · `female` Féminin |

Valeurs propres à ce contrat (pas des enums PHP stockés, seulement des valeurs d'API) :

| Champ | Valeurs |
| ----- | ------- |
| Filtre `status` des inscriptions | les 4 `RegistrationStatus` + `active` (`registered` ou `weighed_in`) + `pending_decision` (pesé, décision à prendre) + `kept` (pesé sous la limite basse et maintenu dans sa catégorie) |
| `reason_code` (aperçu, inscription groupée) | `not_found` · `archived` · `already_registered` · `no_category` |
| `weight_check` (inscription pesée) | `within_limits` Dans les limites · `below_minimum` Sous la limite basse · `above_maximum` Au-dessus de la limite (tolérance comprise) · `no_category` Sans catégorie · `null` (pas encore pesé) |
| `available_decisions` (résultat de pesée, inscription en attente de décision) | `keep` Maintenir dans sa catégorie · `move` Changer de catégorie · `disqualify` Disqualifier |
| `can.removal` | `delete` (l'inscription est supprimée) · `withdraw` (elle passe en forfait) · `null` (retrait impossible) |
| Libellés d'action des transitions | voir [4.2](#42-cycle-de-vie-dun-tournoi) |

**Inscription « active »** : statut `registered` ou `weighed_in`. Les inscriptions `withdrawn`
et `disqualified` gardent leur catégorie pour l'historique mais ne comptent plus comme
participants.

## 4. Règles métier

Ces règles sont normatives : le backend les applique, le frontend s'en sert pour ses écrans et
ses textes, mais ne les réimplémente pas (il lit `can`, `transitions` et les erreurs).

### 4.1 Rôles et visibilité

- Seul le **super admin** (l'organisateur) crée et gère les tournois, les catégories, les
  transitions de statut et la pesée.
- Un **coach** ne voit jamais un tournoi en brouillon : il est absent des listes et son détail
  répond **404** (son existence n'est pas révélée).
- Un coach ne voit que les inscriptions **de son club**. Une inscription d'un autre club, même
  dans un tournoi visible, répond **404**. Il voit en revanche les **compteurs** de chaque
  catégorie (tous clubs confondus), sans noms.
- Le club d'une inscription est un **instantané** du club du combattant au moment de
  l'inscription. Il n'est jamais lu dans la requête et ne suit pas un transfert ultérieur.

### 4.2 Cycle de vie d'un tournoi

```mermaid
stateDiagram-v2
    [*] --> draft : création
    draft --> registration_open : Ouvrir les inscriptions (≥ 1 catégorie)
    registration_open --> registration_closed : Clôturer les inscriptions
    registration_closed --> registration_open : Rouvrir les inscriptions
    registration_closed --> weigh_in : Commencer la pesée
    weigh_in --> registration_closed : Revenir aux inscriptions clôturées (personne n'est pesé)
    weigh_in --> drawn : Phase 5
    drawn --> in_progress : Phase 5-6
    in_progress --> completed : Phase 6
```

| De | Vers | Libellé de l'action | Condition (sinon 409) |
| -- | ---- | ------------------- | --------------------- |
| `draft` | `registration_open` | Ouvrir les inscriptions | au moins une catégorie ; date limite absente ou dans le futur |
| `registration_open` | `registration_closed` | Clôturer les inscriptions | aucune |
| `registration_closed` | `registration_open` | Rouvrir les inscriptions | date limite absente ou dans le futur |
| `registration_closed` | `weigh_in` | Commencer la pesée | aucune |
| `weigh_in` | `registration_closed` | Revenir aux inscriptions clôturées | aucune inscription pesée (`weighed_at` non nul : statut `weighed_in`, ou disqualifiée après pesée) |

- Toute autre transition (y compris vers `drawn`, `in_progress`, `completed`, ou vers le
  statut actuel) répond **409**. Ces trois statuts arrivent en phases 5 et 6.
- Un tournoi ne revient jamais en `draft`.
- Ouvrir ou rouvrir les inscriptions avec une date limite passée est refusé (409) :
  l'organisateur modifie d'abord la date limite (décision 2).
- La date limite ne ferme pas le tournoi automatiquement : passé `registration_deadline`, le
  statut reste `registration_open` mais les coachs ne peuvent plus inscrire ni modifier ;
  l'organisateur clôture à la main.
- Les absents déclarés pendant la pesée restent forfaits si l'on revient en
  `registration_closed`.

### 4.3 Ce qui est permis selon le statut

| Action | `draft` | `registration_open` | `registration_closed` | `weigh_in` | `drawn`, `in_progress`, `completed` |
| ------ | :-----: | :-----------------: | :-------------------: | :--------: | :---------------------------------: |
| Coach : voir le tournoi | non (404) | oui | oui | oui | oui |
| SA : modifier nom, ville, lieu, description | oui | oui | oui | oui | oui |
| SA : modifier dates, discipline, date limite, tolérance | oui | oui | oui | non (409) | non (409) |
| SA : supprimer le tournoi | oui | non (409) | non (409) | non (409) | non (409) |
| SA : créer, modifier, supprimer, générer des catégories | oui | oui | oui | non (409) | non (409) |
| SA : réordonner les catégories | oui | oui | oui | oui | oui |
| Coach : inscrire, modifier le poids déclaré | non | oui, **avant la date limite** | non | non | non |
| SA : inscrire (tous clubs), modifier le poids déclaré | non | oui (date limite ignorée) | oui | oui | non |
| Coach et SA : retirer une inscription | non | **suppression** | **forfait** | **forfait** | non |
| SA : disqualifier | non | oui | oui | oui | non |
| SA : réintégrer un forfait ou un disqualifié | non | oui | oui | oui | non |
| SA : pesée (peser, changer de catégorie, maintenir, absent, annuler) | non | non | non | oui | non |
| Recalcul après modification de la date de naissance ou du sexe d'un combattant | - | oui | oui | oui | non |

La ville est traitée comme le lieu (toujours modifiable) ; la tolérance et la date limite comme
les dates (bloquées à la pesée) (décision 3). Le super admin inscrit et modifie les poids
déclarés jusqu'au tirage, date limite ignorée (décision 1).

Le backend expose ces permissions déjà calculées dans `can` (voir
[Tournoi](#51-tournoi-tournamentresource)) : le frontend affiche ou masque les boutons à partir
de `can`, et traite quand même les 409 (l'état peut changer entre l'affichage et le clic).

### 4.4 Catégories

- Une catégorie = **sexe** + tranche d'âge `[age_min, age_max]` (bornes **incluses**, âge au
  `starts_on` du tournoi) + tranche de poids `]weight_min, weight_max]` (`weight_min`
  **exclusif**, `weight_max` **inclusif**, `null` = pas de borne de ce côté). Règles détaillées
  dans [docs/database.md](../database.md#règles-de-poids).
- **Chevauchement interdit** (422, le message nomme la catégorie en conflit). Deux catégories A
  et B du même tournoi se chevauchent si les trois conditions sont vraies :
  1. même sexe ;
  2. âges qui se recouvrent : `A.age_min ≤ B.age_max` **et** `B.age_min ≤ A.age_max` ;
  3. poids qui se recouvrent : `A.min < B.max` **et** `B.min < A.max`, où un `weight_min` nul
     vaut −∞ et un `weight_max` nul vaut +∞.

  Exemple : `]55, 60]` et `]60, 65]` ne se chevauchent pas (`60 < 60` est faux) ; `]55, 60]` et
  `]58, 63]` se chevauchent. Lors d'une modification, la catégorie elle-même est exclue du
  contrôle.
- Sans chevauchement, un combattant correspond à **au plus une** catégorie : `sort_order` ne
  sert qu'à l'affichage (et plus tard à l'ordre des tableaux et du PDF).
- Création, modification, suppression et génération sont possibles **jusqu'au début de la
  pesée** (`draft`, `registration_open`, `registration_closed`), ensuite **409**.
- **Suppression** (décision 7) : refusée (409) si la catégorie porte au moins une inscription
  **active** (`registered` ou `weighed_in`). Sinon elle est supprimée ; ses inscriptions
  `withdrawn` et `disqualified` restent, avec `category_id = null` (la clé étrangère est déjà
  en `nullOnDelete`), et apparaissent « Sans catégorie » dans les listes et l'export.
- **Réaffectation automatique** : après toute opération qui peut changer la catégorie d'un
  combattant, le backend recalcule la catégorie de **chaque inscription active** du tournoi
  (règle de [4.5](#45-attribution-dune-catégorie), avec le poids déclaré) et répond avec un
  objet [Réaffectation](#55-réaffectation) qui dit combien d'inscriptions ont changé de
  catégorie et combien n'en ont plus. Opérations concernées :
  - création d'une catégorie (elle peut accueillir des inscriptions qui n'avaient pas de
    catégorie) ;
  - modification d'une catégorie (sexe, âges ou poids) ;
  - génération depuis un préréglage ;
  - modification de `starts_on` du tournoi (les âges changent).

  La modification de la date de naissance ou du sexe d'un combattant recalcule aussi ses
  inscriptions, mais dans tous ses tournois et sans objet Réaffectation (voir
  [section 11](#11-changement-dun-endpoint-de-la-phase-3--put-apifightersfighter)).

  Une inscription qui ne correspond plus à aucune catégorie reste inscrite avec
  `category: null` (« Sans catégorie ») ; l'organisateur corrige (nouvelle catégorie, poids
  déclaré) ou le coach modifie le poids. Rien n'est supprimé ni retiré automatiquement.
- **Préréglages** : `POST …/categories/generate` crée les catégories d'un préréglage de
  `config/fighthub.php` pour les groupes d'âge et les sexes choisis
  (`App\Support\CategoryPresets::rows($preset, $ageGroups, $sexes)`). Une ligne du préréglage
  qui **chevaucherait** une catégorie existante (doublon exact compris) est **ignorée** et
  listée dans `skipped` avec la catégorie en conflit ; les autres sont créées. Les nouvelles
  catégories prennent les `sort_order` suivant le plus grand existant, dans l'ordre du
  préréglage.

### 4.5 Attribution d'une catégorie

- L'âge qui compte est l'**âge au `starts_on`** du tournoi (`Fighter::ageOn()`), jamais l'âge
  du jour.
- Le poids qui compte est le **poids déclaré** à l'inscription, puis le **poids de pesée**
  pendant la pesée.
- La catégorie est celle que renvoie `Tournament::findCategoryFor($fighter, $weight)` : même
  sexe, âge dans la tranche, poids dans la tranche, **sans tolérance**.
- Aucune catégorie : le combattant est **refusé** avec une raison qui donne le sexe, l'âge au
  tournoi et le poids :
  `Aucune catégorie ne correspond à Adam Benali : Masculin, 9 ans le 02/01/2027, 31,4 kg.`

**Recalcul de la catégorie d'une inscription existante.** Une seule règle, utilisée par la
réaffectation ([4.4](#44-catégories)), la modification du poids déclaré, la réintégration
([4.6](#46-inscriptions)) et la modification d'une fiche
([section 11](#11-changement-dun-endpoint-de-la-phase-3--put-apifightersfighter)) :

1. **Pas encore pesée** (`weighed_weight_kg` nul) : catégorie =
   `findCategoryFor($fighter, declared_weight_kg)`, ou `null` si rien ne correspond.
2. **Pesée** (`weighed_weight_kg` non nul) : l'inscription **garde** sa catégorie actuelle si
   celle-ci accepte toujours le combattant au sexe et à l'âge et que le poids de pesée ne
   dépasse pas `weight_max + tolérance` (`weight_check` vaut `within_limits` ou
   `below_minimum`). Sinon catégorie = `findCategoryFor($fighter, weighed_weight_kg)`, ou
   `null`. Ainsi un combattant dans la tolérance ou plus léger que sa catégorie n'est jamais
   déplacé par un recalcul : la décision (`keep` ou `move`) reste à l'organisateur.
3. Si la catégorie change, `kept_in_category_at` repasse à `null`.

Une inscription sans catégorie après un recalcul **n'est pas refusée** : elle reste inscrite
avec `category: null` (« Sans catégorie ») et est comptée dans `without_category`. Seules
l'inscription (aperçu, inscription groupée) et la modification du poids déclaré refusent un
combattant sans catégorie.

### 4.6 Inscriptions

**Coach**

- N'inscrit que des combattants **actifs** (non archivés) **de son club**.
- Seulement si le tournoi est `registration_open` **et** que `registration_deadline` est nulle
  ou dans le futur (`maintenant < registration_deadline`). Sinon **409** pour toute la requête.
- Un combattant ne peut être inscrit qu'**une fois par tournoi** (contrainte unique
  `(tournament_id, fighter_id)`), quel que soit le statut de l'inscription existante.
- `club_id` = club du combattant au moment de l'inscription ; `registered_by` = l'utilisateur
  connecté ; `status` = `registered`.
- **Inscription groupée** : une requête porte de 1 à 100 combattants avec leur poids déclaré.
  Les erreurs de forme (champ manquant, poids invalide, doublon dans la liste) donnent un 422
  pour toute la requête et rien n'est enregistré. Ensuite chaque combattant est traité
  séparément : les inscriptions valides sont **enregistrées**, les autres sont **refusées**
  avec une raison (`reason_code` + `reason`).
- **Aperçu** : même corps, mêmes contrôles, même réponse par combattant (catégorie obtenue ou
  raison du refus), **sans rien enregistrer**.
- Tant que le tournoi est `registration_open` et avant la date limite, le coach peut **modifier
  le poids déclaré** (la catégorie est recalculée ; aucune catégorie → 422 et rien ne change)
  et **retirer** une inscription, qui est alors **supprimée**.
- En `registration_open` après la date limite : plus d'inscription ni de modification de poids,
  mais le retrait reste possible (suppression).
- En `registration_closed` et `weigh_in` (jusqu'au tirage) : retirer une inscription la passe en
  **forfait** (`withdrawn`), elle n'est plus supprimée.
- Seules les inscriptions `registered` peuvent changer de poids déclaré. Une inscription
  `withdrawn` ou `disqualified` ne peut plus être retirée.

**Super admin**

- Peut tout ce que fait un coach, **pour n'importe quel club** (le club vient toujours du
  combattant).
- **Inscriptions tardives** (décision 1) : n'est pas limité par la date limite et inscrit et
  modifie les poids déclarés en `registration_open`, `registration_closed` **et** `weigh_in`,
  c'est-à-dire **jusqu'au tirage**. Une inscription ajoutée pendant la pesée est `registered`
  (à peser), avec la catégorie de son poids déclaré ; seules les inscriptions `registered`
  changent de poids déclaré (une inscription pesée se corrige par une nouvelle pesée).
- Peut **disqualifier** une inscription active en `registration_open`, `registration_closed` ou
  `weigh_in`.
- **Réintégrer** (décision 6) : en `registration_open`, `registration_closed` ou `weigh_in`, une
  inscription `withdrawn` ou `disqualified` redevient active : `weighed_in` si elle a un poids de
  pesée (`weighed_weight_kg` non nul), sinon `registered`. Sa catégorie est recalculée (règle de
  [4.5](#45-attribution-dune-catégorie)), `kept_in_category_at` repasse à `null` et
  `decision_required` est recalculé. Après le tirage : 409.
- Exporte les inscriptions en CSV.

### 4.7 Pesée

Statut `weigh_in` uniquement, super admin uniquement.

- **Peser** : saisir le poids réel d'une inscription `registered` (ou `weighed_in`, pour corriger
  une saisie). Le backend enregistre `weighed_weight_kg`, `weighed_at` (maintenant), passe le
  statut à `weighed_in` et **met à jour `weight_kg` de la fiche du combattant**.
- **Contrôle du poids** (`weight_check`), par rapport à la catégorie **actuelle**, la tolérance
  ne s'appliquant qu'à la **borne haute** (décision 4) :

  | `weight_check` | Condition | Décisions possibles |
  | -------------- | --------- | ------------------- |
  | `within_limits` | `weight_min < poids ≤ weight_max + tolérance` (borne nulle = pas de contrôle de ce côté) | aucune : le combattant reste dans sa catégorie |
  | `below_minimum` | `poids ≤ weight_min` (plus léger que la catégorie) | `keep` (il « combat au-dessus » et reste dans sa catégorie), `move`, `disqualify` |
  | `above_maximum` | `poids > weight_max + tolérance` | `move`, `disqualify` (jamais `keep`) |
  | `no_category` | l'inscription n'a pas de catégorie | `move`, `disqualify` |

- **Hors limites** (tout sauf `within_limits`) : le poids est enregistré, le statut est
  `weighed_in`, mais la catégorie **ne change pas**. La réponse propose la catégorie qui
  correspond au poids de pesée (règle de [4.5](#45-attribution-dune-catégorie)), ou aucune.
  L'inscription a alors `decision_required: true` jusqu'à ce que l'organisateur choisisse :
  - **maintenir** (`keep`), seulement pour `below_minimum` : le combattant reste dans sa
    catégorie ; `kept_in_category_at` est rempli ;
  - **changer de catégorie** (`move`) : vers une catégorie dans laquelle le combattant entre
    (sexe, âge, poids de pesée tolérance comprise) ;
  - ou **disqualifier** (`disqualify`).

  **Rien ne bouge en silence** : aucune catégorie n'est changée automatiquement à la pesée.
- `decision_required` n'est pas stocké. Il vaut `true` quand le statut est `weighed_in` et que
  `weight_check` vaut `above_maximum` ou `no_category`, ou `below_minimum` sans
  `kept_in_category_at`. Il redevient `false` après un `keep`, un `move`, une disqualification ou
  une nouvelle pesée dans les limites.
- **Décision en attente visible partout** (décision 13) : tant que `decision_required` est vrai,
  l'inscription elle-même porte `available_decisions` et `proposed_category`, calculés à chaque
  requête comme dans le résultat de pesée. Une décision en attente s'affiche donc de la même
  façon après un rechargement de la page, depuis la liste des inscriptions ou depuis le détail
  coach, sans repeser. Quand `decision_required` est faux, les deux champs valent `null`.
- **Nouvelle colonne** `registrations.kept_in_category_at` (datetime, nullable) : date de la
  décision « maintenir ». Elle repasse à `null` à chaque nouvelle pesée, à un `move`, à
  l'annulation de la pesée, à la réintégration et quand un recalcul change la catégorie.
- **Absent à la pesée** : une inscription `registered` (pas encore pesée) passe en forfait
  (`withdrawn`).
- **Annuler** (`undo-weigh`), tant que le tournoi est en `weigh_in` : une inscription
  `weighed_in` revient à `registered` ; `weighed_weight_kg`, `weighed_at` et
  `kept_in_category_at` repassent à `null`. La catégorie actuelle est conservée (un `move`
  n'est pas défait) et `weight_kg` de la fiche n'est **pas** restauré (décision 5). Un forfait
  ou un disqualifié se remet d'abord en jeu avec `reinstate`.
- **Avancement** : nombres de pesés, maintenus, forfaits, disqualifiés, restants et décisions
  en attente, pour le tournoi et par catégorie.

## 5. Objets

Les exemples utilisent les données de démo : l'« Open de Marrakech de Kickboxing 2027 »
(id 1, début le 2 janvier 2027, tolérance 0,5 kg), le préréglage `kickboxing_amateur`, le club
Atlas Fight Club (id 1) et son coach (id 2).

### 5.1 Tournoi (`TournamentResource`)

```json
{
  "id": 1,
  "name": "Open de Marrakech de Kickboxing 2027",
  "slug": "open-de-marrakech-de-kickboxing-2027",
  "discipline": "kickboxing",
  "discipline_label": "Kickboxing",
  "city": "Marrakech",
  "venue": "Salle omnisports municipale",
  "starts_on": "2027-01-02",
  "ends_on": "2027-01-03",
  "registration_deadline": "2026-12-28T23:59:00+01:00",
  "registration_deadline_passed": false,
  "weigh_in_tolerance_kg": 0.5,
  "status": "registration_open",
  "status_label": "Inscriptions ouvertes",
  "description": "Open régional ouvert à tous les clubs.",
  "counts": {
    "categories": 90,
    "clubs": 6,
    "registrations": {
      "total": 40,
      "active": 40,
      "registered": 40,
      "weighed_in": 0,
      "withdrawn": 0,
      "disqualified": 0,
      "without_category": 0
    }
  },
  "can": {
    "update_schedule": true,
    "delete": false,
    "manage_categories": true,
    "register": true,
    "removal": "delete",
    "disqualify": true,
    "reinstate": true,
    "weigh_in": false
  },
  "created_at": "2026-11-29T11:35:53+01:00",
  "updated_at": "2026-11-29T11:35:53+01:00"
}
```

| Champ | Description |
| ----- | ----------- |
| `venue`, `ends_on`, `registration_deadline`, `description` | `null` si non renseignés |
| `registration_deadline_passed` | `true` si une date limite existe et qu'elle est passée (calculé à chaque requête) |
| `counts.clubs` | nombre de clubs distincts parmi les inscriptions actives |
| `counts.registrations.total` | toutes les inscriptions, tous statuts ; `active` = `registered` + `weighed_in` ; `without_category` = inscriptions actives sans catégorie |
| `can` | permissions **de l'utilisateur connecté** pour ce tournoi, voir ci-dessous |

`can` selon le rôle :

| Clé | Super admin | Coach |
| --- | ----------- | ----- |
| `update_schedule` | dates, discipline, date limite, tolérance modifiables (statut avant `weigh_in`) | absent |
| `delete` | statut `draft` | absent |
| `manage_categories` | statut avant `weigh_in` | absent |
| `register` | inscrire et modifier les poids déclarés : `registration_open`, `registration_closed` ou `weigh_in` (jusqu'au tirage, date limite ignorée) | inscrire et modifier les poids déclarés : `registration_open` **et** date limite non passée |
| `removal` | `delete` en `registration_open`, `withdraw` en `registration_closed` et `weigh_in`, sinon `null` | idem |
| `disqualify` | `registration_open`, `registration_closed` ou `weigh_in` | absent |
| `reinstate` | `registration_open`, `registration_closed` ou `weigh_in` | absent |
| `weigh_in` | statut `weigh_in` | absent |

Clés présentes selon l'endpoint :

| Clé | Liste SA | Détail SA | Liste coach | Détail coach |
| --- | :------: | :-------: | :---------: | :----------: |
| champs de base, `counts`, `can` | oui | oui | oui | oui |
| `transitions` | non | oui | non | non |
| `categories` | non | oui ([Catégorie](#52-catégorie-categoryresource) avec `counts`) | non | oui (avec `counts.mine`) |
| `my_registrations_count` | non | non | oui | oui |
| `list_group` | non | non | oui | oui |
| `my_registrations` | non | non | non | oui ([Inscription](#53-inscription-registrationresource)[]) |
| `creator` (`{ id, name }`) | oui | oui | non | non |

`transitions` (détail super admin) : les transitions que le workflow autorise depuis le statut
actuel, avec leur état. `allowed: false` donne la raison (le même texte que le 409 que
renverrait `POST …/transition`) :

```json
"transitions": [
  { "to": "registration_closed", "label": "Clôturer les inscriptions", "allowed": true, "reason": null }
]
```

```json
"transitions": [
  {
    "to": "registration_open",
    "label": "Ouvrir les inscriptions",
    "allowed": false,
    "reason": "Ajoutez au moins une catégorie avant d’ouvrir les inscriptions."
  }
]
```

`my_registrations_count` (coach) : nombre d'inscriptions **actives** de son club dans ce tournoi.

`list_group` (coach) : groupe du tournoi dans la liste coach, dans l'ordre d'affichage
(décision 11, voir [10.1](#101-get-apitournaments)) : `registration_open` (inscriptions
ouvertes), `upcoming` (à venir), `past` (passés). Le frontend s'en sert pour les intertitres de
la liste.

### 5.2 Catégorie (`CategoryResource`)

```json
{
  "id": 67,
  "tournament_id": 1,
  "name": "Seniors Masculin -63,5 kg",
  "sex": "male",
  "sex_label": "Masculin",
  "age_min": 18,
  "age_max": 40,
  "weight_min": 60,
  "weight_max": 63.5,
  "label": "Masculin · 18-40 ans · -63,5 kg",
  "weight_label": "-63,5 kg",
  "sort_order": 67,
  "counts": {
    "total": 3,
    "active": 3,
    "registered": 3,
    "weighed_in": 0,
    "withdrawn": 0,
    "disqualified": 0
  },
  "created_at": "2026-11-29T11:35:53+01:00",
  "updated_at": "2026-11-29T11:35:53+01:00"
}
```

- `label` et `weight_label` : accesseurs existants du modèle `Category`. `weight_label` vaut
  `-63,5 kg`, `+91 kg` (catégorie ouverte) ou `Toutes catégories` (aucune borne).
- `counts` : présent sur les listes et les détails (absent dans les résumés). Pour un coach,
  `counts` compte **tous les clubs** et ajoute `mine` (inscriptions actives de son club dans la
  catégorie).

**Catégorie (résumé)**, utilisée dans les inscriptions, les réaffectations et la progression :

```json
{ "id": 67, "name": "Seniors Masculin -63,5 kg", "label": "Masculin · 18-40 ans · -63,5 kg", "weight_label": "-63,5 kg" }
```

### 5.3 Inscription (`RegistrationResource`)

```json
{
  "id": 41,
  "tournament_id": 1,
  "status": "registered",
  "status_label": "Inscrit",
  "declared_weight_kg": 62.5,
  "weighed_weight_kg": null,
  "weighed_at": null,
  "effective_weight_kg": 62.5,
  "age_on_tournament": 20,
  "within_limits": null,
  "weight_check": null,
  "decision_required": false,
  "available_decisions": null,
  "proposed_category": null,
  "kept_in_category_at": null,
  "fighter": {
    "id": 7,
    "first_name": "Yassine",
    "last_name": "El Amrani",
    "full_name": "Yassine El Amrani",
    "birth_date": "2006-03-14",
    "sex": "male",
    "sex_label": "Masculin",
    "weight_kg": 62.5,
    "license_number": "LIC-001",
    "photo_thumb_url": "http://localhost:8010/storage/fighters/0199….webp",
    "archived_at": null
  },
  "club": { "id": 1, "name": "Atlas Fight Club", "city": "Marrakech", "logo_url": null },
  "category": { "id": 67, "name": "Seniors Masculin -63,5 kg", "label": "Masculin · 18-40 ans · -63,5 kg", "weight_label": "-63,5 kg" },
  "registered_by": { "id": 2, "name": "Youssef El Amrani" },
  "created_at": "2026-12-05T10:12:00+01:00",
  "updated_at": "2026-12-05T10:12:00+01:00"
}
```

| Champ | Description |
| ----- | ----------- |
| `effective_weight_kg` | poids de pesée s'il existe, sinon poids déclaré (accesseur existant) |
| `age_on_tournament` | âge du combattant au `starts_on` du tournoi |
| `within_limits` | `null` tant que l'inscription n'est pas pesée ; sinon `true` si `weight_check` vaut `within_limits`, `false` sinon (un combattant maintenu sous la limite basse reste `false`) |
| `weight_check` | `null` tant que l'inscription n'est pas pesée ; sinon `within_limits`, `below_minimum`, `above_maximum` ou `no_category` (règle de [4.7](#47-pesée), tolérance sur la borne haute seulement) |
| `decision_required` | `true` si statut `weighed_in` et `weight_check` vaut `above_maximum` ou `no_category`, ou `below_minimum` sans `kept_in_category_at` : l'organisateur doit maintenir (`below_minimum` seulement), changer de catégorie ou disqualifier |
| `available_decisions` | si `decision_required` est vrai : tableau de décisions, **même forme et même règle** que dans le [résultat de pesée](#56-résultat-de-pesée) (`["keep", "move", "disqualify"]` pour `below_minimum`, `["move", "disqualify"]` pour `above_maximum` et `no_category`, `move` seulement si `proposed_category` n'est pas nul ; jamais vide, `disqualify` est toujours possible) ; `null` si `decision_required` est faux (décision 13) |
| `proposed_category` | si `decision_required` est vrai : [Catégorie](#52-catégorie-categoryresource) complète avec `counts`, **même forme** que dans le résultat de pesée (catégorie qui correspond au poids de pesée, sans tolérance), ou `null` si aucune catégorie ne correspond ; `null` si `decision_required` est faux (décision 13). Calculée à chaque requête : elle suit les catégories et les compteurs actuels |
| `kept_in_category_at` | date de la décision « maintenir dans sa catégorie » (nouvelle colonne, décision 4), sinon `null` |
| `fighter.weight_kg` | poids de la fiche (dernier poids connu, mis à jour à la pesée) |
| `fighter.archived_at` | normalement `null` (un combattant inscrit à un tournoi non terminé ne peut pas être archivé) |
| `club` | le club **instantané** de l'inscription, pas le club actuel du combattant |
| `category` | [Catégorie (résumé)](#52-catégorie-categoryresource) ou `null` (« Sans catégorie ») |

Exemple d'une inscription pesée sous la limite basse et maintenue dans sa catégorie (extrait) :

```json
{
  "id": 44,
  "status": "weighed_in",
  "status_label": "Pesé",
  "declared_weight_kg": 61,
  "weighed_weight_kg": 59.4,
  "weighed_at": "2027-01-02T08:18:00+01:00",
  "effective_weight_kg": 59.4,
  "within_limits": false,
  "weight_check": "below_minimum",
  "decision_required": false,
  "available_decisions": null,
  "proposed_category": null,
  "kept_in_category_at": "2027-01-02T08:20:00+01:00",
  "category": { "id": 67, "name": "Seniors Masculin -63,5 kg", "label": "Masculin · 18-40 ans · -63,5 kg", "weight_label": "-63,5 kg" }
}
```

Exemple d'une inscription pesée sous la limite basse, **décision en attente** (extrait, tel
qu'il apparaît dans `GET …/registrations` après un rechargement) :

```json
{
  "id": 45,
  "status": "weighed_in",
  "status_label": "Pesé",
  "declared_weight_kg": 61,
  "weighed_weight_kg": 59.4,
  "weighed_at": "2027-01-02T08:24:00+01:00",
  "effective_weight_kg": 59.4,
  "within_limits": false,
  "weight_check": "below_minimum",
  "decision_required": true,
  "available_decisions": ["keep", "move", "disqualify"],
  "proposed_category": {
    "id": 66,
    "tournament_id": 1,
    "name": "Seniors Masculin -60 kg",
    "sex": "male",
    "sex_label": "Masculin",
    "age_min": 18,
    "age_max": 40,
    "weight_min": 57,
    "weight_max": 60,
    "label": "Masculin · 18-40 ans · -60 kg",
    "weight_label": "-60 kg",
    "sort_order": 66,
    "counts": { "total": 2, "active": 2, "registered": 1, "weighed_in": 1, "withdrawn": 0, "disqualified": 0 },
    "created_at": "2026-11-29T11:35:53+01:00",
    "updated_at": "2026-11-29T11:35:53+01:00"
  },
  "kept_in_category_at": null,
  "category": { "id": 67, "name": "Seniors Masculin -63,5 kg", "label": "Masculin · 18-40 ans · -63,5 kg", "weight_label": "-63,5 kg" }
}
```

Le même combattant sans catégorie plus légère dans le tournoi aurait
`"available_decisions": ["keep", "disqualify"]` et `"proposed_category": null`.

Pour un coach (`my_registrations` du [détail coach](#102-get-apitournamentstournament)), les deux
champs sont présents avec la même forme : il voit qu'une décision de l'organisateur est en
attente, mais ne peut pas la prendre. `proposed_category.counts` compte tous les clubs, sans clé
`mine`.

Le format de `GET /api/fighters/{id}/registrations` (`FighterRegistrationResource`, phase 3) ne
change pas.

### 5.4 Résultat par combattant (aperçu et inscription groupée)

Aperçu (`POST …/registrations/preview`) :

```json
{
  "data": {
    "results": [
      {
        "fighter_id": 7,
        "fighter": { "id": 7, "full_name": "Yassine El Amrani", "sex": "male", "sex_label": "Masculin", "birth_date": "2006-03-14" },
        "declared_weight_kg": 62.5,
        "age_on_tournament": 20,
        "ok": true,
        "category": { "id": 67, "name": "Seniors Masculin -63,5 kg", "label": "Masculin · 18-40 ans · -63,5 kg", "weight_label": "-63,5 kg" },
        "reason_code": null,
        "reason": null
      },
      {
        "fighter_id": 31,
        "fighter": { "id": 31, "full_name": "Adam Benali", "sex": "male", "sex_label": "Masculin", "birth_date": "2017-06-11" },
        "declared_weight_kg": 31.4,
        "age_on_tournament": 9,
        "ok": false,
        "category": null,
        "reason_code": "no_category",
        "reason": "Aucune catégorie ne correspond à Adam Benali : Masculin, 9 ans le 02/01/2027, 31,4 kg."
      },
      {
        "fighter_id": 999,
        "fighter": null,
        "declared_weight_kg": 70,
        "age_on_tournament": null,
        "ok": false,
        "category": null,
        "reason_code": "not_found",
        "reason": "Combattant introuvable."
      }
    ],
    "summary": { "ok": 1, "refused": 2 }
  }
}
```

Inscription groupée (`POST …/registrations`) : même structure, `ok` est remplacé par `created`
et `category` par `registration` ([Inscription](#53-inscription-registrationresource) complète
ou `null`) :

```json
{
  "data": {
    "results": [
      {
        "fighter_id": 7,
        "fighter": { "id": 7, "full_name": "Yassine El Amrani", "sex": "male", "sex_label": "Masculin", "birth_date": "2006-03-14" },
        "declared_weight_kg": 62.5,
        "age_on_tournament": 20,
        "created": true,
        "registration": { "id": 41, "status": "registered", "…": "Inscription complète (5.3)" },
        "reason_code": null,
        "reason": null
      },
      {
        "fighter_id": 31,
        "fighter": { "id": 31, "full_name": "Adam Benali", "sex": "male", "sex_label": "Masculin", "birth_date": "2017-06-11" },
        "declared_weight_kg": 31.4,
        "age_on_tournament": 9,
        "created": false,
        "registration": null,
        "reason_code": "no_category",
        "reason": "Aucune catégorie ne correspond à Adam Benali : Masculin, 9 ans le 02/01/2027, 31,4 kg."
      }
    ],
    "summary": { "created": 1, "refused": 1 }
  }
}
```

- `results` est dans **l'ordre de la requête**.
- `fighter` vaut `null` pour `not_found` (on ne révèle rien d'un combattant d'un autre club).
- `declared_weight_kg` est le poids normalisé (`"62,5"` → `62.5`).

Raisons de refus, contrôlées dans cet ordre (la première qui s'applique est renvoyée) :

| `reason_code` | Cas | `reason` |
| ------------- | --- | -------- |
| `not_found` | identifiant inconnu ; pour un coach, combattant d'un autre club | `Combattant introuvable.` |
| `archived` | fiche archivée | `Yassine El Amrani est archivé : restaurez sa fiche avant de l’inscrire.` |
| `already_registered` | déjà une inscription dans ce tournoi, quel que soit son statut | `Yassine El Amrani est déjà inscrit à ce tournoi.` (`… (forfait).` / `… (disqualifié).` si c'est le statut) |
| `no_category` | aucune catégorie ne correspond (sexe, âge au tournoi, poids déclaré) | `Aucune catégorie ne correspond à Adam Benali : Masculin, 9 ans le 02/01/2027, 31,4 kg.` |

### 5.5 Réaffectation

Ajoutée à côté de `data` (clé `reassignment`) par la création, la modification et la
génération de catégories, et par `PUT /admin/tournaments/{tournament}` quand `starts_on`
change :

```json
"reassignment": {
  "checked": 40,
  "moved": 2,
  "unassigned": 1,
  "without_category": 1,
  "changes": [
    {
      "registration_id": 52,
      "fighter": { "id": 18, "full_name": "Omar Tazi" },
      "club": { "id": 3, "name": "Casa Kick Team" },
      "from": { "id": 67, "name": "Seniors Masculin -63,5 kg" },
      "to": { "id": 68, "name": "Seniors Masculin -67 kg" }
    },
    {
      "registration_id": 57,
      "fighter": { "id": 25, "full_name": "Hamza Ouali" },
      "club": { "id": 1, "name": "Atlas Fight Club" },
      "from": null,
      "to": { "id": 67, "name": "Seniors Masculin -63,5 kg" }
    },
    {
      "registration_id": 60,
      "fighter": { "id": 33, "full_name": "Mehdi Alaoui" },
      "club": { "id": 5, "name": "Rabat Warriors" },
      "from": { "id": 67, "name": "Seniors Masculin -63,5 kg" },
      "to": null
    }
  ]
}
```

| Champ | Description |
| ----- | ----------- |
| `checked` | inscriptions actives recalculées |
| `moved` | inscriptions dont la catégorie a changé pour **une autre catégorie** (y compris depuis « Sans catégorie ») |
| `unassigned` | inscriptions qui avaient une catégorie et **n'en ont plus** |
| `without_category` | total des inscriptions actives sans catégorie après l'opération |
| `changes` | le détail de chaque changement (`moved` + `unassigned` lignes) ; `from`/`to` sont `{ id, name }` ou `null` |

Quand rien ne change : `{ "checked": 40, "moved": 0, "unassigned": 0, "without_category": 0, "changes": [] }`.

### 5.6 Résultat de pesée

```json
{
  "data": {
    "registration": {
      "id": 41,
      "status": "weighed_in",
      "status_label": "Pesé",
      "declared_weight_kg": 62.5,
      "weighed_weight_kg": 65.3,
      "weighed_at": "2027-01-02T08:12:00+01:00",
      "effective_weight_kg": 65.3,
      "within_limits": false,
      "weight_check": "above_maximum",
      "decision_required": true,
      "available_decisions": ["move", "disqualify"],
      "proposed_category": {
        "id": 68,
        "tournament_id": 1,
        "name": "Seniors Masculin -67 kg",
        "sex": "male",
        "sex_label": "Masculin",
        "age_min": 18,
        "age_max": 40,
        "weight_min": 63.5,
        "weight_max": 67,
        "label": "Masculin · 18-40 ans · -67 kg",
        "weight_label": "-67 kg",
        "sort_order": 68,
        "counts": { "total": 4, "active": 4, "registered": 2, "weighed_in": 2, "withdrawn": 0, "disqualified": 0 },
        "created_at": "2026-11-29T11:35:53+01:00",
        "updated_at": "2026-11-29T11:35:53+01:00"
      },
      "kept_in_category_at": null,
      "category": { "id": 67, "name": "Seniors Masculin -63,5 kg", "label": "Masculin · 18-40 ans · -63,5 kg", "weight_label": "-63,5 kg" },
      "…": "Inscription complète (5.3)"
    },
    "within_limits": false,
    "weight_check": "above_maximum",
    "decision_required": true,
    "available_decisions": ["move", "disqualify"],
    "limits": {
      "weight_min": 60,
      "weight_max": 63.5,
      "tolerance_kg": 0.5,
      "max_allowed_kg": 64
    },
    "proposed_category": {
      "id": 68,
      "tournament_id": 1,
      "name": "Seniors Masculin -67 kg",
      "sex": "male",
      "sex_label": "Masculin",
      "age_min": 18,
      "age_max": 40,
      "weight_min": 63.5,
      "weight_max": 67,
      "label": "Masculin · 18-40 ans · -67 kg",
      "weight_label": "-67 kg",
      "sort_order": 68,
      "counts": { "total": 4, "active": 4, "registered": 2, "weighed_in": 2, "withdrawn": 0, "disqualified": 0 },
      "created_at": "2026-11-29T11:35:53+01:00",
      "updated_at": "2026-11-29T11:35:53+01:00"
    },
    "message": "65,3 kg : hors limites pour Seniors Masculin -63,5 kg (jusqu’à 64 kg avec la tolérance de 0,5 kg). Catégorie proposée : Seniors Masculin -67 kg."
  }
}
```

| Champ | Description |
| ----- | ----------- |
| `weight_check` | voir [4.7](#47-pesée) |
| `available_decisions` | décisions que l'organisateur peut prendre, dans cet ordre : `["keep", "move", "disqualify"]` pour `below_minimum`, `["move", "disqualify"]` pour `above_maximum` et `no_category`, `[]` dans les limites. `move` n'apparaît que si `proposed_category` n'est pas nul |
| `limits` | bornes de la catégorie **actuelle** ; `max_allowed_kg` = `weight_max` + tolérance (`null` pour une catégorie ouverte) ; `limits` vaut `null` sans catégorie |
| `proposed_category` | [Catégorie](#52-catégorie-categoryresource) complète avec `counts`, qui correspond au poids de pesée (sans tolérance) ; `null` si le combattant est dans les limites, ou si aucune catégorie ne correspond |
| `message` | phrase prête à afficher (variantes ci-dessous) |

`data.registration` porte aussi `available_decisions` et `proposed_category` (décision 13),
avec les **mêmes valeurs** que les clés de premier niveau quand `decision_required` est vrai.
Seule différence : dans les limites, les clés de premier niveau valent `[]` et `null`, celles de
`data.registration` valent `null` et `null` (règle de [5.3](#53-inscription-registrationresource)).

#### Messages de pesée (`message`)

Décision 14. Messages exacts, à reproduire tels quels (le frontend les affiche sans les
analyser). Notations :

- `{poids}` : poids de pesée ; `{min}`, `{max}` : `weight_min` et `weight_max` de la catégorie
  actuelle ; `{tol}` : `weigh_in_tolerance_kg` du tournoi ; `{max_tol}` : `max_allowed_kg`
  (`weight_max` + tolérance). Tous formatés par `Weight::format()` (`63,5 kg`, `64 kg`).
- `{catégorie}` : nom de la catégorie actuelle ; `{proposée}` : nom de `proposed_category`.
- `{plage}` : la plage de la catégorie actuelle, entre parenthèses dans les messages :

  | Catégorie actuelle | `{plage}` |
  | ------------------ | --------- |
  | `weight_max` renseigné, tolérance > 0 | `jusqu’à {max_tol} avec la tolérance de {tol}` |
  | `weight_max` renseigné, tolérance = 0 | `jusqu’à {max}` |
  | `weight_max` nul, `weight_min` renseigné (catégorie ouverte) | `plus de {min}` |
  | aucune borne (`Toutes catégories`) | `sans limite de poids` |

Un message par cas, chaque `weight_check` et chaque situation possible :

| `weight_check` | Situation | `available_decisions` | Modèle |
| -------------- | --------- | --------------------- | ------ |
| `within_limits` | toute catégorie | `[]` | `{poids} : dans les limites de {catégorie} ({plage}).` |
| `above_maximum` | catégorie proposée | `["move", "disqualify"]` | `{poids} : hors limites pour {catégorie} ({plage}). Catégorie proposée : {proposée}.` |
| `above_maximum` | aucune catégorie proposée | `["disqualify"]` | `{poids} : hors limites pour {catégorie} ({plage}). Aucune catégorie ne correspond à ce poids : disqualifiez le combattant ou annulez la pesée.` |
| `below_minimum` | catégorie proposée | `["keep", "move", "disqualify"]` | `{poids} : sous la limite de {catégorie} (plus de {min}). Vous pouvez le maintenir dans sa catégorie ou le placer en {proposée}.` |
| `below_minimum` | aucune catégorie proposée | `["keep", "disqualify"]` | `{poids} : sous la limite de {catégorie} (plus de {min}). Aucune catégorie plus légère ne correspond à ce poids : vous pouvez le maintenir dans sa catégorie ou le disqualifier.` |
| `no_category` | catégorie proposée | `["move", "disqualify"]` | `{poids} : ce combattant n’a pas de catégorie. Catégorie proposée : {proposée}.` |
| `no_category` | aucune catégorie proposée | `["disqualify"]` | `{poids} : ce combattant n’a pas de catégorie et aucune catégorie ne correspond à ce poids : disqualifiez-le ou annulez la pesée.` |

- `above_maximum` suppose un `weight_max` renseigné : sa `{plage}` est toujours l'une des deux
  premières lignes du tableau des plages. `below_minimum` suppose un `weight_min` renseigné.
- La tolérance ne s'applique qu'à la borne haute (décision 4) : les messages `below_minimum`
  sont identiques quelle que soit la tolérance, et donnent toujours `(plus de {min})`.
- Accord avec le sexe du combattant, comme en [section 12](#12-catalogue-des-messages-derreur) :
  `le maintenir`/`la maintenir`, `le placer`/`la placer`, `le disqualifier`/`la disqualifier`,
  `disqualifiez le combattant`/`disqualifiez la combattante`, `disqualifiez-le`/`disqualifiez-la`,
  `ce combattant`/`cette combattante`.

Exemples (Open de Marrakech, tolérance 0,5 kg, sauf mention « tolérance 0 ») :

| Cas | `message` |
| --- | --------- |
| Dans les limites | `63,8 kg : dans les limites de Seniors Masculin -63,5 kg (jusqu’à 64 kg avec la tolérance de 0,5 kg).` |
| Dans les limites, tolérance 0 | `63,5 kg : dans les limites de Seniors Masculin -63,5 kg (jusqu’à 63,5 kg).` |
| Dans les limites, catégorie ouverte | `95,2 kg : dans les limites de Seniors Masculin +91 kg (plus de 91 kg).` |
| Dans les limites, catégorie sans borne | `72,4 kg : dans les limites de Open Masculin (sans limite de poids).` |
| Hors limites, catégorie proposée | `65,3 kg : hors limites pour Seniors Masculin -63,5 kg (jusqu’à 64 kg avec la tolérance de 0,5 kg). Catégorie proposée : Seniors Masculin -67 kg.` |
| Hors limites, catégorie proposée, tolérance 0 | `63,8 kg : hors limites pour Seniors Masculin -63,5 kg (jusqu’à 63,5 kg). Catégorie proposée : Seniors Masculin -67 kg.` |
| Hors limites, aucune catégorie (possible avec des catégories saisies à la main, sans catégorie ouverte) | `71,2 kg : hors limites pour Seniors Masculin -67 kg (jusqu’à 67,5 kg avec la tolérance de 0,5 kg). Aucune catégorie ne correspond à ce poids : disqualifiez le combattant ou annulez la pesée.` |
| Hors limites, aucune catégorie, tolérance 0 | `67,2 kg : hors limites pour Seniors Masculin -67 kg (jusqu’à 67 kg). Aucune catégorie ne correspond à ce poids : disqualifiez le combattant ou annulez la pesée.` |
| Sous la borne basse, catégorie proposée (toute tolérance) | `59,4 kg : sous la limite de Seniors Masculin -63,5 kg (plus de 60 kg). Vous pouvez le maintenir dans sa catégorie ou le placer en Seniors Masculin -60 kg.` |
| Sous la borne basse, aucune catégorie proposée (toute tolérance) | `59,4 kg : sous la limite de Seniors Masculin -63,5 kg (plus de 60 kg). Aucune catégorie plus légère ne correspond à ce poids : vous pouvez le maintenir dans sa catégorie ou le disqualifier.` |
| Sans catégorie, catégorie proposée | `65,3 kg : ce combattant n’a pas de catégorie. Catégorie proposée : Seniors Masculin -67 kg.` |
| Sans catégorie, aucune catégorie proposée | `31,4 kg : ce combattant n’a pas de catégorie et aucune catégorie ne correspond à ce poids : disqualifiez-le ou annulez la pesée.` |
| Accord, sous la borne basse (combattante) | `51,2 kg : sous la limite de Seniors Féminin -56 kg (plus de 52 kg). Vous pouvez la maintenir dans sa catégorie ou la placer en Seniors Féminin -52 kg.` |

### 5.7 Avancement de la pesée

```json
{
  "data": {
    "totals": {
      "total": 40,
      "remaining": 25,
      "weighed": 12,
      "pending_decision": 1,
      "kept": 1,
      "withdrawn": 2,
      "disqualified": 1
    },
    "categories": [
      {
        "category": { "id": 67, "name": "Seniors Masculin -63,5 kg", "label": "Masculin · 18-40 ans · -63,5 kg", "weight_label": "-63,5 kg" },
        "total": 3,
        "remaining": 1,
        "weighed": 2,
        "pending_decision": 1,
        "kept": 0,
        "withdrawn": 0,
        "disqualified": 0
      },
      {
        "category": null,
        "total": 1,
        "remaining": 1,
        "weighed": 0,
        "pending_decision": 0,
        "kept": 0,
        "withdrawn": 0,
        "disqualified": 0
      }
    ]
  }
}
```

| Champ | Description |
| ----- | ----------- |
| `total` | toutes les inscriptions = `remaining` + `weighed` + `withdrawn` + `disqualified` |
| `remaining` | statut `registered` (pas encore pesés) |
| `weighed` | statut `weighed_in`, décisions en attente comprises |
| `pending_decision` | parmi `weighed`, ceux dont `decision_required` est vrai |
| `kept` | parmi `weighed`, ceux pesés sous la limite basse et maintenus dans leur catégorie (`kept_in_category_at` non nul) |
| `categories` | les catégories qui ont au moins une inscription, par `sort_order`, puis une ligne `category: null` (« Sans catégorie » : inscriptions actives sans catégorie, et forfaits ou disqualifiés d'une catégorie supprimée) seulement si elle n'est pas vide |

La pesée est terminée quand `remaining` et `pending_decision` valent 0 (condition du tirage en
phase 5).

## 6. Endpoints super admin : tournois

### 6.1 `GET /api/admin/tournaments`

Liste paginée, du tournoi qui commence le plus tard au plus tôt (`starts_on` décroissant, puis
`id` décroissant).

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `status` | string | facultatif, une valeur de `TournamentStatus` |
| `search` | string | facultatif, 100 max : chaque mot dans le nom, la ville ou le lieu |
| `page` | integer | facultatif, défaut 1 |
| `per_page` | integer | facultatif, 5 à 48, défaut 12 |

- **200**

```json
{
  "data": [
    {
      "id": 2,
      "name": "Coupe du Souss de K-1 2027",
      "slug": "coupe-du-souss-de-k-1-2027",
      "discipline": "k1",
      "discipline_label": "K-1",
      "city": "Agadir",
      "venue": null,
      "starts_on": "2027-03-06",
      "ends_on": null,
      "registration_deadline": "2027-02-27T23:59:00+01:00",
      "registration_deadline_passed": false,
      "weigh_in_tolerance_kg": 0,
      "status": "draft",
      "status_label": "Brouillon",
      "description": null,
      "counts": {
        "categories": 0,
        "clubs": 0,
        "registrations": { "total": 0, "active": 0, "registered": 0, "weighed_in": 0, "withdrawn": 0, "disqualified": 0, "without_category": 0 }
      },
      "can": { "update_schedule": true, "delete": true, "manage_categories": true, "register": false, "removal": null, "disqualify": false, "reinstate": false, "weigh_in": false },
      "creator": { "id": 1, "name": "Super Admin" },
      "created_at": "2026-11-29T11:35:53+01:00",
      "updated_at": "2026-11-29T11:35:53+01:00"
    }
  ],
  "links": { "…": "voir Pagination" },
  "meta": { "current_page": 1, "last_page": 1, "per_page": 12, "total": 2, "…": "voir Pagination" },
  "status_counts": [
    { "status": "draft", "label": "Brouillon", "count": 1 },
    { "status": "registration_open", "label": "Inscriptions ouvertes", "count": 1 },
    { "status": "registration_closed", "label": "Inscriptions clôturées", "count": 0 },
    { "status": "weigh_in", "label": "Pesée", "count": 0 },
    { "status": "drawn", "label": "Tirage effectué", "count": 0 },
    { "status": "in_progress", "label": "En cours", "count": 0 },
    { "status": "completed", "label": "Terminé", "count": 0 }
  ]
}
```

`status_counts` : les 7 statuts dans l'ordre chronologique, sans tenir compte des filtres (pour
les pastilles du filtre), comme `by_status` de `GET /admin/stats`.

- **422** filtre invalide : `errors.status = ["Le champ statut est invalide."]`,
  `errors.per_page = ["La valeur de nombre par page doit être comprise entre 5 et 48."]`.

### 6.2 `POST /api/admin/tournaments`

Crée un tournoi, **toujours** en `draft`. `slug` est généré à partir du nom
(`Tournament::uniqueSlug()`), `created_by` = l'utilisateur connecté. `status` et `slug` sont
ignorés s'ils sont envoyés.

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `name` | string | obligatoire, 3 à 255 |
| `discipline` | string | obligatoire, une valeur de `Discipline` |
| `city` | string | obligatoire, 2 à 100 |
| `venue` | string | facultatif, 255 max, vide = `null` |
| `starts_on` | string | obligatoire, `AAAA-MM-JJ`, aujourd'hui ou plus tard (Casablanca) |
| `ends_on` | string | facultatif, `AAAA-MM-JJ`, ≥ `starts_on`, vide = `null` |
| `registration_deadline` | string | facultatif, `AAAA-MM-JJTHH:MM`, strictement avant le `starts_on` à 00:00, vide = `null` |
| `weigh_in_tolerance_kg` | number | facultatif, 0 à 5, 2 décimales max, virgule acceptée, vide = `0` |
| `description` | string | facultatif, 5000 max, vide = `null` |

```json
{
  "name": "Open de Marrakech de Kickboxing 2027",
  "discipline": "kickboxing",
  "city": "Marrakech",
  "venue": "Salle omnisports municipale",
  "starts_on": "2027-01-02",
  "ends_on": "2027-01-03",
  "registration_deadline": "2026-12-28T23:59",
  "weigh_in_tolerance_kg": "0,5",
  "description": "Open régional ouvert à tous les clubs."
}
```

- **201** `{ "data": Tournoi }` (forme du détail : `transitions`, `categories: []`, `creator`).
- **422** par exemple :
  - `errors.name = ["Le texte de nom du tournoi doit contenir au moins 3 caractères."]` (message standard de `lang/fr/validation.php`)
  - `errors.discipline = ["Choisissez une discipline."]`
  - `errors.starts_on = ["La date de début doit être aujourd’hui ou plus tard."]`
  - `errors.ends_on = ["La date de fin doit être égale ou postérieure à la date de début."]`
  - `errors.registration_deadline = ["La date limite d’inscription doit être avant le début du tournoi."]`
  - `errors.registration_deadline = ["La date limite d’inscription doit être une date et une heure valides."]`
  - `errors.weigh_in_tolerance_kg = ["La tolérance de pesée doit être comprise entre 0 et 5 kg."]`

### 6.3 `GET /api/admin/tournaments/{tournament}`

- **200** `{ "data": Tournoi }` avec `counts` (par statut d'inscription), `can`, `creator`,
  `transitions` et `categories` (toutes, par `sort_order`, avec leurs `counts`) :

```json
{
  "data": {
    "id": 1,
    "name": "Open de Marrakech de Kickboxing 2027",
    "slug": "open-de-marrakech-de-kickboxing-2027",
    "discipline": "kickboxing",
    "discipline_label": "Kickboxing",
    "city": "Marrakech",
    "venue": "Salle omnisports municipale",
    "starts_on": "2027-01-02",
    "ends_on": "2027-01-03",
    "registration_deadline": "2026-12-28T23:59:00+01:00",
    "registration_deadline_passed": false,
    "weigh_in_tolerance_kg": 0.5,
    "status": "registration_open",
    "status_label": "Inscriptions ouvertes",
    "description": "Open régional ouvert à tous les clubs.",
    "counts": {
      "categories": 90,
      "clubs": 6,
      "registrations": { "total": 40, "active": 40, "registered": 40, "weighed_in": 0, "withdrawn": 0, "disqualified": 0, "without_category": 0 }
    },
    "can": { "update_schedule": true, "delete": false, "manage_categories": true, "register": true, "removal": "delete", "disqualify": true, "reinstate": true, "weigh_in": false },
    "creator": { "id": 1, "name": "Super Admin" },
    "transitions": [
      { "to": "registration_closed", "label": "Clôturer les inscriptions", "allowed": true, "reason": null }
    ],
    "categories": [
      {
        "id": 67,
        "tournament_id": 1,
        "name": "Seniors Masculin -63,5 kg",
        "sex": "male",
        "sex_label": "Masculin",
        "age_min": 18,
        "age_max": 40,
        "weight_min": 60,
        "weight_max": 63.5,
        "label": "Masculin · 18-40 ans · -63,5 kg",
        "weight_label": "-63,5 kg",
        "sort_order": 67,
        "counts": { "total": 3, "active": 3, "registered": 3, "weighed_in": 0, "withdrawn": 0, "disqualified": 0 },
        "created_at": "2026-11-29T11:35:53+01:00",
        "updated_at": "2026-11-29T11:35:53+01:00"
      }
    ],
    "created_at": "2026-11-29T11:35:53+01:00",
    "updated_at": "2026-11-29T11:35:53+01:00"
  }
}
```

- **404** tournoi inconnu.

### 6.4 `PUT /api/admin/tournaments/{tournament}`

Remplacement complet : **mêmes champs et règles que la création** (le frontend renvoie tout le
formulaire), avec ces différences :

- `starts_on` : la règle « aujourd'hui ou plus tard » ne s'applique que si la valeur change.
- À partir de `weigh_in`, `starts_on`, `ends_on`, `discipline`, `registration_deadline` et
  `weigh_in_tolerance_kg` sont **verrouillés** : les renvoyer avec la **même** valeur est
  accepté, avec une valeur différente répond **409** (rien n'est enregistré). `name`, `city`,
  `venue` et `description` restent modifiables dans tous les statuts.
- Le `slug` suit le nom (`Tournament::uniqueSlug($name, $id)`), comme pour les clubs.
- Si `starts_on` change, les âges changent : la catégorie de chaque inscription active est
  recalculée (voir [4.4](#44-catégories)).

- **200** `{ "data": Tournoi (détail), "reassignment": Réaffectation | null }` ; `reassignment`
  vaut `null` si `starts_on` n'a pas changé.
- **409** `Les dates, la discipline, la date limite et la tolérance ne sont plus modifiables : la pesée a commencé.`
- **404** / **422** comme ci-dessus.

### 6.5 `DELETE /api/admin/tournaments/{tournament}`

Supprime le tournoi et ses catégories (cascade). Un brouillon n'a pas d'inscription.

- **204** sans corps.
- **409** `Seul un tournoi en brouillon peut être supprimé.`
- **404** tournoi inconnu.

### 6.6 `POST /api/admin/tournaments/{tournament}/transition`

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `status` | string | obligatoire, une valeur de `TournamentStatus` |

```json
{ "status": "registration_open" }
```

- **200** `{ "data": Tournoi (détail) }` avec le nouveau statut, `can` et `transitions` à jour.
- **409** :
  - transition non prévue : `Impossible de passer de « Brouillon » à « Pesée ».`
  - statut actuel : `Le tournoi est déjà au statut « Inscriptions ouvertes ».`
  - `draft` → `registration_open` sans catégorie : `Ajoutez au moins une catégorie avant d’ouvrir les inscriptions.`
  - ouverture ou réouverture avec une date limite passée : `La date limite d’inscription (28/12/2026 à 23:59) est passée : modifiez-la avant d’ouvrir les inscriptions.`
  - `weigh_in` → `registration_closed` avec des pesés : `Impossible de revenir aux inscriptions clôturées : 3 combattants ont déjà été pesés. Annulez leurs pesées d’abord.` (`1 combattant a déjà été pesé` au singulier)
- **422** `errors.status = ["Le champ statut est invalide."]` (valeur inconnue).
- **404** tournoi inconnu.

## 7. Endpoints super admin : catégories

### 7.1 `GET /api/admin/category-presets`

Gardé (décision 9) : le formulaire de génération doit connaître les préréglages, leurs
groupes d'âge et le nombre de catégories par sexe. Lu depuis `config/fighthub.php` via
`CategoryPresets`.

- **200**

```json
{
  "data": [
    {
      "key": "kickboxing_amateur",
      "label": "Kickboxing amateur (valeurs par défaut)",
      "default": true,
      "open_class": true,
      "age_groups": [
        { "key": "benjamins", "label": "Benjamins", "age_min": 10, "age_max": 11, "categories": { "male": 7, "female": 6 } },
        { "key": "minimes", "label": "Minimes", "age_min": 12, "age_max": 13, "categories": { "male": 8, "female": 7 } },
        { "key": "cadets", "label": "Cadets", "age_min": 14, "age_max": 15, "categories": { "male": 8, "female": 7 } },
        { "key": "juniors", "label": "Juniors", "age_min": 16, "age_max": 17, "categories": { "male": 12, "female": 7 } },
        { "key": "seniors", "label": "Seniors", "age_min": 18, "age_max": 40, "categories": { "male": 12, "female": 7 } },
        { "key": "veterans", "label": "Vétérans", "age_min": 41, "age_max": 60, "categories": { "male": 6, "female": 3 } }
      ]
    }
  ]
}
```

### 7.2 `GET /api/admin/tournaments/{tournament}/categories`

Toutes les catégories du tournoi, non paginées, par `sort_order` puis `id`.

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `sex` | string | facultatif : `male`, `female` |

- **200** `{ "data": [Catégorie avec counts, …] }`.
- **404** tournoi inconnu. **422** `sex` invalide.

### 7.3 `POST /api/admin/tournaments/{tournament}/categories`

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `name` | string | obligatoire, 2 à 100, **unique dans le tournoi** (sans tenir compte des majuscules) |
| `sex` | string | obligatoire : `male`, `female` |
| `age_min` | integer | obligatoire, 6 à 99 |
| `age_max` | integer | obligatoire, 6 à 99, ≥ `age_min` |
| `weight_min` | number | facultatif (`null` = pas de borne basse), 0 à 200, 2 décimales max, virgule acceptée. **Exclusif** |
| `weight_max` | number | facultatif (`null` = catégorie ouverte), 0 à 200, 2 décimales max, **strictement supérieur** à `weight_min`. **Inclusif** |

`sort_order` n'est pas lu : la catégorie est ajoutée à la fin (plus grand `sort_order` + 1).

```json
{
  "name": "Seniors Masculin -63,5 kg",
  "sex": "male",
  "age_min": 18,
  "age_max": 40,
  "weight_min": 60,
  "weight_max": "63,5"
}
```

- **201** `{ "data": Catégorie avec counts, "reassignment": Réaffectation }`.
- **409** `Les catégories ne sont plus modifiables : la pesée a commencé.`
- **422** :
  - chevauchement, sous la clé `overlap` (le formulaire l'affiche en haut, pas sous un champ) :
    `errors.overlap = ["Cette catégorie chevauche « Seniors Masculin -63,5 kg » (Masculin · 18-40 ans · -63,5 kg)."]`
  - `errors.name = ["Une catégorie porte déjà ce nom dans ce tournoi."]`
  - `errors.age_max = ["L’âge maximum doit être supérieur ou égal à l’âge minimum."]`
  - `errors.weight_max = ["Le poids maximum doit être supérieur au poids minimum."]`
  - `errors.weight_min = ["Le poids accepte deux décimales au maximum (exemple : 62,5)."]`
- **404** tournoi inconnu.

### 7.4 `PUT /api/admin/tournaments/{tournament}/categories/{category}`

Mêmes champs et règles que la création (remplacement complet). La catégorie elle-même est exclue
des contrôles d'unicité du nom et de chevauchement. `sort_order` n'est pas lu (voir
[7.7](#77-put-apiadmintournamentstournamentcategoriesorder)).

- **200** `{ "data": Catégorie avec counts, "reassignment": Réaffectation }`. La réaffectation
  est calculée même si seul le nom change (elle renvoie alors 0 changement).
- **409** / **422** / **404** comme la création (404 aussi si la catégorie n'est pas dans ce
  tournoi).

### 7.5 `DELETE /api/admin/tournaments/{tournament}/categories/{category}`

Supprimée si elle n'a **aucune inscription active** (décision 7). Ses inscriptions `withdrawn`
et `disqualified` restent, avec `category_id = null` (« Sans catégorie »).

- **204** sans corps.
- **409** `Les catégories ne sont plus modifiables : la pesée a commencé.`
- **409** `Impossible de supprimer cette catégorie : 3 combattants actifs y sont inscrits.` (`1 combattant actif y est inscrit` au singulier ; seuls `registered` et `weighed_in` comptent)
- **404** catégorie inconnue ou hors du tournoi.

### 7.6 `POST /api/admin/tournaments/{tournament}/categories/generate`

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `preset` | string | facultatif, clé d'un préréglage existant, défaut : le préréglage par défaut |
| `age_groups` | array of string | obligatoire, au moins 1, clés de groupes d'âge du préréglage, sans doublon |
| `sexes` | array of string | obligatoire, au moins 1 : `male`, `female`, sans doublon |

```json
{ "preset": "kickboxing_amateur", "age_groups": ["cadets", "juniors"], "sexes": ["male", "female"] }
```

- **201** si au moins une catégorie est créée, **200** si tout a été ignoré :

```json
{
  "data": {
    "created": [
      { "id": 91, "name": "Cadets Masculin -42 kg", "…": "Catégorie complète avec counts (5.2)" }
    ],
    "skipped": [
      {
        "name": "Juniors Masculin -63,5 kg",
        "sex": "male",
        "age_min": 16,
        "age_max": 17,
        "weight_min": 60,
        "weight_max": 63.5,
        "conflicting_category": { "id": 50, "name": "Juniors Masculin -63,5 kg" },
        "reason": "Chevauche « Juniors Masculin -63,5 kg »."
      }
    ],
    "summary": { "created": 33, "skipped": 1 }
  },
  "reassignment": { "checked": 40, "moved": 0, "unassigned": 0, "without_category": 0, "changes": [] }
}
```

- **409** `Les catégories ne sont plus modifiables : la pesée a commencé.`
- **422** :
  - `errors.preset = ["Ce préréglage de catégories n’existe pas."]`
  - `errors.age_groups = ["Choisissez au moins un groupe d’âge."]`
  - `errors["age_groups.0"] = ["Le groupe d’âge « poussins » n’existe pas dans ce préréglage."]`
  - `errors.sexes = ["Choisissez au moins un sexe."]`
- **404** tournoi inconnu.

### 7.7 `PUT /api/admin/tournaments/{tournament}/categories/order`

Fixe l'ordre d'affichage. Autorisé dans **tous** les statuts (l'ordre n'a pas d'effet sur
l'attribution des catégories). La route doit être déclarée **avant**
`PUT …/categories/{category}`.

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `ids` | array of integer | obligatoire, **exactement** tous les identifiants des catégories du tournoi, chacun une fois |

```json
{ "ids": [68, 67, 69, 70] }
```

`sort_order` devient 1, 2, 3… dans l'ordre reçu.

- **200** `{ "data": [Catégorie avec counts, …] }` dans le nouvel ordre.
- **422** `errors.ids = ["La liste doit contenir toutes les catégories du tournoi, une seule fois chacune."]`
- **404** tournoi inconnu.

## 8. Endpoints super admin : inscriptions

### 8.1 `GET /api/admin/tournaments/{tournament}/registrations`

Liste paginée des inscriptions du tournoi, tous clubs.

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `club_id` | integer | facultatif, club existant (club instantané de l'inscription) |
| `category_id` | integer ou `none` | facultatif : catégorie du tournoi, ou `none` pour les inscriptions sans catégorie |
| `status` | string | facultatif : `registered`, `weighed_in`, `withdrawn`, `disqualified`, `active`, `pending_decision`, `kept` (voir [3](#3-énumérations)) |
| `sex` | string | facultatif : `male`, `female` |
| `search` | string | facultatif, 100 max : chaque mot dans le prénom, le nom ou la licence du combattant |
| `sort` | string | facultatif : `name` (défaut : nom puis prénom), `category` (`sort_order` de la catégorie, sans catégorie à la fin, puis nom), `club` (nom du club, puis nom), `newest` (plus récentes d'abord) |
| `page` | integer | facultatif, défaut 1 |
| `per_page` | integer | facultatif, 5 à 100, défaut 25 (écran de pesée) |

- **200** `{ "data": [Inscription, …], "links": { … }, "meta": { … } }`
- **422** filtre invalide : `errors.category_id = ["Cette catégorie n’appartient pas à ce tournoi."]`,
  `errors.status = ["Le champ statut est invalide."]`.
- **404** tournoi inconnu.

### 8.2 `POST /api/admin/tournaments/{tournament}/registrations/preview`

Gardé (décision 9) : même aperçu que pour le coach ([10.3](#103-post-apitournamentstournamentregistrationspreview)),
pour des combattants de **n'importe quel club**. Mêmes corps, réponse
([5.4](#54-résultat-par-combattant-aperçu-et-inscription-groupée)) et validations ; `not_found`
ne concerne que les identifiants inconnus. Mêmes statuts que [8.3](#83-post-apiadmintournamentstournamentregistrations).
Limiteur `registrations-preview` (60 / minute).

- **200** `{ "data": { "results": [ … ], "summary": { "ok": n, "refused": m } } }`.
- **409** `Ouvrez les inscriptions avant d’inscrire des combattants.` (`draft`) ;
  `Les inscriptions ne sont plus modifiables après le tirage au sort.` (`drawn` et après).
- **422** / **404** comme [8.3](#83-post-apiadmintournamentstournamentregistrations).
- **429** limiteur `registrations-preview`.

### 8.3 `POST /api/admin/tournaments/{tournament}/registrations`

Inscription groupée, combattants de **n'importe quel club** (le club de chaque inscription est
celui du combattant). Statut `registration_open`, `registration_closed` ou `weigh_in`
(**jusqu'au tirage**, date limite ignorée, décision 1). Une inscription créée pendant la pesée
est `registered` et doit être pesée. Limiteur `registrations` (30 / minute).

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `registrations` | array | obligatoire, 1 à 100 éléments |
| `registrations.*.fighter_id` | integer | obligatoire, **distinct** dans la liste (l'existence n'est pas une règle de validation : un identifiant inconnu donne un refus `not_found`) |
| `registrations.*.declared_weight_kg` | number | obligatoire, 20 à 150, 2 décimales max, virgule acceptée |

```json
{
  "registrations": [
    { "fighter_id": 7, "declared_weight_kg": 62.5 },
    { "fighter_id": 31, "declared_weight_kg": "31,4" }
  ]
}
```

- **201** si au moins une inscription est créée, **200** si toutes sont refusées :
  `{ "data": { "results": [ … ], "summary": { "created": n, "refused": m } } }`
  (voir [5.4](#54-résultat-par-combattant-aperçu-et-inscription-groupée)).
- **409** `Ouvrez les inscriptions avant d’inscrire des combattants.` (`draft`) ;
  `Les inscriptions ne sont plus modifiables après le tirage au sort.` (`drawn` et après).
- **422** (rien n'est enregistré) :
  - `errors.registrations = ["Ajoutez au moins un combattant."]`
  - `errors.registrations = ["Vous pouvez inscrire 100 combattants au maximum par envoi."]`
  - `errors["registrations.1.fighter_id"] = ["Ce combattant apparaît deux fois dans la liste."]`
  - `errors["registrations.0.declared_weight_kg"] = ["Le poids doit être compris entre 20 et 150 kg."]`
  - `errors["registrations.0.declared_weight_kg"] = ["Le poids accepte deux décimales au maximum (exemple : 62,5)."]`
- **429** limiteur `registrations`.
- **404** tournoi inconnu.

### 8.4 `GET /api/admin/tournaments/{tournament}/registrations/export`

Export CSV des inscriptions. Mêmes filtres que la liste ([8.1](#81-get-apiadmintournamentstournamentregistrations))
sauf `page`, `per_page` et `sort` : toutes les lignes, triées par `sort_order` de la catégorie
(sans catégorie à la fin), puis nom, puis prénom. Limiteur `exports`.

- **200** fichier :
  - `Content-Type: text/csv; charset=UTF-8`
  - `Content-Disposition: attachment; filename="inscriptions-open-de-marrakech-de-kickboxing-2027-2026-12-05.csv"`
    (`inscriptions-{slug}-{date du jour AAAA-MM-JJ}.csv`)
  - encodage **UTF-8 avec BOM** (`EF BB BF` en tête), séparateur **point-virgule** (Excel en
    français), fins de ligne `CRLF`, champs entre guillemets doubles quand ils contiennent `;`,
    `"` ou un saut de ligne (guillemets doublés à l'intérieur) ;
  - une cellule qui commence par `=`, `+`, `-` ou `@` est préfixée d'une apostrophe `'`
    (protection contre l'injection de formules) ;
  - nombres avec une **virgule** décimale (`62,5`), dates `JJ/MM/AAAA`, dates et heures
    `JJ/MM/AAAA HH:MM` (Casablanca), cellule vide pour `null`.

Colonnes, dans cet ordre :

| # | En-tête | Contenu |
| - | ------- | ------- |
| 1 | `N°` | numéro de ligne (1, 2, 3…) |
| 2 | `Nom` | nom du combattant |
| 3 | `Prénom` | prénom |
| 4 | `Sexe` | `Masculin` / `Féminin` |
| 5 | `Date de naissance` | `14/03/2006` |
| 6 | `Âge au tournoi` | `20` |
| 7 | `Club` | club instantané de l'inscription |
| 8 | `Ville du club` | |
| 9 | `N° de licence` | |
| 10 | `Catégorie` | nom de la catégorie, ou `Sans catégorie` |
| 11 | `Poids déclaré (kg)` | `62,5` |
| 12 | `Poids pesé (kg)` | `63,8` ou vide |
| 13 | `Pesé le` | `02/01/2027 08:12` ou vide |
| 14 | `Statut` | libellé : `Inscrit`, `Pesé`, `Forfait`, `Disqualifié` |
| 15 | `Inscrit par` | nom de l'utilisateur |
| 16 | `Inscrit le` | `05/12/2026 10:12` |

Exemple (après le BOM) :

```text
N°;Nom;Prénom;Sexe;Date de naissance;Âge au tournoi;Club;Ville du club;N° de licence;Catégorie;Poids déclaré (kg);Poids pesé (kg);Pesé le;Statut;Inscrit par;Inscrit le
1;El Amrani;Yassine;Masculin;14/03/2006;20;Atlas Fight Club;Marrakech;LIC-001;Seniors Masculin -63,5 kg;62,5;;;Inscrit;Youssef El Amrani;05/12/2026 10:12
```

- Erreurs en **JSON** comme partout (**401**, **403**, **404**, **422** filtre invalide,
  **429**). Le frontend télécharge avec Axios (`responseType: 'blob'`) : en cas d'erreur, il
  doit relire le blob comme JSON pour afficher `message`.
- Pour que le navigateur expose `Content-Disposition` au frontend (origine `:5180` différente
  de l'API `:8010`), le backend ajoute `'Content-Disposition'` à `exposed_headers` dans
  `config/cors.php` (vide aujourd'hui).

### 8.5 `PUT /api/admin/tournaments/{tournament}/registrations/{registration}`

Modifie le poids déclaré d'une inscription `registered`. Statut `registration_open`,
`registration_closed` ou `weigh_in` (jusqu'au tirage, date limite ignorée, décision 1). La
catégorie est recalculée. Une inscription déjà pesée ne change pas de poids déclaré : on la
pèse à nouveau.

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `declared_weight_kg` | number | obligatoire, 20 à 150, 2 décimales max, virgule acceptée |

`category_id`, `club_id`, `status` et `fighter_id` sont ignorés.

- **200** `{ "data": Inscription }` (avec la nouvelle catégorie).
- **409** `Ouvrez les inscriptions avant d’inscrire des combattants.` / `Les inscriptions ne sont plus modifiables après le tirage au sort.`
- **409** `Seule une inscription au statut « Inscrit » peut être modifiée.`
- **422** `errors.declared_weight_kg = ["Aucune catégorie ne correspond à Yassine El Amrani : Masculin, 20 ans le 02/01/2027, 95,5 kg."]` (l'inscription ne change pas), ou les erreurs de poids habituelles.
- **404** inscription inconnue ou hors du tournoi.

### 8.6 `DELETE /api/admin/tournaments/{tournament}/registrations/{registration}`

Retire une inscription `registered` ou `weighed_in`, pour n'importe quel club :

- en `registration_open` : l'inscription est **supprimée** → **204** sans corps ;
- en `registration_closed` ou `weigh_in` : elle passe en **forfait** (`withdrawn`) →
  **200** `{ "data": Inscription }`.

Le frontend sait à l'avance lequel des deux grâce à `can.removal`.

- **409** `Les inscriptions ne peuvent pas être retirées dans ce statut du tournoi.` (`draft`, `drawn` et après)
- **409** `Yassine El Amrani est déjà forfait.` / `Yassine El Amrani est disqualifié : son inscription ne peut plus être retirée.`
- **404** inscription inconnue ou hors du tournoi.

### 8.7 `POST /api/admin/tournaments/{tournament}/registrations/{registration}/disqualify`

Disqualifie une inscription active (`registered` ou `weighed_in`). Statut `registration_open`,
`registration_closed` ou `weigh_in`. Pas de corps. Utilisé aussi comme décision après une pesée
hors limites.

- **200** `{ "data": Inscription }` avec `status: "disqualified"` (`weighed_weight_kg` est
  conservé).
- **409** `La disqualification n’est pas possible dans ce statut du tournoi.`
- **409** `Yassine El Amrani est déjà disqualifié.` / `Yassine El Amrani est forfait : il ne peut pas être disqualifié.`
- **404** inscription inconnue ou hors du tournoi.

### 8.8 `POST /api/admin/tournaments/{tournament}/registrations/{registration}/reinstate`

Réintègre une inscription `withdrawn` ou `disqualified` (décision 6). Statut
`registration_open`, `registration_closed` ou `weigh_in` (jusqu'au tirage ; la date limite ne
compte pas). Pas de corps.

Effets, dans une transaction :

1. statut = `weighed_in` si `weighed_weight_kg` n'est pas nul (le poids et `weighed_at` sont
   conservés), sinon `registered` ;
2. `kept_in_category_at` = `null` ;
3. catégorie recalculée (règle de [4.5](#45-attribution-dune-catégorie)) : `null` si rien ne
   correspond, l'inscription n'est pas refusée pour autant ;
4. `weight_check` et `decision_required` recalculés : un combattant réintégré pendant la pesée
   hors des limites doit de nouveau faire l'objet d'une décision.

- **200**

```json
{
  "data": {
    "id": 41,
    "status": "weighed_in",
    "status_label": "Pesé",
    "weighed_weight_kg": 65.3,
    "within_limits": true,
    "weight_check": "within_limits",
    "decision_required": false,
    "available_decisions": null,
    "proposed_category": null,
    "kept_in_category_at": null,
    "category": { "id": 68, "name": "Seniors Masculin -67 kg", "label": "Masculin · 18-40 ans · -67 kg", "weight_label": "-67 kg" },
    "…": "Inscription complète (5.3)"
  },
  "reinstatement": {
    "previous_status": "disqualified",
    "previous_status_label": "Disqualifié",
    "previous_category": { "id": 67, "name": "Seniors Masculin -63,5 kg" },
    "category_changed": true
  }
}
```

`reinstatement.previous_category` vaut `{ id, name }` ou `null` ; le frontend affiche un
avertissement quand `category_changed` est vrai ou que `data.category` est `null`.

- **409** `Les inscriptions ne peuvent plus être réintégrées après le tirage au sort.` (`drawn` et après)
- **409** `Yassine El Amrani n’est ni forfait ni disqualifié.` (statut `registered` ou `weighed_in`)
- **404** inscription inconnue ou hors du tournoi.

## 9. Endpoints super admin : pesée

Tous ces endpoints, sauf l'avancement ([9.6](#96-get-apiadmintournamentstournamentweigh-inprogress)),
exigent le statut `weigh_in`, sinon **409** `La pesée n’est pas ouverte pour ce tournoi.`
Chaque endpoint verrouille l'inscription
(`lockForUpdate`) dans une transaction : deux saisies simultanées ne se mélangent pas.

### 9.1 `POST /api/admin/tournaments/{tournament}/registrations/{registration}/weigh`

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `weighed_weight_kg` | number | obligatoire, 20 à 150, 2 décimales max, virgule acceptée |

```json
{ "weighed_weight_kg": "65,3" }
```

Effets (voir [4.7](#47-pesée)) : `weighed_weight_kg`, `weighed_at` = maintenant, statut
`weighed_in`, `kept_in_category_at` = `null`, `weight_kg` de la fiche du combattant mis à jour.
La catégorie ne change jamais ici. Peser à nouveau une inscription `weighed_in` corrige la
saisie (même traitement : une décision « maintenir » précédente est effacée).

- **200** [Résultat de pesée](#56-résultat-de-pesée) `{ "data": { "registration", "within_limits", "weight_check", "decision_required", "available_decisions", "limits", "proposed_category", "message" } }`.
- **409** `La pesée n’est pas ouverte pour ce tournoi.`
- **409** `Impossible de peser Yassine El Amrani : il est forfait.` / `Impossible de peser Yassine El Amrani : il est disqualifié.` (le réintégrer d'abord avec `reinstate`)
- **422** `errors.weighed_weight_kg = ["Le poids doit être compris entre 20 et 150 kg."]`,
  `errors.weighed_weight_kg = ["Le poids accepte deux décimales au maximum (exemple : 62,5)."]`.
- **404** inscription inconnue ou hors du tournoi.

### 9.2 `POST /api/admin/tournaments/{tournament}/registrations/{registration}/move`

Décision après une pesée : place une inscription **`weighed_in`** dans une autre catégorie.

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `category_id` | integer | obligatoire, catégorie **de ce tournoi**, dans laquelle le combattant entre : même sexe, âge au tournoi dans la tranche, poids de pesée dans `]weight_min, weight_max + tolérance]` |

```json
{ "category_id": 68 }
```

`kept_in_category_at` repasse à `null`.

- **200** `{ "data": Inscription }` (nouvelle catégorie, `within_limits: true`,
  `weight_check: "within_limits"`, `decision_required: false`, `available_decisions` et
  `proposed_category` à `null`).
- **409** `La pesée n’est pas ouverte pour ce tournoi.`
- **409** `Pesez Yassine El Amrani avant de changer sa catégorie.` (statut `registered`) / `Impossible de changer la catégorie de Yassine El Amrani : il est forfait.` (ou `disqualifié`)
- **422** `errors.category_id = ["Cette catégorie n’appartient pas à ce tournoi."]`
- **422** `errors.category_id = ["La catégorie « Seniors Masculin -60 kg » n’accepte pas ce combattant (Masculin, 20 ans le 02/01/2027, 65,3 kg)."]`
- **422** `errors.category_id = ["Yassine El Amrani est déjà dans cette catégorie."]`
- **404** inscription inconnue ou hors du tournoi.

### 9.3 `POST /api/admin/tournaments/{tournament}/registrations/{registration}/keep`

Décision « maintenir » (décision 4) : un combattant **pesé sous la limite basse** de sa catégorie
(`weight_check: "below_minimum"`) y reste et « combat au-dessus ». Remplit
`kept_in_category_at` (maintenant). Pas de corps. Un combattant au-dessus de la limite haute
(tolérance comprise) ne peut pas être maintenu : seulement `move` ou `disqualify`.

- **200** `{ "data": Inscription }` avec `weight_check: "below_minimum"`,
  `decision_required: false`, `available_decisions` et `proposed_category` à `null`, et
  `kept_in_category_at` rempli.
- **409** `La pesée n’est pas ouverte pour ce tournoi.`
- **409** `Pesez Yassine El Amrani avant de décider de sa catégorie.` (statut `registered`) / `Impossible de maintenir Yassine El Amrani : il est forfait.` (ou `disqualifié`)
- **409** `Seul un combattant pesé sous la limite basse de sa catégorie peut y être maintenu.` (`weight_check` autre que `below_minimum`)
- **409** `Yassine El Amrani est déjà maintenu dans sa catégorie.`
- **404** inscription inconnue ou hors du tournoi.

### 9.4 `POST /api/admin/tournaments/{tournament}/registrations/{registration}/absent`

« Absent à la pesée » : une inscription `registered` passe en forfait (`withdrawn`). Pas de corps.

- **200** `{ "data": Inscription }` avec `status: "withdrawn"`.
- **409** `La pesée n’est pas ouverte pour ce tournoi.`
- **409** `Yassine El Amrani a déjà été pesé : annulez la pesée avant de le déclarer absent.`
- **409** `Yassine El Amrani est déjà forfait.` / `Yassine El Amrani est disqualifié.`
- **404** inscription inconnue ou hors du tournoi.

### 9.5 `POST /api/admin/tournaments/{tournament}/registrations/{registration}/undo-weigh`

Remet une inscription `weighed_in` au statut `registered` et efface `weighed_weight_kg`,
`weighed_at` et `kept_in_category_at`. La catégorie actuelle est conservée ; `weight_kg` de la
fiche n'est pas restauré (décision 5). Pas de corps. Un forfait ou un disqualifié se remet en jeu
avec `reinstate` ([8.8](#88-post-apiadmintournamentstournamentregistrationsregistrationreinstate)),
puis, s'il avait été pesé, on annule sa pesée.

- **200** `{ "data": Inscription }` avec `status: "registered"`.
- **409** `La pesée n’est pas ouverte pour ce tournoi.`
- **409** `Yassine El Amrani n’a pas encore été pesé.` (déjà `registered`)
- **409** `Impossible d’annuler la pesée de Yassine El Amrani : il est forfait. Réintégrez-le d’abord.` (ou `disqualifié`)
- **404** inscription inconnue ou hors du tournoi.

### 9.6 `GET /api/admin/tournaments/{tournament}/weigh-in/progress`

Disponible dans **tous** les statuts, sans 409 : avant la pesée, tous les inscrits actifs sont
`remaining` (utile pour préparer la pesée), et après la pesée l'écran reste consultable.

- **200** [Avancement de la pesée](#57-avancement-de-la-pesée).
- **404** tournoi inconnu.

## 10. Endpoints coach

Toutes ces routes : connecté + `role:coach`. Le club est toujours celui du coach connecté. Un
tournoi en brouillon répond **404** sur toutes les routes.

### 10.1 `GET /api/tournaments`

Tournois publiés (tous sauf `draft`), paginés. **Le backend renvoie la liste dans cet ordre**
(décision 11), la pagination le conserve d'une page à l'autre et les filtres s'appliquent à
l'intérieur de cet ordre :

| Groupe (`list_group`) | Tournois | Tri dans le groupe |
| --------------------- | -------- | ------------------ |
| 1. `registration_open` | statut `registration_open` | date limite la plus proche d'abord (`registration_deadline` croissant, sans date limite à la fin), puis `starts_on` croissant |
| 2. `upcoming` | autres tournois à venir : statut `registration_closed`, `weigh_in`, `drawn` ou `in_progress`, dont la date de fin (`ends_on`, ou `starts_on` sans date de fin) est aujourd'hui ou plus tard (Casablanca) | `starts_on` croissant (le plus proche d'abord) |
| 3. `past` | statut `completed`, ou date de fin passée | `starts_on` décroissant (le plus récent d'abord) |

À égalité, `id` croissant. Implémentation possible : un `CASE` SQL pour le groupe, puis les
tris du tableau.

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `status` | string | facultatif, une valeur de `TournamentStatus` **sauf** `draft` |
| `search` | string | facultatif, 100 max : chaque mot dans le nom, la ville ou le lieu |
| `page` | integer | facultatif, défaut 1 |
| `per_page` | integer | facultatif, 5 à 48, défaut 12 |

- **200**

```json
{
  "data": [
    {
      "id": 1,
      "name": "Open de Marrakech de Kickboxing 2027",
      "slug": "open-de-marrakech-de-kickboxing-2027",
      "discipline": "kickboxing",
      "discipline_label": "Kickboxing",
      "city": "Marrakech",
      "venue": "Salle omnisports municipale",
      "starts_on": "2027-01-02",
      "ends_on": "2027-01-03",
      "registration_deadline": "2026-12-28T23:59:00+01:00",
      "registration_deadline_passed": false,
      "weigh_in_tolerance_kg": 0.5,
      "status": "registration_open",
      "status_label": "Inscriptions ouvertes",
      "description": "Open régional ouvert à tous les clubs.",
      "counts": {
        "categories": 90,
        "clubs": 6,
        "registrations": { "total": 40, "active": 40, "registered": 40, "weighed_in": 0, "withdrawn": 0, "disqualified": 0, "without_category": 0 }
      },
      "can": { "register": true, "removal": "delete" },
      "my_registrations_count": 5,
      "list_group": "registration_open",
      "created_at": "2026-11-29T11:35:53+01:00",
      "updated_at": "2026-11-29T11:35:53+01:00"
    }
  ],
  "links": { "…": "voir Pagination" },
  "meta": { "current_page": 1, "last_page": 1, "per_page": 12, "total": 1, "…": "voir Pagination" }
}
```

- **422** `errors.status = ["Le champ statut est invalide."]` (y compris `draft`).
- **403** super admin.

### 10.2 `GET /api/tournaments/{tournament}`

- **200** le tournoi avec `can`, `my_registrations_count`, `categories` (toutes, par
  `sort_order`, avec `counts` tous clubs et `counts.mine`) et `my_registrations` (les
  inscriptions de son club, tous statuts, par nom du combattant) :

```json
{
  "data": {
    "id": 1,
    "name": "Open de Marrakech de Kickboxing 2027",
    "slug": "open-de-marrakech-de-kickboxing-2027",
    "discipline": "kickboxing",
    "discipline_label": "Kickboxing",
    "city": "Marrakech",
    "venue": "Salle omnisports municipale",
    "starts_on": "2027-01-02",
    "ends_on": "2027-01-03",
    "registration_deadline": "2026-12-28T23:59:00+01:00",
    "registration_deadline_passed": false,
    "weigh_in_tolerance_kg": 0.5,
    "status": "registration_open",
    "status_label": "Inscriptions ouvertes",
    "description": "Open régional ouvert à tous les clubs.",
    "counts": {
      "categories": 90,
      "clubs": 6,
      "registrations": { "total": 40, "active": 40, "registered": 40, "weighed_in": 0, "withdrawn": 0, "disqualified": 0, "without_category": 0 }
    },
    "can": { "register": true, "removal": "delete" },
    "my_registrations_count": 1,
    "list_group": "registration_open",
    "categories": [
      {
        "id": 67,
        "tournament_id": 1,
        "name": "Seniors Masculin -63,5 kg",
        "sex": "male",
        "sex_label": "Masculin",
        "age_min": 18,
        "age_max": 40,
        "weight_min": 60,
        "weight_max": 63.5,
        "label": "Masculin · 18-40 ans · -63,5 kg",
        "weight_label": "-63,5 kg",
        "sort_order": 67,
        "counts": { "total": 3, "active": 3, "registered": 3, "weighed_in": 0, "withdrawn": 0, "disqualified": 0, "mine": 1 },
        "created_at": "2026-11-29T11:35:53+01:00",
        "updated_at": "2026-11-29T11:35:53+01:00"
      }
    ],
    "my_registrations": [
      {
        "id": 41,
        "tournament_id": 1,
        "status": "registered",
        "status_label": "Inscrit",
        "declared_weight_kg": 62.5,
        "weighed_weight_kg": null,
        "weighed_at": null,
        "effective_weight_kg": 62.5,
        "age_on_tournament": 20,
        "within_limits": null,
        "weight_check": null,
        "decision_required": false,
        "available_decisions": null,
        "proposed_category": null,
        "kept_in_category_at": null,
        "fighter": {
          "id": 7,
          "first_name": "Yassine",
          "last_name": "El Amrani",
          "full_name": "Yassine El Amrani",
          "birth_date": "2006-03-14",
          "sex": "male",
          "sex_label": "Masculin",
          "weight_kg": 62.5,
          "license_number": "LIC-001",
          "photo_thumb_url": null,
          "archived_at": null
        },
        "club": { "id": 1, "name": "Atlas Fight Club", "city": "Marrakech", "logo_url": null },
        "category": { "id": 67, "name": "Seniors Masculin -63,5 kg", "label": "Masculin · 18-40 ans · -63,5 kg", "weight_label": "-63,5 kg" },
        "registered_by": { "id": 2, "name": "Youssef El Amrani" },
        "created_at": "2026-12-05T10:12:00+01:00",
        "updated_at": "2026-12-05T10:12:00+01:00"
      }
    ],
    "created_at": "2026-11-29T11:35:53+01:00",
    "updated_at": "2026-11-29T11:35:53+01:00"
  }
}
```

- **404** tournoi inconnu ou en brouillon. **403** super admin.

Pour choisir les combattants à inscrire, le frontend utilise l'endpoint existant
`GET /api/fighters` (fiches actives de son club) puis l'aperçu.

### 10.3 `POST /api/tournaments/{tournament}/registrations/preview`

Même corps que l'inscription groupée ([10.4](#104-post-apitournamentstournamentregistrations)),
mêmes contrôles, **rien n'est enregistré**. Limiteur `registrations-preview` (60 / minute).

- **200** `{ "data": { "results": [ … ], "summary": { "ok": n, "refused": m } } }`
  (voir [5.4](#54-résultat-par-combattant-aperçu-et-inscription-groupée)). Un combattant d'un
  autre club donne `not_found`.
- **409** `Les inscriptions à ce tournoi sont fermées.` (statut autre que `registration_open`)
- **409** `La date limite d’inscription (28/12/2026 à 23:59) est dépassée.`
- **422** comme [10.4](#104-post-apitournamentstournamentregistrations).
- **429** limiteur `registrations-preview`. **404** tournoi inconnu ou en brouillon.

### 10.4 `POST /api/tournaments/{tournament}/registrations`

Inscription groupée des combattants **de son club**. Statut `registration_open` et date limite
non passée. Limiteur `registrations` (30 / minute).

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `registrations` | array | obligatoire, 1 à 100 éléments |
| `registrations.*.fighter_id` | integer | obligatoire, distinct dans la liste |
| `registrations.*.declared_weight_kg` | number | obligatoire, 20 à 150, 2 décimales max, virgule acceptée |

`club_id`, `category_id`, `status` et `registered_by` ne sont **jamais** lus.

```json
{
  "registrations": [
    { "fighter_id": 7, "declared_weight_kg": 62.5 },
    { "fighter_id": 31, "declared_weight_kg": "31,4" }
  ]
}
```

- **201** si au moins une inscription est créée, **200** si toutes sont refusées :
  `{ "data": { "results": [ … ], "summary": { "created": n, "refused": m } } }`.
- **409** `Les inscriptions à ce tournoi sont fermées.`
- **409** `La date limite d’inscription (28/12/2026 à 23:59) est dépassée.`
- **422** (rien n'est enregistré) : mêmes messages que [8.3](#83-post-apiadmintournamentstournamentregistrations).
- **429** limiteur `registrations`. **404** tournoi inconnu ou en brouillon.

### 10.5 `PUT /api/tournaments/{tournament}/registrations/{registration}`

Modifie le poids déclaré d'une inscription `registered` de son club. Statut `registration_open`
et date limite non passée. La catégorie est recalculée.

| Paramètre | Type | Règles |
| --------- | ---- | ------ |
| `declared_weight_kg` | number | obligatoire, 20 à 150, 2 décimales max, virgule acceptée |

- **200** `{ "data": Inscription }`.
- **409** `Les inscriptions à ce tournoi sont fermées.` / `La date limite d’inscription (28/12/2026 à 23:59) est dépassée.`
- **409** `Seule une inscription au statut « Inscrit » peut être modifiée.`
- **422** `errors.declared_weight_kg = ["Aucune catégorie ne correspond à Yassine El Amrani : Masculin, 20 ans le 02/01/2027, 95,5 kg."]` (rien ne change), ou les erreurs de poids habituelles.
- **404** inscription inconnue, hors du tournoi, **ou d'un autre club** ; tournoi en brouillon.

### 10.6 `DELETE /api/tournaments/{tournament}/registrations/{registration}`

Retire une inscription `registered` ou `weighed_in` de son club :

- `registration_open` (avant **ou après** la date limite) : **supprimée** → **204** sans corps ;
- `registration_closed` ou `weigh_in` : **forfait** → **200** `{ "data": Inscription }` avec
  `status: "withdrawn"`.

- **409** `Les inscriptions ne peuvent pas être retirées dans ce statut du tournoi.` (`drawn` et après)
- **409** `Yassine El Amrani est déjà forfait.` / `Yassine El Amrani est disqualifié : son inscription ne peut plus être retirée.`
- **404** inscription inconnue, hors du tournoi, ou d'un autre club ; tournoi en brouillon.

## 11. Changement d'un endpoint de la phase 3 : `PUT /api/fighters/{fighter}`

Décision 8. L'endpoint de modification d'une fiche ([docs/api.md](../api.md#put-apifightersid))
garde ses champs, ses règles, ses autorisations et ses erreurs. Ce qui change :

- Quand la modification change **la date de naissance ou le sexe** du combattant (valeur
  réellement différente), le backend recalcule, dans la même transaction, la catégorie de
  **chacune de ses inscriptions actives** (`registered` ou `weighed_in`) dans les tournois **pas
  encore tirés** (`registration_open`, `registration_closed`, `weigh_in`), avec la règle de
  [4.5](#45-attribution-dune-catégorie) (âge au `starts_on` de chaque tournoi, poids déclaré ou
  poids de pesée).
- Si rien ne correspond, `category_id` passe à `null` : l'inscription reste inscrite et apparaît
  « Sans catégorie » dans les listes du super admin (`category_id=none`), dans
  `counts.registrations.without_category`, dans la ligne `category: null` de l'avancement et
  dans l'export CSV.
- Ce recalcul est fait **même si les catégories sont verrouillées** (pesée commencée) : il ne
  modifie pas les catégories, seulement la place du combattant. Il ne touche ni aux forfaits, ni
  aux disqualifiés, ni aux tournois `drawn`, `in_progress` ou `completed`.
- Les autres champs (nom, poids de la fiche, niveau, club…) ne déclenchent aucun recalcul : le
  poids déclaré appartient à l'inscription et le club de l'inscription est un instantané.
- Le comportement vaut pour le coach (ses combattants) comme pour le super admin.

La réponse **200** garde `{ "data": Combattant }` et ajoute à côté une clé `category_changes`
(liste vide si rien n'a changé), pour que le frontend puisse avertir :

```json
{
  "data": { "id": 7, "first_name": "Yassine", "…": "Combattant (docs/api.md)" },
  "category_changes": [
    {
      "registration_id": 41,
      "tournament": { "id": 1, "name": "Open de Marrakech de Kickboxing 2027" },
      "from": { "id": 67, "name": "Seniors Masculin -63,5 kg" },
      "to": null
    }
  ]
}
```

`from` et `to` valent `{ id, name }` ou `null` (`to: null` = « Sans catégorie »). À reporter dans
`docs/api.md` à la livraison.

## 12. Catalogue des messages d'erreur

Messages exacts (exemples avec des valeurs de démo). `{nom}` = nom complet du combattant.

### 409

| Contexte | Message |
| -------- | ------- |
| Supprimer un tournoi | `Seul un tournoi en brouillon peut être supprimé.` |
| Champs verrouillés | `Les dates, la discipline, la date limite et la tolérance ne sont plus modifiables : la pesée a commencé.` |
| Transition non prévue | `Impossible de passer de « {statut actuel} » à « {statut demandé} ».` |
| Transition vers le statut actuel | `Le tournoi est déjà au statut « {statut} ».` |
| Ouvrir sans catégorie | `Ajoutez au moins une catégorie avant d’ouvrir les inscriptions.` |
| Ouvrir avec une date limite passée | `La date limite d’inscription ({JJ/MM/AAAA à HH:MM}) est passée : modifiez-la avant d’ouvrir les inscriptions.` |
| Revenir avant la pesée | `Impossible de revenir aux inscriptions clôturées : {n} combattants ont déjà été pesés. Annulez leurs pesées d’abord.` |
| Catégories verrouillées | `Les catégories ne sont plus modifiables : la pesée a commencé.` |
| Supprimer une catégorie avec des inscrits actifs | `Impossible de supprimer cette catégorie : {n} combattants actifs y sont inscrits.` (`1 combattant actif y est inscrit`) |
| Coach, tournoi pas ouvert | `Les inscriptions à ce tournoi sont fermées.` |
| Coach, date limite passée | `La date limite d’inscription ({JJ/MM/AAAA à HH:MM}) est dépassée.` |
| SA, tournoi en brouillon | `Ouvrez les inscriptions avant d’inscrire des combattants.` |
| SA, après le tirage (inscrire, modifier un poids déclaré, aperçu) | `Les inscriptions ne sont plus modifiables après le tirage au sort.` |
| Modifier une inscription non `registered` | `Seule une inscription au statut « Inscrit » peut être modifiée.` |
| Retrait hors statut | `Les inscriptions ne peuvent pas être retirées dans ce statut du tournoi.` |
| Retrait d'un forfait | `{nom} est déjà forfait.` |
| Retrait d'un disqualifié | `{nom} est disqualifié : son inscription ne peut plus être retirée.` |
| Disqualification hors statut | `La disqualification n’est pas possible dans ce statut du tournoi.` |
| Disqualifier deux fois | `{nom} est déjà disqualifié.` |
| Disqualifier un forfait | `{nom} est forfait : il ne peut pas être disqualifié.` |
| Réintégrer après le tirage | `Les inscriptions ne peuvent plus être réintégrées après le tirage au sort.` |
| Réintégrer une inscription active | `{nom} n’est ni forfait ni disqualifié.` |
| Pesée hors statut | `La pesée n’est pas ouverte pour ce tournoi.` |
| Peser un forfait / disqualifié | `Impossible de peser {nom} : il est forfait.` / `… : il est disqualifié.` |
| `keep` avant la pesée | `Pesez {nom} avant de décider de sa catégorie.` |
| `keep` d'un forfait / disqualifié | `Impossible de maintenir {nom} : il est forfait.` / `… disqualifié.` |
| `keep` hors `below_minimum` | `Seul un combattant pesé sous la limite basse de sa catégorie peut y être maintenu.` |
| `keep` deux fois | `{nom} est déjà maintenu dans sa catégorie.` |
| `move` avant la pesée | `Pesez {nom} avant de changer sa catégorie.` |
| `move` d'un forfait / disqualifié | `Impossible de changer la catégorie de {nom} : il est forfait.` / `… disqualifié.` |
| Absent déjà pesé | `{nom} a déjà été pesé : annulez la pesée avant de le déclarer absent.` |
| Absent d'un forfait / disqualifié | `{nom} est déjà forfait.` / `{nom} est disqualifié.` |
| Annuler une pesée inexistante | `{nom} n’a pas encore été pesé.` |
| Annuler la pesée d'un forfait / disqualifié | `Impossible d’annuler la pesée de {nom} : il est forfait. Réintégrez-le d’abord.` / `… disqualifié. …` |

Accord : les messages qui parlent d'un combattant s'accordent avec son sexe (`il`/`elle`,
`pesé`/`pesée`, `inscrit`/`inscrite`, `disqualifié`/`disqualifiée`, `archivé`/`archivée`,
`maintenu`/`maintenue`, `réintégrez-le`/`réintégrez-la`) ;
« forfait » reste invariable. Exemple : `Salma Idrissi a déjà été pesée : annulez la pesée avant de la déclarer absente.`

### 422 (validation métier)

| Champ | Message |
| ----- | ------- |
| `overlap` | `Cette catégorie chevauche « {nom} » ({label}).` |
| `name` (catégorie) | `Une catégorie porte déjà ce nom dans ce tournoi.` |
| `declared_weight_kg` | `Aucune catégorie ne correspond à {nom} : {Sexe}, {âge} ans le {JJ/MM/AAAA}, {poids} kg.` |
| `category_id` (`move`) | `La catégorie « {nom} » n’accepte pas ce combattant ({Sexe}, {âge} ans le {JJ/MM/AAAA}, {poids} kg).` |
| `registrations.{i}.fighter_id` | `Ce combattant apparaît deux fois dans la liste.` |
| `ids` (ordre) | `La liste doit contenir toutes les catégories du tournoi, une seule fois chacune.` |

Les règles de forme (obligatoire, format, bornes) utilisent les messages français de
`lang/fr/validation.php` avec des noms d'attributs français (`attributes()` des FormRequest :
`nom du tournoi`, `discipline`, `ville`, `lieu`, `date de début`, `date de fin`,
`date limite d’inscription`, `tolérance de pesée`, `description`, `sexe`, `âge minimum`,
`âge maximum`, `poids minimum`, `poids maximum`, `poids déclaré`, `poids de pesée`,
`catégorie`, `statut`, `club`, `recherche`, `tri`, `nombre par page`), ou les messages
personnalisés indiqués dans les endpoints.

## 13. Notes d'implémentation et tâches backend

Les notes ci-dessous sont non contractuelles (seules les sections 1 à 12 engagent), sauf la
liste des tâches backend, qui fait partie de la livraison.

### Tâches backend (à livrer avec la phase)

- [ ] **Migration** `add_kept_in_category_at_to_registrations_table` (décision 4) :
  `$table->dateTime('kept_in_category_at')->nullable()->after('weighed_at');`, et
  `dropColumn('kept_in_category_at')` dans `down()`. `datetime` comme `weighed_at` (heure de
  Casablanca, sans conversion). Ajouter la colonne au `#[Fillable]` et aux casts
  (`'kept_in_category_at' => 'datetime'`) de `Registration`, un état de factory
  (`keptInCategory()`) et une ligne dans la table `registrations` de `docs/database.md`.
- [ ] **CORS** : ajouter `'Content-Disposition'` à `exposed_headers` dans `config/cors.php`
  (vide aujourd'hui), sinon le frontend ne peut pas lire le nom du fichier CSV.
- [ ] **Seeder de démo** : aucun combattant pesé (`weighed_in`, `weighed_weight_kg` ou
  `weighed_at` non nuls) dans un tournoi qui n'est pas en `weigh_in`. Aujourd'hui l'« Open de
  Marrakech » est en `registration_open` avec 12 inscriptions pesées. Soit ne plus les peser,
  soit ajouter un troisième tournoi de démo en `weigh_in` pour garder des exemples de pesée
  (avec au moins une décision en attente et un combattant maintenu). Le forfait de l'Open
  ouvert peut rester (un tournoi rouvert peut en avoir) mais il est plus clair de le retirer.
- [ ] **Limiteurs** `registrations-preview` (60/min), `registrations` (30/min) et `exports`
  (10/min) par utilisateur dans `AppServiceProvider` (décision 12).
- [ ] **`PUT /api/fighters/{fighter}`** : recalcul des inscriptions et clé `category_changes`
  ([section 11](#11-changement-dun-endpoint-de-la-phase-3--put-apifightersfighter)), avec ses
  tests.
- [ ] **Documentation** : endpoints dans `docs/api.md` (y compris le changement de
  `PUT /fighters/{id}`), nouvelle colonne dans `docs/database.md`, feuille de route du
  `README.md`.

### Backend

- **Contrôleurs et requêtes** : rangement existant, par exemple
  `Admin\TournamentController`, `Admin\TournamentTransitionController`,
  `Admin\CategoryController`, `Admin\GenerateCategoriesController`,
  `Admin\CategoryOrderController`, `Admin\CategoryPresetController`,
  `Admin\RegistrationController`, `Admin\RegistrationExportController`,
  `Admin\WeighInController` (ou un contrôleur invocable par action),
  `TournamentController` et `TournamentRegistrationController` côté coach ;
  `app/Http/Requests/Tournaments/…`.
- **Autorisations** : `TournamentPolicy` (coach : `published()` sinon `denyAsNotFound`),
  `RegistrationPolicy` (coach : même club sinon `denyAsNotFound`), comme `FighterPolicy`.
  Routes imbriquées avec `->scopeBindings()`.
- **Règles d'état** : regrouper le workflow et les permissions (sections 4.2 et 4.3) dans un
  seul endroit (par exemple des méthodes sur `TournamentStatus` ou une classe
  `App\Support\TournamentWorkflow`), réutilisé par les contrôleurs, `can` et `transitions`, pour
  que les trois ne divergent jamais.
- **Catégories** : `Tournament::findCategoryFor()` charge déjà les catégories une seule fois
  (`relationLoaded`) ; l'utiliser pour l'aperçu, l'inscription groupée et la réaffectation.
  Le contrôle de chevauchement compare en centièmes (`Weight::toHundredths()`). Écrire le
  contrôle `weight_check` et le recalcul de [4.5](#45-attribution-dune-catégorie) une seule
  fois (par exemple dans `Registration` ou une classe `App\Support\CategoryAssigner`), et
  l'utiliser partout : ressource, pesée, `keep`, `move`, réintégration, réaffectation,
  modification d'une fiche. `available_decisions`, `proposed_category` et `message` sortent du
  même calcul, pour que le résultat de pesée et l'inscription ne divergent jamais.
- **Listes et `proposed_category`** (décision 13) : dans `GET …/registrations` et le détail
  coach, charger une seule fois les catégories du tournoi avec leurs compteurs
  (`withCount`), puis chercher la catégorie proposée en mémoire pour chaque inscription en
  attente, sans requête par ligne (pas de N+1).
- **Concurrence** : inscription groupée dans une transaction ; la contrainte unique
  `(tournament_id, fighter_id)` tranche les doublons simultanés (attraper l'erreur d'unicité et
  la transformer en refus `already_registered`). Transitions, pesée et réaffectation :
  `lockForUpdate()` sur le tournoi ou l'inscription.
- **Une seule migration** : `kept_in_category_at` (voir les tâches). Toutes les autres colonnes
  existent déjà ; la suppression d'une catégorie s'appuie sur le `nullOnDelete` existant de
  `registrations.category_id`.
- **CSV** : `response()->streamDownload()`, BOM écrit en premier, `fputcsv($handle, $row, ';')`
  avec `eol: "\r\n"`.
- **Liste coach** : l'ordre de [10.1](#101-get-apitournaments) se fait en SQL (un `CASE` pour
  le groupe, puis les tris), pour que la pagination reste juste.

### Frontend

- Nouveau code dans `src/features/tournaments/` (API + hooks TanStack Query) et
  `src/pages/app/tournaments/…` ; enums dans `src/lib/domain.js`.
- Afficher ou masquer les actions à partir de `can` et `transitions`, jamais en recalculant les
  règles ; gérer quand même chaque 409 (message en toast, puis invalider la requête du
  tournoi).
- Après une mutation sur les catégories ou un changement de `starts_on`, afficher
  `reassignment` (« 2 combattants ont changé de catégorie, 1 n'a plus de catégorie ») avec le
  détail de `changes`.
- Pesée : après `weigh`, si `decision_required`, afficher un bouton par valeur de
  `available_decisions` : « Maintenir dans sa catégorie » (`keep`), « Placer en
  {proposed_category.name} » (`move`), « Disqualifier » (`disqualify`), plus « Annuler la
  pesée ». Dans la liste, filtre `status=pending_decision` pour les décisions en attente.
  Après un rechargement ou depuis une liste, les mêmes boutons se construisent à partir de
  `registration.available_decisions` et `registration.proposed_category` (décision 13), sans
  repeser ; le texte d'explication se recompose côté frontend à partir des champs, `message`
  n'existant que dans la réponse de `weigh`.
- Forfaits et disqualifiés : bouton « Réintégrer » quand `can.reinstate` ; afficher un
  avertissement si `reinstatement.category_changed` ou si la catégorie devient `null`.
- Fiche combattant : après `PUT /fighters/{id}`, si `category_changes` n'est pas vide, avertir
  (« Sa catégorie a changé dans l'Open de Marrakech… »).
- Liste des tournois du coach : afficher l'ordre reçu, avec un intertitre à chaque changement
  de `list_group`.
- Export : `api.get(…, { responseType: 'blob' })`, nom de fichier lu dans
  `Content-Disposition`, erreurs relues depuis le blob.
- Tant que le backend n'est pas fusionné, les tests et les maquettes utilisent les exemples JSON
  de ce document.

## 14. Hors périmètre (phases 5 et 6)

- Transitions vers `drawn`, `in_progress`, `completed`, tirage au sort, tableaux, résultats et
  export PDF.
- Prérequis que la phase 5 vérifiera (déjà rendus possibles ici) : `remaining = 0` et
  `pending_decision = 0` dans l'avancement de la pesée, plus aucune inscription active sans
  catégorie.
- Notifications aux coachs (changement de catégorie, disqualification) : non prévues.

## 15. Décisions

Les 12 questions ouvertes de la v0.1 ont été tranchées ensemble le 5 décembre 2026 (v0.2) ; la
v0.3 ajoute les décisions 13 et 14. Chaque décision est appliquée dans les sections indiquées.

| # | Sujet | Décision | Appliquée dans |
| - | ----- | -------- | -------------- |
| 1 | Inscriptions tardives | Le super admin inscrit des combattants et modifie les poids déclarés après la clôture et après la date limite, **jusqu'au tirage** (`registration_open`, `registration_closed`, `weigh_in`). | [4.3](#43-ce-qui-est-permis-selon-le-statut), [4.6](#46-inscriptions), `can.register`, [8.2](#82-post-apiadmintournamentstournamentregistrationspreview), [8.3](#83-post-apiadmintournamentstournamentregistrations), [8.5](#85-put-apiadmintournamentstournamentregistrationsregistration) |
| 2 | Date limite passée | Ouvrir ou rouvrir les inscriptions avec une `registration_deadline` passée est refusé (**409**) ; l'organisateur modifie d'abord la date limite. | [4.2](#42-cycle-de-vie-dun-tournoi), [6.6](#66-post-apiadmintournamentstournamenttransition) |
| 3 | Verrouillage | Ville toujours modifiable ; `registration_deadline` et `weigh_in_tolerance_kg` verrouillées à la pesée, comme les dates et la discipline. | [4.3](#43-ce-qui-est-permis-selon-le-statut), [6.4](#64-put-apiadmintournamentstournament) |
| 4 | Tolérance et « combattre au-dessus » | Tolérance sur la borne haute seulement. Un combattant pesé **sous la limite basse** a trois décisions : `keep` (il reste dans sa catégorie), `move`, `disqualify`. Au-dessus de la limite haute + tolérance : seulement `move` ou `disqualify`. Nouvelle colonne nullable `registrations.kept_in_category_at`, champ `kept_in_category_at` dans l'inscription, `decision_required` faux une fois maintenu ; effacée par une nouvelle pesée, `move`, `undo-weigh`, la réintégration et un recalcul qui change la catégorie. Nouvel endpoint `POST …/registrations/{registration}/keep`. | [3](#3-énumérations), [4.7](#47-pesée), [5.3](#53-inscription-registrationresource), [5.6](#56-résultat-de-pesée), [5.7](#57-avancement-de-la-pesée), [9.3](#93-post-apiadmintournamentstournamentregistrationsregistrationkeep), [tâches backend](#tâches-backend-à-livrer-avec-la-phase) |
| 5 | Annuler une pesée | Le poids précédent de la fiche (`weight_kg`) n'est **pas** restauré. | [4.7](#47-pesée), [9.5](#95-post-apiadmintournamentstournamentregistrationsregistrationundo-weigh) |
| 6 | Réintégration | Nouvel endpoint `POST /api/admin/tournaments/{tournament}/registrations/{registration}/reinstate` (super admin, jusqu'au tirage) : un forfait ou un disqualifié redevient `registered`, ou `weighed_in` s'il a un poids de pesée (`decision_required` recalculé), et sa catégorie est recalculée. **409** s'il n'est ni forfait ni disqualifié, ou après le tirage. `undo-weigh` ne traite plus que les inscriptions `weighed_in`. | [4.6](#46-inscriptions), `can.reinstate`, [8.8](#88-post-apiadmintournamentstournamentregistrationsregistrationreinstate), [9.5](#95-post-apiadmintournamentstournamentregistrationsregistrationundo-weigh) |
| 7 | Supprimer une catégorie | Permis si elle n'a **aucune inscription active** (`registered`, `weighed_in`) ; ses forfaits et disqualifiés restent avec `category_id = null`. **409** tant qu'une inscription active y est. | [4.4](#44-catégories), [7.5](#75-delete-apiadmintournamentstournamentcategoriescategory) |
| 8 | Fiche modifiée après inscription | Quand la date de naissance ou le sexe change (`PUT /api/fighters/{fighter}`, phase 3), la catégorie de chaque inscription active dans les tournois pas encore tirés est recalculée ; sans correspondance, `category_id = null` (« Sans catégorie » dans les listes et compteurs du super admin). | [4.4](#44-catégories), [4.5](#45-attribution-dune-catégorie), [section 11](#11-changement-dun-endpoint-de-la-phase-3--put-apifightersfighter) |
| 9 | Endpoints ajoutés | `GET /admin/category-presets` et `POST /admin/…/registrations/preview` sont gardés. | [7.1](#71-get-apiadmincategory-presets), [8.2](#82-post-apiadmintournamentstournamentregistrationspreview) |
| 10 | Super admin sur les routes coach | **403** (comme `/my-club`). | [1](#1-vue-densemble-des-endpoints) |
| 11 | Ordre de la liste coach | D'abord `registration_open` (date limite la plus proche d'abord), puis les autres tournois à venir (`starts_on` le plus proche d'abord), puis les passés (le plus récent d'abord). Le backend renvoie la liste dans cet ordre ; champ `list_group`. | [5.1](#51-tournoi-tournamentresource), [10.1](#101-get-apitournaments) |
| 12 | Limites de débit | Par utilisateur : aperçu 60 / minute, inscription groupée 30 / minute, export 10 / minute. | [2](#limites-de-débit-nouvelles), [8.2](#82-post-apiadmintournamentstournamentregistrationspreview), [8.3](#83-post-apiadmintournamentstournamentregistrations), [10.3](#103-post-apitournamentstournamentregistrationspreview), [10.4](#104-post-apitournamentstournamentregistrations) |
| 13 | Décision en attente dans l'inscription | `RegistrationResource` porte `available_decisions` et `proposed_category`, avec les mêmes formes et les mêmes règles que dans le résultat de pesée, quand `decision_required` est vrai ; les deux valent `null` quand il est faux. Calculés à chaque requête, présents partout où une inscription apparaît (liste SA, détail coach, réponses des actions), pour qu'une décision en attente s'affiche après un rechargement ou depuis n'importe quelle liste. | [3](#3-énumérations), [4.7](#47-pesée), [5.3](#53-inscription-registrationresource), [5.6](#56-résultat-de-pesée), [8.8](#88-post-apiadmintournamentstournamentregistrationsregistrationreinstate), [10.2](#102-get-apitournamentstournament), [notes](#13-notes-dimplémentation-et-tâches-backend) |
| 14 | Messages de pesée | Un message exact pour chaque `weight_check` et chaque situation : dans les limites ; au-dessus de la limite avec ou sans catégorie proposée ; sous la limite basse avec ou sans catégorie proposée ; sans catégorie avec ou sans catégorie proposée. La plage entre parenthèses suit la tolérance (`jusqu’à 64 kg avec la tolérance de 0,5 kg`, ou `jusqu’à 63,5 kg` si la tolérance vaut 0), la catégorie ouverte (`plus de 91 kg`) ou sans borne (`sans limite de poids`) ; les messages sous la limite basse ne dépendent pas de la tolérance. | [5.6](#messages-de-pesée-message) |

Restent des tâches backend de la phase (pas des décisions) : `Content-Disposition` dans
`exposed_headers` de `config/cors.php`, et la correction du seeder de démo pour qu'aucun
combattant ne soit pesé dans un tournoi qui n'est pas en `weigh_in` (voir les
[tâches backend](#tâches-backend-à-livrer-avec-la-phase)).
