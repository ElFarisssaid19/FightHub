import { describe, expect, it } from 'vitest'
import { api } from '../lib/api'
import { setupMockApi } from '../test/mockApi'
import { COACH, SUPER_ADMIN } from '../test/users'
import { fixturesOverlap } from './fixtures'

const mock = setupMockApi()

/** The API error of a rejected request: { status, data }. */
async function failure(promise) {
  try {
    await promise
  } catch (error) {
    return { status: error.response?.status, data: error.response?.data }
  }
  throw new Error('La requête aurait dû échouer.')
}

const registrationOf = (tournamentId, lastName) =>
  mock.db.registrations.find(
    (r) => r.tournament_id === tournamentId && r.fighter.last_name === lastName,
  )
const categoryOf = (tournamentId, name) =>
  mock.db.categories.find(
    (c) => c.tournament_id === tournamentId && c.name === name,
  )
const admin = (id, path = '') => `/admin/tournaments/${id}${path}`

describe('fixtures', () => {
  it('one tournament per status, no overlapping categories', () => {
    expect(mock.db.tournaments.map((t) => t.status).sort()).toEqual(
      [
        'completed',
        'draft',
        'drawn',
        'in_progress',
        'registration_closed',
        'registration_open',
        'weigh_in',
      ].sort(),
    )
    expect(fixturesOverlap(mock.db)).toBeNull()
    expect(
      mock.db.categories.filter((c) => c.tournament_id === 1),
    ).toHaveLength(90)
  })
})

describe('roles', () => {
  it('401 signed out, 403 with the contract messages', async () => {
    expect(await failure(api.get('/tournaments'))).toEqual({
      status: 401,
      data: { message: 'Non authentifié.' },
    })
    mock.user = COACH
    expect(await failure(api.get('/admin/tournaments'))).toEqual({
      status: 403,
      data: { message: 'Cette action est réservée au super administrateur.' },
    })
    mock.user = SUPER_ADMIN
    expect(await failure(api.get('/tournaments'))).toEqual({
      status: 403,
      data: { message: "Vous n'avez pas accès à cette action." },
    })
  })

  it('hides drafts from coaches (404)', async () => {
    mock.user = COACH
    expect((await failure(api.get('/tournaments/2'))).status).toBe(404)
    const { data } = await api.get('/tournaments')
    expect(data.data.map((t) => t.status)).not.toContain('draft')
  })
})

describe('tournaments (super admin)', () => {
  it('lists with status_counts, the detail has transitions and can', async () => {
    mock.user = SUPER_ADMIN
    const { data } = await api.get('/admin/tournaments', {
      params: { status: 'weigh_in' },
    })
    expect(data.data).toHaveLength(1)
    expect(data.status_counts.map((s) => s.count)).toEqual([
      1, 1, 1, 1, 1, 1, 1,
    ])
    const detail = (await api.get(admin(2))).data.data
    expect(detail.can).toMatchObject({ delete: true, update_schedule: true })
    expect(detail.transitions).toEqual([
      {
        to: 'registration_open',
        label: 'Ouvrir les inscriptions',
        allowed: false,
        reason:
          'Ajoutez au moins une catégorie avant d’ouvrir les inscriptions.',
      },
    ])
  })

  it('creates a draft (201) and validates in French (422)', async () => {
    mock.user = SUPER_ADMIN
    const invalid = await failure(
      api.post('/admin/tournaments', { name: 'Op', city: 'Fès' }),
    )
    expect(invalid.status).toBe(422)
    expect(invalid.data.errors.name).toEqual([
      'Le texte de nom du tournoi doit contenir au moins 3 caractères.',
    ])
    expect(invalid.data.errors.discipline).toEqual([
      'Choisissez une discipline.',
    ])

    const created = await api.post('/admin/tournaments', {
      name: 'Coupe de Tanger',
      discipline: 'kickboxing',
      city: 'Tanger',
      starts_on: '2099-05-01',
      registration_deadline: '2099-04-20T18:00',
      weigh_in_tolerance_kg: '0,5',
    })
    expect(created.status).toBe(201)
    expect(created.data.data).toMatchObject({
      status: 'draft',
      weigh_in_tolerance_kg: 0.5,
      categories: [],
    })
    expect(created.data.data.registration_deadline).toMatch(
      /^2099-04-20T18:00:00\+0[01]:00$/,
    )
  })

  it('refuses transitions with the exact 409 messages', async () => {
    mock.user = SUPER_ADMIN
    const post = (id, status) => api.post(admin(id, '/transition'), { status })
    expect(await failure(post(2, 'weigh_in'))).toEqual({
      status: 409,
      data: { message: 'Impossible de passer de « Brouillon » à « Pesée ».' },
    })
    expect((await failure(post(1, 'registration_open'))).data.message).toBe(
      'Le tournoi est déjà au statut « Inscriptions ouvertes ».',
    )
    expect((await failure(post(4, 'registration_closed'))).data.message).toBe(
      'Impossible de revenir aux inscriptions clôturées : 8 combattants ont déjà été pesés. Annulez leurs pesées d’abord.',
    )
    expect((await failure(post(3, 'registration_open'))).data.message).toMatch(
      /^La date limite d’inscription \(\d{2}\/\d{2}\/\d{4} à 20:00\) est passée : modifiez-la avant d’ouvrir les inscriptions\.$/,
    )
    const { data } = await post(3, 'weigh_in')
    expect(data.data).toMatchObject({
      status: 'weigh_in',
      can: { weigh_in: true, manage_categories: false },
    })
  })

  it('locks the schedule from the weigh-in on (409), keeps the name editable', async () => {
    mock.user = SUPER_ADMIN
    const t = mock.db.tournaments.find((x) => x.id === 4)
    const form = {
      name: 'Championnat de Rabat',
      discipline: t.discipline,
      city: t.city,
      venue: t.venue,
      starts_on: t.starts_on,
      ends_on: t.ends_on,
      registration_deadline: t.registration_deadline.slice(0, 16),
      weigh_in_tolerance_kg: '0,5',
      description: t.description,
    }
    expect(
      await failure(api.put(admin(4), { ...form, weigh_in_tolerance_kg: 1 })),
    ).toEqual({
      status: 409,
      data: {
        message:
          'Les dates, la discipline, la date limite et la tolérance ne sont plus modifiables : la pesée a commencé.',
      },
    })
    const { data } = await api.put(admin(4), form)
    expect(data).toMatchObject({
      data: { name: 'Championnat de Rabat' },
      reassignment: null,
    })
  })

  it('deletes drafts only', async () => {
    mock.user = SUPER_ADMIN
    expect((await failure(api.delete(admin(1)))).data.message).toBe(
      'Seul un tournoi en brouillon peut être supprimé.',
    )
    expect((await api.delete(admin(2))).status).toBe(204)
  })
})

describe('categories', () => {
  it('422 overlap under "overlap", naming the conflicting category', async () => {
    mock.user = SUPER_ADMIN
    const error = await failure(
      api.post(admin(1, '/categories'), {
        name: 'Seniors M 58-63',
        sex: 'male',
        age_min: 18,
        age_max: 40,
        weight_min: 58,
        weight_max: '63,5',
      }),
    )
    expect(error.status).toBe(422)
    expect(error.data.errors.overlap).toEqual([
      'Cette catégorie chevauche « Seniors Masculin -60 kg » (Masculin · 18-40 ans · -60 kg).',
    ])
  })

  it('a new category takes the registrations without one (reassignment)', async () => {
    mock.user = SUPER_ADMIN
    const { status, data } = await api.post(admin(1, '/categories'), {
      name: 'Poussins Masculin',
      sex: 'male',
      age_min: 8,
      age_max: 9,
    })
    expect(status).toBe(201)
    expect(data.data.counts.active).toBe(1)
    expect(data.reassignment).toMatchObject({
      moved: 1,
      unassigned: 0,
      without_category: 0,
      changes: [
        {
          fighter: { full_name: 'Ilyes Mouline' },
          from: null,
          to: { name: 'Poussins Masculin' },
        },
      ],
    })
  })

  it('refuses to delete a category with active fighters (409), keeps forfeits otherwise', async () => {
    mock.user = SUPER_ADMIN
    const busy = categoryOf(3, 'Seniors Masculin -63,5 kg')
    expect(
      await failure(api.delete(admin(3, `/categories/${busy.id}`))),
    ).toEqual({
      status: 409,
      data: {
        message:
          'Impossible de supprimer cette catégorie : 2 combattants actifs y sont inscrits.',
      },
    })
    const withdrawn = registrationOf(3, 'Benali')
    const category = withdrawn.category_id
    expect((await api.delete(admin(3, `/categories/${category}`))).status).toBe(
      204,
    )
    expect(withdrawn.category_id).toBeNull()
  })

  it('generates from a preset, skipping overlaps; locked during the weigh-in', async () => {
    mock.user = SUPER_ADMIN
    const all = await api.post(admin(1, '/categories/generate'), {
      age_groups: ['cadets'],
      sexes: ['female'],
    })
    expect(all.status).toBe(200)
    expect(all.data.data.summary).toEqual({ created: 0, skipped: 7 })
    expect(all.data.data.skipped[0].reason).toBe(
      'Chevauche « Cadets Féminin -42 kg ».',
    )

    const draft = await api.post(admin(2, '/categories/generate'), {
      age_groups: ['cadets'],
      sexes: ['male', 'female'],
    })
    expect(draft.status).toBe(201)
    expect(draft.data.data.summary).toEqual({ created: 15, skipped: 0 })

    expect(
      (
        await failure(
          api.post(admin(4, '/categories/generate'), {
            age_groups: ['cadets'],
            sexes: ['male'],
          }),
        )
      ).data.message,
    ).toBe('Les catégories ne sont plus modifiables : la pesée a commencé.')
  })

  it('reorders with every id exactly once', async () => {
    mock.user = SUPER_ADMIN
    const ids = mock.db.categories
      .filter((c) => c.tournament_id === 4)
      .map((c) => c.id)
    expect(
      (
        await failure(
          api.put(admin(4, '/categories/order'), { ids: ids.slice(1) }),
        )
      ).data.errors.ids,
    ).toEqual([
      'La liste doit contenir toutes les catégories du tournoi, une seule fois chacune.',
    ])
    const { data } = await api.put(admin(4, '/categories/order'), {
      ids: [...ids].reverse(),
    })
    expect(data.data[0].id).toBe(ids.at(-1))
  })
})

describe('registrations', () => {
  it('coach bulk registration: created, refused with reasons, 201', async () => {
    mock.user = COACH
    const body = {
      registrations: [
        { fighter_id: 7, declared_weight_kg: '62,5' },
        { fighter_id: 31, declared_weight_kg: 31.4 },
        { fighter_id: 40, declared_weight_kg: 70 },
      ],
    }
    const preview = await api.post('/tournaments/1/registrations/preview', body)
    expect(preview.data.data.summary).toEqual({ ok: 1, refused: 2 })
    expect(preview.data.data.results[0].category.name).toBe(
      'Seniors Masculin -63,5 kg',
    )

    const { status, data } = await api.post(
      '/tournaments/1/registrations',
      body,
    )
    expect(status).toBe(201)
    expect(data.data.summary).toEqual({ created: 1, refused: 2 })
    const [created, young, other] = data.data.results
    expect(created.registration).toMatchObject({
      status: 'registered',
      club: { id: 1 },
    })
    expect(young.reason_code).toBe('no_category')
    expect(young.reason).toMatch(
      /^Aucune catégorie ne correspond à Adam Benali : Masculin, \d+ ans le \d{2}\/\d{2}\/\d{4}, 31,4 kg\.$/,
    )
    expect(other).toMatchObject({
      reason_code: 'not_found',
      fighter: null,
      reason: 'Combattant introuvable.',
    })

    const again = await api.post('/tournaments/1/registrations', {
      registrations: [body.registrations[0]],
    })
    expect(again.status).toBe(200)
    expect(again.data.data.results[0].reason).toBe(
      'Yassine El Amrani est déjà inscrit à ce tournoi.',
    )
  })

  it('422 for the whole request on a duplicate, 409 when closed', async () => {
    mock.user = COACH
    const duplicate = await failure(
      api.post('/tournaments/1/registrations', {
        registrations: [
          { fighter_id: 7, declared_weight_kg: 62 },
          { fighter_id: 7, declared_weight_kg: 62 },
        ],
      }),
    )
    expect(duplicate.data.errors['registrations.1.fighter_id']).toEqual([
      'Ce combattant apparaît deux fois dans la liste.',
    ])
    expect(
      await failure(
        api.post('/tournaments/3/registrations', {
          registrations: [{ fighter_id: 7, declared_weight_kg: 62 }],
        }),
      ),
    ).toEqual({
      status: 409,
      data: { message: 'Les inscriptions à ce tournoi sont fermées.' },
    })
  })

  it('removal deletes while open (204), withdraws after (200), then refuses (409)', async () => {
    mock.user = SUPER_ADMIN
    const open = registrationOf(1, 'Sbai')
    expect(
      (await api.delete(admin(1, `/registrations/${open.id}`))).status,
    ).toBe(204)
    const closed = registrationOf(3, 'Sbai')
    const withdrawn = await api.delete(admin(3, `/registrations/${closed.id}`))
    expect(withdrawn.data.data.status).toBe('withdrawn')
    expect(
      (await failure(api.delete(admin(3, `/registrations/${closed.id}`)))).data
        .message,
    ).toBe('Anouar Sbai est déjà forfait.')
  })

  it('reinstates a disqualified fighter with the reinstatement report', async () => {
    mock.user = SUPER_ADMIN
    const out = registrationOf(4, 'Ouali')
    const { data } = await api.post(
      admin(4, `/registrations/${out.id}/reinstate`),
    )
    // Rule 4.5: weighed above his category, he is recalculated into the one of his weight.
    expect(data.data).toMatchObject({
      status: 'weighed_in',
      weight_check: 'within_limits',
      decision_required: false,
      category: { name: 'Seniors Masculin -75 kg' },
    })
    expect(data.reinstatement).toEqual({
      previous_status: 'disqualified',
      previous_status_label: 'Disqualifié',
      previous_category: {
        id: expect.any(Number),
        name: 'Seniors Masculin -67 kg',
      },
      category_changed: true,
    })
    expect(
      (await failure(api.post(admin(4, `/registrations/${out.id}/reinstate`))))
        .data.message,
    ).toBe('Hamza Ouali n’est ni forfait ni disqualifié.')
  })

  it('filters kept and pending decisions', async () => {
    mock.user = SUPER_ADMIN
    const kept = await api.get(admin(4, '/registrations'), {
      params: { status: 'kept' },
    })
    expect(kept.data.data.map((r) => r.fighter.full_name)).toEqual([
      'Soufiane Kettani',
    ])
    const pending = await api.get(admin(4, '/registrations'), {
      params: { status: 'pending_decision' },
    })
    expect(pending.data.data.map((r) => r.weight_check).sort()).toEqual([
      'above_maximum',
      'below_minimum',
    ])
  })

  it('a pending registration carries its decisions, the others null (decision 13)', async () => {
    mock.user = SUPER_ADMIN
    const { data } = await api.get(admin(4, '/registrations'), {
      params: { per_page: 100 },
    })
    const byName = (name) => data.data.find((r) => r.fighter.full_name === name)
    expect(byName('Mehdi Alaoui')).toMatchObject({
      weight_check: 'below_minimum',
      decision_required: true,
      available_decisions: ['keep', 'move', 'disqualify'],
      proposed_category: {
        name: 'Seniors Masculin -60 kg',
        counts: expect.objectContaining({ total: expect.any(Number) }),
      },
    })
    expect(byName('Reda Squalli')).toMatchObject({
      available_decisions: ['move', 'disqualify'],
      proposed_category: { name: 'Seniors Masculin -67 kg' },
    })
    expect(byName('Reda Squalli').proposed_category.counts).not.toHaveProperty(
      'mine',
    )
    // Kept, within limits, not weighed, disqualified: no decision.
    for (const name of [
      'Soufiane Kettani',
      'Anouar Sbai',
      'Omar Tazi',
      'Hamza Ouali',
    ]) {
      expect(byName(name)).toMatchObject({
        decision_required: false,
        available_decisions: null,
        proposed_category: null,
      })
    }
  })

  it('exports a CSV with a BOM, semicolons and the file name', async () => {
    mock.user = SUPER_ADMIN
    const response = await api.get(admin(4, '/registrations/export'), {
      responseType: 'arraybuffer',
    })
    expect(response.headers['content-disposition']).toMatch(
      /^attachment; filename="inscriptions-championnat-regional-de-rabat-de-kickboxing-\d{4}-\d{2}-\d{2}\.csv"$/,
    )
    const bytes = new Uint8Array(response.data)
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    const text = new TextDecoder('utf-8').decode(bytes)
    expect(text.split('\r\n')[0]).toBe(
      'N°;Nom;Prénom;Sexe;Date de naissance;Âge au tournoi;Club;Ville du club;N° de licence;Catégorie;Poids déclaré (kg);Poids pesé (kg);Pesé le;Statut;Inscrit par;Inscrit le',
    )
  })
})

describe('weigh-in', () => {
  const weigh = (id, weight) =>
    api.post(admin(4, `/registrations/${id}/weigh`), {
      weighed_weight_kg: weight,
    })

  it('above the maximum: move or disqualify, never keep', async () => {
    mock.user = SUPER_ADMIN
    const r = registrationOf(4, 'Tazi') // declared 70,1, Seniors -71
    const { data } = await weigh(r.id, '72,4')
    expect(data.data).toMatchObject({
      weight_check: 'above_maximum',
      decision_required: true,
      available_decisions: ['move', 'disqualify'],
      limits: { weight_max: 71, tolerance_kg: 0.5, max_allowed_kg: 71.5 },
      proposed_category: { name: 'Seniors Masculin -75 kg' },
      message:
        '72,4 kg : hors limites pour Seniors Masculin -71 kg (jusqu’à 71,5 kg avec la tolérance de 0,5 kg). Catégorie proposée : Seniors Masculin -75 kg.',
    })
    // The registration carries the same decisions (decision 13).
    expect(data.data.registration).toMatchObject({
      available_decisions: ['move', 'disqualify'],
      proposed_category: { id: data.data.proposed_category.id },
    })
    expect(
      (await failure(api.post(admin(4, `/registrations/${r.id}/keep`)))).data
        .message,
    ).toBe(
      'Seul un combattant pesé sous la limite basse de sa catégorie peut y être maintenu.',
    )
    const moved = await api.post(admin(4, `/registrations/${r.id}/move`), {
      category_id: data.data.proposed_category.id,
    })
    expect(moved.data.data).toMatchObject({
      weight_check: 'within_limits',
      decision_required: false,
    })
  })

  it('below the minimum: keep, move or disqualify; within the tolerance: nothing', async () => {
    mock.user = SUPER_ADMIN
    const r = registrationOf(4, 'Tazi')
    const below = await weigh(r.id, 66.8)
    expect(below.data.data.available_decisions).toEqual([
      'keep',
      'move',
      'disqualify',
    ])
    const kept = await api.post(admin(4, `/registrations/${r.id}/keep`))
    expect(kept.data.data).toMatchObject({
      decision_required: false,
      weight_check: 'below_minimum',
    })
    expect(kept.data.data.kept_in_category_at).not.toBeNull()
    const within = await weigh(r.id, 71.4)
    expect(within.data.data).toMatchObject({
      weight_check: 'within_limits',
      available_decisions: [],
      proposed_category: null,
      registration: { available_decisions: null, proposed_category: null },
    })
  })

  it('absent, undo and the weigh-in-only rule (409)', async () => {
    mock.user = SUPER_ADMIN
    const weighed = registrationOf(4, 'Idrissi')
    expect(
      (await failure(api.post(admin(4, `/registrations/${weighed.id}/absent`))))
        .data.message,
    ).toBe(
      'Salma Idrissi a déjà été pesée : annulez la pesée avant de la déclarer absente.',
    )
    const undone = await api.post(
      admin(4, `/registrations/${weighed.id}/undo-weigh`),
    )
    expect(undone.data.data).toMatchObject({
      status: 'registered',
      weighed_weight_kg: null,
    })
    expect(
      (
        await failure(
          api.post(admin(4, `/registrations/${weighed.id}/undo-weigh`)),
        )
      ).data.message,
    ).toBe('Salma Idrissi n’a pas encore été pesée.')
    const absent = await api.post(
      admin(4, `/registrations/${weighed.id}/absent`),
    )
    expect(absent.data.data.status).toBe('withdrawn')
    const open = registrationOf(1, 'Ouali')
    expect(
      (
        await failure(
          api.post(admin(1, `/registrations/${open.id}/weigh`), {
            weighed_weight_kg: 66,
          }),
        )
      ).data.message,
    ).toBe('La pesée n’est pas ouverte pour ce tournoi.')
  })

  it('reports the progress per tournament and category', async () => {
    mock.user = SUPER_ADMIN
    const { data } = await api.get(admin(4, '/weigh-in/progress'))
    expect(data.data.totals).toEqual({
      total: 17,
      remaining: 8,
      weighed: 7,
      pending_decision: 2,
      kept: 1,
      withdrawn: 1,
      disqualified: 1,
    })
    const row = data.data.categories.find(
      (c) => c.category.name === 'Seniors Masculin -63,5 kg',
    )
    expect(row).toMatchObject({ total: 3, weighed: 3, pending_decision: 2 })
  })
})

describe('PUT /fighters/{fighter} (section 11)', () => {
  it('adds category_changes when the birth date moves a fighter out of his category', async () => {
    mock.user = COACH
    await api.post('/tournaments/1/registrations', {
      registrations: [{ fighter_id: 7, declared_weight_kg: 62.5 }],
    })
    const { data } = await api.put('/fighters/7', { birth_date: '2019-03-14' })
    expect(data.category_changes).toEqual([
      expect.objectContaining({
        tournament: { id: 1, name: 'Open de Marrakech de Kickboxing 2027' },
        from: expect.objectContaining({ name: 'Seniors Masculin -63,5 kg' }),
        to: null,
      }),
    ])
    const nothing = await api.put('/fighters/7', { notes: 'RAS' })
    expect(nothing.data.category_changes).toEqual([])
  })
})
