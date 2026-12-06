import type { CategoryId } from './types'
import { CATEGORY_IDS } from './categories'
import { TIERS } from './levels'
import { ASSESSMENTS } from './assessments'
import { DAILIES } from './daily'
import { currentLevel, levelStars, tierStars } from './progression'
import { type State } from '../store/state'

export interface Achievement {
  id: string
  name: string
  desc: string
  /** Icon key resolved by the UI. */
  icon: string
  group: 'Milestones' | 'Skills' | 'Consistency' | 'Journey' | 'Assessment'
  /** Progress as [current, target]; unlocked when current >= target. */
  progress: (s: State) => [number, number]
}

const catCorrect = (c: CategoryId) => (s: State): [number, number] => [s.cat[c].correct, 50]
const levelReached = (n: number) => (s: State): [number, number] => [Math.min(n, Math.max(...[0, ...Object.keys(s.levels).filter((l) => s.levels[l].stars >= 2).map(Number)])), n]

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', name: 'First Step', desc: 'Complete your first exercise.', icon: 'spark', group: 'Milestones', progress: (s) => [Math.min(1, s.total.done), 1] },
  { id: 'ex10', name: 'First 10 Exercises', desc: 'Complete 10 exercises.', icon: 'target', group: 'Milestones', progress: (s) => [Math.min(10, s.total.done), 10] },
  { id: 'ex100', name: 'Centurion', desc: 'Complete 100 exercises.', icon: 'target', group: 'Milestones', progress: (s) => [Math.min(100, s.total.done), 100] },
  { id: 'ex500', name: 'Five Hundred', desc: 'Complete 500 exercises.', icon: 'target', group: 'Milestones', progress: (s) => [Math.min(500, s.total.done), 500] },
  { id: 'ex1000', name: 'One Thousand', desc: 'Complete 1,000 exercises.', icon: 'trophy', group: 'Milestones', progress: (s) => [Math.min(1000, s.total.done), 1000] },
  { id: 'xp5000', name: 'Deep Reserves', desc: 'Earn 5,000 XP.', icon: 'bolt', group: 'Milestones', progress: (s) => [Math.min(5000, s.xp), 5000] },

  { id: 'pattern', name: 'Pattern Hunter', desc: 'Solve 50 pattern recognition exercises.', icon: 'grid', group: 'Skills', progress: catCorrect('pattern') },
  { id: 'memory', name: 'Memory Master', desc: 'Pass 50 memory exercises.', icon: 'brain', group: 'Skills', progress: catCorrect('memory') },
  { id: 'logic', name: 'Logic Specialist', desc: 'Solve 50 logical reasoning exercises.', icon: 'logic', group: 'Skills', progress: catCorrect('logic') },
  { id: 'math', name: 'Number Sense', desc: 'Solve 50 mathematical exercises.', icon: 'sigma', group: 'Skills', progress: catCorrect('math') },
  { id: 'spatial', name: 'Mind\'s Eye', desc: 'Solve 50 spatial exercises.', icon: 'cube', group: 'Skills', progress: catCorrect('spatial') },
  { id: 'speed', name: 'Quick Thinker', desc: 'Pass 50 processing speed exercises.', icon: 'bolt', group: 'Skills', progress: catCorrect('speed') },
  { id: 'attention', name: 'Laser Focus', desc: 'Pass 50 attention exercises.', icon: 'eye', group: 'Skills', progress: catCorrect('attention') },
  { id: 'verbal', name: 'Wordsmith', desc: 'Solve 50 verbal exercises.', icon: 'book', group: 'Skills', progress: catCorrect('verbal') },
  { id: 'lateral', name: 'Lateral Thinker', desc: 'Solve 50 creative and lateral exercises.', icon: 'shuffle', group: 'Skills', progress: catCorrect('lateral') },
  { id: 'polymath', name: 'Polymath', desc: 'Reach a training score of 20 in all nine skills.', icon: 'radar', group: 'Skills', progress: (s) => [CATEGORY_IDS.filter((c) => s.cat[c].skill >= 20).length, 9] },

  { id: 'streak3', name: 'Three in a Row', desc: 'Meet your daily goal 3 days running.', icon: 'flame', group: 'Consistency', progress: (s) => [Math.min(3, s.streak.best), 3] },
  { id: 'streak7', name: '7-Day Training Streak', desc: 'Meet your daily goal 7 days running.', icon: 'flame', group: 'Consistency', progress: (s) => [Math.min(7, s.streak.best), 7] },
  { id: 'streak30', name: 'Thirty Days', desc: 'Meet your daily goal 30 days running.', icon: 'flame', group: 'Consistency', progress: (s) => [Math.min(30, s.streak.best), 30] },
  { id: 'dailyall', name: 'Full Set', desc: 'Complete all five daily challenges in one day.', icon: 'calendar', group: 'Consistency', progress: (s) => [Math.max(0, ...Object.values(s.days).map((d) => d.dailies.length)), DAILIES.length] },

  { id: 'perfect', name: 'Perfect Accuracy', desc: 'Finish a level with every exercise correct.', icon: 'star', group: 'Journey', progress: (s) => [Object.values(s.levels).some((l) => l.best >= 1) ? 1 : 0, 1] },
  { id: 'tiermaster', name: 'Tier Mastery', desc: 'Earn all 30 stars in any tier.', icon: 'crown', group: 'Journey', progress: (s) => [Math.max(...TIERS.map((t) => tierStars(s, t.n))), 30] },
  { id: 'lvl10', name: 'Foundation Complete', desc: 'Clear level 10.', icon: 'flag', group: 'Journey', progress: levelReached(10) },
  { id: 'lvl25', name: 'Level 25', desc: 'Clear level 25.', icon: 'flag', group: 'Journey', progress: levelReached(25) },
  { id: 'lvl50', name: 'Level 50', desc: 'Clear level 50 — halfway.', icon: 'flag', group: 'Journey', progress: levelReached(50) },
  { id: 'lvl75', name: 'Level 75', desc: 'Clear level 75.', icon: 'flag', group: 'Journey', progress: levelReached(75) },
  { id: 'lvl100', name: 'Level 100', desc: 'Clear the final level.', icon: 'crown', group: 'Journey', progress: levelReached(100) },

  { id: 'assess1', name: 'Baseline', desc: 'Complete your first assessment.', icon: 'gauge', group: 'Assessment', progress: (s) => [Math.min(1, s.assessments.length), 1] },
  { id: 'assessall', name: 'Full Profile', desc: 'Complete all six assessments.', icon: 'gauge', group: 'Assessment', progress: (s) => [new Set(s.assessments.map((a) => a.id)).size, ASSESSMENTS.length] },
  { id: 'improve', name: 'Measurable Progress', desc: 'Beat your own previous score on any assessment.', icon: 'trend', group: 'Assessment', progress: (s) => {
    for (const a of ASSESSMENTS) {
      const runs = s.assessments.filter((r) => r.id === a.id)
      for (let i = 1; i < runs.length; i++) if (runs[i].score > Math.min(...runs.slice(0, i).map((r) => r.score))) return [1, 1]
    }
    return [0, 1]
  } },
]

/** Record any newly earned achievements; returns the updated state and the list just unlocked. */
export function checkAchievements(prev: State, now: number): { state: State; unlocked: Achievement[] } {
  const unlocked = ACHIEVEMENTS.filter((a) => {
    if (prev.achievements[a.id]) return false
    const [cur, target] = a.progress(prev)
    return cur >= target
  })
  if (!unlocked.length) return { state: prev, unlocked }
  const state: State = { ...prev, achievements: { ...prev.achievements } }
  for (const a of unlocked) state.achievements[a.id] = now
  return { state, unlocked }
}

export { currentLevel, levelStars }
