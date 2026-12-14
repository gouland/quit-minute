import type { HistoryEntry, WatchLog } from '../types'

export const historyKey = 'quit-minute:history'
type WatchHistory = { version: 1; logs: WatchLog[] } | { version: 2; logs: HistoryEntry[] }

export function readHistory(): HistoryEntry[] {
  const raw = localStorage.getItem(historyKey)
  if (!raw) return []
  const history: WatchHistory = JSON.parse(raw)
  if ((history.version !== 1 && history.version !== 2) || !Array.isArray(history.logs)) {
    throw new Error('This watch history format could not be read.')
  }
  return history.logs
}

export function writeHistory(logs: HistoryEntry[]) {
  const history: WatchHistory = { version: 2, logs }
  localStorage.setItem(historyKey, JSON.stringify(history))
}
