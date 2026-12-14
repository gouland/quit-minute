import type { Genre, Movie } from '../types'

export const movieGenres: Genre[] = [
  [28, 'Action'], [12, 'Adventure'], [16, 'Animation'], [35, 'Comedy'], [80, 'Crime'],
  [99, 'Documentary'], [18, 'Drama'], [10751, 'Family'], [14, 'Fantasy'], [36, 'History'],
  [27, 'Horror'], [10402, 'Music'], [9648, 'Mystery'], [10749, 'Romance'], [878, 'Science Fiction'],
  [10770, 'TV Movie'], [53, 'Thriller'], [10752, 'War'], [37, 'Western'],
].map(([id, name]) => ({ id: Number(id), name: String(name) }))

export function sameMovie(first: Movie, second: Movie) {
  if (first.tmdbId !== null && second.tmdbId !== null) return first.tmdbId === second.tmdbId
  return first.title.trim().toLowerCase() === second.title.trim().toLowerCase()
}
