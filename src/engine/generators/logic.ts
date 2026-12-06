import { Rng, buildOptions, lv, range } from '../rng'
import type { Generator } from '../types'

export const NAMES = ['Ana', 'Ben', 'Cleo', 'Dev', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'Jun', 'Kai', 'Lena', 'Milo', 'Nia', 'Omar', 'Pia', 'Quin', 'Rosa', 'Sam', 'Tess']
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const listAnd = (a: string[]) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1])

export function permutations<T>(a: T[]): T[][] {
  if (a.length <= 1) return [a.slice()]
  const out: T[][] = []
  a.forEach((x, i) => {
    for (const p of permutations([...a.slice(0, i), ...a.slice(i + 1)])) out.push([x, ...p])
  })
  return out
}

/* ------------------------------------------------------------------ */
/* Syllogisms — validated by brute-force model checking                */
/* ------------------------------------------------------------------ */

type Q = 'all' | 'no' | 'some' | 'somenot'
export interface Stmt { q: Q; x: number; y: number }

/** Regions are membership patterns over k terms; a model says which regions are non-empty. */
function regionMask(k: number, pred: (r: number) => boolean): number {
  let m = 0
  for (let r = 0; r < 1 << k; r++) if (pred(r)) m |= 1 << r
  return m >>> 0
}
function holds(k: number, s: Stmt, model: number): boolean {
  const inX = (r: number) => (r >> s.x) & 1, inY = (r: number) => (r >> s.y) & 1
  switch (s.q) {
    case 'all': return (model & regionMask(k, (r) => !!inX(r) && !inY(r))) === 0
    case 'no': return (model & regionMask(k, (r) => !!inX(r) && !!inY(r))) === 0
    case 'some': return (model & regionMask(k, (r) => !!inX(r) && !!inY(r))) !== 0
    case 'somenot': return (model & regionMask(k, (r) => !!inX(r) && !inY(r))) !== 0
  }
}
/** All models (as bitmasks over regions) where every premise holds and every term has at least one member. */
export function syllogismModels(k: number, premises: Stmt[]): number[] {
  const R = 1 << k
  const termMasks = range(k).map((t) => regionMask(k, (r) => !!((r >> t) & 1)))
  const tests = premises.map((s) => {
    const inX = (r: number) => !!((r >> s.x) & 1), inY = (r: number) => !!((r >> s.y) & 1)
    const both = regionMask(k, (r) => inX(r) && inY(r)), xOnly = regionMask(k, (r) => inX(r) && !inY(r))
    return s.q === 'all' ? (m: number) => (m & xOnly) === 0 : s.q === 'no' ? (m: number) => (m & both) === 0 : s.q === 'some' ? (m: number) => (m & both) !== 0 : (m: number) => (m & xOnly) !== 0
  })
  const out: number[] = []
  const total = 2 ** R
  for (let m = 1; m < total; m++) {
    if (termMasks.some((tm) => (m & tm) === 0)) continue
    if (tests.every((t) => t(m))) out.push(m)
  }
  return out
}

const NONSENSE: [string, string][] = [
  ['glorp', 'glorps'], ['zent', 'zents'], ['brim', 'brims'], ['fleek', 'fleeks'], ['dax', 'daxes'], ['wug', 'wugs'], ['torm', 'torms'], ['plim', 'plims'],
  ['kive', 'kives'], ['norp', 'norps'], ['quib', 'quibs'], ['selk', 'selks'], ['vand', 'vands'], ['yorl', 'yorls'], ['mib', 'mibs'], ['tav', 'tavs'],
]

const syllogism: Generator = {
  id: 'syllogism',
  category: 'logic',
  name: 'Syllogisms',
  skill: 'Deductive reasoning',
  minLevel: 1,
  lesson: {
    how: 'You are given statements about made-up groups. Decide which conclusion MUST be true if the statements are true. The words are meaningless on purpose, so only the logic counts.',
    tip: 'Sketch circles for each group. "All A are B" puts A inside B; "No A are B" keeps them apart; "Some A are B" only promises an overlap. A conclusion counts only if it holds in every drawing you can make.',
  },
  make(d, rng) {
    const k = d < 60 ? 3 : rng.pick([3, 4])
    const terms = rng.sample(NONSENSE, k)
    const qs: Q[] = d < 20 ? ['all'] : d < 40 ? ['all', 'all', 'no', 'some'] : ['all', 'all', 'no', 'some', 'somenot']
    const premises: Stmt[] = range(k - 1).map((i) => {
      const flip = d >= 30 && rng.chance(0.35)
      return { q: rng.pick(qs), x: flip ? i + 1 : i, y: flip ? i : i + 1 }
    })
    const a = 0, z = k - 1
    const cands: Stmt[] = [
      { q: 'all', x: a, y: z }, { q: 'all', x: z, y: a }, { q: 'no', x: a, y: z },
      { q: 'some', x: a, y: z }, { q: 'somenot', x: a, y: z }, { q: 'somenot', x: z, y: a },
    ]
    const models = syllogismModels(k, premises)
    if (!models.length) throw new Error('inconsistent premises')
    const entailed = cands.filter((c) => models.every((m) => holds(k, c, m)))
    const open = cands.filter((c) => !entailed.includes(c))
    const wantNone = d >= 25 && rng.chance(0.28)
    if (wantNone !== (entailed.length === 0)) throw new Error('retry for balance')
    const text = (s: Stmt) => {
      const X = terms[s.x][1], Y = terms[s.y][1]
      return s.q === 'all' ? `All ${X} are ${Y}` : s.q === 'no' ? `No ${X} are ${Y}` : s.q === 'some' ? `Some ${X} are ${Y}` : `Some ${X} are not ${Y}`
    }
    const NONE = 'None of these must be true'
    const describeRegion = (r: number) => {
      const inn = range(k).filter((t) => (r >> t) & 1).map((t) => `a ${terms[t][0]}`)
      const out = range(k).filter((t) => !((r >> t) & 1)).map((t) => `a ${terms[t][0]}`)
      return `something that is ${inn.join(' and ')}${out.length ? ` but not ${out.join(' or ')}` : ''}`
    }
    const counter = (s: Stmt) => {
      const pop = (m: number) => { let c = 0; for (let r = 1; r < 1 << k; r++) if ((m >> r) & 1) c++; return c }
      const bad = models.filter((m) => !holds(k, s, m)).sort((p, q) => pop(p) - pop(q))[0]
      const regions = range(1 << k).filter((r) => r > 0 && (bad >> r) & 1)
      return `Counter-example for "${text(s)}": picture a world containing only ${listAnd(regions.map(describeRegion))}. Every given statement is true there, yet "${text(s)}" is false.`
    }
    let options: string[], correctText: string, why: string
    if (entailed.length === 0) {
      const three = rng.sample(open, 3)
      options = [...rng.shuffle(three.map(text)), NONE]
      correctText = NONE
      why = `No listed statement is forced by the premises. ${counter(three[0])}`
    } else {
      const strong = entailed.filter((s) => s.q === 'all' || s.q === 'no')
      const correct = strong.length ? rng.pick(strong) : rng.pick(entailed)
      const two = rng.sample(open, 2)
      options = [...rng.shuffle([text(correct), ...two.map(text)]), NONE]
      correctText = text(correct)
      const [p1, p2] = premises
      if (k === 3 && p1.q === 'all' && p2.q === 'all' && p1.x === 0 && p2.x === 1 && correct.q === 'all')
        why = `Every ${terms[0][0]} is a ${terms[1][0]}, and every ${terms[1][0]} is a ${terms[2][0]} — so every ${terms[0][0]} must be a ${terms[2][0]}.`
      else why = `"${correctText}" holds in every arrangement of the groups that keeps the premises true.`
      why += ` ${counter(two[0])}`
    }
    return {
      kind: 'choice',
      instruction: 'Which conclusion must be true?',
      prompt: premises.map((p) => text(p) + '.').join('\n') + '\n(Every group has at least one member.)',
      options,
      answer: options.indexOf(correctText),
      explanation: why,
      signature: 'syllogism:' + premises.map((p) => p.q + p.x + p.y).join(',') + terms.map((t) => t[0]).join(''),
      parMs: lv(d, 20000, 50000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Conditional reasoning — validated by truth table                    */
/* ------------------------------------------------------------------ */

const STATES: [string, string][] = [
  ['the lamp is on', 'the lamp is off'], ['the door is locked', 'the door is unlocked'], ['the valve is open', 'the valve is closed'],
  ['the alarm is armed', 'the alarm is disarmed'], ['the gate is raised', 'the gate is lowered'], ['the fan is running', 'the fan is stopped'],
  ['the tank is full', 'the tank is empty'], ['the switch is up', 'the switch is down'], ['the signal is green', 'the signal is red'], ['the pump is active', 'the pump is idle'],
]
interface Lit { v: number; pos: boolean }
type Prem =
  | { k: 'imp'; a: Lit; c: Lit; style: number }
  | { k: 'and'; a: Lit; b: Lit; c: Lit }
  | { k: 'or'; a: Lit; b: Lit; c: Lit }
  | { k: 'iff'; a: Lit; c: Lit }

const conditional: Generator = {
  id: 'conditional',
  category: 'logic',
  name: 'If–Then Reasoning',
  skill: 'Conditional reasoning',
  minLevel: 6,
  lesson: {
    how: 'You are given one or more "if… then…" rules and a fact. Decide what must follow — or whether nothing can be concluded.',
    tip: '"If P then Q" lets you conclude Q from P, and "not P" from "not Q". It does NOT let you conclude P from Q, or "not Q" from "not P". When in doubt, try to imagine both outcomes.',
  },
  make(d, rng) {
    const n = d < 35 ? 2 : d < 60 ? 3 : rng.pick([3, 4])
    const st = rng.sample(STATES, n)
    const phrase = (l: Lit) => st[l.v][l.pos ? 0 : 1]
    const neg = (l: Lit): Lit => ({ v: l.v, pos: !l.pos })
    const lit = (v: number): Lit => ({ v, pos: d < 15 ? true : rng.chance(0.75) })
    const prems: Prem[] = []
    const order = rng.shuffle(range(n))
    for (let i = 0; i < n - 1; i++) {
      const a = lit(order[i]), c = lit(order[i + 1])
      if (d >= 70 && rng.chance(0.25)) prems.push({ k: 'iff', a, c })
      else prems.push({ k: 'imp', a, c, style: d < 40 ? 0 : rng.int(0, 2) })
    }
    if (d >= 60 && n >= 3 && rng.chance(0.5)) {
      const [x, y, z] = rng.sample(range(n), 3)
      prems[rng.int(0, prems.length - 1)] = rng.chance(0.6) || d < 75 ? { k: 'and', a: lit(x), b: lit(y), c: lit(z) } : { k: 'or', a: lit(x), b: lit(y), c: lit(z) }
    }
    const val = (l: Lit, m: number) => !!((m >> l.v) & 1) === l.pos
    const truth = (p: Prem, m: number) =>
      p.k === 'imp' ? !val(p.a, m) || val(p.c, m)
      : p.k === 'iff' ? val(p.a, m) === val(p.c, m)
      : p.k === 'and' ? !(val(p.a, m) && val(p.b, m)) || val(p.c, m)
      : !val(p.a, m) || val(p.b, m) || val(p.c, m)
    const say = (p: Prem) => {
      if (p.k === 'iff') return `${cap(phrase(p.a))} if and only if ${phrase(p.c)}.`
      if (p.k === 'and') return `If ${phrase(p.a)} and ${phrase(p.b)}, then ${phrase(p.c)}.`
      if (p.k === 'or') return `If ${phrase(p.a)}, then ${phrase(p.b)} or ${phrase(p.c)} (or both).`
      if (p.style === 1) return `${cap(phrase(p.a))} only if ${phrase(p.c)}.`
      if (p.style === 2) return `Unless ${phrase(p.c)}, ${phrase(neg(p.a))}.`
      return `If ${phrase(p.a)}, then ${phrase(p.c)}.`
    }
    const nFacts = d >= 60 && n === 4 ? 2 : 1
    const factVars = rng.sample(range(n), nFacts)
    const facts: Lit[] = factVars.map((v) => ({ v, pos: rng.chance(0.5) }))
    const qv = rng.pick(range(n).filter((v) => !factVars.includes(v)))
    const models = range(1 << n).filter((m) => prems.every((p) => truth(p, m)) && facts.every((f) => val(f, m)))
    if (!models.length) throw new Error('inconsistent')
    const canT = models.some((m) => (m >> qv) & 1), canF = models.some((m) => !((m >> qv) & 1))
    const status = canT && canF ? 2 : canT ? 0 : 1
    const want = d < 15 ? rng.pick([0, 1]) : rng.pick([0, 1, 2])
    if (status !== want) throw new Error('retry for balance')
    const scenario = (m: number) => range(n).map((v) => st[v][(m >> v) & 1 ? 0 : 1].replace(/^the /, '')).join(', ')
    let why: string
    if (status === 2) {
      const mt = models.find((m) => (m >> qv) & 1)!, mf = models.find((m) => !((m >> qv) & 1))!
      why = `Both outcomes fit every statement. Possible: ${scenario(mt)}. Also possible: ${scenario(mf)}. So nothing is forced.`
      if (n === 2) why += ' Remember: "If P then Q" does not mean "If Q then P", and knowing P is false tells you nothing about Q.'
    } else {
      why = `There ${models.length === 1 ? 'is only one scenario' : `are ${models.length} scenarios`} that fit${models.length === 1 ? 's' : ''} all the statements (${models.slice(0, 3).map(scenario).join(' / ')}${models.length > 3 ? ' / …' : ''}), and in ${models.length === 1 ? 'it' : 'every one'} ${st[qv][status === 0 ? 0 : 1]}.`
      if (n === 2 && prems[0].k === 'imp') {
        const p = prems[0]
        const f = facts[0]
        if (f.v === p.a.v && f.pos === p.a.pos) why = `The "if" part is true, so the "then" part must follow (modus ponens). ` + why
        else if (f.v === p.c.v && f.pos !== p.c.pos) why = `The "then" part is false, so the "if" part cannot be true (modus tollens). ` + why
      }
    }
    const options = [cap(st[qv][0]), cap(st[qv][1]), 'It cannot be determined']
    return {
      kind: 'choice',
      instruction: 'What must be true?',
      prompt: [...prems.map(say), `Fact: ${listAnd(facts.map(phrase))}.`].join('\n'),
      options,
      answer: status,
      explanation: why,
      signature: 'conditional:' + prems.map(say).join('|') + facts.map(phrase).join('|') + qv,
      parMs: lv(d, 15000, 50000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Ordering puzzles — validated over all permutations                  */
/* ------------------------------------------------------------------ */

const COMPARATIVES = [
  ['taller', 'shorter', 'tallest', 'shortest'],
  ['older', 'younger', 'oldest', 'youngest'],
  ['faster', 'slower', 'fastest', 'slowest'],
  ['heavier', 'lighter', 'heaviest', 'lightest'],
]

const ordering: Generator = {
  id: 'ordering',
  category: 'logic',
  name: 'Ordering Puzzles',
  skill: 'Logical sequences',
  minLevel: 3,
  lesson: {
    how: 'Clues compare people two at a time. Combine the clues to answer a question about the overall order.',
    tip: 'Write the names on a line and place them as you read each clue. If two names are never linked by a chain of clues, their order is unknown.',
  },
  make(d, rng) {
    const n = d < 15 ? 3 : d < 40 ? 4 : d < 70 ? 5 : 6
    const names = rng.sample(NAMES, n) // index 0 = greatest
    const [more, less, most, least] = rng.pick(COMPARATIVES)
    const say = ([i, j]: number[]) => (rng.chance(0.5) ? `${names[i]} is ${more} than ${names[j]}.` : `${names[j]} is ${less} than ${names[i]}.`)
    const compare = d >= 45 && rng.chance(0.4)
    let pairs: number[][]
    if (!compare) {
      pairs = range(n - 1).map((i) => [i, i + 1])
      if (d >= 30 && n >= 4 && rng.chance(0.5)) { const i = rng.int(0, n - 3); pairs.push([i, rng.int(i + 2, n - 1)]) }
    } else {
      const all = range(n).flatMap((i) => range(n).filter((j) => j > i).map((j) => [i, j]))
      pairs = rng.sample(all, n - 1)
    }
    pairs = rng.shuffle(pairs)
    const perms = permutations(range(n)).filter((p) => {
      const pos = new Array(n)
      p.forEach((who, rank) => (pos[who] = rank))
      return pairs.every(([i, j]) => pos[i] < pos[j])
    })
    const prompt = pairs.map(say).join('\n')
    if (!compare) {
      if (perms.length !== 1) throw new Error('order not unique')
      const choices: [number, string][] = [[0, most], [n - 1, least]]
      if (d >= 25 && n >= 4) choices.push([1, `second ${most}`], [n - 2, `second ${least}`])
      const [pos, label] = rng.pick(choices)
      const options = rng.shuffle(names)
      return {
        kind: 'choice',
        instruction: `Who is the ${label}?`,
        prompt, options,
        answer: options.indexOf(names[pos]),
        explanation: `Chaining the clues gives one possible order, from ${most} to ${least}: ${names.join(' → ')}. So the ${label} is ${names[pos]}.`,
        signature: 'ordering:' + prompt,
        parMs: lv(d, 15000, 45000),
      }
    }
    const [x, y] = rng.sample(range(n), 2)
    const xFirst = perms.map((p) => p.indexOf(x) < p.indexOf(y))
    const status = xFirst.every(Boolean) ? 0 : xFirst.some(Boolean) ? 2 : 1
    if (status !== rng.pick([0, 1, 2, 2])) throw new Error('retry for balance')
    const show = (p: number[]) => p.map((i) => names[i]).join(' → ')
    const why = status === 2
      ? `No chain of clues links ${names[x]} and ${names[y]}. Both of these orders fit every clue: ${show(perms.find((p) => p.indexOf(x) < p.indexOf(y))!)} and ${show(perms.find((p) => p.indexOf(x) > p.indexOf(y))!)}.`
      : `In every order that fits the clues (for example ${show(perms[0])}), ${names[x]} is ${status === 0 ? more : less} than ${names[y]}.`
    return {
      kind: 'choice',
      instruction: `Is ${names[x]} ${more} than ${names[y]}?`,
      prompt,
      options: ['Yes', 'No', 'It cannot be determined'],
      answer: status,
      explanation: why,
      signature: 'ordering:' + prompt + x + y,
      parMs: lv(d, 15000, 45000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Contradiction hunting — validated over all permutations             */
/* ------------------------------------------------------------------ */

const contradiction: Generator = {
  id: 'contradiction',
  category: 'logic',
  name: 'Find the Contradiction',
  skill: 'Identifying contradictions',
  minLevel: 17,
  lesson: {
    how: 'A set of statements cannot all be true together. Exactly one of them clashes with all the others — find it.',
    tip: 'Build the order from the statements that agree with each other. The contradicting statement is the one that the remaining statements, taken together, rule out.',
  },
  make(d, rng) {
    const n = d < 50 ? 4 : 5
    const m = d < 40 ? 4 : d < 75 ? 5 : 6
    const names = rng.sample(NAMES, n)
    const [more, less] = rng.pick(COMPARATIVES)
    const all = range(n).flatMap((i) => range(n).filter((j) => j > i).map((j) => [i, j]))
    const truths = rng.sample(all, m - 1)
    const lie = rng.pick(all)
    const stmts = rng.shuffle([...truths.map(([i, j]) => ({ i, j, lie: false })), { i: lie[1], j: lie[0], lie: true }])
    const perms = permutations(range(n))
    const sat = (ss: typeof stmts) => perms.some((p) => { const pos = new Array(n); p.forEach((w, r) => (pos[w] = r)); return ss.every((s) => pos[s.i] < pos[s.j]) })
    if (sat(stmts)) throw new Error('no contradiction')
    const removable = stmts.filter((_, k) => sat(stmts.filter((__, q) => q !== k)))
    if (removable.length !== 1 || !removable[0].lie) throw new Error('not unique')
    const text = (s: { i: number; j: number }) => (rng.chance(0.5) ? `${names[s.i]} is ${more} than ${names[s.j]}` : `${names[s.j]} is ${less} than ${names[s.i]}`)
    const options = stmts.map(text)
    const answer = stmts.findIndex((s) => s.lie)
    return {
      kind: 'choice',
      instruction: 'These statements cannot all be true. Which single statement contradicts the rest?',
      options, answer,
      explanation: `Remove "${options[answer]}" and everything else fits one order (${more} first): ${names.join(' → ')}. That statement says the reverse of what the others establish. Removing any other statement still leaves a contradiction.`,
      signature: 'contradiction:' + options.join('|'),
      parMs: lv(d, 25000, 60000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Grid logic (mini "zebra" puzzles) — validated by exhaustive search  */
/* ------------------------------------------------------------------ */

interface Cat { vals: string[]; pred: (v: string) => string; negPred: (v: string) => string; who: (v: string) => string; q: (v: string) => string }
const CATS: Cat[] = [
  { vals: ['cat', 'dog', 'parrot', 'rabbit'], pred: (v) => `owns the ${v}`, negPred: (v) => `does not own the ${v}`, who: (v) => `the ${v} owner`, q: (v) => `Who owns the ${v}?` },
  { vals: ['tea', 'coffee', 'juice', 'milk'], pred: (v) => `drinks ${v}`, negPred: (v) => `does not drink ${v}`, who: (v) => `the ${v} drinker`, q: (v) => `Who drinks ${v}?` },
  { vals: ['red', 'blue', 'green', 'yellow'], pred: (v) => `wears ${v}`, negPred: (v) => `does not wear ${v}`, who: (v) => `the person in ${v}`, q: (v) => `Who wears ${v}?` },
  { vals: ['tennis', 'chess', 'golf', 'rugby'], pred: (v) => `plays ${v}`, negPred: (v) => `does not play ${v}`, who: (v) => `the ${v} player`, q: (v) => `Who plays ${v}?` },
]

const gridLogic: Generator = {
  id: 'grid-logic',
  category: 'logic',
  name: 'Deduction Grid',
  skill: 'Logic puzzles',
  minLevel: 23,
  lesson: {
    how: 'Each person has exactly one item from each category, and no two people share an item. Use the clues to work out who has what.',
    tip: 'Draw a small table and cross out impossibilities. When only one option remains in a row or column, fill it in and re-read the clues.',
  },
  make(d, rng) {
    const n = d < 55 ? 3 : 4
    const names = rng.sample(NAMES, n)
    const [c1, c2] = rng.sample(CATS, 2)
    const cats = [c1, c2].map((c) => ({ ...c, vals: rng.sample(c.vals, n) }))
    // Hidden solution: person i has cats[0].vals[s[0][i]] and cats[1].vals[s[1][i]].
    const sol = [rng.shuffle(range(n)), rng.shuffle(range(n))]
    type State = number[][]
    type Clue = { text: string; test: (s: State) => boolean; direct: boolean; key: string }
    const clues: Clue[] = []
    for (const ci of [0, 1]) for (let p = 0; p < n; p++) for (let v = 0; v < n; v++) {
      const c = cats[ci]
      if (sol[ci][p] === v) clues.push({ text: `${names[p]} ${c.pred(c.vals[v])}.`, test: (s) => s[ci][p] === v, direct: true, key: `${ci}:${v}` })
      else clues.push({ text: `${names[p]} ${c.negPred(c.vals[v])}.`, test: (s) => s[ci][p] !== v, direct: false, key: '' })
    }
    for (let v = 0; v < n; v++) for (let w = 0; w < n; w++) {
      const same = sol[0].indexOf(v) === sol[1].indexOf(w)
      if (same) clues.push({ text: `${cap(cats[0].who(cats[0].vals[v]))} ${cats[1].pred(cats[1].vals[w])}.`, test: (s) => s[0].indexOf(v) === s[1].indexOf(w), direct: false, key: '' })
      else clues.push({ text: `${cap(cats[0].who(cats[0].vals[v]))} ${cats[1].negPred(cats[1].vals[w])}.`, test: (s) => s[0].indexOf(v) !== s[1].indexOf(w), direct: false, key: '' })
    }
    const ps = permutations(range(n))
    const states: State[] = ps.flatMap((a) => ps.map((b) => [a, b]))
    const maxDirect = d < 40 ? 2 : 1
    let chosen: Clue[] = [], left = states, directs = 0
    for (const c of rng.shuffle(clues)) {
      if (left.length === 1) break
      if (c.direct && directs >= maxDirect) continue
      const next = left.filter(c.test)
      if (next.length < left.length) { chosen.push(c); left = next; if (c.direct) directs++ }
    }
    if (left.length !== 1) throw new Error('not unique')
    // Drop redundant clues so every remaining clue matters.
    for (const c of chosen.slice()) {
      const rest = chosen.filter((x) => x !== c)
      if (states.filter((s) => rest.every((r) => r.test(s))).length === 1) chosen = rest
    }
    if (chosen.length > (n === 3 ? 5 : 8)) throw new Error('too many clues')
    const stated = new Set(chosen.map((c) => c.key))
    const qs = rng.shuffle([0, 1].flatMap((ci) => range(n).map((v) => [ci, v]))).filter(([ci, v]) => !stated.has(`${ci}:${v}`))
    const [qc, qv] = qs[0]
    const who = sol[qc].indexOf(qv)
    const options = rng.shuffle(names)
    return {
      kind: 'choice',
      instruction: cats[qc].q(cats[qc].vals[qv]),
      prompt: `${listAnd(names)} each have one of: ${cats[0].vals.join(', ')} — and one of: ${cats[1].vals.join(', ')}. Nobody shares.\n` + rng.shuffle(chosen).map((c) => '• ' + c.text).join('\n'),
      options,
      answer: options.indexOf(names[who]),
      explanation: `Only one arrangement satisfies every clue: ${names.map((nm, p) => `${nm} — ${cats[0].vals[sol[0][p]]}, ${cats[1].vals[sol[1][p]]}`).join('; ')}. Swap any two people's items and at least one clue breaks.`,
      signature: 'grid-logic:' + chosen.map((c) => c.text).join('|'),
      parMs: lv(d, 45000, 120000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Truth-tellers and liars — validated by exhaustive search            */
/* ------------------------------------------------------------------ */

const liars: Generator = {
  id: 'liars',
  category: 'logic',
  name: 'Truth & Lies',
  skill: 'Solving complex problems',
  minLevel: 35,
  lesson: {
    how: 'Each person either always tells the truth or always lies. From what they say, work out who is lying.',
    tip: 'Assume one person is truthful and follow the consequences. If you hit a contradiction, that person must be a liar — start again from there.',
  },
  make(d, rng) {
    const n = d < 70 ? 3 : 4
    const names = rng.sample(NAMES, n)
    type S = { text: string; val: (t: boolean[]) => boolean }
    const stmt = (i: number): S => {
      const others = range(n).filter((j) => j !== i)
      const j = rng.pick(others)
      const k = rng.pick(others.filter((x) => x !== j))
      const liarsCount = (t: boolean[]) => t.filter((x) => !x).length
      const pool: S[] = [
        { text: `${names[j]} is lying.`, val: (t) => !t[j] },
        { text: `${names[j]} tells the truth.`, val: (t) => t[j] },
        { text: `${names[j]} and ${names[k]} are both lying.`, val: (t) => !t[j] && !t[k] },
        { text: `Exactly one of ${names[j]} and ${names[k]} is lying.`, val: (t) => t[j] !== t[k] },
        { text: `${names[j]} and ${names[k]} are the same type.`, val: (t) => t[j] === t[k] },
        { text: 'Exactly one of us is lying.', val: (t) => liarsCount(t) === 1 },
        { text: 'At least two of us are lying.', val: (t) => liarsCount(t) >= 2 },
      ]
      return rng.pick(pool)
    }
    const stmts = range(n).map(stmt)
    const worlds = range(1 << n).map((m) => range(n).map((i) => !!((m >> i) & 1)))
    const ok = worlds.filter((t) => t.every((truthful, i) => stmts[i].val(t) === truthful))
    if (ok.length !== 1) throw new Error('not unique')
    const t = ok[0]
    const label = (w: boolean[]) => {
      const l = range(n).filter((i) => !w[i]).map((i) => names[i])
      return l.length === 0 ? 'Nobody' : l.length === n ? 'All of them' : listAnd(l)
    }
    const { options, answer } = buildOptions(rng, label(t), rng.shuffle(worlds.map(label)), 4, String)
    return {
      kind: 'choice',
      instruction: 'Who is lying?',
      prompt: 'Each person either always tells the truth or always lies.\n' + stmts.map((s, i) => `${names[i]}: "${s.text}"`).join('\n'),
      options, answer,
      explanation: `Only one assignment is consistent. ${stmts.map((s, i) => `${names[i]} (${t[i] ? 'truthful' : 'liar'}) says "${s.text}" — that is ${s.val(t) ? 'true' : 'false'}, as it should be.`).join(' ')} Every other assignment makes a truth-teller say something false or a liar say something true.`,
      signature: 'liars:' + stmts.map((s) => s.text).join('|'),
      parMs: lv(d, 40000, 90000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Rule induction — validated against the whole rule pool              */
/* ------------------------------------------------------------------ */

interface NumRule { text: string; test: (n: number) => boolean; lvl: number }
const digits = (n: number) => [Math.floor(n / 10), n % 10]
const isPrime = (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true }
export const NUM_RULES: NumRule[] = [
  { text: 'even numbers', test: (n) => n % 2 === 0, lvl: 1 },
  { text: 'odd numbers', test: (n) => n % 2 === 1, lvl: 1 },
  { text: 'multiples of 5', test: (n) => n % 5 === 0, lvl: 1 },
  { text: 'multiples of 10', test: (n) => n % 10 === 0, lvl: 1 },
  ...[3, 4, 6, 7, 8, 9, 11].map((k) => ({ text: `multiples of ${k}`, test: (n: number) => n % k === 0, lvl: k === 3 ? 18 : k === 11 ? 28 : 34 })),
  { text: 'square numbers', test: (n) => Number.isInteger(Math.sqrt(n)), lvl: 30 },
  { text: 'prime numbers', test: isPrime, lvl: 45 },
  ...range(9).map((i) => ({ text: `numbers ending in ${i + 1}`, test: (n: number) => n % 10 === i + 1, lvl: 22 })),
  ...range(8).map((i) => ({ text: `numbers whose digits add up to ${i + 5}`, test: (n: number) => digits(n)[0] + digits(n)[1] === i + 5, lvl: 55 })),
  { text: 'numbers whose tens digit is larger than the ones digit', test: (n) => digits(n)[0] > digits(n)[1], lvl: 60 },
  { text: 'numbers whose tens digit is smaller than the ones digit', test: (n) => digits(n)[0] < digits(n)[1], lvl: 60 },
  { text: 'numbers with an even tens digit', test: (n) => digits(n)[0] % 2 === 0, lvl: 66 },
  { text: 'numbers with an odd tens digit', test: (n) => digits(n)[0] % 2 === 1, lvl: 66 },
  { text: 'numbers whose digit sum is even', test: (n) => (digits(n)[0] + digits(n)[1]) % 2 === 0, lvl: 72 },
  { text: 'numbers whose digit sum is odd', test: (n) => (digits(n)[0] + digits(n)[1]) % 2 === 1, lvl: 72 },
  { text: 'numbers whose two digits differ by exactly 1', test: (n) => Math.abs(digits(n)[0] - digits(n)[1]) === 1, lvl: 80 },
  { text: 'numbers where one digit is double the other', test: (n) => { const [a, b] = digits(n); return (a === 2 * b || b === 2 * a) && a + b > 0 }, lvl: 86 },
]

const ruleInduction: Generator = {
  id: 'rule-induction',
  category: 'logic',
  name: 'Secret Rule',
  skill: 'Inductive reasoning',
  minLevel: 11,
  lesson: {
    how: 'Some numbers follow a secret rule and some do not. Infer the rule from the examples, then pick the one new number that follows it.',
    tip: 'Form a guess from the "follows" list, then try to break it with the "does not follow" list. A good hypothesis explains both lists.',
  },
  make(d, rng) {
    const ok = NUM_RULES.filter((r) => r.lvl <= d)
    const rule = ok[ok.length - 1 - Math.floor(rng.next() ** 1.4 * Math.min(ok.length, 14))]
    const nums = range(90).map((i) => i + 10)
    const yes = rng.shuffle(nums.filter(rule.test)), no = rng.shuffle(nums.filter((x) => !rule.test(x)))
    if (yes.length < 5) throw new Error('rule too narrow')
    const pos = yes.slice(0, 4), correct = yes[4]
    const negs = no.slice(0, 4), wrong = no.slice(4, 7)
    const { options, answer } = buildOptions(rng, correct, wrong, 4, String, (a, b) => a - b)
    // Any other rule in the pool that also fits the examples must single out the same option.
    for (const r of NUM_RULES) {
      if (r === rule || !pos.every(r.test) || negs.some(r.test)) continue
      const picks = options.filter(r.test)
      if (picks.length !== 1 || picks[0] !== correct) throw new Error('ambiguous')
    }
    return {
      kind: 'choice',
      instruction: 'Which number also follows the secret rule?',
      prompt: `Follow the rule: ${pos.join(', ')}\nDo NOT follow the rule: ${negs.join(', ')}`,
      options: options.map(String),
      answer,
      explanation: `The rule: ${rule.text}. Of the options, only ${correct} qualifies.`,
      signature: 'rule-induction:' + rule.text + pos.join(','),
      parMs: lv(d, 20000, 50000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Symbol equations                                                    */
/* ------------------------------------------------------------------ */

const SYMS = ['▲', '●', '■', '◆']

export function makeSymbolEquations(d: number, rng: Rng) {
  const n = d < 25 ? 2 : d < 60 ? 3 : 4
  const vals = rng.sample(range(lv(d, 9, 20)).map((i) => i + 1), n)
  const eqs: { text: string; ok: (v: number[]) => boolean }[] = []
  const steps: string[] = []
  const S = SYMS
  let known = 1
  if (d >= 60 && vals[0] !== vals[1]) {
    if (vals[0] < vals[1]) [vals[0], vals[1]] = [vals[1], vals[0]]
    const s = vals[0] + vals[1], df = vals[0] - vals[1]
    eqs.push({ text: `${S[0]} + ${S[1]} = ${s}`, ok: (v) => v[0] + v[1] === s }, { text: `${S[0]} − ${S[1]} = ${df}`, ok: (v) => v[0] - v[1] === df })
    steps.push(`Add the first two equations: 2 × ${S[0]} = ${s + df}, so ${S[0]} = ${vals[0]} and ${S[1]} = ${vals[1]}.`)
    known = 2
  } else {
    const a = vals[0]
    const form = d >= 30 ? rng.int(0, 2) : 0
    if (form === 0) { eqs.push({ text: `${S[0]} + ${S[0]} = ${2 * a}`, ok: (v) => 2 * v[0] === 2 * a }); steps.push(`${S[0]} + ${S[0]} = ${2 * a}, so ${S[0]} = ${a}.`) }
    else if (form === 1) { eqs.push({ text: `${S[0]} × ${S[0]} = ${a * a}`, ok: (v) => v[0] * v[0] === a * a }); steps.push(`${S[0]} × ${S[0]} = ${a * a}, so ${S[0]} = ${a}.`) }
    else { eqs.push({ text: `${S[0]} + ${S[0]} + ${S[0]} = ${3 * a}`, ok: (v) => 3 * v[0] === 3 * a }); steps.push(`Three ${S[0]} make ${3 * a}, so ${S[0]} = ${a}.`) }
  }
  for (let i = known; i < n; i++) {
    const j = rng.int(0, i - 1)
    const x = vals[i], k = vals[j]
    const forms = [0, 2, ...(x !== k ? [1] : []), ...(d >= 45 ? [3] : [])]
    const f = rng.pick(forms)
    if (f === 0) { eqs.push({ text: `${S[j]} + ${S[i]} = ${k + x}`, ok: (v) => v[j] + v[i] === k + x }); steps.push(`${k} + ${S[i]} = ${k + x}, so ${S[i]} = ${x}.`) }
    else if (f === 1) {
      if (x > k) { eqs.push({ text: `${S[i]} − ${S[j]} = ${x - k}`, ok: (v) => v[i] - v[j] === x - k }); steps.push(`${S[i]} − ${k} = ${x - k}, so ${S[i]} = ${x}.`) }
      else { eqs.push({ text: `${S[j]} − ${S[i]} = ${k - x}`, ok: (v) => v[j] - v[i] === k - x }); steps.push(`${k} − ${S[i]} = ${k - x}, so ${S[i]} = ${x}.`) }
    } else if (f === 2) { eqs.push({ text: `${S[j]} × ${S[i]} = ${k * x}`, ok: (v) => v[j] * v[i] === k * x }); steps.push(`${k} × ${S[i]} = ${k * x}, so ${S[i]} = ${x}.`) }
    else { eqs.push({ text: `${S[j]} + ${S[j]} + ${S[i]} = ${2 * k + x}`, ok: (v) => 2 * v[j] + v[i] === 2 * k + x }); steps.push(`${2 * k} + ${S[i]} = ${2 * k + x}, so ${S[i]} = ${x}.`) }
  }
  return { n, vals, eqs, steps, ask: n - 1 }
}

const symbolEquations: Generator = {
  id: 'symbol-equations',
  category: 'logic',
  name: 'Symbol Equations',
  skill: 'Mathematical logic',
  minLevel: 8,
  lesson: {
    how: 'Each symbol stands for a positive whole number. Use the equations to find the value of the requested symbol.',
    tip: 'Start with the equation that contains only one kind of symbol. Substitute what you learn into the next equation, and keep going.',
  },
  make(d, rng) {
    const p = makeSymbolEquations(d, rng)
    if (!p.eqs.every((e) => e.ok(p.vals))) throw new Error('bad equations')
    const shown = d >= 45 ? rng.shuffle(p.eqs) : p.eqs
    return {
      kind: 'numeric',
      instruction: `Each symbol is a positive whole number. What is ${SYMS[p.ask]}?`,
      visual: { t: 'text', text: shown.map((e) => e.text).join('\n'), style: 'equation' },
      answer: p.vals[p.ask],
      explanation: p.steps.join(' '),
      signature: 'symbol-equations:' + p.eqs.map((e) => e.text).join('|'),
      parMs: lv(d, 20000, 60000),
    }
  },
}

export const logicGenerators: Generator[] = [syllogism, ordering, conditional, symbolEquations, ruleInduction, contradiction, gridLogic, liars]
