import { lv, range } from '../rng'
import type { Fig, Generator, PickRound, RapidTrial } from '../types'
import { FILLS, PAL, SHAPES, describeFig, fig } from '../figures'

const conjunctionSearch: Generator = {
  id: 'conjunction-search',
  category: 'attention',
  name: 'Target Search',
  skill: 'Visual search tasks',
  minLevel: 1,
  lesson: {
    how: 'You are shown a target figure. Find it in a crowd of figures that share its colour or its shape — or report that it is not there.',
    tip: 'Hold both features in mind at once ("amber AND circle"). Filter by colour first, then check shape only among the figures of that colour.',
  },
  make(d, rng) {
    const size = d < 20 ? 4 : d < 45 ? 5 : d < 70 ? 6 : 7
    const perRound = lv(d, 9000, 5500)
    const rounds: PickRound[] = range(6).map(() => {
      const [s1, s2] = rng.sample(SHAPES, 2), [c1, c2] = rng.sample(PAL, 2)
      const target = fig({ shape: s1, color: c1 })
      const dA = fig({ shape: s2, color: c1 }), dB = fig({ shape: s1, color: c2 })
      const present = rng.chance(0.65)
      const pos = rng.int(0, size * size - 1)
      const items: Fig[] = range(size * size).map((i) => (present && i === pos ? target : rng.chance(0.5) ? dA : dB))
      return { cols: size, items, targets: present ? [pos] : [], cue: { t: 'fig', fig: target }, cueText: `Find the ${describeFig(target)}` }
    })
    return {
      kind: 'pick', rounds, mode: 'one', absentOption: true, maxErrors: 0, passAcc: 0.8, limitMs: perRound * 6,
      instruction: 'Tap the target if it is present. Otherwise choose "Not present".',
      explanation: `To pass you need at least 5 of 6 rounds correct within ${(perRound * 6) / 1000} s in total. The distractors each share one feature with the target, so you must combine colour and shape — that is what makes this demanding.`,
      signature: 'conjunction-search:' + rng.int(0, 1e9),
      parMs: perRound * 6,
    }
  },
}

const INK: [string, string][] = [['RED', '#ff5d5d'], ['BLUE', '#4c9aff'], ['GREEN', '#34d399'], ['YELLOW', '#facc15']]

const stroop: Generator = {
  id: 'stroop',
  category: 'attention',
  name: 'Colour Conflict',
  skill: 'Distraction resistance',
  minLevel: 7,
  lesson: {
    how: 'A colour word is printed in coloured ink. Name the colour of the INK and ignore what the word says. (This task relies on colour vision.)',
    tip: 'Reading is automatic, which is exactly the interference you are training to resist. Looking at the first letter only, or slightly defocusing, weakens the pull of the word.',
  },
  make(d, rng) {
    const k = d < 20 ? 3 : 4
    const cols = INK.slice(0, k)
    const congruent = lv(d, 50, 20) / 100
    const switchRate = d < 45 ? 0 : lv(d, 15, 40) / 100
    const limitMs = lv(d, 3500, 1700)
    const trials: RapidTrial[] = range(14).map(() => {
      const word = rng.int(0, k - 1)
      const ink = rng.chance(congruent) ? word : rng.pick(range(k).filter((i) => i !== word))
      const byWord = rng.chance(switchRate)
      return { visual: { t: 'text', text: cols[word][0], style: 'huge', color: cols[ink][1] }, cue: byWord ? 'WORD' : 'INK', options: cols.map((c) => c[0]), answer: byWord ? word : ink }
    })
    return {
      kind: 'rapid', trials, limitMs, passAcc: 0.85,
      instruction: switchRate ? 'Follow the cue above each word. INK: the colour it is printed in. WORD: what the word says.' : 'Choose the colour of the INK — not the word.',
      explanation: `To pass you need at least 85% correct with an average response under ${(limitMs / 1000).toFixed(1)} s. The conflict between reading and seeing is deliberate: holding to the instruction under interference is the skill being trained.`,
      signature: 'stroop:' + rng.int(0, 1e9),
      parMs: limitMs * 14,
    }
  },
}

const flanker: Generator = {
  id: 'flanker',
  category: 'attention',
  name: 'Centre Focus',
  skill: 'Selective attention',
  minLevel: 4,
  lesson: {
    how: 'A row of arrows appears. Respond to the direction of the CENTRE arrow only; the arrows around it are there to mislead you.',
    tip: 'Fix your eyes on the middle position before each row appears, so the centre arrow is already in focus when it arrives.',
  },
  make(d, rng) {
    const half = d < 40 ? 2 : 3
    const incongruent = lv(d, 40, 70) / 100
    const limitMs = lv(d, 2600, 1200)
    const trials: RapidTrial[] = range(14).map(() => {
      const right = rng.chance(0.5)
      const c = right ? '→' : '←'
      const r = rng.next()
      const f = r < incongruent ? (right ? '←' : '→') : d >= 35 && r < incongruent + 0.15 ? '–' : c
      const mixed = d >= 65 && rng.chance(0.3)
      const side = (n: number) => range(n).map(() => (mixed ? rng.pick(['←', '→']) : f)).join(' ')
      return { visual: { t: 'text', text: `${side(half)} ${c} ${side(half)}`, style: 'huge' }, options: ['←', '→'], answer: right ? 1 : 0 }
    })
    return {
      kind: 'rapid', trials, limitMs, passAcc: 0.85,
      instruction: 'Which way does the CENTRE arrow point?',
      explanation: `To pass you need at least 85% correct with an average response under ${(limitMs / 1000).toFixed(1)} s. Surrounding arrows that point the other way slow almost everyone down; narrowing your focus to the centre reduces that cost.`,
      signature: 'flanker:' + rng.int(0, 1e9),
      parMs: limitMs * 14,
    }
  },
}

const sustained: Generator = {
  id: 'sustained',
  category: 'attention',
  name: 'Vigilance',
  skill: 'Sustained attention',
  minLevel: 13,
  lesson: {
    how: 'Characters appear in a steady stream. Press RESPOND only when the target rule is met, and hold back the rest of the time.',
    tip: 'The stream is deliberately monotonous. Silently naming each item keeps you engaged and makes the target stand out.',
  },
  make(d, rng) {
    const len = lv(d, 24, 40)
    const intervalMs = lv(d, 1500, 1000)
    const mode = d < 35 ? 0 : d < 70 ? 1 : 2
    let items: string[] = [], targets: boolean[] = [], rule = ''
    if (mode === 0) {
      const pool = 'BCDFGHKLMNPRSTV'.split('')
      items = range(len).map(() => (rng.chance(0.22) ? 'X' : rng.pick(pool)))
      targets = items.map((x) => x === 'X')
      rule = 'Press RESPOND every time you see the letter X.'
    } else if (mode === 1) {
      const pool = 'BCDFGHKLMNPRSTV'.split('')
      for (let i = 0; i < len; i++) {
        const r = rng.next()
        if (items[i - 1] === 'A') items.push(r < 0.6 ? 'X' : rng.pick(pool))
        else items.push(r < 0.25 ? 'A' : r < 0.37 ? 'X' : rng.pick(pool))
      }
      targets = items.map((x, i) => x === 'X' && items[i - 1] === 'A')
      rule = 'Press RESPOND only when an X comes directly after an A.'
    } else {
      for (let i = 0; i < len; i++) {
        const prev = Number(items[i - 1])
        if (i > 0 && prev < 9 && rng.chance(0.25)) items.push(String(prev + 1))
        else items.push(String(rng.int(1, 9)))
      }
      targets = items.map((x, i) => i > 0 && Number(x) === Number(items[i - 1]) + 1)
      rule = 'Press RESPOND when a digit is exactly one higher than the digit before it.'
    }
    const n = targets.filter(Boolean).length
    if (n < 4 || n > len * 0.4) throw new Error('target rate')
    return {
      kind: 'stream', items, targets, intervalMs, rule,
      instruction: rule,
      explanation: `There were ${n} targets among ${len} items. Both missed targets and false alarms count against you, so the aim is steady, selective responding rather than speed.`,
      signature: 'sustained:' + items.join(''),
      parMs: len * intervalMs,
    }
  },
}

const findDifferences: Generator = {
  id: 'find-differences',
  category: 'attention',
  name: 'Find the Differences',
  skill: 'Finding differences',
  minLevel: 9,
  lesson: {
    how: 'Two grids of figures look alike. Tap every cell in the right-hand grid that differs from the left-hand grid, then confirm.',
    tip: 'Compare cell by cell in reading order rather than hunting at random, and name what you see ("two blue stars") as you go.',
  },
  make(d, rng) {
    const size = d < 30 ? 3 : d < 60 ? 4 : 5
    const k = lv(d, 2, 5)
    const mk = () => fig({ shape: rng.pick(SHAPES), color: rng.pick(PAL), fill: d < 25 ? 'solid' : rng.pick(FILLS), count: d < 40 ? 1 : rng.int(1, 3) })
    const ref = range(size * size).map(mk)
    const targets = rng.sample(range(size * size), k).sort((a, b) => a - b)
    const items = ref.map((f, i) => {
      if (!targets.includes(i)) return f
      const attr = rng.pick(d < 40 ? ['shape', 'color'] : ['shape', 'color', 'fill', 'count'])
      if (attr === 'shape') return { ...f, shape: rng.pick(SHAPES.filter((s) => s !== f.shape)) }
      if (attr === 'color') return { ...f, color: rng.pick(PAL.filter((c) => c !== f.color)) }
      if (attr === 'fill') return { ...f, fill: rng.pick(FILLS.filter((x) => x !== f.fill)) }
      return { ...f, count: f.count === 3 ? 2 : f.count + 1 }
    })
    return {
      kind: 'pick', rounds: [{ cols: size, items, ref, targets }], mode: 'all', absentOption: false, maxErrors: k >= 4 ? 1 : 0, passAcc: 1, limitMs: 0,
      instruction: `Tap the ${k} cells in the right grid that differ from the left grid.`,
      explanation: `There were ${k} differences. A fixed comparison route — one cell at a time, left grid then right grid — finds them more reliably than scanning freely.`,
      signature: 'find-differences:' + rng.int(0, 1e9),
      parMs: lv(d, 20000, 45000),
    }
  },
}

const CANCEL_SETS = [['d', 'b', 'p', 'q'], ['6', '9', '8', '0'], ['E', 'F', 'L', 'T'], ['M', 'N', 'W', 'V'], ['O', 'Q', 'C', 'G'], ['n', 'u', 'm', 'h']]

const cancellation: Generator = {
  id: 'cancellation',
  category: 'attention',
  name: 'Symbol Cancellation',
  skill: 'Identifying specific symbols',
  minLevel: 22,
  lesson: {
    how: 'A grid is filled with similar-looking characters. Tap every copy of the target character, then confirm.',
    tip: 'Work through the grid line by line like reading a page. Skipping around is the main cause of missed targets.',
  },
  make(d, rng) {
    const cols = lv(d, 6, 10), rows = lv(d, 5, 9)
    const set = rng.shuffle(rng.pick(CANCEL_SETS))
    const target = set[0], others = set.slice(1)
    const n = cols * rows
    const k = Math.max(4, Math.round(n * 0.18))
    const tset = new Set(rng.sample(range(n), k))
    const items = range(n).map((i) => (tset.has(i) ? target : rng.pick(others)))
    const maxErrors = n >= 64 ? 2 : 1
    return {
      kind: 'pick', rounds: [{ cols, items, targets: [...tset].sort((a, b) => a - b), cueText: `Tap every "${target}"` }], mode: 'all', absentOption: false, maxErrors, passAcc: 1, limitMs: 0,
      instruction: `Tap every "${target}" in the grid, then confirm.`,
      explanation: `There were ${k} targets among ${n} characters. Up to ${maxErrors} slip${maxErrors > 1 ? 's are' : ' is'} allowed. Line-by-line scanning keeps accuracy high even when the characters are easy to confuse.`,
      signature: 'cancellation:' + rng.int(0, 1e9),
      parMs: n * lv(d, 700, 450),
    }
  },
}

export const attentionGenerators: Generator[] = [conjunctionSearch, flanker, stroop, findDifferences, sustained, cancellation]
