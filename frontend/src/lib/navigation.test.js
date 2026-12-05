import { describe, expect, it } from 'vitest'
import { NAV_BY_ROLE, activeNavItem } from './navigation'

describe('navigation', () => {
  it('donne au super admin les salles, les fighters et les codes', () => {
    expect(NAV_BY_ROLE.super_admin.map((item) => item.to)).toEqual([
      '/app',
      '/app/salles',
      '/app/fighters',
      '/app/codes',
      '/app/tournois',
    ])
  })

  it('donne au coach ses fighters et sa salle', () => {
    expect(NAV_BY_ROLE.coach.map((item) => [item.label, item.short])).toEqual([
      ['Tableau de bord', 'Accueil'],
      ['Mes fighters', 'Fighters'],
      ['Ma salle', 'Ma salle'],
      ['Tournois', 'Tournois'],
    ])
  })

  it('garde l’onglet actif sur les sous-pages', () => {
    expect(
      activeNavItem(NAV_BY_ROLE.coach, '/app/fighters/7/modifier')?.to,
    ).toBe('/app/fighters')
    expect(activeNavItem(NAV_BY_ROLE.super_admin, '/app/salles/3')?.to).toBe(
      '/app/salles',
    )
  })
})
