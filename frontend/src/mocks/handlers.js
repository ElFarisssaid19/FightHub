/*
 * Mock API of Phase 4 (docs/contracts/phase-4.md v0.3), for development
 * while the backend branch is not merged, and for the Vitest tests.
 *
 * Only the Phase 4 endpoints are mocked, plus the section 11 change of
 * PUT /api/fighters/{fighter} (the real response gets `category_changes`).
 * Everything else goes to the real API.
 *
 * Dependencies are injected so the browser and the tests share the handlers:
 * - getUser(request): the signed-in user (UserResource) or null;
 * - getFighter(id, request, user): a FighterResource the user may see, or null;
 * - forwardFighterUpdate(request): the real PUT /fighters/{id} Response.
 */
import { http, HttpResponse } from 'msw/http'
import { PRESETS, presetRows } from './fixtures'
import {
  categoriesOf,
  categoryResource,
  categorySummary,
  adminCan,
  listGroup,
  nowIso,
  reassignment,
  registrationResource,
  registrationsOf,
  transitionRefusal,
  tournamentResource,
  weighState,
} from './resources'
import {
  ACTIVE,
  AFTER_DRAW,
  ageOn,
  BEFORE_DRAW,
  CATEGORIES_EDITABLE,
  categoriesOverlap,
  categoryMatches,
  csvDateTime,
  deadlinePassed,
  DISCIPLINE_LABELS,
  findCategoryFor,
  frDate,
  hundredths,
  isoToLocal,
  isValidDate,
  localToIso,
  messages,
  parseWeight,
  recalculatedCategoryId,
  REGISTRATION_STATUS_LABELS,
  SEX_LABELS,
  sortCategories,
  today,
  TOURNAMENT_STATUS_LABELS,
  weighMessage,
} from './rules'

/* Responses */

const json = (body, status = 200) => HttpResponse.json(body, { status })
const noContent = () => new HttpResponse(null, { status: 204 })
const fail = (status, message) => json({ message }, status)
const notFound = () => fail(404, messages.notFound)

/** Laravel 422: first message, plus "(et N erreurs de plus)". */
function invalid(errors) {
  const entries = Object.entries(errors)
  const extra = entries.length - 1
  const suffix =
    extra > 0 ? ` (et ${extra} erreur${extra > 1 ? 's' : ''} de plus)` : ''
  return json(
    {
      message: `${entries[0][1]}${suffix}`,
      errors: Object.fromEntries(entries.map(([key, text]) => [key, [text]])),
    },
    422,
  )
}

async function readBody(request) {
  try {
    return (await request.json()) ?? {}
  } catch {
    return {}
  }
}

const text = (value) =>
  value === null || value === undefined ? '' : String(value).trim()

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()

/** Every word of `search` appears in one of `fields`. */
function matchesSearch(search, fields) {
  const words = normalize(search).split(/\s+/).filter(Boolean)
  const haystack = fields.map(normalize)
  return words.every((word) => haystack.some((field) => field.includes(word)))
}

const isInteger = (value) =>
  value !== '' &&
  value !== null &&
  value !== undefined &&
  Number.isInteger(Number(value))

/** Laravel paginator JSON (only what the frontend reads is meaningful). */
function paginate(items, url, defaultPerPage) {
  const perPage = Number(url.searchParams.get('per_page') ?? defaultPerPage)
  const page = Math.max(1, Number(url.searchParams.get('page') ?? 1) || 1)
  const total = items.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const start = (page - 1) * perPage
  const data = items.slice(start, start + perPage)
  const link = (target) => {
    const next = new URL(url)
    next.searchParams.set('page', String(target))
    return next.toString()
  }
  return {
    data,
    links: {
      first: link(1),
      last: link(lastPage),
      prev: page > 1 ? link(page - 1) : null,
      next: page < lastPage ? link(page + 1) : null,
    },
    meta: {
      current_page: page,
      from: data.length ? start + 1 : null,
      last_page: lastPage,
      links: [],
      path: `${url.origin}${url.pathname}`,
      per_page: perPage,
      to: data.length ? start + data.length : null,
      total,
    },
  }
}

function perPageError(url, min, max) {
  const raw = url.searchParams.get('per_page')
  if (raw === null) return null
  const value = Number(raw)
  return Number.isInteger(value) && value >= min && value <= max
    ? null
    : `La valeur de nombre par page doit être comprise entre ${min} et ${max}.`
}

/* Weights from requests */

function weightError(raw, attribute, { min = 20, max = 150 } = {}) {
  const parsed = parseWeight(raw)
  if (parsed.error === 'missing')
    return { error: `Le champ ${attribute} est obligatoire.` }
  if (parsed.error === 'numeric')
    return { error: `Le champ ${attribute} doit contenir un nombre.` }
  if (parsed.error === 'decimals') return { error: messages.weightDecimals }
  if (parsed.value < min || parsed.value > max)
    return {
      error:
        min === 20 && max === 150
          ? messages.weightRange
          : `La valeur de ${attribute} doit être comprise entre ${min} et ${max}.`,
    }
  return { value: parsed.value }
}

/** FighterResource fields kept in a registration. */
const pickFighter = (f) => ({
  id: f.id,
  first_name: f.first_name,
  last_name: f.last_name,
  full_name: f.full_name ?? `${f.first_name} ${f.last_name}`,
  birth_date: f.birth_date,
  sex: f.sex,
  sex_label: SEX_LABELS[f.sex],
  weight_kg: f.weight_kg,
  license_number: f.license_number ?? null,
  photo_thumb_url: f.photo_thumb_url ?? null,
  archived_at: f.archived_at ?? null,
})

export function createHandlers({
  db,
  apiUrl,
  getUser,
  getFighter,
  forwardFighterUpdate,
}) {
  const u = (path) => `${apiUrl}/api${path}`
  const now = () => db.now()

  /** Auth (401), role (403), then the resolver with `user`. */
  const as = (role, resolver) => async (info) => {
    const user = await getUser(info.request)
    if (!user) return fail(401, messages.unauthenticated)
    if (role === 'super_admin' && user.role !== 'super_admin')
      return fail(403, messages.adminOnly)
    if (role === 'coach' && user.role !== 'coach')
      return fail(403, messages.coachOnly)
    return resolver({ ...info, user })
  }

  const findTournament = (id, { coach = false } = {}) => {
    const tournament = db.tournaments.find((t) => String(t.id) === String(id))
    if (!tournament || (coach && tournament.status === 'draft')) return null
    return tournament
  }
  const findCategory = (tournament, id) =>
    db.categories.find(
      (c) => String(c.id) === String(id) && c.tournament_id === tournament.id,
    ) ?? null
  const findRegistration = (tournament, id, clubId) =>
    db.registrations.find(
      (r) =>
        String(r.id) === String(id) &&
        r.tournament_id === tournament.id &&
        (clubId === undefined || r.club.id === clubId),
    ) ?? null

  const touch = (record) => {
    record.updated_at = nowIso(db)
  }

  /** Recalculate every active registration (4.4), returns the changes. */
  function reassign(tournament) {
    const categories = categoriesOf(db, tournament)
    const changes = []
    for (const registration of registrationsOf(db, tournament)) {
      if (!ACTIVE.has(registration.status)) continue
      const next = recalculatedCategoryId(registration, tournament, categories)
      if (next !== registration.category_id) {
        changes.push({ registration, from: registration.category_id, to: next })
        registration.category_id = next
        registration.kept_in_category_at = null
        touch(registration)
      }
    }
    return reassignment(db, tournament, changes)
  }

  /* Tournament form (6.2, 6.4) */

  function validateTournament(body, existing) {
    const errors = {}
    const values = {}

    values.name = text(body.name)
    if (!values.name) errors.name = 'Le champ nom du tournoi est obligatoire.'
    else if (values.name.length < 3)
      errors.name =
        'Le texte de nom du tournoi doit contenir au moins 3 caractères.'
    else if (values.name.length > 255)
      errors.name =
        'Le texte de nom du tournoi ne peut pas contenir plus de 255 caractères.'

    values.discipline = text(body.discipline)
    if (!(values.discipline in DISCIPLINE_LABELS))
      errors.discipline = 'Choisissez une discipline.'

    values.city = text(body.city)
    if (!values.city) errors.city = 'Le champ ville est obligatoire.'
    else if (values.city.length < 2)
      errors.city = 'Le texte de ville doit contenir au moins 2 caractères.'
    else if (values.city.length > 100)
      errors.city =
        'Le texte de ville ne peut pas contenir plus de 100 caractères.'

    values.venue = text(body.venue) || null
    if (values.venue && values.venue.length > 255)
      errors.venue =
        'Le texte de lieu ne peut pas contenir plus de 255 caractères.'

    values.starts_on = text(body.starts_on)
    if (!values.starts_on)
      errors.starts_on = 'Le champ date de début est obligatoire.'
    else if (!isValidDate(values.starts_on))
      errors.starts_on = "Le champ date de début n'est pas une date valide."
    else if (
      (!existing || existing.starts_on !== values.starts_on) &&
      values.starts_on < today(now())
    )
      errors.starts_on = 'La date de début doit être aujourd’hui ou plus tard.'

    values.ends_on = text(body.ends_on) || null
    if (values.ends_on) {
      if (!isValidDate(values.ends_on))
        errors.ends_on = "Le champ date de fin n'est pas une date valide."
      else if (!errors.starts_on && values.ends_on < values.starts_on)
        errors.ends_on =
          'La date de fin doit être égale ou postérieure à la date de début.'
    }

    const deadline = text(body.registration_deadline) || null
    values.registration_deadline_local = deadline
    if (deadline) {
      const valid =
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(deadline) &&
        isValidDate(deadline.slice(0, 10)) &&
        Number(deadline.slice(11, 13)) < 24 &&
        Number(deadline.slice(14, 16)) < 60
      if (!valid)
        errors.registration_deadline =
          'La date limite d’inscription doit être une date et une heure valides.'
      else if (!errors.starts_on && deadline >= `${values.starts_on}T00:00`)
        errors.registration_deadline =
          'La date limite d’inscription doit être avant le début du tournoi.'
    }

    const tolerance = text(body.weigh_in_tolerance_kg)
    if (tolerance === '') values.weigh_in_tolerance_kg = 0
    else {
      const parsed = parseWeight(tolerance)
      if (parsed.error === 'numeric')
        errors.weigh_in_tolerance_kg =
          'Le champ tolérance de pesée doit contenir un nombre.'
      else if (parsed.error === 'decimals')
        errors.weigh_in_tolerance_kg =
          'La tolérance de pesée accepte deux décimales au maximum.'
      else if (parsed.value > 5)
        errors.weigh_in_tolerance_kg =
          'La tolérance de pesée doit être comprise entre 0 et 5 kg.'
      else values.weigh_in_tolerance_kg = parsed.value
    }

    values.description = text(body.description) || null
    if (values.description && values.description.length > 5000)
      errors.description =
        'Le texte de description ne peut pas contenir plus de 5000 caractères.'

    return { errors, values }
  }

  function uniqueSlug(name, id) {
    const base =
      normalize(name)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'tournoi'
    let slug = base
    let n = 2
    while (db.tournaments.some((t) => t.slug === slug && t.id !== id)) {
      slug = `${base}-${n}`
      n += 1
    }
    return slug
  }

  /* Categories (7.3) */

  function validateCategory(body, tournament, selfId = null) {
    const errors = {}
    const others = categoriesOf(db, tournament).filter((c) => c.id !== selfId)
    const values = {}

    values.name = text(body.name)
    if (!values.name) errors.name = 'Le champ nom est obligatoire.'
    else if (values.name.length < 2)
      errors.name = 'Le texte de nom doit contenir au moins 2 caractères.'
    else if (values.name.length > 100)
      errors.name =
        'Le texte de nom ne peut pas contenir plus de 100 caractères.'
    else if (others.some((c) => normalize(c.name) === normalize(values.name)))
      errors.name = messages.categoryNameTaken

    values.sex = text(body.sex)
    if (!values.sex) errors.sex = 'Le champ sexe est obligatoire.'
    else if (!(values.sex in SEX_LABELS))
      errors.sex = 'Le champ sexe est invalide.'

    for (const [key, label] of [
      ['age_min', 'âge minimum'],
      ['age_max', 'âge maximum'],
    ]) {
      const raw = text(body[key])
      if (raw === '') errors[key] = `Le champ ${label} est obligatoire.`
      else if (!isInteger(raw))
        errors[key] = `Le champ ${label} doit être un entier.`
      else if (Number(raw) < 6 || Number(raw) > 99)
        errors[key] = `La valeur de ${label} doit être comprise entre 6 et 99.`
      else values[key] = Number(raw)
    }
    if (!errors.age_min && !errors.age_max && values.age_max < values.age_min)
      errors.age_max =
        'L’âge maximum doit être supérieur ou égal à l’âge minimum.'

    for (const [key, label] of [
      ['weight_min', 'poids minimum'],
      ['weight_max', 'poids maximum'],
    ]) {
      const raw = text(body[key])
      if (raw === '') {
        values[key] = null
        continue
      }
      const result = weightError(raw, label, { min: 0, max: 200 })
      if (result.error) errors[key] = result.error
      else values[key] = result.value
    }
    if (
      !errors.weight_min &&
      !errors.weight_max &&
      values.weight_min !== null &&
      values.weight_max !== null &&
      hundredths(values.weight_max) <= hundredths(values.weight_min)
    )
      errors.weight_max =
        'Le poids maximum doit être supérieur au poids minimum.'

    if (Object.keys(errors).length === 0) {
      const conflict = sortCategories(others).find((c) =>
        categoriesOverlap(values, c),
      )
      if (conflict) errors.overlap = messages.overlap(conflict)
    }
    return { errors, values }
  }

  const nextSortOrder = (tournament) =>
    Math.max(0, ...categoriesOf(db, tournament).map((c) => c.sort_order)) + 1

  function addCategory(tournament, values) {
    db.seq.category += 1
    const category = {
      id: db.seq.category,
      tournament_id: tournament.id,
      name: values.name,
      sex: values.sex,
      age_min: values.age_min,
      age_max: values.age_max,
      weight_min: values.weight_min,
      weight_max: values.weight_max,
      sort_order: nextSortOrder(tournament),
      created_at: nowIso(db),
      updated_at: nowIso(db),
    }
    db.categories.push(category)
    return category
  }

  /* Registrations: filters shared by the list and the export (8.1) */

  function filterRegistrations(tournament, url) {
    const q = url.searchParams
    const errors = {}
    let list = registrationsOf(db, tournament)

    const clubId = q.get('club_id')
    if (clubId) list = list.filter((r) => String(r.club.id) === clubId)

    const categoryId = q.get('category_id')
    if (categoryId === 'none') list = list.filter((r) => r.category_id === null)
    else if (categoryId) {
      if (!findCategory(tournament, categoryId))
        errors.category_id = messages.categoryNotInTournament
      else list = list.filter((r) => String(r.category_id) === categoryId)
    }

    const status = q.get('status')
    if (status) {
      const filters = {
        registered: (r) => r.status === 'registered',
        weighed_in: (r) => r.status === 'weighed_in',
        withdrawn: (r) => r.status === 'withdrawn',
        disqualified: (r) => r.status === 'disqualified',
        active: (r) => ACTIVE.has(r.status),
        pending_decision: (r) => weighState(db, r).decision,
        kept: (r) =>
          r.status === 'weighed_in' && r.kept_in_category_at !== null,
      }
      if (!filters[status]) errors.status = 'Le champ statut est invalide.'
      else list = list.filter(filters[status])
    }

    const sex = q.get('sex')
    if (sex) {
      if (!(sex in SEX_LABELS)) errors.sex = 'Le champ sexe est invalide.'
      else list = list.filter((r) => r.fighter.sex === sex)
    }

    const search = q.get('search')
    if (search)
      list = list.filter((r) =>
        matchesSearch(search, [
          r.fighter.first_name,
          r.fighter.last_name,
          r.fighter.license_number,
        ]),
      )
    return { errors, list }
  }

  const byName = (a, b) =>
    a.fighter.last_name.localeCompare(b.fighter.last_name, 'fr') ||
    a.fighter.first_name.localeCompare(b.fighter.first_name, 'fr')

  const categoryOrder = (registration) =>
    db.categories.find((c) => c.id === registration.category_id)?.sort_order ??
    Number.MAX_SAFE_INTEGER

  /* Preview and bulk registration (5.4, 8.2, 8.3, 10.3, 10.4) */

  function validateBulk(body) {
    const errors = {}
    const list = body.registrations
    if (!Array.isArray(list) || list.length === 0) {
      errors.registrations = 'Ajoutez au moins un combattant.'
      return { errors }
    }
    if (list.length > 100) {
      errors.registrations =
        'Vous pouvez inscrire 100 combattants au maximum par envoi.'
      return { errors }
    }
    const seen = new Set()
    const items = list.map((item, index) => {
      const id = item?.fighter_id
      if (id === undefined || id === null || id === '')
        errors[`registrations.${index}.fighter_id`] =
          'Le champ combattant est obligatoire.'
      else if (!isInteger(id))
        errors[`registrations.${index}.fighter_id`] =
          'Le champ combattant doit être un entier.'
      else if (seen.has(Number(id)))
        errors[`registrations.${index}.fighter_id`] = messages.duplicateFighter
      seen.add(Number(id))
      const weight = weightError(item?.declared_weight_kg, 'poids déclaré')
      if (weight.error)
        errors[`registrations.${index}.declared_weight_kg`] = weight.error
      return { fighterId: Number(id), weight: weight.value }
    })
    return { errors, items }
  }

  async function bulk({ request, user, tournament, scope, save }) {
    const { errors, items } = validateBulk(await readBody(request))
    if (Object.keys(errors).length > 0) return invalid(errors)

    const categories = categoriesOf(db, tournament)
    const results = []
    for (const { fighterId, weight } of items) {
      const found = await getFighter(fighterId, request, user)
      const visible =
        found && (scope === 'admin' || found.club?.id === user.club?.id)
      const base = {
        fighter_id: fighterId,
        fighter: null,
        declared_weight_kg: weight,
        age_on_tournament: null,
      }
      const refuse = (code, reason) => ({
        ...base,
        ...(save
          ? { created: false, registration: null }
          : { ok: false, category: null }),
        reason_code: code,
        reason,
      })
      if (!visible) {
        results.push(refuse('not_found', messages.fighterNotFound))
        continue
      }
      const fighter = pickFighter(found)
      base.fighter = {
        id: fighter.id,
        full_name: fighter.full_name,
        sex: fighter.sex,
        sex_label: fighter.sex_label,
        birth_date: fighter.birth_date,
      }
      base.age_on_tournament = ageOn(fighter.birth_date, tournament.starts_on)

      const existing = registrationsOf(db, tournament).find(
        (r) => r.fighter.id === fighter.id,
      )
      if (fighter.archived_at) {
        results.push(refuse('archived', messages.archived(fighter)))
        continue
      }
      if (existing) {
        results.push(
          refuse(
            'already_registered',
            messages.alreadyRegistered(fighter, existing.status),
          ),
        )
        continue
      }
      const category = findCategoryFor(categories, tournament, fighter, weight)
      if (!category) {
        results.push(
          refuse(
            'no_category',
            messages.noCategory(fighter, tournament, weight),
          ),
        )
        continue
      }
      if (!save) {
        results.push({
          ...base,
          ok: true,
          category: categorySummary(category),
          reason_code: null,
          reason: null,
        })
        continue
      }
      db.seq.registration += 1
      const registration = {
        id: db.seq.registration,
        tournament_id: tournament.id,
        fighter,
        club: {
          id: found.club.id,
          name: found.club.name,
          city: found.club.city,
          logo_url: found.club.logo_url ?? null,
        },
        category_id: category.id,
        status: 'registered',
        declared_weight_kg: weight,
        weighed_weight_kg: null,
        weighed_at: null,
        kept_in_category_at: null,
        registered_by: { id: user.id, name: user.name },
        created_at: nowIso(db),
        updated_at: nowIso(db),
      }
      db.registrations.push(registration)
      results.push({
        ...base,
        created: true,
        registration: registrationResource(db, registration),
        reason_code: null,
        reason: null,
      })
    }

    if (!save) {
      const ok = results.filter((r) => r.ok).length
      return json({
        data: { results, summary: { ok, refused: results.length - ok } },
      })
    }
    const created = results.filter((r) => r.created).length
    return json(
      {
        data: {
          results,
          summary: { created, refused: results.length - created },
        },
      },
      created > 0 ? 201 : 200,
    )
  }

  const adminRegistrationRefusal = (tournament) => {
    if (tournament.status === 'draft') return messages.adminDraft
    if (AFTER_DRAW.has(tournament.status)) return messages.adminAfterDraw
    return null
  }
  const coachRegistrationRefusal = (tournament) => {
    if (tournament.status !== 'registration_open') return messages.coachClosed
    if (deadlinePassed(tournament, now()))
      return messages.coachDeadline(tournament.registration_deadline)
    return null
  }

  /** PUT …/registrations/{registration}: declared weight (8.5, 10.5). */
  async function updateDeclaredWeight({
    request,
    tournament,
    registration,
    refusal,
  }) {
    const body = await readBody(request)
    const weight = weightError(body.declared_weight_kg, 'poids déclaré')
    if (weight.error) return invalid({ declared_weight_kg: weight.error })
    if (refusal) return fail(409, refusal)
    if (registration.status !== 'registered')
      return fail(409, messages.onlyRegisteredEditable)
    const category = findCategoryFor(
      categoriesOf(db, tournament),
      tournament,
      registration.fighter,
      weight.value,
    )
    if (!category)
      return invalid({
        declared_weight_kg: messages.noCategory(
          registration.fighter,
          tournament,
          weight.value,
        ),
      })
    registration.declared_weight_kg = weight.value
    if (registration.category_id !== category.id) {
      registration.category_id = category.id
      registration.kept_in_category_at = null
    }
    touch(registration)
    return json({ data: registrationResource(db, registration) })
  }

  /** DELETE …/registrations/{registration} (8.6, 10.6). */
  function removeRegistration(tournament, registration) {
    const removal = adminCan(tournament).removal
    if (!removal) return fail(409, messages.removalNotAllowed)
    const fighter = registration.fighter
    if (registration.status === 'withdrawn')
      return fail(409, messages.alreadyWithdrawn(fighter))
    if (registration.status === 'disqualified')
      return fail(409, messages.disqualifiedCannotBeRemoved(fighter))
    if (removal === 'delete') {
      db.registrations.splice(db.registrations.indexOf(registration), 1)
      return noContent()
    }
    registration.status = 'withdrawn'
    touch(registration)
    return json({ data: registrationResource(db, registration) })
  }

  /* Weigh-in (5.6, 9) */

  function weighResult(registration) {
    const {
      tournament,
      category,
      check,
      within,
      decision,
      proposed,
      decisions,
    } = weighState(db, registration)
    const tolerance = tournament.weigh_in_tolerance_kg

    const maxAllowed =
      category && category.weight_max !== null
        ? (hundredths(category.weight_max) + hundredths(tolerance)) / 100
        : null
    const limits = category
      ? {
          weight_min: category.weight_min,
          weight_max: category.weight_max,
          tolerance_kg: tolerance,
          max_allowed_kg: maxAllowed,
        }
      : null

    return {
      registration: registrationResource(db, registration),
      within_limits: within,
      weight_check: check,
      decision_required: decision,
      available_decisions: decision ? decisions : [],
      limits,
      proposed_category: proposed ? categoryResource(db, proposed) : null,
      message: weighMessage({
        check,
        weight: registration.weighed_weight_kg,
        category,
        tolerance,
        proposed,
        fighter: registration.fighter,
      }),
    }
  }

  /** Common lookups of the admin registration routes. */
  const adminRegistrationRoute = (resolver) =>
    as('super_admin', async (info) => {
      const tournament = findTournament(info.params.tournament)
      if (!tournament) return notFound()
      const registration = findRegistration(
        tournament,
        info.params.registration,
      )
      if (!registration) return notFound()
      return resolver({ ...info, tournament, registration })
    })

  const weighInRoute = (resolver) =>
    adminRegistrationRoute((info) =>
      info.tournament.status !== 'weigh_in'
        ? fail(409, messages.weighInClosed)
        : resolver(info),
    )

  /* PUT /fighters/{fighter} (section 11) */

  function applyFighterUpdate(updated) {
    const changes = []
    for (const registration of db.registrations) {
      if (registration.fighter.id !== updated.id) continue
      const before = registration.fighter
      registration.fighter = { ...before, ...pickFighter(updated) }
      const tournament = db.tournaments.find(
        (t) => t.id === registration.tournament_id,
      )
      const identityChanged =
        before.birth_date !== updated.birth_date || before.sex !== updated.sex
      if (
        !identityChanged ||
        !ACTIVE.has(registration.status) ||
        !BEFORE_DRAW.has(tournament.status)
      )
        continue
      const next = recalculatedCategoryId(
        registration,
        tournament,
        categoriesOf(db, tournament),
      )
      if (next === registration.category_id) continue
      const ref = (id) => {
        const c = db.categories.find((category) => category.id === id)
        return c ? { id: c.id, name: c.name } : null
      }
      changes.push({
        registration_id: registration.id,
        tournament: { id: tournament.id, name: tournament.name },
        from: ref(registration.category_id),
        to: ref(next),
      })
      registration.category_id = next
      registration.kept_in_category_at = null
      touch(registration)
    }
    return changes
  }

  return [
    /* ── Super admin: tournaments ─────────────────────────────── */

    http.get(
      u('/admin/tournaments'),
      as('super_admin', ({ request }) => {
        const url = new URL(request.url)
        const status = url.searchParams.get('status')
        const search = url.searchParams.get('search')
        const errors = {}
        if (status && !(status in TOURNAMENT_STATUS_LABELS))
          errors.status = 'Le champ statut est invalide.'
        const perPage = perPageError(url, 5, 48)
        if (perPage) errors.per_page = perPage
        if (Object.keys(errors).length) return invalid(errors)

        const list = db.tournaments
          .filter((t) => !status || t.status === status)
          .filter(
            (t) => !search || matchesSearch(search, [t.name, t.city, t.venue]),
          )
          .sort((a, b) => b.starts_on.localeCompare(a.starts_on) || b.id - a.id)
        const page = paginate(list, url, 12)
        return json({
          ...page,
          data: page.data.map((t) => tournamentResource(db, t, 'admin-list')),
          status_counts: Object.entries(TOURNAMENT_STATUS_LABELS).map(
            ([value, label]) => ({
              status: value,
              label,
              count: db.tournaments.filter((t) => t.status === value).length,
            }),
          ),
        })
      }),
    ),

    http.post(
      u('/admin/tournaments'),
      as('super_admin', async ({ request, user }) => {
        const { errors, values } = validateTournament(await readBody(request))
        if (Object.keys(errors).length) return invalid(errors)
        db.seq.tournament += 1
        const tournament = {
          id: db.seq.tournament,
          name: values.name,
          slug: uniqueSlug(values.name, null),
          discipline: values.discipline,
          city: values.city,
          venue: values.venue,
          starts_on: values.starts_on,
          ends_on: values.ends_on,
          registration_deadline: values.registration_deadline_local
            ? localToIso(values.registration_deadline_local)
            : null,
          weigh_in_tolerance_kg: values.weigh_in_tolerance_kg,
          status: 'draft',
          description: values.description,
          created_by: { id: user.id, name: user.name },
          created_at: nowIso(db),
          updated_at: nowIso(db),
        }
        db.tournaments.push(tournament)
        return json(
          { data: tournamentResource(db, tournament, 'admin-detail') },
          201,
        )
      }),
    ),

    http.get(
      u('/admin/category-presets'),
      as('super_admin', () =>
        json({
          data: PRESETS.map((preset) => ({
            key: preset.key,
            label: preset.label,
            default: preset.default,
            open_class: preset.open_class,
            age_groups: preset.age_groups.map((group) => ({
              key: group.key,
              label: group.label,
              age_min: group.age_min,
              age_max: group.age_max,
              categories: Object.fromEntries(
                ['male', 'female'].map((sex) => [
                  sex,
                  presetRows(preset, [group.key], [sex]).length,
                ]),
              ),
            })),
          })),
        }),
      ),
    ),

    http.get(
      u('/admin/tournaments/:tournament'),
      as('super_admin', ({ params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        return json({
          data: tournamentResource(db, tournament, 'admin-detail'),
        })
      }),
    ),

    http.put(
      u('/admin/tournaments/:tournament'),
      as('super_admin', async ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const { errors, values } = validateTournament(
          await readBody(request),
          tournament,
        )
        if (Object.keys(errors).length) return invalid(errors)

        if (!adminCan(tournament).update_schedule) {
          const changed =
            values.starts_on !== tournament.starts_on ||
            values.ends_on !== tournament.ends_on ||
            values.discipline !== tournament.discipline ||
            values.registration_deadline_local !==
              isoToLocal(tournament.registration_deadline) ||
            hundredths(values.weigh_in_tolerance_kg) !==
              hundredths(tournament.weigh_in_tolerance_kg)
          if (changed) return fail(409, messages.scheduleLocked)
        }

        const startsChanged = values.starts_on !== tournament.starts_on
        Object.assign(tournament, {
          name: values.name,
          slug: uniqueSlug(values.name, tournament.id),
          discipline: values.discipline,
          city: values.city,
          venue: values.venue,
          starts_on: values.starts_on,
          ends_on: values.ends_on,
          registration_deadline:
            values.registration_deadline_local ===
            isoToLocal(tournament.registration_deadline)
              ? tournament.registration_deadline
              : values.registration_deadline_local
                ? localToIso(values.registration_deadline_local)
                : null,
          weigh_in_tolerance_kg: values.weigh_in_tolerance_kg,
          description: values.description,
        })
        touch(tournament)
        const report = startsChanged ? reassign(tournament) : null
        return json({
          data: tournamentResource(db, tournament, 'admin-detail'),
          reassignment: report,
        })
      }),
    ),

    http.delete(
      u('/admin/tournaments/:tournament'),
      as('super_admin', ({ params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        if (tournament.status !== 'draft')
          return fail(409, messages.deleteDraftOnly)
        db.tournaments.splice(db.tournaments.indexOf(tournament), 1)
        db.categories = db.categories.filter(
          (c) => c.tournament_id !== tournament.id,
        )
        return noContent()
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/transition'),
      as('super_admin', async ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const { status } = await readBody(request)
        if (!status)
          return invalid({ status: 'Le champ statut est obligatoire.' })
        if (!(status in TOURNAMENT_STATUS_LABELS))
          return invalid({ status: 'Le champ statut est invalide.' })
        const refusal = transitionRefusal(db, tournament, status)
        if (refusal) return fail(409, refusal)
        tournament.status = status
        touch(tournament)
        return json({
          data: tournamentResource(db, tournament, 'admin-detail'),
        })
      }),
    ),

    /* ── Super admin: categories ──────────────────────────────── */

    http.get(
      u('/admin/tournaments/:tournament/categories'),
      as('super_admin', ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const sex = new URL(request.url).searchParams.get('sex')
        if (sex && !(sex in SEX_LABELS))
          return invalid({ sex: 'Le champ sexe est invalide.' })
        return json({
          data: categoriesOf(db, tournament)
            .filter((c) => !sex || c.sex === sex)
            .map((c) => categoryResource(db, c)),
        })
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/categories/generate'),
      as('super_admin', async ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        if (!CATEGORIES_EDITABLE.has(tournament.status))
          return fail(409, messages.categoriesLocked)
        const body = await readBody(request)
        const errors = {}
        const preset = body.preset
          ? PRESETS.find((p) => p.key === body.preset)
          : PRESETS.find((p) => p.default)
        if (!preset) errors.preset = 'Ce préréglage de catégories n’existe pas.'
        const groups = Array.isArray(body.age_groups) ? body.age_groups : []
        if (groups.length === 0)
          errors.age_groups = 'Choisissez au moins un groupe d’âge.'
        else if (preset)
          groups.forEach((key, index) => {
            if (!preset.age_groups.some((g) => g.key === key))
              errors[`age_groups.${index}`] =
                `Le groupe d’âge « ${key} » n’existe pas dans ce préréglage.`
          })
        const sexes = Array.isArray(body.sexes) ? body.sexes : []
        if (sexes.length === 0) errors.sexes = 'Choisissez au moins un sexe.'
        else
          sexes.forEach((sex, index) => {
            if (!(sex in SEX_LABELS))
              errors[`sexes.${index}`] = `Le champ sexes.${index} est invalide.`
          })
        if (Object.keys(errors).length) return invalid(errors)

        const created = []
        const skipped = []
        for (const row of presetRows(preset, groups, sexes)) {
          const conflict = categoriesOf(db, tournament).find((c) =>
            categoriesOverlap(row, c),
          )
          if (conflict) {
            skipped.push({
              ...row,
              conflicting_category: { id: conflict.id, name: conflict.name },
              reason: `Chevauche « ${conflict.name} ».`,
            })
          } else {
            created.push(addCategory(tournament, row))
          }
        }
        const report = reassign(tournament)
        return json(
          {
            data: {
              created: created.map((c) => categoryResource(db, c)),
              skipped,
              summary: { created: created.length, skipped: skipped.length },
            },
            reassignment: report,
          },
          created.length > 0 ? 201 : 200,
        )
      }),
    ),

    http.put(
      u('/admin/tournaments/:tournament/categories/order'),
      as('super_admin', async ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const { ids } = await readBody(request)
        const categories = categoriesOf(db, tournament)
        const expected = categories.map((c) => c.id).sort((a, b) => a - b)
        const given = Array.isArray(ids) ? ids.map(Number) : []
        const sorted = [...given].sort((a, b) => a - b)
        if (
          sorted.length !== expected.length ||
          sorted.some((id, index) => id !== expected[index])
        )
          return invalid({ ids: messages.orderIds })
        given.forEach((id, index) => {
          const category = categories.find((c) => c.id === id)
          category.sort_order = index + 1
          touch(category)
        })
        return json({
          data: categoriesOf(db, tournament).map((c) =>
            categoryResource(db, c),
          ),
        })
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/categories'),
      as('super_admin', async ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        if (!CATEGORIES_EDITABLE.has(tournament.status))
          return fail(409, messages.categoriesLocked)
        const { errors, values } = validateCategory(
          await readBody(request),
          tournament,
        )
        if (Object.keys(errors).length) return invalid(errors)
        const category = addCategory(tournament, values)
        const report = reassign(tournament)
        return json(
          { data: categoryResource(db, category), reassignment: report },
          201,
        )
      }),
    ),

    http.put(
      u('/admin/tournaments/:tournament/categories/:category'),
      as('super_admin', async ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const category = findCategory(tournament, params.category)
        if (!category) return notFound()
        if (!CATEGORIES_EDITABLE.has(tournament.status))
          return fail(409, messages.categoriesLocked)
        const { errors, values } = validateCategory(
          await readBody(request),
          tournament,
          category.id,
        )
        if (Object.keys(errors).length) return invalid(errors)
        Object.assign(category, values)
        touch(category)
        const report = reassign(tournament)
        return json({
          data: categoryResource(db, category),
          reassignment: report,
        })
      }),
    ),

    http.delete(
      u('/admin/tournaments/:tournament/categories/:category'),
      as('super_admin', ({ params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const category = findCategory(tournament, params.category)
        if (!category) return notFound()
        if (!CATEGORIES_EDITABLE.has(tournament.status))
          return fail(409, messages.categoriesLocked)
        const active = db.registrations.filter(
          (r) => r.category_id === category.id && ACTIVE.has(r.status),
        ).length
        if (active > 0) return fail(409, messages.categoryHasActive(active))
        db.categories.splice(db.categories.indexOf(category), 1)
        for (const registration of db.registrations) {
          if (registration.category_id === category.id) {
            registration.category_id = null
            touch(registration)
          }
        }
        return noContent()
      }),
    ),

    /* ── Super admin: registrations ───────────────────────────── */

    http.get(
      u('/admin/tournaments/:tournament/registrations/export'),
      as('super_admin', ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const url = new URL(request.url)
        const { errors, list } = filterRegistrations(tournament, url)
        if (Object.keys(errors).length) return invalid(errors)

        const number = (kg) =>
          kg === null ? '' : String(hundredths(kg) / 100).replace('.', ',')
        const cell = (value) => {
          if (value === null || value === undefined) return ''
          let out = String(value)
          if (/^[=+\-@]/.test(out)) out = `'${out}`
          if (/[;"\r\n]/.test(out)) out = `"${out.replaceAll('"', '""')}"`
          return out
        }
        const header = [
          'N°',
          'Nom',
          'Prénom',
          'Sexe',
          'Date de naissance',
          'Âge au tournoi',
          'Club',
          'Ville du club',
          'N° de licence',
          'Catégorie',
          'Poids déclaré (kg)',
          'Poids pesé (kg)',
          'Pesé le',
          'Statut',
          'Inscrit par',
          'Inscrit le',
        ]
        const rows = [...list]
          .sort((a, b) => categoryOrder(a) - categoryOrder(b) || byName(a, b))
          .map((r, index) => [
            index + 1,
            r.fighter.last_name,
            r.fighter.first_name,
            SEX_LABELS[r.fighter.sex],
            frDate(r.fighter.birth_date),
            ageOn(r.fighter.birth_date, tournament.starts_on),
            r.club.name,
            r.club.city,
            r.fighter.license_number,
            db.categories.find((c) => c.id === r.category_id)?.name ??
              'Sans catégorie',
            number(r.declared_weight_kg),
            number(r.weighed_weight_kg),
            r.weighed_at ? csvDateTime(r.weighed_at) : null,
            REGISTRATION_STATUS_LABELS[r.status],
            r.registered_by?.name,
            csvDateTime(r.created_at),
          ])
        const csv = [header, ...rows]
          .map((row) => row.map(cell).join(';'))
          .join('\r\n')
        return new HttpResponse(`\uFEFF${csv}\r\n`, {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=UTF-8',
            'Content-Disposition': `attachment; filename="inscriptions-${tournament.slug}-${today(now())}.csv"`,
            'Access-Control-Expose-Headers': 'Content-Disposition',
          },
        })
      }),
    ),

    http.get(
      u('/admin/tournaments/:tournament/registrations'),
      as('super_admin', ({ request, params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const url = new URL(request.url)
        const { errors, list } = filterRegistrations(tournament, url)
        const sort = url.searchParams.get('sort') ?? 'name'
        const sorts = {
          name: byName,
          category: (a, b) =>
            categoryOrder(a) - categoryOrder(b) || byName(a, b),
          club: (a, b) =>
            a.club.name.localeCompare(b.club.name, 'fr') || byName(a, b),
          newest: (a, b) =>
            b.created_at.localeCompare(a.created_at) || b.id - a.id,
        }
        if (!sorts[sort]) errors.sort = 'Le champ tri est invalide.'
        const perPage = perPageError(url, 5, 100)
        if (perPage) errors.per_page = perPage
        if (Object.keys(errors).length) return invalid(errors)
        const page = paginate([...list].sort(sorts[sort]), url, 25)
        return json({
          ...page,
          data: page.data.map((r) => registrationResource(db, r)),
        })
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/registrations/preview'),
      as('super_admin', ({ request, params, user }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const refusal = adminRegistrationRefusal(tournament)
        if (refusal) return fail(409, refusal)
        return bulk({ request, user, tournament, scope: 'admin', save: false })
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/registrations'),
      as('super_admin', ({ request, params, user }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const refusal = adminRegistrationRefusal(tournament)
        if (refusal) return fail(409, refusal)
        return bulk({ request, user, tournament, scope: 'admin', save: true })
      }),
    ),

    http.put(
      u('/admin/tournaments/:tournament/registrations/:registration'),
      adminRegistrationRoute(({ request, tournament, registration }) =>
        updateDeclaredWeight({
          request,
          tournament,
          registration,
          refusal: adminRegistrationRefusal(tournament),
        }),
      ),
    ),

    http.delete(
      u('/admin/tournaments/:tournament/registrations/:registration'),
      adminRegistrationRoute(({ tournament, registration }) =>
        removeRegistration(tournament, registration),
      ),
    ),

    http.post(
      u(
        '/admin/tournaments/:tournament/registrations/:registration/disqualify',
      ),
      adminRegistrationRoute(({ tournament, registration }) => {
        if (!BEFORE_DRAW.has(tournament.status))
          return fail(409, messages.disqualifyNotAllowed)
        const fighter = registration.fighter
        if (registration.status === 'disqualified')
          return fail(409, messages.alreadyDisqualified(fighter))
        if (registration.status === 'withdrawn')
          return fail(409, messages.withdrawnCannotBeDisqualified(fighter))
        registration.status = 'disqualified'
        touch(registration)
        return json({ data: registrationResource(db, registration) })
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/registrations/:registration/reinstate'),
      adminRegistrationRoute(({ tournament, registration }) => {
        if (!BEFORE_DRAW.has(tournament.status))
          return fail(409, messages.reinstateAfterDraw)
        if (ACTIVE.has(registration.status))
          return fail(
            409,
            messages.notWithdrawnNorDisqualified(registration.fighter),
          )
        const previous = {
          status: registration.status,
          category: db.categories.find(
            (c) => c.id === registration.category_id,
          ),
        }
        registration.status =
          registration.weighed_weight_kg !== null ? 'weighed_in' : 'registered'
        registration.kept_in_category_at = null
        registration.category_id = recalculatedCategoryId(
          registration,
          tournament,
          categoriesOf(db, tournament),
        )
        touch(registration)
        return json({
          data: registrationResource(db, registration),
          reinstatement: {
            previous_status: previous.status,
            previous_status_label: REGISTRATION_STATUS_LABELS[previous.status],
            previous_category: previous.category
              ? { id: previous.category.id, name: previous.category.name }
              : null,
            category_changed:
              (previous.category?.id ?? null) !== registration.category_id,
          },
        })
      }),
    ),

    /* ── Super admin: weigh-in ────────────────────────────────── */

    http.post(
      u('/admin/tournaments/:tournament/registrations/:registration/weigh'),
      weighInRoute(async ({ request, registration }) => {
        const body = await readBody(request)
        const weight = weightError(body.weighed_weight_kg, 'poids de pesée')
        if (weight.error) return invalid({ weighed_weight_kg: weight.error })
        if (!ACTIVE.has(registration.status))
          return fail(
            409,
            messages.cannotWeigh(registration.fighter, registration.status),
          )
        registration.weighed_weight_kg = weight.value
        registration.weighed_at = nowIso(db)
        registration.status = 'weighed_in'
        registration.kept_in_category_at = null
        // The fighter's profile weight follows the scale (on the snapshot).
        registration.fighter = {
          ...registration.fighter,
          weight_kg: weight.value,
        }
        touch(registration)
        return json({ data: weighResult(registration) })
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/registrations/:registration/move'),
      weighInRoute(async ({ request, tournament, registration }) => {
        const fighter = registration.fighter
        if (registration.status === 'registered')
          return fail(409, messages.weighBeforeMove(fighter))
        if (!ACTIVE.has(registration.status))
          return fail(409, messages.cannotMove(fighter, registration.status))
        const { category_id: categoryId } = await readBody(request)
        if (!isInteger(categoryId))
          return invalid({ category_id: 'Le champ catégorie est obligatoire.' })
        const category = findCategory(tournament, categoryId)
        if (!category)
          return invalid({ category_id: messages.categoryNotInTournament })
        if (category.id === registration.category_id)
          return invalid({ category_id: messages.alreadyInCategory(fighter) })
        const age = ageOn(fighter.birth_date, tournament.starts_on)
        if (
          !categoryMatches(
            category,
            fighter.sex,
            age,
            registration.weighed_weight_kg,
            tournament.weigh_in_tolerance_kg,
          )
        )
          return invalid({
            category_id: messages.categoryRefuses(
              category,
              fighter,
              tournament,
              registration.weighed_weight_kg,
            ),
          })
        registration.category_id = category.id
        registration.kept_in_category_at = null
        touch(registration)
        return json({ data: registrationResource(db, registration) })
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/registrations/:registration/keep'),
      weighInRoute(({ registration }) => {
        const fighter = registration.fighter
        if (registration.status === 'registered')
          return fail(409, messages.weighBeforeKeep(fighter))
        if (!ACTIVE.has(registration.status))
          return fail(409, messages.cannotKeep(fighter, registration.status))
        if (weighState(db, registration).check !== 'below_minimum')
          return fail(409, messages.keepOnlyBelowMinimum)
        if (registration.kept_in_category_at !== null)
          return fail(409, messages.alreadyKept(fighter))
        registration.kept_in_category_at = nowIso(db)
        touch(registration)
        return json({ data: registrationResource(db, registration) })
      }),
    ),

    http.post(
      u('/admin/tournaments/:tournament/registrations/:registration/absent'),
      weighInRoute(({ registration }) => {
        const fighter = registration.fighter
        if (registration.status === 'weighed_in')
          return fail(409, messages.absentAlreadyWeighed(fighter))
        if (registration.status === 'withdrawn')
          return fail(409, messages.alreadyWithdrawn(fighter))
        if (registration.status === 'disqualified')
          return fail(409, messages.absentDisqualified(fighter))
        registration.status = 'withdrawn'
        touch(registration)
        return json({ data: registrationResource(db, registration) })
      }),
    ),

    http.post(
      u(
        '/admin/tournaments/:tournament/registrations/:registration/undo-weigh',
      ),
      weighInRoute(({ registration }) => {
        const fighter = registration.fighter
        if (registration.status === 'registered')
          return fail(409, messages.notWeighedYet(fighter))
        if (!ACTIVE.has(registration.status))
          return fail(409, messages.cannotUndo(fighter, registration.status))
        registration.status = 'registered'
        registration.weighed_weight_kg = null
        registration.weighed_at = null
        registration.kept_in_category_at = null
        touch(registration)
        return json({ data: registrationResource(db, registration) })
      }),
    ),

    http.get(
      u('/admin/tournaments/:tournament/weigh-in/progress'),
      as('super_admin', ({ params }) => {
        const tournament = findTournament(params.tournament)
        if (!tournament) return notFound()
        const tally = (list) => {
          const out = {
            total: list.length,
            remaining: 0,
            weighed: 0,
            pending_decision: 0,
            kept: 0,
            withdrawn: 0,
            disqualified: 0,
          }
          for (const r of list) {
            if (r.status === 'registered') out.remaining += 1
            if (r.status === 'withdrawn') out.withdrawn += 1
            if (r.status === 'disqualified') out.disqualified += 1
            if (r.status === 'weighed_in') {
              out.weighed += 1
              if (weighState(db, r).decision) out.pending_decision += 1
              if (r.kept_in_category_at !== null) out.kept += 1
            }
          }
          return out
        }
        const list = registrationsOf(db, tournament)
        const rows = categoriesOf(db, tournament)
          .map((category) => ({
            category: categorySummary(category),
            ...tally(list.filter((r) => r.category_id === category.id)),
          }))
          .filter((row) => row.total > 0)
        const orphans = list.filter((r) => r.category_id === null)
        if (orphans.length) rows.push({ category: null, ...tally(orphans) })
        return json({ data: { totals: tally(list), categories: rows } })
      }),
    ),

    /* ── Coach ────────────────────────────────────────────────── */

    http.get(
      u('/tournaments'),
      as('coach', ({ request, user }) => {
        const url = new URL(request.url)
        const status = url.searchParams.get('status')
        const search = url.searchParams.get('search')
        const errors = {}
        if (
          status &&
          (!(status in TOURNAMENT_STATUS_LABELS) || status === 'draft')
        )
          errors.status = 'Le champ statut est invalide.'
        const perPage = perPageError(url, 5, 48)
        if (perPage) errors.per_page = perPage
        if (Object.keys(errors).length) return invalid(errors)

        const rank = { registration_open: 0, upcoming: 1, past: 2 }
        const list = db.tournaments
          .filter((t) => t.status !== 'draft')
          .filter((t) => !status || t.status === status)
          .filter(
            (t) => !search || matchesSearch(search, [t.name, t.city, t.venue]),
          )
          .map((t) => ({ t, group: listGroup(db, t) }))
          .sort((a, b) => {
            if (a.group !== b.group) return rank[a.group] - rank[b.group]
            let order = 0
            if (a.group === 'registration_open') {
              const da = a.t.registration_deadline
              const dbb = b.t.registration_deadline
              if (da && dbb) order = Date.parse(da) - Date.parse(dbb)
              else if (da || dbb) order = da ? -1 : 1
              order ||= a.t.starts_on.localeCompare(b.t.starts_on)
            } else if (a.group === 'upcoming') {
              order = a.t.starts_on.localeCompare(b.t.starts_on)
            } else {
              order = b.t.starts_on.localeCompare(a.t.starts_on)
            }
            return order || a.t.id - b.t.id
          })
          .map(({ t }) => t)
        const page = paginate(list, url, 12)
        return json({
          ...page,
          data: page.data.map((t) =>
            tournamentResource(db, t, 'coach-list', user),
          ),
        })
      }),
    ),

    http.get(
      u('/tournaments/:tournament'),
      as('coach', ({ params, user }) => {
        const tournament = findTournament(params.tournament, { coach: true })
        if (!tournament) return notFound()
        return json({
          data: tournamentResource(db, tournament, 'coach-detail', user),
        })
      }),
    ),

    http.post(
      u('/tournaments/:tournament/registrations/preview'),
      as('coach', ({ request, params, user }) => {
        const tournament = findTournament(params.tournament, { coach: true })
        if (!tournament) return notFound()
        const refusal = coachRegistrationRefusal(tournament)
        if (refusal) return fail(409, refusal)
        return bulk({ request, user, tournament, scope: 'coach', save: false })
      }),
    ),

    http.post(
      u('/tournaments/:tournament/registrations'),
      as('coach', ({ request, params, user }) => {
        const tournament = findTournament(params.tournament, { coach: true })
        if (!tournament) return notFound()
        const refusal = coachRegistrationRefusal(tournament)
        if (refusal) return fail(409, refusal)
        return bulk({ request, user, tournament, scope: 'coach', save: true })
      }),
    ),

    http.put(
      u('/tournaments/:tournament/registrations/:registration'),
      as('coach', ({ request, params, user }) => {
        const tournament = findTournament(params.tournament, { coach: true })
        if (!tournament) return notFound()
        const registration = findRegistration(
          tournament,
          params.registration,
          user.club?.id,
        )
        if (!registration) return notFound()
        return updateDeclaredWeight({
          request,
          tournament,
          registration,
          refusal: coachRegistrationRefusal(tournament),
        })
      }),
    ),

    http.delete(
      u('/tournaments/:tournament/registrations/:registration'),
      as('coach', ({ params, user }) => {
        const tournament = findTournament(params.tournament, { coach: true })
        if (!tournament) return notFound()
        const registration = findRegistration(
          tournament,
          params.registration,
          user.club?.id,
        )
        if (!registration) return notFound()
        return removeRegistration(tournament, registration)
      }),
    ),

    /* ── Section 11: PUT /fighters/{fighter} gets category_changes ── */

    http.put(u('/fighters/:fighter'), async ({ request }) => {
      const upstream = await forwardFighterUpdate(request)
      const type = upstream.headers.get('content-type') ?? ''
      if (!upstream.ok || !type.includes('json')) {
        return new HttpResponse(await upstream.text(), {
          status: upstream.status,
          headers: { 'Content-Type': type || 'text/plain' },
        })
      }
      const body = await upstream.json()
      const changes = body?.data?.id ? applyFighterUpdate(body.data) : []
      return json({ ...body, category_changes: changes }, upstream.status)
    }),
  ]
}
