import type { Color, Fig, Fill, Shape } from './types'

export const SHAPES: Shape[] = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'hexagon', 'star', 'cross']
export const FILLS: Fill[] = ['solid', 'outline', 'striped', 'dotted']
/** Colours chosen to stay distinguishable on a dark surface (also for common colour-vision differences). */
export const PAL: Color[] = ['blue', 'amber', 'rose', 'teal', 'white']
export const COLOR_HEX: Record<Color, string> = {
  blue: '#4c9aff',
  amber: '#f5a524',
  rose: '#f0527a',
  teal: '#2dd4bf',
  violet: '#a78bfa',
  white: '#e6e8ee',
}

export const fig = (p: Partial<Fig> = {}): Fig => ({
  shape: 'circle',
  fill: 'solid',
  color: 'blue',
  count: 1,
  rot: 0,
  size: 1,
  ...p,
})

const mod = (a: number, n: number) => ((a % n) + n) % n

export const figKey = (f: Fig) =>
  `${f.shape}|${f.fill}|${f.color}|${f.count}|${mod(f.rot, 360)}|${f.size}|${f.inner ? f.inner.shape + f.inner.color : ''}`

const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six']

/** Plain-language description, used for screen readers and explanations. */
export function describeFig(f: Fig): string {
  const parts: string[] = []
  if (f.count !== 1) parts.push(NUM[f.count] ?? String(f.count))
  if (f.size < 0.7) parts.push('small')
  else if (f.size < 0.95) parts.push('medium')
  if (f.fill !== 'solid') parts.push(f.fill)
  parts.push(f.color)
  parts.push(f.shape + (f.count !== 1 ? 's' : ''))
  if (f.shape === 'arrow' || (f.shape === 'triangle' && f.rot)) {
    const dirs = ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left']
    parts.push('pointing ' + dirs[Math.round(mod(f.rot, 360) / 45) % 8])
  }
  if (f.inner) parts.push(`containing a ${f.inner.color} ${f.inner.shape}`)
  return parts.join(' ')
}
