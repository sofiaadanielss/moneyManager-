import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const supabase = url && key ? createClient(url, key) : null

export type Entry = { id: string; date: string; name: string; cents: number; opening: boolean }

export async function loadEntries(owner: string) {
  if (!supabase) throw new Error('Missing configuration')
  const entries: Entry[] = []
  // Request the count so a server-side row limit cannot truncate the balance.
  let total: number
  do {
    const {data, count, error} = await supabase.from('money_entries')
      .select('id,date,name,cents,opening', {count: 'exact'})
      .eq('owner_id', owner).order('date', {ascending:false}).order('id')
      .range(entries.length, entries.length + 499)
    if (error || count === null) throw error
    entries.push(...data)
    total = count
    if (!data.length && entries.length < total) throw new Error('Incomplete ledger')
  } while (entries.length < total)
  return entries
}

export async function saveEntry(owner: string, entry: Entry) {
  if (!supabase) throw new Error('Missing configuration')
  const {error} = await supabase.from('money_entries').insert({...entry, owner_id:owner})
  if (error) throw error
}
