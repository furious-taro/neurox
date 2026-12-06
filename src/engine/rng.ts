/** Small seeded PRNG (mulberry32) so every exercise can be regenerated and tested deterministically. */
export class Rng {
  private s: number
  constructor(seed: number) {
    this.s = (seed >>> 0) || 0x9e3779b9
  }
  next(): number {
    let t = (this.s += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  /** Integer in [a, b], inclusive. */
  int(a: number, b: number): number {
    if (b < a) [a, b] = [b, a]
    return a + Math.floor(this.next() * (b - a + 1))
  }
  chance(p: number): boolean {
    return this.next() < p
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length)]
  }
  shuffle<T>(a: readonly T[]): T[] {
    const r = a.slice()
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1))
      ;[r[i], r[j]] = [r[j], r[i]]
    }
    return r
  }
  sample<T>(a: readonly T[], n: number): T[] {
    return this.shuffle(a).slice(0, n)
  }
}

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
/** Linear interpolation over the 1–100 difficulty scale. */
export const lerp = (d: number, lo: number, hi: number) => lo + (hi - lo) * clamp((d - 1) / 99, 0, 1)
/** Rounded interpolation over the difficulty scale. */
export const lv = (d: number, lo: number, hi: number) => Math.round(lerp(d, lo, hi))
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)

export function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Build a multiple-choice option list from one correct value and candidate distractors.
 * Duplicates (by key) are dropped, so the correct answer is always unique among the options.
 */
export function buildOptions<T>(
  rng: Rng,
  correct: T,
  distractors: T[],
  n = 4,
  key: (t: T) => string = (t) => JSON.stringify(t),
  sort?: (a: T, b: T) => number,
): { options: T[]; answer: number } {
  const ck = key(correct)
  const seen = new Set([ck])
  const ds: T[] = []
  for (const x of distractors) {
    const k = key(x)
    if (seen.has(k)) continue
    seen.add(k)
    ds.push(x)
    if (ds.length >= n - 1) break
  }
  if (ds.length < Math.min(n - 1, 2)) throw new Error('not enough distinct distractors')
  let options = rng.shuffle([correct, ...ds])
  if (sort) options = options.slice().sort(sort)
  return { options, answer: options.findIndex((o) => key(o) === ck) }
}
