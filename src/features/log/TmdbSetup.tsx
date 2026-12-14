import { useEffect, useRef, useState, type FormEvent } from 'react'
import { clearBrowserKey, rememberBrowserKey, saveBrowserKey, verifyTmdbKey, type TmdbConnection } from '../../lib/tmdb'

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
    const data = new FormData(form)
    const key = String(data.get('tmdb-key') ?? '').trim()
    const remember = data.has('remember-key')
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
      saveBrowserKey(key, remember)
      form.reset()
      onChange()
    } catch {
      setError(remember ? 'Could not remember the key. Uncheck “Remember this browser” to try connecting for this tab.'
        : 'This tab could not save the key. Check your browser storage settings.')
    } finally {
      setPending(false)
    }
  }

  function disconnect() {
    try {
      clearBrowserKey()
      setError('')
      onChange()
    } catch {
      setError('Could not remove the key. Check your browser storage settings.')
    }
  }

  function remember() {
    try {
      rememberBrowserKey()
      setError('')
      onChange()
    } catch {
      setError('Could not remember the key. Check your browser storage settings.')
    }
  }

  return <div className="setup-message tmdb-setup">
    {connection ? <div className="tmdb-connected">
      <p role="status">{connection === 'remembered' ? 'TMDB connected on this browser.' : 'TMDB connected for this tab.'}</p>
      {connection === 'session' && <button type="button" className="button secondary compact" onClick={remember}>Remember this browser</button>}
      <button type="button" className="button secondary compact" onClick={disconnect}>Disconnect</button>
    </div> : <>
      <h3 id="tmdb-setup-title">Connect TMDB for live search</h3>
      <p>Use the <strong>API Key (v3 auth)</strong> from <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">your TMDB settings</a>.</p>
      <form onSubmit={connect} aria-labelledby="tmdb-setup-title">
        <label className="tmdb-key-field">TMDB API key
          <input name="tmdb-key" type="password" required autoComplete="off" spellCheck={false}
            disabled={pending} onChange={() => setError('')} />
        </label>
        <label className="tmdb-remember"><input name="remember-key" type="checkbox" defaultChecked disabled={pending} />
          <span>Remember this browser <small>Stay connected until you disconnect or clear this site’s data.</small></span>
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
