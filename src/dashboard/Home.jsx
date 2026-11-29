import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { localDate, workoutsLast7 } from '../stats'
import Calendar from './Calendar'
import { StrengthProgress, WeeklyFrequency } from './Charts'

const NAME = 'Matt'

function greeting(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function Home({ exercises, sets, onLog }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const ready = sets !== null
  const today = localDate(now)

  return (
    <>
      <header className="dashboard-brand">
        <span><img src="/favicon.svg" width="30" height="30" alt="" /> Lift Tracker</span>
        <button className="link" onClick={() => supabase.auth.signOut()}>Log out</button>
      </header>

      <section className="hero" aria-labelledby="greeting">
        <div className="hero-top">
          <div>
            <h1 id="greeting">{greeting(now.getHours())}, {NAME}</h1>
            <p>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          </div>
          <div className="hero-count">
            <strong>{ready ? workoutsLast7(sets, today) : '–'}</strong>
            <small>Workouts in the last 7 days</small>
          </div>
        </div>
        <button className="primary" onClick={onLog} disabled={!ready || exercises.length === 0}>
          + Log set
        </button>
      </section>

      {ready ? (
        <>
          <Calendar sets={sets} exercises={exercises} today={today} />
          <StrengthProgress sets={sets} exercises={exercises} today={today} />
          <WeeklyFrequency sets={sets} today={today} />
        </>
      ) : <p className="muted center-text">Loading your history…</p>}
    </>
  )
}
