import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { libraryChanges, libraryFromRows, libraryImport, type LibraryRow } from '../../lib/library-sync'
import type { Library } from '../../lib/storage'
import { fetchLibraryRows, saveLibraryRows, supabase } from '../../lib/supabase'

const emptyLibrary: Library = { logs: [], watchlist: [] }

export function useAccount() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(!supabase)
  const [recoveringPassword, setRecoveringPassword] = useState(false)
  const userId = session?.user.id
  const activeUser = useRef(userId)
  activeUser.current = userId

  const rows = useRef<{ userId: string; value: Map<string, LibraryRow> } | null>(null)
  const [snapshot, setSnapshot] = useState<{ userId: string; library: Library } | null>(null)
  const [sync, setSync] = useState<{ userId: string; status: 'loading' | 'ready' | 'error' } | null>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())

  function enqueue<T>(task: () => Promise<T>) {
    const result = queue.current.then(task)
    queue.current = result.then(() => {}, () => {})
    return result
  }

  const publish = useCallback((owner: string, value: Map<string, LibraryRow>) => {
    if (activeUser.current !== owner) return
    rows.current = { userId: owner, value }
    setSnapshot({ userId: owner, library: libraryFromRows(value.values()) })
    setSync({ userId: owner, status: 'ready' })
  }, [])

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setAuthReady(true)
      if (event === 'PASSWORD_RECOVERY' && next) setRecoveringPassword(true)
      if (event === 'SIGNED_OUT') setRecoveringPassword(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) {
      rows.current = null
      setSnapshot(null)
      setSync(null)
      return
    }
    const controller = new AbortController()
    const owner = userId
    let queued = false
    function refresh() {
      if (queued || document.visibilityState === 'hidden') return
      queued = true
      void enqueue(async () => {
        if (controller.signal.aborted) return
        try {
          publish(owner, await fetchLibraryRows(owner, controller.signal))
        } catch {
          if (!controller.signal.aborted && activeUser.current === owner) {
            setSync({ userId: owner, status: 'error' })
          }
        }
      }).finally(() => { queued = false })
    }

    refresh()
    const timer = window.setInterval(refresh, 45000)
    window.addEventListener('focus', refresh)
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [userId, publish])

  function currentRows() {
    const current = rows.current
    if (!userId || activeUser.current !== userId || !current || current.userId !== userId) {
      throw new Error('Your synced library is unavailable. Wait for it to load and try again.')
    }
    return current
  }

  function updateLibrary(update: (library: Library) => Library) {
    return enqueue(async () => {
      const current = currentRows()
      const before = libraryFromRows(current.value.values())
      const changed = libraryChanges(before, update(before))
      try {
        const saved = await saveLibraryRows(current.userId, changed)
        const updated = new Map(current.value)
        for (const row of saved) updated.set(row.entry_key, row)
        publish(current.userId, updated)
      } catch {
        throw new Error('Couldn’t confirm the save. Check your connection and try again.')
      }
    })
  }

  function importLibrary(guest: Library) {
    return enqueue(async () => {
      const current = currentRows()
      const imported = libraryImport(guest, current.value)
      const updated = new Map(current.value)
      let count = 0
      for (let index = 0; index < imported.length; index += 100) {
        currentRows()
        const saved = await saveLibraryRows(current.userId, imported.slice(index, index + 100), true)
        for (const row of saved) updated.set(row.entry_key, row)
        count += saved.length
        publish(current.userId, updated)
      }
      return count
    })
  }

  return {
    enabled: Boolean(supabase),
    authReady,
    session,
    recoveringPassword,
    finishPasswordRecovery: () => setRecoveringPassword(false),
    library: snapshot && snapshot.userId === userId ? snapshot.library : emptyLibrary,
    libraryReady: Boolean(snapshot && snapshot.userId === userId),
    syncStatus: sync?.userId === userId ? (sync?.status ?? 'loading') : 'loading',
    updateLibrary,
    importLibrary,
  }
}
