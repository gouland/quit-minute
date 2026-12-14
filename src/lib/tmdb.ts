import type { Genre, Movie, Series } from '../types'

const apiUrl = import.meta.env.VITE_TMDB_API_URL?.trim() ||
  document.querySelector<HTMLMetaElement>('meta[name="quit-minute-tmdb"]')?.content
export const hasLiveTmdb = Boolean(apiUrl)

export function removeLegacyTmdbKey() {
  for (const storage of ['localStorage', 'sessionStorage'] as const) {
    try {
      window[storage].removeItem('quit-minute:tmdb-key')
    } catch {
      // The app also works when browser storage is disabled.
    }
  }
}

type MovieResult = {
  id: number
  title: string
  poster_path: string | null
  release_date?: string
}

type SeriesResult = {
  id: number
  name: string
  poster_path: string | null
  first_air_date?: string
}

export type TitleResult = { id: number; title: string; posterPath: string | null; year?: string }

export function posterUrl(path: string | null) {
  return hasLiveTmdb && path ? `https://image.tmdb.org/t/p/w342${path}` : null
}

async function request<T>(path: string, params: Record<string, string>, signal: AbortSignal) {
  if (!apiUrl) throw new Error('Live movie data is unavailable. You can still add a title manually.')
  const url = new URL(apiUrl, window.location.origin)
  url.search = new URLSearchParams({ path, ...params }).toString()
  const response = await fetch(url, { signal })
  if (response.status === 429) throw new Error('TMDB needs a breather. Try again in a moment.')
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Live movie data is unavailable. Try again in a moment or use demo data.')
  }
  return await response.json() as T
}

export async function searchTitles(kind: 'movie' | 'tv', query: string, signal: AbortSignal): Promise<TitleResult[]> {
  const params = { query }
  if (kind === 'tv') {
    const data = await request<{ results: SeriesResult[] }>('search/tv', params, signal)
    return data.results.slice(0, 8).map((item) => ({
      id: item.id, title: item.name, posterPath: item.poster_path, year: item.first_air_date?.slice(0, 4),
    }))
  }
  const data = await request<{ results: MovieResult[] }>('search/movie', params, signal)
  return data.results.slice(0, 8).map((item) => ({
    id: item.id, title: item.title, posterPath: item.poster_path, year: item.release_date?.slice(0, 4),
  }))
}

export async function getMovie(id: number, signal: AbortSignal): Promise<Movie | null> {
  const result = await request<MovieResult & { genres: Genre[]; runtime: number | null }>(
    `movie/${id}`, {}, signal,
  )
  if (!result.runtime || result.runtime < 1) return null
  return {
    tmdbId: result.id, title: result.title, posterPath: result.poster_path,
    runtimeMinutes: result.runtime, genres: result.genres,
  }
}

export async function getSeries(id: number, signal: AbortSignal): Promise<Series> {
  const result = await request<SeriesResult & { genres: Genre[]; seasons: { season_number: number }[] }>(
    `tv/${id}`, {}, signal,
  )
  return {
    tmdbId: result.id, title: result.name, posterPath: result.poster_path, genres: result.genres,
    seasons: [...new Set(result.seasons.map(({ season_number }) => season_number))].sort((a, b) => a - b),
  }
}

export async function discoverMovies(watched: ReadonlySet<number>, signal: AbortSignal, favorites: readonly number[] = []) {
  const candidates: Movie[] = []
  const seen = new Set(watched)
  const broadPool = { filters: {}, pageLimit: 4, candidateLimit: 24 }
  const pools = favorites.length
    ? [{ filters: { with_genres: favorites.join('|') }, pageLimit: 2, candidateLimit: 16 }, broadPool]
    : [broadPool]
  for (const { filters, pageLimit, candidateLimit } of pools) {
    for (let page = 1; page <= pageLimit && candidates.length < candidateLimit; page += 1) {
      const data = await request<{ results: MovieResult[]; total_pages: number }>(
        'discover/movie', { page: String(page), ...filters }, signal,
      )
      for (let index = 0; index < data.results.length && candidates.length < candidateLimit; index += 5) {
        const ids = data.results.slice(index, index + 5).flatMap(({ id }) => {
          if (seen.has(id)) return []
          seen.add(id)
          return [id]
        })
        const batch = await Promise.all(ids.map((id) => getMovie(id, signal)))
        for (const movie of batch) if (movie) candidates.push(movie)
      }
      if (page >= data.total_pages) break
    }
  }
  return candidates
}
