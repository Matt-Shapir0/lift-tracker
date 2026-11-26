import { useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts'
import { e1rm, rangeStatus, weeklyCounts, shortDate } from './stats'

const AXIS = { fill: '#8b93a3', fontSize: 12 }
const GRID = '#2a2f3a'
const ACCENT = '#5eead4'
const TOOLTIP = {
  contentStyle: { background: '#20242d', border: '1px solid #2a2f3a', borderRadius: 8 },
  labelStyle: { color: '#8b93a3' },
  itemStyle: { color: '#eceef2' },
}

// ---------- Next session: who's ready to go up / too heavy ----------
export function RangeStatus({ exercises, sets }) {
  const { up, down } = useMemo(() => rangeStatus(exercises, sets), [exercises, sets])
  if (!sets.length) return null

  return (
    <section className="card">
      <h2>Next session</h2>
      {up.length === 0 && down.length === 0 && (
        <p className="muted">Nothing at the top of its range yet. Keep chasing reps.</p>
      )}
      <ul className="status-list">
        {up.map(({ ex, set }) => (
          <li key={ex.id}>
            <span className="up">↑</span>
            <span className="grow">{ex.name}</span>
            <small className="muted">
              {set.weight} × {set.reps} · go up
            </small>
          </li>
        ))}
        {down.map(({ ex, set }) => (
          <li key={ex.id}>
            <span className="down">↓</span>
            <span className="grow">{ex.name}</span>
            <small className="muted">
              {set.weight} × {set.reps} · under {ex.min_reps}
            </small>
          </li>
        ))}
      </ul>
    </section>
  )
}

// ---------- One chart, pick any exercise ----------
export function ExerciseChart({ exercises, sets }) {
  const [selectedId, setSelectedId] = useState(null)
  const [mode, setMode] = useState('e1rm') // 'e1rm' | 'weight'

  // exercises you've logged, most recently trained first
  const logged = useMemo(() => {
    const recent = {}
    for (const s of sets) {
      const k = s.date + s.created_at
      if (!recent[s.exercise_id] || k > recent[s.exercise_id]) recent[s.exercise_id] = k
    }
    return exercises
      .filter((e) => recent[e.id])
      .sort((a, b) => recent[b.id].localeCompare(recent[a.id]))
  }, [exercises, sets])

  const activeId = selectedId ?? logged[0]?.id
  const active = logged.find((e) => e.id === activeId)

  const data = useMemo(() => {
    if (!activeId) return []
    const best = {}
    for (const s of sets) {
      if (s.exercise_id !== activeId) continue
      const v = mode === 'e1rm' ? e1rm(s.weight, s.reps) : s.weight
      if (best[s.date] === undefined || v > best[s.date]) best[s.date] = v
    }
    return Object.keys(best)
      .sort()
      .map((d) => ({ date: d, label: shortDate(d), value: Math.round(best[d] * 10) / 10 }))
  }, [sets, activeId, mode])

  if (!logged.length) {
    return (
      <section className="card">
        <h2>Progress</h2>
        <p className="muted">Log a set to start seeing your progress.</p>
      </section>
    )
  }

  const first = data[0]?.value
  const lastV = data[data.length - 1]?.value
  const peak = data.length ? Math.max(...data.map((d) => d.value)) : 0
  const delta = data.length > 1 ? Math.round((lastV - first) * 10) / 10 : null

  return (
    <section className="card">
      <div className="chart-head">
        <h2>{active?.name}</h2>
        <div className="seg">
          <button className={mode === 'e1rm' ? 'active' : ''} onClick={() => setMode('e1rm')}>
            Est. 1RM
          </button>
          <button className={mode === 'weight' ? 'active' : ''} onClick={() => setMode('weight')}>
            Weight
          </button>
        </div>
      </div>

      <div className="chips">
        {logged.map((e) => (
          <button
            key={e.id}
            className={'chip' + (e.id === activeId ? ' active' : '')}
            onClick={() => setSelectedId(e.id)}
          >
            {e.name}
          </button>
        ))}
      </div>

      <div className="chart">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              domain={[(min) => Math.floor(min - 5), (max) => Math.ceil(max + 5)]}
            />
            <Tooltip {...TOOLTIP} formatter={(v) => [`${v} lb`, mode === 'e1rm' ? 'Est. 1RM' : 'Weight']} />
            <Line
              type="monotone"
              dataKey="value"
              stroke={ACCENT}
              strokeWidth={2.5}
              dot={{ r: 3, fill: ACCENT }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mini-stats">
        <div>
          <small className="muted">Best</small>
          <strong>{peak} lb</strong>
        </div>
        <div>
          <small className="muted">Since first log</small>
          <strong>{delta === null ? '–' : `${delta > 0 ? '+' : ''}${delta} lb`}</strong>
        </div>
        <div>
          <small className="muted">Sessions</small>
          <strong>{data.length}</strong>
        </div>
      </div>
    </section>
  )
}

// ---------- Workouts per week ----------
export function WeeklyFrequency({ sets }) {
  const data = useMemo(() => weeklyCounts(sets, 8), [sets])
  return (
    <section className="card">
      <h2>Workouts per week</h2>
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="week" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip {...TOOLTIP} cursor={{ fill: 'rgba(255,255,255,0.04)' }} formatter={(v) => [v, 'Workouts']} />
          <Bar dataKey="workouts" fill={ACCENT} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <small className="muted">Weeks start Monday.</small>
    </section>
  )
}