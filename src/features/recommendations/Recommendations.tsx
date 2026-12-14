import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../../app/Icon'
import { Poster } from '../../app/Poster'
import { sameMovie } from '../../lib/movies'
import { discoverMovies, hasLiveTmdb } from '../../lib/tmdb'
import type { Movie, WatchLog } from '../../types'
import type { Analysis } from '../analysis/model'
import { buildTasteProfile, rankMovies } from './taste'

export function Recommendations({ demo, logs, watchlist, analysis, onLog, onDemo }: {
  demo: boolean
  logs: WatchLog[]
  watchlist: Movie[]
  analysis: Analysis
  onLog: () => void
  onDemo: () => void
}) {
  const [mode, setMode] = useState<'taste' | 'risk'>('taste')
  const [movies, setMovies] = useState<Movie[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const taste = useMemo(() => buildTasteProfile(logs), [logs])
  const canDiscover = hasLiveTmdb && !demo

  useEffect(() => {
    if (!canDiscover || !logs.length) return
    const controller = new AbortController()
    const watched = new Set(logs.flatMap(({ movie }) => movie.tmdbId === null ? [] : [movie.tmdbId]))
    const favorites = mode === 'taste' ? taste.favorites.map(({ genre }) => genre.id) : []
    setStatus('loading')
    discoverMovies(watched, controller.signal, favorites).then((candidates) => {
      if (controller.signal.aborted) return
      setMovies(candidates)
      setStatus('ready')
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return
      setError(reason instanceof Error ? reason.message : 'Could not load recommendations.')
      setStatus('error')
    })
    return () => controller.abort()
  }, [canDiscover, logs, taste, mode, attempt])

  const discoveries = canDiscover && status === 'ready' ? movies : []
  const candidates = [...watchlist, ...discoveries.filter((movie) => !watchlist.some((saved) => sameMovie(movie, saved)))]
    .filter((movie) => !logs.some((log) => sameMovie(log.movie, movie)))
  const ranked = rankMovies(candidates, analysis, mode === 'taste' ? taste : undefined)

  function switchMode(next: typeof mode) {
    if (next === mode) return
    setStatus('loading')
    setMode(next)
  }

  return <div className="inner-view">
    <header className="view-heading"><h1>Recommendations</h1><p>Find something that feels like your kind of movie.</p></header>
    {!logs.length ? <section className="panel recommendation-empty">
      <span className="feature-icon"><Icon name="spark" size={24} /></span>
      <h2>We need an opening scene.</h2>
      <p>Log a movie to start learning your taste and estimating quit risk.</p>
      <div className="actions"><button className="button primary" onClick={onLog}>Log a movie</button>
        <button className="button secondary" onClick={onDemo}>Try demo data</button></div>
    </section> : <>
      <section className="panel taste-panel" aria-labelledby="taste-title">
        <div className="panel-head"><div><h2 id="taste-title">Your movie taste</h2>
          <p>Based on {logs.length} {logs.length === 1 ? 'movie watch' : 'movie watches'}. Reactions carry more weight than watch time.</p>
        </div>
        <button className="text-button" type="button" onClick={onLog}>Rate watched movies <Icon name="chevron" size={16} /></button></div>
        {taste.favorites.length ? <ul className="taste-genres" aria-label="Genres you tend to enjoy">
          {taste.favorites.map(({ genre, watches }) => <li key={genre.id}><strong>{genre.name}</strong>
            <span>{watches} {watches === 1 ? 'watch' : 'watches'}</span></li>)}
        </ul> : <p className="empty-copy">No clear favorite genre yet.</p>}
      </section>
      <section className="panel" aria-labelledby="picks-title">
        <div className="panel-head"><div><h2 id="picks-title">{mode === 'taste' ? 'Picked for your taste' : 'Your lowest-risk picks'}</h2>
          <p>{mode === 'taste' ? 'Ranked by the genres you tend to enjoy, with quit risk as a second signal.'
            : 'Ranked by the estimated chance you’ll quit before the credits.'}</p></div>
          <div className="toggle" role="group" aria-label="Recommendation ranking">
            <button type="button" aria-pressed={mode === 'taste'} onClick={() => switchMode('taste')}>For your taste</button>
            <button type="button" aria-pressed={mode === 'risk'} onClick={() => switchMode('risk')}>Lowest quit risk</button>
          </div>
        </div>
        {canDiscover && status === 'loading' && <p role="status">Checking TMDB for new picks…</p>}
        {canDiscover && status === 'error' && <><p role="alert" className="error">{error}</p>
          <button className="button secondary" onClick={() => { setStatus('loading'); setAttempt((current) => current + 1) }}>Try again</button></>}
        {ranked.length ? <ol className="recommendations">
            {ranked.map(({ movie, matches, risk, beyondHistory }) => <li key={movie.tmdbId ?? movie.title}>
              <Poster path={movie.posterPath} /><div className="history-title"><strong>{movie.title}</strong>
                <small>{[...movie.genres.map(({ name }) => name), `${movie.runtimeMinutes} min`].join(' · ')}</small>
                {matches.length > 0 && <small className="taste-match">Matches your taste in {matches.join(' and ')}</small>}
                {beyondHistory && <small className="coverage-note">Runtime exceeds your observed history</small>}
              </div>
              <div className="risk"><strong>{Math.round(risk * 100)}%</strong><small>quit risk</small></div>
            </li>)}
          </ol> : (!canDiscover || status !== 'loading') && <>
          <p className="empty-copy">Add unwatched movies to your watchlist to see them ranked here.</p>
          <button className="text-button" onClick={onLog}>Open watch log <Icon name="chevron" size={16} /></button>
        </>}
      </section>
    </>}
  </div>
}
