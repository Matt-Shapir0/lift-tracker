import { useMemo, useState } from 'react'
import { supabase } from '../supabase'
import { latestSet, localDate } from '../stats'

function hint(ex, set) {
  if (!set) return `First time logging this. Target ${ex.min_reps}–${ex.max_reps} reps.`
  if (set.reps >= ex.max_reps) return `Top of the range (${ex.max_reps}) hit. Go up in weight!`
  if (set.reps < ex.min_reps) return `Under ${ex.min_reps} reps. Consider dropping the weight.`
  return `Aim for ${ex.max_reps} reps, then go up in weight.`
}

function Stepper({ label, value, onChange, step, unit }) {
  const bump = (d) => {
    const n = parseFloat(value) || 0
    onChange(String(Math.max(0, +(n + d).toFixed(2))))
  }
  return (
    <div className="field">
      <label>
        {label} {unit && <span className="muted">({unit})</span>}
      </label>
      <div className="stepper">
        <button type="button" onClick={() => bump(-step)}>
          −
        </button>
        <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => bump(step)}>
          +
        </button>
      </div>
    </div>
  )
}

export default function LogExercise({ exercises, sets, onSaved }) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState('all')
  const [selected, setSelected] = useState(null)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const muscles = useMemo(() => [...new Set(exercises.map((e) => e.muscle))].sort(), [exercises])

  // most recently trained exercises float to the top
  const recent = useMemo(() => {
    const m = {}
    for (const s of sets) {
      const k = s.date + s.created_at
      if (!m[s.exercise_id] || k > m[s.exercise_id]) m[s.exercise_id] = k
    }
    return m
  }, [sets])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises
      .filter(
        (e) =>
          (muscle === 'all' || e.muscle === muscle) &&
          (!q || e.name.toLowerCase().includes(q) || e.muscle.toLowerCase().includes(q))
      )
      .sort(
        (a, b) =>
          (recent[b.id] || '').localeCompare(recent[a.id] || '') || a.name.localeCompare(b.name)
      )
  }, [exercises, query, muscle, recent])

  const last = selected ? latestSet(sets, selected.id) : null

  function pick(ex) {
    const prev = latestSet(sets, ex.id)
    setSelected(ex)
    setWeight(prev ? String(prev.weight) : '')
    setReps(prev ? String(prev.reps) : '')
    setError(null)
  }

  async function submit(e) {
    e.preventDefault()
    const w = parseFloat(weight)
    const r = parseInt(reps, 10)
    if (isNaN(w) || w < 0 || !r || r < 1) return setError('Enter a weight and a rep count.')

    setSaving(true)
    setError(null)
    const { data, error } = await supabase
      .from('sets')
      .insert({ exercise_id: selected.id, weight: w, reps: r, date: localDate() })
      .select()
      .single()
    setSaving(false)
    if (error) return setError(error.message)
    onSaved(data, selected)
  }

  // ---------- Step 1: pick an exercise ----------
  if (!selected) {
    return (
      <div className="log">
        <input
          className="search"
          placeholder="Search exercise or muscle…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="chips">
          {['all', ...muscles].map((m) => (
            <button
              key={m}
              className={'chip' + (muscle === m ? ' active' : '')}
              onClick={() => setMuscle(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <ul className="results">
          {results.map((ex) => (
            <li key={ex.id}>
              <button onClick={() => pick(ex)}>
                <span>{ex.name}</span>
                <small className="muted">
                  {ex.muscle} · {ex.min_reps}–{ex.max_reps}
                </small>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="muted empty">No matches</li>}
        </ul>
      </div>
    )
  }

  // ---------- Step 2: weight, reps, submit ----------
  return (
    <div className="log">
      <div className="selected">
        <div>
          <h2>{selected.name}</h2>
          <small className="muted">
            {selected.muscle} · range {selected.min_reps}–{selected.max_reps} reps
          </small>
        </div>
        <button className="link" onClick={() => setSelected(null)}>
          Change
        </button>
      </div>

      <p className="last">
        {last ? (
          <>
            Last: <strong>{last.weight} lb × {last.reps}</strong> on {last.date}
          </>
        ) : (
          'No previous sets'
        )}
        <br />
        <span className="hint">{hint(selected, last)}</span>
      </p>

      <form onSubmit={submit}>
        <Stepper label="Weight" unit="lb" value={weight} onChange={setWeight} step={2.5} />
        <Stepper label="Reps" value={reps} onChange={setReps} step={1} />
        <button className="primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Log set'}
        </button>
      </form>

      {error && <p className="msg error">{error}</p>}
    </div>
  )
}