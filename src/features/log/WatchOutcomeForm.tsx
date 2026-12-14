import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../../app/Icon'
import { Poster } from '../../app/Poster'
import type { HistoryEntry, Movie, Reaction, Series } from '../../types'
import { ReactionSelect } from './ReactionSelect'

export function seasonLabel(season: number) {
  return season === 0 ? 'Specials' : `Season ${season}`
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (!hours) return `${minutes} min`
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`
}

export function WatchOutcomeForm({ title, onSave }: {
  title: Movie | Series
  onSave: (log: HistoryEntry) => Promise<void>
}) {
  const [outcome, setOutcome] = useState<'quit' | 'finished'>('quit')
  const [hours, setHours] = useState('')
  const [minutes, setMinutes] = useState('')
  const [season, setSeason] = useState('')
  const [reaction, setReaction] = useState<Reaction>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const record = useRef<{ id: string; loggedAt: string } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const isSeries = 'seasons' in title
  const seasonCount = isSeries ? title.seasons.filter((number) => number > 0).length : 0

  useEffect(() => { heading.current?.focus() }, [])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    const base = record.current ??= { id: crypto.randomUUID(), loggedAt: new Date().toISOString() }
    let log: HistoryEntry

    if (isSeries) {
      const at = Number(season)
      if (outcome === 'quit' && (!season || !Number.isSafeInteger(at) || at < 0 ||
        (title.seasons.length > 0 && !title.seasons.includes(at)))) {
        setError('Choose the season where you quit.')
        return
      }
      log = { ...base, series: title, outcome: outcome === 'quit' ? { kind: 'quit', season: at } : { kind: 'finished' } }
    } else {
      const elapsed = Number(hours) * 60 + Number(minutes)
      if (outcome === 'quit' && ((!hours && !minutes) || !Number.isSafeInteger(elapsed) || elapsed < 0 || elapsed > title.runtimeMinutes)) {
        setError(`Enter a quit time between 0 min and ${formatDuration(title.runtimeMinutes)}.`)
        return
      }
      log = { ...base, movie: title, reaction, outcome: outcome === 'quit' ? { kind: 'quit', minute: elapsed } : { kind: 'finished' } }
    }

    setSaving(true)
    setError('')
    try {
      await onSave(log)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this watch. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return <form className="outcome-form" onSubmit={save}>
    <div className="movie-detail"><Poster path={title.posterPath} /><div>
      <h3 ref={heading} tabIndex={-1}>{title.title}</h3>
      <p>{[
        ...title.genres.map(({ name }) => name),
        isSeries ? (seasonCount ? `${seasonCount} ${seasonCount === 1 ? 'season' : 'seasons'}` : 'TV show') : formatDuration(title.runtimeMinutes),
      ].join(' · ')}</p>
    </div></div>
    <fieldset><legend>What happened?</legend>
      <label><input type="radio" name="outcome" checked={outcome === 'quit'} onChange={() => { setOutcome('quit'); setError('') }} /> I quit</label>
      <label><input type="radio" name="outcome" checked={outcome === 'finished'} onChange={() => { setOutcome('finished'); setError('') }} /> I finished</label>
    </fieldset>
    {outcome === 'quit' && (isSeries
      ? <label className="minute-field">Season you quit
        {title.seasons.length ? <select required value={season} onChange={(event) => setSeason(event.target.value)}>
          <option value="">Choose a season</option>
          {title.seasons.map((number) => <option key={number} value={number}>{seasonLabel(number)}</option>)}
        </select> : <input type="number" inputMode="numeric" min={0} step={1} required value={season}
          onChange={(event) => setSeason(event.target.value)} />}
      </label>
      : <fieldset className="time-fields" aria-describedby="quit-time-hint">
        <legend>Time watched before quitting</legend>
        <p id="quit-time-hint">An estimate is fine. Use either field or both.</p>
        <label className="minute-field">Hours
          <input type="number" inputMode="numeric" min={0} max={Math.floor(title.runtimeMinutes / 60)} step={1}
            value={hours} onChange={(event) => setHours(event.target.value)} placeholder="0" />
        </label>
        <label className="minute-field">Minutes
          <input type="number" inputMode="numeric" min={0} max={Number(hours) > 0 ? 59 : title.runtimeMinutes} step={1}
            value={minutes} onChange={(event) => setMinutes(event.target.value)} placeholder="0" />
        </label>
      </fieldset>)}
    {!isSeries && <label className="minute-field">Did you like it? <small>Optional</small>
      <ReactionSelect label="Did you like it?" reaction={reaction} onChange={setReaction} />
    </label>}
    {error && <p className="error" role="alert">{error}</p>}
    <button className="button primary" type="submit" disabled={saving}><Icon name="check" /> {saving ? 'Saving…' : 'Save watch'}</button>
  </form>
}
