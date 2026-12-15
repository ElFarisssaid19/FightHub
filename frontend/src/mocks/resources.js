/*
 * Mock API: workflow, permissions and JSON shapes (contract sections 4.2,
 * 4.3 and 5). One place for `can`, `transitions` and the endpoint checks, so
 * they never diverge (as the contract asks of the backend).
 */
import {
  ACTIVE,
  ageOn,
  AFTER_DRAW,
  availableDecisions,
  BEFORE_DRAW,
  CATEGORIES_EDITABLE,
  categoryLabel,
  deadlinePassed,
  decisionRequired,
  DISCIPLINE_LABELS,
  findCategoryFor,
  messages,
  REGISTRATION_STATUS_LABELS,
  sortCategories,
  today,
  TOURNAMENT_STATUS_LABELS,
  toIso,
  weightCheck,
  weightLabel,
} from './rules'

/* Workflow (4.2) */

export const TRANSITIONS = {
  draft: [{ to: 'registration_open', label: 'Ouvrir les inscriptions' }],
  registration_open: [
    { to: 'registration_closed', label: 'Clôturer les inscriptions' },
  ],
  registration_closed: [
    { to: 'registration_open', label: 'Rouvrir les inscriptions' },
    { to: 'weigh_in', label: 'Commencer la pesée' },
  ],
  weigh_in: [
    { to: 'registration_closed', label: 'Revenir aux inscriptions clôturées' },
  ],
}

export const categoriesOf = (db, tournament) =>
  sortCategories(db.categories.filter((c) => c.tournament_id === tournament.id))

export const registrationsOf = (db, tournament) =>
  db.registrations.filter((r) => r.tournament_id === tournament.id)

/** The 409 message that refuses `from -> to`, or null when it is allowed. */
export function transitionRefusal(db, tournament, to) {
  const from = tournament.status
  if (from === to) return messages.alreadyInStatus(from)
  if (!(TRANSITIONS[from] ?? []).some((t) => t.to === to))
    return messages.transitionNotAllowed(from, to)
  const now = db.now()
  if (to === 'registration_open') {
    if (from === 'draft' && categoriesOf(db, tournament).length === 0)
      return messages.openWithoutCategory
    if (deadlinePassed(tournament, now))
      return messages.openWithPastDeadline(tournament.registration_deadline)
  }
  if (from === 'weigh_in' && to === 'registration_closed') {
    const weighed = registrationsOf(db, tournament).filter(
      (r) => r.weighed_at !== null,
    ).length
    if (weighed > 0) return messages.backWithWeighed(weighed)
  }
  return null
}

/* Permissions (4.3) */

export function adminCan(tournament) {
  const status = tournament.status
  const removal =
    { registration_open: 'delete' }[status] ??
    (status === 'registration_closed' || status === 'weigh_in'
      ? 'withdraw'
      : null)
  return {
    update_schedule: CATEGORIES_EDITABLE.has(status),
    delete: status === 'draft',
    manage_categories: CATEGORIES_EDITABLE.has(status),
    register: BEFORE_DRAW.has(status),
    removal,
    disqualify: BEFORE_DRAW.has(status),
    reinstate: BEFORE_DRAW.has(status),
    weigh_in: status === 'weigh_in',
  }
}

export function coachCan(db, tournament) {
  return {
    register:
      tournament.status === 'registration_open' &&
      !deadlinePassed(tournament, db.now()),
    removal: adminCan(tournament).removal,
  }
}

/* Shapes (5) */

export function categorySummary(category) {
  if (!category) return null
  return {
    id: category.id,
    name: category.name,
    label: categoryLabel(category),
    weight_label: weightLabel(category),
  }
}

function statusCounts(list) {
  const counts = {
    total: list.length,
    active: 0,
    registered: 0,
    weighed_in: 0,
    withdrawn: 0,
    disqualified: 0,
  }
  for (const r of list) {
    counts[r.status] += 1
    if (ACTIVE.has(r.status)) counts.active += 1
  }
  return counts
}

export function categoryResource(db, category, { mineClubId } = {}) {
  const list = db.registrations.filter((r) => r.category_id === category.id)
  const counts = statusCounts(list)
  if (mineClubId !== undefined) {
    counts.mine = list.filter(
      (r) => ACTIVE.has(r.status) && r.club.id === mineClubId,
    ).length
  }
  return {
    id: category.id,
    tournament_id: category.tournament_id,
    name: category.name,
    sex: category.sex,
    sex_label: category.sex === 'male' ? 'Masculin' : 'Féminin',
    age_min: category.age_min,
    age_max: category.age_max,
    weight_min: category.weight_min,
    weight_max: category.weight_max,
    label: categoryLabel(category),
    weight_label: weightLabel(category),
    sort_order: category.sort_order,
    counts,
    created_at: category.created_at,
    updated_at: category.updated_at,
  }
}

/**
 * weight_check, within_limits, decision_required, the proposed category and
 * the decisions of a registration (sections 4.7 and 5.6, decision 13): one
 * computation for the registration and the weigh result.
 */
export function weighState(db, registration) {
  const tournament = db.tournaments.find(
    (t) => t.id === registration.tournament_id,
  )
  const category = db.categories.find((c) => c.id === registration.category_id)
  const check = weightCheck(
    registration,
    category,
    tournament.weigh_in_tolerance_kg,
  )
  const proposed =
    check === null || check === 'within_limits'
      ? null
      : findCategoryFor(
          categoriesOf(db, tournament),
          tournament,
          registration.fighter,
          registration.weighed_weight_kg,
        )
  return {
    tournament,
    category,
    check,
    within: check === null ? null : check === 'within_limits',
    decision: decisionRequired(registration, check),
    proposed,
    decisions: availableDecisions(check, proposed),
  }
}

export function registrationResource(db, registration) {
  const { tournament, category, check, within, decision, proposed, decisions } =
    weighState(db, registration)
  return {
    id: registration.id,
    tournament_id: registration.tournament_id,
    status: registration.status,
    status_label: REGISTRATION_STATUS_LABELS[registration.status],
    declared_weight_kg: registration.declared_weight_kg,
    weighed_weight_kg: registration.weighed_weight_kg,
    weighed_at: registration.weighed_at,
    effective_weight_kg:
      registration.weighed_weight_kg ?? registration.declared_weight_kg,
    age_on_tournament: ageOn(
      registration.fighter.birth_date,
      tournament.starts_on,
    ),
    within_limits: within,
    weight_check: check,
    decision_required: decision,
    available_decisions: decision ? decisions : null,
    proposed_category:
      decision && proposed ? categoryResource(db, proposed) : null,
    kept_in_category_at: registration.kept_in_category_at,
    fighter: { ...registration.fighter },
    club: { ...registration.club },
    category: categorySummary(category),
    registered_by: registration.registered_by,
    created_at: registration.created_at,
    updated_at: registration.updated_at,
  }
}

/** Coach list group (decision 11). */
export function listGroup(db, tournament) {
  if (tournament.status === 'registration_open') return 'registration_open'
  const end = tournament.ends_on ?? tournament.starts_on
  if (tournament.status === 'completed' || end < today(db.now())) return 'past'
  return 'upcoming'
}

function tournamentCounts(db, tournament) {
  const list = registrationsOf(db, tournament)
  const counts = statusCounts(list)
  counts.without_category = list.filter(
    (r) => ACTIVE.has(r.status) && r.category_id === null,
  ).length
  return {
    categories: categoriesOf(db, tournament).length,
    clubs: new Set(
      list.filter((r) => ACTIVE.has(r.status)).map((r) => r.club.id),
    ).size,
    registrations: counts,
  }
}

/**
 * TournamentResource. `mode`: admin-list, admin-detail, coach-list,
 * coach-detail (keys per the table of section 5.1).
 */
export function tournamentResource(db, tournament, mode, user = null) {
  const now = db.now()
  const base = {
    id: tournament.id,
    name: tournament.name,
    slug: tournament.slug,
    discipline: tournament.discipline,
    discipline_label: DISCIPLINE_LABELS[tournament.discipline],
    city: tournament.city,
    venue: tournament.venue,
    starts_on: tournament.starts_on,
    ends_on: tournament.ends_on,
    registration_deadline: tournament.registration_deadline,
    registration_deadline_passed: deadlinePassed(tournament, now),
    weigh_in_tolerance_kg: tournament.weigh_in_tolerance_kg,
    status: tournament.status,
    status_label: TOURNAMENT_STATUS_LABELS[tournament.status],
    description: tournament.description,
    counts: tournamentCounts(db, tournament),
  }
  const isAdmin = mode.startsWith('admin')

  if (isAdmin) {
    base.can = adminCan(tournament)
    base.creator = tournament.created_by
  } else {
    const clubId = user?.club?.id
    base.can = coachCan(db, tournament)
    base.my_registrations_count = registrationsOf(db, tournament).filter(
      (r) => ACTIVE.has(r.status) && r.club.id === clubId,
    ).length
    base.list_group = listGroup(db, tournament)
  }

  if (mode === 'admin-detail') {
    base.transitions = (TRANSITIONS[tournament.status] ?? []).map((t) => {
      const reason = transitionRefusal(db, tournament, t.to)
      return { to: t.to, label: t.label, allowed: reason === null, reason }
    })
    base.categories = categoriesOf(db, tournament).map((c) =>
      categoryResource(db, c),
    )
  }

  if (mode === 'coach-detail') {
    const clubId = user?.club?.id
    base.categories = categoriesOf(db, tournament).map((c) =>
      categoryResource(db, c, { mineClubId: clubId }),
    )
    base.my_registrations = registrationsOf(db, tournament)
      .filter((r) => r.club.id === clubId)
      .sort(
        (a, b) =>
          a.fighter.last_name.localeCompare(b.fighter.last_name, 'fr') ||
          a.fighter.first_name.localeCompare(b.fighter.first_name, 'fr'),
      )
      .map((r) => registrationResource(db, r))
  }

  base.created_at = tournament.created_at
  base.updated_at = tournament.updated_at
  return base
}

/** Reassignment object (5.5) after a recalculation run. */
export function reassignment(db, tournament, changes) {
  const active = registrationsOf(db, tournament).filter((r) =>
    ACTIVE.has(r.status),
  )
  const ref = (id) => {
    const c = db.categories.find((category) => category.id === id)
    return c ? { id: c.id, name: c.name } : null
  }
  return {
    checked: active.length,
    moved: changes.filter((c) => c.to !== null).length,
    unassigned: changes.filter((c) => c.from !== null && c.to === null).length,
    without_category: active.filter((r) => r.category_id === null).length,
    changes: changes.map(({ registration, from, to }) => ({
      registration_id: registration.id,
      fighter: {
        id: registration.fighter.id,
        full_name: registration.fighter.full_name,
      },
      club: { id: registration.club.id, name: registration.club.name },
      from: from === null ? null : (ref(from) ?? { id: from, name: '' }),
      to: ref(to),
    })),
  }
}

export const nowIso = (db) => toIso(db.now())

export { AFTER_DRAW }
