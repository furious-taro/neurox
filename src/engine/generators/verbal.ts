import { Rng, buildOptions, lv } from '../rng'
import type { Generator } from '../types'
import { ANAGRAM_WORDS, CATEGORIES, COMPOUNDS, KINSHIP, KIN_F, KIN_M, PASSAGES, RELATIONS, VOCAB } from '../data/verbal'
import { NAMES } from './logic'

const tierOf = (d: number) => (d < 20 ? 1 : d < 40 ? 2 : d < 60 ? 3 : d < 80 ? 4 : 5)
const up = (s: string) => s.toUpperCase()

function pickVocab(d: number, rng: Rng, needAnt = false) {
  const t = tierOf(d)
  const pool = VOCAB.filter((v) => (v[4] === t || v[4] === t - 1) && (!needAnt || v[2]))
  const main = pool.filter((v) => v[4] === t)
  const entry = rng.chance(0.75) && main.length ? rng.pick(main) : rng.pick(pool)
  // Distractor sources: other semantic axes only, nearby tiers.
  const others = rng.shuffle(VOCAB.filter((v) => v[5] !== entry[5] && Math.abs(v[4] - entry[4]) <= 1))
  return { entry, others }
}

const synonym: Generator = {
  id: 'synonym',
  category: 'verbal',
  name: 'Synonyms',
  skill: 'Vocabulary development',
  minLevel: 1,
  lesson: {
    how: 'Choose the word closest in meaning to the given word.',
    tip: 'Put the word into a short sentence, then swap in each option. The right one keeps the meaning of the sentence unchanged.',
  },
  make(d, rng) {
    const { entry, others } = pickVocab(d, rng)
    const { options, answer } = buildOptions(rng, entry[1], others.map((o) => o[1]).filter((w) => w !== entry[0]), 4, String)
    return {
      kind: 'choice',
      instruction: 'Which word is closest in meaning?',
      visual: { t: 'text', text: up(entry[0]), style: 'big' },
      options, answer,
      explanation: `"${entry[0]}" means ${entry[3]}. The closest match is "${entry[1]}".`,
      signature: 'synonym:' + entry[0],
      parMs: lv(d, 8000, 15000),
    }
  },
}

const antonym: Generator = {
  id: 'antonym',
  category: 'verbal',
  name: 'Opposites',
  skill: 'Word relationships',
  minLevel: 9,
  lesson: {
    how: 'Choose the word most nearly OPPOSITE in meaning to the given word.',
    tip: 'First say what the word means in your own words, then look for the option that reverses that idea. Watch out for options that are merely different, not opposite.',
  },
  make(d, rng) {
    const { entry, others } = pickVocab(d, rng, true)
    const { options, answer } = buildOptions(rng, entry[2], others.map((o) => o[2] || o[1]).filter((w) => w !== entry[0] && w !== entry[1]), 4, String)
    return {
      kind: 'choice',
      instruction: 'Which word is most nearly OPPOSITE in meaning?',
      visual: { t: 'text', text: up(entry[0]), style: 'big' },
      options, answer,
      explanation: `"${entry[0]}" means ${entry[3]} (similar to "${entry[1]}"). Its opposite is "${entry[2]}".`,
      signature: 'antonym:' + entry[0],
      parMs: lv(d, 8000, 15000),
    }
  },
}

const definition: Generator = {
  id: 'definition',
  category: 'verbal',
  name: 'Definitions',
  skill: 'Vocabulary development',
  minLevel: 15,
  lesson: {
    how: 'A definition is given. Choose the word it describes.',
    tip: 'Eliminate the words you know do not fit. If two remain, think about where you have seen each one used.',
  },
  make(d, rng) {
    const { entry, others } = pickVocab(d, rng)
    const { options, answer } = buildOptions(rng, entry[0], others.map((o) => o[0]), 4, String)
    return {
      kind: 'choice',
      instruction: 'Which word matches the definition?',
      prompt: `“${entry[3].charAt(0).toUpperCase() + entry[3].slice(1)}.”`,
      options, answer,
      explanation: `"${entry[0]}" means ${entry[3]} — a near synonym is "${entry[1]}".`,
      signature: 'definition:' + entry[0],
      parMs: lv(d, 10000, 18000),
    }
  },
}

const analogy: Generator = {
  id: 'analogy',
  category: 'verbal',
  name: 'Analogies',
  skill: 'Analogies',
  minLevel: 5,
  lesson: {
    how: 'Two words are linked in a certain way. Complete the second pair so that it is linked in the same way.',
    tip: 'Turn the first pair into a precise sentence ("a calf is a young cow"), then reuse the exact same sentence for the second pair.',
  },
  make(d, rng) {
    const rel = rng.pick(RELATIONS.filter((r) => r.tier <= Math.max(1, tierOf(d))))
    const [p, q, ...rest] = rng.shuffle(rel.pairs)
    const { options, answer } = buildOptions(rng, q[1], rest.map((r) => r[1]).filter((w) => w !== p[1]), 4, String)
    return {
      kind: 'choice',
      instruction: 'Complete the analogy.',
      visual: { t: 'text', text: `${up(p[0])} is to ${up(p[1])}\nas ${up(q[0])} is to  ?`, style: 'big' },
      options, answer,
      explanation: `The link: ${rel.say(p[0], p[1])}. In the same way, ${rel.say(q[0], q[1])}.`,
      signature: `analogy:${p[0]}:${q[0]}`,
      parMs: lv(d, 10000, 20000),
    }
  },
}

const relationPair: Generator = {
  id: 'relation-pair',
  category: 'verbal',
  name: 'Matching Relationships',
  skill: 'Identifying relationships between concepts',
  minLevel: 31,
  lesson: {
    how: 'A pair of words is given. Choose the pair that has the same relationship — in the same order.',
    tip: 'Order matters. "Petal : flower" is part-to-whole; "flower : petal" is whole-to-part. Check both the type of link and its direction.',
  },
  make(d, rng) {
    const rel = rng.pick(RELATIONS)
    const [p, q] = rng.shuffle(rel.pairs)
    const show = (a: string, b: string) => `${a} : ${b}`
    const cands: string[] = []
    if (!rel.symmetric) {
      const r = rng.pick(rel.pairs.filter((x) => x !== p && x !== q))
      cands.push(show(r[1], r[0]))
    }
    for (const other of rng.shuffle(RELATIONS.filter((r) => r !== rel))) {
      const o = rng.pick(other.pairs)
      cands.push(show(o[0], o[1]))
    }
    const { options, answer } = buildOptions(rng, show(q[0], q[1]), cands, 4, String)
    return {
      kind: 'choice',
      instruction: 'Which pair has the same relationship, in the same order?',
      visual: { t: 'text', text: up(show(p[0], p[1])), style: 'big' },
      options, answer,
      explanation: `The link: ${rel.say(p[0], p[1])}. Likewise, ${rel.say(q[0], q[1])}. The other pairs use a different relationship or reverse the order.`,
      signature: `relation-pair:${p[0]}:${q[0]}`,
      parMs: lv(d, 12000, 22000),
    }
  },
}

const oddWord: Generator = {
  id: 'odd-word',
  category: 'verbal',
  name: 'Odd Word Out',
  skill: 'Word relationships',
  minLevel: 2,
  lesson: {
    how: 'Four of the five words belong to the same group. Find the one that does not.',
    tip: 'Name the group as precisely as you can. "Animals" may fit all five words, but "mammals" may fit only four.',
  },
  make(d, rng) {
    const ids = Object.keys(CATEGORIES)
    const mainId = rng.pick(ids)
    const main = CATEGORIES[mainId]
    const near = d >= 35
    const otherId = near ? rng.pick(main.near) : rng.pick(ids.filter((i) => i !== mainId && !main.near.includes(i)))
    const other = CATEGORIES[otherId]
    const four = rng.sample(main.words, 4)
    const odd = rng.pick(other.words)
    const options = rng.shuffle([...four, odd])
    return {
      kind: 'choice',
      instruction: 'Which word does not belong with the others?',
      options,
      answer: options.indexOf(odd),
      optionCols: 5,
      explanation: `${four.join(', ')} are all ${main.label}. "${odd}" belongs to a different group: ${other.label}.`,
      signature: 'odd-word:' + options.slice().sort().join(','),
      parMs: lv(d, 8000, 15000),
    }
  },
}

const reading: Generator = {
  id: 'reading',
  category: 'verbal',
  name: 'Reading Comprehension',
  skill: 'Reading comprehension',
  minLevel: 22,
  lesson: {
    how: 'Read a short passage and answer a question about it. Base your answer only on what the passage says or clearly implies.',
    tip: 'Read the question first, then the passage. For each option ask: "Where does the text support this?" If you cannot point to the place, reject it.',
  },
  make(d, rng) {
    const t = tierOf(d)
    const pool = PASSAGES.filter((p) => p.tier <= t && p.tier >= t - 1)
    const p = rng.pick(pool)
    const qi = rng.int(0, p.qs.length - 1)
    const q = p.qs[qi]
    const options = rng.shuffle(q.options)
    return {
      kind: 'choice',
      instruction: q.q,
      visual: { t: 'text', text: p.text, style: 'passage' },
      options,
      answer: options.indexOf(q.options[0]),
      explanation: q.why,
      signature: `reading:${p.title}:${qi}`,
      parMs: lv(d, 45000, 70000),
    }
  },
}

const kinship: Generator = {
  id: 'kinship',
  category: 'verbal',
  name: 'Family Relations',
  skill: 'Verbal reasoning',
  minLevel: 17,
  lesson: {
    how: 'A family relationship is described in a roundabout way. Work out the single word that names it.',
    tip: 'Translate one link at a time, starting from the person at the end of the chain: "X\'s mother\'s sister" → "X\'s aunt".',
  },
  make(d, rng) {
    const t = tierOf(d)
    const item = rng.pick(KINSHIP.filter((k) => k.tier <= t && k.tier >= t - 2))
    const [a, x] = rng.sample(NAMES, 2)
    const text = item.text.replace(/\{[FM]\}/g, a).replace(/\{X\}/g, x)
    const { options, answer } = buildOptions(rng, item.answer, rng.shuffle(item.who === 'F' ? KIN_F : KIN_M), 4, String)
    return {
      kind: 'choice',
      instruction: `What is ${a} to ${x}?`,
      prompt: text,
      options: options.map((o) => `${x}'s ${o}`),
      answer,
      explanation: `Follow the chain one link at a time: it leads to ${x}'s ${item.answer}.`,
      signature: 'kinship:' + item.text,
      parMs: lv(d, 15000, 35000),
    }
  },
}

const compound: Generator = {
  id: 'compound',
  category: 'verbal',
  name: 'Linking Words',
  skill: 'Verbal reasoning',
  minLevel: 24,
  lesson: {
    how: 'Find the one word that can follow the first word AND come before the second word, forming a familiar word or phrase each time.',
    tip: 'Test each option on both sides. Many options fit one side — only one fits both.',
  },
  make(d, rng) {
    const [before, after, link, wrong] = rng.pick(COMPOUNDS)
    const options = rng.shuffle([link, ...wrong])
    return {
      kind: 'choice',
      instruction: 'Which word fits in the gap on both sides?',
      visual: { t: 'text', text: `${up(before)}  ( ? )  ${up(after)}`, style: 'big' },
      options,
      answer: options.indexOf(link),
      explanation: `"${link}" works on both sides: ${before} + ${link}, and ${link} + ${after}. The other options fit one side at most.`,
      signature: `compound:${before}:${after}`,
      parMs: lv(d, 12000, 20000),
    }
  },
}

const sortLetters = (w: string) => w.split('').sort().join('')

const anagram: Generator = {
  id: 'anagram',
  category: 'verbal',
  name: 'Anagrams',
  skill: 'Verbal reasoning',
  minLevel: 12,
  lesson: {
    how: 'A set of jumbled letters is shown. Choose the word that can be spelled using every letter exactly once.',
    tip: 'Check unusual letters first. If the jumble has no K, any option containing K is out immediately.',
  },
  make(d, rng) {
    const len = d < 20 ? 5 : d < 45 ? 6 : d < 70 ? 7 : 8
    const pool = ANAGRAM_WORDS.filter((w) => w.length === len)
    const word = rng.pick(pool)
    let letters = rng.shuffle(word.split(''))
    for (let i = 0; i < 10 && letters.join('') === word; i++) letters = rng.shuffle(word.split(''))
    // Prefer distractors that share many letters with the target so that guessing is hard.
    const overlap = (w: string) => w.split('').filter((c) => word.includes(c)).length
    const cands = rng.shuffle(pool.filter((w) => sortLetters(w) !== sortLetters(word))).sort((a, b) => overlap(b) - overlap(a))
    const { options, answer } = buildOptions(rng, word, cands, 4, String)
    return {
      kind: 'choice',
      instruction: 'Which word uses all of these letters exactly once?',
      visual: { t: 'text', text: letters.join(' ').toUpperCase(), style: 'big' },
      options, answer,
      explanation: `The letters rearrange to "${word}". Each other option needs at least one letter that is not in the jumble.`,
      signature: 'anagram:' + word,
      parMs: lv(d, 10000, 25000),
    }
  },
}

export const verbalGenerators: Generator[] = [synonym, oddWord, analogy, antonym, anagram, definition, kinship, reading, compound, relationPair]
