import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleTmdb } from './tmdb'

afterEach(() => vi.unstubAllGlobals())

describe('TMDB proxy', () => {
  it('uses the server credential and allows the configured site', async () => {
    const fetchMovie = vi.fn(async (_url: URL) => Response.json({ results: [{ title: 'Arrival' }] }))
    vi.stubGlobal('fetch', fetchMovie)
    const origin = 'https://example.github.io'
    const response = await handleTmdb(new Request(
      'https://api.example.com/api/tmdb?path=search%2Fmovie&query=Arrival&api_key=override&include_adult=true',
      { headers: { origin } },
    ), 'server-only-key', origin)

    const [url] = fetchMovie.mock.calls[0]
    expect(url.origin).toBe('https://api.themoviedb.org')
    expect(url.searchParams.get('api_key')).toBe('server-only-key')
    expect(url.searchParams.get('include_adult')).toBe('false')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin)
    expect(await response.json()).toEqual({ results: [{ title: 'Arrival' }] })
  })

  it('rejects unapproved origins and paths without calling TMDB', async () => {
    const fetchMovie = vi.fn()
    vi.stubGlobal('fetch', fetchMovie)
    const denied = await handleTmdb(new Request('https://api.example.com/api/tmdb?path=movie%2F1', {
      headers: { origin: 'https://other.example' },
    }), 'server-only-key', 'https://example.github.io')
    const forbiddenPath = await handleTmdb(new Request(
      'https://api.example.com/api/tmdb?path=https%3A%2F%2Fother.example',
    ), 'server-only-key')
    expect(denied.status).toBe(403)
    expect(forbiddenPath.status).toBe(404)
    expect(fetchMovie).not.toHaveBeenCalled()
  })
})
