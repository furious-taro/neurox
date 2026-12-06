import { Rng, buildOptions, lv, range } from '../rng'
import type { CellColor, Color, Fig, Fill, Generator, Shape, Visual } from '../types'
import { FILLS, PAL, SHAPES, describeFig, fig, figKey } from '../figures'

const mod = (a: number, n: number) => ((a % n) + n) % n
export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113]
const sign = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`)

/* ------------------------------------------------------------------ */
/* Number sequences                                                    */
/* ------------------------------------------------------------------ */

interface Seq {
  terms: number[]
  next: number
  why: string
}

export function makeSeq(d: number, rng: Rng): Seq {
  const build = (all: number[], shown: number, why: string): Seq => ({ terms: all.slice(0, shown), next: all[shown], why })
  const gaps = (t: number[]) => t.slice(1).map((x, i) => x - t[i])
  const rules: [number, () => Seq][] = [
    [1, () => {
      const k = rng.int(d < 8 ? 1 : 2, lv(d, 4, 19))
      const neg = d >= 10 && rng.chance(0.35)
      const a = neg ? rng.int(k * 6 + 1, k * 6 + 60) : rng.int(1, lv(d, 12, 90))
      return build(range(6).map((i) => a + (neg ? -k : k) * i), 5, `Each term is the previous one ${neg ? 'minus' : 'plus'} ${k}.`)
    }],
    [10, () => {
      const r = d < 45 ? rng.pick([2, 3]) : rng.pick([2, 3, 4, 5])
      const a = rng.int(1, 6)
      return build(range(6).map((i) => a * r ** i), 5, `Each term is the previous one multiplied by ${r}.`)
    }],
    [18, () => {
      const d0 = rng.int(1, 5), s = rng.int(1, lv(d, 2, 6))
      const t = [rng.int(1, 20)]
      for (let i = 0; i < 6; i++) t.push(t[i] + d0 + s * i)
      const g = gaps(t)
      return build(t, 6, `The gaps grow by ${s} each step (${g.slice(0, 5).join(', ')}), so the next gap is ${g[5]}.`)
    }],
    [22, () => {
      const p = rng.int(2, 9)
      let q = rng.int(1, 9) * (rng.chance(0.5) ? -1 : 1)
      if (Math.abs(q) === p) q = q > 0 ? q + 1 : q - 1
      const t = [rng.int(12, 40)]
      for (let i = 0; i < 6; i++) t.push(t[i] + (i % 2 === 0 ? p : q))
      return build(t, 6, `The steps alternate: ${sign(p)}, ${sign(q)}, ${sign(p)}, ${sign(q)}… The next step is ${sign(p)}.`)
    }],
    [28, () => {
      const s = rng.int(1, lv(d, 3, 12)), c = d > 50 ? rng.int(-3, 3) : 0
      return build(range(6).map((i) => (s + i) ** 2 + c), 5, `Consecutive square numbers${c ? ` ${c > 0 ? 'plus' : 'minus'} ${Math.abs(c)}` : ''}: ${s}², ${s + 1}², ${s + 2}²… The next is ${s + 5}²${c ? ` ${sign(c)}` : ''}.`)
    }],
    [32, () => {
      const t = [rng.int(1, 6), rng.int(1, 9)]
      for (let i = 2; i < 7; i++) t.push(t[i - 1] + t[i - 2])
      return build(t, 6, 'Each term is the sum of the two terms before it.')
    }],
    [40, () => {
      const k = rng.pick([2, 3]), c = rng.pick([-3, -2, -1, 1, 2, 3, 4, 5]), a = rng.int(4, 8)
      const t = [a]
      for (let i = 0; i < 5; i++) t.push(t[i] * k + c)
      return build(t, 5, `Each term is the previous one ×${k} ${c > 0 ? '+' : '−'} ${Math.abs(c)}.`)
    }],
    [48, () => {
      const a0 = rng.int(1, 20), ka = rng.int(2, 7), b0 = rng.int(30, 60)
      const dbl = d > 75 && rng.chance(0.5)
      const kb = rng.int(2, 6) * (rng.chance(0.5) ? -1 : 1)
      const A = range(4).map((i) => a0 + ka * i)
      const B = range(4).map((i) => (dbl ? (b0 % 7 + 2) * 2 ** i : b0 + kb * i))
      const t = [A[0], B[0], A[1], B[1], A[2], B[2], A[3], B[3]]
      return build(t, 7, `Two sequences are interleaved. Positions 1, 3, 5, 7: ${A.join(', ')} (${sign(ka)}). Positions 2, 4, 6: ${B.slice(0, 3).join(', ')} (${dbl ? '×2' : sign(kb)}). The next term continues the second one.`)
    }],
    [55, () => {
      if (rng.chance(0.5)) {
        const s = rng.int(1, 3)
        return build(range(6).map((i) => (s + i) ** 3), 5, `Consecutive cubes: ${s}³, ${s + 1}³, ${s + 2}³… The next is ${s + 5}³.`)
      }
      const s = rng.int(1, 5), c = rng.int(0, 4)
      const t = range(7).map((i) => ((s + i) * (s + i + 1)) / 2 + c)
      const g = gaps(t)
      return build(t, 6, `The gaps increase by 1 each time (${g.slice(0, 5).join(', ')}) — triangular numbers${c ? ` plus ${c}` : ''}. The next gap is ${g[5]}.`)
    }],
    [58, () => {
      const s = rng.int(0, 14)
      return build(PRIMES.slice(s, s + 7), 6, 'These are consecutive prime numbers (numbers divisible only by 1 and themselves).')
    }],
    [62, () => {
      const k = rng.pick([2, 3]), c = rng.int(1, 6)
      const t = [rng.int(1, 5)]
      for (let i = 0; i < 6; i++) t.push(i % 2 === 0 ? t[i] * k : t[i] + c)
      return build(t, 6, `The rule alternates: ×${k}, then +${c}. The next step is ×${k}.`)
    }],
    [68, () => {
      const g0 = rng.int(1, 4), r = rng.pick([2, 3])
      const t = [rng.int(1, 20)]
      for (let i = 0; i < 6; i++) t.push(t[i] + g0 * r ** i)
      const g = gaps(t)
      return build(t, 6, `The gaps multiply by ${r} each step (${g.slice(0, 5).join(', ')}), so the next gap is ${g[5]}.`)
    }],
    [72, () => {
      const t = [rng.int(1, 4)]
      for (let i = 0; i < 5; i++) t.push(t[i] * (i + 2))
      return build(t, 5, 'Multiply by 2, then 3, then 4, then 5… The multiplier grows by 1 each step, so the next step is ×6.')
    }],
    [80, () => {
      const t = [rng.int(1, 4), rng.int(1, 5), rng.int(2, 6)]
      for (let i = 3; i < 7; i++) t.push(t[i - 1] + t[i - 2] + t[i - 3])
      return build(t, 6, 'Each term is the sum of the three terms before it.')
    }],
    [84, () => {
      const c = rng.int(1, 4)
      const t = [rng.int(1, 5), rng.int(2, 7)]
      for (let i = 2; i < 7; i++) t.push(t[i - 1] + t[i - 2] + c)
      return build(t, 6, `Each term is the sum of the two terms before it, plus ${c}.`)
    }],
    [88, () => {
      const s = rng.int(0, 5)
      const t = [rng.int(1, 12)]
      for (let i = 0; i < 6; i++) t.push(t[i] + PRIMES[s + i])
      const g = gaps(t)
      return build(t, 6, `The gaps are consecutive primes (${g.slice(0, 5).join(', ')}), so the next gap is ${g[5]}.`)
    }],
    [92, () => {
      const s = rng.int(1, 4)
      const t = [rng.int(1, 12)]
      for (let i = 0; i < 6; i++) t.push(t[i] + (s + i) ** 2)
      const g = gaps(t)
      return build(t, 6, `The gaps are consecutive squares (${g.slice(0, 5).join(', ')}), so the next gap is ${g[5]}.`)
    }],
    [95, () => {
      const k = rng.pick([2, 3])
      const t = [rng.int(2, 5)]
      for (let i = 0; i < 7; i++) t.push(i % 2 === 0 ? t[i] * k : t[i] - (i + 1) / 2)
      return build(t, 7, `The rule alternates ×${k} with a subtraction that grows each time: ×${k}, −1, ×${k}, −2, ×${k}, −3. The next step is ×${k}.`)
    }],
  ]
  const ok = rules.filter((r) => r[0] <= d)
  // Bias towards the most recently introduced rules while keeping older ones in rotation.
  const span = Math.min(ok.length, 6)
  const idx = ok.length - 1 - Math.floor(rng.next() ** 1.6 * span)
  return ok[idx][1]()
}

const numberSequence: Generator = {
  id: 'num-seq',
  category: 'pattern',
  name: 'Number Sequences',
  skill: 'Number sequences',
  minLevel: 1,
  lesson: {
    how: 'A list of numbers follows a hidden rule. Work out the rule and give the number that comes next.',
    tip: 'Write down the gaps between neighbouring terms first. If the gaps are constant it is addition; if the gaps themselves form a pattern, look one level deeper; if terms grow very fast, test multiplication.',
  },
  make(d, rng) {
    const s = makeSeq(d, rng)
    if (!Number.isInteger(s.next) || Math.abs(s.next) > 2_000_000) throw new Error('bad sequence')
    const base = {
      instruction: 'What number comes next?',
      visual: { t: 'text', text: s.terms.join(',  ') + ',  ?', style: 'big' } as Visual,
      explanation: `${s.why} Answer: ${s.next}.`,
      signature: 'num-seq:' + s.terms.join(','),
      parMs: lv(d, 20000, 50000),
    }
    if (d >= 25 && rng.chance(0.6)) return { kind: 'numeric', ...base, answer: s.next }
    const last = s.terms[s.terms.length - 1], prev = s.terms[s.terms.length - 2]
    const naive = last + (last - prev)
    const cands = rng.shuffle([naive, s.next + 1, s.next - 1, s.next + 2, s.next - 2, s.next + 10, s.next - 10, s.next + (last - prev), last + 1, s.next * 2 - last])
    const { options, answer } = buildOptions(rng, s.next, cands, 4, String, (a, b) => a - b)
    return { kind: 'choice', ...base, options: options.map(String), answer }
  },
}

/* ------------------------------------------------------------------ */
/* Letter sequences                                                    */
/* ------------------------------------------------------------------ */

const L = (i: number) => {
  if (i < 0 || i > 25) throw new Error('letter out of range')
  return String.fromCharCode(65 + i)
}

const letterSequence: Generator = {
  id: 'letter-seq',
  category: 'pattern',
  name: 'Letter Sequences',
  skill: 'Abstract pattern recognition',
  minLevel: 9,
  lesson: {
    how: 'Letters follow a rule based on their position in the alphabet. Choose what comes next.',
    tip: 'Convert letters to numbers (A=1, B=2 … Z=26). The task then becomes a number sequence.',
  },
  make(d, rng) {
    const kinds: [number, string][] = [[1, 'step'], [20, 'alt'], [30, 'pairs'], [38, 'grow'], [52, 'inter'], [66, 'alnum']]
    const ok = kinds.filter((k) => k[0] <= d)
    const kind = ok[ok.length - 1 - Math.floor(rng.next() ** 1.5 * Math.min(3, ok.length))][1]
    let terms: string[] = [], next = '', why = '', wrong: string[] = []
    const near = (p: number) => [p + 1, p - 1, p + 2, p - 2, p + 3].filter((x) => x >= 0 && x <= 25).map(L)
    if (kind === 'step') {
      const k = rng.int(1, lv(d, 2, 5)) * (d > 12 && rng.chance(0.4) ? -1 : 1)
      const a = k > 0 ? rng.int(0, 25 - 5 * k) : rng.int(-5 * k, 25)
      const p = range(6).map((i) => a + k * i)
      terms = p.slice(0, 5).map(L); next = L(p[5]); wrong = near(p[5])
      why = `Each letter moves ${Math.abs(k)} place${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'forward' : 'backward'} in the alphabet.`
    } else if (kind === 'alt') {
      const p1 = rng.int(1, 4), p2 = rng.int(1, 3) * (rng.chance(0.5) ? -1 : 1)
      const p = [rng.int(4, 12)]
      for (let i = 0; i < 6; i++) p.push(p[i] + (i % 2 === 0 ? p1 : p2 === -p1 ? p2 - 1 : p2))
      terms = p.slice(0, 6).map(L); next = L(p[6]); wrong = near(p[6])
      why = `The steps alternate between ${sign(p1)} and ${sign(p[2] - p[1])} places.`
    } else if (kind === 'grow') {
      const s = rng.int(1, 2)
      const p = [rng.int(0, 3)]
      for (let i = 0; i < 5; i++) p.push(p[i] + s + i)
      terms = p.slice(0, 5).map(L); next = L(p[5]); wrong = near(p[5])
      why = `The jump grows by one each time: +${s}, +${s + 1}, +${s + 2}, +${s + 3}, so the next jump is +${s + 4}.`
    } else if (kind === 'pairs') {
      const s = rng.int(1, 2), a = rng.int(0, 3)
      const pr = (i: number) => L(a + s * i) + L(25 - a - s * i)
      terms = range(4).map(pr); next = pr(4)
      wrong = [L(a + s * 4) + L(25 - a - s * 3), L(a + s * 3) + L(25 - a - s * 4), L(a + s * 4 + 1) + L(25 - a - s * 4), L(a + s * 4) + L(25 - a - s * 4 - 1), L(25 - a - s * 4) + L(a + s * 4)]
      why = `The first letter moves forward ${s} from the start of the alphabet while the second moves backward ${s} from the end.`
    } else if (kind === 'inter') {
      const a0 = rng.int(0, 5), ka = rng.int(1, 3), b0 = rng.int(18, 25), kb = -rng.int(1, 3)
      const A = range(4).map((i) => a0 + ka * i), B = range(4).map((i) => b0 + kb * i)
      const p = [A[0], B[0], A[1], B[1], A[2], B[2], A[3], B[3]]
      terms = p.slice(0, 7).map(L); next = L(p[7]); wrong = [...near(p[7]), L(A[3] + ka)]
      why = `Two sequences are interleaved: ${A.map(L).join(', ')} (forward ${ka}) and ${B.slice(0, 3).map(L).join(', ')} (backward ${-kb}). The next letter continues the second one.`
    } else {
      const k = rng.int(1, 3), a = rng.int(0, 4), sq = rng.chance(0.5), m = rng.int(2, 5)
      const num = (i: number) => (sq ? (i + 1) ** 2 : m * (i + 1))
      const tm = (i: number) => L(a + k * i) + num(i)
      terms = range(4).map(tm); next = tm(4)
      wrong = [L(a + k * 4) + num(5), L(a + k * 4) + (num(4) + 1), L(a + k * 4 + 1) + num(4), L(a + k * 4 - 1) + num(4), L(a + k * 5) + num(4)]
      why = `The letter moves forward ${k} each time; the number follows ${sq ? 'the squares 1, 4, 9, 16, 25' : `the multiples of ${m}`}.`
    }
    const { options, answer } = buildOptions(rng, next, rng.shuffle(wrong), 4, String)
    return {
      kind: 'choice',
      instruction: 'What comes next?',
      visual: { t: 'text', text: terms.join(',  ') + ',  ?', style: 'big' },
      options, answer,
      explanation: `${why} Answer: ${next}.`,
      signature: 'letter-seq:' + terms.join(''),
      parMs: lv(d, 20000, 45000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Shape sequences                                                     */
/* ------------------------------------------------------------------ */

type Attr = 'shape' | 'color' | 'fill' | 'count' | 'size' | 'rot'
const DOMAIN: Record<Attr, (Shape | Color | Fill | number)[]> = {
  shape: SHAPES,
  color: PAL,
  fill: FILLS,
  count: [1, 2, 3, 4],
  size: [0.5, 0.75, 1],
  rot: [0, 45, 90, 135, 180, 225, 270, 315],
}
const setAttr = (f: Fig, a: Attr, v: unknown): Fig => ({ ...f, [a]: v })
const ATTR_LABEL: Record<Attr, string> = { shape: 'Shape', color: 'Colour', fill: 'Fill', count: 'Count', size: 'Size', rot: 'Direction' }

const shapeSequence: Generator = {
  id: 'shape-seq',
  category: 'pattern',
  name: 'Shape Sequences',
  skill: 'Shape sequences',
  minLevel: 5,
  lesson: {
    how: 'A row of figures changes step by step. Choose the figure that continues the row.',
    tip: 'Track one property at a time: shape, colour, fill, number, size, direction. Each property follows its own simple cycle.',
  },
  make(d, rng) {
    const nAttr = d < 15 ? 1 : d < 45 ? 2 : d < 75 ? 3 : 4
    const useRot = rng.chance(0.4)
    const pool = rng.shuffle<Attr>(useRot ? ['color', 'fill', 'count', 'size'] : ['shape', 'color', 'fill', 'count', 'size'])
    const active: Attr[] = useRot ? ['rot', ...pool.slice(0, nAttr - 1)] : pool.slice(0, nAttr)
    const shown = nAttr === 1 && d < 15 ? 4 : 5
    const maxPer = shown === 4 ? 3 : 4
    const per = () => Math.min(maxPer, d < 30 ? rng.pick([2, 3]) : rng.pick([2, 3, 3, 4]))
    const base = fig({ shape: useRot ? 'arrow' : rng.pick(SHAPES), color: rng.pick(PAL), fill: rng.pick(FILLS) })
    const cyc: Partial<Record<Attr, unknown[]>> = {}
    const notes: string[] = []
    for (const a of active) {
      if (a === 'rot') {
        const step = d < 35 ? rng.pick([90, -90]) : rng.pick([45, 90, 135, -45, -90])
        const r0 = rng.pick([0, 90, 180, 270])
        cyc.rot = range(8).map((i) => mod(r0 + i * step, 360))
        notes.push(`Direction: the arrow turns ${Math.abs(step)}° ${step > 0 ? 'clockwise' : 'anticlockwise'} each step.`)
      } else if (a === 'count') {
        cyc.count = rng.pick(shown === 4 ? [[1, 2, 3], [1, 3], [2, 4], [3, 2, 1]] : [[1, 2, 3], [1, 2, 3, 4], [1, 3], [2, 4], [3, 2, 1], [4, 3, 2, 1]])
        notes.push(`Count: repeats ${cyc.count!.join(', ')}.`)
      } else if (a === 'size') {
        cyc.size = rng.pick([[0.5, 1], [1, 0.5], [0.5, 0.75, 1], [1, 0.75, 0.5]])
        notes.push(`Size: cycles through ${cyc.size!.length} sizes.`)
      } else {
        cyc[a] = rng.sample(DOMAIN[a], per())
        notes.push(`${ATTR_LABEL[a]}: repeats ${cyc[a]!.join(' → ')}.`)
      }
    }
    const at = (i: number) => active.reduce((f, a) => setAttr(f, a, cyc[a]![i % cyc[a]!.length]), base)
    const figs = range(shown).map(at)
    const ans = at(shown)
    const cands: Fig[] = []
    const allAttrs: Attr[] = useRot ? ['rot', 'color', 'fill', 'count', 'size'] : ['shape', 'color', 'fill', 'count', 'size']
    for (const a of [...active, ...rng.shuffle(allAttrs.filter((x) => !active.includes(x)))]) {
      const dom = a === 'rot' ? [0, 90, 180, 270, 45, 135] : cyc[a] && cyc[a]!.length > 1 ? [...cyc[a]!, ...DOMAIN[a]] : DOMAIN[a]
      for (const v of rng.shuffle(dom).slice(0, 3)) cands.push(setAttr(ans, a, v))
    }
    const { options, answer } = buildOptions(rng, ans, cands, d < 50 ? 4 : 6, figKey)
    return {
      kind: 'choice',
      instruction: 'Which figure comes next?',
      visual: { t: 'figs', figs: [...figs, null], cols: shown + 1 },
      options: options.map((f) => ({ t: 'fig', fig: f }) as Visual),
      answer,
      optionCols: options.length > 4 ? 3 : 4,
      explanation: `${notes.join(' ')} The next figure is: ${describeFig(ans)}.`,
      signature: 'shape-seq:' + figs.map(figKey).join(';'),
      parMs: lv(d, 15000, 40000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Matrix reasoning                                                    */
/* ------------------------------------------------------------------ */

type MAttr = 'shape' | 'color' | 'count' | 'fill'
type Rule = 'const' | 'row' | 'col' | 'latin' | 'add'

export function makeMatrix(d: number, rng: Rng) {
  const nAct = d < 12 ? 1 : d < 30 ? 2 : d < 55 ? rng.pick([2, 3]) : d < 80 ? 3 : 4
  const attrs = rng.shuffle<MAttr>(['shape', 'color', 'count', 'fill'])
  const active = attrs.slice(0, nAct)
  const vals: Record<MAttr, unknown[]> = {
    shape: rng.sample(SHAPES, 3),
    color: rng.sample(PAL, 3),
    count: rng.shuffle([1, 2, 3]),
    fill: rng.sample(FILLS, 3),
  }
  const rule: Record<MAttr, Rule> = { shape: 'const', color: 'const', count: 'const', fill: 'const' }
  const lat: Record<MAttr, number> = { shape: 1, color: 1, count: 1, fill: 1 }
  let lastSimple: Rule | null = null
  for (const a of active) {
    const allowed: Rule[] = d < 30 ? ['row', 'col'] : d < 55 ? ['row', 'col', 'latin', 'latin'] : ['latin', 'latin', 'latin', 'row', 'col']
    let r = rng.pick(allowed)
    if (a === 'count' && d >= 55 && rng.chance(0.5)) r = 'add'
    if ((r === 'row' || r === 'col') && lastSimple === r) r = r === 'row' ? 'col' : 'row'
    if (r === 'row' || r === 'col') lastSimple = r
    rule[a] = r
    lat[a] = rng.pick([1, 2])
  }
  const addPairs = rng.sample([[1, 1], [1, 2], [2, 1], [2, 2], [1, 3], [3, 1]], 3)
  const valueAt = (a: MAttr, r: number, c: number): unknown => {
    switch (rule[a]) {
      case 'const': return a === 'count' ? 1 : vals[a][0]
      case 'row': return vals[a][r]
      case 'col': return vals[a][c]
      case 'latin': return vals[a][(r + lat[a] * c) % 3]
      case 'add': return c === 2 ? addPairs[r][0] + addPairs[r][1] : addPairs[r][c]
    }
  }
  const cell = (r: number, c: number): Fig =>
    fig({
      shape: valueAt('shape', r, c) as Shape,
      color: valueAt('color', r, c) as Color,
      count: valueAt('count', r, c) as number,
      fill: valueAt('fill', r, c) as Fill,
    })
  const grid = range(9).map((i) => cell(Math.floor(i / 3), i % 3))
  const missing = d < 45 ? 8 : rng.int(0, 8)
  const notes = active.map((a) => {
    const lab = ATTR_LABEL[a]
    switch (rule[a]) {
      case 'row': return `${lab} is the same along each row.`
      case 'col': return `${lab} is the same down each column.`
      case 'latin': return `${lab}: each of the three values appears exactly once in every row and every column.`
      case 'add': return 'Count: in each row, the first two cells add up to the third.'
      default: return ''
    }
  })
  return { grid, missing, active, rule, vals, notes }
}

const matrix: Generator = {
  id: 'matrix',
  category: 'pattern',
  name: 'Matrix Reasoning',
  skill: 'Matrix reasoning',
  minLevel: 7,
  lesson: {
    how: 'A 3×3 grid of figures follows rules across its rows and columns. One cell is missing — choose the figure that completes the grid.',
    tip: 'Check one property at a time. Is it constant along a row? Down a column? Does each value appear once per row and column? Combine the answers to build the missing cell.',
  },
  make(d, rng) {
    const m = makeMatrix(d, rng)
    const ans = m.grid[m.missing]
    const cands: Fig[] = []
    const all: MAttr[] = ['shape', 'color', 'count', 'fill']
    const dom = (a: MAttr) => (a === 'count' ? [1, 2, 3, 4] : m.rule[a] === 'const' ? DOMAIN[a] : m.vals[a])
    for (const a of [...m.active, ...all.filter((x) => !m.active.includes(x))]) for (const v of rng.shuffle(dom(a))) cands.push(setAttr(ans, a, v))
    const singles = rng.shuffle(cands)
    const doubles = range(8).map(() => {
      const [a, b] = rng.sample(all, 2)
      return setAttr(setAttr(ans, a, rng.pick(dom(a))), b, rng.pick(dom(b)))
    })
    const { options, answer } = buildOptions(rng, ans, [...singles.slice(0, 5), ...doubles, ...singles.slice(5)], d < 50 ? 6 : 8, figKey)
    return {
      kind: 'choice',
      instruction: 'Which figure completes the grid?',
      visual: { t: 'figs', figs: m.grid.map((f, i) => (i === m.missing ? null : f)), cols: 3, frame: true },
      options: options.map((f) => ({ t: 'fig', fig: f }) as Visual),
      answer,
      optionCols: options.length > 6 ? 4 : 3,
      explanation: `${m.notes.join(' ')} The missing cell is: ${describeFig(ans)}.`,
      signature: 'matrix:' + m.grid.map(figKey).join(';') + m.missing,
      parMs: lv(d, 20000, 60000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Odd one out                                                         */
/* ------------------------------------------------------------------ */

const oddOneOut: Generator = {
  id: 'odd-one',
  category: 'pattern',
  name: 'Odd One Out',
  skill: 'Rule discovery',
  minLevel: 2,
  lesson: {
    how: 'All figures but one share a hidden rule. Find the figure that breaks it.',
    tip: 'Some properties vary on purpose to distract you. Look for the property where exactly one figure stands alone.',
  },
  make(d, rng) {
    if (d >= 60 && rng.chance(0.5)) {
      const [s1, s2] = rng.sample(SHAPES.filter((s) => s !== 'star' && s !== 'cross'), 2)
      const outer = rng.shuffle([s1, s1, s1, s2, s2, s2])
      const [c1, c2] = rng.sample(PAL.filter((c) => c !== 'white'), 2)
      const colors = rng.shuffle([c1, c1, c1, c2, c2, c2])
      const odd = rng.int(0, 5)
      const figs = outer.map((o, i) => fig({ shape: o, fill: 'outline', color: colors[i], inner: { shape: i === odd ? (o === s1 ? s2 : s1) : o, color: 'white' } }))
      return {
        kind: 'choice',
        instruction: 'Which figure does not follow the rule shared by the others?',
        options: figs.map((f) => ({ t: 'fig', fig: f }) as Visual),
        answer: odd,
        optionCols: 3,
        explanation: 'In five figures the inner shape matches the outer shape. In the odd one the inner shape is different. Colour varies only as a distraction.',
        signature: 'odd-one:rel:' + figs.map(figKey).join(';'),
        parMs: lv(d, 12000, 30000),
      }
    }
    const attrs = rng.shuffle<MAttr>(['shape', 'color', 'fill', 'count'])
    const ruleAttr = attrs[0]
    const noise = attrs.slice(1, 1 + (d < 20 ? 0 : d < 45 ? 1 : d < 75 ? 2 : 3))
    const [v, vOdd] = rng.sample(DOMAIN[ruleAttr], 2)
    const odd = rng.int(0, 4)
    let figs = range(5).map((i) => setAttr(fig({ shape: rng.pick(SHAPES), color: rng.pick(PAL), fill: rng.pick(FILLS), count: 1 }), ruleAttr, i === odd ? vOdd : v))
    // Constant attributes share one value; noise attributes use a 2–3 split so no figure is unique in them.
    for (const a of attrs.slice(1)) {
      if (noise.includes(a)) {
        const [x, y] = rng.sample(DOMAIN[a], 2)
        const split = rng.shuffle(rng.chance(0.5) ? [x, x, y, y, y] : [x, x, x, y, y])
        figs = figs.map((f, i) => setAttr(f, a, split[i]))
      } else {
        const x = a === 'count' ? 1 : rng.pick(DOMAIN[a])
        figs = figs.map((f) => setAttr(f, a, x))
      }
    }
    return {
      kind: 'choice',
      instruction: 'Which figure is the odd one out?',
      options: figs.map((f) => ({ t: 'fig', fig: f }) as Visual),
      answer: odd,
      optionCols: 5,
      explanation: `${ATTR_LABEL[ruleAttr]} is the rule: four figures are "${v}", the odd one is "${vOdd}".${noise.length ? ` ${noise.map((a) => ATTR_LABEL[a]).join(' and ')} var${noise.length > 1 ? 'y' : 'ies'} only as a distraction — no single figure is unique there.` : ''}`,
      signature: 'odd-one:' + figs.map(figKey).join(';'),
      parMs: lv(d, 8000, 25000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Grid pattern completion                                             */
/* ------------------------------------------------------------------ */

const gridPattern: Generator = {
  id: 'grid-pattern',
  category: 'pattern',
  name: 'Pattern Completion',
  skill: 'Visual pattern completion',
  minLevel: 12,
  lesson: {
    how: 'A coloured grid follows a rule — a repeating cycle or a symmetry. A 2×2 piece is missing. Choose the piece that completes it.',
    tip: 'Look for repetition along rows and diagonals, then test for mirror or rotational symmetry by comparing opposite sides of the grid.',
  },
  make(d, rng) {
    const N = d < 40 ? 4 : d < 72 ? 5 : 6
    const nCol = d < 25 ? 2 : d < 60 ? 3 : 4
    const pal = rng.sample<CellColor>(['blue', 'amber', 'rose', 'teal', 'white'], nCol)
    const types = ['periodic', ...(d >= 15 ? ['mirror'] : []), ...(d >= 45 ? ['rot180'] : []), ...(d >= 60 ? ['diag'] : [])]
    const type = rng.pick(types)
    const g: CellColor[][] = range(N).map(() => range(N).map(() => rng.pick(pal)))
    let why = ''
    let image: (x: number, y: number) => [number, number] = (x, y) => [x, y]
    if (type === 'periodic') {
      const [a, b] = rng.pick([[1, 0], [0, 1], [1, 1], [1, 2], [2, 1], [1, -1]])
      const off = rng.int(0, nCol - 1)
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) g[y][x] = pal[mod(a * x + b * y + off, nCol)]
      why = a && b ? `The colours repeat in a fixed cycle of ${nCol}, shifting position from one row to the next (a diagonal pattern).` : `The colours repeat in a fixed cycle of ${nCol} ${a ? 'along every row' : 'down every column'}.`
    } else if (type === 'mirror') {
      const vertical = rng.chance(0.5)
      image = vertical ? (x, y) => [N - 1 - x, y] : (x, y) => [x, N - 1 - y]
      why = `The grid is mirror-symmetric (${vertical ? 'left half reflects the right half' : 'top half reflects the bottom half'}), so the missing piece is the reflection of the cells opposite it.`
    } else if (type === 'rot180') {
      image = (x, y) => [N - 1 - x, N - 1 - y]
      why = 'The grid looks the same when turned upside down (180° rotational symmetry), so the missing piece matches the cells diagonally opposite, rotated half a turn.'
    } else {
      image = (x, y) => [y, x]
      why = 'The grid is symmetric across the diagonal from top-left to bottom-right: row 1 reads the same as column 1, and so on.'
    }
    if (type !== 'periodic') for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [ix, iy] = image(x, y); g[iy][ix] = g[y][x] }
    // Choose a 2×2 hole whose cells are all determined by visible cells.
    const spots = rng.shuffle(range((N - 1) * (N - 1)))
    let hole: [number, number] | null = null
    for (const s of spots) {
      const mx = s % (N - 1), my = Math.floor(s / (N - 1))
      const inHole = (x: number, y: number) => x >= mx && x < mx + 2 && y >= my && y < my + 2
      let ok = true
      if (type !== 'periodic') for (let y = my; y < my + 2; y++) for (let x = mx; x < mx + 2; x++) { const [ix, iy] = image(x, y); if (inHole(ix, iy)) ok = false }
      if (ok) { hole = [mx, my]; break }
    }
    if (!hole) throw new Error('no valid hole')
    const [mx, my] = hole
    const patch = [g[my][mx], g[my][mx + 1], g[my + 1][mx], g[my + 1][mx + 1]]
    if (type !== 'periodic' && new Set(g.flat()).size < 2) throw new Error('flat grid')
    const cands: CellColor[][] = []
    for (let i = 0; i < 4; i++) for (const c of pal) if (c !== patch[i]) cands.push(patch.map((p, j) => (j === i ? c : p)))
    cands.push([patch[1], patch[0], patch[3], patch[2]], [patch[2], patch[3], patch[0], patch[1]], [patch[3], patch[2], patch[1], patch[0]])
    const { options, answer } = buildOptions(rng, patch, rng.shuffle(cands), 4, (p) => p.join(','))
    const cells = g.flatMap((row, y) => row.map((c, x) => (x >= mx && x < mx + 2 && y >= my && y < my + 2 ? null : c)))
    return {
      kind: 'choice',
      instruction: 'Which 2×2 piece completes the pattern?',
      visual: { t: 'cells', cols: N, cells },
      options: options.map((p) => ({ t: 'cells', cols: 2, cells: p }) as Visual),
      answer,
      optionCols: 4,
      explanation: why,
      signature: 'grid-pattern:' + cells.map((c) => (c ? c[0] : '?')).join(''),
      parMs: lv(d, 15000, 45000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Function machine (rule discovery)                                   */
/* ------------------------------------------------------------------ */

const functionMachine: Generator = {
  id: 'function-machine',
  category: 'pattern',
  name: 'Rule Machine',
  skill: 'Rule discovery',
  minLevel: 14,
  lesson: {
    how: 'A machine turns each input number into an output using one fixed rule. Study the examples, then give the output for a new input.',
    tip: 'Compare how much the output changes when the input changes by 1. A constant change means "multiply and add"; a growing change suggests squaring.',
  },
  make(d, rng) {
    const a = rng.int(2, lv(d, 5, 9)), b = rng.int(1, lv(d, 6, 12))
    const forms: [number, (x: number) => number, string, number][] = [
      [1, (x) => x + b, `output = input + ${b}`, 3],
      [8, (x) => x * a, `output = input × ${a}`, 3],
      [18, (x) => a * x + b, `output = ${a} × input + ${b}`, 3],
      [30, (x) => a * x - b, `output = ${a} × input − ${b}`, 3],
      [40, (x) => x * x, 'output = input²', 3],
      [44, (x) => x * x + b, `output = input² + ${b}`, 3],
      [55, (x) => x * x - x, 'output = input² − input', 3],
      [58, (x) => x * x + x, 'output = input² + input', 3],
      [68, (x) => a * x * x + b, `output = ${a} × input² + ${b}`, 3],
      [74, (x) => a * x * x - b, `output = ${a} × input² − ${b}`, 3],
      [84, (x) => x * x * x, 'output = input³', 4],
      [90, (x) => x * x * x - x, 'output = input³ − input', 4],
    ]
    const ok = forms.filter((f) => f[0] <= d)
    const f = ok[ok.length - 1 - Math.floor(rng.next() ** 1.5 * Math.min(4, ok.length))]
    // n examples with distinct inputs pin down any polynomial rule of degree < n, so the answer is unique among these rules.
    const xs = rng.sample(range(lv(d, 8, 11)).map((i) => i + 1), f[3] + 1)
    const ex = xs.slice(0, f[3]).sort((p, q) => p - q), q = xs[f[3]]
    const ans = f[1](q)
    return {
      kind: 'numeric',
      instruction: 'Work out the rule, then give the missing output.',
      visual: { t: 'table', head: ['Input', 'Output'], rows: [...ex.map((x) => [String(x), String(f[1](x))]), [String(q), '?']] },
      answer: ans,
      explanation: `Rule: ${f[2]}. So ${q} → ${ans}.`,
      signature: `function-machine:${f[2]}:${ex.join(',')}:${q}`,
      parMs: lv(d, 20000, 50000),
    }
  },
}

export const patternGenerators: Generator[] = [numberSequence, oddOneOut, shapeSequence, matrix, letterSequence, gridPattern, functionMachine]
