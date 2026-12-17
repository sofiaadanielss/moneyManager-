import { useState, type FormEvent } from 'react'
import { supabase } from './ledger'

export function Auth() {
  const [signup, setSignup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email')).trim()
    const password = String(fields.get('password'))
    setBusy(true)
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
          setSignup(false)
          setMessage('Check your email to confirm your account, then log in to enter your savings.')
        }
      } else {
        const {error} = await supabase.auth.signInWithPassword({email, password})
        if (error) throw error
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="account">
    <h2>{signup ? 'Create account' : 'Log in'}</h2>
    <form key={String(signup)} onSubmit={submit}>
      {signup && <label>Username<input name="username" autoComplete="nickname" required
        maxLength={40} pattern=".*\S.*" /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" required minLength={signup ? 8 : undefined}
        autoComplete={signup ? 'new-password' : 'current-password'} /></label>
      {signup && <small>Use at least 8 characters.</small>}
      <button disabled={busy || !supabase}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
    </form>
    {!supabase && <small role="status">Connect Supabase in frontend/.env.local to enable accounts.</small>}
    {message && <small role="status">{message}</small>}
    <button className="link" disabled={busy} onClick={() => {
      setSignup(!signup)
      setMessage('')
    }}>{signup ? 'Already have an account? Log in' : 'New here? Sign up'}</button>
  </section>
}
