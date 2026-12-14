export type Genre = { id: number; name: string }

export type Reaction = 'liked' | 'disliked'

export type Movie = {
  tmdbId: number | null
  title: string
  posterPath: string | null
  genres: Genre[]
  runtimeMinutes: number
}

export type WatchLog = {
  id: string
  movie: Movie
  loggedAt: string
  outcome: { kind: 'quit'; minute: number } | { kind: 'finished' }
  reaction?: Reaction
}

export type Series = {
  tmdbId: number | null
  title: string
  posterPath: string | null
  genres: Genre[]
  seasons: number[]
}

export type SeriesLog = {
  id: string
  series: Series
  loggedAt: string
  outcome: { kind: 'quit'; season: number } | { kind: 'finished' }
}

export type HistoryEntry = WatchLog | SeriesLog
