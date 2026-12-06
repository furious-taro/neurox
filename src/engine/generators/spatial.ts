import { Rng, buildOptions, lv, range } from '../rng'
import type { CellColor, Generator, PaperStep, Visual } from '../types'

/* ------------------------------------------------------------------ */
/* 2D polyomino helpers                                                */
/* ------------------------------------------------------------------ */

export type P2 = [number, number]
export const norm2 = (cells: P2[]): P2[] => {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]))
  return cells.map(([x, y]) => [x - mx, y - my] as P2).sort((a, b) => a[1] - b[1] || a[0] - b[0])
}
export const key2 = (cells: P2[]) => norm2(cells).map((c) => c.join(',')).join(';')
export const rot2 = (cells: P2[], times = 1): P2[] => {
  let c = cells
  for (let i = 0; i < ((times % 4) + 4) % 4; i++) c = c.map(([x, y]) => [-y, x] as P2)
  return norm2(c)
}
export const mirror2 = (cells: P2[]): P2[] => norm2(cells.map(([x, y]) => [-x, y] as P2))
/** Canonical form under rotation only (flips count as different). */
export const canonRot2 = (cells: P2[]) => range(4).map((i) => key2(rot2(cells, i))).sort()[0]
/** Canonical form under rotation and reflection. */
export const canonFree2 = (cells: P2[]) => [canonRot2(cells), canonRot2(mirror2(cells))].sort()[0]

export function randomPoly(rng: Rng, n: number): P2[] {
  const cells: P2[] = [[0, 0]]
  const has = new Set(['0,0'])
  while (cells.length < n) {
    const [x, y] = rng.pick(cells)
    const [dx, dy] = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]])
    const k = `${x + dx},${y + dy}`
    if (has.has(k)) continue
    has.add(k)
    cells.push([x + dx, y + dy])
  }
  return norm2(cells)
}

const rotation2D: Generator = {
  id: 'rotation-2d',
  category: 'spatial',
  name: 'Mental Rotation',
  skill: 'Mental rotation',
  minLevel: 1,
  lesson: {
    how: 'A shape is shown. One of the options is the same shape turned around; the others are different shapes or mirror images. Find the true rotation.',
    tip: 'Pick one distinctive feature — a hook or a corner — and note which side it sticks out on. A mirror image has that feature on the opposite side no matter how you turn it.',
  },
  make(d, rng) {
    const n = d < 25 ? rng.pick([4, 5]) : d < 50 ? 5 : d < 75 ? 6 : 7
    let shape: P2[] = []
    for (let tries = 0; tries < 60; tries++) {
      shape = randomPoly(rng, n)
      const rots = new Set(range(4).map((i) => key2(rot2(shape, i))))
      const chiral = canonRot2(shape) !== canonRot2(mirror2(shape))
      if (rots.size === 4 && (d < 25 || chiral)) break
      shape = []
    }
    if (!shape.length) throw new Error('no shape')
    const correct = rot2(shape, rng.int(1, 3))
    const mirrors = d < 25 ? 0 : d < 50 ? 1 : 3
    const cands: P2[][] = rng.shuffle(range(4)).slice(0, mirrors).map((i) => rot2(mirror2(shape), i))
    for (let i = 0; i < 30 && cands.length < 3; i++) {
      const other = randomPoly(rng, n)
      if (canonFree2(other) !== canonFree2(shape) && !cands.some((c) => canonRot2(c) === canonRot2(other))) cands.push(rot2(other, rng.int(0, 3)))
    }
    const { options, answer } = buildOptions(rng, correct, cands, 4, key2)
    return {
      kind: 'choice',
      instruction: 'Which option is the same shape, only rotated? (Flipped shapes do not count.)',
      visual: { t: 'poly', cells: shape, box: n },
      options: options.map((c) => ({ t: 'poly', cells: c, box: n }) as Visual),
      answer,
      optionCols: 4,
      explanation: mirrors
        ? 'Only one option can be turned to match the original. The others are mirror images (or different shapes): however you rotate them, their bends point the wrong way.'
        : 'Only one option has the same arrangement of squares as the original once turned. The others are built differently.',
      signature: 'rotation-2d:' + key2(shape),
      parMs: lv(d, 10000, 30000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* 3D voxel helpers                                                    */
/* ------------------------------------------------------------------ */

export type P3 = [number, number, number]
type M3 = number[][]
const mul3 = (a: M3, b: M3): M3 => range(3).map((i) => range(3).map((j) => range(3).reduce((s, k) => s + a[i][k] * b[k][j], 0)))
const RX: M3 = [[1, 0, 0], [0, 0, -1], [0, 1, 0]]
const RZ: M3 = [[0, -1, 0], [1, 0, 0], [0, 0, 1]]
/** The 24 rotations of the cube (proper rotations only — no reflections). */
export const ROT24: M3[] = (() => {
  const I: M3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  const seen = new Map<string, M3>([[I.flat().join(), I]])
  const queue = [I]
  while (queue.length) {
    const m = queue.shift()!
    for (const g of [RX, RZ]) {
      const nx = mul3(g, m), k = nx.flat().join()
      if (!seen.has(k)) { seen.set(k, nx); queue.push(nx) }
    }
  }
  return [...seen.values()]
})()
export const apply3 = (m: M3, v: number[]): P3 => [0, 1, 2].map((i) => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2]) as P3
export const norm3 = (cubes: P3[]): P3[] => {
  const mn = [0, 1, 2].map((i) => Math.min(...cubes.map((c) => c[i])))
  return cubes.map((c) => [c[0] - mn[0], c[1] - mn[1], c[2] - mn[2]] as P3).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
}
export const key3 = (cubes: P3[]) => norm3(cubes).map((c) => c.join(',')).join(';')
export const rotate3 = (cubes: P3[], m: M3) => norm3(cubes.map((c) => apply3(m, c)))
export const canon3 = (cubes: P3[]) => ROT24.map((m) => key3(rotate3(cubes, m))).sort()[0]
export const mirror3 = (cubes: P3[]) => norm3(cubes.map(([x, y, z]) => [-x, y, z] as P3))

/** A cube is certainly hidden from the viewer (at +x, −y, +z) when covered on all three visible sides. */
const hasHidden = (cubes: P3[]) => {
  const s = new Set(cubes.map((c) => c.join(',')))
  return cubes.some(([x, y, z]) => s.has(`${x + 1},${y},${z}`) && s.has(`${x},${y - 1},${z}`) && s.has(`${x},${y},${z + 1}`))
}

function snake(rng: Rng, n: number): P3[] {
  const cubes: P3[] = [[0, 0, 0]]
  const has = new Set(['0,0,0'])
  let axis = rng.int(0, 2)
  const used = new Set<number>()
  while (cubes.length < n) {
    axis = rng.pick([0, 1, 2].filter((a) => a !== axis))
    used.add(axis)
    const dir = rng.pick([1, -1]), len = Math.min(rng.int(1, 3), n - cubes.length)
    for (let i = 0; i < len; i++) {
      const c = cubes[cubes.length - 1].slice() as P3
      c[axis] += dir
      if (has.has(c.join(','))) throw new Error('self-intersection')
      has.add(c.join(','))
      cubes.push(c)
    }
  }
  if (used.size < 3) throw new Error('flat shape')
  return cubes
}

function viewable(rng: Rng, cubes: P3[], avoidKey?: string): P3[] {
  for (const m of rng.shuffle(ROT24)) {
    const r = rotate3(cubes, m)
    if (!hasHidden(r) && key3(r) !== avoidKey) return r
  }
  throw new Error('no clear view')
}

const rotation3D: Generator = {
  id: 'rotation-3d',
  category: 'spatial',
  name: '3D Rotation',
  skill: '3D object visualization',
  minLevel: 21,
  lesson: {
    how: 'A solid made of cubes is shown. Exactly one option is the same solid viewed from another direction. The others are different solids or mirror images.',
    tip: 'Follow the solid from one end to the other like a route: "two forward, turn up, three along, turn left". A mirror image turns the wrong way at one of the bends.',
  },
  make(d, rng) {
    const n = lv(d, 5, 10)
    const chain = snake(rng, n)
    const base = norm3(chain)
    if (new Set(ROT24.map((m) => key3(rotate3(base, m)))).size !== 24) throw new Error('symmetric')
    if (canon3(base) === canon3(mirror3(base))) throw new Error('not chiral')
    const shown = viewable(rng, base)
    const correct = viewable(rng, base, key3(shown))
    const nMirror = d < 45 ? 0 : d < 70 ? 1 : 3
    const cands: P3[][] = []
    for (let i = 0; i < nMirror; i++) cands.push(viewable(rng, mirror3(base)))
    // Structural distractors: bend the last cube to a different free position.
    const body = chain.slice(0, -1), prev = chain[chain.length - 2]
    for (const [dx, dy, dz] of rng.shuffle([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])) {
      const tip: P3 = [prev[0] + dx, prev[1] + dy, prev[2] + dz]
      if (body.some((c) => c.join() === tip.join())) continue
      const alt = norm3([...body, tip])
      const ca = canon3(alt)
      if (ca === canon3(base) || ca === canon3(mirror3(base))) continue
      try { cands.push(viewable(rng, alt)) } catch { /* skip */ }
    }
    const { options, answer } = buildOptions(rng, correct, cands, 4, (c) => (canon3(c) === canon3(base) ? 'same' : key3(c)))
    return {
      kind: 'choice',
      instruction: 'Which option shows the same solid from a different angle?',
      visual: { t: 'voxels', cubes: shown },
      options: options.map((c) => ({ t: 'voxels', cubes: c }) as Visual),
      answer,
      optionCols: 4,
      explanation: nMirror
        ? 'Trace the solid from end to end and note the direction of each bend. Only one option makes the same sequence of turns; mirror images turn the opposite way at a bend, and the rest have a cube in a different place.'
        : 'Trace the solid from end to end, counting cubes in each straight run. Only one option has the same runs joined in the same way; the others have the final cube attached somewhere else.',
      signature: 'rotation-3d:' + canon3(base),
      parMs: lv(d, 20000, 50000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Cube nets                                                           */
/* ------------------------------------------------------------------ */

/** The 11 distinct nets of a cube. */
export const CUBE_NETS: P2[][] = [
  ...[[0, 0], [0, 1], [0, 2], [0, 3], [1, 1], [1, 2]].map(([a, b]) => [[0, 1], [1, 1], [2, 1], [3, 1], [a, 0], [b, 2]] as P2[]),
  ...[1, 2, 3].map((b) => [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [b, 2]] as P2[]),
  [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]],
]

type Face = 'U' | 'D' | 'N' | 'S' | 'E' | 'W'
const OPP: Record<Face, Face> = { U: 'D', D: 'U', N: 'S', S: 'N', E: 'W', W: 'E' }

/**
 * Fold a hexomino by rolling a cube over it. Returns, for each square, the cube face it lands on,
 * or null when two squares land on the same face (not a valid net).
 */
export function foldNet(cells: P2[]): Face[] | null {
  type O = { d: Face; u: Face; n: Face; s: Face; e: Face; w: Face }
  const idx = new Map(cells.map((c, i) => [c.join(','), i]))
  const out: (Face | null)[] = cells.map(() => null)
  const start: O = { d: 'D', u: 'U', n: 'N', s: 'S', e: 'E', w: 'W' }
  const queue: [number, O][] = [[0, start]]
  out[0] = 'D'
  while (queue.length) {
    const [i, o] = queue.shift()!
    const [x, y] = cells[i]
    const moves: [number, number, O][] = [
      [1, 0, { ...o, d: o.e, u: o.w, e: o.u, w: o.d }],
      [-1, 0, { ...o, d: o.w, u: o.e, w: o.u, e: o.d }],
      [0, -1, { ...o, d: o.n, u: o.s, n: o.u, s: o.d }],
      [0, 1, { ...o, d: o.s, u: o.n, s: o.u, n: o.d }],
    ]
    for (const [dx, dy, no] of moves) {
      const j = idx.get(`${x + dx},${y + dy}`)
      if (j === undefined || out[j]) continue
      out[j] = no.d
      queue.push([j, no])
    }
  }
  const faces = out as Face[]
  return new Set(faces).size === 6 ? faces : null
}

const DIRS: Record<Face, number[]> = { U: [0, 0, 1], D: [0, 0, -1], N: [0, 1, 0], S: [0, -1, 0], E: [1, 0, 0], W: [-1, 0, 0] }
const faceOf = (v: number[]): Face => (Object.keys(DIRS) as Face[]).find((f) => DIRS[f].join() === v.join())!

/**
 * All (top, left, right) symbol triples visible on the folded cube (printed side out),
 * viewed from above its south-east corner, over every way of turning the cube.
 */
export function cubeViews(faces: Face[], syms: number[]): string[] {
  // Rolling places the paper's upper side against the cube, so the printed-outside cube is the mirror image: swap U and D.
  const at: Partial<Record<Face, number>> = {}
  faces.forEach((f, i) => { at[f === 'U' ? 'D' : f === 'D' ? 'U' : f] = syms[i] })
  return ROT24.map((m) => {
    const turned: Partial<Record<Face, number>> = {}
    for (const f of Object.keys(DIRS) as Face[]) turned[faceOf(apply3(m, DIRS[f]))] = at[f]
    return [turned.U, turned.S, turned.E].join(',')
  })
}

const transformNet = (rng: Rng, cells: P2[]) => {
  let c = rot2(cells, rng.int(0, 3))
  if (rng.chance(0.5)) c = mirror2(c)
  return c
}

const cubeNet: Generator = {
  id: 'cube-net',
  category: 'spatial',
  name: 'Cube Folding',
  skill: 'Cube folding',
  minLevel: 18,
  lesson: {
    how: 'A flat pattern of six squares (a net) folds into a cube. Answer questions about the finished cube.',
    tip: 'Choose one square as the base and fold the others up around it in your mind. Two squares in a straight line with exactly one square between them always end up on opposite faces.',
  },
  make(d, rng) {
    const mode = d < 40 ? 'opposite' : d < 65 ? rng.pick(['opposite', 'valid', 'valid']) : rng.pick(['view', 'view', 'valid'])
    if (mode === 'valid') {
      const want = rng.chance(0.5) // true: find the one that folds; false: find the one that does not
      const good: P2[][] = [], bad: P2[][] = []
      for (let i = 0; i < 400 && (good.length < 3 || bad.length < 3); i++) {
        const p = i % 3 === 0 ? transformNet(rng, rng.pick(CUBE_NETS)) : randomPoly(rng, 6)
        const ok = !!foldNet(p)
        const list = ok ? good : bad
        if (list.length < 3 && !list.some((q) => canonFree2(q) === canonFree2(p))) list.push(p)
      }
      const correct = want ? good[0] : bad[0]
      const others = want ? bad : good
      if (!correct || others.length < 3) throw new Error('not enough nets')
      const { options, answer } = buildOptions(rng, correct, others, 4, key2)
      return {
        kind: 'choice',
        instruction: want ? 'Which pattern can be folded into a closed cube?' : 'Which pattern can NOT be folded into a closed cube?',
        options: options.map((c) => ({ t: 'net', cells: c.map(([x, y]) => ({ x, y })) }) as Visual),
        answer,
        optionCols: 4,
        explanation: `A pattern folds into a cube only if all six squares land on six different faces. In ${want ? 'the other patterns' : 'the odd pattern'}, two squares end up on top of each other, leaving one face open.`,
        signature: 'cube-net:valid:' + options.map(key2).join('|'),
        parMs: lv(d, 20000, 45000),
      }
    }
    const cells = transformNet(rng, rng.pick(CUBE_NETS))
    const faces = foldNet(cells)
    if (!faces) throw new Error('invalid net')
    const syms = rng.shuffle(range(6))
    const net: Visual = { t: 'net', cells: cells.map(([x, y], i) => ({ x, y, sym: syms[i] })) }
    const symAt = (f: Face) => syms[faces.indexOf(f)]
    if (mode === 'opposite') {
      const i = rng.int(0, 5)
      const opp = symAt(OPP[faces[i]])
      const others = rng.shuffle(syms.filter((s) => s !== syms[i] && s !== opp))
      const { options, answer } = buildOptions(rng, opp, others, 4, String)
      const sv = (s: number): Visual => ({ t: 'net', cells: [{ x: 0, y: 0, sym: s }] })
      return {
        kind: 'choice',
        instruction: 'When this net is folded into a cube, which symbol is on the face opposite the highlighted one?',
        visual: { t: 'net', cells: cells.map(([x, y], k) => ({ x, y, sym: k === i ? syms[k] + 10 : syms[k] })) },
        options: options.map(sv),
        answer,
        optionCols: 4,
        explanation: 'Fold the net in your mind: the opposite face is the one that never touches the highlighted square along an edge. In a straight strip, squares two steps apart end up opposite each other.',
        signature: 'cube-net:opp:' + key2(cells) + syms.join('') + i,
        parMs: lv(d, 15000, 40000),
      }
    }
    const valid = cubeViews(faces, syms)
    const good = rng.pick(valid).split(',').map(Number)
    const cands: number[][] = []
    // Mirror-image views: right symbols, wrong handedness.
    for (const v of rng.shuffle(valid).slice(0, d < 80 ? 1 : 3)) { const [t, l, r] = v.split(',').map(Number); cands.push([t, r, l]) }
    // Impossible views: two opposite faces shown side by side.
    for (let i = 0; i < 6; i++) {
      const f = rng.pick(Object.keys(DIRS) as Face[])
      const third = symAt(rng.pick((Object.keys(DIRS) as Face[]).filter((x) => x !== f && x !== OPP[f])))
      cands.push(rng.shuffle([symAt(f), symAt(OPP[f]), third]))
    }
    const usable = cands.filter((c) => !valid.includes(c.join(',')))
    const { options, answer } = buildOptions(rng, good, usable, 4, (c) => c.join(','))
    return {
      kind: 'choice',
      instruction: 'Which cube can be made by folding this net (symbols on the outside)?',
      visual: net,
      options: options.map((c) => ({ t: 'cube', faces: c as [number, number, number] }) as Visual),
      answer,
      optionCols: 4,
      explanation: 'First rule out cubes that show two symbols from opposite faces — opposite faces can never be seen together. Then check the order of the three symbols going clockwise around the corner: a cube with the right symbols in mirrored order is a different cube.',
      signature: 'cube-net:view:' + key2(cells) + syms.join(''),
      parMs: lv(d, 30000, 70000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Projections of block stacks                                         */
/* ------------------------------------------------------------------ */

export function makeStack(d: number, rng: Rng) {
  const H = d < 30 ? 2 : d < 70 ? 3 : 4
  const raw = range(3).map(() => range(3).map(() => (rng.chance(0.45) ? rng.int(1, H) : 0)))
  // Make heights fall towards the viewer (south-east corner) so no column is hidden behind a taller one.
  const h = range(3).map((y) => range(3).map((x) => {
    let m = 0
    for (let yy = 0; yy <= y; yy++) for (let xx = x; xx < 3; xx++) m = Math.max(m, raw[yy][xx])
    return m
  }))
  const cubes: P3[] = []
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < h[y][x]; z++) cubes.push([x, y, z])
  return { h, H, cubes }
}

const projection: Generator = {
  id: 'projection',
  category: 'spatial',
  name: 'Block Views',
  skill: 'Visualizing objects from different angles',
  minLevel: 14,
  lesson: {
    how: 'A stack of cubes is shown from a corner. Work out what it looks like from the front, from the right or from above — or how many cubes it contains.',
    tip: 'For a side view only the tallest column in each line of sight matters. For counting, go column by column and add up the heights.',
  },
  make(d, rng) {
    const { h, H, cubes } = makeStack(d, rng)
    if (cubes.length < 4 || cubes.length > 20) throw new Error('stack size')
    const visual: Visual = { t: 'voxels', cubes, labels: true }
    const sig = 'projection:' + h.flat().join('')
    const rowsText = `Heights by row, back to front: ${[2, 1, 0].map((y) => h[y].join(' ')).join(' / ')}.`
    const type = d < 30 ? rng.pick(['count', 'top']) : rng.pick(['count', 'front', 'right', 'front', 'right', 'top'])
    if (type === 'count') {
      return {
        kind: 'numeric',
        instruction: 'How many cubes are in this stack? (Every cube rests on the table or on another cube; there are no hidden gaps.)',
        visual,
        answer: cubes.length,
        explanation: `${rowsText} Adding all columns gives ${cubes.length} cubes.`,
        signature: sig + 'count',
        parMs: lv(d, 12000, 30000),
      }
    }
    const side = (cols: number[]): CellColor[] => range(H).flatMap((r) => cols.map((c) => (c > H - 1 - r ? 'on' : 'off') as CellColor))
    const front = range(3).map((x) => Math.max(h[0][x], h[1][x], h[2][x]))
    const right = range(3).map((y) => Math.max(...h[y]))
    const top: CellColor[] = [2, 1, 0].flatMap((y) => h[y].map((v) => (v > 0 ? 'on' : 'off') as CellColor))
    let correct: CellColor[], cands: CellColor[][]
    if (type === 'top') {
      correct = top
      cands = range(9).map((i) => top.map((c, j) => (j === i ? (c === 'on' ? 'off' : 'on') : c)))
      cands = rng.shuffle(cands)
    } else {
      const cols = type === 'front' ? front : right
      correct = side(cols)
      cands = [side(type === 'front' ? right : front), side(cols.slice().reverse())]
      for (let i = 0; i < 3; i++) for (const dv of [1, -1]) {
        const alt = cols.slice(); alt[i] += dv
        if (alt[i] >= 0 && alt[i] <= H) cands.push(side(alt))
      }
      cands = [...cands.slice(0, 2), ...rng.shuffle(cands.slice(2))]
    }
    const { options, answer } = buildOptions(rng, correct, cands, 4, (c) => c.join(''))
    const cols = type === 'top' ? 3 : 3
    return {
      kind: 'choice',
      instruction: type === 'top' ? 'Which picture shows the stack from directly above? (FRONT is at the bottom of each picture.)' : `Which picture shows the stack seen from the ${type === 'front' ? 'FRONT' : 'RIGHT'}?`,
      visual,
      options: options.map((c) => ({ t: 'cells', cols, cells: c }) as Visual),
      answer,
      optionCols: 4,
      explanation: type === 'top'
        ? `From above you see one square for every column that contains at least one cube. ${rowsText}`
        : `From the ${type} you see, in each line of sight, only the tallest column. ${rowsText} That gives heights ${(type === 'front' ? front : right).join(', ')} from left to right.`,
      signature: sig + type,
      parMs: lv(d, 15000, 40000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Piece fitting                                                       */
/* ------------------------------------------------------------------ */

const pieceFit: Generator = {
  id: 'piece-fit',
  category: 'spatial',
  name: 'Piece Fitting',
  skill: 'Shape manipulation',
  minLevel: 7,
  lesson: {
    how: 'A board has a gap. Choose the piece that fills the gap exactly. Pieces may be rotated but not flipped over.',
    tip: 'Count the squares in the gap first, then look at its outline: where is the longest straight run, and which way does the bend go?',
  },
  make(d, rng) {
    const N = d < 50 ? 4 : 5
    const n = d < 20 ? 3 : d < 45 ? 4 : d < 75 ? 5 : 6
    const piece = randomPoly(rng, n)
    const w = Math.max(...piece.map((c) => c[0])) + 1, hgt = Math.max(...piece.map((c) => c[1])) + 1
    if (w > N || hgt > N) throw new Error('piece too large')
    const ox = rng.int(0, N - w), oy = rng.int(0, N - hgt)
    const holes = new Set(piece.map(([x, y]) => `${x + ox},${y + oy}`))
    const cells: CellColor[] = range(N * N).map((i) => (holes.has(`${i % N},${Math.floor(i / N)}`) ? 'hole' : 'blue'))
    const correct = rot2(piece, rng.int(0, 3))
    const cands: P2[][] = []
    if (d >= 40) cands.push(rot2(mirror2(piece), rng.int(0, 3)))
    for (let i = 0; i < 40 && cands.length < 8; i++) cands.push(rot2(randomPoly(rng, n <= 3 && i % 2 ? n + 1 : n), rng.int(0, 3)))
    const { options, answer } = buildOptions(rng, correct, cands, 4, canonRot2)
    return {
      kind: 'choice',
      instruction: 'Which piece fills the gap exactly? Pieces may be rotated, but not flipped.',
      visual: { t: 'cells', cols: N, cells },
      options: options.map((c) => ({ t: 'poly', cells: c, box: n }) as Visual),
      answer,
      optionCols: 4,
      explanation: `The gap is made of ${n} squares. Only one piece has the same outline when turned; the others have a square in a different place${d >= 40 ? ' or are mirror images, which would need flipping' : ''}.`,
      signature: 'piece-fit:' + cells.map((c) => (c === 'hole' ? 0 : 1)).join(''),
      parMs: lv(d, 10000, 30000),
    }
  },
}

/* ------------------------------------------------------------------ */
/* Directions                                                          */
/* ------------------------------------------------------------------ */

const DIR8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
const dirOf = (dx: number, dy: number): string => {
  if (dx === 0 && dy === 0) throw new Error('same point')
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) throw new Error('not a compass direction')
  const sx = Math.sign(dx), sy = Math.sign(dy)
  return DIR8[[[7, 0, 1], [6, -1, 2], [5, 4, 3]][1 - sy][sx + 1]]
}
const STEP: Record<string, [number, number]> = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] }

const directions: Generator = {
  id: 'directions',
  category: 'spatial',
  name: 'Sense of Direction',
  skill: 'Spatial relationships',
  minLevel: 3,
  lesson: {
    how: 'Follow a series of turns or moves in your head and work out the final direction or position.',
    tip: 'Imagine a compass under your feet. For turns, keep a running heading; for walks, add up the east–west moves and the north–south moves separately.',
  },
  make(d, rng) {
    const type = d < 15 ? 0 : d < 30 ? rng.int(0, 1) : rng.int(0, 2)
    let prompt: string, ans: string, why: string
    if (type === 0) {
      const k = lv(d, 2, 7)
      let h = rng.pick([0, 2, 4, 6])
      const startH = h
      const lines: string[] = []
      const trail = [DIR8[h]]
      for (let i = 0; i < k; i++) {
        const fine = d >= 40 && rng.chance(0.35)
        const t = fine ? rng.pick([1, -1, 3, -3]) : rng.pick([2, -2, 4])
        h = (h + t + 8) % 8
        lines.push(t === 4 ? 'turn around' : `turn ${Math.abs(t) * 45}° to the ${t > 0 ? 'right' : 'left'}`)
        trail.push(DIR8[h])
      }
      prompt = `You are facing ${DIR8[startH]}. You ${lines.join(', then ')}.`
      ans = DIR8[h]
      why = `Heading after each turn: ${trail.join(' → ')}.`
      const { options, answer } = buildOptions(rng, ans, rng.shuffle(DIR8), 4, String)
      return { kind: 'choice', instruction: 'Which way are you facing now?', prompt, options, answer, explanation: why, signature: 'directions:' + prompt, parMs: lv(d, 10000, 35000) }
    }
    if (type === 1) {
      const k = lv(d, 3, 7)
      let x = 0, y = 0
      const lines: string[] = []
      let last = ''
      for (let i = 0; i < k; i++) {
        const dir = rng.pick(Object.keys(STEP).filter((s) => s !== last))
        const n = rng.int(1, 6)
        x += STEP[dir][0] * n; y += STEP[dir][1] * n
        lines.push(`${n} block${n > 1 ? 's' : ''} ${dir}`)
        last = dir
      }
      const reverse = d >= 50 && rng.chance(0.5)
      ans = reverse ? dirOf(-x, -y) : dirOf(x, y)
      prompt = `You walk ${lines.join(', then ')}.`
      why = `Net movement: ${Math.abs(x)} block${Math.abs(x) === 1 ? '' : 's'} ${x >= 0 ? 'east' : 'west'} and ${Math.abs(y)} block${Math.abs(y) === 1 ? '' : 's'} ${y >= 0 ? 'north' : 'south'}. So you are ${dirOf(x, y)} of the start${reverse ? `, and the start is ${ans} of you` : ''}.`
      const { options, answer } = buildOptions(rng, ans, rng.shuffle(DIR8), 4, String)
      return { kind: 'choice', instruction: reverse ? 'In which direction is your starting point from where you are now?' : 'In which direction are you from your starting point?', prompt, options, answer, explanation: why, signature: 'directions:' + prompt, parMs: lv(d, 15000, 40000) }
    }
    const places = rng.sample(['the bakery', 'the library', 'the tower', 'the well', 'the station', 'the museum', 'the mill', 'the harbour'], lv(d, 3, 6))
    const pos: [number, number][] = [[0, 0]]
    const lines: string[] = []
    for (let i = 1; i < places.length; i++) {
      const from = rng.int(Math.max(0, i - 2), i - 1)
      const dir = rng.pick(Object.keys(STEP))
      pos.push([pos[from][0] + STEP[dir][0], pos[from][1] + STEP[dir][1]])
      lines.push(`${places[i].replace(/^t/, 'T')} is one block ${dir} of ${places[from]}.`)
    }
    if (new Set(pos.map((p) => p.join())).size !== pos.length) throw new Error('overlap')
    const a = 0, b = places.length - 1
    ans = dirOf(pos[b][0] - pos[a][0], pos[b][1] - pos[a][1])
    prompt = lines.join('\n')
    why = `Place ${places[0]} at the origin and add each step: ${places[b]} ends up ${Math.abs(pos[b][0])} block(s) ${pos[b][0] >= 0 ? 'east' : 'west'} and ${Math.abs(pos[b][1])} block(s) ${pos[b][1] >= 0 ? 'north' : 'south'} of it — that is ${ans}.`
    const { options, answer } = buildOptions(rng, ans, rng.shuffle(DIR8), 4, String)
    return { kind: 'choice', instruction: `In which direction is ${places[b]} from ${places[a]}?`, prompt, options, answer, explanation: why, signature: 'directions:' + prompt, parMs: lv(d, 20000, 50000) }
  },
}

/* ------------------------------------------------------------------ */
/* Paper folding                                                       */
/* ------------------------------------------------------------------ */

export function makePaperFold(d: number, rng: Rng) {
  const nFolds = d < 50 ? 1 : d < 85 ? 2 : 3
  let rect: [number, number, number, number] = [0, 0, 4, 4]
  const steps: PaperStep[] = []
  const folds: { axis: 'v' | 'h'; at: number }[] = []
  let lastAxis = ''
  for (let i = 0; i < nFolds; i++) {
    const [x0, y0, x1, y1] = rect
    const canV = x1 - x0 >= 2, canH = y1 - y0 >= 2
    const axis: 'v' | 'h' = canV && canH ? (lastAxis === 'v' ? 'h' : lastAxis === 'h' ? 'v' : rng.pick(['v', 'h'])) : canV ? 'v' : 'h'
    lastAxis = axis
    if (axis === 'v') {
      const at = (x0 + x1) / 2, leftOver = rng.chance(0.5)
      steps.push({ rect, fold: { axis, at, dir: leftOver ? 'right' : 'left' }, label: `Fold the ${leftOver ? 'left' : 'right'} half over the ${leftOver ? 'right' : 'left'}` })
      rect = leftOver ? [at, y0, x1, y1] : [x0, y0, at, y1]
      folds.push({ axis, at })
    } else {
      const at = (y0 + y1) / 2, topOver = rng.chance(0.5)
      steps.push({ rect, fold: { axis, at, dir: topOver ? 'down' : 'up' }, label: `Fold the ${topOver ? 'top' : 'bottom'} half over the ${topOver ? 'bottom' : 'top'}` })
      rect = topOver ? [x0, at, x1, y1] : [x0, y0, x1, at]
      folds.push({ axis, at })
    }
  }
  const [x0, y0, x1, y1] = rect
  const spots = range((x1 - x0) * (y1 - y0)).map((i) => [x0 + (i % (x1 - x0)), y0 + Math.floor(i / (x1 - x0))] as [number, number])
  const punched = rng.sample(spots, d >= 35 && spots.length > 2 ? 2 : 1)
  steps.push({ rect, holes: punched, label: 'Punch through all layers' })
  const reflect = (holes: [number, number][], f: { axis: 'v' | 'h'; at: number }) => holes.map(([x, y]) => (f.axis === 'v' ? [2 * f.at - 1 - x, y] : [x, 2 * f.at - 1 - y]) as [number, number])
  const unfold = (fs: typeof folds) => {
    let holes = punched.slice()
    for (const f of fs.slice().reverse()) holes = [...holes, ...reflect(holes, f)]
    return holes
  }
  return { steps, folds, punched, holes: unfold(folds), unfold, reflect }
}

const paperFold: Generator = {
  id: 'paper-fold',
  category: 'spatial',
  name: 'Paper Folding',
  skill: 'Shape manipulation',
  minLevel: 25,
  lesson: {
    how: 'A square sheet is folded one or more times and a hole is punched through every layer. Choose what the sheet looks like when it is unfolded again.',
    tip: 'Undo the folds one at a time, last fold first. Each time you unfold, every hole gains a mirror twin on the other side of that fold line.',
  },
  make(d, rng) {
    const p = makePaperFold(d, rng)
    const grid = (holes: [number, number][]): CellColor[] => {
      const s = new Set(holes.map((h) => h.join(',')))
      return range(16).map((i) => (s.has(`${i % 4},${Math.floor(i / 4)}`) ? 'hole' : 'white'))
    }
    const correct = grid(p.holes)
    const flipAxis = p.folds.map((f) => ({ axis: f.axis === 'v' ? 'h' : 'v', at: 2 }) as { axis: 'v' | 'h'; at: number })
    const cands: CellColor[][] = [
      grid(p.punched),
      grid(p.unfold(p.folds.slice(1))),
      grid(p.unfold(p.folds.slice(0, -1))),
      grid(p.unfold(flipAxis)),
      grid([...p.punched, ...p.punched.map(([x, y]) => [3 - x, 3 - y] as [number, number])]),
      grid(p.holes.map(([x, y]) => [3 - x, y] as [number, number])),
      grid(p.holes.map(([x, y]) => [x, 3 - y] as [number, number])),
      grid(p.holes.map(([x, y]) => [y, x] as [number, number])),
    ]
    const { options, answer } = buildOptions(rng, correct, cands, 4, (c) => c.join(''))
    return {
      kind: 'choice',
      instruction: 'The sheet is folded as shown and punched. What does it look like unfolded?',
      visual: { t: 'paper', steps: p.steps },
      prompt: p.steps.map((s, i) => `${i + 1}. ${s.label}.`).join('  '),
      options: options.map((c) => ({ t: 'cells', cols: 4, cells: c }) as Visual),
      answer,
      optionCols: 4,
      explanation: `${p.folds.length} fold${p.folds.length > 1 ? 's' : ''} make${p.folds.length > 1 ? '' : 's'} ${2 ** p.folds.length} layers, so each punch leaves ${2 ** p.folds.length} holes. Undo the folds in reverse order and mirror the holes across each fold line.`,
      signature: 'paper-fold:' + p.steps.map((s) => s.label).join('') + p.punched.join(''),
      parMs: lv(d, 20000, 50000),
    }
  },
}

export const spatialGenerators: Generator[] = [rotation2D, directions, pieceFit, projection, cubeNet, rotation3D, paperFold]
