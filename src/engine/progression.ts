import { clamp } from './rng'
import type { CategoryId, ExerciseResult } from './types'
import { CATEGORY_IDS } from './categories'
import { GENERATORS, GEN_BY_ID } from './generators'
import { MAX_LEVEL, TIERS, tierOfLevel } from './levels'
import { type State, dayKey, emptyDay, prevDayKey } from '../store/state'

/* ------------------------------------------------------------------ */
/* Stars, mastery and unlocking                                        */
/* ------------------------------------------------------------------ */

/** Stars for a level run: 3 at ≥85% correct, 2 at ≥70%, 1 at ≥50%. */
export const starsFor = (pct: number) => (pct >= 0.85 ? 3 : pct >= 0.7 ? 2 : pct >= 0.5 ? 1 : 0)
/** A level counts as cleared (and opens the next one) at two stars. */
export const CLEAR_STARS = 2
/** To enter the next tier you need this many of the 30 stars available in the current tier. */
export const TIER_GATE_STARS = 24

export const levelStars = (s: State, level: number) => s.levels[level]?.stars ?? 0
export const tierStars = (s: State, tierN: number) => {
  const t = TIERS[tierN - 1]
  let sum = 0
  for (let l = t.from; l <= t.to; l++) sum += levelStars(s, l)
  return sum
}

export type LockReason = null | { kind: 'previous'; level: number } | { kind: 'gate'; tier: number; have: number; need: number }

/** Why a level is locked, or null if it is open. Progress is earned, never clicked through. */
export function lockReason(s: State, level: number): LockReason {
  if (level <= 1) return null
  if (levelStars(s, level - 1) < CLEAR_STARS) return { kind: 'previous', level: level - 1 }
  if ((level - 1) % 10 === 0) {
    const tier = tierOfLevel(level - 1).n
    const have = tierStars(s, tier)
    if (have < TIER_GATE_STARS) return { kind: 'gate', tier, have, need: TIER_GATE_STARS }
  }
  return null
}
export const isUnlocked = (s: State, level: number) => lockReason(s, level) === null

/** The furthest level the user may currently play (their "current level"). */
export function currentLevel(s: State): number {
  let l = 1
  while (l < MAX_LEVEL && isUnlocked(s, l + 1)) l++
  return l
}

/* ------------------------------------------------------------------ */
/* XP                                                                  */
/* ------------------------------------------------------------------ */

export function xpForExercise(d: number, r: ExerciseResult, parMs: number): number {
  if (!r.correct) return 2
  const speed = clamp((parMs - r.timeMs) / parMs, 0, 1)
  return Math.round((8 + d * 0.4) * (1 + 0.25 * speed) * (0.6 + 0.4 * clamp(r.score, 0, 1)))
}
export const xpForLevel = (level: number, stars: number, firstClear: boolean) => stars * (15 + level) + (firstClear ? 25 : 0)
export const XP_DAILY = 40
export const XP_DAILY_ALL = 100
export const XP_ASSESSMENT = 60

/* ------------------------------------------------------------------ */
/* Adaptive difficulty                                                 */
/* ------------------------------------------------------------------ */

/**
 * Each category has a skill estimate on the 1–100 difficulty scale.
 * Correct answers raise it (faster after a run of successes, and with a jump when the
 * exercise was clearly above the estimate); mistakes lower it a little more than a single
 * success raises it, so the estimate settles where the user succeeds roughly 70% of the time.
 */
export function nextSkill(skill: number, streak: number, d: number, correct: boolean, fast: boolean): number {
  let s = skill
  if (correct) {
    let up = 0.7 * (streak >= 3 ? 1.8 : 1) * (fast ? 1.25 : 1)
    if (d < skill - 6) up *= 0.25
    if (d > skill + 5) up += (d - skill) * 0.15
    s += up
  } else {
    s -= 1.4 * (d > skill + 6 ? 0.3 : 1)
  }
  return clamp(s, 1, 100)
}

/** Per-exercise-type offset: lets difficulty differ between, say, digit span and n-back within Memory. */
export const nextOffset = (offset: number, correct: boolean) => clamp(offset + (correct ? 0.4 : -1), -8, 6)

/** Difficulty for free practice, daily challenges and drills. */
export function practiceDifficulty(s: State, genId: string, jitter = 0): number {
  const g = GEN_BY_ID[genId]
  const off = s.gen[genId]?.offset ?? 0
  return clamp(Math.round(s.cat[g.category].skill + off + jitter), 1, 100)
}

/** In the journey the level sets the difficulty; the adaptive offset only nudges it slightly. */
export function journeyDifficulty(s: State, genId: string, level: number): number {
  const off = s.gen[genId]?.offset ?? 0
  return clamp(level + clamp(Math.round(off / 2), -3, 2), 1, 100)
}

/** Exercise types open for practice: reached in the journey, or within reach of the category skill. */
export const genAvailable = (s: State, genId: string, level = currentLevel(s)) => {
  const g = GEN_BY_ID[genId]
  return g.minLevel <= Math.max(level, Math.floor(s.cat[g.category].skill) + 2)
}
export const availableGens = (s: State, cat?: CategoryId) => {
  const level = currentLevel(s)
  return GENERATORS.filter((g) => (!cat || g.category === cat) && genAvailable(s, g.id, level))
}

/** Review items (previously failed exercise types) that are due again. */
export const dueReviews = (s: State) => s.review.filter((r) => r.due <= s.total.done)

/* ------------------------------------------------------------------ */
/* Applying results (pure functions — the store calls these)           */
/* ------------------------------------------------------------------ */

export interface ExMeta { gen: string; category: CategoryId; difficulty: number; parMs: number; signature: string }

export function effectiveStreak(s: State, now: number): number {
  const today = dayKey(now)
  return s.streak.last === today || s.streak.last === prevDayKey(now) ? s.streak.current : 0
}

export function applyExercise(prev: State, ex: ExMeta, r: ExerciseResult, now: number): { state: State; xp: number } {
  const s: State = structuredClone(prev)
  const xp = xpForExercise(ex.difficulty, r, ex.parMs)
  const fast = r.timeMs < ex.parMs * 0.6
  s.xp += xp
  s.total.done++
  s.total.timeMs += r.timeMs
  if (r.correct) s.total.correct++

  const c = s.cat[ex.category]
  c.skill = nextSkill(c.skill, c.streak, ex.difficulty, r.correct, fast)
  c.done++
  c.timeMs += r.timeMs
  c.streak = r.correct ? c.streak + 1 : 0
  if (r.correct) c.correct++

  const g = (s.gen[ex.gen] ??= { done: 0, correct: 0, offset: 0, seen: true })
  g.done++
  g.seen = true
  if (r.correct) g.correct++
  g.offset = nextOffset(g.offset, r.correct)

  // Failed exercise types come back a few exercises later, slightly easier; success clears them.
  const idx = s.review.findIndex((v) => v.gen === ex.gen)
  if (r.correct) {
    if (idx >= 0 && s.review[idx].due <= prev.total.done) s.review.splice(idx, 1)
  } else if (idx >= 0) {
    s.review[idx] = { gen: ex.gen, d: Math.max(1, ex.difficulty - 3), due: s.total.done + 6 + s.review[idx].tries * 4, tries: s.review[idx].tries + 1 }
  } else {
    s.review.push({ gen: ex.gen, d: Math.max(1, ex.difficulty - 2), due: s.total.done + 5, tries: 1 })
    if (s.review.length > 24) s.review.shift()
  }

  s.recent = [...s.recent.filter((x) => x !== ex.signature), ex.signature].slice(-400)
  s.log = [...s.log, { at: now, gen: ex.gen, cat: ex.category, d: ex.difficulty, ok: r.correct, ms: r.timeMs }].slice(-400)

  if (r.record) {
    const cur = s.records[r.record.key]
    if (cur === undefined || (r.record.lowerIsBetter ? r.record.value < cur : r.record.value > cur)) s.records[r.record.key] = r.record.value
  }

  const key = dayKey(now)
  const day = (s.days[key] ??= emptyDay())
  day.done++
  day.xp += xp
  day.timeMs += r.timeMs
  if (r.correct) day.correct++
  if (!day.goalMet && day.done >= s.settings.dailyGoal) {
    day.goalMet = true
    s.streak.current = s.streak.last === prevDayKey(now) ? s.streak.current + 1 : s.streak.last === key ? s.streak.current : 1
    s.streak.last = key
    s.streak.best = Math.max(s.streak.best, s.streak.current)
  }
  return { state: s, xp }
}

export interface LevelOutcome { state: State; stars: number; pct: number; xp: number; cleared: boolean; firstClear: boolean; improved: boolean; opened: number | null; gate: LockReason }

export function applyLevelRun(prev: State, level: number, results: ExerciseResult[], now: number): LevelOutcome {
  const s: State = structuredClone(prev)
  const pct = results.length ? results.filter((r) => r.correct).length / results.length : 0
  const stars = starsFor(pct)
  const before = currentLevel(prev)
  const rec = (s.levels[level] ??= { stars: 0, best: 0, runs: 0, clears: 0, at: now })
  const firstClear = stars >= CLEAR_STARS && rec.clears === 0
  const improved = stars > rec.stars
  rec.runs++
  rec.at = now
  if (stars >= CLEAR_STARS) rec.clears++
  rec.stars = Math.max(rec.stars, stars)
  rec.best = Math.max(rec.best, pct)
  const xp = xpForLevel(level, stars, firstClear)
  s.xp += xp
  const key = dayKey(now)
  ;(s.days[key] ??= emptyDay()).xp += xp
  const after = currentLevel(s)
  return { state: s, stars, pct, xp, cleared: stars >= CLEAR_STARS, firstClear, improved, opened: after > before ? after : null, gate: level < MAX_LEVEL ? lockReason(s, level + 1) : null }
}

export function applyDaily(prev: State, id: string, total: number, now: number): { state: State; xp: number; allDone: boolean } {
  const s: State = structuredClone(prev)
  const key = dayKey(now)
  const day = (s.days[key] ??= emptyDay())
  if (day.dailies.includes(id)) return { state: s, xp: 0, allDone: day.dailies.length >= total }
  day.dailies.push(id)
  const allDone = day.dailies.length >= total
  const xp = XP_DAILY + (allDone ? XP_DAILY_ALL : 0)
  s.xp += xp
  day.xp += xp
  return { state: s, xp, allDone }
}

/** Difficulty-weighted score, 0–100. Harder items count for more. */
export const assessmentScore = (items: { d: number }[], results: ExerciseResult[]) => {
  const total = items.reduce((a, i) => a + i.d, 0)
  const got = items.reduce((a, i, k) => a + i.d * (results[k]?.correct ? 1 : 0), 0)
  return total ? Math.round((100 * got) / total) : 0
}

export function applyAssessment(prev: State, id: string, items: { d: number }[], results: ExerciseResult[], now: number): { state: State; score: number; previous: number | null; best: number | null } {
  const s: State = structuredClone(prev)
  const score = assessmentScore(items, results)
  const past = prev.assessments.filter((a) => a.id === id)
  s.assessments.push({ id, at: now, score, correct: results.filter((r) => r.correct).length, total: results.length })
  s.xp += XP_ASSESSMENT
  ;(s.days[dayKey(now)] ??= emptyDay()).xp += XP_ASSESSMENT
  return { state: s, score, previous: past.length ? past[past.length - 1].score : null, best: past.length ? Math.max(...past.map((p) => p.score)) : null }
}

/* ------------------------------------------------------------------ */
/* Derived statistics for the dashboard                                */
/* ------------------------------------------------------------------ */

export const accuracy = (done: number, correct: number) => (done ? correct / done : 0)

/**
 * Training performance score per category (0–100). This is the adaptive skill estimate:
 * the difficulty at which the user currently succeeds most of the time. It describes
 * performance on NEUROX exercises only — it is not an IQ score.
 */
export const trainingScore = (s: State, cat: CategoryId) => Math.round(s.cat[cat].skill)

export function strengthsAndWeaknesses(s: State) {
  const tried = CATEGORY_IDS.filter((c) => s.cat[c].done >= 3)
  const sorted = tried.slice().sort((a, b) => s.cat[b].skill - s.cat[a].skill)
  return { strengths: sorted.slice(0, 3), weaknesses: sorted.slice(-3).reverse().filter((c) => !sorted.slice(0, 3).includes(c)), untried: CATEGORY_IDS.filter((c) => s.cat[c].done < 3) }
}

/** Exercise types with the lowest accuracy (at least 4 attempts) — the concrete things to work on. */
export function weakestGens(s: State, n = 4) {
  return Object.entries(s.gen)
    .filter(([id, g]) => g.done >= 4 && GEN_BY_ID[id])
    .map(([id, g]) => ({ id, acc: g.correct / g.done, done: g.done }))
    .filter((g) => g.acc < 0.75)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, n)
}

export function lastDays(s: State, n: number, now: number) {
  const out: { key: string; label: string; done: number; correct: number; xp: number; timeMs: number }[] = []
  const d = new Date(now)
  for (let i = n - 1; i >= 0; i--) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i).getTime()
    const key = dayKey(t)
    const rec = s.days[key] ?? emptyDay()
    out.push({ key, label: new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), done: rec.done, correct: rec.correct, xp: rec.xp, timeMs: rec.timeMs })
  }
  return out
}
