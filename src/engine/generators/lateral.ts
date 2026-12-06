import { Rng, buildOptions, lv } from '../rng'
import type { Generator } from '../types'
import { COMMON_LINKS, FLUENCY, LATERAL_SEQS, RIDDLES, TRIADS } from '../data/lateral'

const tier3 = (d: number) => (d < 25 ? 1 : d < 55 ? 2 : 3)

const riddle: Generator = {
  id: 'lateral-puzzle',
  category: 'lateral',
  name: 'Lateral Puzzles',
  skill: 'Lateral thinking puzzles',
  minLevel: 1,
  lesson: {
    how: 'A short situation seems impossible or has an obvious-looking answer. Find the explanation that actually fits every word of the puzzle.',
    tip: 'Hunt for the assumption you made without noticing. Re-read each word and ask: "Did the puzzle really say that, or did I add it?"',
  },
  make(d, rng) {
    const t = tier3(d)
    const r = rng.pick(RIDDLES.filter((x) => x.tier <= t && x.tier >= t - 1))
    const options = rng.shuffle(r.options)
    return {
      kind: 'choice',
      instruction: 'Choose the best explanation.',
      prompt: r.q,
      options,
      answer: options.indexOf(r.options[0]),
      explanation: r.why,
      signature: 'lateral-puzzle:' + r.q.slice(0, 40),
      parMs: lv(d, 25000, 50000),
    }
  },
}

const remoteAssoc: Generator = {
  id: 'remote-associates',
  category: 'lateral',
  name: 'Linking Ideas',
  skill: 'Creative connections',
  minLevel: 13,
  lesson: {
    how: 'Three words are shown. Find the single word that forms a familiar word or phrase with each of them.',
    tip: 'Do not fix on the first association. Let each cue suggest several partners, and look for the one that appears on all three lists.',
  },
  make(d, rng) {
    const [a, b, c, ans] = rng.pick(TRIADS)
    const { options, answer } = buildOptions(rng, ans, rng.shuffle(TRIADS.map((t) => t[3])), 4, String)
    return {
      kind: 'choice',
      instruction: 'Which word connects all three?',
      visual: { t: 'text', text: `${a.toUpperCase()}   ·   ${b.toUpperCase()}   ·   ${c.toUpperCase()}`, style: 'big' },
      options, answer,
      explanation: `"${ans}" pairs with each cue: ${a}, ${b} and ${c}.`,
      signature: 'remote-associates:' + ans + a,
      parMs: lv(d, 15000, 30000),
    }
  },
}

const commonLink: Generator = {
  id: 'common-link',
  category: 'lateral',
  name: 'Hidden Connections',
  skill: 'Abstract thinking',
  minLevel: 23,
  lesson: {
    how: 'Three unrelated-looking things share something. Choose the statement that is true of all three.',
    tip: 'Think about the parts of each thing and the words used to name those parts. The link is often a word with several meanings.',
  },
  make(d, rng) {
    const c = rng.pick(COMMON_LINKS)
    const options = rng.shuffle(c.options)
    return {
      kind: 'choice',
      instruction: 'What do all three have in common?',
      visual: { t: 'text', text: c.items, style: 'big' },
      options,
      answer: options.indexOf(c.options[0]),
      explanation: c.why,
      signature: 'common-link:' + c.items,
      parMs: lv(d, 15000, 30000),
    }
  },
}

const lateralSeq: Generator = {
  id: 'lateral-sequence',
  category: 'lateral',
  name: 'Sideways Sequences',
  skill: 'Unusual problem solving',
  minLevel: 27,
  lesson: {
    how: 'These sequences do not follow arithmetic. The rule comes from everyday knowledge — calendars, language, keyboards and the like.',
    tip: 'If the numbers make no sense as numbers, ask what else they could stand for: initials, counts of letters, things in a familiar order.',
  },
  make(d, rng) {
    const t = tier3(d)
    const s = rng.pick(LATERAL_SEQS.filter((x) => x.tier <= t))
    const options = rng.shuffle(s.options)
    return {
      kind: 'choice',
      instruction: 'What comes next?',
      visual: { t: 'text', text: s.seq, style: 'big' },
      options,
      answer: options.indexOf(s.options[0]),
      explanation: s.why,
      signature: 'lateral-sequence:' + s.seq,
      parMs: lv(d, 20000, 40000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Insight problems with generated numbers                             */
/* ------------------------------------------------------------------ */

interface IP { text: string; answer: number; unit?: string; why: string }
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth']

export const INSIGHT: [number, (rng: Rng) => IP][] = [
  [1, (rng) => { const k = rng.int(2, 5); return { text: `In a race you overtake the runner who is in ${ORD[k]} place. What place are you in now? (Answer with a number.)`, answer: k, why: `You take over that runner's position, so you are now ${ORD[k]} — not ${ORD[k - 1]}. The runners ahead of them are still ahead of you.` } }],
  [1, (rng) => { const b = rng.int(2, 6), s = rng.int(1, 3); return { text: `A family has ${b} brothers. Each brother has ${s} sister${s > 1 ? 's' : ''}. How many children are there in the family?`, answer: b + s, why: `The brothers all share the same ${s > 1 ? `${s} sisters` : 'sister'}. ${b} + ${s} = ${b + s}, not ${b} × ${s + 1}.` } }],
  [5, (rng) => { const n = rng.int(3, 6), t = rng.pick([20, 30, 45, 60]); return { text: `You have ${n} tablets and must take one every ${t} minutes, starting right now. After how many minutes will you have taken the last one?`, answer: (n - 1) * t, unit: 'minutes', why: `The first tablet is taken at minute 0, so only ${n - 1} intervals follow: ${n - 1} × ${t} = ${(n - 1) * t}.` } }],
  [8, (rng) => { const c = rng.pick([5, 10, 15, 20, 25, 30]), diff = rng.pick([100, 200, 50]); const T = 2 * c + diff; return { text: `A pen and a notebook cost ${T} cents together. The notebook costs ${diff} cents more than the pen. How many cents does the pen cost?`, answer: c, unit: 'cents', why: `If the pen cost ${T - diff}, the notebook would cost ${T} and the total would be ${2 * T - diff}. Take the difference off first, then halve: (${T} − ${diff}) ÷ 2 = ${c}.` } }],
  [10, (rng) => { const n = rng.int(3, 8), m = rng.int(2, 6), b = rng.int(n + 2, n + 7); return { text: `It takes ${(n - 1) * m} minutes to saw a log into ${n} pieces. At the same pace, how many minutes does it take to saw a log into ${b} pieces?`, answer: (b - 1) * m, unit: 'minutes', why: `${n} pieces need only ${n - 1} cuts, so one cut takes ${m} minutes. ${b} pieces need ${b - 1} cuts: ${(b - 1) * m} minutes.` } }],
  [12, (rng) => { const s = rng.pick([2, 3, 4, 5]), k = rng.int(6, 20); return { text: `A straight fence is ${s * k} metres long. It has a post every ${s} metres, including one at each end. How many posts are there?`, answer: k + 1, why: `There are ${k} gaps of ${s} metres, and a fence with ${k} gaps needs ${k + 1} posts — one more post than gaps.` } }],
  [15, (rng) => { const n = rng.int(3, 9); return { text: `A drawer holds loose socks in ${n} different colours, many of each. In complete darkness, what is the smallest number of socks you must take out to be certain of having two of the same colour?`, answer: n + 1, why: `With ${n} socks you could be unlucky and hold one of each colour. The next sock must match one of them: ${n + 1}.` } }],
  [20, (rng) => { const N = rng.int(12, 60), q = rng.chance(0.5); return { text: `A patch of water lilies doubles in area every day. On day ${N} it covers the whole pond. On which day did it cover ${q ? 'a quarter' : 'half'} of the pond?`, answer: q ? N - 2 : N - 1, why: `Work backwards: the day before it was full, the pond was half covered${q ? ', and the day before that a quarter' : ''}. Doubling means almost all the growth happens at the very end.` } }],
  [25, (rng) => { const n = rng.int(3, 9), m = rng.pick([20, 50, 100]); return { text: `${n} machines take ${n} minutes to make ${n} parts. How many minutes do ${m} machines need to make ${m} parts?`, answer: n, unit: 'minutes', why: `Each machine makes one part in ${n} minutes. ${m} machines working side by side make ${m} parts in the same ${n} minutes.` } }],
  [30, (rng) => { const a = rng.int(4, 7), t = rng.int(1, 3), b = rng.int(9, 12); return { text: `A clock takes ${(a - 1) * t} seconds to strike ${a} o'clock. How many seconds does it take to strike ${b} o'clock?`, answer: (b - 1) * t, unit: 'seconds', why: `${a} strikes have ${a - 1} pauses between them, so one pause is ${t} s. ${b} strikes have ${b - 1} pauses: ${(b - 1) * t} seconds.` } }],
  [35, (rng) => { const c = rng.int(3, 6), s = rng.int(1, c - 1), H = rng.int(c + 4, 30); const days = Math.ceil((H - c) / (c - s)) + 1; return { text: `A snail sits at the bottom of a well ${H} metres deep. Each day it climbs ${c} metres; each night it slides back ${s} metre${s > 1 ? 's' : ''}. On which day does it reach the top?`, answer: days, why: `The snail gains ${c - s} m per full day, but on the final day it climbs ${c} m and is out before sliding back. It needs to start a day at ${H - c} m or higher, which happens after ${days - 1} full days — so it escapes on day ${days}.` } }],
  [40, (rng) => { const N = rng.int(5, 40); return { text: `One bacterium splits in two every minute. Starting from a single bacterium, a jar is full after ${N + 10} minutes. If you start with two bacteria instead, after how many minutes is the jar full?`, answer: N + 9, unit: 'minutes', why: `Starting with two is the same as starting with one and skipping the first minute. You save exactly one minute, not half the time.` } }],
  [45, (rng) => { const dg = rng.int(2, 9); return { text: `If you write out every whole number from 1 to 100, how many times do you write the digit ${dg}?`, answer: 20, why: `The digit ${dg} appears 10 times in the ones place (${dg}, 1${dg}, 2${dg} …) and 10 times in the tens place (${dg}0 to ${dg}9). The number ${dg}${dg} contributes to both counts: 20 in total.` } }],
  [50, (rng) => { const [N, w] = rng.pick([[3, 1], [8, 2], [9, 2], [12, 3], [20, 3], [27, 3], [50, 4], [81, 4]]); return { text: `Among ${N} identical-looking coins, one is slightly heavier. Using a balance scale, what is the smallest number of weighings that is guaranteed to find it?`, answer: w, why: `Each weighing has three outcomes (left heavy, right heavy, balanced), so it can split the coins into three groups. ${w} weighing${w > 1 ? 's' : ''} can distinguish up to ${3 ** w} coins, and ${w - 1} can only handle ${3 ** (w - 1)}.` } }],
  [60, (rng) => { const N = rng.int(20, 200); return { text: `A corridor has ${N} closed lockers. Student 1 toggles every locker, student 2 toggles every 2nd locker, student 3 every 3rd, and so on up to student ${N}. How many lockers are open at the end?`, answer: Math.floor(Math.sqrt(N)), why: `Locker n is toggled once for each divisor of n. Divisors come in pairs, except for perfect squares, which have an odd number. So only the squares stay open: ${Math.floor(Math.sqrt(N))} of them up to ${N}.` } }],
  [70, (rng) => { const a = rng.int(1, 2), b = a + rng.int(1, 2), c = b + rng.int(2, 5), dd = c + rng.int(2, 6); const s1 = 2 * a + b + c + dd, s2 = a + 3 * b + dd; return { text: `Four people must cross a narrow bridge at night with one torch. At most two may cross at a time, the torch must be carried on every crossing, and a pair walks at the slower person's pace. Their crossing times are ${a}, ${b}, ${c} and ${dd} minutes. What is the shortest possible total time in minutes?`, answer: Math.min(s1, s2), unit: 'minutes', why: `Two strategies compete. Fastest person escorts everyone: ${s1} min. Or send the two fastest first, then the two slowest together, using the fast pair as torch-bearers: ${a} + 3 × ${b} + ${dd} = ${s2} min. The better one gives ${Math.min(s1, s2)}.` } }],
]

const insightMath: Generator = {
  id: 'insight',
  category: 'lateral',
  name: 'Insight Problems',
  skill: 'Alternative solutions',
  minLevel: 4,
  lesson: {
    how: 'These problems have an answer that jumps to mind — and is wrong. Slow down, find the catch, and give the correct number.',
    tip: 'When an answer arrives instantly, test it against the wording. Count intervals rather than items, and work backwards when something doubles.',
  },
  make(d, rng) {
    const ok = INSIGHT.filter((x) => x[0] <= d)
    const p = ok[ok.length - 1 - Math.floor(rng.next() ** 1.3 * Math.min(ok.length, 8))][1](rng)
    return {
      kind: 'numeric',
      instruction: 'Think twice, then answer.',
      prompt: p.text,
      answer: p.answer,
      unit: p.unit,
      explanation: p.why,
      signature: 'insight:' + p.text,
      parMs: lv(d, 25000, 60000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Water jugs — solved by breadth-first search                         */
/* ------------------------------------------------------------------ */

export function solveJugs(a: number, b: number, target: number): string[] | null {
  const start = '0,0'
  const prev = new Map<string, [string, string] | null>([[start, null]])
  const queue: [number, number][] = [[0, 0]]
  while (queue.length) {
    const [x, y] = queue.shift()!
    if (x === target || y === target) {
      const steps: string[] = []
      let k = `${x},${y}`
      while (prev.get(k)) { const [pk, act] = prev.get(k)!; steps.unshift(`${act} → (${k.replace(',', ', ')})`); k = pk }
      return steps
    }
    const pourAB = Math.min(x, b - y), pourBA = Math.min(y, a - x)
    const moves: [number, number, string][] = [
      [a, y, `Fill the ${a}-litre jug`], [x, b, `Fill the ${b}-litre jug`],
      [0, y, `Empty the ${a}-litre jug`], [x, 0, `Empty the ${b}-litre jug`],
      [x - pourAB, y + pourAB, `Pour the ${a}-litre jug into the ${b}-litre jug`],
      [x + pourBA, y - pourBA, `Pour the ${b}-litre jug into the ${a}-litre jug`],
    ]
    for (const [nx, ny, act] of moves) {
      const k = `${nx},${ny}`
      if (prev.has(k)) continue
      prev.set(k, [`${x},${y}`, act])
      queue.push([nx, ny])
    }
  }
  return null
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

const waterJugs: Generator = {
  id: 'water-jugs',
  category: 'lateral',
  name: 'Water Jugs',
  skill: 'Alternative solutions',
  minLevel: 41,
  lesson: {
    how: 'You have two unmarked jugs and unlimited water. A step is: fill a jug, empty a jug, or pour one jug into the other until the first is empty or the second is full. Find the fewest steps needed to measure the target amount.',
    tip: 'There are two routes: start by filling the small jug, or start by filling the large one. Trace both — one is usually shorter.',
  },
  make(d, rng) {
    const b = rng.int(5, lv(d, 7, 13)), a = rng.int(3, b - 1)
    if (gcd(a, b) !== 1) throw new Error('not coprime')
    const target = rng.int(1, b - 1)
    if (target === a) throw new Error('trivial')
    const steps = solveJugs(a, b, target)
    if (!steps || steps.length < 4 || steps.length > lv(d, 6, 12)) throw new Error('length')
    return {
      kind: 'numeric',
      instruction: 'What is the smallest number of steps?',
      prompt: `You have a ${a}-litre jug and a ${b}-litre jug, both empty, and a tap. A step is one of: fill a jug completely, empty a jug completely, or pour from one jug into the other until the first is empty or the second is full. What is the fewest number of steps after which one jug holds exactly ${target} litre${target > 1 ? 's' : ''}?`,
      answer: steps.length,
      unit: 'steps',
      explanation: `A shortest solution takes ${steps.length} steps. Amounts are shown as (${a}-litre jug, ${b}-litre jug):\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
      signature: `water-jugs:${a}:${b}:${target}`,
      parMs: lv(d, 60000, 120000),
    }
  },
}

const fluency: Generator = {
  id: 'fluency',
  category: 'lateral',
  name: 'Idea Fluency',
  skill: 'Open-ended reasoning challenges',
  minLevel: 18,
  lesson: {
    how: 'An open question with no single right answer. Type as many different ideas as you can before the time runs out — one idea per entry.',
    tip: 'Do not judge ideas while producing them. Switch category when you get stuck: think of the object\'s shape, its material, its weight, where it could be used.',
  },
  make(d, rng) {
    const f = rng.pick(FLUENCY)
    const minIdeas = lv(d, 4, 12)
    return {
      kind: 'fluency',
      prompt: f.prompt,
      seconds: 75,
      minIdeas,
      examples: f.examples,
      instruction: `Enter at least ${minIdeas} different ideas in 75 seconds.`,
      explanation: `This exercise has no single correct answer: it trains fluency, the ability to generate many options quickly. NEUROX only counts distinct entries — judging their originality is up to you. Some ideas others have had: ${f.examples.join(', ')}.`,
      signature: 'fluency:' + f.prompt.slice(0, 30),
      parMs: 75000,
    }
  },
}

export const lateralGenerators: Generator[] = [riddle, insightMath, remoteAssoc, fluency, commonLink, lateralSeq, waterJugs]
