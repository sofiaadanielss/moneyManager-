import { useState, type FormEvent } from 'react'
import { supabase } from './ledger'

export function Auth() {
  const [signup, setSignup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email')).trim()
    const password = String(fields.get('password'))
    setBusy(true)
    setVisible(false)
    setMessage('')
    try {
      if (signup) {
        const {data, error} = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin + '/',
            data: {username: String(fields.get('username')).trim()},
          },
        })
        if (error) throw error
        if (!data.session) {
          setPending(true)
        }
      } else {
        const {error} = await supabase.auth.signInWithPassword({email, password})
        if (error) throw error
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Please try again.'
      setMessage(/email rate limit/i.test(detail)
        ? 'Email limit reached. Check your inbox for an earlier confirmation link or try again later.'
        : detail)
    } finally {
      setBusy(false)
    }
  }

  if (pending) return <section className="account">
    <h2>Check your email</h2>
    <div role="status">Open the confirmation link to return to Money Manager and enter your savings.</div>
    <button className="link" onClick={() => {
      setPending(false)
      setSignup(false)
    }}>Back to log in</button>
  </section>

  return <section className="account">
    <h2>{signup ? 'Create account' : 'Log in'}</h2>
    <form key={String(signup)} onSubmit={submit} onInput={() => setMessage('')}>
      {signup && <label>Username<input name="username" autoComplete="nickname" required
        maxLength={40} pattern=".*\S.*" /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <div>
        <label htmlFor="password">Password</label>
        <div className="password-field">
          <input id="password" name="password" type={visible ? 'text' : 'password'} required
            minLength={signup ? 8 : undefined} autoComplete={signup ? 'new-password' : 'current-password'} />
          <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}>
            <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {visible && <path d="M3 3L21 21" />}
            </svg>
          </button>
        </div>
      </div>
      {signup && <small>Use at least 8 characters.</small>}
      <button disabled={busy || !supabase}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
    </form>
    {!supabase && <small role="status">Connect Supabase in frontend/.env.local to enable accounts.</small>}
    {message && <small role="status">{message}</small>}
    <button className="link" disabled={busy} onClick={() => {
      setSignup(!signup)
      setVisible(false)
      setMessage('')
    }}>{signup ? 'Already have an account? Log in' : 'New here? Sign up'}</button>
  </section>
}
