import type { CategoryId } from './types'

export interface CategoryInfo {
  id: CategoryId
  name: string
  short: string
  blurb: string
  /** Accent colour used for this category in charts and cards. */
  color: string
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'pattern', name: 'Pattern Recognition', short: 'Pattern', blurb: 'Spot rules, relationships and sequences in numbers, shapes and grids.', color: '#5b8cff' },
  { id: 'memory', name: 'Memory Training', short: 'Memory', blurb: 'Hold, update and recall digits, words, positions and objects.', color: '#8b5cf6' },
  { id: 'logic', name: 'Logical Reasoning', short: 'Logic', blurb: 'Deduce what must be true, test rules and expose contradictions.', color: '#22d3ee' },
  { id: 'math', name: 'Mathematical Intelligence', short: 'Maths', blurb: 'Calculate, estimate and reason with numbers in your head.', color: '#f5a524' },
  { id: 'spatial', name: 'Spatial Intelligence', short: 'Spatial', blurb: 'Rotate, fold and view objects from new angles in your mind.', color: '#2dd4bf' },
  { id: 'speed', name: 'Processing Speed', short: 'Speed', blurb: 'Decide quickly and accurately under time pressure.', color: '#f0527a' },
  { id: 'attention', name: 'Attention & Concentration', short: 'Attention', blurb: 'Focus on what matters and resist what does not.', color: '#a3e635' },
  { id: 'verbal', name: 'Verbal Intelligence', short: 'Verbal', blurb: 'Build vocabulary and reason with words, analogies and texts.', color: '#e879f9' },
  { id: 'lateral', name: 'Creative & Lateral Thinking', short: 'Lateral', blurb: 'Break assumptions, connect distant ideas and find other routes.', color: '#fb923c' },
]
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id)
export const CAT: Record<CategoryId, CategoryInfo> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, CategoryInfo>
