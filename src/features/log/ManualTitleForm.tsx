import { useState, type FormEvent } from 'react'
import { movieGenres } from '../../lib/movies'
import type { Movie, Series } from '../../types'

export function ManualTitleForm({ isTv, onChoose, onAddToWatchlist }: {
  isTv: boolean
  onChoose: (title: Movie | Series) => void
  onAddToWatchlist: (movie: Movie) => Promise<void>
}) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const form = event.currentTarget
    const data = new FormData(form)
    const title = String(data.get('title') ?? '').trim()
    if (!title) {
      setError('Enter a title.')
      return
    }
    const genres = movieGenres.filter(({ id }) => data.getAll('genre').includes(String(id)))
    const item = { title, genres, tmdbId: null, posterPath: null }
    if (isTv) {
      onChoose({ ...item, seasons: [] })
      return
    }
    const runtimeMinutes = Number(data.get('runtime'))
    if (!Number.isInteger(runtimeMinutes) || runtimeMinutes < 1) {
      setError('Enter the runtime in whole minutes.')
      return
    }
    const movie = { ...item, runtimeMinutes }
    const button = (event.nativeEvent as SubmitEvent).submitter
    if (button instanceof HTMLButtonElement && button.value === 'watchlist') {
      setSaving(true)
      try {
        await onAddToWatchlist(movie)
        form.reset()
        setError('')
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Could not save this movie to the watchlist.')
      } finally {
        setSaving(false)
      }
    } else {
      onChoose(movie)
    }
  }

  return <form className="manual-title" onSubmit={submit} aria-label="Enter title manually">
    <div className="manual-fields">
      <label className="manual-field">Title
        <input name="title" type="text" required maxLength={120} />
      </label>
      {!isTv && <label className="manual-field">Runtime (minutes)
        <input name="runtime" type="number" inputMode="numeric" min={1} step={1} required />
      </label>}
    </div>
    <details className="manual-genres">
      <summary>Genres (optional)</summary>
      <div className="genre-choices">
        {movieGenres.map(({ id, name }) => <label key={id}><input type="checkbox" name="genre" value={id} />{name}</label>)}
      </div>
    </details>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="actions">
      <button className="button primary" type="submit" value="watch" disabled={saving}>Continue to watch outcome</button>
      {!isTv && <button className="button secondary" type="submit" value="watchlist" disabled={saving}>{saving ? 'Saving…' : 'Add to watchlist'}</button>}
    </div>
  </form>
}
