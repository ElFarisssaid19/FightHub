import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  API_URL,
  api,
  configureApiHandlers,
  errorMessage,
  toFieldErrors,
} from './api'

function clearCookies() {
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
}

describe('api', () => {
  let adapter
  let originalAdapter

  beforeEach(() => {
    clearCookies()
    originalAdapter = api.defaults.adapter
    adapter = vi.fn(async (config) => {
      if (config.url === '/sanctum/csrf-cookie') {
        document.cookie = 'XSRF-TOKEN=test-token; path=/'
        return {
          data: '',
          status: 204,
          statusText: 'No Content',
          headers: {},
          config,
        }
      }
      return {
        data: { ok: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    })
    api.defaults.adapter = adapter
  })

  afterEach(() => {
    api.defaults.adapter = originalAdapter
    clearCookies()
  })

  it('envoie les cookies et le jeton XSRF vers le backend', () => {
    expect(api.defaults.baseURL).toBe(`${API_URL}/api`)
    expect(api.defaults.withCredentials).toBe(true)
    expect(api.defaults.withXSRFToken).toBe(true)
  })

  it('ne demande pas le cookie CSRF pour une requête GET', async () => {
    await api.get('/health')

    expect(adapter).toHaveBeenCalledTimes(1)
    expect(adapter.mock.calls[0][0].url).toBe('/health')
  })

  it('récupère le cookie CSRF avant une requête POST', async () => {
    await api.post('/login', { email: 'coach@example.com' })

    const [csrfCall, postCall] = adapter.mock.calls.map(([config]) => config)
    expect(csrfCall.url).toBe('/sanctum/csrf-cookie')
    expect(csrfCall.baseURL).toBe(API_URL)
    expect(postCall.url).toBe('/login')
    expect(postCall.method).toBe('post')
  })

  it('ne redemande pas le cookie CSRF quand il existe déjà', async () => {
    document.cookie = 'XSRF-TOKEN=existing; path=/'

    await api.delete('/fighters/1')

    expect(adapter).toHaveBeenCalledTimes(1)
    expect(adapter.mock.calls[0][0].url).toBe('/fighters/1')
  })

  describe('erreurs', () => {
    function respondWith(status, data = {}) {
      adapter.mockImplementation(async (config) => {
        if (config.url === '/sanctum/csrf-cookie') {
          document.cookie = 'XSRF-TOKEN=fresh; path=/'
          return { data: '', status: 204, headers: {}, config }
        }
        const error = new Error(`Request failed with status code ${status}`)
        error.isAxiosError = true
        error.config = config
        error.response = { status, data, headers: {}, config }
        throw error
      })
    }

    it('vide l’utilisateur courant sur une 401', async () => {
      const onUnauthorized = vi.fn()
      const remove = configureApiHandlers({ onUnauthorized })
      respondWith(401, { message: 'Non authentifié.' })

      await expect(api.get('/admin/stats')).rejects.toThrow()
      await expect(
        api.get('/auth/me', { skipAuthHandler: true }),
      ).rejects.toThrow()

      expect(onUnauthorized).toHaveBeenCalledTimes(1)
      remove()
    })

    it('transforme une 422 en erreurs par champ', async () => {
      respondWith(422, {
        message: 'Le champ adresse e-mail est obligatoire.',
        errors: {
          email: ['Le champ adresse e-mail est obligatoire.', 'Autre'],
          'new_club.name': ['Nom requis.'],
        },
      })

      const error = await api.get('/x').catch((caught) => caught)

      expect(error.fieldErrors).toEqual({
        email: 'Le champ adresse e-mail est obligatoire.',
        'new_club.name': 'Nom requis.',
      })
    })

    it('prévient l’utilisateur sur une 429', async () => {
      const onTooManyRequests = vi.fn()
      const remove = configureApiHandlers({ onTooManyRequests })
      respondWith(429, { message: 'Trop de tentatives.' })

      await expect(api.get('/x')).rejects.toThrow()

      expect(onTooManyRequests).toHaveBeenCalledWith('Trop de tentatives.')
      remove()
    })

    it('rafraîchit le cookie CSRF et rejoue une fois la requête sur une 419', async () => {
      document.cookie = 'XSRF-TOKEN=expired; path=/'
      let attempts = 0
      adapter.mockImplementation(async (config) => {
        if (config.url === '/sanctum/csrf-cookie') {
          return { data: '', status: 204, headers: {}, config }
        }
        attempts += 1
        if (attempts === 1) {
          const error = new Error('CSRF token mismatch.')
          error.config = config
          error.response = { status: 419, data: {}, headers: {}, config }
          throw error
        }
        return { data: { ok: true }, status: 200, headers: {}, config }
      })

      const response = await api.post('/auth/logout')

      expect(response.data).toEqual({ ok: true })
      expect(adapter.mock.calls.map(([config]) => config.url)).toEqual([
        '/auth/logout',
        '/sanctum/csrf-cookie',
        '/auth/logout',
      ])
    })

    it('donne un message français pour un serveur injoignable', () => {
      expect(errorMessage({ isAxiosError: true })).toBe(
        'Le serveur ne répond pas. Vérifiez votre connexion et réessayez.',
      )
      expect(
        errorMessage({ response: { data: { message: 'Interdit.' } } }),
      ).toBe('Interdit.')
      expect(toFieldErrors(undefined)).toEqual({})
    })
  })
})
