import { afterEach, expect, it, vi } from 'vitest'
import { historyKey, readLibrary, writeLibrary } from './storage'
import type { Movie, WatchLog } from '../types'

afterEach(() => vi.unstubAllGlobals())

it('loads existing history and saves a watchlist with it', () => {
  const movie: Movie = { tmdbId: null, title: 'An Unsent Letter', posterPath: null, genres: [], runtimeMinutes: 100 }
  const log: WatchLog = { id: 'old-watch', movie, loggedAt: '', outcome: { kind: 'finished' } }
  const storage = new Map([[historyKey, JSON.stringify({ version: 2, logs: [log] })]])
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  })

  const library = readLibrary()
  expect(library).toEqual({ logs: [log], watchlist: [] })
  const watchlist = [{ ...movie, title: 'The Next Letter' }]
  writeLibrary({ ...library, watchlist })
  expect(readLibrary()).toEqual({ logs: [log], watchlist })
})
