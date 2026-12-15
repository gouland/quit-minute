import { useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { authErrorMessage } from './auth'

export function PasswordForm({ onComplete, onCancel }: { onComplete: () => void; onCancel: () => void }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || saving) return
    if (password !== confirmation) {
      setError('The passwords don’t match.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      onComplete()
    } catch (reason) {
      setError(authErrorMessage(reason))
    } finally {
      setSaving(false)
    }
  }

  return <form className="account-form" onSubmit={save}>
    <label className="manual-field" htmlFor="new-account-password">New password</label>
    <input id="new-account-password" name="password" className="auth-input" type="password" autoComplete="new-password"
      required minLength={8} aria-describedby="new-password-hint" value={password} onChange={(event) => setPassword(event.target.value)} />
    <p className="auth-hint" id="new-password-hint">Use at least 8 characters.</p>
    <label className="manual-field" htmlFor="confirm-account-password">Confirm new password</label>
    <input id="confirm-account-password" name="confirm-password" className="auth-input" type="password" autoComplete="new-password"
      required minLength={8} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
    {error && <p className="error" role="alert">{error}</p>}
    <div className="actions">
      <button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save new password'}</button>
      <button className="text-button" type="button" disabled={saving} onClick={onCancel}>Cancel</button>
    </div>
  </form>
}
