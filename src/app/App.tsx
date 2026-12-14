import { useEffect, useMemo, useRef, useState } from 'react'
import { demoCandidates, demoLogs } from '../data/demo'
import { historyKey, readLibrary, writeLibrary, type Library } from '../lib/storage'
import { sameMovie } from '../lib/movies'
import { hasLiveTmdb, removeLegacyTmdbKey } from '../lib/tmdb'
import { OverallChart, SegmentChart } from '../features/analysis/Charts'
import { analyze, getVerdict } from '../features/analysis/model'
import { LogScreen } from '../features/log/LogScreen'
import { Recommendations } from '../features/recommendations/Recommendations'
import { downloadShareCard } from '../features/share/share'
import type { HistoryEntry, Movie, Reaction, WatchLog } from '../types'
import { Icon } from './Icon'

const pages = [
  { key: 'curve', title: 'Quit curve', icon: 'curve' },
  { key: 'log', title: 'Watch log', icon: 'list' },
  { key: 'picks', title: 'Recommendations', icon: 'spark' },
] as const

function getPage() {
  return pages.find(({ key }) => location.hash === `#${key}`)?.key ?? 'curve'
}

function initialHistory() {
  try {
    return { library: readLibrary(), error: '' }
  } catch {
    return { library: { logs: [], watchlist: [] }, error: 'Your browser could not read your saved watch history.' }
  }
}

export function App() {
  const [page, setPage] = useState(getPage)
  const [personal, setPersonal] = useState(initialHistory)
  const [demo, setDemo] = useState<Library | null>(null)
  const [shareStatus, setShareStatus] = useState('')
  const main = useRef<HTMLElement>(null)
  const { logs: history, watchlist } = demo ?? personal.library
  const logs = useMemo(() => history.filter((entry): entry is WatchLog => 'movie' in entry), [history])
  const analysis = useMemo(() => analyze(logs), [logs])
  const quitCount = logs.filter(({ outcome }) => outcome.kind === 'quit').length
  const verdict = getVerdict(analysis, quitCount)

  useEffect(removeLegacyTmdbKey, [])

  useEffect(() => {
    function onHash() {
      const nextPage = getPage()
      if (nextPage === page) return
      setPage(nextPage)
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
    function onStorage(event: StorageEvent) {
      if (event.key === historyKey || event.key === null) setPersonal(initialHistory())
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('storage', onStorage)
    }
  }, [page])

  function startDemo() {
    setDemo({ logs: demoLogs, watchlist: demoCandidates })
    setShareStatus('')
    location.hash = 'curve'
  }

  function updateLibrary(update: (library: Library) => Library) {
    if (demo) {
      setDemo((current) => current ? update(current) : current)
      return
    }
    const updated = update(readLibrary())
    writeLibrary(updated)
    setPersonal({ library: updated, error: '' })
  }

  function save(log: HistoryEntry) {
    updateLibrary(({ logs, watchlist }) => ({
      logs: [log, ...logs],
      watchlist: 'movie' in log ? watchlist.filter((movie) => !sameMovie(movie, log.movie)) : watchlist,
    }))
  }

  function reactToMovie(id: string, reaction: Reaction | undefined) {
    updateLibrary((library) => ({ ...library, logs: library.logs.map((entry) =>
      entry.id === id && 'movie' in entry ? { ...entry, reaction } : entry,
    ) }))
  }

  function addToWatchlist(movie: Movie) {
    updateLibrary((library) => ({
      ...library, watchlist: [movie, ...library.watchlist.filter((saved) => !sameMovie(saved, movie))],
    }))
  }

  function removeFromWatchlist(movie: Movie) {
    updateLibrary((library) => ({
      ...library, watchlist: library.watchlist.filter((saved) => !sameMovie(saved, movie)),
    }))
  }

  async function share() {
    setShareStatus('')
    try {
      await downloadShareCard(analysis.overall, verdict, Boolean(demo))
      setShareStatus('PNG download started.')
    } catch (reason) {
      setShareStatus(reason instanceof Error ? reason.message : 'Could not export PNG.')
    }
  }

  return <>
    <a href="#main" className="skip-link" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>Skip to content</a>
    <header className="topbar">
      <div className="topbar-inner">
        <a href="#curve" className="brand"><span className="brand-icon"><Icon name="curve" size={23} /></span>quit<span>-minute</span></a>
        <nav aria-label="Main navigation">
          {pages.map(({ key, title, icon }) => <a href={`#${key}`} key={key} aria-current={page === key ? 'page' : undefined}>
            <Icon name={icon} size={17} />{title}
          </a>)}
        </nav>
        <a href="#log" className="button primary header-log"><Icon name="plus" /> Log a movie</a>
      </div>
    </header>
    <main className="shell" id="main" tabIndex={-1} ref={main}>
      {demo && <div className="demo-banner">
        <span><Icon name="spark" size={16} /><strong>Demo mode</strong><span className="demo-description">Fictional watch history</span></span>
        <button className="text-button" type="button" onClick={() => { setDemo(null); setShareStatus('') }}>Exit demo</button>
      </div>}
      {!demo && personal.error && <p className="error" role="alert">{personal.error}</p>}
      {page === 'curve' && <>
        <section className="hero" aria-labelledby="dashboard-title">
          <div className="hero-copy">
            <h1 id="dashboard-title">Your attention span<br className="hero-break" /> has a <em>half-life.</em></h1>
            <p>Log what you watch. Find out when you bail.</p>
            <div className="actions">
              <a href="#log" className="button primary"><Icon name="plus" /> Log a movie</a>
              {!demo && <button className="button secondary" onClick={startDemo}><Icon name="spark" /> Try demo data</button>}
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-trace"><Icon name="curve" size={214} /></div>
          </div>
        </section>
        <dl className="stats">
          <div className="stat"><span className="stat-icon"><Icon name="film" /></span><div><dt>Movies logged</dt><dd>{logs.length}</dd></div></div>
          <div className="stat"><span className="stat-icon peach"><Icon name="exit" /></span><div><dt>Walkouts</dt><dd>{quitCount}</dd></div></div>
          <div className="stat"><span className="stat-icon mint"><Icon name="clock" /></span><div><dt>Median survival</dt><dd>{analysis.overall.median === null ? '—' : <>{analysis.overall.median} <small>min</small></>}</dd></div></div>
        </dl>
        <div className="dashboard-grid">
          <section className="panel overall" aria-labelledby="curve-title">
            <div className="panel-head">
              <div><h2 id="curve-title">The quit curve</h2><p>Probability you’re still watching at each minute.</p></div>
              <button type="button" className="button secondary compact" disabled={!logs.length} onClick={() => void share()}>
                <Icon name="download" /> Export PNG
              </button>
            </div>
            <p className="status" role="status">{shareStatus}</p>
            <OverallChart curve={analysis.overall} />
          </section>
          <aside className="side-stack">
            <section className="panel verdict" aria-labelledby="verdict-title">
              <span className="feature-icon"><Icon name="spark" size={21} /></span>
              <h2 id="verdict-title">The verdict</h2>
              <p>{verdict}</p>
            </section>
            <section className="panel next-pick">
              <h2>What’s next?</h2><p>Find movies that fit your taste and your attention span.</p>
              <a href="#picks" className="text-button">See recommendations <Icon name="chevron" size={16} /></a>
            </section>
          </aside>
        </div>
        <SegmentChart analysis={analysis} />
      </>}
      {page === 'log' && <LogScreen key={demo ? 'demo' : 'personal'} demo={Boolean(demo)} logs={history} watchlist={watchlist}
        onSave={save} onReaction={reactToMovie} onAddToWatchlist={addToWatchlist} onRemoveFromWatchlist={removeFromWatchlist} />}
      {page === 'picks' && <Recommendations key={demo ? 'demo' : 'personal'} demo={Boolean(demo)} logs={logs} watchlist={watchlist} analysis={analysis}
        onLog={() => { location.hash = 'log' }} onDemo={startDemo} />}
      <footer><p>Watch history stays in this browser.</p>
        {hasLiveTmdb && <div className="credits">
          <a href="https://www.themoviedb.org" aria-label="The Movie Database"><img src={`${import.meta.env.BASE_URL}tmdb.svg`} alt="TMDB" width="64" /></a>
          <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
        </div>}
      </footer>
    </main>
  </>
}
