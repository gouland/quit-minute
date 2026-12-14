const movieDetails = /^(?:movie|tv)\/[1-9]\d{0,9}$/
const genreList = /^[1-9]\d{0,5}(?:\|[1-9]\d{0,5}){0,2}$/

export async function handleTmdb(request: Request, key: string | undefined, allowedOrigin?: string) {
  const origin = request.headers.get('origin')
  const headers = new Headers({ Vary: 'Origin' })
  if (origin && origin !== allowedOrigin && origin !== new URL(request.url).origin) {
    return Response.json({ error: 'Origin not allowed.' }, { status: 403, headers })
  }
  if (origin) headers.set('Access-Control-Allow-Origin', origin)
  const fail = (status: number, error: string) => Response.json({ error }, { status, headers })
  if (request.method !== 'GET') return fail(405, 'Use GET.')

  const params = new URL(request.url).searchParams
  const path = params.get('path') ?? ''
  const upstream = new URL('https://api.themoviedb.org/3/')
  upstream.searchParams.set('language', 'en-US')

  if (path === 'search/movie' || path === 'search/tv') {
    const query = params.get('query')?.trim()
    if (!query || query.length > 120) return fail(400, 'Enter a title of up to 120 characters.')
    upstream.searchParams.set('query', query)
    upstream.searchParams.set('include_adult', 'false')
  } else if (path === 'discover/movie') {
    const page = params.get('page') ?? '1'
    const genres = params.get('with_genres')
    if (!/^[1-4]$/.test(page) || (genres !== null && !genreList.test(genres))) {
      return fail(400, 'Invalid discovery filters.')
    }
    upstream.searchParams.set('page', page)
    if (genres) upstream.searchParams.set('with_genres', genres)
    upstream.searchParams.set('include_adult', 'false')
    upstream.searchParams.set('include_video', 'false')
    upstream.searchParams.set('sort_by', 'popularity.desc')
    upstream.searchParams.set('vote_count.gte', '100')
    upstream.searchParams.set('with_runtime.gte', '60')
  } else if (!movieDetails.test(path)) {
    return fail(404, 'Movie data route not found.')
  }

  if (!key) return fail(503, 'Live movie data is temporarily unavailable.')
  upstream.pathname += path
  upstream.searchParams.set('api_key', key)
  try {
    const response = await fetch(upstream, { signal: AbortSignal.timeout(8_000), redirect: 'error' })
    if (response.status === 404) return fail(404, 'This title is no longer available.')
    if (response.status === 429) return fail(429, 'TMDB needs a breather. Try again in a moment.')
    if (!response.ok) return fail(502, 'Live movie data is temporarily unavailable.')
    headers.set('Content-Type', 'application/json; charset=utf-8')
    headers.set('Cache-Control', 'public, max-age=300')
    return new Response(response.body, { headers })
  } catch {
    return fail(502, 'Live movie data is temporarily unavailable.')
  }
}

declare const process: { env: Record<string, string | undefined> }

export default {
  fetch(request: Request) {
    return handleTmdb(request, process.env.TMDB_API_KEY?.trim(), process.env.TMDB_ALLOWED_ORIGIN?.trim())
  },
}
