import { addDays, e1rm, weekStart } from '../stats.js'

export const STRENGTH_CATEGORIES = ['push', 'pull', 'legs']
export const RECENT_WEEKS = 8

export function strengthProgress(exercises, sets, today, recent) {
  const currentWeek = weekStart(today)
  const start = recent ? addDays(currentWeek, -7 * (RECENT_WEEKS - 1)) : null
  const catalog = new Map(exercises.filter(({ category }) => STRENGTH_CATEGORIES.includes(category))
    .map((exercise) => [String(exercise.id), exercise]))
  const byWeek = new Map()
  const weekByDate = new Map()

  for (const set of sets) {
    const id = String(set.exercise_id)
    if (!catalog.has(id) || set.date > today || (start && set.date < start)) continue
    const estimate = e1rm(Number(set.weight), Number(set.reps))
    if (!Number.isFinite(estimate) || estimate <= 0) continue

    if (!weekByDate.has(set.date)) weekByDate.set(set.date, weekStart(set.date))
    const week = weekByDate.get(set.date)
    if (!byWeek.has(week)) byWeek.set(week, new Map())
    const bests = byWeek.get(week)
    bests.set(id, Math.max(bests.get(id) ?? 0, estimate))
  }

  const groups = Object.fromEntries(STRENGTH_CATEGORIES.map((category) => [category, { total: 0, count: 0 }]))
  const lifts = new Map()
  const weeks = [...byWeek.keys()].sort()
  const first = start ?? weeks[0]
  const data = weeks.map((week) => {
    for (const [id, best] of byWeek.get(week)) {
      const exercise = catalog.get(id)
      const group = groups[exercise.category]
      const previous = lifts.get(id)
      const baseline = previous?.baseline ?? best
      const change = (best / baseline - 1) * 100
      group.total += change - (previous?.change ?? 0)
      if (!previous) group.count++
      lifts.set(id, { exercise, baseline, change })
    }
    return Object.fromEntries([
      ['date', Date.parse(week)],
      ...STRENGTH_CATEGORIES.map((category) => {
        const { total, count } = groups[category]
        return [category, count ? total / count : null]
      }),
    ])
  })

  return {
    data,
    lifts: [...lifts.values()].sort((a, b) => a.exercise.name.localeCompare(b.exercise.name)),
    domain: first ? [Date.parse(first), Date.parse(first === currentWeek ? addDays(currentWeek, 7) : currentWeek)] : null,
  }
}
