import type { Entry } from './ledger'

export const correction = 'Opening balance adjustment'

export function displayEntries(entries: Entry[]) {
  const opening = entries.find(e => e.opening)
  if (!opening) return entries
  let cents = opening.cents
  const visible = entries.filter(e => {
    if (e.opening || e.name !== correction || e.date !== opening.date) return true
    cents += e.cents
    return false
  })
  return visible.map(e => e.opening ? { ...e, cents } : e)
}
