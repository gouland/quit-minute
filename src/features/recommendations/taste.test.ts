import { describe, expect, it } from 'vitest'
import type { Movie, WatchLog } from '../../types'
import { analyze } from '../analysis/model'
import { buildTasteProfile, rankMovies } from './taste'

const drama = { id: 18, name: 'Drama' }
const comedy = { id: 35, name: 'Comedy' }
const makeMovie = (title: string, genres: Movie['genres']): Movie => ({
  title, genres, tmdbId: null, posterPath: null, runtimeMinutes: 100,
})
const watch = (genre: typeof drama, outcome: WatchLog['outcome'], reaction?: WatchLog['reaction']): WatchLog => ({
  id: String(genre.id), movie: makeMovie(genre.name, [genre]), loggedAt: '', outcome, reaction,
})
const finished = { kind: 'finished' } as const
const earlyQuit = { kind: 'quit', minute: 10 } as const

describe('movie taste recommendations', () => {
  it('learns from old logs and keeps unseen genres neutral', () => {
    const logs = [watch(drama, earlyQuit), watch(comedy, finished)]
    const profile = buildTasteProfile(logs)
    expect(profile.favorites.map(({ genre }) => genre.name)).toEqual(['Comedy'])
    const picks = rankMovies([makeMovie('Unknown', []), makeMovie('New drama', [drama])], analyze(logs), profile)
    expect(picks.map(({ movie }) => movie.title)).toEqual(['Unknown', 'New drama'])
    expect(picks[0].matches).toEqual([])
  })

  it('uses an explicit reaction even when watch time points the other way', () => {
    const logs = [watch(drama, earlyQuit, 'liked'), watch(comedy, finished, 'disliked')]
    const profile = buildTasteProfile(logs)
    const candidates = [makeMovie('New comedy', [comedy]), makeMovie('New drama', [drama])]
    expect(rankMovies(candidates, analyze(logs), profile)[0]).toMatchObject({
      movie: { title: 'New drama' }, matches: ['Drama'],
    })
    expect(rankMovies(candidates, analyze(logs))[0].movie.title).toBe('New comedy')
  })
})
