import { Rng, buildOptions, lv, range } from '../rng'
import type { Generator, Visual } from '../types'
import { NAMES } from './logic'

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
const fmt = (n: number) => n.toLocaleString('en-US')

/* ------------------------------------------------------------------ */
/* Mental arithmetic                                                   */
/* ------------------------------------------------------------------ */

interface Calc { text: string; answer: number; how: string }

export function makeCalc(d: number, rng: Rng): Calc {
  const add = (a: number, b: number): Calc => {
    const tens = Math.floor(b / 10) * 10
    return { text: `${a} + ${b}`, answer: a + b, how: b >= 10 ? `Add in parts: ${a} + ${tens} = ${a + tens}, then + ${b - tens} = ${a + b}.` : `${a} + ${b} = ${a + b}. Start from the larger number and count on.` }
  }
  const sub = (a: number, b: number): Calc => {
    const tens = Math.floor(b / 10) * 10
    return { text: `${a} − ${b}`, answer: a - b, how: b >= 10 ? `Subtract in parts: ${a} − ${tens} = ${a - tens}, then − ${b - tens} = ${a - b}.` : `${a} − ${b} = ${a - b}. Check by adding back: ${a - b} + ${b} = ${a}.` }
  }
  const mul = (a: number, b: number): Calc => {
    if (a < 10 && b < 10) return { text: `${a} × ${b}`, answer: a * b, how: `${a} × ${b} = ${a * b} (times table).` }
    const [big, small] = a >= b ? [a, b] : [b, a]
    if (small < 10) {
      const t = Math.floor(big / 10) * 10
      return { text: `${a} × ${b}`, answer: a * b, how: `Split ${big}: ${t} × ${small} = ${t * small}, ${big - t} × ${small} = ${(big - t) * small}; total ${a * b}.` }
    }
    const t = Math.floor(small / 10) * 10
    return { text: `${a} × ${b}`, answer: a * b, how: `Split ${small}: ${big} × ${t} = ${big * t}, ${big} × ${small - t} = ${big * (small - t)}; total ${fmt(a * b)}.` }
  }
  const div = (q: number, b: number): Calc => ({ text: `${q * b} ÷ ${b}`, answer: q, how: `${b} × ${q} = ${q * b}, so the answer is ${q}.` })
  const forms: (() => Calc)[] =
    d < 8 ? [() => add(rng.int(1, 9), rng.int(1, 9)), () => { const b = rng.int(1, 8); return sub(rng.int(b + 1, b + 9), b) }]
    : d < 18 ? [() => add(rng.int(11, 60), rng.int(2, 9)), () => sub(rng.int(21, 70), rng.int(2, 9)), () => mul(rng.int(2, 5), rng.int(2, 9))]
    : d < 30 ? [() => add(rng.int(12, 59), rng.int(12, 39)), () => { const b = rng.int(11, 39); return sub(rng.int(b + 5, 99), b) }, () => mul(rng.int(3, 9), rng.int(3, 9)), () => div(rng.int(2, 9), rng.int(2, 9))]
    : d < 45 ? [() => add(rng.int(101, 499), rng.int(12, 99)), () => sub(rng.int(101, 499), rng.int(12, 99)), () => mul(rng.int(12, 39), rng.int(2, 6)), () => div(rng.int(11, 19), rng.int(3, 7))]
    : d < 60 ? [
      () => add(rng.int(120, 799), rng.int(120, 799)),
      () => { const b = rng.int(120, 499); return sub(rng.int(b + 50, 999), b) },
      () => mul(rng.int(23, 99), rng.int(6, 9)),
      () => { const a = rng.int(6, 12), b = rng.int(6, 12), c = rng.int(11, 49); return { text: `${a} × ${b} + ${c}`, answer: a * b + c, how: `${a} × ${b} = ${a * b}; plus ${c} = ${a * b + c}.` } },
      () => div(rng.int(21, 99), rng.int(3, 9)),
    ]
    : d < 75 ? [
      () => mul(rng.int(11, 25), rng.int(11, 19)),
      () => { const a = rng.int(12, 48), b = rng.int(12, 48), c = rng.int(3, 9); return { text: `(${a} + ${b}) × ${c}`, answer: (a + b) * c, how: `Brackets first: ${a} + ${b} = ${a + b}; then × ${c} = ${(a + b) * c}.` } },
      () => { const [p, k] = rng.pick([[25, 4], [20, 5], [75, 4], [5, 20], [40, 5], [15, 20]]); const base = k * rng.int(6, 60); return { text: `${p}% of ${base}`, answer: (base * p) / 100, how: `${p}% = ${p / gcd(p, 100)}/${100 / gcd(p, 100)}. ${base} ÷ ${100 / gcd(p, 100)} = ${base / (100 / gcd(p, 100))}${p / gcd(p, 100) > 1 ? `, × ${p / gcd(p, 100)} = ${(base * p) / 100}` : ''}.` } },
      () => add(rng.int(1200, 4999), rng.int(380, 2999)),
    ]
    : d < 90 ? [
      () => mul(rng.int(21, 49), rng.int(13, 39)),
      () => { const n = rng.int(13, 35), t = Math.round(n / 10) * 10, r = n - t; return { text: `${n}²`, answer: n * n, how: `(${t} ${r < 0 ? '−' : '+'} ${Math.abs(r)})² = ${t * t} ${r < 0 ? '−' : '+'} ${2 * t * Math.abs(r)} + ${r * r} = ${n * n}.` } },
      () => { const a = rng.int(6, 15), b = rng.int(6, 15), c = rng.int(3, 9), e = rng.int(3, 9); return { text: `${a} × ${b} − ${c} × ${e}`, answer: a * b - c * e, how: `Multiply first: ${a * b} − ${c * e} = ${a * b - c * e}.` } },
    ]
    : [
      () => mul(rng.int(34, 99), rng.int(23, 99)),
      () => mul(rng.int(123, 999), rng.int(6, 9)),
      () => { const a = rng.int(21, 60), b = rng.int(5, a - 4); return { text: `${a}² − ${b}²`, answer: a * a - b * b, how: `Difference of squares: (${a} − ${b}) × (${a} + ${b}) = ${a - b} × ${a + b} = ${fmt(a * a - b * b)}.` } },
    ]
  return rng.pick(forms)()
}

const arithmetic: Generator = {
  id: 'arithmetic',
  category: 'math',
  name: 'Mental Arithmetic',
  skill: 'Mental arithmetic',
  minLevel: 1,
  lesson: {
    how: 'Calculate in your head and type the answer. No paper, no calculator.',
    tip: 'Break numbers into friendly parts: handle tens and ones separately, or round to a nearby easy number and correct afterwards.',
  },
  make(d, rng) {
    const c = makeCalc(d, rng)
    return {
      kind: 'numeric',
      instruction: 'Calculate in your head.',
      visual: { t: 'text', text: c.text + ' = ?', style: 'huge' },
      answer: c.answer,
      explanation: c.how,
      signature: 'arithmetic:' + c.text,
      parMs: lv(d, 8000, 45000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Missing numbers and operators                                       */
/* ------------------------------------------------------------------ */

const OPS = ['+', '−', '×']
export function evalOps(nums: number[], ops: string[]): number {
  // Standard precedence: multiply first, then add/subtract left to right.
  const terms: number[] = [nums[0]]
  const signs: number[] = [1]
  for (let i = 0; i < ops.length; i++) {
    if (ops[i] === '×') terms[terms.length - 1] *= nums[i + 1]
    else { terms.push(nums[i + 1]); signs.push(ops[i] === '+' ? 1 : -1) }
  }
  return terms.reduce((s, t, i) => s + signs[i] * t, 0)
}

const missingNumber: Generator = {
  id: 'missing-number',
  category: 'math',
  name: 'Missing Pieces',
  skill: 'Number relationships',
  minLevel: 6,
  lesson: {
    how: 'An equation has a gap — either a missing number or missing operators. Find what makes it true.',
    tip: 'Undo the operation: for "? × 7 = 91" divide 91 by 7. For missing operators, estimate the size of the result first; a big result usually needs a multiplication.',
  },
  make(d, rng) {
    if (d >= 20 && rng.chance(0.5)) {
      const n = d < 55 ? 3 : 4
      const nums = range(n).map(() => rng.int(2, lv(d, 9, 15)))
      const combos: string[][] = range(3 ** (n - 1)).map((i) => range(n - 1).map((k) => OPS[Math.floor(i / 3 ** k) % 3]))
      const ops = rng.pick(combos)
      const target = evalOps(nums, ops)
      if (combos.filter((c) => evalOps(nums, c) === target).length !== 1 || target < 0) throw new Error('operators not unique')
      const show = (c: string[]) => nums.map((x, i) => (i ? `${c[i - 1]} ${x}` : `${x}`)).join(' ')
      const { options, answer } = buildOptions(rng, ops, rng.shuffle(combos), 4, (c) => c.join(''))
      return {
        kind: 'choice',
        instruction: 'Which operators make the equation true? (× is done before + and −)',
        visual: { t: 'text', text: nums.join('  ?  ') + `  =  ${target}`, style: 'big' },
        options: options.map(show),
        answer,
        explanation: `${show(ops)} = ${target}. Multiplication is carried out before addition and subtraction. No other combination of +, − and × gives ${target}.`,
        signature: 'missing-number:ops:' + nums.join(',') + ops.join(''),
        parMs: lv(d, 20000, 50000),
      }
    }
    const kind = rng.int(0, 3)
    const a = rng.int(lv(d, 2, 12), lv(d, 9, 99)), b = rng.int(lv(d, 2, 6), lv(d, 9, 40))
    const [text, ans, how] =
      kind === 0 ? [`? + ${b} = ${a + b}`, a, `Undo the addition: ${a + b} − ${b} = ${a}.`]
      : kind === 1 ? [`? − ${b} = ${a}`, a + b, `Undo the subtraction: ${a} + ${b} = ${a + b}.`]
      : kind === 2 ? [`? × ${Math.min(b, 12)} = ${a * Math.min(b, 12)}`, a, `Undo the multiplication: ${a * Math.min(b, 12)} ÷ ${Math.min(b, 12)} = ${a}.`]
      : [`${a * Math.min(b, 12)} ÷ ? = ${a}`, Math.min(b, 12), `${a} × ? = ${a * Math.min(b, 12)}, so ? = ${Math.min(b, 12)}.`]
    return {
      kind: 'numeric',
      instruction: 'What number replaces the question mark?',
      visual: { t: 'text', text: text as string, style: 'huge' },
      answer: ans as number,
      explanation: how as string,
      signature: 'missing-number:' + text,
      parMs: lv(d, 10000, 30000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Estimation                                                          */
/* ------------------------------------------------------------------ */

const round2 = (x: number) => {
  if (x === 0) return 0
  const p = 10 ** (Math.floor(Math.log10(Math.abs(x))) - 1)
  return Math.round(x / p) * p
}
const round1 = (x: number) => {
  const p = 10 ** Math.floor(Math.log10(Math.abs(x)))
  return Math.round(x / p) * p
}

const estimation: Generator = {
  id: 'estimation',
  category: 'math',
  name: 'Estimation',
  skill: 'Estimation',
  minLevel: 11,
  lesson: {
    how: 'Pick the option closest to the true value. You are not expected to compute it exactly — estimate.',
    tip: 'Round each number to one significant digit, calculate with the rounded numbers, and then judge whether you rounded up or down overall.',
  },
  make(d, rng) {
    let text: string, exact: number, how: string
    const t = rng.int(0, d < 30 ? 1 : d < 50 ? 2 : 3)
    if (t === 0) {
      const a = rng.int(12, lv(d, 60, 980)), b = rng.int(12, lv(d, 40, 98))
      text = `${a} × ${b}`; exact = a * b
      how = `Round: ${round1(a)} × ${round1(b)} = ${fmt(round1(a) * round1(b))}. Exact value: ${fmt(exact)}.`
    } else if (t === 1) {
      const xs = range(d < 40 ? 4 : 5).map(() => rng.int(lv(d, 20, 150), lv(d, 99, 990)))
      text = xs.join(' + '); exact = xs.reduce((s, x) => s + x, 0)
      how = `Round each term: ${xs.map(round1).join(' + ')} = ${fmt(xs.map(round1).reduce((s, x) => s + x, 0))}. Exact value: ${fmt(exact)}.`
    } else if (t === 2) {
      const b = rng.int(12, 89), q = rng.int(12, lv(d, 60, 400))
      const a = b * q + rng.int(0, b - 1)
      text = `${fmt(a)} ÷ ${b}`; exact = a / b
      how = `Round: ${fmt(round1(a))} ÷ ${round1(b)} ≈ ${Math.round(round1(a) / round1(b))}. Exact value: about ${exact.toFixed(1)}.`
    } else {
      const n = rng.int(30, lv(d, 400, 9000))
      const r = Math.floor(Math.sqrt(n))
      text = `√${fmt(n)}`; exact = Math.sqrt(n)
      how = `${r}² = ${fmt(r * r)} and ${r + 1}² = ${fmt((r + 1) ** 2)}, so the root lies between ${r} and ${r + 1}: about ${exact.toFixed(1)}.`
    }
    const correct = round2(exact)
    const factors = d < 35 ? [0.25, 0.5, 2, 4] : d < 65 ? [0.5, 0.7, 1.4, 2] : [0.7, 0.8, 1.25, 1.5]
    const opts = [correct, ...rng.sample(factors, 3).map((f) => round2(correct * f))]
    if (new Set(opts).size !== 4) throw new Error('duplicate options')
    const dist = opts.map((o) => Math.abs(o - exact))
    if (dist.slice(1).some((x) => x <= dist[0] * 1.5)) throw new Error('not clearly closest')
    const sorted = opts.slice().sort((p, q) => p - q)
    return {
      kind: 'choice',
      instruction: 'Which value is closest? Estimate — do not calculate exactly.',
      visual: { t: 'text', text: text + ' ≈ ?', style: 'huge' },
      options: sorted.map(fmt),
      answer: sorted.indexOf(correct),
      explanation: how,
      signature: 'estimation:' + text,
      parMs: lv(d, 12000, 20000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Word problems                                                       */
/* ------------------------------------------------------------------ */

interface WP { text: string; answer: number; unit?: string; why: string }

const WORD_PROBLEMS: [number, (rng: Rng, d: number) => WP][] = [
  [1, (rng) => {
    const k = rng.int(2, 6), c = rng.int(2, 9), m = rng.int(k + 1, 12)
    return { text: `${k} notebooks cost ${k * c} coins. How many coins do ${m} notebooks cost?`, answer: m * c, unit: 'coins', why: `One notebook costs ${k * c} ÷ ${k} = ${c} coins, so ${m} cost ${m} × ${c} = ${m * c}.` }
  }],
  [5, (rng) => {
    const v = rng.pick([40, 50, 60, 70, 80, 90]), t = rng.int(2, 6)
    return { text: `A train travels at a steady ${v} km/h. How far does it go in ${t} hours?`, answer: v * t, unit: 'km', why: `Distance = speed × time = ${v} × ${t} = ${v * t} km.` }
  }],
  [10, (rng) => {
    const xs = range(rng.int(3, 4)).map(() => rng.int(4, 30))
    const s = xs.reduce((a, b) => a + b, 0), extra = (xs.length - (s % xs.length)) % xs.length
    xs[0] += extra
    return { text: `What is the average (mean) of ${xs.join(', ')}?`, answer: (s + extra) / xs.length, why: `Sum = ${s + extra}; divided by ${xs.length} values = ${(s + extra) / xs.length}.` }
  }],
  [15, (rng) => {
    const p = rng.pick([10, 20, 25, 50]), base = rng.int(2, 20) * 20
    return { text: `A jacket costs ${base} coins. It is reduced by ${p}%. What is the new price?`, answer: base - (base * p) / 100, unit: 'coins', why: `${p}% of ${base} is ${(base * p) / 100}. ${base} − ${(base * p) / 100} = ${base - (base * p) / 100}.` }
  }],
  [20, (rng) => {
    const a = rng.int(1, 5), b = rng.int(a + 1, 7), unit = rng.int(4, 15)
    if (gcd(a, b) !== 1) return WORD_PROBLEMS[0][1](rng, 1)
    return { text: `${unit * (a + b)} marbles are shared between two friends in the ratio ${a} : ${b}. How many marbles does the larger share contain?`, answer: unit * b, why: `There are ${a} + ${b} = ${a + b} parts, each worth ${unit * (a + b)} ÷ ${a + b} = ${unit}. The larger share is ${b} × ${unit} = ${unit * b}.` }
  }],
  [25, (rng) => {
    const n = rng.int(4, 6), avg = rng.int(10, 30)
    const xs = range(n - 1).map(() => avg + rng.int(-6, 6))
    const miss = avg * n - xs.reduce((a, b) => a + b, 0)
    return { text: `${n} numbers have a mean of ${avg}. ${n - 1} of them are ${xs.join(', ')}. What is the remaining number?`, answer: miss, why: `The total must be ${n} × ${avg} = ${avg * n}. The known numbers add up to ${avg * n - miss}, so the last one is ${miss}.` }
  }],
  [30, (rng) => {
    const [a, b, t] = rng.pick([[6, 3, 2], [12, 4, 3], [10, 15, 6], [12, 6, 4], [20, 5, 4], [30, 6, 5], [24, 8, 6], [20, 30, 12], [18, 9, 6], [15, 30, 10]])
    return { text: `Pump A fills a tank in ${a} hours. Pump B fills the same tank in ${b} hours. How many hours do they need working together?`, answer: t, unit: 'hours', why: `Per hour A fills 1/${a} and B fills 1/${b} of the tank: together 1/${a} + 1/${b} = 1/${t}. So the tank takes ${t} hours.` }
  }],
  [35, (rng) => {
    const p = rng.pick([10, 20, 25, 50]), orig = rng.int(2, 15) * 20
    const now = orig + (orig * p) / 100
    return { text: `After a ${p}% price increase, a ticket costs ${now} coins. What did it cost before the increase?`, answer: orig, unit: 'coins', why: `The new price is ${100 + p}% of the old one. ${now} ÷ ${(100 + p) / 100} = ${orig}. (Subtracting ${p}% of ${now} would be wrong — the percentage applies to the old price.)` }
  }],
  [40, (rng) => {
    const child = rng.int(4, 12), k = rng.int(3, 5), years = rng.int(2, 10)
    const parent = child * k
    return { text: `${rng.pick(NAMES)} is ${k} times as old as their child. In ${years} years the parent will be ${parent + years} years old. How old is the child now?`, answer: child, unit: 'years', why: `The parent is ${parent + years} − ${years} = ${parent} now. ${parent} ÷ ${k} = ${child}.` }
  }],
  [45, (rng) => {
    const n = rng.pick([3, 5]), mid = rng.int(10, 60)
    return { text: `${n} consecutive whole numbers add up to ${mid * n}. What is the largest of them?`, answer: mid + (n - 1) / 2, why: `The middle number is the mean: ${mid * n} ÷ ${n} = ${mid}. The largest is ${mid} + ${(n - 1) / 2} = ${mid + (n - 1) / 2}.` }
  }],
  [50, (rng) => {
    const v1 = rng.pick([40, 50, 60, 70]), v2 = rng.pick([30, 50, 80, 90]), t = rng.int(2, 5)
    return { text: `Two cars start ${(v1 + v2) * t} km apart and drive towards each other at ${v1} km/h and ${v2} km/h. After how many hours do they meet?`, answer: t, unit: 'hours', why: `They close the gap at ${v1} + ${v2} = ${v1 + v2} km/h. ${(v1 + v2) * t} ÷ ${v1 + v2} = ${t} hours.` }
  }],
  [55, (rng) => {
    const cost = rng.int(2, 12) * 20, p = rng.pick([15, 25, 30, 40, 60])
    return { text: `A trader buys a lamp for ${cost} coins and sells it for ${cost + (cost * p) / 100} coins. What is the profit as a percentage of the buying price?`, answer: p, unit: '%', why: `Profit = ${(cost * p) / 100}. As a share of the cost: ${(cost * p) / 100} ÷ ${cost} = ${p}%.` }
  }],
  [60, (rng) => {
    const [v1, v2, avg] = rng.pick([[30, 60, 40], [40, 60, 48], [20, 30, 24], [60, 120, 80], [45, 90, 60]])
    return { text: `A cyclist rides to a village at ${v1} km/h and returns along the same road at ${v2} km/h. What is the average speed for the whole trip?`, answer: avg, unit: 'km/h', why: `More time is spent at the slower speed, so it is not ${(v1 + v2) / 2}. Take a distance of ${(v1 * v2) / gcd(v1, v2)} km each way: time = ${v2 / gcd(v1, v2)} h + ${v1 / gcd(v1, v2)} h; total distance ÷ total time = ${avg} km/h.` }
  }],
  [65, (rng) => {
    const base = rng.int(2, 9) * 100, p = rng.pick([10, 20, 50])
    const after = (base * (100 + p) * (100 + p)) / 10000
    return { text: `A population of ${base} grows by ${p}% in the first year and by ${p}% again in the second year. What is it after two years?`, answer: after, why: `Year 1: ${base} × ${(100 + p) / 100} = ${(base * (100 + p)) / 100}. Year 2: × ${(100 + p) / 100} again = ${after}. The second increase applies to the larger number.` }
  }],
  [70, (rng) => {
    const a = rng.int(2, 5), b = rng.int(2, 5), c = rng.int(2, 6), k = rng.int(2, 6)
    return { text: `${a} workers build ${b} walls in ${c} days. At the same rate, how many days do ${a * k} workers need to build ${b * k * 2} walls?`, answer: c * 2, unit: 'days', why: `${k} times the workers build ${k} times as many walls in the same ${c} days: ${b * k} walls. Twice that (${b * k * 2}) takes twice as long: ${c * 2} days.` }
  }],
  [80, (rng) => {
    const total = rng.int(4, 9) * 10, both = rng.int(3, 9), onlyA = rng.int(8, 20), neither = rng.int(2, 8)
    const onlyB = total - both - onlyA - neither
    if (onlyB < 1) return WORD_PROBLEMS[5][1](rng, 1)
    return { text: `In a group of ${total} people, ${onlyA + both} speak French, ${both} speak both French and Spanish, and ${neither} speak neither. How many speak Spanish?`, answer: onlyB + both, why: `People speaking at least one language: ${total} − ${neither} = ${total - neither}. Only French: ${onlyA + both} − ${both} = ${onlyA}. So Spanish speakers: ${total - neither} − ${onlyA} = ${onlyB + both}.` }
  }],
]

const wordProblems: Generator = {
  id: 'word-problems',
  category: 'math',
  name: 'Numerical Reasoning',
  skill: 'Numerical reasoning',
  minLevel: 4,
  lesson: {
    how: 'Read a short real-world problem and work out the numerical answer.',
    tip: 'Decide what is being asked before touching the numbers. Then find the "one unit" quantity (price of one, distance per hour, one part of a ratio) and scale from there.',
  },
  make(d, rng) {
    const ok = WORD_PROBLEMS.filter((w) => w[0] <= d)
    const w = ok[ok.length - 1 - Math.floor(rng.next() ** 1.5 * Math.min(ok.length, 6))][1](rng, d)
    if (!Number.isInteger(w.answer) || w.answer <= 0) throw new Error('bad answer')
    return {
      kind: 'numeric',
      instruction: 'Solve the problem.',
      prompt: w.text,
      answer: w.answer,
      unit: w.unit,
      explanation: w.why,
      signature: 'word-problems:' + w.text,
      parMs: lv(d, 25000, 75000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Comparing fractions                                                 */
/* ------------------------------------------------------------------ */

const fractionCompare: Generator = {
  id: 'fraction-compare',
  category: 'math',
  name: 'Fraction Sense',
  skill: 'Number relationships',
  minLevel: 16,
  lesson: {
    how: 'Several fractions, decimals or percentages are shown. Pick the largest (or smallest) value.',
    tip: 'Compare each value with a benchmark such as ½. For two close fractions, cross-multiply: a/b is larger than c/d exactly when a × d is larger than c × b.',
  },
  make(d, rng) {
    const D = lv(d, 6, 20)
    const pool: [number, number][] = []
    for (let den = 2; den <= D; den++) for (let num = 1; num < den; num++) if (gcd(num, den) === 1) pool.push([num, den])
    pool.sort((a, b) => a[0] * b[1] - b[0] * a[1])
    const gap = Math.max(1, Math.round(pool.length / lv(d, 5, 28)))
    const start = rng.int(0, Math.max(0, pool.length - 1 - gap * 3))
    const picks = range(4).map((i) => pool[Math.min(pool.length - 1, start + i * gap)])
    if (new Set(picks.map((p) => p[0] / p[1])).size !== 4) throw new Error('not distinct')
    const largest = rng.chance(0.5)
    const show = ([n, den]: [number, number]) => {
      if (d >= 35 && [2, 4, 5, 10, 20].includes(den) && rng.chance(0.5)) return rng.chance(0.5) ? `${(n * 100) / den}%` : String(n / den)
      return `${n}/${den}`
    }
    const order = rng.shuffle(picks)
    const best = largest ? picks[3] : picks[0]
    return {
      kind: 'choice',
      instruction: `Which value is the ${largest ? 'largest' : 'smallest'}?`,
      options: order.map(show),
      answer: order.indexOf(best),
      optionCols: 4,
      explanation: `As decimals: ${picks.map((p) => `${p[0]}/${p[1]} ≈ ${(p[0] / p[1]).toFixed(3)}`).join(', ')}. The ${largest ? 'largest' : 'smallest'} is ${best[0]}/${best[1]}.`,
      signature: 'fraction-compare:' + picks.map((p) => p.join('/')).join(',') + largest,
      parMs: lv(d, 12000, 35000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Table rules (mathematical patterns)                                 */
/* ------------------------------------------------------------------ */

export const TABLE_RULES: { lvl: number; text: string; f: (a: number, b: number) => number }[] = [
  { lvl: 1, text: 'A + B', f: (a, b) => a + b },
  { lvl: 1, text: 'A × B', f: (a, b) => a * b },
  { lvl: 20, text: '2 × A + B', f: (a, b) => 2 * a + b },
  { lvl: 20, text: 'A + 2 × B', f: (a, b) => a + 2 * b },
  { lvl: 28, text: 'A × B + 1', f: (a, b) => a * b + 1 },
  { lvl: 28, text: 'A × B − 1', f: (a, b) => a * b - 1 },
  { lvl: 35, text: '(A + B) × 2', f: (a, b) => (a + b) * 2 },
  { lvl: 42, text: 'A × B + A', f: (a, b) => a * b + a },
  { lvl: 42, text: 'A × B − B', f: (a, b) => a * b - b },
  { lvl: 52, text: 'A² + B', f: (a, b) => a * a + b },
  { lvl: 52, text: 'A² − B', f: (a, b) => a * a - b },
  { lvl: 60, text: '2 × A × B', f: (a, b) => 2 * a * b },
  { lvl: 65, text: 'A² + B²', f: (a, b) => a * a + b * b },
  { lvl: 72, text: '(A + B)²', f: (a, b) => (a + b) ** 2 },
  { lvl: 72, text: '(A − B)²', f: (a, b) => (a - b) ** 2 },
  { lvl: 80, text: 'A × B + A + B', f: (a, b) => a * b + a + b },
  { lvl: 84, text: 'A² − B²', f: (a, b) => a * a - b * b },
  { lvl: 90, text: 'A² × B', f: (a, b) => a * a * b },
]

const tableRule: Generator = {
  id: 'table-rule',
  category: 'math',
  name: 'Number Tables',
  skill: 'Mathematical patterns',
  minLevel: 21,
  lesson: {
    how: 'In every row, the Result is calculated from A and B with the same formula. Find the formula and complete the last row.',
    tip: 'Test simple ideas first: A + B, A × B. If the result is slightly off, look at the leftover — is it constant, or equal to A or B?',
  },
  make(d, rng) {
    const ok = TABLE_RULES.filter((r) => r.lvl <= d)
    const rule = ok[ok.length - 1 - Math.floor(rng.next() ** 1.5 * Math.min(ok.length, 6))]
    const rows: number[][] = []
    const seen = new Set<string>()
    while (rows.length < 4) {
      const a = rng.int(2, 9), b = rng.int(1, 9)
      if (seen.has(`${a},${b}`) || a === b) continue
      seen.add(`${a},${b}`)
      rows.push([a, b])
    }
    const [qa, qb] = rows[3]
    const ans = rule.f(qa, qb)
    for (const r of TABLE_RULES) {
      if (r === rule) continue
      if (rows.slice(0, 3).every(([a, b]) => r.f(a, b) === rule.f(a, b)) && r.f(qa, qb) !== ans) throw new Error('ambiguous rule')
    }
    return {
      kind: 'numeric',
      instruction: 'Find the formula that links A and B to the result, then complete the last row.',
      visual: { t: 'table', head: ['A', 'B', 'Result'], rows: [...rows.slice(0, 3).map(([a, b]) => [String(a), String(b), String(rule.f(a, b))]), [String(qa), String(qb), '?']] } as Visual,
      answer: ans,
      explanation: `Formula: Result = ${rule.text}. For A = ${qa}, B = ${qb} this gives ${ans}.`,
      signature: 'table-rule:' + rule.text + rows.flat().join(','),
      parMs: lv(d, 25000, 60000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Advanced problems                                                   */
/* ------------------------------------------------------------------ */

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1))
const ADVANCED: [number, (rng: Rng) => WP][] = [
  [1, (rng) => { const n = rng.int(10, 40); return { text: `What is the sum of all whole numbers from 1 to ${n}?`, answer: (n * (n + 1)) / 2, why: `Pair the ends: 1 + ${n}, 2 + ${n - 1}… Each pair is ${n + 1}. Formula: ${n} × ${n + 1} ÷ 2 = ${(n * (n + 1)) / 2}.` } }],
  [1, (rng) => { const n = rng.int(5, 15); return { text: `${n} people meet and everyone shakes hands with everyone else exactly once. How many handshakes take place?`, answer: (n * (n - 1)) / 2, why: `Each of ${n} people shakes ${n - 1} hands, which counts every handshake twice: ${n} × ${n - 1} ÷ 2 = ${(n * (n - 1)) / 2}.` } }],
  [35, (rng) => { const n = rng.int(3, 6); return { text: `In how many different orders can ${n} different books be arranged on a shelf?`, answer: fact(n), why: `${range(n).map((i) => n - i).join(' × ')} = ${fact(n)}: ${n} choices for the first place, ${n - 1} for the next, and so on.` } }],
  [40, (rng) => { const g = rng.int(2, 6), a = g * rng.int(2, 5), b = g * rng.int(3, 7); const l = (a * b) / gcd(a, b); return a === b ? ADVANCED[0][1](rng) : { text: `What is the smallest number that is a multiple of both ${a} and ${b}?`, answer: l, why: `The greatest common factor of ${a} and ${b} is ${gcd(a, b)}. LCM = ${a} × ${b} ÷ ${gcd(a, b)} = ${l}.` } }],
  [45, (rng) => { const a = rng.pick([2, 3, 7, 8]), n = rng.int(10, 40); const cyc = range(4).map((i) => a ** (i + 1) % 10); return { text: `What is the last digit of ${a} raised to the power ${n}?`, answer: cyc[(n - 1) % 4], why: `Last digits of powers of ${a} repeat every 4: ${cyc.join(', ')}. ${n} leaves remainder ${n % 4} when divided by 4, which gives ${cyc[(n - 1) % 4]}.` } }],
  [50, (rng) => { const n = rng.int(5, 12); return { text: `How many diagonals does a polygon with ${n} sides have?`, answer: (n * (n - 3)) / 2, why: `From each of the ${n} corners you can draw ${n - 3} diagonals; each is counted twice: ${n} × ${n - 3} ÷ 2 = ${(n * (n - 3)) / 2}.` } }],
  [50, (rng) => { const n = rng.int(5, 10); return { text: `A committee of 3 must be chosen from ${n} people. How many different committees are possible?`, answer: (n * (n - 1) * (n - 2)) / 6, why: `${n} × ${n - 1} × ${n - 2} ordered picks, divided by the 6 orders of the same three people: ${(n * (n - 1) * (n - 2)) / 6}.` } }],
  [55, (rng) => { const a = rng.pick([2, 3, 4]), b = rng.pick([5, 7]), N = rng.int(5, 12) * 10; const x = Math.floor(N / a), y = Math.floor(N / b), z = Math.floor(N / (a * b / gcd(a, b))); return { text: `How many whole numbers from 1 to ${N} are divisible by ${a} or by ${b} (or both)?`, answer: x + y - z, why: `Divisible by ${a}: ${x}. By ${b}: ${y}. By both (counted twice): ${z}. Total: ${x} + ${y} − ${z} = ${x + y - z}.` } }],
  [60, (rng) => { const s = rng.int(3, 11); return { text: `Two ordinary dice are rolled. How many of the 36 possible outcomes give a total of ${s}?`, answer: 6 - Math.abs(7 - s), why: `List the pairs: the first die can be anything that leaves the second between 1 and 6. That gives ${6 - Math.abs(7 - s)} pairs.` } }],
  [62, (rng) => { const a = rng.int(2, 6), n = rng.int(5, 12), m = rng.pick([5, 7, 9, 11]); let r = 1; const seq: number[] = []; for (let i = 0; i < n; i++) { r = (r * a) % m; seq.push(r) } return gcd(a, m) !== 1 ? ADVANCED[1][1](rng) : { text: `What is the remainder when ${a} raised to the power ${n} is divided by ${m}?`, answer: r, why: `Multiply step by step, keeping only remainders modulo ${m}: ${seq.join(', ')}. The last value is ${r}.` } }],
  [65, (rng) => { const n = rng.pick([5, 6, 8, 9, 10, 12]); return { text: `What is the size, in degrees, of each interior angle of a regular polygon with ${n} sides?`, answer: ((n - 2) * 180) / n, unit: '°', why: `Interior angles sum to (${n} − 2) × 180 = ${(n - 2) * 180}°. Divided by ${n} equal angles: ${((n - 2) * 180) / n}°.` } }],
  [70, (rng) => { const N = rng.pick([36, 48, 60, 72, 84, 90, 96, 100, 120, 144, 180]); const c = range(N).filter((i) => N % (i + 1) === 0).length; return { text: `How many positive whole numbers divide ${N} exactly (including 1 and ${N})?`, answer: c, why: `Write ${N} as a product of primes, add 1 to each exponent and multiply them. Listing also works: ${range(N).map((i) => i + 1).filter((i) => N % i === 0).join(', ')} — ${c} divisors.` } }],
  [75, (rng) => { const a = rng.int(2, 9), dd = rng.int(2, 7), n = rng.int(8, 20); const last = a + (n - 1) * dd; return { text: `A sequence starts at ${a} and increases by ${dd} each time. What is the sum of its first ${n} terms?`, answer: (n * (a + last)) / 2, why: `The ${n}th term is ${a} + ${n - 1} × ${dd} = ${last}. Sum = ${n} × (first + last) ÷ 2 = ${n} × ${a + last} ÷ 2 = ${(n * (a + last)) / 2}.` } }],
  [80, (rng) => { const n = rng.int(6, 12); return { text: `What is 1 + 2 + 4 + 8 + … + ${2 ** n} (each term double the previous)?`, answer: 2 ** (n + 1) - 1, why: `A sum of doubling terms is always one less than the next term: 2 × ${2 ** n} − 1 = ${2 ** (n + 1) - 1}.` } }],
  [85, (rng) => { const n = rng.int(20, 100); const z = Math.floor(n / 5) + Math.floor(n / 25); return { text: `How many zeros does ${n}! (the product of all whole numbers from 1 to ${n}) end with?`, answer: z, why: `Each trailing zero needs a factor 5 (twos are plentiful). Multiples of 5 up to ${n}: ${Math.floor(n / 5)}; multiples of 25 add one more each: ${Math.floor(n / 25)}. Total ${z}.` } }],
  [90, (rng) => { const k = rng.int(6, 19); const c = Math.floor(999 / k) - Math.floor(99 / k); return { text: `How many three-digit numbers are divisible by ${k}?`, answer: c, why: `Multiples of ${k} up to 999: ${Math.floor(999 / k)}. Up to 99: ${Math.floor(99 / k)}. Difference: ${c}.` } }],
]

const advanced: Generator = {
  id: 'advanced-math',
  category: 'math',
  name: 'Problem Solving',
  skill: 'Advanced problem solving',
  minLevel: 31,
  lesson: {
    how: 'Harder problems from counting, number theory and geometry. Each has a neat idea that makes it manageable.',
    tip: 'Try a small version of the problem first (3 people instead of 12) and look for the pattern. Then scale the pattern up.',
  },
  make(d, rng) {
    const ok = ADVANCED.filter((w) => w[0] <= d)
    const w = ok[ok.length - 1 - Math.floor(rng.next() ** 1.4 * Math.min(ok.length, 7))][1](rng)
    if (!Number.isInteger(w.answer) || w.answer < 0) throw new Error('bad answer')
    return {
      kind: 'numeric',
      instruction: 'Solve the problem.',
      prompt: w.text,
      answer: w.answer,
      unit: w.unit,
      explanation: w.why,
      signature: 'advanced-math:' + w.text,
      parMs: lv(d, 40000, 90000),
    }
  },
}

export const mathGenerators: Generator[] = [arithmetic, wordProblems, missingNumber, estimation, fractionCompare, tableRule, advanced]
