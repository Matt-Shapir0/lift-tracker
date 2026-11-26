import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { quotes } from './quotes'
import { exercisesThisMonth, latestJump, shortDate, workoutsLast7 } from './stats'
import Calendar from './Calendar'
import { ExerciseChart, RangeStatus, WeeklyFrequency } from './Charts'

const NAME = 'Matt'

function greeting(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function Home({ exercises, sets, onLog }) {
  const [now, setNow] = useState(new Date())
  const [quote] = useState(() => quotes[Math.floor(Math.random() * quotes.length)])

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const ready = sets !== null
  const exMap = useMemo(() => Object.fromEntries(exercises.map((e) => [e.id, e])), [exercises])
  const jump = useMemo(() => (ready ? latestJump(sets) : null), [ready, sets])

  return (
    <>
      <header className="hero">
        <div className="hero-top">
          <h1>
            {greeting(now.getHours())}, {NAME}
          </h1>
          <button className="link" onClick={() => supabase.auth.signOut()}>
            Log out
          </button>
        </div>
        <p className="muted">
          {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          {' · '}
          {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
        </p>
        <p className="quote">{quote}</p>
      </header>

      <div className="kpis">
        <div className="kpi">
          <small className="muted">Workouts · last 7 days</small>
          <strong>{ready ? workoutsLast7(sets) : '–'}</strong>
        </div>
        <div className="kpi">
          <small className="muted">Exercises this month</small>
          <strong>{ready ? exercisesThisMonth(sets) : '–'}</strong>
        </div>
        <div className="kpi wide">
          <small className="muted">Latest jump</small>
          {jump ? (
            <>
              <strong className="kpi-name">{exMap[jump.exercise_id]?.name ?? 'Unknown'}</strong>
              <span className="kpi-sub">
                <span className="up">+{+(jump.to - jump.from).toFixed(2)} lb</span> · {jump.from} → {jump.to} lb ·{' '}
                {shortDate(jump.date)}
              </span>
            </>
          ) : (
            <span className="muted">{ready ? 'Beat your best weight to see a jump here' : '–'}</span>
          )}
        </div>
      </div>

      <button className="primary big" onClick={onLog} disabled={!ready || exercises.length === 0}>
        + Log set
      </button>

      {ready && (
        <>
          <Calendar sets={sets} exercises={exercises} />
          <RangeStatus sets={sets} exercises={exercises} />
          <ExerciseChart sets={sets} exercises={exercises} />
          <WeeklyFrequency sets={sets} />
        </>
      )}
      {!ready && <p className="muted center-text">Loading your history…</p>}
    </>
  )
}