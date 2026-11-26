// A day counts as a "workout" if at least this many sets were logged
export const MIN_SETS_PER_WORKOUT = 1

// ---------- dates (all strings are local YYYY-MM-DD) ----------
export const localDate = (d = new Date()) => d.toLocaleDateString('en-CA')

export const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (s, n) => {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return localDate(d)
}

export const shortDate = (s) =>
  parseDate(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

const cmp = (a, b) =>
  a.date === b.date ? a.created_at.localeCompare(b.created_at) : a.date.localeCompare(b.date)

// Epley estimated 1RM
export const e1rm = (w, r) => (r <= 1 ? w : w * (1 + r / 30))

// ---------- sets ----------
export function latestSet(sets, exerciseId) {
  let best = null
  for (const s of sets) {
    if (s.exercise_id === exerciseId && (!best || cmp(s, best) > 0)) best = s
  }
  return best
}

export function workoutDays(sets) {
  const counts = {}
  for (const s of sets) counts[s.date] = (counts[s.date] || 0) + 1
  return Object.keys(counts).filter((d) => counts[d] >= MIN_SETS_PER_WORKOUT)
}

// ---------- KPIs ----------
export function workoutsLast7(sets) {
  const today = localDate()
  const start = addDays(today, -6)
  return workoutDays(sets).filter((d) => d >= start && d <= today).length
}

export function exercisesThisMonth(sets) {
  const month = localDate().slice(0, 7)
  return new Set(sets.filter((s) => s.date.startsWith(month)).map((s) => s.exercise_id)).size
}

// Most recent time a weight beat that exercise's previous best weight
export function latestJump(sets) {
  const byEx = {}
  for (const s of sets) (byEx[s.exercise_id] ||= []).push(s)

  let best = null
  for (const [id, list] of Object.entries(byEx)) {
    list.sort(cmp)
    let max = list[0].weight
    for (const s of list.slice(1)) {
      if (s.weight > max) {
        const jump = { exercise_id: id, date: s.date, created_at: s.created_at, from: max, to: s.weight }
        if (!best || cmp(jump, best) > 0) best = jump
        max = s.weight
      }
    }
  }
  return best
}

// ---------- range logic ----------
export function rangeStatus(exercises, sets) {
  const up = []
  const down = []
  for (const ex of exercises) {
    const set = latestSet(sets, ex.id)
    if (!set) continue
    if (set.reps >= ex.max_reps) up.push({ ex, set })
    else if (set.reps < ex.min_reps) down.push({ ex, set })
  }
  const byRecent = (a, b) => cmp(b.set, a.set)
  return { up: up.sort(byRecent), down: down.sort(byRecent) }
}

// ---------- weekly frequency (weeks start Monday) ----------
const weekStart = (s) => {
  const d = parseDate(s)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return localDate(d)
}

export function weeklyCounts(sets, n = 8) {
  const thisWeek = weekStart(localDate())
  const weeks = Array.from({ length: n }, (_, i) => addDays(thisWeek, -7 * (n - 1 - i)))
  const counts = Object.fromEntries(weeks.map((w) => [w, 0]))
  for (const d of workoutDays(sets)) {
    const w = weekStart(d)
    if (w in counts) counts[w]++
  }
  return weeks.map((w) => ({ week: `${+w.slice(5, 7)}/${+w.slice(8)}`, workouts: counts[w] }))
}