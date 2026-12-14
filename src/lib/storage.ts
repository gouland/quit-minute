import type { HistoryEntry, Movie, WatchLog } from '../types'

export const historyKey = 'quit-minute:history'
export type Library = { logs: HistoryEntry[]; watchlist: Movie[] }
type WatchHistory = { version: 1; logs: WatchLog[] } | { version: 2; logs: HistoryEntry[] } | ({ version: 3 } & Library)

export function readLibrary(): Library {
  const raw = localStorage.getItem(historyKey)
  if (!raw) return { logs: [], watchlist: [] }
  const history: WatchHistory = JSON.parse(raw)
  if (!Array.isArray(history?.logs)) throw new Error('This watch history format could not be read.')
  if (history.version === 1 || history.version === 2) return { logs: history.logs, watchlist: [] }
  if (history.version === 3 && Array.isArray(history.watchlist)) {
    return { logs: history.logs, watchlist: history.watchlist }
  }
  throw new Error('This watch history format could not be read.')
}

export function writeLibrary(library: Library) {
  localStorage.setItem(historyKey, JSON.stringify({ version: 3, ...library }))
}
