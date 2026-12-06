import { lv, range } from '../rng'
import type { Fig, Generator, PickRound, RapidTrial } from '../types'
import { FILLS, PAL, SHAPES, fig } from '../figures'
import { makeCalc } from './math'

const speedNote = (acc: number, ms: number) => `To pass you need at least ${Math.round(acc * 100)}% correct with an average response under ${(ms / 1000).toFixed(1)} s.`

const CONFUSE: Record<string, string> = { O: '0', '0': 'O', I: '1', '1': 'I', B: '8', '8': 'B', S: '5', '5': 'S', Z: '2', '2': 'Z', G: '6', '6': 'G', E: 'F', F: 'E', M: 'N', N: 'M', V: 'U', U: 'V', P: 'R', R: 'P', C: 'G', Q: 'O' }
const CHARS = 'ABCDEFGHKMNPRSTUVXZ23456789'.split('')

const symbolMatch: Generator = {
  id: 'symbol-match',
  category: 'speed',
  name: 'Same or Different',
  skill: 'Rapid symbol identification',
  minLevel: 1,
  lesson: {
    how: 'Two codes appear, one above the other. Decide as fast as you can whether they are exactly the same.',
    tip: 'Do not read the codes as words. Sweep your eyes down each column of characters, comparing them in pairs.',
  },
  make(d, rng) {
    const len = lv(d, 3, 9), limitMs = lv(d, 4500, 2000)
    const trials: RapidTrial[] = range(12).map(() => {
      const a = range(len).map(() => rng.pick(CHARS))
      const same = rng.chance(0.5)
      const b = a.slice()
      if (!same) {
        const i = rng.int(0, len - 1)
        if (d >= 30 && len > 3 && rng.chance(0.3) && b[i] !== b[(i + 1) % len]) {
          const j = (i + 1) % len
          ;[b[i], b[j]] = [b[j], b[i]]
        } else {
          let c = d >= 20 && CONFUSE[b[i]] ? CONFUSE[b[i]] : rng.pick(CHARS)
          while (c === b[i]) c = rng.pick(CHARS)
          b[i] = c
        }
      }
      return { visual: { t: 'text', text: a.join(' ') + '\n' + b.join(' '), style: 'mono' }, options: ['Same', 'Different'], answer: same ? 0 : 1 }
    })
    return {
      kind: 'rapid', trials, limitMs, passAcc: 0.85,
      instruction: 'Are the two codes exactly the same?',
      explanation: `${speedNote(0.85, limitMs)} Comparing character by character in vertical pairs is faster and safer than reading each code whole.`,
      signature: 'symbol-match:' + rng.int(0, 1e9),
      parMs: limitMs * 12,
    }
  },
}

const quickCompare: Generator = {
  id: 'quick-compare',
  category: 'speed',
  name: 'Quick Compare',
  skill: 'Quick comparisons',
  minLevel: 3,
  lesson: {
    how: 'Two values appear side by side. Pick the larger one as quickly as possible.',
    tip: 'Compare the most significant part first — the number of digits, then the leading digit. For products, round to the nearest ten before comparing.',
  },
  make(d, rng) {
    const limitMs = lv(d, 3500, 2600)
    const mk = (): [string, number] => {
      const t = d < 25 ? 0 : d < 50 ? rng.int(0, 1) : d < 75 ? rng.int(1, 3) : rng.int(2, 4)
      if (t === 0) { const x = rng.int(10, 99); return [String(x), x] }
      if (t === 1) { const x = rng.int(lv(d, 100, 1000), lv(d, 999, 9999)); return [x.toLocaleString('en-US'), x] }
      if (t === 2) { const x = rng.int(11, 99) / 100; return [x.toFixed(rng.chance(0.5) && Math.round(x * 100) % 10 === 0 ? 1 : 2), x] }
      if (t === 3) { const a = rng.int(3, 12), b = rng.int(3, 12); return [`${a} × ${b}`, a * b] }
      const den = rng.pick([3, 4, 5, 6, 8, 9, 12]), num = rng.int(1, den - 1); return [`${num}/${den}`, num / den]
    }
    const trials: RapidTrial[] = []
    while (trials.length < 12) {
      const [l, lv1] = mk(), [r, rv] = mk()
      if (Math.abs(lv1 - rv) < 1e-9) continue
      trials.push({ visual: { t: 'text', text: `${l}      ${r}`, style: 'huge' }, options: ['Left', 'Right'], answer: lv1 > rv ? 0 : 1 })
    }
    return {
      kind: 'rapid', trials, limitMs, passAcc: 0.85,
      instruction: 'Which value is larger?',
      explanation: `${speedNote(0.85, limitMs)} Look at magnitude first: digit count, then leading digits. Estimate products instead of computing them fully.`,
      signature: 'quick-compare:' + rng.int(0, 1e9),
      parMs: limitMs * 12,
    }
  },
}

const timedCalc: Generator = {
  id: 'timed-calc',
  category: 'speed',
  name: 'True or False Sums',
  skill: 'Timed calculations',
  minLevel: 8,
  lesson: {
    how: 'A finished calculation is shown. Decide quickly whether the result is right or wrong.',
    tip: 'You rarely need the full answer. Check the last digit, or estimate the size — one of the two usually exposes a wrong result.',
  },
  make(d, rng) {
    const limitMs = lv(d, 4500, 3500)
    const trials: RapidTrial[] = range(12).map(() => {
      const c = makeCalc(Math.max(1, Math.round(d * 0.6)), rng)
      const ok = rng.chance(0.5)
      let shown = c.answer
      if (!ok) {
        const deltas = [1, -1, 2, -2, 10, -10].filter((x) => c.answer + x > 0)
        shown = c.answer + rng.pick(deltas.length ? deltas : [1])
      }
      return { visual: { t: 'text', text: `${c.text} = ${shown}`, style: 'huge' }, options: ['True', 'False'], answer: ok ? 0 : 1 }
    })
    return {
      kind: 'rapid', trials, limitMs, passAcc: 0.85,
      instruction: 'Is the calculation correct?',
      explanation: `${speedNote(0.85, limitMs)} Checking the final digit and the rough size is quicker than recalculating everything.`,
      signature: 'timed-calc:' + rng.int(0, 1e9),
      parMs: limitMs * 12,
    }
  },
}

const symbolCode: Generator = {
  id: 'symbol-code',
  category: 'speed',
  name: 'Symbol Coding',
  skill: 'Rapid symbol identification',
  minLevel: 16,
  lesson: {
    how: 'A key pairs each symbol with a digit. Symbols then appear one at a time — answer with the matching digit as fast as you can.',
    tip: 'Spend the first few trials memorising two or three pairs. Every pair you know by heart saves a glance at the key.',
  },
  make(d, rng) {
    const k = d < 30 ? 5 : d < 60 ? 7 : 9
    const limitMs = lv(d, 4200, 1900)
    const combos = rng.shuffle(SHAPES.flatMap((s) => FILLS.slice(0, d < 45 ? 1 : 3).map((f) => fig({ shape: s, fill: f, color: 'white' }))))
    const figs: Fig[] = combos.slice(0, k)
    const digits = range(k).map((i) => String(i + 1))
    const trials: RapidTrial[] = []
    let last = -1
    while (trials.length < 14) {
      const i = rng.int(0, k - 1)
      if (i === last) continue
      last = i
      trials.push({ visual: { t: 'fig', fig: figs[i] }, options: digits, answer: i })
    }
    return {
      kind: 'rapid', trials, limitMs, passAcc: 0.85,
      header: { t: 'key', pairs: figs.map((f, i) => ({ fig: f, label: digits[i] })) },
      instruction: 'Use the key: which digit belongs to the symbol?',
      explanation: `${speedNote(0.85, limitMs)} Speed here comes from learning the key as you go, so that you look up less and less.`,
      signature: 'symbol-code:' + rng.int(0, 1e9),
      parMs: limitMs * 14,
    }
  },
}

const ARROWS = ['←', '→', '↑', '↓']
const OPPOSITE = [1, 0, 3, 2]

const reaction: Generator = {
  id: 'reaction',
  category: 'speed',
  name: 'Decision Speed',
  skill: 'Reaction and decision challenges',
  minLevel: 5,
  lesson: {
    how: 'An arrow appears. Respond with its direction — but when the arrow is amber, respond with the OPPOSITE direction.',
    tip: 'Read the colour first, then the direction. Deciding the rule before the response prevents fast mistakes.',
  },
  make(d, rng) {
    const n = d < 55 ? 2 : 4
    const reverseRate = d < 20 ? 0 : lv(d, 25, 50) / 100
    const limitMs = lv(d, 2600, 1300)
    const opts = ARROWS.slice(0, n)
    const trials: RapidTrial[] = range(14).map(() => {
      const dir = rng.int(0, n - 1), rev = rng.chance(reverseRate)
      return { visual: { t: 'text', text: ARROWS[dir], style: 'huge', color: rev ? '#f5a524' : '#4c9aff' }, cue: rev ? 'AMBER — opposite' : 'BLUE — same', options: opts, answer: rev ? OPPOSITE[dir] : dir }
    })
    return {
      kind: 'rapid', trials, limitMs, passAcc: 0.85,
      instruction: reverseRate ? 'Blue arrow: choose its direction. Amber arrow: choose the OPPOSITE direction.' : 'Choose the direction the arrow points.',
      explanation: `${speedNote(0.85, limitMs)} Mixed rules measure how quickly you can decide, not only how quickly you can react.`,
      signature: 'reaction:' + rng.int(0, 1e9),
      parMs: limitMs * 14,
    }
  },
}

const fastOdd: Generator = {
  id: 'fast-odd',
  category: 'speed',
  name: 'Spot the Odd One',
  skill: 'Fast pattern identification',
  minLevel: 12,
  lesson: {
    how: 'A set of figures appears; all are identical except one. Tap the odd one as quickly as you can.',
    tip: 'Soften your gaze and take in the whole set at once — the odd figure tends to "pop out" before you inspect each one.',
  },
  make(d, rng) {
    const k = d < 25 ? 4 : d < 50 ? 6 : d < 75 ? 9 : 12
    const perRound = lv(d, 4000, 2000)
    const rounds: PickRound[] = range(8).map(() => {
      const base = fig({ shape: rng.pick(SHAPES), color: rng.pick(PAL), fill: rng.pick(FILLS), count: rng.int(1, 3) })
      const attr = rng.pick(d < 30 ? ['shape', 'color'] : d < 60 ? ['shape', 'color', 'fill', 'count'] : ['fill', 'count', 'rot', 'size'])
      let odd: Fig = base
      let basis = base
      if (attr === 'shape') odd = { ...base, shape: rng.pick(SHAPES.filter((s) => s !== base.shape)) }
      else if (attr === 'color') odd = { ...base, color: rng.pick(PAL.filter((c) => c !== base.color)) }
      else if (attr === 'fill') odd = { ...base, fill: rng.pick(FILLS.filter((f) => f !== base.fill)) }
      else if (attr === 'count') odd = { ...base, count: base.count === 3 ? 2 : base.count + 1 }
      else if (attr === 'size') { basis = { ...base, count: 1 }; odd = { ...basis, size: 0.7 } }
      else { basis = { ...base, shape: 'arrow', count: 1, rot: rng.pick([0, 90, 180, 270]) }; odd = { ...basis, rot: basis.rot + rng.pick([45, -45, 90]) } }
      const pos = rng.int(0, k - 1)
      return { cols: k <= 6 ? k / 2 > 2 ? 3 : k : k === 9 ? 3 : 4, items: range(k).map((i) => (i === pos ? odd : basis)), targets: [pos] }
    })
    return {
      kind: 'pick', rounds, mode: 'one', absentOption: false, maxErrors: 0, passAcc: 0.85, limitMs: perRound * 8,
      instruction: 'Tap the figure that differs from the rest.',
      explanation: `To pass you need at least 7 of 8 rounds correct within ${(perRound * 8) / 1000} s in total. Differences get subtler at higher levels: fill, number, size and direction instead of shape and colour.`,
      signature: 'fast-odd:' + rng.int(0, 1e9),
      parMs: perRound * 8,
    }
  },
}

const SCAN_PAIRS = [['Q', 'O'], ['E', 'F'], ['b', 'd'], ['p', 'q'], ['M', 'N'], ['C', 'G'], ['V', 'U'], ['8', '3'], ['6', '9'], ['R', 'P'], ['W', 'M'], ['X', 'K'], ['S', '5'], ['Z', '2']]

const visualScan: Generator = {
  id: 'visual-scan',
  category: 'speed',
  name: 'Visual Scanning',
  skill: 'Visual scanning',
  minLevel: 19,
  lesson: {
    how: 'A grid is filled with one character — except for a single look-alike hiding among them. Find it and tap it.',
    tip: 'Scan in a fixed route, row by row or in a spiral. A systematic route is faster on average than jumping around.',
  },
  make(d, rng) {
    const size = d < 25 ? 4 : d < 50 ? 5 : d < 75 ? 6 : 7
    const perRound = lv(d, 6000, 3500)
    const rounds: PickRound[] = range(6).map(() => {
      const [a, b] = rng.shuffle(rng.pick(SCAN_PAIRS))
      const pos = rng.int(0, size * size - 1)
      return { cols: size, items: range(size * size).map((i) => (i === pos ? a : b)), targets: [pos], cueText: `Find the ${a}` }
    })
    return {
      kind: 'pick', rounds, mode: 'one', absentOption: false, maxErrors: 0, passAcc: 0.8, limitMs: perRound * 6,
      instruction: 'Find and tap the one character that is different.',
      explanation: `To pass you need at least 5 of 6 rounds correct within ${(perRound * 6) / 1000} s in total. A fixed scanning route keeps you from re-checking the same area.`,
      signature: 'visual-scan:' + rng.int(0, 1e9),
      parMs: perRound * 6,
    }
  },
}

export const speedGenerators: Generator[] = [symbolMatch, quickCompare, reaction, timedCalc, fastOdd, symbolCode, visualScan]
