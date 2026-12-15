import { describe, expect, it } from 'vitest'
import { availableDecisions, weighMessage } from './rules'

const MALE = { sex: 'male' }
const FEMALE = { sex: 'female' }
const cat = (name, weight_min, weight_max) => ({ name, weight_min, weight_max })
const M635 = cat('Seniors Masculin -63,5 kg', 60, 63.5)
const M67 = cat('Seniors Masculin -67 kg', 63.5, 67)
const M60 = cat('Seniors Masculin -60 kg', 57, 60)

/** The examples of contract section 5.6 (decision 14), word for word. */
const EXAMPLES = [
  [
    'within limits',
    { check: 'within_limits', weight: 63.8, category: M635, tolerance: 0.5 },
    '63,8 kg : dans les limites de Seniors Masculin -63,5 kg (jusqu’à 64 kg avec la tolérance de 0,5 kg).',
  ],
  [
    'within limits, tolerance 0',
    { check: 'within_limits', weight: 63.5, category: M635, tolerance: 0 },
    '63,5 kg : dans les limites de Seniors Masculin -63,5 kg (jusqu’à 63,5 kg).',
  ],
  [
    'within limits, open category',
    {
      check: 'within_limits',
      weight: 95.2,
      category: cat('Seniors Masculin +91 kg', 91, null),
      tolerance: 0.5,
    },
    '95,2 kg : dans les limites de Seniors Masculin +91 kg (plus de 91 kg).',
  ],
  [
    'within limits, no bounds',
    {
      check: 'within_limits',
      weight: 72.4,
      category: cat('Open Masculin', null, null),
      tolerance: 0.5,
    },
    '72,4 kg : dans les limites de Open Masculin (sans limite de poids).',
  ],
  [
    'above, proposed',
    {
      check: 'above_maximum',
      weight: 65.3,
      category: M635,
      tolerance: 0.5,
      proposed: M67,
    },
    '65,3 kg : hors limites pour Seniors Masculin -63,5 kg (jusqu’à 64 kg avec la tolérance de 0,5 kg). Catégorie proposée : Seniors Masculin -67 kg.',
  ],
  [
    'above, proposed, tolerance 0',
    {
      check: 'above_maximum',
      weight: 63.8,
      category: M635,
      tolerance: 0,
      proposed: M67,
    },
    '63,8 kg : hors limites pour Seniors Masculin -63,5 kg (jusqu’à 63,5 kg). Catégorie proposée : Seniors Masculin -67 kg.',
  ],
  [
    'above, none',
    { check: 'above_maximum', weight: 71.2, category: M67, tolerance: 0.5 },
    '71,2 kg : hors limites pour Seniors Masculin -67 kg (jusqu’à 67,5 kg avec la tolérance de 0,5 kg). Aucune catégorie ne correspond à ce poids : disqualifiez le combattant ou annulez la pesée.',
  ],
  [
    'above, none, tolerance 0',
    { check: 'above_maximum', weight: 67.2, category: M67, tolerance: 0 },
    '67,2 kg : hors limites pour Seniors Masculin -67 kg (jusqu’à 67 kg). Aucune catégorie ne correspond à ce poids : disqualifiez le combattant ou annulez la pesée.',
  ],
  [
    'below, proposed',
    {
      check: 'below_minimum',
      weight: 59.4,
      category: M635,
      tolerance: 0.5,
      proposed: M60,
    },
    '59,4 kg : sous la limite de Seniors Masculin -63,5 kg (plus de 60 kg). Vous pouvez le maintenir dans sa catégorie ou le placer en Seniors Masculin -60 kg.',
  ],
  [
    'below, proposed, tolerance 0 (same)',
    {
      check: 'below_minimum',
      weight: 59.4,
      category: M635,
      tolerance: 0,
      proposed: M60,
    },
    '59,4 kg : sous la limite de Seniors Masculin -63,5 kg (plus de 60 kg). Vous pouvez le maintenir dans sa catégorie ou le placer en Seniors Masculin -60 kg.',
  ],
  [
    'below, none',
    { check: 'below_minimum', weight: 59.4, category: M635, tolerance: 0.5 },
    '59,4 kg : sous la limite de Seniors Masculin -63,5 kg (plus de 60 kg). Aucune catégorie plus légère ne correspond à ce poids : vous pouvez le maintenir dans sa catégorie ou le disqualifier.',
  ],
  [
    'no category, proposed',
    { check: 'no_category', weight: 65.3, category: null, proposed: M67 },
    '65,3 kg : ce combattant n’a pas de catégorie. Catégorie proposée : Seniors Masculin -67 kg.',
  ],
  [
    'no category, none',
    { check: 'no_category', weight: 31.4, category: null },
    '31,4 kg : ce combattant n’a pas de catégorie et aucune catégorie ne correspond à ce poids : disqualifiez-le ou annulez la pesée.',
  ],
]

describe('weighMessage (contract 5.6, decision 14)', () => {
  it.each(EXAMPLES)('%s', (_case, input, expected) => {
    expect(
      weighMessage({ proposed: null, tolerance: 0.5, fighter: MALE, ...input }),
    ).toBe(expected)
  })

  it('agrees with a female fighter', () => {
    expect(
      weighMessage({
        check: 'below_minimum',
        weight: 51.2,
        category: cat('Seniors Féminin -56 kg', 52, 56),
        tolerance: 0.5,
        proposed: cat('Seniors Féminin -52 kg', 48, 52),
        fighter: FEMALE,
      }),
    ).toBe(
      '51,2 kg : sous la limite de Seniors Féminin -56 kg (plus de 52 kg). Vous pouvez la maintenir dans sa catégorie ou la placer en Seniors Féminin -52 kg.',
    )
    expect(
      weighMessage({
        check: 'no_category',
        weight: 50,
        category: null,
        tolerance: 0.5,
        proposed: null,
        fighter: FEMALE,
      }),
    ).toBe(
      '50 kg : cette combattante n’a pas de catégorie et aucune catégorie ne correspond à ce poids : disqualifiez-la ou annulez la pesée.',
    )
    expect(
      weighMessage({
        check: 'above_maximum',
        weight: 57,
        category: cat('Seniors Féminin -56 kg', 52, 56),
        tolerance: 0,
        proposed: null,
        fighter: FEMALE,
      }),
    ).toMatch(/disqualifiez la combattante ou annulez la pesée\.$/)
  })
})

describe('availableDecisions (contract 5.6)', () => {
  it('keeps the contract order and offers move only with a proposal', () => {
    expect(availableDecisions('below_minimum', M60)).toEqual([
      'keep',
      'move',
      'disqualify',
    ])
    expect(availableDecisions('below_minimum', null)).toEqual([
      'keep',
      'disqualify',
    ])
    expect(availableDecisions('above_maximum', M67)).toEqual([
      'move',
      'disqualify',
    ])
    expect(availableDecisions('no_category', null)).toEqual(['disqualify'])
    expect(availableDecisions('within_limits', null)).toEqual([])
  })
})
