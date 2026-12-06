import type { CategoryId } from '../engine/types'
import { CATEGORY_IDS } from '../engine/categories'

export interface LevelRec { stars: number; best: number; runs: number; clears: number; at: number }
export interface CatRec { skill: number; done: number; correct: number; timeMs: number; streak: number }
export interface GenRec { done: number; correct: number; offset: number; seen: boolean }
export interface DayRec { done: number; correct: number; xp: number; timeMs: number; dailies: string[]; goalMet: boolean }
export interface ReviewItem { gen: string; d: number; due: number; tries: number }
export interface AssessRec { id: string; at: number; score: number; correct: number; total: number }
export interface LogRec { at: number; gen: string; cat: CategoryId; d: number; ok: boolean; ms: number }
export interface Settings {
  /** 0 = small … 3 = extra large. */
  textSize: number
  motion: 'system' | 'reduced' | 'full'
  dailyGoal: number
  /** Show the short lesson the first time an exercise type appears. */
  lessons: boolean
}

export interface State {
  v: 1
  createdAt: number
  name: string
  xp: number
  levels: Record<string, LevelRec>
  cat: Record<CategoryId, CatRec>
  gen: Record<string, GenRec>
  days: Record<string, DayRec>
  streak: { current: number; best: number; last: string | null }
  recent: string[]
  review: ReviewItem[]
  assessments: AssessRec[]
  achievements: Record<string, number>
  records: Record<string, number>
  log: LogRec[]
  total: { done: number; correct: number; timeMs: number }
  settings: Settings
}

export const START_SKILL = 3

export function initialState(now: number): State {
  return {
    v: 1,
    createdAt: now,
    name: '',
    xp: 0,
    levels: {},
    cat: Object.fromEntries(CATEGORY_IDS.map((c) => [c, { skill: START_SKILL, done: 0, correct: 0, timeMs: 0, streak: 0 }])) as State['cat'],
    gen: {},
    days: {},
    streak: { current: 0, best: 0, last: null },
    recent: [],
    review: [],
    assessments: [],
    achievements: {},
    records: {},
    log: [],
    total: { done: 0, correct: 0, timeMs: 0 },
    settings: { textSize: 1, motion: 'system', dailyGoal: 10, lessons: true },
  }
}

const pad = (n: number) => String(n).padStart(2, '0')
/** Local calendar day, e.g. 2026-12-06. */
export const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const prevDayKey = (t: number) => {
  const d = new Date(t)
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1).getTime())
}
export const emptyDay = (): DayRec => ({ done: 0, correct: 0, xp: 0, timeMs: 0, dailies: [], goalMet: false })

/** Validate and repair a state object loaded from storage or an imported backup. */
export function reviveState(raw: unknown, now: number): State | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<State>
  if (r.v !== 1 || typeof r.xp !== 'number' || !r.cat || !r.levels) return null
  const base = initialState(now)
  const s: State = { ...base, ...r, settings: { ...base.settings, ...(r.settings ?? {}) }, cat: { ...base.cat, ...r.cat }, total: { ...base.total, ...(r.total ?? {}) }, streak: { ...base.streak, ...(r.streak ?? {}) } }
  for (const c of CATEGORY_IDS) if (typeof s.cat[c]?.skill !== 'number') s.cat[c] = base.cat[c]
  return s
}
