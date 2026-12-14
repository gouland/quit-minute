import { describe, expect, it } from 'vitest'
import { libraryChanges, libraryFromRows, libraryImport, type LibraryRow } from './library-sync'
import type { Library } from './storage'
import type { Movie, WatchLog } from '../types'

const movie: Movie = { tmdbId: 11, title: 'Arrival', posterPath: null, runtimeMinutes: 116, genres: [] }
const log: WatchLog = { id: 'first', movie, loggedAt: '2025-08-20T10:12:00Z', outcome: { kind: 'finished' } }
const watchlistMovie = { ...movie, tmdbId: null, title: 'The Farewell' }
const library: Library = { logs: [log], watchlist: [watchlistMovie] }
const empty: Library = { logs: [], watchlist: [] }

describe('account library sync', () => {
  it('writes only changed records and records watchlist removals', () => {
    const otherLog = { ...log, id: 'second', loggedAt: '2025-12-20T10:12:00Z' }
    const after = { logs: [otherLog, log], watchlist: [] }
    const changes = libraryChanges(library, after)
    expect(changes).toEqual([
      { entry_key: 'log:second', payload: otherLog },
      { entry_key: 'movie:title:the farewell', payload: null },
    ])
    const rows = new Map([...libraryChanges(empty, library), ...changes].map((row) => [row.entry_key, row]))
    expect(libraryFromRows(rows.values())).toEqual(after)
  })

  it('imports unique watches and leaves cloud reactions and removed titles intact', () => {
    const cloud = new Map<string, LibraryRow>([
      ['log:first', { entry_key: 'log:first', payload: { ...log, reaction: 'liked' } }],
      ['movie:title:the farewell', { entry_key: 'movie:title:the farewell', payload: null }],
    ])
    const newLog = { ...log, id: 'repeat' }
    const newMovie = { ...watchlistMovie, title: 'Past Lives' }
    expect(libraryImport({ logs: [log, newLog], watchlist: [watchlistMovie, newMovie, movie] }, cloud)).toEqual([
      { entry_key: 'log:repeat', payload: newLog },
      { entry_key: 'movie:title:past lives', payload: newMovie },
    ])
  })
})
