import { useSyncExternalStore } from 'react'
import type { ExerciseResult } from '../engine/types'
import { type Achievement, checkAchievements } from '../engine/achievements'
import { type ExMeta, applyAssessment, applyDaily, applyExercise, applyLevelRun } from '../engine/progression'
import { type Settings, type State, initialState, reviveState } from './state'

const KEY = 'neurox:v1'

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = reviveState(JSON.parse(raw), Date.now())
      if (s) return s
    }
  } catch {
    /* storage unavailable or corrupted: start fresh */
  }
  return initialState(Date.now())
}

let state: State = load()
const listeners = new Set<() => void>()
let pendingUnlocks: Achievement[] = []

function commit(next: State) {
  const { state: withAch, unlocked } = checkAchievements(next, Date.now())
  state = withAch
  if (unlocked.length) pendingUnlocks = [...pendingUnlocks, ...unlocked]
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* ignore quota / private-mode errors: progress stays in memory for this visit */
  }
  listeners.forEach((l) => l())
}

export const getState = () => state
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}
export const useAppState = () => useSyncExternalStore(subscribe, () => state)

/** Achievements unlocked since the last call (shown once, as a toast). */
export function takeUnlocks(): Achievement[] {
  const u = pendingUnlocks
  pendingUnlocks = []
  return u
}

export const actions = {
  recordExercise(ex: ExMeta, r: ExerciseResult) {
    const out = applyExercise(state, ex, r, Date.now())
    commit(out.state)
    return out.xp
  },
  markSeen(gen: string) {
    if (state.gen[gen]?.seen) return
    commit({ ...state, gen: { ...state.gen, [gen]: { ...(state.gen[gen] ?? { done: 0, correct: 0, offset: 0 }), seen: true } } })
  },
  completeLevel(level: number, results: ExerciseResult[]) {
    const out = applyLevelRun(state, level, results, Date.now())
    commit(out.state)
    return out
  },
  completeDaily(id: string, total: number) {
    const out = applyDaily(state, id, total, Date.now())
    commit(out.state)
    return out
  },
  completeAssessment(id: string, items: { d: number }[], results: ExerciseResult[]) {
    const out = applyAssessment(state, id, items, results, Date.now())
    commit(out.state)
    return out
  },
  setSettings(patch: Partial<Settings>) {
    commit({ ...state, settings: { ...state.settings, ...patch } })
  },
  setName(name: string) {
    commit({ ...state, name: name.slice(0, 24) })
  },
  exportData(): string {
    return JSON.stringify(state)
  },
  importData(json: string): boolean {
    try {
      const s = reviveState(JSON.parse(json), Date.now())
      if (!s) return false
      commit(s)
      return true
    } catch {
      return false
    }
  },
  reset() {
    commit(initialState(Date.now()))
  },
}
