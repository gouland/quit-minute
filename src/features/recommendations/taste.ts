import type { Genre, Movie, WatchLog } from '../../types'
import { scoreMovie, type Analysis } from '../analysis/model'

const neutral = 0.5
const priorWeight = 3

type GenreTaste = {
  genre: Genre
  watches: number
  affinity: number
}

type TasteProfile = {
  byGenre: Map<number, GenreTaste>
  favorites: GenreTaste[]
}

export function buildTasteProfile(logs: readonly WatchLog[]): TasteProfile {
  const totals = new Map<number, { genre: Genre; watches: number; score: number; weight: number }>()
  for (const { movie, outcome, reaction } of logs) {
    const watched = outcome.kind === 'finished' ? 1 : outcome.minute / movie.runtimeMinutes
    // Watch completion is a weaker signal than a deliberate rating.
    const score = reaction ? Number(reaction === 'liked') : 0.2 + 0.6 * watched
    const weight = reaction ? 3 : 1
    const uniqueGenres = new Map(movie.genres.map((genre) => [genre.id, genre]))
    for (const [id, genre] of uniqueGenres) {
      const total = totals.get(id) ?? { genre, watches: 0, score: 0, weight: 0 }
      total.watches += 1
      total.score += score * weight
      total.weight += weight
      totals.set(id, total)
    }
  }
  const byGenre = new Map<number, GenreTaste>()
  for (const [id, { genre, watches, score, weight }] of totals) {
    byGenre.set(id, { genre, watches, affinity: (neutral * priorWeight + score) / (priorWeight + weight) })
  }
  const favorites = [...byGenre.values()]
    .filter(({ affinity }) => affinity > neutral)
    .sort((a, b) => b.affinity - a.affinity || b.watches - a.watches)
    .slice(0, 3)
  return { byGenre, favorites }
}

export function rankMovies(candidates: readonly Movie[], analysis: Analysis, taste?: TasteProfile) {
  const ranked = candidates.map((movie) => {
    const estimate = scoreMovie(movie, analysis)
    const genres = movie.genres.flatMap(({ id }) => {
      const preference = taste?.byGenre.get(id)
      return preference ? [preference] : []
    })
    const affinity = genres.length
      ? genres.reduce((total, genre) => total + genre.affinity, 0) / genres.length
      : neutral
    const matches = affinity > neutral
      ? genres.filter((genre) => genre.affinity > neutral).sort((a, b) => b.affinity - a.affinity)
        .slice(0, 2).map(({ genre }) => genre.name)
      : []
    const score = taste ? 0.8 * affinity + 0.2 * (1 - estimate.risk) : 1 - estimate.risk
    return { ...estimate, matches, score }
  })
  return ranked.sort((a, b) => b.score - a.score || Number(a.beyondHistory) - Number(b.beyondHistory)).slice(0, 10)
}
