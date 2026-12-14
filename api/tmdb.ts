import { handleTmdb } from '../server/tmdb'

declare const process: { env: Record<string, string | undefined> }

export function GET(request: Request) {
  return handleTmdb(request, process.env.TMDB_API_KEY?.trim(), process.env.TMDB_ALLOWED_ORIGIN?.trim())
}
