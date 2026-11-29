import { useMemo, useState } from 'react'
import { localDate, parseDate } from '../stats'

const COLORS = {
  push: 'var(--push)',
  pull: 'var(--pull)',
  legs: 'var(--legs)',
  mixed: 'var(--accent)',
}

function Dumbbell({ color }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
    </svg>
  )
}

const pad = (n) => String(n).padStart(2, '0')

export default function Calendar({ sets, exercises, today = localDate() }) {
  const [offset, setOffset] = useState(0) // 0 = this month, -1 = last month...
  const [selected, setSelected] = useState(null)

  const exMap = useMemo(() => Object.fromEntries(exercises.map((e) => [e.id, e])), [exercises])
  const byDate = useMemo(() => {
    const m = {}
    for (const s of sets) (m[s.date] ||= []).push(s)
    return m
  }, [sets])

  const base = parseDate(today)
  base.setDate(1)
  base.setMonth(base.getMonth() + offset)
  const year = base.getFullYear()
  const month = base.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = [
    ...Array(base.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  const key = (d) => `${year}-${pad(month + 1)}-${pad(d)}`
  const workouts = cells.filter((d) => d && byDate[key(d)]).length

  function go(delta) {
    setSelected(null)
    setOffset((o) => o + delta)
  }

  const detail = selected ? byDate[selected] : null

  return (
    <section className="card">
      <div className="cal-head">
        <button className="nav" onClick={() => go(-1)} aria-label="Previous month">
          ‹
        </button>
        <div className="cal-title">
          <h2>{base.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <small className="muted">
            {workouts} workout{workouts === 1 ? '' : 's'}
          </small>
        </div>
        <button className="nav" onClick={() => go(1)} disabled={offset >= 0} aria-label="Next month">
          ›
        </button>
      </div>

      <div className="cal-grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} className="dow">
            {d}
          </div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />
          const k = key(d)
          const day = byDate[k]
          let category = 'mixed'
          if (day) {
            const cats = new Set(day.map((s) => exMap[s.exercise_id]?.category))
            const [kind] = cats
            if (cats.size === 1 && Object.hasOwn(COLORS, kind)) category = kind
          }
          return (
            <button
              key={i}
              disabled={!day}
              aria-current={k === today ? 'date' : undefined}
              aria-pressed={day ? k === selected : undefined}
              aria-label={`${new Date(year, month, d).toLocaleDateString(undefined, {
                month: 'long', day: 'numeric',
              })}${day ? `, ${category} workout` : ''}`}
              onClick={() => setSelected(selected === k ? null : k)}
              className={
                'day' + (day ? ' has' : '') + (k === today ? ' today' : '') + (k === selected ? ' selected' : '')
              }
            >
              <span>{d}</span>
              {day && <Dumbbell color={COLORS[category]} />}
            </button>
          )
        })}
      </div>

      <div className="legend">
        <span><i style={{ background: COLORS.push }} /> Push</span>
        <span><i style={{ background: COLORS.pull }} /> Pull</span>
        <span><i style={{ background: COLORS.legs }} /> Legs</span>
        <span><i style={{ background: COLORS.mixed }} /> Mixed</span>
      </div>

      {detail && (
        <ul className="day-detail" aria-label={`Sets on ${parseDate(selected).toLocaleDateString()}`}>
          {detail.map((s) => (
            <li key={s.id}>
              <span>{exMap[s.exercise_id]?.name ?? 'Unknown'}</span>
              <strong>
                {s.weight} lb × {s.reps}
              </strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
