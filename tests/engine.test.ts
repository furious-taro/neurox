import { describe, expect, it } from 'vitest'
import { GENERATORS, GEN_BY_ID, generate } from '../src/engine/generators'
import type { Exercise, ExerciseResult, Fig, Visual } from '../src/engine/types'
import { CATEGORY_IDS } from '../src/engine/categories'
import { CUBE_NETS, canon3, canonRot2, cubeViews, foldNet, makePaperFold, type P2 } from '../src/engine/generators/spatial'
import { Rng } from '../src/engine/rng'
import { evalOps } from '../src/engine/generators/math'
import { solveJugs } from '../src/engine/generators/lateral'
import { syllogismModels } from '../src/engine/generators/logic'
import { MAX_LEVEL, levelSpec } from '../src/engine/levels'
import { applyAssessment, applyDaily, applyExercise, applyLevelRun, assessmentScore, currentLevel, effectiveStreak, isUnlocked, lockReason, nextSkill, starsFor } from '../src/engine/progression'
import { dayKey, initialState, reviveState, type State } from '../src/store/state'
import { DAILIES, dailyItems } from '../src/engine/daily'
import { ASSESSMENTS, assessmentItems } from '../src/engine/assessments'
import { ACHIEVEMENTS, checkAchievements } from '../src/engine/achievements'
import { ANAGRAM_WORDS, CATEGORIES, COMPOUNDS, PASSAGES, RELATIONS, VOCAB } from '../src/engine/data/verbal'
import { COMMON_LINKS, LATERAL_SEQS, RIDDLES, TRIADS } from '../src/engine/data/lateral'

const DIFFS = [1, 3, 7, 12, 18, 25, 33, 41, 50, 58, 66, 75, 83, 91, 100]
const SEEDS = 40
const optKey = (o: string | Visual) => (typeof o === 'string' ? 's:' + o : JSON.stringify(o))

function checkStructure(ex: Exercise) {
  expect(ex.instruction.length).toBeGreaterThan(5)
  expect(ex.explanation.length).toBeGreaterThan(15)
  expect(ex.signature.length).toBeGreaterThan(3)
  expect(ex.parMs).toBeGreaterThan(1000)
  expect(ex.explanation).not.toMatch(/undefined|NaN|\[object/)
  expect(ex.instruction).not.toMatch(/undefined|NaN|\[object/)
  switch (ex.kind) {
    case 'choice': {
      expect(ex.options.length).toBeGreaterThanOrEqual(3)
      expect(ex.answer).toBeGreaterThanOrEqual(0)
      expect(ex.answer).toBeLessThan(ex.options.length)
      // Odd-one-out shows identical figures on purpose; everywhere else options must be distinct.
      if (ex.gen === 'odd-one') expect(ex.options.filter((o) => optKey(o) === optKey(ex.options[ex.answer])).length).toBe(1)
      else expect(new Set(ex.options.map(optKey)).size).toBe(ex.options.length)
      for (const o of ex.options) if (typeof o === 'string') expect(o).not.toMatch(/undefined|NaN/)
      if (ex.prompt) expect(ex.prompt).not.toMatch(/undefined|NaN|\[object/)
      break
    }
    case 'numeric':
      expect(Number.isInteger(ex.answer)).toBe(true)
      if (ex.prompt) expect(ex.prompt).not.toMatch(/undefined|NaN/)
      break
    case 'span':
      expect(ex.items.length).toBeGreaterThanOrEqual(3)
      break
    case 'gridseq':
      expect(new Set(ex.cells).size).toBe(ex.cells.length)
      for (const c of ex.cells) expect(c).toBeLessThan(ex.size * ex.size)
      break
    case 'words':
      expect(ex.study.filter((w) => ex.foils.includes(w))).toEqual([])
      expect(new Set(ex.study).size).toBe(ex.study.length)
      break
    case 'stream':
      expect(ex.items.length).toBe(ex.targets.length)
      expect(ex.targets.filter(Boolean).length).toBeGreaterThanOrEqual(3)
      break
    case 'locate':
      expect(new Set(ex.objects.map((o) => o.cell)).size).toBe(ex.objects.length)
      expect(new Set(ex.objects.map((o) => o.fig.shape + o.fig.color)).size).toBe(ex.objects.length)
      break
    case 'running': {
      let v = ex.start
      for (const st of ex.steps) {
        const n = Number(st.slice(2))
        v = st[0] === '+' ? v + n : st[0] === '×' ? v * n : v - n
        expect(v).toBeGreaterThanOrEqual(0)
      }
      expect(v).toBe(ex.answer)
      break
    }
    case 'rapid':
      expect(ex.trials.length).toBeGreaterThanOrEqual(10)
      for (const t of ex.trials) {
        expect(t.options.length).toBeGreaterThanOrEqual(2)
        expect(t.answer).toBeGreaterThanOrEqual(0)
        expect(t.answer).toBeLessThan(t.options.length)
      }
      break
    case 'pick':
      for (const r of ex.rounds) {
        for (const t of r.targets) expect(t).toBeLessThan(r.items.length)
        if (ex.mode === 'one') expect(r.targets.length).toBeLessThanOrEqual(1)
        if (ex.mode === 'one' && !ex.absentOption) expect(r.targets.length).toBe(1)
        if (r.ref) {
          expect(r.ref.length).toBe(r.items.length)
          const diff = r.items.map((it, i) => (JSON.stringify(it) !== JSON.stringify(r.ref![i]) ? i : -1)).filter((i) => i >= 0)
          expect(diff).toEqual(r.targets)
        } else if (ex.mode === 'one' && r.targets.length === 1) {
          // The target must be the only item of its kind.
          const tk = JSON.stringify(r.items[r.targets[0]])
          expect(r.items.filter((it) => JSON.stringify(it) === tk).length).toBe(1)
        }
      }
      break
    case 'fluency':
      expect(ex.minIdeas).toBeGreaterThan(0)
      break
  }
}

describe('generators: structure at every difficulty', () => {
  for (const g of GENERATORS) {
    it(`${g.id} (${g.category})`, () => {
      expect(g.lesson.how.length).toBeGreaterThan(20)
      expect(g.lesson.tip.length).toBeGreaterThan(20)
      for (const d of DIFFS) for (let s = 0; s < SEEDS; s++) checkStructure(generate(g.id, d, d * 7919 + s * 131 + 7))
    })
  }
  it('generation is deterministic for a given seed', () => {
    for (const g of GENERATORS) expect(JSON.stringify(generate(g.id, 40, 12345))).toBe(JSON.stringify(generate(g.id, 40, 12345)))
  })
  it('variety: repeated generation rarely repeats an item', () => {
    for (const g of GENERATORS) {
      if (['common-link', 'lateral-sequence', 'fluency', 'kinship', 'compound', 'reading', 'lateral-puzzle'].includes(g.id)) continue
      const sigs = new Set(Array.from({ length: 30 }, (_, i) => generate(g.id, 55, 500 + i * 17).signature))
      expect(sigs.size, g.id).toBeGreaterThanOrEqual(12)
    }
  })
})

/* ---------- Independent solvers ---------- */

const figAttr = (f: Fig, a: 'shape' | 'color' | 'count' | 'fill') => String(f[a])
function regular(vals: string[]): boolean {
  const rows = [0, 1, 2].map((r) => vals.slice(r * 3, r * 3 + 3)), cols = [0, 1, 2].map((c) => [vals[c], vals[c + 3], vals[c + 6]])
  const same = (a: string[]) => new Set(a).size === 1, distinct = (a: string[]) => new Set(a).size === 3
  if (same(vals)) return true
  if (rows.every(same)) return true
  if (cols.every(same)) return true
  if (new Set(vals).size === 3 && rows.every(distinct) && cols.every(distinct)) return true
  return false
}
const additive = (vals: string[]) => [0, 1, 2].every((r) => Number(vals[r * 3]) + Number(vals[r * 3 + 1]) === Number(vals[r * 3 + 2]))

describe('independent validation of answers', () => {
  it('matrix: exactly one option makes every attribute regular', () => {
    for (const d of DIFFS) for (let s = 0; s < 60; s++) {
      const ex = generate('matrix', d, d * 31 + s)
      if (ex.kind !== 'choice' || ex.visual?.t !== 'figs') throw new Error('shape')
      const grid = ex.visual.figs
      const missing = grid.indexOf(null)
      const fits = ex.options.map((o) => {
        const f = (o as { t: 'fig'; fig: Fig }).fig
        const full = grid.map((g, i) => (i === missing ? f : g!))
        return (['shape', 'color', 'fill'] as const).every((a) => regular(full.map((x) => figAttr(x, a)))) && (regular(full.map((x) => figAttr(x, 'count'))) || additive(full.map((x) => figAttr(x, 'count'))))
      })
      expect(fits.filter(Boolean).length, `d=${d} s=${s}`).toBe(1)
      expect(fits[ex.answer]).toBe(true)
    }
  })

  it('mental rotation: exactly one option is a pure rotation of the target', () => {
    for (const d of DIFFS) for (let s = 0; s < 40; s++) {
      const ex = generate('rotation-2d', d, d * 17 + s)
      if (ex.kind !== 'choice' || ex.visual?.t !== 'poly') throw new Error('shape')
      const target = canonRot2(ex.visual.cells as P2[])
      const match = ex.options.map((o) => canonRot2((o as { t: 'poly'; cells: P2[] }).cells) === target)
      expect(match.filter(Boolean).length).toBe(1)
      expect(match[ex.answer]).toBe(true)
    }
  })

  it('3D rotation: exactly one option is the same solid', () => {
    for (const d of [21, 30, 45, 60, 75, 90, 100]) for (let s = 0; s < 25; s++) {
      const ex = generate('rotation-3d', d, d * 13 + s)
      if (ex.kind !== 'choice' || ex.visual?.t !== 'voxels') throw new Error('shape')
      const target = canon3(ex.visual.cubes)
      const match = ex.options.map((o) => canon3((o as { t: 'voxels'; cubes: [number, number, number][] }).cubes) === target)
      expect(match.filter(Boolean).length).toBe(1)
      expect(match[ex.answer]).toBe(true)
    }
  })

  it('piece fitting: exactly one option matches the gap under rotation', () => {
    for (const d of DIFFS) for (let s = 0; s < 40; s++) {
      const ex = generate('piece-fit', d, d * 19 + s)
      if (ex.kind !== 'choice' || ex.visual?.t !== 'cells') throw new Error('shape')
      const N = ex.visual.cols
      const hole = ex.visual.cells.map((c, i) => (c === 'hole' ? ([i % N, Math.floor(i / N)] as P2) : null)).filter(Boolean) as P2[]
      const match = ex.options.map((o) => canonRot2((o as { t: 'poly'; cells: P2[] }).cells) === canonRot2(hole))
      expect(match.filter(Boolean).length).toBe(1)
      expect(match[ex.answer]).toBe(true)
    }
  })

  it('cube nets: the 11 nets fold, impossible shapes do not', () => {
    expect(CUBE_NETS.length).toBe(11)
    for (const n of CUBE_NETS) expect(foldNet(n)).not.toBeNull()
    expect(foldNet([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]])).toBeNull()
    expect(foldNet([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]])).toBeNull()
    expect(foldNet([[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1]])).toBeNull()
  })

  it('cube nets: folding the cross gives the physically correct cube', () => {
    // Cross: centre C(1,1); N(1,0); W(0,1); E(2,1); S(1,2); far south F(1,3). Symbols = cell index.
    const cross: P2[] = [[1, 1], [1, 0], [0, 1], [2, 1], [1, 2], [1, 3]]
    const faces = foldNet(cross)!
    const opp = (i: number) => faces.indexOf(({ U: 'D', D: 'U', N: 'S', S: 'N', E: 'W', W: 'E' } as const)[faces[i]])
    expect(opp(0)).toBe(5) // centre opposite far-south
    expect(opp(1)).toBe(4) // north opposite south
    expect(opp(2)).toBe(3) // west opposite east
    const views = cubeViews(faces, [0, 1, 2, 3, 4, 5])
    expect(views.length).toBe(24)
    // Printed side out, centre on top: looking from the south-east you see top=C, left=S, right=E.
    expect(views).toContain('0,4,3')
    // The mirror image must not be a valid view.
    expect(views).not.toContain('0,3,4')
    expect(new Set(views).size).toBe(24)
  })

  it('cube-net exercises: the keyed answer is right', () => {
    for (const d of [18, 30, 45, 55, 70, 85, 100]) for (let s = 0; s < 40; s++) {
      const ex = generate('cube-net', d, d * 23 + s)
      if (ex.kind !== 'choice') throw new Error('kind')
      if (ex.visual?.t === 'net' && (ex.options[0] as Visual).t === 'cube') {
        const cells = ex.visual.cells
        const faces = foldNet(cells.map((c) => [c.x, c.y] as P2))!
        const views = cubeViews(faces, cells.map((c) => c.sym!))
        const ok = ex.options.map((o) => views.includes((o as { t: 'cube'; faces: number[] }).faces.join(',')))
        expect(ok.filter(Boolean).length).toBe(1)
        expect(ok[ex.answer]).toBe(true)
      } else if (!ex.visual) {
        const ok = ex.options.map((o) => !!foldNet((o as { t: 'net'; cells: { x: number; y: number }[] }).cells.map((c) => [c.x, c.y] as P2)))
        const wantFold = /can be folded/.test(ex.instruction)
        expect(ok.filter((v) => v === wantFold).length).toBe(1)
        expect(ok[ex.answer]).toBe(wantFold)
      }
    }
  })

  it('paper folding: a known example unfolds correctly', () => {
    for (let s = 0; s < 200; s++) {
      const p = makePaperFold(30 + (s % 70), new Rng(s + 1))
      expect(p.holes.length).toBe(p.punched.length * 2 ** p.folds.length)
      expect(new Set(p.holes.map((h) => h.join())).size).toBe(p.holes.length)
      for (const [x, y] of p.holes) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(4); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThan(4) }
      // Every hole must fold back onto a punched position.
      for (const h of p.holes) {
        let [x, y] = h
        for (const f of p.folds) {
          const st = p.steps[p.folds.indexOf(f) + 1].rect
          if (f.axis === 'v' && (x < st[0] || x >= st[2])) x = 2 * f.at - 1 - x
          if (f.axis === 'h' && (y < st[1] || y >= st[3])) y = 2 * f.at - 1 - y
        }
        expect(p.punched.map((q) => q.join())).toContain([x, y].join())
      }
    }
  })

  it('operators and jugs', () => {
    expect(evalOps([8, 4, 2], ['+', '×'])).toBe(16)
    expect(evalOps([9, 3, 2, 5], ['−', '×', '+'])).toBe(8)
    expect(solveJugs(3, 5, 4)!.length).toBe(6)
    expect(solveJugs(3, 5, 1)!.length).toBe(4)
  })

  it('syllogism model checker agrees with classical forms', () => {
    // Barbara: All A are B, All B are C ⊨ All A are C
    const m = syllogismModels(3, [{ q: 'all', x: 0, y: 1 }, { q: 'all', x: 1, y: 2 }])
    expect(m.length).toBeGreaterThan(0)
    // In every model there is no A-region outside C.
    for (const model of m) for (let r = 0; r < 8; r++) if ((model >> r) & 1 && r & 1) expect(r & 4).toBe(4)
    // All A are B, All C are B does not force any link between A and C: some model has A and C disjoint.
    const n = syllogismModels(3, [{ q: 'all', x: 0, y: 1 }, { q: 'all', x: 2, y: 1 }])
    expect(n.some((model) => [5, 7].every((r) => !((model >> r) & 1)))).toBe(true)
    expect(n.some((model) => [5, 7].some((r) => (model >> r) & 1))).toBe(true)
  })

  it('number sequences: the stated next term matches a choice or numeric answer', () => {
    for (const d of DIFFS) for (let s = 0; s < 40; s++) {
      const ex = generate('num-seq', d, d * 3 + s)
      const m = /Answer: (-?\d+)\./.exec(ex.explanation)!
      if (ex.kind === 'numeric') expect(ex.answer).toBe(Number(m[1]))
      else if (ex.kind === 'choice') expect(ex.options[ex.answer]).toBe(m[1])
    }
  })
})

/* ---------- Word banks ---------- */

describe('authored content is well formed', () => {
  it('vocabulary', () => {
    expect(VOCAB.length).toBeGreaterThan(80)
    expect(new Set(VOCAB.map((v) => v[0])).size).toBe(VOCAB.length)
    for (const v of VOCAB) { expect(v[1]).not.toBe(v[0]); expect(v[3].length).toBeGreaterThan(8); expect(v[4]).toBeGreaterThanOrEqual(1); expect(v[4]).toBeLessThanOrEqual(5) }
    for (const t of [1, 2, 3, 4, 5]) expect(VOCAB.filter((v) => v[4] === t).length).toBeGreaterThan(10)
  })
  it('analogies, categories, compounds, anagrams', () => {
    for (const r of RELATIONS) { expect(r.pairs.length).toBeGreaterThanOrEqual(10); expect(new Set(r.pairs.map((p) => p[1])).size).toBe(r.pairs.length); expect(new Set(r.pairs.map((p) => p[0])).size).toBe(r.pairs.length) }
    const all = Object.values(CATEGORIES).flatMap((c) => c.words)
    const dup = all.filter((w, i) => all.indexOf(w) !== i)
    // A word may sit in two categories only if those categories are never paired as "near" (it would be ambiguous).
    for (const w of dup) {
      const ids = Object.keys(CATEGORIES).filter((k) => CATEGORIES[k].words.includes(w))
      for (const a of ids) for (const b of ids) if (a !== b) expect(CATEGORIES[a].near, `${w} in ${a}/${b}`).not.toContain(b)
    }
    for (const c of Object.values(CATEGORIES)) for (const n of c.near) expect(CATEGORIES[n]).toBeDefined()
    for (const c of COMPOUNDS) { expect(c[3].length).toBe(3); expect(c[3]).not.toContain(c[2]) }
    const keys = ANAGRAM_WORDS.map((w) => w.split('').sort().join(''))
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('passages and puzzles', () => {
    for (const p of PASSAGES) for (const q of p.qs) { expect(q.options.length).toBe(4); expect(new Set(q.options).size).toBe(4); expect(q.why.length).toBeGreaterThan(20) }
    for (const r of RIDDLES) { expect(r.options.length).toBe(4); expect(new Set(r.options).size).toBe(4) }
    for (const c of COMMON_LINKS) expect(new Set(c.options).size).toBe(4)
    for (const s of LATERAL_SEQS) expect(new Set(s.options).size).toBe(4)
    expect(new Set(TRIADS.map((t) => t.slice(0, 3).join())).size).toBe(TRIADS.length)
  })
})

/* ---------- Levels and progression ---------- */

const ok: ExerciseResult = { correct: true, score: 1, timeMs: 4000 }
const bad: ExerciseResult = { correct: false, score: 0, timeMs: 9000 }
const T0 = new Date(2026, 5, 10, 12, 0, 0).getTime()
const DAY = 86400000

function clearLevel(s: State, level: number, nCorrect: number, now = T0) {
  const spec = levelSpec(level)
  const results = spec.items.map((_, i) => (i < nCorrect ? ok : bad))
  return applyLevelRun(s, level, results, now)
}

describe('levels', () => {
  it('100 levels, valid composition, rising size', () => {
    const introduced = new Set<string>()
    for (let l = 1; l <= MAX_LEVEL; l++) {
      const spec = levelSpec(l)
      expect(spec.items.length).toBeGreaterThanOrEqual(6)
      expect(new Set(spec.items.map((i) => i.gen)).size).toBe(spec.items.length)
      for (const it of spec.items) {
        expect(GEN_BY_ID[it.gen]).toBeDefined()
        expect(GEN_BY_ID[it.gen].minLevel).toBeLessThanOrEqual(l)
        expect(it.d).toBe(l)
        introduced.add(it.gen)
      }
      if (l % 10 === 0) {
        expect(spec.exam).toBe(true)
        expect(spec.items.length).toBe(10)
        expect(new Set(spec.items.map((i) => GEN_BY_ID[i.gen].category)).size).toBe(9)
      }
      expect(JSON.stringify(levelSpec(l))).toBe(JSON.stringify(spec))
    }
    // Every exercise type is used somewhere in the journey.
    expect(introduced.size).toBe(GENERATORS.length)
  })
  it('each exercise type debuts at its minimum level', () => {
    for (const g of GENERATORS) {
      if (g.minLevel === 1) continue
      expect(levelSpec(g.minLevel).items.some((i) => i.gen === g.id && i.isNew), g.id).toBe(true)
    }
  })
  it('every level can actually be generated', () => {
    for (let l = 1; l <= MAX_LEVEL; l++) for (const it of levelSpec(l).items) checkStructure(generate(it.gen, it.d, l * 97 + 5))
  })
})

describe('progression and mastery', () => {
  it('stars', () => {
    expect(starsFor(1)).toBe(3); expect(starsFor(5 / 6)).toBe(2); expect(starsFor(4 / 6)).toBe(1); expect(starsFor(0.49)).toBe(0); expect(starsFor(7 / 8)).toBe(3); expect(starsFor(6 / 8)).toBe(2)
  })
  it('levels open only by clearing the previous one', () => {
    let s = initialState(T0)
    expect(currentLevel(s)).toBe(1)
    expect(isUnlocked(s, 2)).toBe(false)
    let out = clearLevel(s, 1, 3) // 50% → 1 star: not enough
    expect(out.stars).toBe(1); expect(out.cleared).toBe(false); expect(isUnlocked(out.state, 2)).toBe(false)
    out = clearLevel(out.state, 1, 5) // 83% → 2 stars
    expect(out.cleared).toBe(true); expect(out.firstClear).toBe(true); expect(out.opened).toBe(2)
    s = out.state
    expect(currentLevel(s)).toBe(2)
    expect(isUnlocked(s, 3)).toBe(false)
  })
  it('a worse run never lowers a level record', () => {
    let s = clearLevel(initialState(T0), 1, 6).state
    expect(s.levels[1].stars).toBe(3)
    s = clearLevel(s, 1, 2).state
    expect(s.levels[1].stars).toBe(3); expect(s.levels[1].runs).toBe(2)
  })
  it('tier gate demands consistent performance (24 of 30 stars)', () => {
    let s = initialState(T0)
    for (let l = 1; l <= 9; l++) s = clearLevel(s, l, 5).state // two stars each
    s = clearLevel(s, 10, 7).state // exam: 7/10 → 2 stars
    expect(s.levels[10].stars).toBe(2)
    expect(currentLevel(s)).toBe(10)
    const why = lockReason(s, 11)
    expect(why).toEqual({ kind: 'gate', tier: 1, have: 20, need: 24 })
    for (let l = 1; l <= 4; l++) s = clearLevel(s, l, 6).state // lift four levels to three stars
    expect(isUnlocked(s, 11)).toBe(true)
    expect(currentLevel(s)).toBe(11)
  })
  it('XP, accuracy and day records accumulate', () => {
    let s = initialState(T0)
    const meta = { gen: 'num-seq', category: 'pattern' as const, difficulty: 10, parMs: 20000, signature: 'x1' }
    const a = applyExercise(s, meta, ok, T0)
    expect(a.xp).toBeGreaterThan(10)
    s = applyExercise(a.state, { ...meta, signature: 'x2' }, bad, T0).state
    expect(s.total).toMatchObject({ done: 2, correct: 1 })
    expect(s.cat.pattern.done).toBe(2)
    expect(s.days[dayKey(T0)].done).toBe(2)
    expect(s.recent).toEqual(['x1', 'x2'])
    expect(s.review.map((r) => r.gen)).toEqual(['num-seq'])
    expect(s.review[0].d).toBeLessThan(10)
  })
  it('adaptive skill rises with consistent success and falls with errors', () => {
    let skill = 20, streak = 0
    for (let i = 0; i < 10; i++) { skill = nextSkill(skill, streak, 20, true, false); streak++ }
    expect(skill).toBeGreaterThan(28)
    const high = skill
    for (let i = 0; i < 4; i++) skill = nextSkill(skill, 0, Math.round(skill), false, false)
    expect(skill).toBeLessThan(high - 4)
    // Succeeding far above the estimate moves it quickly; failing far above it barely counts.
    expect(nextSkill(10, 0, 40, true, false)).toBeGreaterThan(14)
    expect(nextSkill(10, 0, 40, false, false)).toBeGreaterThan(9.5)
    expect(nextSkill(100, 5, 100, true, true)).toBe(100)
    expect(nextSkill(1, 0, 1, false, false)).toBe(1)
  })
  it('streak counts consecutive days on which the daily goal was met', () => {
    let s = initialState(T0)
    const meta = { gen: 'arithmetic', category: 'math' as const, difficulty: 5, parMs: 9000, signature: '' }
    const train = (st: State, n: number, now: number) => { for (let i = 0; i < n; i++) st = applyExercise(st, { ...meta, signature: `${now}-${i}` }, ok, now).state; return st }
    s = train(s, 9, T0)
    expect(effectiveStreak(s, T0)).toBe(0)
    s = train(s, 1, T0)
    expect(effectiveStreak(s, T0)).toBe(1)
    s = train(s, 10, T0 + DAY)
    expect(effectiveStreak(s, T0 + DAY)).toBe(2)
    expect(effectiveStreak(s, T0 + 2 * DAY)).toBe(2) // still alive the next day until midnight passes
    expect(effectiveStreak(s, T0 + 3 * DAY)).toBe(0) // a missed day breaks it
    s = train(s, 10, T0 + 3 * DAY)
    expect(effectiveStreak(s, T0 + 3 * DAY)).toBe(1)
    expect(s.streak.best).toBe(2)
  })
  it('daily challenges pay out once each', () => {
    let s = initialState(T0)
    const first = applyDaily(s, 'brain', 5, T0)
    expect(first.xp).toBe(40)
    expect(applyDaily(first.state, 'brain', 5, T0).xp).toBe(0)
    s = first.state
    for (const id of ['memory', 'pattern', 'logic']) s = applyDaily(s, id, 5, T0).state
    const last = applyDaily(s, 'mixed', 5, T0)
    expect(last.allDone).toBe(true); expect(last.xp).toBe(140)
    for (const d of DAILIES) {
      const items = dailyItems(initialState(T0), d, '2026-06-10')
      expect(items.length).toBe(d.count)
      expect(JSON.stringify(dailyItems(initialState(T0), d, '2026-06-10'))).toBe(JSON.stringify(items))
      for (const it of items) expect(d.cats).toContain(GEN_BY_ID[it.gen].category)
    }
  })
  it('assessments score by difficulty and track previous attempts', () => {
    for (const a of ASSESSMENTS) {
      const items = assessmentItems(a, 7)
      expect(items.length).toBe(12)
      expect(items[0].d).toBe(8); expect(items[11].d).toBe(96)
      for (const it of items) { expect(GEN_BY_ID[it.gen]).toBeDefined(); checkStructure(generate(it.gen, it.d, 99)) }
    }
    const items = assessmentItems(ASSESSMENTS[0], 1)
    expect(assessmentScore(items, items.map(() => ok))).toBe(100)
    expect(assessmentScore(items, items.map(() => bad))).toBe(0)
    const half = assessmentScore(items, items.map((_, i) => (i < 6 ? ok : bad)))
    expect(half).toBeLessThan(40) // easy half is worth less than half
    const s1 = applyAssessment(initialState(T0), 'pattern', items, items.map((_, i) => (i < 6 ? ok : bad)), T0)
    expect(s1.previous).toBeNull()
    const s2 = applyAssessment(s1.state, 'pattern', items, items.map(() => ok), T0 + DAY)
    expect(s2.previous).toBe(half); expect(s2.score).toBe(100)
    const ach = checkAchievements(s2.state, T0)
    expect(ach.unlocked.map((a) => a.id)).toContain('improve')
  })
  it('achievements unlock from real progress only', () => {
    const fresh = initialState(T0)
    expect(checkAchievements(fresh, T0).unlocked).toEqual([])
    for (const a of ACHIEVEMENTS) { const [cur, target] = a.progress(fresh); expect(cur, a.id).toBeLessThan(target) }
    const one = applyExercise(fresh, { gen: 'num-seq', category: 'pattern', difficulty: 1, parMs: 9000, signature: 'a' }, ok, T0).state
    const got = checkAchievements(one, T0)
    expect(got.unlocked.map((a) => a.id)).toEqual(['first'])
    expect(checkAchievements(got.state, T0).unlocked).toEqual([])
    const perfect = clearLevel(fresh, 1, 6).state
    expect(checkAchievements(perfect, T0).unlocked.map((a) => a.id)).toContain('perfect')
  })
  it('saved progress survives a round trip and rejects garbage', () => {
    const s = clearLevel(initialState(T0), 1, 6).state
    expect(reviveState(JSON.parse(JSON.stringify(s)), T0)).toEqual(s)
    expect(reviveState({ hello: 1 }, T0)).toBeNull()
    expect(reviveState(null, T0)).toBeNull()
    expect(CATEGORY_IDS.length).toBe(9)
  })
})
