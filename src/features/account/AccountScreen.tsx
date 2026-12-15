import { useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import { PasswordForm } from './PasswordForm'
import { SignInForm } from './SignInForm'

export function AccountScreen({ session, authReady, linkProblem, recoveringPassword, onFinishRecovery, localCount, syncStatus, onImport }: {
  session: Session | null
  authReady: boolean
  linkProblem: boolean
  recoveringPassword: boolean
  onFinishRecovery: () => void
  localCount: number
  syncStatus: 'loading' | 'ready' | 'error'
  onImport: () => Promise<number>
}) {
  const [busy, setBusy] = useState(false)
  const [editingPassword, setEditingPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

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
    } catch {
      setError('Could not sign out. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function closePassword() {
    setEditingPassword(false)
    onFinishRecovery()
  }

  if (!authReady) return <div className="inner-view"><p className="status" role="status">Checking your sign-in…</p></div>
  if (!session) return <SignInForm linkProblem={linkProblem} />

  const showPassword = recoveringPassword || editingPassword
  return <div className="inner-view">
    <header className="view-heading">
      <h1>{showPassword ? 'Set a new password' : 'Account'}</h1>
      <p>{showPassword ? 'Use this password when you sign in.' : 'Keep your watch history and watchlist across devices.'}</p>
    </header>
    <section className="panel account-panel" aria-label={showPassword ? 'Set a new password' : 'Account and sync'}>
      {showPassword ? <PasswordForm onCancel={closePassword} onComplete={() => {
        closePassword()
        setMessage('Your password was saved.')
      }} /> : <>
        <h2>{session.user.email ?? 'Signed in'}</h2>
        <p role="status">{syncStatus === 'ready' ? 'Your library is synced.' : syncStatus === 'loading'
          ? 'Loading your synced library…' : 'Couldn’t refresh your library. We’ll retry while this page is open.'}</p>
        {localCount > 0 && <div className="account-import">
          <h3>Import from this browser</h3>
          <p>{localCount} {localCount === 1 ? 'item is' : 'items are'} saved here. Import them to add to your account.</p>
          <button className="button primary" disabled={busy || syncStatus === 'loading'} onClick={() => void importDevice()}>Import from this browser</button>
        </div>}
        <div className="actions">
          <button className="button secondary" disabled={busy} onClick={() => {
            setMessage('')
            setError('')
            setEditingPassword(true)
          }}>Set or change password</button>
          <button className="text-button" disabled={busy} onClick={() => void signOut()}>Sign out here</button>
        </div>
      </>}
      <p className="status" role="status">{message}</p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  </div>
}
