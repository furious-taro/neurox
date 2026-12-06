import { Rng, range } from './rng'
import { CATEGORY_IDS } from './categories'
import { GENERATORS, GEN_BY_ID } from './generators'
import type { CategoryId } from './types'

export interface Tier {
  n: number
  from: number
  to: number
  name: string
  blurb: string
}

export const TIERS: Tier[] = [
  { n: 1, from: 1, to: 10, name: 'Foundation', blurb: 'Learn the basic exercise types: simple patterns, short memory spans and one-step logic.' },
  { n: 2, from: 11, to: 20, name: 'Developing', blurb: 'Longer sequences, bigger memory loads and reasoning that takes two steps.' },
  { n: 3, from: 21, to: 30, name: 'Intermediate', blurb: 'Layered patterns, 3D spatial reasoning and working-memory tasks.' },
  { n: 4, from: 31, to: 40, name: 'Advanced', blurb: 'Harder abstract reasoning and mathematical challenges with misleading options.' },
  { n: 5, from: 41, to: 50, name: 'Expert', blurb: 'Multi-step problems that combine several cognitive skills.' },
  { n: 6, from: 51, to: 60, name: 'Elite', blurb: 'Several rules operate at once; distractors are deliberately close.' },
  { n: 7, from: 61, to: 70, name: 'Master', blurb: 'Demanding memory loads, complex visualisation and chained deductions.' },
  { n: 8, from: 71, to: 80, name: 'Genius Challenges', blurb: 'Very hard abstract and logical problems with little redundancy.' },
  { n: 9, from: 81, to: 90, name: 'Grandmaster', blurb: 'Dense exercises that draw on every skill you have built.' },
  { n: 10, from: 91, to: 100, name: 'NEUROX Elite', blurb: 'The top of the scale. Exceptional accuracy under pressure is required.' },
]

export const MAX_LEVEL = 100
export const tierOfLevel = (level: number) => TIERS[Math.min(9, Math.floor((level - 1) / 10))]

export interface LevelItem {
  gen: string
  d: number
  /** True when this level is the first appearance of the exercise type. */
  isNew?: boolean
}
export interface LevelSpec {
  level: number
  tier: Tier
  /** Every tenth level is a longer mastery exam covering all nine skills. */
  exam: boolean
  items: LevelItem[]
}

/**
 * The composition of each level is fixed (same exercise types for everyone), but the
 * exercises themselves are generated fresh on every attempt.
 */
export function levelSpec(level: number): LevelSpec {
  const rng = new Rng(level * 7919 + 13)
  const exam = level % 10 === 0
  const count = exam ? 10 : level <= 20 ? 6 : level <= 50 ? 7 : 8
  const cats: CategoryId[] = range(count).map((i) => CATEGORY_IDS[(level * 2 + i) % CATEGORY_IDS.length])
  const used = new Set<string>()
  const items: LevelItem[] = []
  // Exercise types that debut at this level are always included.
  const debut = GENERATORS.filter((g) => g.minLevel === level && level > 1)
  for (const cat of cats) {
    const pool = GENERATORS.filter((g) => g.category === cat && g.minLevel <= level && !used.has(g.id))
    if (!pool.length) continue
    const fresh = debut.find((g) => g.category === cat && !used.has(g.id))
    // Favour recently introduced types so the mix keeps moving forward, but keep earlier ones in rotation.
    const recent = pool.filter((g) => g.minLevel > level - 12)
    const g = fresh ?? (recent.length && rng.chance(0.45) ? rng.pick(recent) : rng.pick(pool))
    used.add(g.id)
    items.push({ gen: g.id, d: level, isNew: g.minLevel === level && level > 1 })
  }
  for (const g of debut) {
    if (used.has(g.id)) continue
    const idx = items.map((it, i) => (it.isNew ? -1 : i)).filter((i) => i >= 0).pop()
    if (idx === undefined) break
    used.add(g.id)
    items[idx] = { gen: g.id, d: level, isNew: true }
  }
  return { level, tier: tierOfLevel(level), exam, items: rng.shuffle(items) }
}

export const levelSkills = (spec: LevelSpec) => spec.items.map((i) => GEN_BY_ID[i.gen].name)
