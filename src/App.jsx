import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Login from './Login'
import Home from './dashboard/Home'
import LogSheet from './logging/LogSheet'
import LogExercise from './logging/LogExercise'

// Supabase returns max 1000 rows per request, so page through them
async function fetchAllSets() {
  const pageSize = 1000
  let all = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('sets')
      .select('id, exercise_id, reps, weight, date, created_at')
      .order('date')
      .order('created_at')
      .order('id')
      .range(from, from + pageSize - 1)
    if (error) throw error
    all = all.concat(data)
    if (data.length < pageSize) break
  }
  return all
}

async function fetchExercises() {
  const { data, error } = await supabase.from('exercises').select('*').order('name')
  if (error) throw error
  return data
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [exercises, setExercises] = useState([])
  const [sets, setSets] = useState(null) // null = still loading
  const [loadError, setLoadError] = useState(null)
  const [logging, setLogging] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id

  useEffect(() => {
    if (!userId) return
    Promise.all([fetchExercises(), fetchAllSets()])
      .then(([ex, st]) => {
        setExercises(ex)
        setSets(st)
      })
      .catch((e) => setLoadError(e.message))
  }, [userId])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  function handleSaved(row, ex) {
    setSets((prev) => [...prev, row])
    setLogging(false)
    const top = row.reps >= ex.max_reps ? ' · top of range, go up next time!' : ''
    setToast(`Saved ${ex.name}: ${row.weight} lb × ${row.reps}${top}`)
  }

  if (session === undefined) return <p className="center muted">Loading…</p>
  if (!session) return <Login />

  return (
    <div className="app">
      <main>
        {loadError && <p className="msg error">Couldn't load data: {loadError}</p>}
        <Home exercises={exercises} sets={sets} onLog={() => setLogging(true)} />
      </main>

      {logging && (
        <LogSheet onClose={() => setLogging(false)}>
          <LogExercise exercises={exercises} sets={sets} onSaved={handleSaved} />
        </LogSheet>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}