import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { API_URL, api } from './api'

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
})
