import { createClient } from '@supabase/supabase-js'
import type { LibraryRow } from './library-sync'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

const hostedProject = new RegExp('^https://[a-z0-9-]+[.]supabase[.]co/?$', 'i')

export const supabase = url && key?.startsWith('sb_publishable_') && hostedProject.test(url)
  ? createClient(url, key, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true } })
  : null

const pageSize = 250

export async function fetchLibraryRows(userId: string, signal: AbortSignal) {
  const rows = new Map<string, LibraryRow>()
  if (!supabase) throw new Error('Account sync is unavailable.')
  let cursor = ''
  for (;;) {
    const { data, error } = await supabase.from('library_items').select('entry_key,payload')
      .eq('user_id', userId).gt('entry_key', cursor).order('entry_key').limit(pageSize).abortSignal(signal)
    if (error) throw error
    const page = data as LibraryRow[]
    for (const row of page) rows.set(row.entry_key, row)
    if (page.length < pageSize) return rows
    cursor = page[page.length - 1].entry_key
  }
}

export async function saveLibraryRows(userId: string, rows: LibraryRow[], importing = false) {
  if (!supabase) throw new Error('Account sync is unavailable.')
  if (!rows.length) return []
  const { data, error } = await supabase.from('library_items')
    .upsert(rows.map((row) => ({ ...row, user_id: userId })), {
      onConflict: 'user_id,entry_key', ignoreDuplicates: importing,
    }).select('entry_key,payload')
  if (error) throw error
  return data as LibraryRow[]
}
