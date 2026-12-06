import { Rng, hashStr } from './rng'
import type { CategoryId } from './types'
import { CATEGORY_IDS } from './categories'
import { type State } from '../store/state'
import { GEN_BY_ID } from './generators'
import { availableGens, dueReviews, practiceDifficulty } from './progression'

export interface DailyDef {
  id: string
  name: string
  blurb: string
  cats: CategoryId[]
  count: number
}

export const DAILIES: DailyDef[] = [
  { id: 'brain', name: 'Daily Brain Challenge', blurb: 'A balanced warm-up across skills. Brings back exercise types you recently got wrong.', cats: CATEGORY_IDS, count: 5 },
  { id: 'memory', name: 'Daily Memory Challenge', blurb: 'Spans, patterns and recall at your current memory level.', cats: ['memory'], count: 4 },
  { id: 'pattern', name: 'Daily Pattern Challenge', blurb: 'Sequences, matrices and rule discovery.', cats: ['pattern'], count: 4 },
  { id: 'logic', name: 'Daily Logic Challenge', blurb: 'Deduction, conditionals and puzzles with one provable answer.', cats: ['logic'], count: 4 },
  { id: 'mixed', name: 'Daily Mixed Challenge', blurb: 'Maths, spatial, speed, attention, verbal and lateral thinking in one set.', cats: ['math', 'spatial', 'speed', 'attention', 'verbal', 'lateral'], count: 6 },
]

export interface SessionItem {
  gen: string
  d: number
  review?: boolean
  isNew?: boolean
}

/** Pick `count` exercise types from the given categories, spreading across categories and avoiding repeats. */
export function pickItems(s: State, cats: CategoryId[], count: number, rng: Rng, withReview: boolean): SessionItem[] {
  const items: SessionItem[] = []
  const used = new Set<string>()
  if (withReview) {
    for (const r of dueReviews(s).filter((x) => GEN_BY_ID[x.gen] && cats.includes(GEN_BY_ID[x.gen].category)).slice(0, 2)) {
      items.push({ gen: r.gen, d: r.d, review: true })
      used.add(r.gen)
    }
  }
  const order = rng.shuffle(cats)
  let i = 0
  let guard = 0
  let empty = 0
  while (items.length < count && guard++ < 200) {
    const cat = order[i++ % order.length]
    const pool = availableGens(s, cat).filter((g) => !used.has(g.id))
    if (!pool.length) {
      // Early on only a few types are open: once every category is exhausted, allow repeats (fresh items each time).
      if (++empty >= order.length) { used.clear(); empty = 0 }
      continue
    }
    empty = 0
    // Lean towards exercise types the user has practised least.
    const sorted = rng.shuffle(pool).sort((a, b) => (s.gen[a.id]?.done ?? 0) - (s.gen[b.id]?.done ?? 0))
    const g = rng.chance(0.5) ? sorted[0] : rng.pick(pool)
    used.add(g.id)
    items.push({ gen: g.id, d: practiceDifficulty(s, g.id, rng.int(-1, 1)) })
  }
  return rng.shuffle(items)
}

/** The same calendar day always yields the same mix of exercise types; the exercises themselves are fresh. */
export function dailyItems(s: State, def: DailyDef, day: string): SessionItem[] {
  return pickItems(s, def.cats, def.count, new Rng(hashStr(day + ':' + def.id)), def.id === 'brain')
}
