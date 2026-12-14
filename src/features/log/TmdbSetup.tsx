import { useEffect, useRef, useState, type FormEvent } from 'react'
import { saveBrowserKey, verifyTmdbKey, type TmdbConnection } from '../../lib/tmdb'

export function TmdbSetup({ connection, onChange, onDemo }: {
  connection: TmdbConnection
  onChange: () => void
  onDemo: () => void
}) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const key = String(new FormData(form).get('tmdb-key') ?? '').trim()
    if (!/^[a-f0-9]{32}$/i.test(key)) {
      setError('Enter the 32-character API Key (v3 auth) from your TMDB account.')
      return
    }

    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setError('')
    setPending(true)
    try {
      await verifyTmdbKey(key, controller.signal)
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error && reason.name !== 'TypeError' ? reason.message : 'Could not reach TMDB. Try again in a moment.')
        setPending(false)
      }
      return
    }
    if (controller.signal.aborted) return

    try {
      saveBrowserKey(key)
      form.reset()
      onChange()
    } catch {
      setError('This tab could not save the key. Check your browser storage settings.')
    } finally {
      setPending(false)
    }
  }

  function disconnect() {
    try {
      saveBrowserKey('')
      onChange()
    } catch {
      setError('This tab could not remove the key. Close it to end the session.')
    }
  }

  return <div className="setup-message tmdb-setup">
    {connection === 'browser' ? <div className="tmdb-connected">
      <p role="status">TMDB connected for this tab.</p>
      <button type="button" className="button secondary compact" onClick={disconnect}>Disconnect</button>
    </div> : <>
      <h3 id="tmdb-setup-title">Connect TMDB for live search</h3>
      <p>Use the <strong>API Key (v3 auth)</strong> from <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">your TMDB settings</a>. This tab keeps the key for the session.</p>
      <form onSubmit={connect} aria-labelledby="tmdb-setup-title">
        <label className="tmdb-key-field">TMDB API key
          <input name="tmdb-key" type="password" required autoComplete="off" spellCheck={false}
            disabled={pending} onChange={() => setError('')} />
        </label>
        <div className="actions">
          <button className="button primary" disabled={pending}>{pending ? 'Connecting…' : 'Connect TMDB'}</button>
          <button className="button secondary" type="button" onClick={onDemo}>Try demo data</button>
        </div>
      </form>
    </>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>
}
