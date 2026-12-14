import { sameMovie } from './movies'
import type { Library } from './storage'
import type { HistoryEntry, Movie } from '../types'

export type LibraryRow = { entry_key: string; payload: HistoryEntry | Movie | null }

function movieKey(movie: Movie) {
  return movie.tmdbId === null ? `movie:title:${movie.title.trim().toLowerCase()}` : `movie:tmdb:${movie.tmdbId}`
}

function rowsFor({ logs, watchlist }: Library): LibraryRow[] {
  return [
    ...logs.map((entry) => ({ entry_key: `log:${entry.id}`, payload: entry })),
    ...watchlist.map((movie) => ({ entry_key: movieKey(movie), payload: movie })),
  ]
}

export function libraryFromRows(rows: Iterable<LibraryRow>): Library {
  const logs: HistoryEntry[] = []
  const watchlist: Movie[] = []
  for (const { entry_key, payload } of rows) {
    if (!payload) continue
    if (entry_key.startsWith('log:') && ('movie' in payload || 'series' in payload)) logs.push(payload)
    else if (entry_key.startsWith('movie:') && 'runtimeMinutes' in payload) watchlist.push(payload)
  }
  logs.sort((a, b) => b.loggedAt.localeCompare(a.loggedAt))
  return { logs, watchlist }
}

export function libraryChanges(before: Library, after: Library): LibraryRow[] {
  const previous = new Map(rowsFor(before).map((row) => [row.entry_key, row.payload]))
  const changed = rowsFor(after).filter(({ entry_key, payload }) => {
    const existing = previous.get(entry_key)
    previous.delete(entry_key)
    return existing !== payload && JSON.stringify(existing) !== JSON.stringify(payload)
  })
  return [...changed, ...Array.from(previous.keys(), (entry_key) => ({ entry_key, payload: null }))]
}

export function libraryImport(guest: Library, saved: ReadonlyMap<string, LibraryRow>): LibraryRow[] {
  const current = libraryFromRows(saved.values())
  const alreadySeen = [...current.watchlist, ...[...current.logs, ...guest.logs].flatMap((entry) => 'movie' in entry ? [entry.movie] : [])]
  const watchlist = guest.watchlist.filter((movie) => !alreadySeen.some((known) => sameMovie(known, movie)))
  return rowsFor({ logs: guest.logs, watchlist }).filter(({ entry_key }) => !saved.has(entry_key))
}
