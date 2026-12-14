import { useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'

export function AccountScreen({ session, authReady, localCount, syncStatus, onImport }: {
  session: Session | null
  authReady: boolean
  localCount: number
  syncStatus: 'loading' | 'ready' | 'error'
  onImport: () => Promise<number>
}) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function signIn(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(), options: { emailRedirectTo: new URL('./', window.location.href).href },
      })
      if (error) throw error
      setMessage('Check your inbox for a sign-in link. Open it in this browser to finish signing in.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send the sign-in link. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function importDevice() {
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const count = await onImport()
      setMessage(count ? `Imported ${count} ${count === 1 ? 'item' : 'items'} from this browser.` : 'This browser has no additional items to import.')
    } catch {
      setError('Couldn’t finish the import. You can safely try again.')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    if (!supabase) return
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
      setMessage('Signed out on this browser.')
    } catch {
      setError('Could not sign out. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="inner-view">
    <header className="view-heading"><h1>Account</h1><p>Keep your watch history and watchlist across devices.</p></header>
    <section className="panel account-panel" aria-label="Account and sync">
      {!authReady ? <p role="status">Checking your sign-in…</p> : session ? <>
        <h2>{session.user.email ?? 'Signed in'}</h2>
        <p role="status">{syncStatus === 'ready' ? 'Your library is synced.' : syncStatus === 'loading'
          ? 'Loading your synced library…' : 'Couldn’t refresh your library. We’ll retry while this page is open.'}</p>
        {localCount > 0 && <div className="account-import">
          <h3>Import from this browser</h3>
          <p>{localCount} {localCount === 1 ? 'item is' : 'items are'} saved here. Import them to add to your account.</p>
          <button className="button primary" disabled={busy || syncStatus === 'loading'} onClick={() => void importDevice()}>Import from this browser</button>
        </div>}
        <button className="button secondary" disabled={busy} onClick={() => void signOut()}>Sign out here</button>
      </> : <>
        <h2>Sign in with email</h2>
        <p>Use the same email on your other devices to open your synced library.</p>
        <form className="account-form" onSubmit={signIn}>
          <label className="manual-field">Email address<input type="email" autoComplete="email" required
            value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <button className="button primary" disabled={busy}>{busy ? 'Sending…' : 'Send sign-in link'}</button>
        </form>
      </>}
      <p className="status" role="status">{message}</p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  </div>
}
