import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Auth } from './Auth'
import { supabase, loadEntries, saveEntry, type Entry } from './ledger'
import './App.css'

type Kind = 'Income' | 'Expense'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (cents: number) => currency.format(cents / 100)
const key = (date: Date) => date.toLocaleDateString('sv-SE')
const shift = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

const paths = {
  moon: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6',
  Income: 'M5 12h14M12 5v14', Expense: 'M5 12h14',
  in: 'M18 6 6 18M6 8v10h10', out: 'M6 18 18 6M8 6h10v10',
  close: 'M6 6l12 12M6 18 18 6',
  receipt: 'M5 21V3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2Z M9 9h6m-6 5h4',
}

function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('mm.theme') === 'dark')
  const [owner, setOwner] = useState<string | null | undefined>(supabase ? undefined : null)
  const [logoutError, setLogoutError] = useState(false)
  useEffect(() => {
    const listener = supabase?.auth.onAuthStateChange((_, session) => {
      if (session && window.location.pathname !== '/') {
        window.history.replaceState(null, '', '/')
      }
      setOwner(session?.user.id ?? null)
      setLogoutError(false)
    })
    return () => listener?.data.subscription.unsubscribe()
  }, [])

  return <div className={dark ? 'app dark' : 'app'}>
    <main className={owner ? '' : 'auth'}>
      <header>
        <h1>{owner ? 'Dashboard' : 'Money Manager'}</h1>
        {owner && <button className="logout" onClick={async () => {
          const result = await supabase?.auth.signOut({scope:'local'})
          setLogoutError(Boolean(result?.error))
        }}>Log out</button>}
        <button className="theme" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => {
            localStorage.setItem('mm.theme', dark ? 'light' : 'dark')
            setDark(!dark)
          }}>
          <Icon name={dark ? 'sun' : 'moon'} />
        </button>
      </header>
      {logoutError && <small role="alert">Could not log out. Try again.</small>}
      {owner === undefined ? <small>Loading…</small> : owner ? <Dashboard key={owner} owner={owner} /> : <Auth />}
    </main>
  </div>
}

function Dashboard({owner}: {owner: string}) {
  const [day, setDay] = useState(() => new Date())
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [kind, setKind] = useState<Kind>('Income')
  const [all, setAll] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    let active = true
    loadEntries(owner).then(rows => {
      if (active) setEntries(rows)
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [owner])

  async function save(event: FormEvent<HTMLFormElement>, opening: boolean) {
    event.preventDefault()
    if (saving) return
    const fields = new FormData(event.currentTarget)
    const amount = Math.round(Number(fields.get('amount')) * 100)
    const date = opening ? key(new Date()) : String(fields.get('date'))
    const entry = {
      id: crypto.randomUUID(), date, opening,
      name: opening ? 'Opening savings' : String(fields.get('name')).trim() || kind,
      cents: opening || kind === 'Income' ? amount : -amount,
    }
    setSaving(true)
    setError('')
    try {
      await saveEntry(owner, entry)
      setEntries(rows => [entry, ...(rows ?? [])])
      select(new Date(date + 'T12:00:00'))
      dialog.current?.close()
    } catch {
      setError('Could not confirm the save. Refresh to check your balance before retrying.')
    } finally {
      setSaving(false)
    }
  }

  if (failed) return <section role="alert">Could not load your balance. Check your connection and database setup.
    <button onClick={() => location.reload()}>Retry</button></section>
  if (!entries) return <small>Loading balance…</small>
  if (!entries.some(e => e.opening)) return <section className="account">
    <h2>How much have you saved so far?</h2>
    <form onSubmit={event => save(event, true)}>
      <label>Opening balance (USD)<input name="amount" type="number" required min="0"
        max="999999999.99" step="0.01" placeholder="0.00" /></label>
      <small>Enter 0 to start fresh. Savings are separate from monthly income.</small>
      {error && <small role="alert">{error}</small>}
      <button disabled={saving}>{saving ? 'Saving…' : 'Continue'}</button>
    </form>
  </section>
  const selected = key(day)
  const week = Array.from({ length: 7 }, (_, i) => shift(day, i - day.getDay()))
  const monthly = entries.filter(e => !e.opening && e.date.startsWith(selected.slice(0, 7)))
  const sum = (items: Entry[]) => items.reduce((total, e) => total + e.cents, 0)
  const income = sum(monthly.filter(e => e.cents > 0))
  const expenses = income - sum(monthly)
  const visible = all ? [...entries].sort((a,b) => b.date.localeCompare(a.date))
    : entries.filter(e => e.date === selected)

  function select(date: Date) {
    setDay(date)
    setAll(false)
  }

  return <>

      <section aria-label="Calendar">
        <header>
          <button aria-label="Previous week" onClick={() => select(shift(day,-7))}><Icon name="left" /></button>
          <h2>{day.toLocaleString('en-US', { month: 'long', year: 'numeric' })}</h2>
          <button aria-label="Next week" onClick={() => select(shift(day,7))}><Icon name="right" /></button>
        </header>
        <div className="week">
          {week.map(date => {
            const value = key(date)
            const items = entries.filter(e => e.date === value)
            return <button key={value} aria-pressed={value === selected} aria-label={date.toDateString()}
              onClick={() => select(date)}>
              {date.toLocaleString('en-US', { weekday: 'short' })}
              <strong>{date.getDate()}</strong>
              <span className="dots">
                {items.some(e => e.cents > 0) && <i />}
                {items.some(e => e.cents < 0) && <i className="expense" />}
              </span>
            </button>
          })}
        </div>
      </section>

      <section className="balance">
        <h2>Total balance</h2>
        <div className="amount">{money(sum(entries))}</div>
        <div className="pair">
          <div><span><Icon name="in" /> Income</span><b>{money(income)}</b></div>
          <div><span><Icon name="out" /> Expenses</span><b>{money(expenses)}</b></div>
        </div>
        <small>{day.toLocaleString('en-US', { month: 'long' })} totals</small>
      </section>

      <div className="pair actions">
        {(['Income','Expense'] as const).map(type =>
          <button key={type} onClick={() => {
            setKind(type)
            setError('')
            dialog.current?.showModal()
          }}><Icon name={type} /> Add {type.toLowerCase()}</button>)}
      </div>

      <section className="history">
        <header><h2>Transactions</h2>
          <select aria-label="Transaction period" value={all ? 'all' : 'day'}
            onChange={e => setAll(e.target.value === 'all')}>
            <option value="day">{selected === key(new Date()) ? 'Today' : day.toLocaleDateString('en-US',{month:'short',day:'numeric'})}</option>
            <option value="all">All dates</option>
          </select>
        </header>
        {!visible.length && <p><Icon name="receipt" />{all || !entries.length ? 'No transactions yet' : 'No transactions on this day'}</p>}
        {visible.map(e => <div className="entry" key={e.id}>
          <Icon name={e.cents > 0 ? 'in' : 'out'} />
          <div>{e.name}{all && <small>{e.date}</small>}</div>
          <b>{e.cents > 0 && '+'}{money(e.cents)}</b>
        </div>)}
      </section>

      <dialog ref={dialog} aria-labelledby="title" onCancel={e => saving && e.preventDefault()} onClose={e => e.currentTarget.querySelector('form')?.reset()}>
        <header><h2 id="title">Add {kind.toLowerCase()}</h2>
          <button disabled={saving} aria-label="Close" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </header>
        <form onSubmit={event => save(event, false)}>
          <label>Amount (USD)<input name="amount" required type="number" min="0.01" max="999999999.99" step="0.01" placeholder="0.00" /></label>
          <label>Description<input name="name" maxLength={80} placeholder="Optional" /></label>
          <label>Date<input key={selected} name="date" type="date" required defaultValue={selected} /></label>
          {error && <small role="alert">{error}</small>}
          <button disabled={saving} className={kind}>{saving ? 'Saving…' : 'Save ' + kind.toLowerCase()}</button>
        </form>
      </dialog>
  </>
}
