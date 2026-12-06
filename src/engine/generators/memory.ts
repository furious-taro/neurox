import { clamp, lv, range } from '../rng'
import type { Fig, Generator } from '../types'
import { PAL, SHAPES, fig } from '../figures'

export const WORDS = [
  'anchor', 'apple', 'arrow', 'basket', 'beach', 'bell', 'blanket', 'bottle', 'bridge', 'bucket', 'button', 'cabin', 'camel', 'candle', 'canyon', 'carpet',
  'castle', 'chain', 'cherry', 'chimney', 'circus', 'cliff', 'cloud', 'coffee', 'compass', 'copper', 'cotton', 'cradle', 'crown', 'curtain', 'desert', 'diamond',
  'dolphin', 'dragon', 'drum', 'eagle', 'engine', 'falcon', 'feather', 'fence', 'forest', 'fountain', 'garden', 'glacier', 'glove', 'guitar', 'hammer', 'harbour',
  'helmet', 'honey', 'island', 'jacket', 'jungle', 'kettle', 'kitchen', 'ladder', 'lantern', 'lemon', 'library', 'lizard', 'magnet', 'marble', 'meadow', 'mirror',
  'monkey', 'mountain', 'needle', 'ocean', 'orchard', 'oyster', 'paddle', 'palace', 'pencil', 'pepper', 'piano', 'pillow', 'planet', 'pocket', 'pumpkin', 'rabbit',
  'railway', 'ribbon', 'river', 'rocket', 'saddle', 'sailor', 'salmon', 'scarf', 'shadow', 'shovel', 'silver', 'spider', 'statue', 'stream', 'tunnel', 'turtle',
  'umbrella', 'valley', 'velvet', 'village', 'violin', 'volcano', 'wagon', 'walnut', 'whistle', 'window', 'wizard', 'zipper', 'thunder', 'ticket', 'tiger', 'tower',
]

const digitSpan: Generator = {
  id: 'digit-span',
  category: 'memory',
  name: 'Digit Span',
  skill: 'Number memory',
  minLevel: 1,
  lesson: {
    how: 'Digits appear one at a time. When they disappear, type them back in the same order.',
    tip: 'Chunk the digits into groups of three or four (like a phone number) and repeat the groups under your breath.',
  },
  make(d, rng) {
    const n = lv(d, 4, 12)
    const items: string[] = []
    while (items.length < n) {
      const x = String(rng.int(0, 9))
      if (x !== items[items.length - 1]) items.push(x)
    }
    return {
      kind: 'span', mode: 'forward', items, showMs: lv(d, 1000, 650),
      instruction: 'Memorise the digits, then type them in the same order.',
      explanation: `The sequence was ${items.join(' ')}. Chunking helps: ${items.join('').replace(/(\d{3})(?=\d)/g, '$1 – ')}.`,
      signature: 'digit-span:' + items.join(''),
      parMs: n * 1800,
    }
  },
}

const reverseSpan: Generator = {
  id: 'reverse-span',
  category: 'memory',
  name: 'Reverse Span',
  skill: 'Working memory',
  minLevel: 11,
  lesson: {
    how: 'Digits appear one at a time. Type them back in REVERSE order — last digit first.',
    tip: 'Hold the digits as a picture laid out left to right, then read the picture from right to left instead of re-reciting it.',
  },
  make(d, rng) {
    const n = lv(d, 3, 10)
    const items: string[] = []
    while (items.length < n) {
      const x = String(rng.int(0, 9))
      if (x !== items[items.length - 1]) items.push(x)
    }
    return {
      kind: 'span', mode: 'reverse', items, showMs: lv(d, 1100, 750),
      instruction: 'Memorise the digits, then type them in REVERSE order.',
      explanation: `Shown: ${items.join(' ')}. Reversed: ${items.slice().reverse().join(' ')}. Reversing forces you to hold and transform information at once — the core of working memory.`,
      signature: 'reverse-span:' + items.join(''),
      parMs: n * 2200,
    }
  },
}

const spatialSpan: Generator = {
  id: 'spatial-span',
  category: 'memory',
  name: 'Spatial Span',
  skill: 'Spatial memory',
  minLevel: 2,
  lesson: {
    how: 'Squares light up one after another. Tap the same squares in the same order.',
    tip: 'Trace the path as one continuous line or shape instead of remembering separate squares.',
  },
  make(d, rng) {
    const size = d < 25 ? 3 : d < 60 ? 4 : 5
    const n = clamp(lv(d, 3, 10), 3, size * size - 1)
    const cells = rng.sample(range(size * size), n)
    return {
      kind: 'gridseq', size, cells, ordered: true, showMs: lv(d, 800, 520), maxErrors: 0,
      instruction: 'Watch the squares light up, then tap them in the same order.',
      explanation: `The path had ${n} steps. Linking the squares into one imagined line makes longer paths easier to hold.`,
      signature: 'spatial-span:' + cells.join(','),
      parMs: n * 1500,
    }
  },
}

const patternMemory: Generator = {
  id: 'pattern-memory',
  category: 'memory',
  name: 'Pattern Memory',
  skill: 'Visual memory',
  minLevel: 6,
  lesson: {
    how: 'A pattern of lit squares is shown briefly. Rebuild it from memory — order does not matter.',
    tip: 'Look for familiar shapes in the pattern (an L, a diagonal, a block) rather than counting individual squares.',
  },
  make(d, rng) {
    const size = d < 15 ? 3 : d < 40 ? 4 : d < 70 ? 5 : 6
    const n = clamp(lv(d, 3, 15), 3, Math.floor(size * size * 0.5))
    const cells = rng.sample(range(size * size), n).sort((a, b) => a - b)
    return {
      kind: 'gridseq', size, cells, ordered: false, showMs: lv(d, 2200, 1500) + n * 120, maxErrors: n >= 9 ? 1 : 0,
      instruction: 'Memorise the pattern, then rebuild it.',
      explanation: `The pattern had ${n} lit squares on a ${size}×${size} grid. Grouping squares into larger shapes reduces what you must hold.`,
      signature: 'pattern-memory:' + size + ':' + cells.join(','),
      parMs: n * 1200 + 3000,
    }
  },
}

const wordRecall: Generator = {
  id: 'word-recall',
  category: 'memory',
  name: 'Word Recall',
  skill: 'Word recall',
  minLevel: 8,
  lesson: {
    how: 'Study a list of words shown one at a time. Afterwards, pick out the words you saw from a larger list.',
    tip: 'Link the words into a strange little story or picture. Vivid, connected images are far easier to recall than a bare list.',
  },
  make(d, rng) {
    const n = lv(d, 4, 14)
    const pool = rng.sample(WORDS, n * 2)
    const study = pool.slice(0, n), foils = pool.slice(n)
    return {
      kind: 'words', study, foils, showMs: lv(d, 1800, 1100),
      instruction: 'Memorise each word. Then select every word that was on the list.',
      explanation: `The list was: ${study.join(', ')}.`,
      signature: 'word-recall:' + study.join(','),
      parMs: n * 2500,
    }
  },
}

const LETTERS = 'BCDFGHKLMNPQRST'.split('')

const nBack: Generator = {
  id: 'n-back',
  category: 'memory',
  name: 'N-Back',
  skill: 'N-back',
  minLevel: 19,
  lesson: {
    how: 'Letters appear one by one. Press MATCH whenever the current letter is the same as the one shown N steps earlier.',
    tip: 'Keep a sliding window of the last N letters and update it at every step. Do not try to remember the whole stream.',
  },
  make(d, rng) {
    const n = d < 35 ? 1 : d < 70 ? 2 : 3
    const len = lv(d, 14, 22) + n
    const items: string[] = []
    for (let i = 0; i < len; i++) {
      if (i >= n && rng.chance(0.32)) items.push(items[i - n])
      else {
        let x = rng.pick(LETTERS)
        // At higher levels, sometimes add lures: a repeat at the wrong distance.
        if (d > 50 && i >= n + 1 && rng.chance(0.15)) x = items[i - n - 1]
        while (i >= n && x === items[i - n]) x = rng.pick(LETTERS)
        items.push(x)
      }
    }
    const targets = items.map((x, i) => i >= n && x === items[i - n])
    if (targets.filter(Boolean).length < 3) throw new Error('too few targets')
    return {
      kind: 'stream', items, targets, intervalMs: lv(d, 2400, 1700),
      rule: `Press MATCH when the letter equals the one ${n} step${n > 1 ? 's' : ''} back.`,
      instruction: `${n}-back: respond when the current letter matches the letter ${n} step${n > 1 ? 's' : ''} earlier.`,
      explanation: `Stream: ${items.join(' ')}. Matches were at positions ${targets.map((t, i) => (t ? i + 1 : 0)).filter(Boolean).join(', ')}.`,
      signature: 'n-back:' + items.join(''),
      parMs: len * 2400,
    }
  },
}

const objectLocation: Generator = {
  id: 'object-location',
  category: 'memory',
  name: 'Object Locations',
  skill: 'Remembering locations and objects',
  minLevel: 15,
  lesson: {
    how: 'Several objects are shown on a grid. After they vanish you are shown each object and must tap where it was.',
    tip: 'Bind each object to its place with a quick phrase ("amber star, top corner"). Naming both together beats remembering them separately.',
  },
  make(d, rng) {
    const size = d < 30 ? 3 : d < 65 ? 4 : 5
    const k = clamp(lv(d, 3, 8), 3, 8)
    const combos = rng.shuffle(SHAPES.flatMap((s) => PAL.map((c) => [s, c] as const)))
    // Distinct shapes first so objects are easy to tell apart; colours add detail.
    const used = new Set<string>()
    const figs: Fig[] = []
    for (const [s, c] of combos) {
      if (used.has(s) && figs.length < SHAPES.length) continue
      used.add(s)
      figs.push(fig({ shape: s, color: c }))
      if (figs.length === k) break
    }
    const cells = rng.sample(range(size * size), k)
    return {
      kind: 'locate', size, objects: figs.map((f, i) => ({ fig: f, cell: cells[i] })), showMs: 1500 + k * lv(d, 1100, 750),
      instruction: 'Memorise where each object is. Then place each one back.',
      explanation: `There were ${k} objects on a ${size}×${size} grid. Pairing each object with a location label strengthens the link between "what" and "where".`,
      signature: 'object-location:' + cells.join(',') + figs.map((f) => f.shape[0] + f.color[0]).join(''),
      parMs: k * 4000,
    }
  },
}

const runningOps: Generator = {
  id: 'running-total',
  category: 'memory',
  name: 'Running Total',
  skill: 'Working memory',
  minLevel: 24,
  lesson: {
    how: 'You get a starting number, then a series of operations shown one at a time. Keep the running total in your head and type the final result.',
    tip: 'Update the total immediately at each step and say only the new total to yourself. Let go of the previous numbers.',
  },
  make(d, rng) {
    const n = lv(d, 3, 8)
    const start = rng.int(2, 12)
    let v = start
    const steps: string[] = []
    const trail = [start]
    for (let i = 0; i < n; i++) {
      const canMul = d >= 40 && v <= 40 && rng.chance(0.3)
      if (canMul) { const k = rng.pick([2, 3]); v *= k; steps.push(`× ${k}`) }
      else if (v > 6 && rng.chance(0.45)) { const k = rng.int(2, Math.min(v - 1, lv(d, 6, 19))); v -= k; steps.push(`− ${k}`) }
      else { const k = rng.int(2, lv(d, 8, 25)); v += k; steps.push(`+ ${k}`) }
      trail.push(v)
    }
    return {
      kind: 'running', start, steps, answer: v, stepMs: lv(d, 2200, 1500),
      instruction: 'Keep a running total in your head.',
      explanation: `Start ${start} ${steps.join(' ')} = ${v}. Totals along the way: ${trail.join(' → ')}.`,
      signature: 'running-total:' + start + steps.join(''),
      parMs: n * 2500 + 4000,
    }
  },
}

export const memoryGenerators: Generator[] = [digitSpan, spatialSpan, patternMemory, wordRecall, reverseSpan, objectLocation, nBack, runningOps]
