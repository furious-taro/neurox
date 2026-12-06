import type { Rng } from './rng'

export type CategoryId =
  | 'pattern'
  | 'memory'
  | 'logic'
  | 'math'
  | 'spatial'
  | 'speed'
  | 'attention'
  | 'verbal'
  | 'lateral'

/* ---------- Visual vocabulary (pure data, rendered by <VisualView/>) ---------- */

export type Shape = 'circle' | 'square' | 'triangle' | 'diamond' | 'pentagon' | 'hexagon' | 'star' | 'cross' | 'arrow'
export type Fill = 'solid' | 'outline' | 'striped' | 'dotted'
export type Color = 'blue' | 'amber' | 'rose' | 'teal' | 'violet' | 'white'

export interface Fig {
  shape: Shape
  fill: Fill
  color: Color
  count: number
  rot: number
  size: number
  inner?: { shape: Shape; color: Color }
}

export type CellColor = Color | 'off' | 'on' | 'hole'

export interface PaperStep {
  /** Visible paper rectangle in cell units (x0,y0 inclusive, x1,y1 exclusive) on a 4×4 sheet. */
  rect: [number, number, number, number]
  /** Fold line to be made next, if any. */
  fold?: { axis: 'v' | 'h'; at: number; dir: 'left' | 'right' | 'up' | 'down' }
  holes?: [number, number][]
  label: string
}

export type Visual =
  | { t: 'fig'; fig: Fig }
  | { t: 'figs'; figs: (Fig | null)[]; cols: number; frame?: boolean }
  | { t: 'cells'; cols: number; cells: (CellColor | null)[] }
  | { t: 'poly'; cells: [number, number][]; box?: number }
  | { t: 'voxels'; cubes: [number, number, number][]; labels?: boolean }
  | { t: 'net'; cells: { x: number; y: number; sym?: number }[] }
  | { t: 'cube'; faces: [number, number, number] }
  | { t: 'paper'; steps: PaperStep[] }
  | { t: 'text'; text: string; style?: 'big' | 'mono' | 'passage' | 'equation' | 'huge'; color?: string }
  | { t: 'table'; rows: string[][]; head?: string[] }
  | { t: 'key'; pairs: { fig: Fig; label: string }[] }

/* ---------- Exercise kinds ---------- */

interface Base {
  /** Generator id. */
  gen: string
  category: CategoryId
  /** Effective difficulty on the 1–100 scale. */
  difficulty: number
  /** Stable signature used to avoid repeating the same item too soon. */
  signature: string
  /** One-line instruction shown above the task. */
  instruction: string
  /** Explanation shown after answering. */
  explanation: string
  /** Target time in ms used for the speed bonus (not a hard limit unless stated). */
  parMs: number
}

export interface ChoiceEx extends Base {
  kind: 'choice'
  prompt?: string
  visual?: Visual
  options: (string | Visual)[]
  answer: number
  /** Number of columns for the option grid (visual options). */
  optionCols?: number
}

export interface NumericEx extends Base {
  kind: 'numeric'
  prompt?: string
  visual?: Visual
  answer: number
  unit?: string
}

export interface SpanEx extends Base {
  kind: 'span'
  items: string[]
  mode: 'forward' | 'reverse'
  showMs: number
}

export interface GridSeqEx extends Base {
  kind: 'gridseq'
  size: number
  cells: number[]
  /** true: reproduce in order (shown one by one). false: pattern shown at once, any order. */
  ordered: boolean
  showMs: number
  maxErrors: number
}

export interface WordsEx extends Base {
  kind: 'words'
  study: string[]
  foils: string[]
  showMs: number
}

export interface StreamEx extends Base {
  kind: 'stream'
  items: string[]
  targets: boolean[]
  intervalMs: number
  rule: string
}

export interface LocateEx extends Base {
  kind: 'locate'
  size: number
  objects: { cell: number; fig: Fig }[]
  showMs: number
}

export interface RunningEx extends Base {
  kind: 'running'
  start: number
  steps: string[]
  answer: number
  stepMs: number
}

export interface RapidTrial {
  visual: Visual
  cue?: string
  options: string[]
  answer: number
}
export interface RapidEx extends Base {
  kind: 'rapid'
  header?: Visual
  trials: RapidTrial[]
  /** Maximum allowed mean response time in ms. */
  limitMs: number
  passAcc: number
}

export interface PickRound {
  cols: number
  items: (Fig | string)[]
  targets: number[]
  /** Reference grid (find-the-differences). */
  ref?: (Fig | string)[]
  cue?: Visual
  cueText?: string
}
export interface PickEx extends Base {
  kind: 'pick'
  rounds: PickRound[]
  /** one: a single click answers the round. all: toggle cells, then confirm. */
  mode: 'one' | 'all'
  absentOption: boolean
  maxErrors: number
  passAcc: number
  /** Total time allowed in ms for the pass criterion (0 = untimed). */
  limitMs: number
}

export interface FluencyEx extends Base {
  kind: 'fluency'
  prompt: string
  seconds: number
  minIdeas: number
  examples: string[]
}

export type Exercise =
  | ChoiceEx
  | NumericEx
  | SpanEx
  | GridSeqEx
  | WordsEx
  | StreamEx
  | LocateEx
  | RunningEx
  | RapidEx
  | PickEx
  | FluencyEx

/** Distributive Omit so each exercise kind keeps its own fields. */
export type Draft = Exercise extends infer E ? (E extends Exercise ? Omit<E, 'gen' | 'category' | 'difficulty'> : never) : never

export interface ExerciseResult {
  correct: boolean
  /** 0–1 quality score (partial credit for multi-trial tasks). */
  score: number
  timeMs: number
  /** What the user did, in words, for the feedback panel. */
  detail?: string
  /** Optional numeric personal-record value (e.g. span length achieved). */
  record?: { key: string; value: number; lowerIsBetter?: boolean }
}

export interface Generator {
  id: string
  category: CategoryId
  name: string
  /** Sub-skill label from the training plan. */
  skill: string
  /** First journey level at which this exercise type appears. */
  minLevel: number
  /** Short lesson shown the first time the exercise type is met. */
  lesson: { how: string; tip: string }
  make(d: number, rng: Rng): Draft
}
