import { Rng } from './rng'
import type { SessionItem } from './daily'

export interface AssessmentDef {
  id: string
  name: string
  blurb: string
  gens: string[]
}

export const ASSESSMENTS: AssessmentDef[] = [
  { id: 'pattern', name: 'Pattern Recognition', blurb: 'Matrices, sequences and rule discovery of rising difficulty.', gens: ['matrix', 'num-seq', 'shape-seq', 'grid-pattern', 'odd-one', 'function-machine', 'letter-seq'] },
  { id: 'working-memory', name: 'Working Memory', blurb: 'Spans, updating and n-back with growing load.', gens: ['digit-span', 'reverse-span', 'spatial-span', 'running-total', 'pattern-memory', 'n-back'] },
  { id: 'spatial', name: 'Spatial Reasoning', blurb: 'Rotation, folding and views from other angles.', gens: ['rotation-2d', 'piece-fit', 'projection', 'cube-net', 'rotation-3d', 'paper-fold'] },
  { id: 'logic', name: 'Logical Reasoning', blurb: 'Deduction, conditionals and constraint puzzles.', gens: ['syllogism', 'conditional', 'ordering', 'symbol-equations', 'rule-induction', 'contradiction', 'grid-logic', 'liars'] },
  { id: 'speed', name: 'Processing Speed', blurb: 'Timed comparison, coding and decision tasks.', gens: ['symbol-match', 'quick-compare', 'symbol-code', 'timed-calc', 'reaction', 'fast-odd', 'visual-scan'] },
  { id: 'verbal', name: 'Verbal Reasoning', blurb: 'Vocabulary, analogies and comprehension.', gens: ['synonym', 'analogy', 'antonym', 'odd-word', 'definition', 'relation-pair', 'reading', 'anagram'] },
]

export const ASSESSMENT_LENGTH = 12

/** Twelve items climbing from difficulty 8 to 96, cycling through the exercise types of the area. */
export function assessmentItems(def: AssessmentDef, seed: number): SessionItem[] {
  const rng = new Rng(seed)
  const order = rng.shuffle(def.gens)
  return Array.from({ length: ASSESSMENT_LENGTH }, (_, i) => ({ gen: order[i % order.length], d: 8 + i * 8 }))
}
