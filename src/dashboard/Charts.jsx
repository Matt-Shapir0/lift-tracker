import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { weeklyCounts } from '../stats'
import { RECENT_WEEKS, STRENGTH_CATEGORIES, strengthProgress } from './strengthProgress'

const LABELS = { push: 'Push', pull: 'Pull', legs: 'Legs' }
const AXIS = { fill: 'var(--muted)', fontSize: 11 }
const TOOLTIP = { background: 'var(--card-2)', border: '1px solid var(--border)', borderRadius: 10 }
const CHANGE = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' })
const formatChange = (change) => CHANGE.format(change / 100)
const axisDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const axisMonth = new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export function StrengthProgress({ exercises, sets, today }) {
  const [recent, setRecent] = useState(false)
  const [selected, setSelected] = useState(null)
  const { data, lifts, domain } = useMemo(() => strengthProgress(exercises, sets, today, recent), [exercises, sets, today, recent])
  const latest = data.at(-1)
  const active = latest?.[selected] != null ? selected : null
  const dateFormat = domain && domain[1] - domain[0] >= 365 * 86400000 ? axisMonth : axisDate

  return (
    <section className="card strength-card" aria-labelledby="strength-title">
      <div className="chart-head">
        <h2 id="strength-title">Strength progress</h2>
        <div className="seg" role="group" aria-label="Progress date range">
          <button type="button" aria-pressed={!recent} onClick={() => setRecent(false)}>All time</button>
          <button type="button" aria-pressed={recent} onClick={() => setRecent(true)}>{RECENT_WEEKS} weeks</button>
        </div>
      </div>
      <p className="muted card-caption">Average change in estimated one-rep max</p>
      {!latest ? (
        <p className="muted chart-empty">{recent ? 'No weighted sets in the last 8 weeks.' : 'Log a weighted set to start tracking strength.'}</p>
      ) : (
        <>
          <div className="strength-legend" role="group" aria-label="Highlight a training category">
            {STRENGTH_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={`strength-tag ${category}`}
                disabled={latest[category] == null}
                aria-pressed={active === category}
                onClick={() => setSelected(active === category ? null : category)}
              >
                <span>{LABELS[category]}</span>
                <strong>{latest[category] == null ? '–' : formatChange(latest[category])}</strong>
              </button>
            ))}
          </div>
          <div className="strength-plot">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={data} margin={{ top: 9, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis type="number" dataKey="date" domain={domain} scale="time" tickFormatter={dateFormat.format} tick={AXIS} tickLine={false} axisLine={false} tickCount={4} minTickGap={20} />
                <YAxis tickFormatter={formatChange} tick={AXIS} tickLine={false} axisLine={false} width={47} tickCount={4} domain={[(min) => Math.min(Math.floor(min / 5) * 5, 0), (max) => Math.max(Math.ceil(max / 5) * 5, 5)]} />
                <ReferenceLine y={0} stroke="var(--muted)" strokeDasharray="4 4" />
                <Tooltip contentStyle={TOOLTIP} labelStyle={{ color: 'var(--text)' }} labelFormatter={(date) => `Week of ${fullDate.format(date)}`} formatter={formatChange} />
                {STRENGTH_CATEGORIES.map((category) => (
                  <Line
                    key={category}
                    type="linear"
                    name={LABELS[category]}
                    dataKey={category}
                    stroke={`var(--${category})`}
                    strokeWidth={2.5}
                    strokeOpacity={active && active !== category ? 0.27 : 1}
                    dot={({ cx, cy, index }) => index === data.length - 1 && Number.isFinite(cx) && Number.isFinite(cy) ? (
                      <circle cx={cx} cy={cy} r={3.5} fill={`var(--${category})`} opacity={active && active !== category ? 0.27 : 1} />
                    ) : null}
                    activeDot={{ r: 4 }}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {active && (
            <ul className="lift-breakdown" aria-label={`${LABELS[active]} lifts`}>
              {lifts.filter(({ exercise }) => exercise.category === active).map(({ exercise, change }) => (
                <li key={exercise.id}><span>{exercise.name}</span><strong>{formatChange(change)}</strong></li>
              ))}
            </ul>
          )}
          <details className="chart-method">
            <summary>How progress is calculated</summary>
            <p>Each weighted lift starts at 0% in its first week in view. The chart averages each lift’s percentage change from that baseline, using its best estimate each week and carrying it forward until the next workout.</p>
          </details>
        </>
      )}
    </section>
  )
}

export function WeeklyFrequency({ sets, today }) {
  const data = useMemo(() => weeklyCounts(sets, RECENT_WEEKS, today), [sets, today])
  return (
    <section className="card" aria-labelledby="weekly-title">
      <header>
        <h2 id="weekly-title">Workouts per week</h2>
        <p className="muted card-caption">Days with a logged set · Weeks start Monday</p>
      </header>
      <ol className="week-bars">
        {data.map(({ week, workouts }) => (
          <li key={week} aria-label={`Week of ${week}, ${workouts} ${workouts === 1 ? 'workout' : 'workouts'}`}>
            <strong>{workouts}</strong>
            <span className="week-bar-track" aria-hidden="true"><span style={{ height: `${workouts / 7 * 100}%` }} /></span>
            <span>{week}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
