import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../../app/Icon'
import { Poster } from '../../app/Poster'
import { demoSeries } from '../../data/demo'
import { getMovie, getSeries, hasLiveTmdb, searchTitles, type TitleResult } from '../../lib/tmdb'
import type { HistoryEntry, Movie, Reaction, Series } from '../../types'
import { ReactionSelect } from './ReactionSelect'
import { ManualTitleForm } from './ManualTitleForm'
import { formatDuration, seasonLabel, WatchOutcomeForm } from './WatchOutcomeForm'

type SearchResult = { kind: 'demo'; title: Movie | Series } | { kind: 'tmdb'; result: TitleResult }

function outcomeLabel(entry: HistoryEntry) {
  if ('series' in entry) {
    if (entry.outcome.kind === 'finished') return 'Finished'
    const season = entry.outcome.season
    return season === 0 ? 'Quit during specials' : `Quit in ${seasonLabel(season)}`
  }
  return entry.outcome.kind === 'quit' ? `Quit at ${formatDuration(entry.outcome.minute)}` : 'Finished'
}

export function LogScreen({ demo, logs, watchlist, onSave, onReaction, onAddToWatchlist, onRemoveFromWatchlist }: {
  demo: boolean
  logs: HistoryEntry[]
  watchlist: Movie[]
  onSave: (log: HistoryEntry) => Promise<void>
  onReaction: (id: string, reaction: Reaction | undefined) => Promise<void>
  onAddToWatchlist: (movie: Movie) => Promise<void>
  onRemoveFromWatchlist: (movie: Movie) => Promise<void>
}) {
  const [kind, setKind] = useState<'movie' | 'tv'>('movie')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [title, setTitle] = useState<Movie | Series | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [historyError, setHistoryError] = useState('')
  const [watchlistError, setWatchlistError] = useState('')
  const [adding, setAdding] = useState(false)
  const active = useRef<AbortController | null>(null)
  const isTv = kind === 'tv'
  const media = isTv ? 'TV shows' : 'movies'

  useEffect(() => () => active.current?.abort(), [])

  function switchKind(next: typeof kind) {
    if (next === kind) return
    active.current?.abort()
    setKind(next)
    setResults([])
    setTitle(null)
    setError('')
    setStatus('')
  }

  async function search(event: FormEvent) {
    event.preventDefault()
    const term = query.trim()
    if (!term) return
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setTitle(null)
    setResults([])
    setError('')
    setStatus(`Searching ${media}…`)
    try {
      const matches: SearchResult[] = demo
        ? (isTv ? demoSeries : watchlist).filter((candidate) => candidate.title.toLowerCase().includes(term.toLowerCase()))
          .map((candidate) => ({ kind: 'demo', title: candidate }))
        : (await searchTitles(kind, term, controller.signal)).map((result) => ({ kind: 'tmdb', result }))
      if (controller.signal.aborted) return
      setResults(matches)
      setStatus(matches.length ? `${matches.length} ${matches.length === 1 ? (isTv ? 'TV show' : 'movie') : media} found.` : `No ${media} found. Try another title.`)
    } catch (reason) {
      if (controller.signal.aborted) return
      setStatus('')
      setError(reason instanceof Error ? reason.message : 'Search failed. Try again.')
    }
  }

  async function select(match: SearchResult) {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setStatus('Loading details…')
    setError('')
    setTitle(null)
    try {
      const fetchDetails = isTv ? getSeries : getMovie
      const selected = match.kind === 'demo' ? match.title : await fetchDetails(match.result.id, controller.signal)
      if (controller.signal.aborted) return
      setStatus('')
      if (!selected) {
        setError('TMDB has no runtime for this movie. Choose another result.')
        return
      }
      setTitle(selected)
      setResults([])
    } catch (reason) {
      if (controller.signal.aborted) return
      setStatus('')
      setError(reason instanceof Error ? reason.message : 'Could not load details.')
    }
  }

  async function save(log: HistoryEntry) {
    await onSave(log)
    const saved = 'series' in log ? log.series : log.movie
    setStatus(`Saved ${saved.title}.`)
    setError('')
    setQuery('')
    setTitle(null)
  }

  async function saveReaction(id: string, reaction: Reaction | undefined) {
    try {
      await onReaction(id, reaction)
      setHistoryError('')
    } catch (reason) {
      setHistoryError(reason instanceof Error ? reason.message : 'Could not save the reaction. Try again.')
    }
  }

  function chooseTitle(item: Movie | Series) {
    active.current?.abort()
    setKind('seasons' in item ? 'tv' : 'movie')
    setResults([])
    setStatus('')
    setError('')
    setTitle(item)
  }

  async function addMovie(movie: Movie) {
    await onAddToWatchlist(movie)
    setTitle(null)
    setStatus(`Added ${movie.title} to your watchlist.`)
  }

  async function addSelectedMovie(movie: Movie) {
    setAdding(true)
    try {
      await addMovie(movie)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this movie to the watchlist.')
    } finally {
      setAdding(false)
    }
  }

  async function removeMovie(movie: Movie) {
    try {
      await onRemoveFromWatchlist(movie)
      setWatchlistError('')
    } catch {
      setWatchlistError('Your browser could not update your watchlist.')
    }
  }

  return <div className="inner-view">
    <header className="view-heading"><h1>Watch log</h1><p>Tell the data where you walked out.</p></header>
    <section className="panel log-form" aria-labelledby="log-title">
      <div className="panel-head"><div><h2 id="log-title">Log a {isTv ? 'TV show' : 'movie'}</h2>
        <p>{demo ? `Try the demo title “${isTv ? 'Station' : 'Mars'}”.` : 'Enter a title and record where you stopped watching.'}</p>
      </div>
      <div className="toggle" role="group" aria-label="Type of watch">
        <button type="button" aria-pressed={!isTv} onClick={() => switchKind('movie')}>Movies</button>
        <button type="button" aria-pressed={isTv} onClick={() => switchKind('tv')}>TV shows</button>
      </div></div>
      {(hasLiveTmdb || demo) && <form className="search-bar" role="search" onSubmit={search}>
        <label className="sr-only" htmlFor="movie-search">{isTv ? 'TV show' : 'Movie'} title</label>
        <div className="search-field"><Icon name="search" /><input id="movie-search" type="search" placeholder={isTv ? 'Search for a TV show…' : 'Search for a movie…'} required
          maxLength={120} value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <button className="button primary">Search</button>
      </form>}
      <p className="status" role="status">{status}</p>
      {error && <p className="error" role="alert">{error}</p>}
      {results.length > 0 && <ul className="search-results">
        {results.map((match) => {
          const item = match.kind === 'demo' ? match.title : match.result
          return <li key={match.kind === 'demo' ? item.title : match.result.id}>
            <button type="button" onClick={() => void select(match)}>
              <Poster path={item.posterPath} /><span><strong>{item.title}</strong>
                {match.kind === 'tmdb' && match.result.year && <small>{match.result.year}</small>}
              </span><Icon name="chevron" />
            </button>
          </li>
        })}
      </ul>}
      {title ? <>
        <WatchOutcomeForm key={`${kind}:${title.tmdbId ?? title.title}`} title={title} onSave={save} />
        <div className="actions">
          {'runtimeMinutes' in title && <button className="button secondary" type="button" disabled={adding}
            onClick={() => void addSelectedMovie(title)}>{adding ? 'Saving…' : 'Add to watchlist'}</button>}
          <button className="text-button" type="button" onClick={() => setTitle(null)}>Choose another title</button>
        </div>
      </> : <ManualTitleForm key={kind} isTv={isTv} onChoose={chooseTitle} onAddToWatchlist={addMovie} />}
    </section>
    <section className="panel" aria-labelledby="watchlist-title">
      <div className="panel-head"><div><h2 id="watchlist-title">Watchlist</h2><p>Movies you want to watch next.</p></div></div>
      {watchlistError && <p className="error" role="alert">{watchlistError}</p>}
      {watchlist.length ? <ul className="history">
        {watchlist.map((movie) => <li key={movie.tmdbId ?? movie.title}>
          <Poster path={movie.posterPath} /><div className="history-title"><strong>{movie.title}</strong>
            <small>{[...movie.genres.map(({ name }) => name), formatDuration(movie.runtimeMinutes)].join(' · ')}</small></div>
          <div className="history-actions">
            <button className="button secondary compact" type="button" onClick={() => chooseTitle(movie)}>Log watch</button>
            <button className="text-button" type="button" aria-label={`Remove ${movie.title} from watchlist`} onClick={() => void removeMovie(movie)}>Remove</button>
          </div>
        </li>)}
      </ul> : <p className="empty-copy">Add a movie to see it here and in your recommendations.</p>}
    </section>
    <section className="panel" aria-labelledby="history-title">
      <div className="panel-head"><div><h2 id="history-title">Watch history</h2><p>{logs.length} {logs.length === 1 ? 'watch' : 'watches'} logged</p></div></div>
      {historyError && <p className="error" role="alert">{historyError}</p>}
      {logs.length ? <ul className="history">
        {logs.map((entry) => {
          const item = 'series' in entry ? entry.series : entry.movie
          return <li key={entry.id}>
            <Poster path={item.posterPath} /><div className="history-title"><strong>{item.title}</strong>
              <small>{[...item.genres.map(({ name }) => name), 'runtimeMinutes' in item ? formatDuration(item.runtimeMinutes) : 'TV show'].join(' · ')}</small>
            </div>
            <div className="history-actions">
              <span className={`outcome-tag ${entry.outcome.kind}`}>{outcomeLabel(entry)}</span>
              {'movie' in entry && <ReactionSelect label={`Reaction to ${item.title}`} reaction={entry.reaction}
                onChange={(value) => void saveReaction(entry.id, value)} />}
            </div>
          </li>
        })}
      </ul> : <p className="empty-copy">The watch history is empty. The popcorn is getting cold.</p>}
    </section>
  </div>
}
