import { Rng, clamp } from '../rng'
import type { CategoryId, Exercise, Generator } from '../types'
import { patternGenerators } from './pattern'
import { memoryGenerators } from './memory'
import { logicGenerators } from './logic'
import { mathGenerators } from './math'
import { spatialGenerators } from './spatial'
import { speedGenerators } from './speed'
import { attentionGenerators } from './attention'
import { verbalGenerators } from './verbal'
import { lateralGenerators } from './lateral'

export const GENERATORS: Generator[] = [
  ...patternGenerators,
  ...memoryGenerators,
  ...logicGenerators,
  ...mathGenerators,
  ...spatialGenerators,
  ...speedGenerators,
  ...attentionGenerators,
  ...verbalGenerators,
  ...lateralGenerators,
]

export const GEN_BY_ID: Record<string, Generator> = Object.fromEntries(GENERATORS.map((g) => [g.id, g]))
export const gensOf = (cat: CategoryId) => GENERATORS.filter((g) => g.category === cat)

/**
 * Build one exercise. Generators validate their own output and throw when an item would be
 * ambiguous or malformed; we simply try again with the next seed. `avoid` lets the caller
 * reject recently seen items.
 */
export function generate(id: string, d: number, seed: number, avoid?: (signature: string) => boolean): Exercise {
  const g = GEN_BY_ID[id]
  if (!g) throw new Error(`Unknown generator: ${id}`)
  const dd = clamp(Math.round(d), 1, 100)
  let lastErr: unknown = null
  let fallback: Exercise | null = null
  for (let i = 0; i < 400; i++) {
    try {
      const draft = g.make(dd, new Rng(seed + i * 7919))
      const ex = { ...draft, gen: g.id, category: g.category, difficulty: dd } as Exercise
      if (avoid && i < 40 && avoid(ex.signature)) {
        fallback ??= ex
        continue
      }
      return ex
    } catch (e) {
      lastErr = e
    }
  }
  if (fallback) return fallback
  throw new Error(`Generator ${id} failed at difficulty ${dd}: ${String(lastErr)}`)
}
