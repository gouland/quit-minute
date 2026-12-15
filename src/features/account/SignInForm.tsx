import { useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { accountReturnUrl, authErrorMessage } from './auth'

type Mode = 'signin' | 'signup' | 'reset'

const content = {
  signin: { title: 'Sign in', summary: 'Pick up where you left off on any device.', action: 'Sign in', pending: 'Signing in…' },
  signup: { title: 'Create an account', summary: 'Sync your watch history, watchlist, and reactions across devices.', action: 'Create account', pending: 'Creating account…' },
  reset: { title: 'Reset your password', summary: 'We’ll email a link to set a new password.', action: 'Send reset link', pending: 'Sending…' },
}

export function SignInForm({ linkProblem }: { linkProblem: boolean }) {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showLinkProblem, setShowLinkProblem] = useState(linkProblem)
  const copy = content[mode]

  function switchMode(next: Mode) {
    if (next === mode) return
    setMode(next)
    setPassword('')
    setVisible(false)
    setMessage('')
    setError('')
    setShowLinkProblem(false)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const address = email.trim()
    setBusy(true)
    setMessage('')
    setError('')
    setShowLinkProblem(false)
    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: accountReturnUrl })
        if (error) throw error
        setMessage('If an account exists for that email, a reset link is on its way. Open it in this browser.')
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: address, password, options: { emailRedirectTo: accountReturnUrl },
        })
        if (error) throw error
        if (!data.session) {
          switchMode('signin')
          setMessage('Check your inbox for a confirmation link. Open it in this browser to finish signing up.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: address, password })
        if (error) throw error
      }
    } catch (reason) {
      setError(authErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return <div className="inner-view auth-view">
    <header className="view-heading auth-heading">
      <h1>{copy.title}</h1>
      <p>{copy.summary}</p>
    </header>
    <section className="panel account-panel auth-panel" aria-label={copy.title}>
      {mode !== 'reset' && <div className="toggle auth-toggle" role="group" aria-label="Account action">
        <button type="button" aria-pressed={mode === 'signin'} disabled={busy} onClick={() => switchMode('signin')}>Sign in</button>
        <button type="button" aria-pressed={mode === 'signup'} disabled={busy} onClick={() => switchMode('signup')}>Sign up</button>
      </div>}
      <form className="account-form" onSubmit={submit}>
        <label className="manual-field" htmlFor="account-email">Email address</label>
        <input id="account-email" name="email" className="auth-input" type="email" autoComplete="username" required disabled={busy}
          value={email} onChange={(event) => setEmail(event.target.value)} />
        {mode !== 'reset' && <>
          <label className="manual-field" htmlFor="account-password">Password</label>
          <div className="auth-password">
            <input id="account-password" name="password" className="auth-input" type={visible ? 'text' : 'password'}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required disabled={busy}
              minLength={mode === 'signup' ? 8 : undefined} aria-describedby={mode === 'signup' ? 'password-hint' : undefined}
              value={password} onChange={(event) => setPassword(event.target.value)} />
            <button className="text-button" type="button" onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'} password</button>
          </div>
          {mode === 'signup' && <p className="auth-hint" id="password-hint">Use at least 8 characters.</p>}
        </>}
        <button className="button primary auth-submit" type="submit" disabled={busy}>{busy ? copy.pending : copy.action}</button>
      </form>
      <p className="status" role="status">{message}</p>
      {(error || showLinkProblem) && <p className="error" role="alert">{error ||
        'This email link couldn’t sign you in. Request a new link and open it in the same browser.'}</p>}
      {mode === 'signin' && <button className="text-button auth-link" type="button" disabled={busy} onClick={() => switchMode('reset')}>Forgot password?</button>}
      {mode === 'reset' && <button className="text-button auth-link" type="button" disabled={busy} onClick={() => switchMode('signin')}>Back to sign in</button>}
    </section>
  </div>
}
