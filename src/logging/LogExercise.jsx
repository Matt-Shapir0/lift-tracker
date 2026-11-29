import { useMemo, useState } from 'react'
import { supabase } from '../supabase'
import { latestSet, localDate } from '../stats'
import MuscleIcon from './MuscleIcon'

const CATEGORY_ICONS = {
  push: 'M4 12 12 4M7 4h5v5',
  pull: 'M12 4 4 12m0-5v5h5',
  legs: 'M5 2.5h3L6 7l4 2.5L9 14h4',
}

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
  const [filter, setFilter] = useState(null)
  const [selected, setSelected] = useState(null)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const categories = useMemo(() => Object.keys(CATEGORY_ICONS).map((category) => {
    const matches = exercises.filter((exercise) => exercise.category === category)
    const muscles = [...new Set(matches.map((exercise) => exercise.muscle).filter(Boolean))].sort()
    return { category, muscles, hasExercises: matches.length > 0 }
  }), [exercises])
  const muscles = categories.find(({ category }) => category === filter?.category)?.muscles ?? []

  const logHistory = useMemo(() => {
    const history = new Map()
    for (const set of sets) {
      const entry = history.get(set.exercise_id) ?? { count: 0, latest: '' }
      const timestamp = set.date + (set.created_at ?? '')
      entry.count++
      if (timestamp > entry.latest) entry.latest = timestamp
      history.set(set.exercise_id, entry)
    }
    return history
  }, [sets])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises
      .filter(
        (e) =>
          (!filter || (e.category === filter.category && (!filter.muscle || e.muscle === filter.muscle))) &&
          (!q || e.name.toLowerCase().includes(q) || e.muscle?.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        const first = logHistory.get(a.id)
        const second = logHistory.get(b.id)
        return (second?.count ?? 0) - (first?.count ?? 0) ||
          (second?.latest ?? '').localeCompare(first?.latest ?? '') ||
          a.name.localeCompare(b.name)
      })
  }, [exercises, query, filter, logHistory])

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
        <div className="category-filters" role="group" aria-label="Exercise category">
          {categories.map(({ category, hasExercises }) => (
            <button
              key={category}
              type="button"
              className={`chip category-chip ${category}`}
              disabled={!hasExercises}
              aria-pressed={filter?.category === category}
              onClick={() => setFilter(filter?.category === category ? null : { category, muscle: null })}
            >
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={CATEGORY_ICONS[category]} />
              </svg>
              {category}
            </button>
          ))}
        </div>
        {filter && muscles.length > 0 && (
          <div className={`muscle-filters ${filter.category}`} role="group" aria-label="Muscle group">
            {muscles.map((muscle) => (
              <button
                type="button"
                key={muscle}
                className="chip"
                aria-pressed={filter.muscle === muscle}
                onClick={() => setFilter({ category: filter.category, muscle: filter.muscle === muscle ? null : muscle })}
              >
                <MuscleIcon muscle={muscle} />
                {muscle}
              </button>
            ))}
          </div>
        )}
        <input
          className="search"
          aria-label="Search exercise or muscle"
          placeholder="Search exercise or muscle…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ul className="results">
          {results.map((ex) => (
            <li key={ex.id}>
              <button onClick={() => pick(ex)}>
                <span className={`exercise-muscle-icon ${ex.category ?? ''}`}>
                  <MuscleIcon muscle={ex.muscle} />
                </span>
                <span className="exercise-result-text">
                  <span>{ex.name}</span>
                  <small className="muted">
                    {ex.muscle && `${ex.muscle} · `}{ex.min_reps}–{ex.max_reps}
                  </small>
                </span>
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
